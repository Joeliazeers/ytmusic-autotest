import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CASES } from "../cases.ts";
import { TESTPLAN } from "../testplan.ts";
import { ROOT } from "../auth/session.ts";
import { RunStore } from "../runner/store.ts";
import { fmtWhen } from "../report/render.ts";
import { toMarkdownCases, toMarkdownPlan, writeXlsx } from "./export.ts";

const out = join(ROOT, "docs");
mkdirSync(out, { recursive: true });
// Actual/Status diambil dari run terakhir yang selesai penuh (run yang dihentikan tidak dipakai).
const last = new RunStore(join(ROOT, "runs")).lastCompleted();
const note = last ? `Actual Result dan Status diambil dari run #${last.n} (${fmtWhen(last.startedAt)}).` : "Belum ada run yang selesai; kolom Actual Result dan Status masih kosong.";
writeFileSync(join(out, "test-plan.md"), toMarkdownPlan(TESTPLAN));
writeFileSync(join(out, "test-cases.md"), toMarkdownCases(CASES, last?.results, note));
await writeXlsx(join(out, "test-cases.xlsx"), CASES, last?.results);
console.log(`Dokumen ditulis ke ${out}: test-plan.md, test-cases.md, test-cases.xlsx`);
console.log(note);
