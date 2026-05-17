/**
 * Stage 2 — LLM-Assisted Normalization + PII Scrubbing.
 *
 * Reads all stage1-extracted/*.json files, sends them to Claude in batches of 20,
 * and writes PII-scrubbed CorrectionRecord JSONs to stage2-normalized/.
 *
 * Usage:
 *   ANTHROPIC_API_KEY=... npx tsx correction-history/enrich.ts
 */

import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";
import { CorrectionRecord } from "../schemas/index";

const repoRoot = join(__dirname, "..");
const stage1Dir = join(__dirname, "stage1-extracted");
const stage2Dir = join(__dirname, "stage2-normalized");
const BATCH_SIZE = 20;
const MODEL = "claude-opus-4-7";

const SYSTEM_PROMPT = `You are a normalization engine for event correction records.

Your job: given an array of raw Excel row extractions, map each one to a structured correction record.

Output a JSON array with exactly one object per input row (same order). Each object must have these fields:
- page: which Cvent page the correction applies to (e.g. "Welcome", "FAQ", "Agenda", "Confirmation", "Hotel", "Air Travel", "Ground Transportation", "Registration Form", "Unknown")
- section: subsection or accordion label, or "" if not applicable
- category: one of verbiage | date | logic | layout | data | branding | other
- severity: one of critical | warning | info
  * critical = blocks registration or violates compliance
  * warning = UX or logic issue
  * info = typo or styling
- originalText: the text that was wrong (preserve meaning even after PII scrub)
- correctedText: what it should say (preserve meaning even after PII scrub)
- rationale: why the correction was needed (1–2 sentences)
- tags: array of relevant keyword strings (e.g. ["footer", "mailto", "travel"])
- eventMetadata: { eventDate?: "YYYY-MM-DD", clientAffiliation?: string, pageType?: string }

PII scrubbing rules (apply in the SAME pass as normalization — scrub before writing any field):
- Personal names → [NAME_1], [NAME_2], etc. (sequential within each record)
- Client/company names → [CLIENT]
- Account numbers, BAC codes → [ACCOUNT_REF]
- Email addresses → [EMAIL]
- Phone numbers → [PHONE]
- Preserve correction meaning: "The venue name was wrong" remains meaningful even with names scrubbed.

If a row lacks enough information to form a meaningful correction, output null for that index.

Output ONLY the JSON array. No prose, no markdown fences.`;

interface Stage1Row {
  file: string;
  sheet: string;
  row: number;
  cells: Record<string, string>;
}

async function processBatch(
  client: Anthropic,
  batch: Stage1Row[],
  ingestionRunId: string,
): Promise<void> {
  const msg = await client.messages.create({
    model: MODEL,
    max_tokens: 8192,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: JSON.stringify(batch.map(r => ({ index: batch.indexOf(r), cells: r.cells }))),
      },
    ],
  });

  const text = msg.content.find((b): b is Anthropic.TextBlock => b.type === "text")?.text ?? "";
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start === -1 || end === -1) throw new Error("Claude did not return a JSON array");

  const results: (Record<string, unknown> | null)[] = JSON.parse(text.slice(start, end + 1));

  for (let i = 0; i < batch.length; i++) {
    const raw = results[i];
    if (!raw) continue;

    const correctionId = randomUUID();
    const record = {
      schemaVersion: "1.0.0" as const,
      correctionId,
      source: {
        file: batch[i].file,
        sheet: batch[i].sheet,
        row: batch[i].row,
        ingestionRunId,
      },
      eventMetadata: (raw.eventMetadata as Record<string, string>) ?? {},
      page: raw.page ?? "Unknown",
      section: raw.section ?? "",
      category: raw.category,
      severity: raw.severity,
      originalText: raw.originalText ?? "",
      correctedText: raw.correctedText ?? "",
      rationale: raw.rationale ?? "",
      tags: Array.isArray(raw.tags) ? raw.tags : [],
      piiScrubbed: true as const,
    };

    // Validate without the optional embedding field
    const validated = CorrectionRecord.omit({ embedding: true }).parse(record);
    const outPath = join(stage2Dir, `${correctionId}.json`);
    writeFileSync(outPath, JSON.stringify(validated, null, 2) + "\n", "utf8");
  }
}

async function main(): Promise<void> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY is required");

  mkdirSync(stage2Dir, { recursive: true });

  const stage1Files = readdirSync(stage1Dir).filter(f => f.endsWith(".json"));
  if (stage1Files.length === 0) {
    console.log("No stage1 files found. Run normalize.py first.");
    return;
  }

  // Determine which rows still need processing
  const existingIds = new Set(
    readdirSync(stage2Dir)
      .filter(f => f.endsWith(".json"))
      .map(f => f.replace(".json", "")),
  );

  const rows: Stage1Row[] = stage1Files
    .map(f => JSON.parse(readFileSync(join(stage1Dir, f), "utf8")) as Stage1Row);

  // Build a lightweight dedup key per row (file+sheet+row)
  const existingSources = new Set(
    readdirSync(stage2Dir)
      .filter(f => f.endsWith(".json"))
      .map(f => {
        try {
          const r = JSON.parse(readFileSync(join(stage2Dir, f), "utf8"));
          return `${r.source?.file}|${r.source?.sheet}|${r.source?.row}`;
        } catch { return ""; }
      }),
  );

  const pending = rows.filter(r => !existingSources.has(`${r.file}|${r.sheet}|${r.row}`));

  if (pending.length === 0) {
    console.log("All rows already enriched. Nothing to do.");
    return;
  }

  console.log(`Enriching ${pending.length} rows in batches of ${BATCH_SIZE}…`);
  const client = new Anthropic({ apiKey });
  const ingestionRunId = randomUUID();
  let done = 0;

  for (let i = 0; i < pending.length; i += BATCH_SIZE) {
    const batch = pending.slice(i, i + BATCH_SIZE);
    process.stdout.write(`  batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(pending.length / BATCH_SIZE)}… `);
    await processBatch(client, batch, ingestionRunId);
    done += batch.length;
    process.stdout.write(`done (${done}/${pending.length})\n`);
  }

  console.log(`\nStage 2 complete: ${done} records → ${stage2Dir}`);
}

void main().catch(err => {
  console.error("enrich.ts failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
