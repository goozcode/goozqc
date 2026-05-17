# Cvent QA Self-Healing Framework — Architecture

> This document is the single source of truth for the project's **architecture** — what the system is, what gets built, in what order, on what stack. Read this first before proposing changes, writing code, or starting new work. All decisions below are finalized unless explicitly revisited.
>
> Operational rules (governance constraints, validation logic the Tier 1 spec enforces, the current manual audit flow, Cvent UI quirks, report formatting) live in [CLAUDE.md](CLAUDE.md). If a rule applies to *every QA run today*, it belongs there; if it describes how the system is *designed*, it belongs here.

---

## 1. What This System Does

An enterprise-grade, self-healing QA automation framework for Cvent registration sites, paired with a React UI control plane for non-technical users.

The system runs fast, automated tests on Cvent registration sites, flags issues to the user, repairs its own scripts when the underlying site changes, and gives an overseer visibility into patterns and audit trails — all without requiring the end user to write or understand code. It learns from a corpus of past corrections so its judgment reflects real human standards, not generic LLM intuition.

---

## 2. Core Philosophy

Four principles drive every architectural decision:

1. **Self-Healing Loop.** The expensive AI explores a site once and writes a cheap, permanent TypeScript script. The script runs every day in ~15 seconds. The AI only wakes up when the script breaks.
2. **Two-Tier Validation.** Deterministic rules (exact strings, dates, IDs, regex) live in TypeScript and run on every test. Semantic judgment (tone, contradictions, ambiguity, cross-page consistency) lives with Claude and runs only when a user asks.
3. **Dynamic Over Hardcoded.** Scripts scrape baselines from the site at runtime (e.g., the Welcome page date) and use relative math for assertions. Never hardcode dates, IDs, or values that the site itself owns.
4. **Precedent-Informed Judgment.** Claude's semantic review is anchored in a vector-indexed corpus of past internal and client correction requests. A finding gains credibility when it matches prior corrections; a pattern emerges when enough matches accumulate.

---

## 3. System Architecture

### High-Level Flow

```
START
  ↓
Setup (once per event): User uploads Source of Truth via UI
  ↓
Trigger: UI button OR cron schedule
  ↓
Fast Test (Tier 1, ~15 sec, every run)
  ↓
Result?
  ├─ Pass → END A: All clear
  ├─ Inconsistency found → User sees flagged issues in UI
  └─ Script crashed → AI repairs broken script → END B: Patched, ready

Separate path (on-demand only):
Trigger → Deep Review (Tier 2, ~5-10 min) → User sees findings in UI
                                          → Backend queue (patterns)

Tier 2 and AI Repair both query:
  - Knowledge Layer (how things work)
  - Correction History Layer (what humans have caught before)
```

### Layers (top to bottom)

**User Interface Layer (React app)**
- Triggers runs (peer with cron)
- Uploads source of truth before launch
- Displays flagged issues to the user
- Surfaces backend queue to overseers (role-gated)
- Provides a Correction History view (searchable, filterable)

**Trigger Layer**
- Cron schedule (recurring runs)
- UI manual trigger (on-demand runs)
- UI "Run Deep Review" button (on-demand Tier 2 only)

**Orchestrator Layer**
- TypeScript (Node), not bash — needs to read/write JSON, version files, route by result class
- Takes a trigger, runs Tier 1, reads result, routes to pass / user flags / AI repair
- Updates patch history when repair occurs

**Tier 1 — Fast Deterministic Tests (~15 sec, every run)**
- `tests/aes-registration.spec.ts` (Playwright, TypeScript)
- Reads env vars (TEST_URL, BAC, +AIAUDIT watermark) and the event's Source of Truth
- Runs deterministic assertions:
  - Cross-page string consistency (e.g., "Hotel" appears identically on Welcome, FAQ, Confirmation)
  - Date math against scraped Welcome page baseline (±3 day travel boundaries)
  - BAC ID format regex ("BAC" + 8 digits + 1 letter)
  - Required field presence
  - +AIAUDIT watermark verification on test emails
