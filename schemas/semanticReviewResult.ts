import { z } from "zod";

const IsoDateTime = z.string().datetime({ offset: true });
const UuidString = z.string().uuid();

export const Severity = z.enum(["critical", "warning", "info"]);

export const FindingCategory = z.enum([
  "verbiage",
  "tone",
  "ambiguity",
  "contradiction",
  "branding",
  "layout",
  "other",
]);

const PriorArtCitation = z.object({
  correctionId: UuidString,
  similarityScore: z.number().min(0).max(1),
  summary: z.string().min(1),
});

const Finding = z.object({
  id: z.string().min(1),
  severity: Severity,
  category: FindingCategory,
  page: z.string().min(1),
  description: z.string().min(1),
  suggestedFix: z.string(),
  confidence: z.number().min(0).max(1),
  priorArtCitations: z.array(PriorArtCitation),
});

const PatternFlag = z.object({
  pattern: z.string().min(1),
  matchingFindingIds: z.array(z.string()),
  matchingCorrectionIds: z.array(UuidString),
  strength: z.number().min(0).max(1),
});

export const SemanticReviewResult = z.object({
  schemaVersion: z.literal("1.0.0"),
  reviewId: UuidString,
  timestamp: IsoDateTime,
  eventId: UuidString,
  triggerRunId: UuidString.optional(),
  durationMs: z.number().int().nonnegative(),
  claudeModel: z.string().min(1),
  findings: z.array(Finding),
  patternsFlagged: z.array(PatternFlag),
});

export type SemanticReviewResult = z.infer<typeof SemanticReviewResult>;
export type Severity = z.infer<typeof Severity>;
export type FindingCategory = z.infer<typeof FindingCategory>;
