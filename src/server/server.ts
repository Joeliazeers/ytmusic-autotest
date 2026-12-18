import express, { type Request, type Response } from "express";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { CASES, FEATURES } from "../cases.ts";
import { checkSession, openLogin, ProfileBusyError, ROOT, type LoginHandle } from "../auth/session.ts";
import { Runner, RunBusyError } from "../runner/runner.ts";
import { RunStore } from "../runner/store.ts";
import { rerunIds } from "../runner/args.ts";
import { summarize } from "../report/render.ts";
import type { FeatureKey, RunOptions, RunRecord } from "../types.ts";
import { isAllowedHost, runBlockReason } from "./guards.ts";
import { watchFrames } from "./live.ts";

const PORT = Number(process.env.PORT ?? 4321);
const HOST = "127.0.0.1";
const store = new RunStore(join(ROOT, "runs"));
const runner = new Runner(store);

let session: { loggedIn: boolean; expires?: string; checking: boolean; error?: string } = { loggedIn: false, checking: false };
let login: LoginHandle | undefined;

async function refreshSession() {
  if (runner.current() || login) return;
  session = { ...session, checking: true };
  broadcast();
  try {
    const s = await checkSession();
    session = { ...s, checking: false };
  } catch (e) {
    session = { loggedIn: false, checking: false, error: e instanceof Error ? e.message : String(e) };
  }
  broadcast();
}

const historyItem = (r: RunRecord) => ({ n: r.n, startedAt: r.startedAt, state: r.state, durationMs: r.durationMs,
  results: r.results.map(x => ({ id: x.id, status: x.status })), summary: summarize(r),
  report: existsSync(join(store.runDir(r.n), "report", "index.html")) ? `/runs/run-${r.n}/report/` : undefined });

function status() {
  const snap = runner.snapshot();
  const last = store.list().find(r => r.state !== "running");
  return {
    session, loginOpen: !!login,
    features: FEATURES.map(f => ({ ...f, count: CASES.filter(c => c.feature === f.key).length })),
    cases: CASES.map(c => ({ id: c.id, feature: c.feature, title: c.title })),
    durations: store.lastDurations(),
    run: snap ? { ...snap, rec: { ...snap.rec } } : undefined,
    last: last ? { ...historyItem(last), results: last.results, options: last.options, error: last.error } : undefined,
    history: store.list().filter(r => r.state !== "running").slice(0, 10).map(historyItem),
  };
}

/* SSE */
const clients = new Set<Response>();
function broadcast() {
  const data = `data: ${JSON.stringify(status())}\n\n`;
  for (const c of clients) c.write(data);
}
let pending: NodeJS.Timeout | undefined;
runner.on("update", () => { if (!pending) pending = setTimeout(() => { pending = undefined; broadcast(); }, 150); });
runner.on("end", () => { broadcast(); void refreshSession(); });

const app = express();
// Hanya panel lokal yang boleh memakai server ini.
app.use((req, res, next) => {
  if (!isAllowedHost(req.headers.host, PORT)) return res.status(403).send("Forbidden");
  if (req.method === "POST" && !req.is("application/json")) return res.status(415).json({ error: "Content-Type harus application/json." });
  next();
});
app.use(express.json());
app.use(express.static(join(ROOT, "web")));
app.use("/runs", express.static(join(ROOT, "runs"), { index: "index.html" }));

app.get("/api/status", (_req, res) => res.json(status()));

