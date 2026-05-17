/**
 * AES June 2026 — Automated End-to-End Registration
 *
 * Event start/end dates are scraped from the Welcome page at runtime.
 * All hotel/air calendar assertions use ±3 day boundaries derived from those dates.
 * No dates are hardcoded. Incorporates all workarounds from cvent_knowledge_base.md.
 */

import { test, expect, Page } from '@playwright/test';
import { loadSourceOfTruth } from '../lib/loadSourceOfTruth';

// ---------------------------------------------------------------------------
// Spec metadata + Source of Truth
// ---------------------------------------------------------------------------

export const SPEC_VERSION = '1.0.0';
const PAGES_AUDITED = 7;

const sot = loadSourceOfTruth();
const WELCOME_URL  = sot.urls.welcome;
const REGISTER_URL = sot.urls.register;

// ---------------------------------------------------------------------------
// Synthetic profile (watermarked per enterprise governance)
// ---------------------------------------------------------------------------

const PROFILE = {
  personNumber:           '12345678',
  badgeFirstName:         'James',
  badgeLastName:          'Harrington',
  badgeCity:              'Chicago',
  badgeState:             'IL',          // short code for badge State React-Select
  phone:                  '3125550101',
  address:                '123 N Michigan Ave',
  addressCity:            'Chicago',
  addressState:           'Illinois',   // full name for address State/Province React-Select
  addressZip:             '60601',
  emergencyName:          'Sarah Harrington',
  emergencyPhone:         '3125550102',
  emergencyRelation:      'Spouse/Partner',
  dob:                    '06/15/1978',
  gender:                 'Male',
  departureAirportCode:   'ORD',
  destinationAirportCode: 'FLL',
  company:                'AITest',
} as const;

// ---------------------------------------------------------------------------
// Date utilities — all dates derived at runtime, nothing hardcoded
// ---------------------------------------------------------------------------

const MONTH_MAP: Record<string, number> = {
  January: 0, February: 1, March: 2,  April: 3,
  May: 4,     June: 5,     July: 6,   August: 7,
  September: 8, October: 9, November: 10, December: 11,
};

/**
 * Parse event start/end from Welcome page body text.
 * Handles:
 *   "June 22 – 24, 2026"        compact same-month range (en/em dash or hyphen)
 *   "June 22 – June 24, 2026"   repeated-month form
 *   Ordinal suffixes (22nd, 24th) are ignored.
 */
function parseEventDates(text: string): { start: Date; end: Date } {
  const M   = 'January|February|March|April|May|June|July|August|September|October|November|December';
  const D   = `(\\d{1,2})(?:st|nd|rd|th)?`;
  const SEP = `\\s*[–—\\-]\\s*`;

  // Pattern B (more specific — try first): "Month D – Month D, YYYY"
  const patB = new RegExp(`(${M})\\s+${D}${SEP}(${M})\\s+${D},?\\s*(\\d{4})`);
  // Pattern A: "Month D – D, YYYY"
  const patA = new RegExp(`(${M})\\s+${D}${SEP}${D},?\\s*(\\d{4})`);

  let m = text.match(patB);
  if (m) {
    // groups: [full, startMonth, startDay, endMonth, endDay, year]
    return {
      start: new Date(+m[5], MONTH_MAP[m[1]], +m[2]),
      end:   new Date(+m[5], MONTH_MAP[m[3]], +m[4]),
    };
  }
  m = text.match(patA);
  if (m) {
    // groups: [full, month, startDay, endDay, year]
    return {
      start: new Date(+m[4], MONTH_MAP[m[1]], +m[2]),
      end:   new Date(+m[4], MONTH_MAP[m[1]], +m[3]),
    };
  }
  throw new Error(
    `Cannot parse event date range from Welcome page.\nFirst 500 chars:\n${text.slice(0, 500)}`
  );
}

function addDays(d: Date, n: number): Date {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + n);
  return copy;
}