- Emits Run Status JSON
- Takes targeted Playwright screenshots on failure

**Tier 2 — Semantic Review (~5–10 min, on-demand only)**
- Claude reads the site plus the Knowledge Layer plus the Correction History Layer plus the event's Source of Truth
- For every potential finding: queries the Correction History Layer first to check whether similar issues have been flagged before, with what rationale, and at what frequency
- Checks for: contradictions across pages, off-brand tone, ambiguous labels, instruction inconsistencies, and anything matching known correction patterns
- Emits Semantic Review JSON with prior-art citations where applicable
- Flags recurring patterns to backend queue separately from user-facing findings

**AI Repair Layer (only on hard fail)**
- Triggered when the Tier 1 script crashes (not on assertion fails)
- Claude reads CLAUDE.md, knowledge base, Cvent docs, failing spec, error trace, screenshot
- Rewrites the broken spec, bumps version, writes to patch history
- Patch log goes to backend queue for audit

**Knowledge Layer (reference — "how things work")**
- `CLAUDE.md` — governance rules and validation logic
- `MASTER_DATA/cvent_knowledge_base.md` — Playwright workarounds for Cvent quirks (React hydration, iframe context, dialog overlays)
- `MASTER_DATA/cvent_platform_docs/` — Cvent technical documentation library (markdown files; RAG deferred until corpus outgrows context)

**Correction History Layer (precedent — "what humans have caught before")**
- `correction-history/raw/` — original Excel files, gitignored, sensitive
- `correction-history/stage1-extracted/` — deterministic JSON extraction per file
- `correction-history/stage2-normalized/` — clean Correction Records, PII scrubbed
- `correction-history/embeddings/` — vector index (Chroma or LanceDB, file-based, local)
- Query interface: `queryCorrectionHistory(text, filters) → CorrectionLookupResult`
- Initially **frozen corpus** (Option A): ingest historical backlog once, query forever. New corrections during operation are logged separately. Live ingestion (Option B) is deferred to Phase 6+.

**Per-Event Source of Truth (read-only input)**
- Lives at `events/{event-id}/source-of-truth.json`
- Uploaded by user via the UI before launch
- Read by both Tier 1 and Tier 2 as a reference for assertions
- Never written to by the system; never modifies CLAUDE.md or the spec

**Output Streams (three distinct destinations)**
- **User-facing flags** (UI) — issues the user needs to act on for *this event*. Includes Tier 1 assertion fails and Tier 2 semantic findings.
- **AI repair queue** — hard fails routed to Claude for spec repair
- **Backend reviewer queue** — patch logs, recurring failure patterns (informed by Correction History matches), governance audit trail. For the overseer, not the user.

---

## 4. Failure Classification

The system recognizes three failure classes, each routed differently:

| Class | Trigger | Routed To | AI Involved? |
|---|---|---|---|
| **Hard fail** | Script crash (element not found, timeout) | AI Repair → patches spec | Yes |
| **Assertion fail** | Deterministic rule violated (wrong BAC format, missing watermark, inconsistent wording) | User-facing flags | No |
| **Semantic fail** | Tier 2 found contradiction, tone issue, ambiguity, or match to prior corrections | User-facing flags + Backend queue if recurring | Already involved (Tier 2 is the source) |

Critically: "fail" is **not** just "did the script crash." Inconsistencies, off-brand phrasing, contradictions with site instructions, violations of the event's Source of Truth, and patterns matching past human-flagged corrections all count as failures even when the script runs cleanly.

---

## 5. Data Contracts (Six JSON Schemas)

All inter-component communication uses these JSON shapes. Define them in `schemas/` before writing dependent code.

1. **Source of Truth** (`events/{id}/source-of-truth.json`) — what the user uploads per event. Event ID, dates, registration types, location, hotel/air/ground policies, BAC pattern, key verbiage that must appear identically across pages, contact info.

