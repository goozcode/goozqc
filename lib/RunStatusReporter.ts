import { writeFileSync, mkdirSync } from "node:fs";
import { join, relative } from "node:path";
import { randomUUID } from "node:crypto";
import type {
  Reporter,
  FullConfig,
  Suite,
  TestCase,
  TestResult,
  TestError,
} from "@playwright/test/reporter";
import { RunStatus } from "../schemas/index";
import { loadSourceOfTruth, type SourceOfTruth } from "./loadSourceOfTruth";
import {
  classifyResult,
  categorizeError,
  isAssertionError,
} from "./classifyFailure";

const repoRoot = join(__dirname, "..");
const outputDir = join(repoRoot, "audit_reports", "run-status");
const playwrightVersion = require("@playwright/test/package.json").version as string;

type MatcherErr = TestError & {
  matcherResult?: { expected?: unknown; actual?: unknown };
};

function extractExpected(err: TestError): string {
  const mr = (err as MatcherErr).matcherResult;
  return mr && "expected" in mr ? String(mr.expected) : "";
}

function extractActual(err: TestError): string {
  const mr = (err as MatcherErr).matcherResult;
  return mr && "actual" in mr ? String(mr.actual) : "";
}

function extractErrorClass(err: TestError): string {
  const source = err.stack ?? err.message ?? "";
  const m = source.match(/^([A-Za-z]+(?:Error|Exception))(?::|\b)/);
  return m ? m[1] : "Error";
}

function extractFailingSelector(err: TestError): string | undefined {
  const text = `${err.message ?? ""}\n${err.stack ?? ""}`;
  const m = text.match(/locator\(['"`]([^'"`]+)['"`]\)/);
  return m ? m[1] : undefined;
}

export default class RunStatusReporter implements Reporter {
  private runId = randomUUID();
  private startedAt = Date.now();
  private sot!: SourceOfTruth;
  private specPath = "";
  private specVersion = "0.0.0";
  private pagesAudited = 0;
  private retries = 0;
  private collected: Array<{ test: TestCase; result: TestResult }> = [];

  printsToStdio(): boolean {
    return false;
  }

  onBegin(_config: FullConfig, _suite: Suite): void {
    this.sot = loadSourceOfTruth();
    this.startedAt = Date.now();
    this.runId = randomUUID();
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    this.specPath = relative(repoRoot, test.location.file);
    for (const ann of test.annotations) {
      if (ann.type === "spec-version" && ann.description) {
        this.specVersion = ann.description;
      }
      if (ann.type === "pages-audited" && ann.description) {
        const n = Number(ann.description);
        if (Number.isFinite(n)) this.pagesAudited = n;
      }
    }
    this.retries += result.retry;
    this.collected.push({ test, result });
  }

  async onEnd(): Promise<void> {
    const allErrors: TestError[] = this.collected.flatMap(c => c.result.errors);
    const resultClass = classifyResult(allErrors);

    const assertionFailures = allErrors
      .filter(isAssertionError)
      .map((err, i) => ({
        id: `assertion-${this.runId.slice(0, 8)}-${i}`,
        category: categorizeError(err),
        page: "unknown",
        expected: extractExpected(err),
        actual: extractActual(err),
        details: (err.message ?? "").trim() || "(no message)",
      }));

    const firstHard = allErrors.find(e => !isAssertionError(e));
    const hardFailure = firstHard
      ? {
          errorClass: extractErrorClass(firstHard),
          message: firstHard.message ?? "",
          stack: firstHard.stack ?? "",
          failingSelector: extractFailingSelector(firstHard),
        }
      : undefined;

    const status = {
      schemaVersion: "1.0.0" as const,
      runId: this.runId,
      timestamp: new Date().toISOString(),
      eventId: this.sot.eventId,
      specPath: this.specPath || "tests/aes-registration.spec.ts",
      specVersion: this.specVersion,
      durationMs: Date.now() - this.startedAt,
      resultClass,
      assertionFailures,
      ...(hardFailure ? { hardFailure } : {}),
      telemetry: {
        cliCalls: 0,
        retries: this.retries,
        pagesAudited: this.pagesAudited,
        syntheticProfileId: 1,
      },
      environment: {
        testUrl: this.sot.urls.welcome,
        watermark: "+AIAUDIT",
        nodeVersion: process.version,
        playwrightVersion,
      },
    };

    const validated = RunStatus.parse(status);
    mkdirSync(outputDir, { recursive: true });
    const json = JSON.stringify(validated, null, 2) + "\n";
    writeFileSync(join(outputDir, `${this.runId}.json`), json, "utf8");
    writeFileSync(join(outputDir, "latest.json"), json, "utf8");
  }
}
