import ExcelJS from "exceljs";
import { FEATURES } from "../cases.ts";
import type { PlanBlock, PlanSection } from "../testplan.ts";
import type { TestCase, TestResult } from "../types.ts";

const STATUS = { pass: "Lulus", fail: "Gagal", skip: "Dilewati" } as const;
const HEAD = ["ID", "Fitur", "Skenario", "Prasyarat", "Langkah", "Expected Result", "Actual Result", "Status"];

function rowsOf(cases: TestCase[], results: TestResult[] = []) {
  return cases.map(c => {
    const r = results.find(x => x.id === c.id);
    return {
      id: c.id, feature: FEATURES.find(f => f.key === c.feature)!.name, title: c.title, pre: c.precondition,
      steps: c.steps.map((s, i) => `${i + 1}. ${s}`), expected: c.expected,
      actual: r?.actual ?? "", status: r ? STATUS[r.status] : "Belum dijalankan",
    };
  });
}

const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, "<br>");

export function toMarkdownCases(cases: TestCase[], results?: TestResult[], note = ""): string {
  const lines = ["# Test case: YouTube Music versi web", ""];
  if (note) lines.push(note, "");
  lines.push(`| ${HEAD.join(" | ")} |`, `|${HEAD.map(() => "---").join("|")}|`);
  for (const r of rowsOf(cases, results)) {
    lines.push(`| ${[r.id, r.feature, r.title, r.pre, r.steps.join("<br>"), r.expected, r.actual, r.status].map(cell).join(" | ")} |`);
  }
  return lines.join("\n") + "\n";
}

function block(b: PlanBlock): string {
  if ("p" in b) return b.p;
  if ("list" in b) return b.list.map(x => `- ${x}`).join("\n");
  if ("columns" in b) return b.columns.map(c => `**${c.title}**\n\n${c.items.map(x => `- ${x}`).join("\n")}`).join("\n\n");
  return [`| ${b.table.head.join(" | ")} |`, `|${b.table.head.map(() => "---").join("|")}|`,
    ...b.table.rows.map(r => `| ${r.map(cell).join(" | ")} |`)].join("\n");
}

export function toMarkdownPlan(plan: { title: string; sections: PlanSection[] }): string {
  return [`# ${plan.title}`, "", ...plan.sections.flatMap(s => [`## ${s.title}`, "", ...s.blocks.flatMap(b => [block(b), ""])])].join("\n");
}

export async function writeXlsx(path: string, cases: TestCase[], results?: TestResult[]) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Test case", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = [12, 16, 36, 28, 48, 40, 40, 16].map((width, i) => ({ header: HEAD[i], width }));
  for (const r of rowsOf(cases, results)) ws.addRow([r.id, r.feature, r.title, r.pre, r.steps.join("\n"), r.expected, r.actual, r.status]);
  ws.getRow(1).font = { bold: true };
  ws.eachRow((row, n) => {
    row.alignment = { vertical: "top", wrapText: true };
    if (n === 1) return;
    const status = row.getCell(8);
    const color = status.value === "Lulus" ? "FF1E7A4C" : status.value === "Gagal" ? "FFC0352B" : "FF7A8291";
    status.font = { bold: true, color: { argb: color } };
  });
  ws.autoFilter = { from: "A1", to: "H1" };
  await wb.xlsx.writeFile(path);
}
