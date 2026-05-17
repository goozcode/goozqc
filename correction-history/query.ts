/**
 * Stage 4 — Query Interface.
 *
 * Exposes queryCorrectionHistory(text, filters?, topK?) → CorrectionLookupResult.
 * Called by lib/runTier2Review.ts before the Claude API call so Tier 2 findings
 * can cite prior art from the normalized correction corpus.
 *
 * Requires OPENAI_API_KEY. Returns an empty result gracefully if the API key is
 * absent or the corpus is empty — Tier 2 continues without prior-art context.
 */

import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import OpenAI from "openai";
import { CorrectionRecord, CorrectionLookupResult } from "../schemas/index";

const stage2Dir = join(__dirname, "stage2-normalized");
const EMBEDDING_MODEL = "text-embedding-3-small";
const PATTERN_MIN_MATCHES = 3;
const PATTERN_MIN_SCORE = 0.75;

type ScoredRecord = { record: CorrectionRecord; score: number };

// Module-level corpus cache — loaded once per process
let corpusCache: CorrectionRecord[] | null = null;

function loadCorpus(): CorrectionRecord[] {
  if (corpusCache !== null) return corpusCache;

  if (!existsSync(stage2Dir)) {
    corpusCache = [];
    return corpusCache;
  }

  const files = readdirSync(stage2Dir).filter(f => f.endsWith(".json"));
  const records: CorrectionRecord[] = [];

  for (const file of files) {
    try {
      const raw = JSON.parse(readFileSync(join(stage2Dir, file), "utf8"));
      if (!raw.embedding) continue; // skip records without embeddings
      records.push(CorrectionRecord.parse(raw));
    } catch {
      // Skip malformed records silently
    }
  }

  corpusCache = records;
  return corpusCache;
}

function cosine(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

function emptyResult(query: string): CorrectionLookupResult {
  return CorrectionLookupResult.parse({
    schemaVersion: "1.0.0",
    query,
    queriedAt: new Date().toISOString(),
    matches: [],
    patternDetected: false,
    patternStrength: 0,
  });
}

export async function queryCorrectionHistory(
  text: string,
  filters?: {
    category?: string;
    severity?: string;
    clientAffiliation?: string;
  },
  topK = 5,
): Promise<CorrectionLookupResult> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.warn("OPENAI_API_KEY not set — skipping Correction History lookup");
    return emptyResult(text);
  }

  const corpus = loadCorpus();
  if (corpus.length === 0) {
    return emptyResult(text);
  }

  // Generate query embedding
  const client = new OpenAI({ apiKey });
  const embResponse = await client.embeddings.create({
    model: EMBEDDING_MODEL,
    input: text.slice(0, 8000),
  });
  const queryVec = embResponse.data[0].embedding;

  // Score all records
  let scored: ScoredRecord[] = corpus
    .filter(r => r.embedding && r.embedding.length === 1536)
    .map(record => ({
      record,
      score: cosine(queryVec, record.embedding!),
    }));

  // Apply optional filters
  if (filters?.category) {
    scored = scored.filter(s => s.record.category === filters.category);
  }
  if (filters?.severity) {
    scored = scored.filter(s => s.record.severity === filters.severity);
  }
  if (filters?.clientAffiliation) {
    scored = scored.filter(
      s => s.record.eventMetadata.clientAffiliation === filters.clientAffiliation,
    );
  }

  // Sort descending and take top-K with minimum threshold
  const topMatches = scored
    .sort((a, b) => b.score - a.score)
    .filter(s => s.score > 0.5)
    .slice(0, topK);

  // Pattern detection
  const strongMatches = topMatches.filter(s => s.score > PATTERN_MIN_SCORE);
  const patternDetected = strongMatches.length >= PATTERN_MIN_MATCHES;
  const patternStrength =
    strongMatches.length > 0
      ? strongMatches.reduce((sum, s) => sum + s.score, 0) / strongMatches.length
      : 0;

  // Count frequency — how many corpus records share the same originalText (dedup by content)
  const frequencyMap = new Map<string, number>();
  for (const r of corpus) {
    const key = r.originalText.slice(0, 100);
    frequencyMap.set(key, (frequencyMap.get(key) ?? 0) + 1);
  }

  const matches = topMatches.map(({ record, score }) => ({
    correctionId: record.correctionId,
    similarityScore: Math.round(score * 1000) / 1000,
    summary: `${record.category} issue on ${record.page}: "${record.originalText.slice(0, 80)}"`,
    rationale: record.rationale,
    frequency: frequencyMap.get(record.originalText.slice(0, 100)) ?? 1,
    record,
  }));

  return CorrectionLookupResult.parse({
    schemaVersion: "1.0.0",
    query: text,
    ...(filters ? { filters } : {}),
    queriedAt: new Date().toISOString(),
    matches,
    patternDetected,
    patternStrength: Math.round(patternStrength * 1000) / 1000,
    ...(patternDetected
      ? {
          patternSummary: `${strongMatches.length} similar corrections found across the corpus with avg similarity ${patternStrength.toFixed(2)}.`,
        }
      : {}),
  });
}
