import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, renameSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { watchFrames } from "../../src/server/live.ts";

const wait = (ms: number) => new Promise(r => setTimeout(r, ms));

test("watchFrames mengirim frame setiap kali file diganti, tidak mengulang frame yang sama", async () => {
  const dir = mkdtempSync(join(tmpdir(), "live-"));
  const file = join(dir, "live.jpg");
  const got: string[] = [];
  const stop = watchFrames(file, 20, buf => { got.push(buf.toString()); });
  await wait(60);
  assert.deepEqual(got, [], "belum ada file, belum ada frame");
  writeFileSync(join(dir, "a.tmp"), "frame1"); renameSync(join(dir, "a.tmp"), file);
  await wait(80);
  writeFileSync(join(dir, "b.tmp"), "frame2"); renameSync(join(dir, "b.tmp"), file);
  await wait(80);
  stop();
  writeFileSync(join(dir, "c.tmp"), "frame3"); renameSync(join(dir, "c.tmp"), file);
  await wait(80);
  assert.deepEqual(got, ["frame1", "frame2"]);
});
