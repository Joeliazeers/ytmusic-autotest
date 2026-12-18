import { featureOf } from "../cases.ts";
import type { TestResult, TestStatus } from "../types.ts";

export const EV_PREFIX = "@@EV ";

export type RunEvent =
  | { type: "runBegin"; ids: string[] }
  | { type: "testBegin"; id: string }
  | { type: "step"; id: string; title: string }
  | { type: "testEnd"; id: string; status: TestStatus; durationMs: number; actual: string; error?: string; screenshot?: string; trace?: string }
  | { type: "runEnd"; status: string };

export interface LiveState {
  ids: string[];
  current?: string;
  results: TestResult[];
  log: string[];
}

export const emptyState = (ids: string[]): LiveState => ({ ids, results: [], log: [] });

export function parseLine(line: string): RunEvent | null {
  if (!line.startsWith(EV_PREFIX)) return null;
  try { return JSON.parse(line.slice(EV_PREFIX.length)); } catch { return null; }
}

const ANSI = /\u001b\[[0-9;]*m/g;
export function cleanError(s: string): string {
  const t = s.replace(ANSI, "").trim();
  return t.length > 400 ? t.slice(0, 399) + "…" : t;
}

function describe(e: Extract<RunEvent, { type: "testEnd" }>, prev: TestResult[]): string {
  if (e.actual) return e.actual;
  if (e.status === "pass") return "Sesuai yang diharapkan.";
  if (e.status === "fail") return e.error ? cleanError(e.error) : "Gagal tanpa pesan error.";
  const f = featureOf(e.id);
  const cause = f?.serial && prev.find(r => r.status === "fail" && featureOf(r.id)?.key === f.key);
  return cause ? `Dilewati karena ${cause.id} gagal.` : "Dilewati.";
}

export function applyEvent(s: LiveState, e: RunEvent): LiveState {
  switch (e.type) {
    case "runBegin":
      return { ...s, ids: e.ids.length ? e.ids : s.ids };
    case "testBegin":
      return { ...s, current: e.id, log: [...s.log, `→ ${e.id} dimulai`] };
    case "step":
      return { ...s, log: [...s.log, `   ${e.title}`] };
    case "testEnd": {
      const r: TestResult = {
        id: e.id, status: e.status, durationMs: e.durationMs, actual: describe(e, s.results),
        ...(e.error ? { error: cleanError(e.error) } : {}),
        ...(e.screenshot ? { screenshot: e.screenshot } : {}),
        ...(e.trace ? { trace: e.trace } : {}),
      };
      const word = { pass: "✓ lulus", fail: "✗ gagal", skip: "– dilewati" }[e.status];
      return {
        ...s, current: s.current === e.id ? undefined : s.current,
        results: [...s.results.filter(x => x.id !== e.id), r],
        log: [...s.log, `${word}: ${e.id}${e.status === "pass" ? "" : " — " + r.actual}`],
      };
    }
    case "runEnd":
      return { ...s, current: undefined };
  }
}

/** Hasil akhir berurutan sesuai ids; tes yang tidak sempat jalan ditandai dilewati. */
export function finalizeResults(s: LiveState, reason: string): TestResult[] {
  return s.ids.map(id => s.results.find(r => r.id === id) ?? { id, status: "skip", durationMs: 0, actual: reason });
}
