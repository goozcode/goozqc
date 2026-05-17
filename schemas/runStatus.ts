import { z } from "zod";

const IsoDateTime = z.string().datetime({ offset: true });
const UuidString = z.string().uuid();

export const AssertionCategory = z.enum([
  "footer",
  "travel",
  "bac",
  "dates",
  "conditional",
  "financial",
  "data_tags",
  "string_consistency",
  "watermark",
]);

export const ResultClass = z.enum(["pass", "assertion_fail", "hard_fail"]);

const AssertionFailure = z.object({
  id: z.string().min(1),
  category: AssertionCategory,
  page: z.string().min(1),
  expected: z.string(),
  actual: z.string(),
  screenshotPath: z.string().optional(),
  details: z.string(),
});

const HardFailure = z.object({
  errorClass: z.string().min(1),
  message: z.string(),
  stack: z.string(),
  screenshotPath: z.string().optional(),
  failingSelector: z.string().optional(),
});

export const RunStatus = z.object({
  schemaVersion: z.literal("1.0.0"),
  runId: UuidString,
  timestamp: IsoDateTime,
  eventId: UuidString,
  specPath: z.string().min(1),
  specVersion: z.string().regex(/^\d+\.\d+\.\d+$/),
  durationMs: z.number().int().nonnegative(),
  resultClass: ResultClass,
  assertionFailures: z.array(AssertionFailure),
  hardFailure: HardFailure.optional(),
  telemetry: z.object({
    cliCalls: z.number().int().nonnegative(),
    retries: z.number().int().nonnegative(),
    pagesAudited: z.number().int().nonnegative(),
    syntheticProfileId: z.number().int().positive(),
  }),
  environment: z.object({
    testUrl: z.string().url(),
    watermark: z.string(),
    nodeVersion: z.string(),
    playwrightVersion: z.string(),
  }),
});

export type RunStatus = z.infer<typeof RunStatus>;
export type AssertionCategory = z.infer<typeof AssertionCategory>;
export type ResultClass = z.infer<typeof ResultClass>;
