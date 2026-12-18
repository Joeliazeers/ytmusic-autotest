import { test } from "node:test";
import assert from "node:assert/strict";
import { CASES, FEATURES, caseById } from "../../src/cases.ts";
import { TESTPLAN } from "../../src/testplan.ts";

test("ada 20 test case dengan ID unik dan berpola benar", () => {
  assert.equal(CASES.length, 20);
  assert.equal(new Set(CASES.map(c => c.id)).size, 20);
  for (const c of CASES) assert.match(c.id, /^TC-(SRC|PLY|EXP|LIB|PLS)-\d{2}$/);
});

test("jumlah test case per fitur 4/5/3/4/4", () => {
  const count = (k: string) => CASES.filter(c => c.feature === k).length;
  assert.deepEqual(FEATURES.map(f => count(f.key)), [4, 5, 3, 4, 4]);
});

test("hanya LIB dan PLS yang butuh login dan berjalan serial", () => {
  assert.deepEqual(FEATURES.filter(f => f.needsLogin).map(f => f.key), ["LIB", "PLS"]);
  assert.deepEqual(FEATURES.filter(f => f.serial).map(f => f.key), ["LIB", "PLS"]);
});

test("setiap test case punya langkah dan expected", () => {
  for (const c of CASES) {
    assert.ok(c.steps.length > 0, c.id);
    assert.ok(c.expected.length > 0, c.id);
    assert.ok(c.precondition.length > 0, c.id);
  }
});

test("caseById menemukan kasus dan undefined untuk ID asing", () => {
  assert.equal(caseById("TC-LIB-02")?.feature, "LIB");
  assert.equal(caseById("TC-XXX-99"), undefined);
});

test("test plan punya enam bagian", () => {
  assert.deepEqual(TESTPLAN.sections.map(s => s.id), ["tujuan", "lingkup", "strategi", "lingkungan", "kriteria", "risiko"]);
});
