import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { RunStatus } from "../schemas/index";
import { loadSourceOfTruth } from "./loadSourceOfTruth";
import { invokeRepair } from "./aiRepair";

const repoRoot = join(__dirname, "..");
const latestRunStatus = join(repoRoot, "audit_reports", "run-status", "latest.json");

function readRunStatus(): RunStatus {
  const raw = JSON.parse(readFileSync(latestRunStatus, "utf8"));
  return RunStatus.parse(raw);
}

function runTier1(): number {
  const result = spawnSync(
    "npx",
    ["playwright", "test", "tests/aes-registration.spec.ts"],
    { stdio: "inherit", cwd: repoRoot, encoding: "utf8" },
  );
  return result.status ?? 1;
}

function runTier2(triggerRunId: string): void {
  console.log("\n=== Orchestrator: Tier 2 Semantic Review ===");
  spawnSync("npx", ["tsx", "lib/runTier2Review.ts"], {
    stdio: "inherit",
    cwd: repoRoot,
    env: { ...process.env, TRIGGER_RUN_ID: triggerRunId },
    encoding: "utf8",
  });
}

function printHeader(label: string): void {
  console.log(`\n=== Orchestrator: ${label} ===`);
}

function main(): void {
  const withTier2 = process.argv.includes("--tier2");

  printHeader("Tier 1 Run");
  runTier1();

  const rs = readRunStatus();
  const sot = loadSourceOfTruth();

  console.log(`\nEvent   : ${sot.eventName}`);
  console.log(`Run ID  : ${rs.runId}`);
  console.log(`Spec    : v${rs.specVersion}`);
  console.log(`Duration: ${(rs.durationMs / 1000).toFixed(1)}s`);
  console.log(`Result  : ${rs.resultClass.toUpperCase()}`);

  if (rs.resultClass === "pass") {
    console.log("\n✅  All Tier 1 checks passed.");

  } else if (rs.resultClass === "assertion_fail") {
    console.log(`\n⚠️  ${rs.assertionFailures.length} assertion failure(s):\n`);
    for (const f of rs.assertionFailures) {
      console.log(`  [${f.category}] ${f.page}`);
      if (f.expected) console.log(`    Expected : ${f.expected}`);
      if (f.actual)   console.log(`    Actual   : ${f.actual}`);
      console.log(`    Details  : ${f.details}\n`);
    }
    console.log(`Full report: audit_reports/run-status/${rs.runId}.json`);
    process.exitCode = 1;

  } else {
    // hard_fail — invoke AI repair then re-verify
    console.log(`\n🔴  Hard fail — ${rs.hardFailure?.errorClass ?? "Error"}: ${rs.hardFailure?.message ?? ""}`);
    if (rs.hardFailure?.failingSelector) {
      console.log(`    Selector : ${rs.hardFailure.failingSelector}`);
    }
    console.log("\nInvoking AI Repair (claude)…\n");

    try {
      invokeRepair(rs);
    } catch (err) {
      console.error(err instanceof Error ? err.message : err);
      process.exitCode = 1;
      return;
    }

    printHeader("Re-running Tier 1 to verify repair");
    const retryCode = runTier1();

    if (retryCode === 0) {
      console.log("\n✅  Repair successful — Tier 1 now passes.");
    } else {
      const reRs = readRunStatus();
      console.log("\n❌  Repair did not resolve the failure. Investigate manually.");
      console.log(`    Run status: audit_reports/run-status/${reRs.runId}.json`);
      process.exitCode = 1;
    }
  }

  if (withTier2) {
    runTier2(rs.runId);
  }
}

main();
