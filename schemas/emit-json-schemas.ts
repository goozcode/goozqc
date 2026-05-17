import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { zodToJsonSchema } from "zod-to-json-schema";
import {
  SourceOfTruth,
  RunStatus,
  SemanticReviewResult,
  PatchHistory,
  CorrectionRecord,
  CorrectionLookupResult,
} from "./index";

const schemas = {
  SourceOfTruth,
  RunStatus,
  SemanticReviewResult,
  PatchHistory,
  CorrectionRecord,
  CorrectionLookupResult,
} as const;

const toKebab = (name: string) =>
  name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

const outDir = join(__dirname, "json");
mkdirSync(outDir, { recursive: true });

for (const [name, schema] of Object.entries(schemas)) {
  const jsonSchema = zodToJsonSchema(schema, {
    name,
    $refStrategy: "root",
    target: "jsonSchema7",
  });
  const outPath = join(outDir, `${toKebab(name)}.schema.json`);
  writeFileSync(outPath, JSON.stringify(jsonSchema, null, 2) + "\n", "utf8");
  console.log(`wrote ${outPath}`);
}
