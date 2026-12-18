import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, existsSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Runner, RunBusyError } from "../../src/runner/runner.ts";
import { RunStore } from "../../src/runner/store.ts";
import { EV_PREFIX } from "../../src/reporter/events.ts";

/** Perintah palsu: node yang mencetak event, opsional menunggu file STOP. */
function fake(events: object[], opts: { waitStop?: boolean; exit?: number } = {}) {
  const lines = events.map(e => EV_PREFIX + JSON.stringify(e));
  const script = `
    const fs = require("fs"), path = require("path");
    const lines = ${JSON.stringify(lines)};
    (async () => {
      for (const l of lines) { console.log(l); await new Promise(r => setTimeout(r, 20)); }
      if (${!!opts.waitStop}) { while (!fs.existsSync(path.join(process.env.RUN_DIR, "STOP"))) await new Promise(r => setTimeout(r, 20)); }
      process.exit(${opts.exit ?? 0});
    })();`;
  return () => [process.execPath, ["-e", script]] as [string, string[]];
}
const opts = { features: ["SRC" as const], headed: false, stopOnFirstFailure: false };
const until = (r: Runner) => new Promise<any>(res => r.once("end", res));

test("run selesai menghasilkan RunRecord done, hasil, dan laporan", async () => {
  const store = new RunStore(mkdtempSync(join(tmpdir(), "runs-")));
  const r = new Runner(store, { command: fake([
    { type: "runBegin", ids: ["TC-SRC-01", "TC-SRC-02"] },
    { type: "testBegin", id: "TC-SRC-01" },
    { type: "testEnd", id: "TC-SRC-01", status: "pass", durationMs: 1000, actual: "ok" },
    { type: "testBegin", id: "TC-SRC-02" },
    { type: "testEnd", id: "TC-SRC-02", status: "fail", durationMs: 2000, actual: "", error: "boom" },
    { type: "runEnd", status: "failed" },
  ], { exit: 1 }) });
  const rec = r.start(opts);
  assert.equal(rec.n, 1);
  const done = await until(r);
  assert.equal(done.state, "done");
  assert.deepEqual(done.results.map((x: any) => x.status), ["pass", "fail"]);
  assert.equal(store.get(1)?.state, "done");
  assert.ok(existsSync(join(store.runDir(1), "report", "index.html")));
  assert.equal(r.current(), undefined);
});

test("start kedua saat masih berjalan ditolak", async () => {
  const store = new RunStore(mkdtempSync(join(tmpdir(), "runs-")));
  const r = new Runner(store, { command: fake([{ type: "runBegin", ids: ["TC-SRC-01"] }], { waitStop: true }) });
  r.start(opts);
  assert.throws(() => r.start(opts), RunBusyError);
  r.stop();
  await until(r);
});

test("stop menulis file STOP dan run berstatus stopped dengan sisa tes dilewati", async () => {
  const store = new RunStore(mkdtempSync(join(tmpdir(), "runs-")));
  const r = new Runner(store, { command: fake([
    { type: "runBegin", ids: ["TC-SRC-01", "TC-SRC-02"] },
    { type: "testEnd", id: "TC-SRC-01", status: "pass", durationMs: 10, actual: "" },
  ], { waitStop: true }) });
  r.start(opts);
  await new Promise(res => setTimeout(res, 200));
  r.stop();
  assert.ok(existsSync(join(store.runDir(1), "STOP")));
  const done = await until(r);
  assert.equal(done.state, "stopped");
  assert.equal(done.results[1].status, "skip");
  assert.equal(done.results[1].actual, "Dihentikan pengguna.");
});

test("proses gagal tanpa event apa pun menjadi state error dengan pesan", async () => {
  const store = new RunStore(mkdtempSync(join(tmpdir(), "runs-")));
  const r = new Runner(store, { command: () => [process.execPath, ["-e", "console.error('Error: browserType.launchPersistentContext: Chromium distribution chrome is not found'); process.exit(1)"]] });
  r.start(opts);
  const done = await until(r);
  assert.equal(done.state, "error");
  assert.match(done.error, /chrome is not found/);
});

test("snapshot memuat tes yang sedang berjalan", async () => {
  const store = new RunStore(mkdtempSync(join(tmpdir(), "runs-")));
  const r = new Runner(store, { command: fake([{ type: "runBegin", ids: ["TC-SRC-01"] }, { type: "testBegin", id: "TC-SRC-01" }], { waitStop: true }) });
  r.start(opts);
  await new Promise(res => setTimeout(res, 300));
  assert.equal(r.snapshot()?.live.current, "TC-SRC-01");
  r.stop(); await until(r);
});
