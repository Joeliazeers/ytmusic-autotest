import { defineConfig } from "@playwright/test";

const reporters: any[] = [["list"]];
if (process.env.RUN_DIR) reporters.push(["./src/reporter/reporter.ts"]);

export default defineConfig({
  testDir: "./tests",
  testMatch: /.*\.spec\.ts/,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  outputDir: process.env.RUN_DIR ? `${process.env.RUN_DIR}/artifacts` : "test-results",
  reporter: reporters,
  use: { actionTimeout: 20_000, navigationTimeout: 45_000 },
});
