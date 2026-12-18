import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { renderReport, summarize, writeReport } from "../../src/report/render.ts";
import { CASES } from "../../src/cases.ts";
import type { RunRecord, TestResult } from "../../src/types.ts";

function sample(state: RunRecord["state"] = "done"): RunRecord {
  const results: TestResult[] = CASES.map(c => ({ id: c.id, status: "pass", durationMs: 5000, actual: "Sesuai yang diharapkan." }));
  results[13] = { id: "TC-LIB-02", status: "fail", durationMs: 14300, actual: "Lagu tidak muncul </script><b>x</b>", error: "Timeout" };
  results[14] = { id: "TC-LIB-03", status: "skip", durationMs: 0, actual: "Dilewati karena TC-LIB-02 gagal." };
  return { n: 7, state, startedAt: "2026-12-17T07:32:00.000Z", finishedAt: "2026-12-17T07:35:41.000Z", durationMs: 221000,
    options: { features: ["SRC", "PLY", "EXP", "LIB", "PLS"], headed: true, stopOnFirstFailure: false },
    ids: CASES.map(c => c.id), results };
}

test("summarize menghitung lulus, gagal, dilewati", () => {
  assert.deepEqual(summarize(sample()), { total: 20, pass: 18, fail: 1, skip: 1 });
});

test("laporan memuat judul ringkasan", () => {
  assert.match(renderReport(sample()), /18 dari 20 tes lulus/);
});

test("teks dari hasil tes tidak bisa menutup tag script", () => {
  const html = renderReport(sample());
  assert.equal(html.match(/<\/script>/g)?.length, html.match(/<script/g)?.length);
  assert.ok(!html.includes("</script><b>x</b>"));
});

test("run yang dihentikan ditandai Dihentikan", () => {
  assert.match(renderReport(sample("stopped")), /Dihentikan/);
});

test("writeReport menyalin screenshot ke assets dan menulis index.html", () => {
  const dir = mkdtempSync(join(tmpdir(), "rep-"));
  const shot = join(dir, "shot.png"); writeFileSync(shot, "png");
  const rec = sample(); rec.results[13].screenshot = shot;
  writeReport(rec, dir);
  assert.ok(existsSync(join(dir, "report", "index.html")));
  assert.ok(existsSync(join(dir, "report", "assets", "TC-LIB-02-screenshot.png")));
  assert.match(readFileSync(join(dir, "report", "index.html"), "utf8"), /assets\/TC-LIB-02-screenshot\.png/);
});

test("trace tidak disalin ke folder laporan (berisi cookie login)", () => {
  const dir = mkdtempSync(join(tmpdir(), "rep-"));
  const trace = join(dir, "trace.zip"); writeFileSync(trace, "zip");
  const rec = sample(); rec.results[13].trace = trace;
  writeReport(rec, dir);
  assert.ok(!existsSync(join(dir, "report", "assets", "TC-LIB-02-trace.zip")));
  const html = readFileSync(join(dir, "report", "index.html"), "utf8");
  assert.ok(!html.includes("assets/TC-LIB-02-trace"));
  assert.ok(html.includes("trace.zip"), "path trace lokal tetap disebut untuk show-trace");
});

test("tanda $ di teks hasil tidak merusak laporan", () => {
  const rec = sample();
  rec.results[13] = { ...rec.results[13], actual: "harga $& dan $' serta $$", error: "x $` y" };
  const html = renderReport(rec);
  const json = html.match(/window\.REPORT = (.*?);<\/script>/s)![1];
  const data = JSON.parse(json);
  assert.equal(data.results[13].actual, "harga $& dan $' serta $$");
});
