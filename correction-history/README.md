# `correction-history/` — Precedent Layer

Vector-indexed corpus of past human-flagged corrections. Tier 2 queries this before finalizing findings, so judgments cite prior art instead of leaning on generic LLM intuition. See [../CLAUDE_FRAMEWORK.md](../CLAUDE_FRAMEWORK.md) §3 (Correction History Layer) and §8 (Two-Stage Ingestion).

## Pipeline

```
raw/                      Excel sources (gitignored, sensitive PII)
  ↓ normalize.py          Stage 1 — deterministic row extraction (Python)
stage1-extracted/         Raw JSON per row, no interpretation
  ↓ enrich.ts             Stage 2 — Claude maps to CorrectionRecord + scrubs PII
stage2-normalized/        Clean CorrectionRecord JSON (PII removed)
  ↓ embed.ts              Stage 3 — OpenAI text-embedding-3-small
embeddings/               Vector index (Chroma / LanceDB, file-based, local)
  ↓ query.ts              Query interface
queryCorrectionHistory(text, filters) → CorrectionLookupResult
```

## Files

| File | Stage | Output |
|---|---|---|
| `normalize.py` | 1 — extract | `stage1-extracted/*.json` |
| `enrich.ts` | 2 — normalize + scrub | `stage2-normalized/*.json` |
| `embed.ts` | 3 — vectorize | `embeddings/` index |
| `query.ts` | runtime | `CorrectionLookupResult` (Zod-validated) |

## Rules

- **PII is scrubbed at ingestion, never at query time** (Framework §9). Once a record reaches `stage2-normalized/`, the PII version is gone from the pipeline.
- **Frozen corpus (Option A)** for the initial build — ingest once, query forever. Live ingestion (Option B) deferred to Phase 6+.
- **Stage 4 spot-check** the first 50–100 normalized records by hand before bulk ingestion. Refine the Stage 2 prompt, then re-run the full corpus.
- Output and input shapes are defined in [`../schemas/correctionRecord.ts`](../schemas/correctionRecord.ts) and [`../schemas/correctionLookupResult.ts`](../schemas/correctionLookupResult.ts).
