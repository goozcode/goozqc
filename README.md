# goozqc — Cvent QA Self-Healing Framework

Enterprise QA automation for Cvent registration sites: deterministic Tier 1 tests run every day in ~15s, Claude-powered Tier 2 semantic review runs on-demand, the system repairs its own scripts when the underlying site changes, and a React UI gives non-technical users a control plane.

## Start here

| Read | When |
|---|---|
| [CLAUDE_FRAMEWORK.md](CLAUDE_FRAMEWORK.md) | Architecture — what the system *is*, what gets built, in what order, on what stack. |
| [CLAUDE.md](CLAUDE.md) | Operational rules — governance constraints, validation logic, Cvent UI conventions, report format. |
| [app/README.md](app/README.md) | UI ↔ API ↔ schema mapping (control plane). |
| [schemas/README.md](schemas/README.md) | The six JSON data contracts that glue every component together. |

## Layout

```
lib/                 Orchestrator + Tier 2 review + AI repair (TypeScript, replaces auto-qa.sh)
tests/               Playwright Tier 1 specs
schemas/             Zod contracts + emitted JSON Schema + sample fixtures
correction-history/  4-stage pipeline: normalize.py → enrich.ts → embed.ts → query.ts
events/{id}/         Per-event Source of Truth (read-only inputs)
MASTER_DATA/         Knowledge base, synthetic profiles, improvement log
audit_reports/       Audit run outputs + run-status JSON
app/server/          Express API
app/client/          Vite + React + Tailwind UI
```

## Scripts

| Command | Purpose |
|---|---|
| `npx playwright test` | Run Tier 1 specs |
| `npx playwright test --debug` | Debug Tier 1 |
| `npm run test:smoke` | API ↔ schema smoke (requires `dev:server` running) |
| `npm run dev:server` | Start API on :3001 |
| `npm run dev:client` | Start Vite dev server |
| `npm run build` | Build React client for production |
| `npm start` | Serve built client behind the API |
| `npx tsc --noEmit` | Type-check schemas + lib |
| `npx tsx schemas/emit-json-schemas.ts` | Regenerate JSON Schema artifacts |
