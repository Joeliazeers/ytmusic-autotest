import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ExcelJS from "exceljs";
import { toMarkdownCases, toMarkdownPlan, writeXlsx } from "../../src/export/export.ts";
import { CASES } from "../../src/cases.ts";
import { TESTPLAN } from "../../src/testplan.ts";
import type { TestResult } from "../../src/types.ts";

const results: TestResult[] = [{ id: "TC-SRC-01", status: "pass", durationMs: 1, actual: "Ketemu | dua" }, { id: "TC-LIB-02", status: "fail", durationMs: 1, actual: "Tidak muncul" }];

test("markdown test case punya header dan 20 baris", () => {
  const md = toMarkdownCases(CASES);
  assert.match(md, /\| ID \| Fitur \| Skenario \| Prasyarat \| Langkah \| Expected Result \| Actual Result \| Status \|/);
  assert.equal(md.split("\n").filter(l => /^\| TC-/.test(l)).length, 20);
});

test("markdown test case mengisi actual dan status dari hasil, dengan pipa di-escape", () => {
  const md = toMarkdownCases(CASES, results);
  const row = md.split("\n").find(l => l.startsWith("| TC-SRC-01"))!;
  assert.match(row, /Ketemu \\\| dua \| Lulus \|$/);
  assert.match(md.split("\n").find(l => l.startsWith("| TC-LIB-02"))!, /\| Gagal \|$/);
  assert.match(md.split("\n").find(l => l.startsWith("| TC-PLY-01"))!, /\| Belum dijalankan \|$/);
});

test("markdown test plan memuat semua bagian", () => {
  const md = toMarkdownPlan(TESTPLAN);
  for (const s of TESTPLAN.sections) assert.ok(md.includes(`## ${s.title}`), s.title);
  assert.match(md, /\| Risiko \| Dampak \| Mitigasi \|/);
});

test("xlsx berisi header dan 20 baris test case", async () => {
  const f = join(mkdtempSync(join(tmpdir(), "x-")), "tc.xlsx");
  await writeXlsx(f, CASES, results);
  const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(f);
  const ws = wb.getWorksheet("Test case")!;
  assert.equal(ws.rowCount, 21);
  assert.equal(ws.getRow(1).getCell(1).value, "ID");
  assert.equal(ws.getRow(2).getCell(8).value, "Lulus");
});
