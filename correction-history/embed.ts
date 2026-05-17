/**
 * Stage 3 — Embedding Generation.
 *
 * Reads all stage2-normalized/*.json, generates a 1536-dim embedding for each
 * record that doesn't already have one, and updates the file in place.
 *
 * Usage:
 *   OPENAI_API_KEY=... npx tsx correction-history/embed.ts
 */

import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import OpenAI from "openai";
import { CorrectionRecord } from "../schemas/index";

const stage2Dir = join(__dirname, "stage2-normalized");
const BATCH_SIZE = 100;
const EMBEDDING_MODEL = "text-embedding-3-small";

function buildEmbedText(record: Omit<CorrectionRecord, "embedding">): string {
  return [
    record.page,
    record.section,
    record.category,
    record.originalText,
    record.correctedText,
    record.rationale,
    record.tags.join(" "),
  ]
    .filter(Boolean)
    .join(" ")
    .trim()
    .slice(0, 8000);
}

async function main(): Promise<void> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is required");

  mkdirSync(stage2Dir, { recursive: true });

  const files = readdirSync(stage2Dir).filter(f => f.endsWith(".json"));
  if (files.length === 0) {
    console.log("No stage2 records found. Run enrich.ts first.");
    return;
  }

  type RecordWithPath = { path: string; record: CorrectionRecord; text: string };
  const pending: RecordWithPath[] = [];

  for (const file of files) {
    const path = join(stage2Dir, file);
    const raw = JSON.parse(readFileSync(path, "utf8")) as CorrectionRecord;
    if (raw.embedding && raw.embedding.length === 1536) continue;
    pending.push({ path, record: raw, text: buildEmbedText(raw) });
  }

  if (pending.length === 0) {
    console.log(`All ${files.length} records already have embeddings. Nothing to do.`);
    return;
  }

  console.log(`Generating embeddings for ${pending.length} records in batches of ${BATCH_SIZE}…`);
  const client = new OpenAI({ apiKey });
  let done = 0;

  for (let i = 0; i < pending.length; i += BATCH_SIZE) {
    const batch = pending.slice(i, i + BATCH_SIZE);
    process.stdout.write(
      `  batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(pending.length / BATCH_SIZE)}… `,
    );

    const response = await client.embeddings.create({
      model: EMBEDDING_MODEL,
      input: batch.map(b => b.text),
    });

    for (let j = 0; j < batch.length; j++) {
      const { path, record } = batch[j];
      const embedding = response.data[j].embedding;
      const updated = { ...record, embedding };
      // Validate the complete record including the new embedding
      const validated = CorrectionRecord.parse(updated);
      writeFileSync(path, JSON.stringify(validated, null, 2) + "\n", "utf8");
    }

    done += batch.length;
    process.stdout.write(`done (${done}/${pending.length})\n`);
  }

  console.log(`\nStage 3 complete: ${done} embeddings generated.`);
}

void main().catch(err => {
  console.error("embed.ts failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