app.get("/api/events", (req: Request, res: Response) => {
  res.set({ "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
  res.flushHeaders();
  res.write(`data: ${JSON.stringify(status())}\n\n`);
  clients.add(res);
  const ping = setInterval(() => res.write(": ping\n\n"), 20_000);
  req.on("close", () => { clearInterval(ping); clients.delete(res); });
});

/** Pratinjau langsung sebagai stream MJPEG: setiap frame baru dari tes dikirim ke panel. */
app.get("/api/runs/current/live.mjpg", (req, res) => {
  const rec = runner.current();
  if (!rec) return res.status(404).end();
  res.writeHead(200, { "Content-Type": "multipart/x-mixed-replace; boundary=frame", "Cache-Control": "no-store", Connection: "close" });
  const stop = watchFrames(join(store.runDir(rec.n), "live.jpg"), 80, jpeg => {
    res.write(`--frame\r\nContent-Type: image/jpeg\r\nContent-Length: ${jpeg.length}\r\n\r\n`);
    res.write(jpeg);
    res.write("\r\n");
  });
  const end = () => { stop(); res.end(); };
  runner.once("end", end);
  req.on("close", () => { stop(); runner.off("end", end); });
});

const fail = (res: Response, code: number, message: string) => res.status(code).json({ error: message });

function startRun(res: Response, o: RunOptions) {
  const needsLogin = (o.only?.length ? CASES.filter(c => o.only!.includes(c.id)).map(c => c.feature) : o.features)
    .some(k => FEATURES.find(f => f.key === k)?.needsLogin);
  const blocked = runBlockReason({ loginOpen: !!login, checking: session.checking, loggedIn: session.loggedIn, needsLogin });
  if (blocked) return fail(res, login || session.checking ? 409 : 400, blocked);
  try {
    const rec = runner.start(o);
    broadcast();
    res.status(201).json({ n: rec.n });
  } catch (e) {
    if (e instanceof RunBusyError) return fail(res, 409, e.message);
    return fail(res, 400, e instanceof Error ? e.message : String(e));
  }
}

app.post("/api/runs", (req, res) => {
  const b = req.body ?? {};
  const keys = FEATURES.map(f => f.key);
  const features = (Array.isArray(b.features) ? b.features : []).filter((k: string) => keys.includes(k as FeatureKey)) as FeatureKey[];
  const only = Array.isArray(b.only) ? b.only.filter((id: string) => CASES.some(c => c.id === id)) : undefined;
  startRun(res, { features, headed: b.headed !== false, stopOnFirstFailure: !!b.stopOnFirstFailure, ...(only?.length ? { only } : {}) });
});

app.post("/api/runs/rerun-failed", (req, res) => {
  const last = store.list().find(r => r.state !== "running");
  const only = last ? rerunIds(last.results) : [];
  if (!only.length) return fail(res, 400, "Tidak ada tes gagal atau dilewati di run terakhir.");
  const features = [...new Set(only.map(id => CASES.find(c => c.id === id)!.feature))];
  startRun(res, { features, only, headed: req.body?.headed ?? last!.options.headed, stopOnFirstFailure: false });
});

app.post("/api/runs/current/stop", (_req, res) => {
  if (!runner.current()) return fail(res, 409, "Tidak ada run yang berjalan.");
  runner.stop();
  broadcast();
  res.json({ ok: true });
});

app.post("/api/login", async (_req, res) => {
  if (runner.current()) return fail(res, 409, "Tidak bisa login saat tes berjalan.");
  if (session.checking) return fail(res, 409, "Sesi login sedang dicek. Tunggu beberapa detik lalu coba lagi.");
  if (login) return res.json({ ok: true });
  try {
    login = await openLogin();
    broadcast();
    login.closed.then(async () => { login = undefined; await refreshSession(); });
    res.json({ ok: true });
  } catch (e) {
    login = undefined;
    fail(res, e instanceof ProfileBusyError ? 409 : 500, e instanceof Error ? e.message : String(e));
  }
});

app.post("/api/login/done", async (_req, res) => {
  const h = login;
  if (h) { await h.finish(); await h.closed; }
  res.json({ ok: true });
});

app.listen(PORT, HOST, () => {
  console.log(`Panel YT Music Autotest: http://${HOST}:${PORT}`);
  void refreshSession();
});

const shutdown = () => { runner.stop(); process.exit(0); };
process.on("SIGTERM", shutdown);
