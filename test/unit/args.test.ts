import { test } from "node:test";
import assert from "node:assert/strict";
import { buildArgs, rerunIds } from "../../src/runner/args.ts";
import type { TestResult } from "../../src/types.ts";

const r = (id: string, status: TestResult["status"]): TestResult => ({ id, status, durationMs: 1, actual: "" });
const grepOf = (a: string[]) => a[a.indexOf("--grep") + 1];

test("fitur terpilih menjadi grep tag", () => {
  const a = buildArgs({ features: ["SRC", "PLY"], headed: true, stopOnFirstFailure: false });
  assert.equal(a[0], "test");
  assert.equal(grepOf(a), "@SRC|@PLY");
  assert.ok(!a.some(x => x.startsWith("--max-failures")));
});

test("only menjadi grep berisi ID", () => {
  const a = buildArgs({ features: ["SRC"], headed: false, stopOnFirstFailure: false, only: ["TC-SRC-02", "TC-LIB-01"] });
  assert.equal(grepOf(a), "TC-SRC-02|TC-LIB-01");
});

test("stopOnFirstFailure menambah --max-failures=1", () => {
  const a = buildArgs({ features: ["EXP"], headed: true, stopOnFirstFailure: true });
  assert.ok(a.includes("--max-failures=1"));
});

test("fitur kosong ditolak", () => {
  assert.throws(() => buildArgs({ features: [], headed: true, stopOnFirstFailure: false }), /Pilih minimal satu fitur/);
});

test("rerun fitur serial menjalankan seluruh grupnya", () => {
  const ids = rerunIds([r("TC-LIB-01", "pass"), r("TC-LIB-02", "fail"), r("TC-LIB-03", "skip"), r("TC-LIB-04", "pass"), r("TC-SRC-01", "pass")]);
  assert.deepEqual(ids, ["TC-LIB-01", "TC-LIB-02", "TC-LIB-03", "TC-LIB-04"]);
});

test("rerun fitur non-serial hanya ID yang gagal atau dilewati", () => {
  assert.deepEqual(rerunIds([r("TC-SRC-01", "pass"), r("TC-SRC-02", "fail"), r("TC-PLY-01", "skip")]), ["TC-SRC-02", "TC-PLY-01"]);
});

test("rerun tanpa kegagalan menghasilkan daftar kosong", () => {
  assert.deepEqual(rerunIds([r("TC-SRC-01", "pass")]), []);
});
