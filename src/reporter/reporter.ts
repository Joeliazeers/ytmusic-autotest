import type { FullResult, Reporter, Suite, TestCase, TestResult, TestStep } from "@playwright/test/reporter";
import { EV_PREFIX, type RunEvent } from "./events.ts";

const ID = /TC-[A-Z]{3}-\d{2}/;
const idOf = (t: TestCase) => ID.exec(t.title)?.[0];
const emit = (e: RunEvent) => process.stdout.write(EV_PREFIX + JSON.stringify(e) + "\n");

/** Reporter yang menulis event JSON per baris ke stdout untuk dibaca server panel. */
export default class EventReporter implements Reporter {
  printsToStdio() { return true; }

  onBegin(_config: unknown, suite: Suite) {
    emit({ type: "runBegin", ids: suite.allTests().map(idOf).filter((x): x is string => !!x) });
  }

  onTestBegin(test: TestCase) {
    const id = idOf(test); if (id) emit({ type: "testBegin", id });
  }

  onStepBegin(test: TestCase, _r: TestResult, step: TestStep) {
    const id = idOf(test);
    if (id && step.category === "test.step") emit({ type: "step", id, title: step.title });
  }

  onTestEnd(test: TestCase, result: TestResult) {
    const id = idOf(test); if (!id) return;
    const notes = [...test.annotations, ...((result as any).annotations ?? [])] as { type: string; description?: string }[];
    const actual = notes.filter(a => a.type === "actual").at(-1)?.description
      ?? notes.filter(a => a.type === "skip").at(-1)?.description ?? "";
    const status = result.status === "passed" ? "pass"
      : result.status === "skipped" || result.status === "interrupted" ? "skip" : "fail";
    const att = (name: string) => result.attachments.find(a => a.name === name && a.path)?.path;
    emit({
      type: "testEnd", id, status, durationMs: result.duration,
      actual: status === "skip" && result.status === "interrupted" ? "Dihentikan pengguna." : actual,
      ...(result.error?.message ? { error: result.error.message } : {}),
      ...(att("screenshot") ? { screenshot: att("screenshot") } : {}),
      ...(att("trace") ? { trace: att("trace") } : {}),
    });
  }

  onEnd(result: FullResult) {
    emit({ type: "runEnd", status: result.status });
  }
}
