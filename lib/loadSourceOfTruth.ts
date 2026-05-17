import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SourceOfTruth } from "../schemas/index";

export type { SourceOfTruth } from "../schemas/sourceOfTruth";

const DEFAULT_SLUG = "aes-june-2026";

export function loadSourceOfTruth(
  slug: string = process.env.EVENT_SLUG ?? DEFAULT_SLUG,
): SourceOfTruth {
  const path = join(__dirname, "..", "events", slug, "source-of-truth.json");
  const raw = JSON.parse(readFileSync(path, "utf8"));
  const result = SourceOfTruth.parse(raw);
  const targetUrl = process.env.TARGET_URL;
  if (targetUrl) {
    return { ...result, urls: { ...result.urls, welcome: targetUrl } };
  }
  return result;
}