2. **Run Status** (written by every Tier 1 run) — Run ID, timestamp, event ID, duration, result class (pass / assertion fail / hard fail), list of assertion failures with details, screenshot paths.

3. **Semantic Review Result** (written by every Tier 2 run) — Review ID, timestamp, event ID, findings array (each with severity, category, page, description, suggested fix, prior-art citations from Correction History), patterns flagged to backend.

4. **Patch History** (written by every AI repair) — Patch ID, timestamp, spec version before/after, failure that triggered it, diff summary, AI reasoning.

5. **Correction Record** (one per normalized correction in the history corpus) — Correction ID, source file/sheet/row, event metadata, page/section, category, severity, original text, corrected text, rationale, tags, embedding vector. PII scrubbed at ingestion time.

6. **Correction Lookup Result** (returned by `queryCorrectionHistory`) — Query text, matches array (each with correction ID, similarity score, summary, rationale, frequency), pattern detection flag, pattern strength.

---

## 6. Technology Stack

**Locked decisions:**

- **Test engine:** Playwright + TypeScript
- **Orchestrator:** Node + TypeScript (replaces bash; needs structured I/O)
- **Frontend:** Vite + React + TypeScript + Tailwind
- **Backend API:** Node + Express, thin layer reading/writing JSON files on disk
- **Storage (initial):** JSON files on disk. No database until it becomes a real bottleneck.
- **AI:** Claude (via API or Claude Code) for repair and Tier 2 review
- **Correction History extraction:** Python (Stage 1, deterministic Excel parsing) + TypeScript/Claude API (Stage 2, LLM-assisted normalization with PII scrubbing)
- **Vector store:** Chroma or LanceDB (file-based, local). Embeddings via OpenAI `text-embedding-3-small` (API embeddings approved; PII is scrubbed before any data leaves the machine, with optional encryption available if a specific corpus warrants it).
- **Deployment (initial):** Local. Hosted later if team access is needed.

**Explicitly rejected:**

- **n8n** — too much for the orchestrator, too little for the UI, adds a dependency the user base wouldn't benefit from
- **RAG / vector store for Cvent platform docs** — deferred. Markdown files are sufficient until the corpus genuinely outgrows context. (Note: RAG **is** used for Correction History — different use case, different decision.)
- **Database** — deferred. Files work fine for the initial scale.
- **Hardcoded test values** — banned. Always scrape or reference the Source of Truth.
- **Local embedding models** — not needed. API embeddings are approved because PII scrubbing happens before embedding, and encryption can be layered on for any future high-sensitivity corpus.
- **Live correction ingestion** — deferred to Phase 6+. Historical corpus is frozen (Option A) for initial build.

---

## 7. Build Phases (Sequenced)

Each phase produces a testable deliverable before the next begins.

**Phase 1 — Data contracts** (1–2 days, no code). Draft the six JSON schemas with realistic samples.

**Phase 2 — Harden Tier 1** (3–5 days). Add the three failure classes, wire in Source of Truth, emit structured Run Status JSON, add spec versioning.

**Phase 3 — Tier 2 semantic review (baseline)** (3–5 days, mostly prompt engineering). Define the review prompt, build the invocation script, test against a real event with known inconsistencies. Initially runs without Correction History; that wires in during Phase 4.5.

**Phase 4 — Orchestrator** (2–3 days). Replace `auto-qa.sh` with a Node script that handles routing, JSON I/O, versioning.

**Phase 4.5 — Correction History Layer** (1–2 weeks). The two-stage ingestion pipeline (see Section 8), embedding generation, query interface, and integration into Tier 2's prompt so findings cite prior art.

**Phase 5 — React app** (1–2 weeks). Vite scaffold → Dashboard → Event setup form → Run history → Flags view → Trigger controls → Correction History browser → Backend queue view (role-gated).

**Phase 6 — Polish (deferred).** Auth and roles, hosted deployment, database, RAG for Cvent docs, **live correction ingestion (Option B)**, recurring pattern detection refinements, notifications, encryption layer for sensitive corpora.

