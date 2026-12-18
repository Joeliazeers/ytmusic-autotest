export type FeatureKey = "SRC" | "PLY" | "EXP" | "LIB" | "PLS";
export type TestStatus = "pass" | "fail" | "skip";

export interface Feature {
  key: FeatureKey;
  name: string;
  desc: string;
  needsLogin: boolean;
  serial: boolean;
}

export interface TestCase {
  id: string;
  feature: FeatureKey;
  title: string;
  precondition: string;
  steps: string[];
  expected: string;
}

export interface TestResult {
  id: string;
  status: TestStatus;
  durationMs: number;
  actual: string;
  error?: string;
  screenshot?: string;
  trace?: string;
}

export interface RunOptions {
  features: FeatureKey[];
  headed: boolean;
  stopOnFirstFailure: boolean;
  only?: string[];
}

export type RunState = "running" | "done" | "stopped" | "error";

export interface RunRecord {
  n: number;
  startedAt: string;
  finishedAt?: string;
  state: RunState;
  options: RunOptions;
  /** IDs yang dijadwalkan pada run ini, sesuai urutan */
  ids: string[];
  results: TestResult[];
  durationMs: number;
  error?: string;
}
