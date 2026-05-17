# `app/` — UI Control Plane

The user-facing half of the framework. Express API (`server/`) serves a Vite + React + Tailwind SPA (`client/`) and exposes the JSON contracts from [`../schemas/`](../schemas/) over HTTP. See [../CLAUDE_FRAMEWORK.md](../CLAUDE_FRAMEWORK.md) §3 (User Interface Layer) and §7 (Phase 5) for the architectural role.

## Page ↔ API ↔ schema map

Every page reads one or more JSON contracts via the API. When adding a screen, find the contract first, route second, page third.

| Page (`client/src/pages/`) | API route (`server/routes/`) | Contract (`schemas/`) | Framework concept |
|---|---|---|---|
| `Dashboard.tsx` | `GET /api/runs/latest`, `GET /api/reviews/latest` | `RunStatus`, `SemanticReviewResult` | Overview of last Tier 1 + Tier 2 |
| `RunHistory.tsx` | `GET /api/runs`, `GET /api/runs/:id` | `RunStatus` | Tier 1 emissions over time |
| `FlagsView.tsx` | `GET /api/runs/:id`, `GET /api/reviews/:id` | `RunStatus`, `SemanticReviewResult` | User-facing flags (assertion + semantic) |
| `TriggerControls.tsx` | `POST /api/trigger/tier1`, `POST /api/trigger/tier2`, `GET /api/trigger/:jobId` | — | Manual trigger peer to cron |
| `CorrectionBrowser.tsx` | `GET /api/corrections/search` | `CorrectionLookupResult`, `CorrectionRecord` | Correction History Layer browse |
| `PatchHistory.tsx` | `GET /api/patches` | `PatchHistory` | AI Repair audit trail |
| `EventConfig.tsx` | `GET /api/events`, `GET/PUT /api/events/:slug/sot` | `SourceOfTruth` | Per-event upload before launch |

## Server

- Entry: [`server/index.ts`](server/index.ts) — mounts the six routers under `/api/*`, serves the built client from `dist/client/` with SPA fallback.
- Routes are thin: read/write JSON files on disk (per Framework §6 — no database). Validate at the boundary with the matching Zod schema from `../schemas/`.
- Trigger jobs are in-memory (`server/routes/trigger.ts`) — fine for local/single-process; persist if/when Phase 6 hosts the API.

## Client

See [client/README.md](client/README.md) for component conventions, Tailwind tokens, and how to add a new page.

## Adding a new page

1. Define or pick the contract in [`../schemas/`](../schemas/).
2. Add a thin route in `server/routes/` that reads the relevant JSON file(s) and returns the contract shape.
3. Create `client/src/pages/NewPage.tsx`, fetch on mount, render via existing primitives in `client/src/components/`.
4. Add the tab to `NavBar.tsx` and wire it in `App.tsx`.
5. Update the table above.
