import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { chromium, type Browser } from "@playwright/test";
import Anthropic from "@anthropic-ai/sdk";
import { SemanticReviewResult } from "../schemas/index";
import { loadSourceOfTruth } from "./loadSourceOfTruth";
import { buildSystemPrompt, buildUserPrompt, type PageSnapshot } from "./tier2Prompt";
import { queryCorrectionHistory } from "../correction-history/query";

const repoRoot = join(__dirname, "..");
const outputDir = join(repoRoot, "audit_reports", "semantic-review");
const MODEL = "claude-opus-4-7";
const CVENT_DOMAIN = "web.cvent.com";

function derivePageName(url: string): string {
  try {
    const pathname = new URL(url).pathname;
    const segments = pathname.split("/").filter(Boolean);
    const last = segments[segments.length - 1] ?? "summary";
    // Strip regPage UUIDs down to a readable label
    return last.split(":")[0].replace(/[_-]/g, " ") || "summary";
  } catch {
    return "unknown";
  }
}

async function capturePage(browser: Browser, url: string): Promise<PageSnapshot> {
  const page = await browser.newPage();
  try {
    await page.goto(url, { waitUntil: "networkidle", timeout: 60_000 });
    const content: string = await page.evaluate(() => {
      const body = document.body.innerText ?? "";
      const iframeTexts = Array.from(document.querySelectorAll("iframe")).map(
        (frame) => {
          try {
            return (frame as HTMLIFrameElement).contentDocument?.body?.innerText ?? "";
          } catch {
            return "";
          }
        },
      );
      return [body, ...iframeTexts].filter(Boolean).join("\n");
    });
    return {
      name: derivePageName(url),
      url,
      content: content.trim().slice(0, 10_000),
    };
  } finally {
    await page.close();
  }
}

async function discoverNavLinks(browser: Browser, welcomeUrl: string): Promise<string[]> {
  const page = await browser.newPage();
  try {
    await page.goto(welcomeUrl, { waitUntil: "networkidle", timeout: 60_000 });
    const hrefs: string[] = await page.evaluate((domain: string) => {
      return Array.from(document.querySelectorAll<HTMLAnchorElement>("a[href]"))
        .map((a) => a.href)
        .filter((h) => h.includes(domain));
    }, CVENT_DOMAIN);

    const seen = new Set<string>([welcomeUrl]);
    const navLinks: string[] = [];

    for (const href of hrefs) {
      if (seen.has(href)) continue;
      seen.add(href);
      // Exclude registration form entry points and decline URLs
      if (/regProcessStep|decline|register/i.test(href)) continue;
      navLinks.push(href);
      if (navLinks.length >= 7) break;
    }
    return navLinks;
  } finally {
    await page.close();
  }
}

function extractJsonFromResponse(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("No JSON object found in Claude response");
  }
  return JSON.parse(text.slice(start, end + 1));
}

async function main(): Promise<void> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY environment variable is required");

  const sot = loadSourceOfTruth();
  const knowledgeBase = readFileSync(
    join(repoRoot, "MASTER_DATA", "cvent_knowledge_base.md"),
    "utf8",
  );
  const claudeMd = readFileSync(join(repoRoot, "CLAUDE.md"), "utf8");

  const reviewId = randomUUID();
  const triggerRunId = process.env.TRIGGER_RUN_ID;
  const startedAt = Date.now();

  // Step 1 — capture pages
  console.log("Launching browser…");
  const browser = await chromium.launch({ headless: true });
  let pages: PageSnapshot[];
  try {
    const navLinks = await discoverNavLinks(browser, sot.urls.welcome);
    const urlsToVisit = [sot.urls.welcome, ...navLinks].slice(0, 8);
    console.log(`Capturing ${urlsToVisit.length} pages…`);
    pages = await Promise.all(urlsToVisit.map((url) => capturePage(browser, url)));
  } finally {
    await browser.close();
  }
  console.log(`Pages captured: ${pages.map((p) => p.name).join(", ")}`);

  // Step 2 — query Correction History for prior-art context
  const QUERY_CONCERNS = [
    "footer consistency mailbox name mailto hours of operation",
    "travel extension dates hotel air calendar boundary selectable",
    "BAC corporate ID number format validation",
    "data tag template token unrendered bracket visible",
  ];

  let priorArtContext: string | undefined;
  try {
    console.log("Querying Correction History for prior art…");
    const lookups = await Promise.all(
      QUERY_CONCERNS.map(q => queryCorrectionHistory(q, undefined, 3)),
    );
    const allMatches = lookups
      .flatMap(r => r.matches)
      .filter(m => m.similarityScore > 0.6);
    if (allMatches.length > 0) {
      priorArtContext = allMatches
        .map(m =>
          `[${m.correctionId}] (score ${m.similarityScore.toFixed(2)}) ${m.summary}\n  Rationale: ${m.rationale}`,
        )
        .join("\n\n");
      console.log(`Prior art: ${allMatches.length} relevant correction(s) found.`);
    } else {
      console.log("Prior art: corpus empty or no matches above threshold.");
    }
  } catch {
    console.warn("Correction History unavailable — continuing without prior art.");
  }

  // Step 3 — call Claude
  console.log("Calling Claude for semantic review…");
  const client = new Anthropic({ apiKey });
  const msg = await client.messages.create({
    model: MODEL,
    max_tokens: 8192,
    system: buildSystemPrompt(sot, knowledgeBase, claudeMd, priorArtContext),
    messages: [{ role: "user", content: buildUserPrompt(pages) }],
  });

  const responseText =
    msg.content.find((b): b is Anthropic.TextBlock => b.type === "text")?.text ?? "";

  // Step 4 — parse + validate
  const raw = extractJsonFromResponse(responseText) as { findings?: unknown[] };

  const validated = SemanticReviewResult.parse({
    schemaVersion: "1.0.0",
    reviewId,
    timestamp: new Date().toISOString(),
    eventId: sot.eventId,
    ...(triggerRunId ? { triggerRunId } : {}),
    durationMs: Date.now() - startedAt,
    claudeModel: MODEL,
    findings: raw.findings ?? [],
    patternsFlagged: [],
  });

  // Step 5 — write output
  mkdirSync(outputDir, { recursive: true });
  const json = JSON.stringify(validated, null, 2) + "\n";
  writeFileSync(join(outputDir, `${reviewId}.json`), json, "utf8");
  writeFileSync(join(outputDir, "latest.json"), json, "utf8");

  console.log(`\nReview complete — ${validated.findings.length} finding(s)`);
  console.log(`Output: audit_reports/semantic-review/${reviewId}.json`);
  if (validated.findings.length > 0) {
    for (const f of validated.findings) {
      const icon = f.severity === "critical" ? "🔴" : f.severity === "warning" ? "🟡" : "🔵";
      console.log(`  ${icon} [${f.category}] ${f.page}: ${f.description.slice(0, 80)}`);
    }
  }
}

main().catch((err) => {
  console.error("Tier 2 review failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
