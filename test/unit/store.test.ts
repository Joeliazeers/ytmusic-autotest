import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { RunStore } from "../../src/runner/store.ts";
import type { RunRecord } from "../../src/types.ts";

const rec = (n: number, state: RunRecord["state"], ms = 1000): RunRecord => ({
  n, state, startedAt: new Date(2026, 11, 17, 14, n).toISOString(), durationMs: ms,
  options: { features: ["SRC"], headed: true, stopOnFirstFailure: false },
  ids: ["TC-SRC-01"], results: [{ id: "TC-SRC-01", status: "pass", durationMs: ms, actual: "ok" }],
});
const fresh = () => new RunStore(mkdtempSync(join(tmpdir(), "runs-")));

test("nomor run mulai dari 1 dan bertambah", () => {
  const s = fresh();
  assert.equal(s.nextN(), 1);
  s.save(rec(1, "done"));
  assert.equal(s.nextN(), 2);
});

test("list urut dari run terbaru", () => {
  const s = fresh();
  s.save(rec(1, "done")); s.save(rec(3, "done")); s.save(rec(2, "stopped"));
  assert.deepEqual(s.list().map(r => r.n), [3, 2, 1]);
});

test("save lalu get menghasilkan data yang sama", () => {
  const s = fresh();
  s.save(rec(5, "done"));
  assert.deepEqual(s.get(5), rec(5, "done"));
  assert.equal(s.get(99), undefined);
});

test("save memperbarui run dengan nomor yang sama", () => {
  const s = fresh();
  s.save(rec(1, "running")); s.save(rec(1, "done"));
  assert.equal(s.list().length, 1);
  assert.equal(s.list()[0].state, "done");
});

test("lastCompleted mengabaikan run yang dihentikan atau masih berjalan", () => {
  const s = fresh();
  s.save(rec(1, "done")); s.save(rec(2, "stopped")); s.save(rec(3, "running"));
  assert.equal(s.lastCompleted()?.n, 1);
});

test("lastDurations mengambil durasi terbaru per tes", () => {
  const s = fresh();
  s.save(rec(1, "done", 1000)); s.save(rec(2, "done", 4000));
  assert.deepEqual(s.lastDurations(), { "TC-SRC-01": 4000 });
});

test("runDir berada di dalam root", () => {
  const s = fresh();
  assert.match(s.runDir(7), /run-7$/);
});
