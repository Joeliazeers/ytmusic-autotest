import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CASES, FEATURES, caseById } from "../cases.ts";
import { TESTPLAN } from "../testplan.ts";
import type { RunRecord } from "../types.ts";

const TEMPLATE = join(dirname(fileURLToPath(import.meta.url)), "template.html");

export function summarize(rec: RunRecord) {
  const by = (s: string) => rec.results.filter(r => r.status === s).length;
  return { total: rec.results.length, pass: by("pass"), fail: by("fail"), skip: by("skip") };
}

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" })[c]!);
/** JSON yang aman ditaruh di dalam <script>. */
const safeJson = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c");

export const fmtClock = (ms: number) => {
  const s = Math.round(ms / 1000);
  return s < 60 ? `${s} d` : `${Math.floor(s / 60)} m ${s % 60} d`;
};
export const fmtWhen = (iso: string) => {
  const d = new Date(iso);
  const date = d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  const time = d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  return `${date}, ${time}`;
};
const STATE: Record<RunRecord["state"], string> = { done: "Selesai", stopped: "Dihentikan", error: "Error", running: "Berjalan" };

export function headlineOf(rec: RunRecord) {
  const s = summarize(rec);
  const headline = `${s.pass} dari ${s.total} tes lulus`;
  const parts: string[] = [];
  if (rec.state === "stopped") parts.push("Run dihentikan pengguna sebelum selesai.");
  if (rec.state === "error") parts.push(`Run berhenti karena error: ${rec.error ?? "tidak diketahui"}.`);
  const failed = rec.results.filter(r => r.status === "fail");
  if (failed.length) parts.push(`${failed.length} tes gagal: ${failed.slice(0, 3).map(r => `${r.id} (${caseById(r.id)?.title ?? ""})`).join(", ")}${failed.length > 3 ? ", dan lainnya" : ""}.`);
  if (s.skip) parts.push(`${s.skip} tes dilewati.`);
  if (!parts.length) parts.push(s.total ? "Semua tes yang dipilih lulus." : "Tidak ada tes yang dijalankan.");
  return { headline, lede: parts.join(" ") };
}

export function renderReport(rec: RunRecord): string {
  const { headline, lede } = headlineOf(rec);
  const meta: [string, string][] = [
    ["Run", `#${rec.n}`],
    ["Waktu", fmtWhen(rec.startedAt)],
    ["Durasi total", fmtClock(rec.durationMs)],
    ["Status run", STATE[rec.state]],
    ["Browser", `Google Chrome, ${rec.options.headed ? "terlihat" : "headless"}`],
    ["Target", "music.youtube.com"],
  ];
  const data = { run: { n: rec.n, state: rec.state }, features: FEATURES, cases: CASES, results: rec.results, plan: TESTPLAN };
  return readFileSync(TEMPLATE, "utf8")
    .replace("{{TITLE}}", () => esc(`Laporan run #${rec.n}: ${headline}`))
    .replace("{{N}}", () => String(rec.n))
    .replace("{{HEADLINE}}", () => esc(headline))
    .replace("{{LEDE}}", () => esc(lede))
    .replace("{{META}}", () => meta.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join(""))
    .replace("{{GENERATED}}", () => esc(fmtWhen(rec.finishedAt ?? rec.startedAt)))
    .replace("/*__DATA__*/null", () => safeJson(data));
}

/** Tulis `<runDir>/report/index.html` dan salin screenshot ke `report/assets/` (trace tidak). */
export function writeReport(rec: RunRecord, runDir: string): string {
  const out = join(runDir, "report");
  const assets = join(out, "assets");
  mkdirSync(assets, { recursive: true });
  const results = rec.results.map(r => {
    const copy = (p: string | undefined, kind: string) => {
      if (!p || !existsSync(p)) return undefined;
      const name = `${r.id}-${kind}${extname(p) || ""}`;
      copyFileSync(p, join(assets, name));
      return `assets/${basename(name)}`;
    };
    // Trace sengaja TIDAK disalin: isinya memuat cookie login Google. Path lokalnya saja yang disebut.
    return { ...r, screenshot: copy(r.screenshot, "screenshot") };
  });
  const file = join(out, "index.html");
  writeFileSync(file, renderReport({ ...rec, results }));
  return file;
}
