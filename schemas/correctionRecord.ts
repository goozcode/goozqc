import { z } from "zod";

const IsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const UuidString = z.string().uuid();

export const CorrectionCategory = z.enum([
  "verbiage",
  "date",
  "logic",
  "layout",
  "data",
  "branding",
  "other",
]);

export const CorrectionSeverity = z.enum(["critical", "warning", "info"]);

const CorrectionSource = z.object({
  file: z.string().min(1),
  sheet: z.string().min(1),
  row: z.number().int().positive(),
  ingestionRunId: UuidString,
});

const ScrubbedEventMetadata = z.object({
  eventDate: IsoDate.optional(),
  clientAffiliation: z.string().optional(),
  pageType: z.string().optional(),
});

export const CorrectionRecord = z.object({
  schemaVersion: z.literal("1.0.0"),
  correctionId: UuidString,
  source: CorrectionSource,
  eventMetadata: ScrubbedEventMetadata,
  page: z.string().min(1),
  section: z.string(),
  category: CorrectionCategory,
  severity: CorrectionSeverity,
  originalText: z.string(),
  correctedText: z.string(),
  rationale: z.string(),
  tags: z.array(z.string()),
  embedding: z.array(z.number()).length(1536).optional(),
  piiScrubbed: z.literal(true),
});

export type CorrectionRecord = z.infer<typeof CorrectionRecord>;
export type CorrectionCategory = z.infer<typeof CorrectionCategory>;
export type CorrectionSeverity = z.infer<typeof CorrectionSeverity>;
