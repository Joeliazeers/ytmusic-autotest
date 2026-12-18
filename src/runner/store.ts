import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { RunRecord } from "../types.ts";

/** Menyimpan setiap run di `<root>/run-<n>/results.json`. */
export class RunStore {
  constructor(readonly root: string) {
    mkdirSync(root, { recursive: true });
  }

  runDir(n: number): string {
    return join(this.root, `run-${n}`);
  }

  nextN(): number {
    const ns = this.numbers();
    return ns.length ? Math.max(...ns) + 1 : 1;
  }

  save(rec: RunRecord): void {
    const dir = this.runDir(rec.n);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "results.json"), JSON.stringify(rec, null, 2));
  }

  get(n: number): RunRecord | undefined {
    const f = join(this.runDir(n), "results.json");
    if (!existsSync(f)) return undefined;
    try { return JSON.parse(readFileSync(f, "utf8")); } catch { return undefined; }
  }

  list(): RunRecord[] {
    return this.numbers().sort((a, b) => b - a)
      .map(n => this.get(n)).filter((r): r is RunRecord => !!r);
  }

  lastCompleted(): RunRecord | undefined {
    return this.list().find(r => r.state === "done");
  }

  /** Durasi terbaru per ID tes, untuk perkiraan durasi di panel. */
  lastDurations(): Record<string, number> {
    const out: Record<string, number> = {};
    for (const run of this.list()) {
      for (const t of run.results) if (!(t.id in out) && t.status !== "skip") out[t.id] = t.durationMs;
    }
    return out;
  }

  private numbers(): number[] {
    return readdirSync(this.root)
      .map(d => /^run-(\d+)$/.exec(d)?.[1]).filter(Boolean).map(Number);
  }
}
