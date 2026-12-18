import { test } from "node:test";
import assert from "node:assert/strict";
import { EV_PREFIX, parseLine, applyEvent, cleanError, emptyState, finalizeResults } from "../../src/reporter/events.ts";

test("baris tanpa prefix diabaikan", () => {
  assert.equal(parseLine("Running 3 tests using 1 worker"), null);
  assert.equal(parseLine(EV_PREFIX + "{rusak"), null);
});

test("baris dengan prefix diurai", () => {
  assert.deepEqual(parseLine(EV_PREFIX + JSON.stringify({ type: "testBegin", id: "TC-SRC-01" })), { type: "testBegin", id: "TC-SRC-01" });
});

test("testBegin mengisi current dan log", () => {
  const s = applyEvent(emptyState(["TC-SRC-01"]), { type: "testBegin", id: "TC-SRC-01" });
  assert.equal(s.current, "TC-SRC-01");
  assert.match(s.log.at(-1)!, /TC-SRC-01/);
});

test("pass tanpa actual diisi kalimat default", () => {
  const s = applyEvent(emptyState(["TC-SRC-01"]), { type: "testEnd", id: "TC-SRC-01", status: "pass", durationMs: 1200, actual: "" });
  assert.equal(s.results[0].actual, "Sesuai yang diharapkan.");
  assert.equal(s.current, undefined);
});

test("skip setelah fail di fitur serial menyebut tes penyebabnya", () => {
  let s = emptyState(["TC-LIB-01", "TC-LIB-02", "TC-LIB-03"]);
  s = applyEvent(s, { type: "testEnd", id: "TC-LIB-02", status: "fail", durationMs: 5, actual: "", error: "boom" });
  s = applyEvent(s, { type: "testEnd", id: "TC-LIB-03", status: "skip", durationMs: 0, actual: "" });
  assert.equal(s.results[1].actual, "Dilewati karena TC-LIB-02 gagal.");
});

test("fail tanpa actual memakai pesan error", () => {
  const s = applyEvent(emptyState(["TC-SRC-01"]), { type: "testEnd", id: "TC-SRC-01", status: "fail", durationMs: 5, actual: "", error: "Timeout 10000ms" });
  assert.equal(s.results[0].actual, "Timeout 10000ms");
});

test("cleanError membuang kode ANSI dan memotong panjang", () => {
  assert.equal(cleanError("\u001b[31mError:\u001b[39m gagal"), "Error: gagal");
  assert.ok(cleanError("x".repeat(1000)).length <= 400);
});

test("finalizeResults menandai tes yang tidak jalan sebagai dilewati", () => {
  let s = emptyState(["TC-SRC-01", "TC-SRC-02"]);
  s = applyEvent(s, { type: "testEnd", id: "TC-SRC-01", status: "pass", durationMs: 5, actual: "ok" });
  const out = finalizeResults(s, "Dihentikan pengguna.");
  assert.deepEqual(out.map(r => [r.id, r.status, r.actual]), [["TC-SRC-01", "pass", "ok"], ["TC-SRC-02", "skip", "Dihentikan pengguna."]]);
});
