# `lib/` — Orchestrator & Runtime Glue

TypeScript orchestrator that replaces the legacy `auto-qa.sh`. Routes triggers to Tier 1, classifies failures, invokes Tier 2 semantic review, and dispatches AI repair. See [../CLAUDE_FRAMEWORK.md](../CLAUDE_FRAMEWORK.md) §3 (Orchestrator Layer) and §7 (Phase 4).

## Files

| File | Role |
|---|---|
| `orchestrate.ts` | Entry point. Takes a trigger, runs Tier 1, reads the Run Status, routes pass / assertion fail / hard fail. |
| `classifyFailure.ts` | Maps a Tier 1 result to one of the three failure classes (Framework §4). |
| `loadSourceOfTruth.ts` | Reads `events/{id}/source-of-truth.json` and validates against the Zod schema. |
| `RunStatusReporter.ts` | Emits the `RunStatus` JSON contract during/after a Tier 1 run. |
| `runTier2Review.ts` | On-demand Tier 2 invocation: assembles context (site + knowledge + corrections + SoT), calls Claude, writes `SemanticReviewResult`. |
| `tier2Prompt.ts` | Prompt template for Tier 2 — kept separate so prompt iteration is one-file. |
| `aiRepair.ts` | Hard-fail path: feeds failing spec + trace + screenshot to Claude, rewrites spec, bumps version, writes `PatchHistory`. |

## Conventions

- Every file emits or consumes a contract from [`../schemas/`](../schemas/). Validate at boundaries with `safeParse`.
- No bash. Structured JSON I/O only.
- Prompts live in their own file (`tier2Prompt.ts`), not interleaved with control flow — iteration is the bottleneck, isolate it.
- Versioning is non-negotiable (Framework §9): every AI patch bumps the spec version and appends to `PatchHistory`.
