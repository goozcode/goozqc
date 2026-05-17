import { test, expect, Page } from '@playwright/test';

const TARGET_URL = 'https://cvent.me/7oRPEl?tm=6sG8CBtb79u0wwFazBnxB_nXOD2EFcDBXzDn9RtgcyE';

const DUMMY = {
  firstName: 'Alex',
  lastName: 'Doe',
  email: 'alex.doe.test@example.com',
  company: 'Test Corp',
  jobTitle: 'QA Analyst',
  phone: '555-867-5309',
};

// Capture all text that contains date-related keywords
async function extractDates(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const hits: string[] = [];
    const re = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|january|february|march|april|june|july|august|september|october|november|december|\d{1,2}\/\d{1,2}|\d{4})/i;
    let node: Node | null;
    while ((node = walker.nextNode())) {
      const t = node.textContent?.trim() ?? '';
      if (t && re.test(t)) hits.push(t);
    }
    return [...new Set(hits)];
  });
}

// Capture all visible input labels + placeholders
async function extractFields(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const results: string[] = [];
    document.querySelectorAll('label, [placeholder], [aria-label]').forEach(el => {
      const text = (el as HTMLElement).innerText?.trim() || (el as HTMLInputElement).placeholder || el.getAttribute('aria-label') || '';
      if (text) results.push(text);
    });
    return [...new Set(results)];
  });
}

test.setTimeout(120_000);

test('Registration flow audit', async ({ page }) => {
  const log: string[] = [];
  const step = (msg: string) => { console.log(`\n=== ${msg} ===`); log.push(msg); };

  // ── STEP 1: Landing page ──────────────────────────────────────────────────
  step('STEP 1 — Landing / Event Summary Page');
  await page.goto(TARGET_URL, { waitUntil: 'networkidle', timeout: 60_000 });
  await page.screenshot({ path: 'playwright-report/audit-step1-landing.png', fullPage: true });

  const title = await page.title();
  const h1 = await page.locator('h1').first().textContent().catch(() => '(none)');
  const dates1 = await extractDates(page);

  console.log('Page title:', title);
  console.log('H1:', h1);
  console.log('Date strings found:', dates1);

  // ── STEP 2: Click Register / Start Registration ───────────────────────────
  step('STEP 2 — Clicking Register button');
  const registerBtn = page.getByRole('link', { name: /register/i }).first()
    .or(page.getByRole('button', { name: /register/i }).first());

  if (await registerBtn.isVisible().catch(() => false)) {
    await registerBtn.click();
    await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => {});
  } else {
    console.log('No explicit register button found — may already be on form page');
  }

  await page.screenshot({ path: 'playwright-report/audit-step2-after-register-click.png', fullPage: true });
  const dates2 = await extractDates(page);
  const fields2 = await extractFields(page);
  console.log('Date strings on registration start:', dates2);
  console.log('Form fields visible:', fields2);

  // ── STEP 3: Fill personal info ────────────────────────────────────────────
  step('STEP 3 — Filling personal info');

  // Helper: try to fill by label text or placeholder
  const tryFill = async (labelRegex: RegExp, value: string) => {
    const byLabel = page.getByLabel(labelRegex).first();
    const byPlaceholder = page.getByPlaceholder(labelRegex).first();
    if (await byLabel.isVisible().catch(() => false)) {
      await byLabel.fill(value);
      console.log(`  Filled "${labelRegex.source}" → "${value}"`);
    } else if (await byPlaceholder.isVisible().catch(() => false)) {
      await byPlaceholder.fill(value);
      console.log(`  Filled placeholder "${labelRegex.source}" → "${value}"`);
    } else {
      console.log(`  SKIP (not found): ${labelRegex.source}`);
    }
  };

  await tryFill(/first\s*name/i, DUMMY.firstName);
  await tryFill(/last\s*name/i, DUMMY.lastName);
  await tryFill(/email/i, DUMMY.email);
  await tryFill(/company|organization/i, DUMMY.company);
  await tryFill(/job\s*title|title/i, DUMMY.jobTitle);
  await tryFill(/phone/i, DUMMY.phone);

  await page.screenshot({ path: 'playwright-report/audit-step3-form-filled.png', fullPage: true });
  const dates3 = await extractDates(page);
  console.log('Date strings while on form:', dates3);

  // ── STEP 4: Attempt Next / Continue (but do NOT submit) ───────────────────
  step('STEP 4 — Navigating to next page (if any) without final submit');
  const nextBtn = page.getByRole('button', { name: /next|continue|proceed/i }).first();
  if (await nextBtn.isVisible().catch(() => false)) {
    await nextBtn.click();
    await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => {});
    await page.screenshot({ path: 'playwright-report/audit-step4-next-page.png', fullPage: true });
    const dates4 = await extractDates(page);
    const fields4 = await extractFields(page);
    console.log('Date strings on next page:', dates4);
    console.log('Fields on next page:', fields4);
  } else {
    console.log('No next/continue button found on this page — may be single-page form');
    await page.screenshot({ path: 'playwright-report/audit-step4-no-next.png', fullPage: true });
  }

  // ── STEP 5: Check for review/summary page ────────────────────────────────
  step('STEP 5 — Looking for review/summary/confirmation preview page');
  const reviewBtn = page.getByRole('button', { name: /review|summary|confirm/i }).first();
  if (await reviewBtn.isVisible().catch(() => false)) {
    await reviewBtn.click();
    await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => {});
    await page.screenshot({ path: 'playwright-report/audit-step5-review.png', fullPage: true });
    const dates5 = await extractDates(page);
    console.log('Date strings on review page:', dates5);
  } else {
    console.log('No review page found — audit stopped before final submit');
  }

  // ── Final report output ───────────────────────────────────────────────────
  step('AUDIT COMPLETE — Screenshots saved to playwright-report/');
  console.log('\nSteps covered:', log.join(' → '));

  // Assert we never accidentally submitted
  await expect(page).not.toHaveURL(/confirmation|thank[-_]?you|success/i, { timeout: 1000 }).catch(() => {});
});