---

## 8. Correction History Ingestion — Two-Stage Approach

The historical corpus of hundreds of Excel sheets is normalized through a two-stage pipeline. This approach is locked because a single LLM pass on raw Excel is more expensive, less auditable, and harder to iterate on.

### Stage 1 — Deterministic Extraction (Python)

`correction-history/normalize.py` reads every Excel file, every sheet, every row. Outputs a raw JSON blob per row to `stage1-extracted/`. No interpretation, just mechanical extraction.

Discards: empty rows, summary rows (below a configurable non-null cell threshold), repeated headers, sheets named "Cover" / "Index" / "Sign-off" / similar non-correction tabs.

Reversible and re-runnable. Cheap.

### Stage 2 — LLM-Assisted Mapping (Claude)

`correction-history/enrich.ts` sends batches of Stage 1 rows to Claude with a structured prompt. Claude:

- Maps free-text correction descriptions to the canonical Correction Record schema
- Identifies category (verbiage / date / logic / layout / data / branding / other), severity, page/section
- Extracts original_text, corrected_text, rationale, tags
- **Scrubs PII in the same pass**: personal names → `[NAME_N]`, client names → `[CLIENT]`, account numbers → `[ACCOUNT_REF]`, emails → `[EMAIL]`, phones → `[PHONE]`. Preserves correction content even when it contains names that are *about* the correction (e.g., "venue name was wrong" stays meaningful).

Outputs to `stage2-normalized/`. The PII-scrubbed records are the only ones that ever get embedded or queried.

### Stage 3 — Embedding Generation

`correction-history/embed.ts` runs normalized records through OpenAI's `text-embedding-3-small` and writes the vector index to `correction-history/embeddings/`.

### Stage 4 — Spot Check

Human review of the first 50–100 normalized records before bulk ingestion. Prompt refinements applied, then the full corpus runs through.

### Query Interface

`correction-history/query.ts` exposes `queryCorrectionHistory(text, filters) → CorrectionLookupResult`. Called by Tier 2 during semantic review, and by the backend queue's pattern detection logic.

---

## 9. Working Norms

When proposing changes or writing code in this Project:

- Reference this document before suggesting architectural changes. If a change contradicts something here, flag the contradiction and discuss before proceeding.
- Default to TypeScript across the stack. Python only where genuinely justified (Stage 1 Excel parsing is the current exception).
- Default to the simplest implementation that satisfies the contract. JSON files over databases. Markdown over RAG (except for Correction History, where RAG is the right tool). Local over hosted. Add complexity only when the simpler option demonstrably fails.
- For Tier 1 rules: if you can write it down, TypeScript should enforce it.
- For Tier 2 review: if it requires judgment or reading between lines, Claude should handle it — and Claude should consult the Correction History Layer before finalizing findings.
- Source of Truth is read-only. Never propose code that writes to it from inside the system.
- Versioning is non-negotiable. Every AI patch bumps the spec version and writes to patch history.
- PII scrubbing happens at ingestion, not at query time. Once a Correction Record is normalized, the PII version is gone from the pipeline.
- Communication style for this user: concise and directive. Established parameters carry forward — do not re-ask. Surface tradeoffs and recommend a path; do not present open-ended menus when a clear recommendation is possible.

---

## 10. Open Questions (Not Yet Decided)

These are flagged so they don't get silently decided:

- **Recurring pattern detection thresholds.** What similarity score and frequency count constitute a "pattern" worth flagging to the backend queue? Will be calibrated empirically once the Correction History Layer is live.
- **Authentication model.** User vs. overseer roles need definition before the backend queue view is built.
- **Hosted vs. local deployment.** Currently local. Decision deferred until team access becomes a real need.
- **Encryption layer for Correction History.** Not needed for current corpus per user direction, but a hook point should exist in the pipeline in case a future corpus requires it.

---

*Last updated: Correction History Layer added (Phase 4.5). Update this document whenever an architectural decision changes.*