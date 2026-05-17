import type { TestError } from "@playwright/test/reporter";
import type { z } from "zod";
import { AssertionCategory, ResultClass } from "../schemas/index";

type AssertionCategoryT = z.infer<typeof AssertionCategory>;
type ResultClassT = z.infer<typeof ResultClass>;

const CATEGORY_PATTERNS: Array<[RegExp, AssertionCategoryT]> = [
  [/boundary|selectable|±3|hotel|air|travel|departure|return|check-in|check-out/i, "travel"],
  [/mailto|footer|hours of operation/i, "footer"],
  [/\bBAC\b|BAC\d/, "bac"],
  [/watermark|\+AIAUDIT/i, "watermark"],
  [/decline air|conditional|mandatory follow/i, "conditional"],
  [/registration deadline|date.*not|deadline.*blank|date.*render/i, "dates"],
  [/total|fee|amount|currency|checkout|financial/i, "financial"],
  [/\{\[|data tag|unrendered/i, "data_tags"],
];

export function classifyResult(errors: ReadonlyArray<TestError>): ResultClassT {
  if (errors.length === 0) return "pass";
  const hasAssertion = errors.some(e => Boolean((e as TestError & { matcherResult?: unknown }).matcherResult));
  return hasAssertion ? "assertion_fail" : "hard_fail";
}

export function categorizeError(error: TestError): AssertionCategoryT {
  const text = `${error.message ?? ""}\n${error.stack ?? ""}`;
  for (const [pattern, category] of CATEGORY_PATTERNS) {
    if (pattern.test(text)) return category;
  }
  return "string_consistency";
}

export function isAssertionError(error: TestError): boolean {
  return Boolean((error as TestError & { matcherResult?: unknown }).matcherResult);
}
