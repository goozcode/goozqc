import { z } from "zod";
import { CorrectionRecord, CorrectionCategory, CorrectionSeverity } from "./correctionRecord";

const IsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const IsoDateTime = z.string().datetime({ offset: true });
const UuidString = z.string().uuid();

const LookupFilters = z.object({
  category: CorrectionCategory.optional(),
  severity: CorrectionSeverity.optional(),
  dateRange: z.object({
    from: IsoDate,
    to: IsoDate,
  }).optional(),
  clientAffiliation: z.string().optional(),
});

const LookupMatch = z.object({
  correctionId: UuidString,
  similarityScore: z.number().min(0).max(1),
  summary: z.string().min(1),
  rationale: z.string(),
  frequency: z.number().int().nonnegative(),
  record: CorrectionRecord,
});

export const CorrectionLookupResult = z.object({
  schemaVersion: z.literal("1.0.0"),
  query: z.string().min(1),
  filters: LookupFilters.optional(),
  queriedAt: IsoDateTime,
  matches: z.array(LookupMatch),
  patternDetected: z.boolean(),
  patternStrength: z.number().min(0).max(1),
  patternSummary: z.string().optional(),
});

export type CorrectionLookupResult = z.infer<typeof CorrectionLookupResult>;
