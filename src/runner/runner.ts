import { spawn, type ChildProcess } from "node:child_process";
import { EventEmitter } from "node:events";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { CASES } from "../cases.ts";
import { ROOT } from "../auth/session.ts";
import { applyEvent, cleanError, emptyState, finalizeResults, parseLine, type LiveState } from "../reporter/events.ts";
import { writeReport } from "../report/render.ts";
import type { RunOptions, RunRecord } from "../types.ts";
import { buildArgs } from "./args.ts";
import type { RunStore } from "./store.ts";

export class RunBusyError extends Error {
  constructor() { super("Masih ada run yang berjalan. Tunggu sampai selesai atau hentikan dulu."); }
}

type Command = (args: string[]) => [string, string[]];
const playwrightCli = () => createRequire(import.meta.url).resolve("@playwright/test/cli");
const defaultCommand: Command = args => [process.execPath, [playwrightCli(), ...args]];

export interface Snapshot { rec: RunRecord; live: LiveState; elapsedMs: number }

/** ID yang akan dijalankan menurut pilihan panel, sesuai urutan test case. */
export function plannedIds(o: RunOptions): string[] {
  return CASES.filter(c => o.only?.length ? o.only.includes(c.id) : o.features.includes(c.feature)).map(c => c.id);
}

/**
 * Menjalankan `playwright test` sebagai child process, membaca event reporter dari stdout.
 * Event: "update" (Snapshot) dan "end" (RunRecord).
 */
export class Runner extends EventEmitter {
  private active?: { rec: RunRecord; live: LiveState; proc: ChildProcess; stopRequested: boolean; killTimer?: NodeJS.Timeout; stderr: string[]; sawEvent: boolean };
  private readonly command: Command;
  private readonly stopGraceMs: number;

  constructor(private readonly store: RunStore, opts: { command?: Command; stopGraceMs?: number } = {}) {
    super();
    this.command = opts.command ?? defaultCommand;
    this.stopGraceMs = opts.stopGraceMs ?? 90_000;
  }

  current(): RunRecord | undefined { return this.active?.rec; }

  snapshot(): Snapshot | undefined {
    if (!this.active) return undefined;
    const { rec, live } = this.active;
    return { rec, live: { ...live, log: live.log.slice(-200) }, elapsedMs: Date.now() - Date.parse(rec.startedAt) };
  }

  start(options: RunOptions): RunRecord {
    if (this.active) throw new RunBusyError();
    const args = buildArgs(options);
    const n = this.store.nextN();
    const dir = this.store.runDir(n);
    mkdirSync(dir, { recursive: true });
    const ids = plannedIds(options);
    const rec: RunRecord = { n, startedAt: new Date().toISOString(), state: "running", options, ids, results: [], durationMs: 0 };
    this.store.save(rec);

    const [cmd, cmdArgs] = this.command(args);
    const proc = spawn(cmd, cmdArgs, {
      cwd: ROOT,
      env: { ...process.env, RUN_DIR: dir, RUN_N: String(n), HEADED: options.headed ? "1" : "0", FORCE_COLOR: "0" },
      stdio: ["ignore", "pipe", "pipe"],
    });
    const a = this.active = { rec, live: emptyState(ids), proc, stopRequested: false, stderr: [] as string[], sawEvent: false as boolean };
    a.live.log.push(`Run #${n} dimulai: ${ids.length} tes, Chrome ${options.headed ? "terlihat" : "headless"}`);

    createInterface({ input: proc.stdout! }).on("line", line => {
      const ev = parseLine(line);
      if (!ev) return;
      a.sawEvent = true;
      a.live = applyEvent(a.live, ev);
      this.emit("update", this.snapshot());
    });
    createInterface({ input: proc.stderr! }).on("line", line => {
      a.stderr.push(line);
      if (a.stderr.length > 50) a.stderr.shift();
    });
    proc.on("error", err => a.stderr.push(String(err)));
    proc.on("close", code => this.finish(code));
    this.emit("update", this.snapshot());
    return rec;
  }

  /** Minta berhenti: tes yang sedang berjalan selesai dulu, sisanya dilewati. */
  stop(): void {
    const a = this.active;
    if (!a || a.stopRequested) return;
    a.stopRequested = true;
    writeFileSync(join(this.store.runDir(a.rec.n), "STOP"), new Date().toISOString());
    a.live = { ...a.live, log: [...a.live.log, "Permintaan berhenti diterima. Menunggu tes yang sedang berjalan selesai…"] };
    a.killTimer = setTimeout(() => a.proc.kill("SIGINT"), this.stopGraceMs);
    this.emit("update", this.snapshot());
  }

  private finish(code: number | null) {
    const a = this.active;
    if (!a) return;
    clearTimeout(a.killTimer);
    const failedToStart = !a.sawEvent && code !== 0 && !a.stopRequested;
    const state: RunRecord["state"] = a.stopRequested ? "stopped" : failedToStart ? "error" : "done";
    const reason = state === "stopped" ? "Dihentikan pengguna." : "Tidak dijalankan.";
    const rec: RunRecord = {
      ...a.rec,
      state,
      finishedAt: new Date().toISOString(),
      durationMs: Date.now() - Date.parse(a.rec.startedAt),
      results: finalizeResults(a.live, reason),
      ...(failedToStart ? { error: cleanError(a.stderr.filter(Boolean).slice(-5).join(" ") || `Proses berhenti dengan kode ${code}`) } : {}),
    };
    this.store.save(rec);
    try { writeReport(rec, this.store.runDir(rec.n)); } catch (e) { console.error("Gagal menulis laporan:", e); }
    this.active = undefined;
    this.emit("end", rec);
  }
}
