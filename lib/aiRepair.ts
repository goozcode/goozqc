import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import type { RunStatus } from "../schemas/index";

const repoRoot = join(__dirname, "..");
const patchDir = join(repoRoot, "audit_reports", "patch-history");

function bumpPatch(version: string): string {
  const parts = version.split(".").map(Number);
  parts[2] = (parts[2] ?? 0) + 1;
  return parts.join(".");
}

export function buildRepairPrompt(runStatus: RunStatus): string {
  const hf = runStatus.hardFailure!;
  const nextVersion = bumpPatch(runStatus.specVersion);
  const patchId = randomUUID();
  const patchPath = `audit_reports/patch-history/${patchId}.json`;

  return `The Playwright spec ${runStatus.specPath} (v${runStatus.specVersion}) crashed with a hard fail.

Error class : ${hf.errorClass}
Message     : ${hf.message}
Selector    : ${hf.failingSelector ?? "unknown"}

Stack trace:
${hf.stack}

Your task:
1. Read ${runStatus.specPath} and the Playwright HTML report (playwright-report/index.html).
2. Find exactly what broke. Do not change working assertions — only fix the broken section.
3. Bump SPEC_VERSION from "${runStatus.specVersion}" to "${nextVersion}" in the spec file.
4. Write a PatchHistory JSON to ${patchPath} with this exact shape:
   {
     "schemaVersion": "1.0.0",
     "patchId": "${patchId}",
     "timestamp": "<ISO 8601 with UTC offset, e.g. 2026-05-16T10:00:00-05:00>",
     "specPath": "${runStatus.specPath}",
     "versionBefore": "${runStatus.specVersion}",
     "versionAfter": "${nextVersion}",
     "triggerRunId": "${runStatus.runId}",
     "triggerFailure": {
       "errorClass": "${hf.errorClass}",
       "message": "<one-line summary of the error>",
       "failingSelector": "${hf.failingSelector ?? ""}"
     },
     "diffSummary": "<one sentence describing what you changed in the spec>",
     "aiReasoning": "<your diagnosis and the reasoning behind your fix>",
     "claudeModel": "<the model ID you are running as>"
   }
5. If you discovered a new Cvent UI pattern, append it to MASTER_DATA/cvent_knowledge_base.md.
6. Do not run the tests yourself — the orchestrator will re-run them after you finish.`;
}

export function invokeRepair(runStatus: RunStatus): void {
  mkdirSync(patchDir, { recursive: true });
  const prompt = buildRepairPrompt(runStatus);
  // Pass prompt as a single argument; spawnSync avoids shell interpolation risks.
  const result = spawnSync("claude", [prompt], {
    stdio: "inherit",
    cwd: repoRoot,
    encoding: "utf8",
  });
  if (result.error) {
    throw new Error(
      `claude CLI unavailable: ${result.error.message}. Install Claude Code to enable AI repair.`,
    );
  }
}
