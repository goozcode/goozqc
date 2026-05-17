# `tests/` — Tier 1 Deterministic Specs

Fast, deterministic Playwright assertions that run on every trigger (~15 sec). If a rule can be written down — exact strings, dates, IDs, regex, presence — it belongs here. See [../CLAUDE_FRAMEWORK.md](../CLAUDE_FRAMEWORK.md) §3 (Tier 1) and [../CLAUDE.md](../CLAUDE.md) §Core Validation Logic.

## Files

| Spec | Covers |
|---|---|
| `aes-registration.spec.ts` | End-to-end registration assertions for AES June 2026 |
| `registration-audit.spec.ts` | Cross-page string + footer consistency, BAC regex |
| `registration-date-visibility.spec.ts` | ±3 day calendar selectability for Hotel / Air |
| `example.spec.ts` | Playwright scaffold reference |
| `api-smoke.spec.ts` | API ↔ schema ↔ fixture loop: validates that every GET endpoint returns the contract shape declared in [`../schemas/`](../schemas/). Skips cleanly if the API isn't reachable. |

## Conventions

- **No hardcoded dates, IDs, or values the site itself owns** (Framework §2 — Dynamic Over Hardcoded). Scrape baselines from the Welcome page, then assert via relative math.
- Read env vars (`TEST_URL`, `BAC`, watermark) and the event's [`source-of-truth.json`](../events/) at startup; never inline these.
- Watermark every synthetic email with `+AIAUDIT` (CLAUDE.md §Data Watermarking).
- Emit `RunStatus` JSON ([../schemas/runStatus.ts](../schemas/runStatus.ts)) via `RunStatusReporter` from [../lib/RunStatusReporter.ts](../lib/RunStatusReporter.ts).
- On failure: take a targeted Playwright screenshot. The orchestrator routes hard fails to AI Repair using the screenshot path from the Run Status.
- Semantic judgment (tone, contradictions, ambiguity) does **not** belong here — that's Tier 2 ([../lib/runTier2Review.ts](../lib/runTier2Review.ts)).

## Run

```
npx playwright test                    # full Tier 1 sweep
npx playwright test --debug            # interactive
npx playwright test aes-registration   # one spec
npm run test:smoke                     # API ↔ schema smoke (needs `npm run dev:server` running)
```
