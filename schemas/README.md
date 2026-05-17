# `schemas/` — Data Contracts

Single source of truth for every JSON shape passed between components of the Cvent QA Self-Healing Framework. See [../CLAUDE_FRAMEWORK.md](../CLAUDE_FRAMEWORK.md) §5 for the architectural role of these contracts.

## What's here

Six Zod schemas, each with one realistic sample fixture.

| Contract | Source file | Sample | Written by | Read by |
|---|---|---|---|---|
| **Source of Truth** | [sourceOfTruth.ts](sourceOfTruth.ts) | [samples/source-of-truth.aes-june-2026.json](samples/source-of-truth.aes-june-2026.json) | User (via UI upload) | Tier 1, Tier 2 |
| **Run Status** | [runStatus.ts](runStatus.ts) | [samples/run-status.example.json](samples/run-status.example.json) | Tier 1 (every run) | Orchestrator, UI, AI Repair |
| **Semantic Review Result** | [semanticReviewResult.ts](semanticReviewResult.ts) | [samples/semantic-review-result.example.json](samples/semantic-review-result.example.json) | Tier 2 (on demand) | UI, Backend queue |
| **Patch History** | [patchHistory.ts](patchHistory.ts) | [samples/patch-history.example.json](samples/patch-history.example.json) | AI Repair Layer | Backend queue, audit |
| **Correction Record** | [correctionRecord.ts](correctionRecord.ts) | [samples/correction-record.example.json](samples/correction-record.example.json) | Correction History Stage 2 | Tier 2, Lookup |
| **Correction Lookup Result** | [correctionLookupResult.ts](correctionLookupResult.ts) | [samples/correction-lookup-result.example.json](samples/correction-lookup-result.example.json) | `queryCorrectionHistory()` | Tier 2, Backend queue |

## Toolchain (Phase 2 Stage A)

Live and wired:

- `zod` + `zod-to-json-schema` installed (runtime); `typescript` + `tsx` installed (dev).
- [`../tsconfig.json`](../tsconfig.json) at repo root, scoped to `schemas/**/*.ts` (tests retain Playwright defaults).
- [`emit-json-schemas.ts`](emit-json-schemas.ts) converts every Zod schema to a JSON Schema artifact.
- [`json/`](json/) holds the six emitted JSON Schema files. Regenerate any time with `npx tsx schemas/emit-json-schemas.ts`.

Type-check: `npx tsc --noEmit`. Sample fixtures round-trip through `safeParse()` cleanly.

## Adding a new contract

1. Write `schemas/newThing.ts` exporting a Zod schema and inferred type.
2. Add a realistic sample at `samples/new-thing.example.json`. Reuse UUIDs from existing samples when the new contract references them, so the fixture set stays internally consistent.
3. Re-export from [index.ts](index.ts).
4. Bump `schemaVersion` (semver) on the schema if the change is breaking.

## Schema versioning

Every schema carries a top-level `schemaVersion: "1.0.0"` literal. When a breaking change lands:

- Bump the major version in the Zod literal.
- Document the migration in the schema file's leading comment.
- Update every sample fixture to the new version.

Non-breaking additions (new optional field) bump the minor; documentation-only changes bump the patch.

## Cross-references between samples

The six fixtures share a small set of canonical UUIDs so they form one coherent worked example. If you regenerate samples, preserve these:

| Entity | UUID |
|---|---|
| Event (AES June 2026) | `f02f2e53-e79b-4ec5-bb5e-96788c636ef1` |
| Run | `7a3c1d8e-4f6b-4a2c-9e8d-1b3c5d7e9f01` |
| Semantic Review | `b1c2d3e4-f5a6-4b7c-8d9e-0f1a2b3c4d5e` |
| Patch | `2c4e6a8b-1d3f-4e5a-9b7c-8e0f1a2b3c4d` |
| Primary Correction (cited in review & lookup) | `e5d4c3b2-a1f0-4e9d-8c7b-6a5f4e3d2c1b` |
