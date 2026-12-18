import { CASES, FEATURES } from "../cases.ts";
import type { RunOptions, TestResult } from "../types.ts";

/** Argumen untuk `playwright test` berdasarkan pilihan di panel. */
export function buildArgs(o: RunOptions): string[] {
  if (!o.only?.length && !o.features.length) throw new Error("Pilih minimal satu fitur.");
  const grep = o.only?.length ? o.only.join("|") : o.features.map(f => `@${f}`).join("|");
  const args = ["test", "--grep", grep];
  if (o.stopOnFirstFailure) args.push("--max-failures=1");
  return args;
}

/** ID yang dijalankan ulang oleh "Ulangi yang gagal". Fitur serial diulang satu grup penuh. */
export function rerunIds(results: TestResult[]): string[] {
  const bad = results.filter(r => r.status !== "pass").map(r => r.id);
  const serialBad = new Set(
    bad.map(id => CASES.find(c => c.id === id)?.feature)
       .filter(k => k && FEATURES.find(f => f.key === k)?.serial),
  );
  return CASES
    .filter(c => serialBad.has(c.feature) || bad.includes(c.id))
    .map(c => c.id);
}