/** Format as Cvent calendar gridcell aria-label: "Mon Jun 22 2026" */
function toAriaLabel(d: Date): string {
  const DAY   = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${DAY[d.getDay()]} ${MONTH[d.getMonth()]} ${d.getDate()} ${d.getFullYear()}`;
}

/** Format as Cvent date input value: "06/22/2026" */
function toInputFormat(d: Date): string {
  return [
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
    d.getFullYear(),
  ].join('/');
}

// ---------------------------------------------------------------------------
// Playwright helpers
// ---------------------------------------------------------------------------

/** Hide the full-screen Dialog overlay that blocks pointer events on Hotel/Travel pages. */
async function dismissOverlay(page: Page): Promise<void> {
  await page.evaluate(() => {
    const el = document.querySelector('.Dialog__placeholder___YB4y4') as HTMLElement | null;
    if (el) el.style.display = 'none';
  });
}

/** Navigate forward via the Cvent forward button ID, bypassing any overlay. */
async function clickNext(page: Page): Promise<void> {
  await dismissOverlay(page);
  await page.evaluate(() => (document.getElementById('forward') as HTMLElement).click());
}

/**
 * Select an option in a Cvent React-Select combobox.
 * fill() alone doesn't open the listbox — must type to filter then click the option.
 */
async function selectReactOption(page: Page, comboboxLabel: string, text: string): Promise<void> {
  await page.getByRole('combobox', { name: new RegExp(comboboxLabel, 'i') }).fill(text);
  await page.getByRole('option', { name: new RegExp(text, 'i') }).first().click();
}

/** Click a radio button via its associated label (avoids Cvent label-intercept pattern). */
async function clickRadio(page: Page, labelContains: string): Promise<void> {
  await page.evaluate((t) => {
    for (const r of document.querySelectorAll<HTMLInputElement>('input[type="radio"]')) {
      const lbl = document.querySelector<HTMLElement>(`label[for="${r.id}"]`);
      if (lbl?.textContent?.includes(t)) { lbl.click(); return; }
    }
  }, labelContains);
}

/**
 * Open the calendar picker for the date input at `inputIndex`
 * (0-based among all [placeholder="mm/dd/yyyy"] inputs on the current page).
 *
 * Hotel page index map:  1 = check-in,  2 = check-out
 * Travel page index map: 0 = DOB,       1 = departure,  2 = return
 */
async function openDatePicker(page: Page, inputIndex: number): Promise<void> {
  await dismissOverlay(page);
  await page.evaluate((idx) => {
    const inputs = document.querySelectorAll<HTMLInputElement>('[placeholder="mm/dd/yyyy"]');
    const target = inputs[idx];
    if (!target) throw new Error(`Date input[${idx}] not found on page`);
    const wrapper = target.closest<HTMLElement>(
      '[class*="dateInput"],[class*="DateInput"],[class*="inputContainer"],[class*="fieldWrapper"]'
    );
    const icon = wrapper?.querySelector<HTMLElement>('[class*="schedule"]');
    if (!icon) throw new Error('Calendar icon not found in date input wrapper');
    icon.click();
  }, inputIndex);
}

/**
 * Click a calendar gridcell by its aria-label (e.g. "Mon Jun 22 2026").
 * Returns true if found and enabled, false if disabled or not present in the current month view.
 */
async function clickCalendarCell(page: Page, ariaLabel: string): Promise<boolean> {
  return page.evaluate((label) => {
    const overlay = document.querySelector('.Dialog__placeholder___YB4y4') as HTMLElement | null;
    if (overlay) overlay.style.display = 'none';
    const cell = Array.from(document.querySelectorAll<HTMLElement>('[role="gridcell"]'))
      .find(c => c.getAttribute('aria-label') === label);
    if (!cell) return false;
    if (cell.getAttribute('aria-disabled') === 'true') return false;
    cell.click();
    return true;
  }, ariaLabel);
}

async function waitForCalendarCells(page: Page): Promise<void> {
  await page.waitForFunction(() => document.querySelectorAll('[role="gridcell"]').length > 0);
}

async function getDateInputValues(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLInputElement>('[placeholder="mm/dd/yyyy"]'))
      .map(i => i.value)
  );
}

// ---------------------------------------------------------------------------
// Test
// ---------------------------------------------------------------------------

test.use({ headless: true });

test('AES June 2026 — complete registration path', async ({ page }, testInfo) => {
  test.setTimeout(180_000);

  // Annotations consumed by the RunStatusReporter
  testInfo.annotations.push({ type: 'spec-version',   description: SPEC_VERSION });
  testInfo.annotations.push({ type: 'pages-audited',  description: String(PAGES_AUDITED) });

  // ── Phase 0: Scrape event dates from Welcome page ─────────────────────────
  await page.goto(WELCOME_URL, { waitUntil: 'domcontentloaded' });
  const welcomeText = await page.evaluate(() => document.body.innerText);
  const { start: eventStart, end: eventEnd } = parseEventDates(welcomeText);

  // All calendar boundaries computed here — extension days come from Source of Truth
  const boundaryEarly = addDays(eventStart, -sot.travelPolicy.hotel.extensionDaysBefore);
  const boundaryLate  = addDays(eventEnd,   +sot.travelPolicy.hotel.extensionDaysAfter);

  console.log(`Scraped event: ${toAriaLabel(eventStart)} – ${toAriaLabel(eventEnd)}`);
  console.log(`±3 window:     ${toAriaLabel(boundaryEarly)} – ${toAriaLabel(boundaryLate)}`);

  // ── Step 1: ID Confirmation ───────────────────────────────────────────────
  await page.goto(REGISTER_URL);
  await expect(page).toHaveURL(/regProcessStep1/);

  await page.getByRole('textbox', { name: /person number/i }).fill(PROFILE.personNumber);
  await page.getByRole('button', { name: 'Next' }).click();

  // Dismiss "Restore saved registration?" modal if it appears
  const resumeDialog = page.getByRole('dialog', { name: /restore saved registration/i });
  if (await resumeDialog.isVisible({ timeout: 3_000 }).catch(() => false)) {
    await page.getByRole('button', { name: 'No' }).click();
  }

  await clickNext(page);
  await expect(page).toHaveURL(/regPage:36fe968c/, { timeout: 15_000 });

  // ── Step 2: Registration Information ─────────────────────────────────────
  await page.getByRole('textbox', { name: /preferred first name for badge/i }).fill(PROFILE.badgeFirstName);
  await page.getByRole('textbox', { name: /preferred last name for badge/i }).fill(PROFILE.badgeLastName);
  await page.getByRole('textbox', { name: /city for badge/i }).fill(PROFILE.badgeCity);
  await selectReactOption(page, 'State for badge', PROFILE.badgeState);

  await page.getByRole('textbox', { name: /mobile phone/i }).fill(PROFILE.phone);
  await page.getByRole('textbox', { name: /work phone/i }).fill(PROFILE.phone);

  await page.getByRole('textbox', { name: /^Address/i }).fill(PROFILE.address);
  await page.getByRole('textbox', { name: /^City$/i }).fill(PROFILE.addressCity);
  await selectReactOption(page, 'State/Province', PROFILE.addressState);
  await page.getByRole('textbox', { name: /zip/i }).fill(PROFILE.addressZip);

  await page.getByRole('textbox', { name: /emergency contact.s full name/i }).fill(PROFILE.emergencyName);
  await page.getByRole('textbox', { name: /emergency contact phone/i }).fill(PROFILE.emergencyPhone);
  await page.getByRole('combobox', { name: /emergency contact relationship/i }).click();
  await page.getByRole('option', { name: PROFILE.emergencyRelation }).click();

  await page.getByRole('combobox', { name: /dietary requirements/i }).click();
  await page.getByRole('option', { name: 'None' }).first().click();
  await page.getByRole('combobox', { name: /medical needs/i }).click();
  await page.getByRole('option', { name: 'None' }).first().click();

  // Consent checkboxes via JS — avoids Cvent label-intercept on checkboxes
  await page.evaluate(() => {
    document.querySelectorAll<HTMLInputElement>('input[type="checkbox"]').forEach(cb => {
      if (!cb.checked) cb.click();
    });
  });

  await clickNext(page);
  await expect(page).toHaveURL(/regPage:2e0b1d7e/, { timeout: 15_000 });

  // ── Step 3: Hotel ─────────────────────────────────────────────────────────
  await clickRadio(page, 'Book now');

  // ±3 validation: check-in lower boundary (must be selectable)
  await openDatePicker(page, 1);
  await waitForCalendarCells(page);
  const earlyCheckInOk = await clickCalendarCell(page, toAriaLabel(boundaryEarly));
  expect(
    earlyCheckInOk,
    `Hotel check-in lower boundary [${toAriaLabel(boundaryEarly)}] (−3 days) must be selectable`
  ).toBe(true);

  // Reset check-in to event start date
  await openDatePicker(page, 1);
  await waitForCalendarCells(page);
  await clickCalendarCell(page, toAriaLabel(eventStart));

  // ±3 validation: check-out upper boundary (must be selectable)
  await openDatePicker(page, 2);
  await waitForCalendarCells(page);
  const lateCheckOutOk = await clickCalendarCell(page, toAriaLabel(boundaryLate));
  expect(
    lateCheckOutOk,
    `Hotel check-out upper boundary [${toAriaLabel(boundaryLate)}] (+3 days) must be selectable`
  ).toBe(true);

  // Reset check-out to event end date
  await openDatePicker(page, 2);
  await waitForCalendarCells(page);
  await clickCalendarCell(page, toAriaLabel(eventEnd));

  // Assert input fields reflect the reset dates
  const hotelDates = await getDateInputValues(page);
  expect(hotelDates[1], 'Hotel check-in input value').toBe(toInputFormat(eventStart));
  expect(hotelDates[2], 'Hotel check-out input value').toBe(toInputFormat(eventEnd));

  // Submit hotel room (overlay bypass required for "Done" button)
  await dismissOverlay(page);
  await page.evaluate(() => {
    Array.from(document.querySelectorAll<HTMLElement>('button'))
      .find(b => b.textContent?.trim() === 'Done')?.click();
  });
  await expect(page.getByText(/ROH Standard Room/i)).toBeVisible({ timeout: 10_000 });
  await clickRadio(page, 'I am NOT extending my stay');

  await clickNext(page);
  await expect(page).toHaveURL(/regPage:5ae81e05/, { timeout: 15_000 });

  // ── Step 4: Travel ────────────────────────────────────────────────────────
  await clickRadio(page, 'Request a flight');
  await expect(page.getByText(/Passenger details/i)).toBeVisible({ timeout: 5_000 });

  await page.getByRole('textbox', { name: /date of birth/i }).fill(PROFILE.dob);
  await page.getByLabel(/gender/i).selectOption(PROFILE.gender);

  // Departure airport — SuggestiveTextbox: pressSequentially fires key events; fill() does not
  const depInput = page.getByRole('textbox', { name: /departure airport/i });
  await depInput.pressSequentially(PROFILE.departureAirportCode, { delay: 80 });
  const ordOption = page.getByRole('button', { name: /O'Hare|ORD/i });
  await ordOption.waitFor({ timeout: 8_000 });
  await ordOption.click();

  // Destination airport — also SuggestiveTextbox if the field is present
  // (pre-populated on some event configurations; skip if not visible)
  const destInput = page.getByRole('textbox', { name: /destination airport|arrival airport/i });
  if (await destInput.isVisible({ timeout: 3_000 }).catch(() => false)) {
    await destInput.pressSequentially(PROFILE.destinationAirportCode, { delay: 80 });
    const fllOption = page.getByRole('button', { name: /Fort Lauderdale|FLL/i });
    await fllOption.waitFor({ timeout: 8_000 });
    await fllOption.click();
  }

  // ±3 validation: departure lower boundary
  await openDatePicker(page, 1);
  await waitForCalendarCells(page);
  const earlyDepartOk = await clickCalendarCell(page, toAriaLabel(boundaryEarly));
  expect(
    earlyDepartOk,
    `Air departure lower boundary [${toAriaLabel(boundaryEarly)}] (−3 days) must be selectable`
  ).toBe(true);

  // Reset departure to event start date
  await openDatePicker(page, 1);
  await waitForCalendarCells(page);
  await clickCalendarCell(page, toAriaLabel(eventStart));

  // ±3 validation: return upper boundary
  await openDatePicker(page, 2);
  await waitForCalendarCells(page);
  const lateReturnOk = await clickCalendarCell(page, toAriaLabel(boundaryLate));
  expect(
    lateReturnOk,
    `Air return upper boundary [${toAriaLabel(boundaryLate)}] (+3 days) must be selectable`
  ).toBe(true);

  // Reset return to event end date
  await openDatePicker(page, 2);
  await waitForCalendarCells(page);
  await clickCalendarCell(page, toAriaLabel(eventEnd));

  // Assert input fields reflect the reset dates
  const travelDates = await getDateInputValues(page);
  expect(travelDates[1], 'Air departure input value').toBe(toInputFormat(eventStart));
  expect(travelDates[2], 'Air return input value').toBe(toInputFormat(eventEnd));

  // Submit air request (overlay bypass required)
  await dismissOverlay(page);
  await page.evaluate(() => {
    Array.from(document.querySelectorAll<HTMLElement>('button'))
      .find(b => b.textContent?.trim() === 'Submit air request')?.click();
  });
  await expect(page.getByText(/Fort Lauderdale/i).first()).toBeVisible({ timeout: 10_000 });

  await clickNext(page);
  await expect(page).toHaveURL(/regPage:3198eae1/, { timeout: 15_000 });

  // ── Step 5: Registration Summary ──────────────────────────────────────────
  await expect(page.getByRole('heading', { name: /registration summary/i })).toBeVisible();
  await expect(page.getByText(/ROH Standard Room/i)).toBeVisible();
  await expect(page.getByText(/Fort Lauderdale/i).first()).toBeVisible();

  await dismissOverlay(page);
  await page.evaluate(() => {
    Array.from(document.querySelectorAll<HTMLElement>('button'))
      .find(b => b.textContent?.trim() === 'Submit')?.click();
  });

  // ── Step 6: Confirmation ──────────────────────────────────────────────────
  await expect(page).toHaveURL(/confirmation/, { timeout: 30_000 });
  await expect(page.getByText(/your registration is confirmed/i)).toBeVisible({ timeout: 15_000 });

  const confirmationNumber = await page.evaluate(() => {
    // Handles blank lines between label and number (observed: "is:\n\nCXN4CFR25CC")
    const match = document.body.innerText.match(/Your confirmation number is[:\s\n]+([A-Z0-9]{6,})/i);
    return match ? match[1].trim() : null;
  });
  expect(confirmationNumber, 'Confirmation number must be present').toBeTruthy();
  expect(confirmationNumber).toMatch(/^[A-Z0-9]{6,}$/);
  console.log(`✅ AES Registration complete. Confirmation: ${confirmationNumber}`);

  // Footer sanity: correct mailto link must appear on confirmation page
  await expect(page.locator(`a[href="${sot.contact.mailtoLink}"]`).first()).toBeVisible();
});
