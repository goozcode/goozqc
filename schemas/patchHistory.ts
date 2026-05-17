import { z } from "zod";

const IsoDateTime = z.string().datetime({ offset: true });
const UuidString = z.string().uuid();
const SemVer = z.string().regex(/^\d+\.\d+\.\d+$/);

const TriggerFailure = z.object({
  errorClass: z.string().min(1),
  message: z.string(),
  failingSelector: z.string().optional(),
});

export const PatchHistory = z.object({
  schemaVersion: z.literal("1.0.0"),
  patchId: UuidString,
  timestamp: IsoDateTime,
  specPath: z.string().min(1),
  versionBefore: SemVer,
  versionAfter: SemVer,
  triggerRunId: UuidString,
  triggerFailure: TriggerFailure,
  diffSummary: z.string().min(1),
  fullDiffPath: z.string().optional(),
  aiReasoning: z.string().min(1),
  claudeModel: z.string().min(1),
  reviewerNotes: z.string().optional(),
});

export type PatchHistory = z.infer<typeof PatchHistory>;
