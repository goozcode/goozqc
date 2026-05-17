# QA Audit Report: ACTM + MIC Combined Email Audit
## ACTM and Merrill Institutional Consulting Conference (ACTM MIC)

**Event Container:** Advanced Education Symposium June 2026 (Cvent event ID: f02f2e53-e79b-4ec5-bb5e-96788c636ef1)  
**Host:** Bank of America / Merrill Lynch  
**Event Dates:** Tuesday, June 23 – Friday, June 26, 2026  
**Venue:** The Diplomat, Hollywood, Florida  
**Registration Path Tested:** Path 1 - Advisor with Air (Default), Advisor | ACTM MIC  
**Test Profile:** James Harrington | james.harrington.qa01@testmail.dev | 312-555-0101  
**Confirmation Number:** B4NWNTDG9WD  
**Audit Date:** April 28, 2026  
**Auditor:** Claude QA Agent (claude-sonnet-4-6)

---

## Section 1 — Coverage Summary

### Website Pages Audited
- Welcome page (ACTM MIC invitee token)
- Schedule of Events — Tuesday June 23 / Wednesday June 24 / Thursday June 25 / Friday June 26
- General Information (Hotel info, Arrival/departure dates, and all other accordions)
- FAQ (Qualifications, Cancellation policy, and all other accordions)

### Registration Pages Audited
- Email — ACTM MIC invitation email (single combined email)
- Decline page — ACTM MIC path
- ID Confirmation (Person number entry)
- Registration Information (badge, address, emergency contact, dietary/medical, consents)
- Hotel (ROH Standard Room, Jun 23–26)
- Travel / Air Request — Negative path (decline air) + Positive path (ORD → FLL Jun 23 / FLL → ORD Jun 26)
- Registration Summary
- Confirmation page

---

## Section 2 — Audit Findings

| # | Item Flagged | Page Name | Phase | Severity |
|---|---|---|---|---|
| 1 | 🚨 Email: "2026 ACTM and MIC" CTA and "2026 MIC ONLY" CTA share the same Decline form URL (cvent.me/4oGakd) — "MIC ONLY" link routes to a Decline form, not a MIC registration | Email — Link Configuration | Phase 1 | **CRITICAL** |
| 2 | ⚠️ Decline page `<title>` tag reads "Decline Form - Advanced Education Symposium June 2026" — incorrect browser tab title for ACTM MIC invitees | Decline Page | Phase 1 | **MEDIUM** |
| 3 | ⚠️ ACTM MIC Decline page: NO conditional follow-up question displayed after selecting a reason (unlike AES+MIC combined path which had a "Will you be attending MIC?" conditional) | Decline Form — ACTM MIC path | Phase 1 | **LOW** |
| 4 | ⚠️ FAQ: Cancellation instructions reference "June AES Event Headquarters" (JuneAESEvent@bofa.com) instead of "ACTM and MIC Headquarters" — wrong contact for ACTM MIC attendees | FAQ page — Cancellation policy | Phase 2 | **MEDIUM** |
| 5 | ⚠️ FAQ: Qualification question references "AES2026@ml.com" — AES email address surfaced in ACTM MIC FAQ | FAQ page — Qualifications question | Phase 2 | **LOW** |
| 6 | 🚨 (Repeat from prior runs) Decline Air path: selecting "I do not need to book a flight" skips any follow-up question and jumps directly to Registration Summary — no decline reason captured | Travel Page | Phase 3 | **CRITICAL** |
| 7 | ✅ Email sender domain: noreply@events.bankofamerica.com — legitimate BofA domain | Email | Phase 1 | PASS |
| 8 | ✅ No raw Cvent data tags ({[...]}) in email | Email | Phase 1 | PASS |
| 9 | ✅ Decline page: Mandatory "Please let us know why you are unable to attend." field present | Decline Form | Phase 1 | PASS |
| 10 | ✅ Decline page NOT submitted | Decline Form | Phase 1 | PASS |
| 11 | ✅ Welcome page footer: ACTM and MIC Headquarters / merrilliwmevents@ml.com | Welcome Page | Phase 2 | PASS |
| 12 | ✅ Welcome page: Event title "ACTM and Merrill Institutional Consulting Conference" accurate | Welcome Page | Phase 2 | PASS |
| 13 | ✅ Welcome page: Dates "Tuesday, June 23 – Friday, June 26, 2026" accurate | Welcome Page | Phase 2 | PASS |
| 14 | ✅ Welcome page: Venue "The Diplomat, Hollywood, Florida" accurate | Welcome Page | Phase 2 | PASS |
| 15 | ✅ Schedule of Events: All 4 days (Jun 23–26) present with accurate session times | Schedule of Events | Phase 2 | PASS |
| 16 | ✅ General Information: Hotel check-in Jun 23 / check-out Jun 26 correctly displayed | General Information | Phase 2 | PASS |
| 17 | ✅ Hotel cross-phase date validation: Check-in 06/23/2026, Check-out 06/26/2026 match Phase 2 ACTM MIC dates | Hotel Page | Phase 3 | PASS |
| 18 | ✅ Air cross-phase date validation: Departure 06/23/2026, Return 06/26/2026 match Phase 2 ACTM MIC dates | Travel Page | Phase 3 | PASS |
| 19 | ✅ Hotel booked: ROH Standard Room, Jun 23–26, 2026 (Not extending stay) | Hotel Page | Phase 3 | PASS |
| 20 | ✅ Air booked: ORD → FLL Jun 23, 2026 / FLL → ORD Jun 26, 2026 (James Harrington, DOB 01/15/1985, Male) | Travel Page | Phase 3 | PASS |
| 21 | ✅ All 3 consent checkboxes present and checked (photography, attendance, data sharing) | Registration Information | Phase 3 | PASS |
| 22 | ✅ No financial inconsistency — event fully comped; no fees on checkout | Registration Summary | Phase 3 | PASS |
| 23 | ✅ Registration submitted successfully. Confirmation: B4NWNTDG9WD | Confirmation Page | Phase 3 | PASS |
| 24 | ✅ No sessions auto-populated on confirmation page | Confirmation Page | Phase 3 | PASS |

---

## Section 3 — Footer & Architecture

### Global Footer Consistency
| Page | Footer Contact Displayed | Correct? |
|---|---|---|
| Welcome (ACTM MIC) | ACTM and MIC Headquarters / merrilliwmevents@ml.com | ✅ |
| Schedule of Events | ACTM and MIC Headquarters / merrilliwmevents@ml.com | ✅ |
| General Information | ACTM and MIC Headquarters / merrilliwmevents@ml.com | ✅ |
| FAQ | ACTM and MIC Headquarters / merrilliwmevents@ml.com | ✅ |
| All Registration Forms | ACTM and MIC Headquarters / merrilliwmevents@ml.com | ✅ |
| Decline Page (ACTM MIC) | ACTM and MIC Headquarters / merrilliwmevents@ml.com | ✅ |

**Overall Footer Consistency:** ✅ Correct ACTM and MIC contact displayed on all pages

### Agentic Efficiency Post-Mortem
**What worked well:**
- Airport autocomplete pattern (city name + 2000ms wait + `data-cvent-id` list item) applied immediately from Knowledge Base — zero re-discovery time
- DOB calendar picker Escape-key workaround applied pre-emptively — no DOM blocking
- Batching text field fills into single `run-code` calls; confirmed via `inputValue()` checks instead of snapshot rereads
- Negative air path tested efficiently: selected decline, confirmed direct jump to Summary, pressed Previous and re-selected "Request a flight" — minimal commands

**What could improve:**
- The mailing address City and ZIP fields failed silently on the first batch fill (`run-code` with `page.locator('input[aria-label="City"]')`). A dedicated ref-based or `inputValue()` verify step after any compound fill block would catch this earlier instead of requiring a second fill attempt.
- The `[ref=e583]` CSS locator syntax does not work in Playwright `locator()` calls (timed out) — `ref=` is a CLI snapshot annotation, not a real attribute. Never attempt `page.locator('[ref=eXXX]')` in `run-code`.

---

## Section 4 — Execution Telemetry

| Metric | Value |
|---|---|
| Total Pages Audited | 12 (1 email + 4 website + 7 registration) |
| Registration Paths Tested | 1 (ACTM MIC — Advisor with Air, Default) |
| CLI Command Count (approx.) | ~50 |
| Flakiness / Retries | 2 (mailing address fields required second fill pass; "Request a flight" radio required force click) |
| Resume Registration Modals | 0 |
| Cross-Phase Date Validations | 4 (hotel check-in, hotel check-out, air departure, air return) — all PASS |
| Critical Findings | 2 (email link config + air decline missing follow-up) |
| Medium Findings | 2 (page title mismatch + FAQ wrong contact) |
| Low Findings | 2 (decline page no conditional follow-up + FAQ wrong email) |
| Confirmation Number | B4NWNTDG9WD |

---

## Critical Action Items

### 🚨 Priority 1 — Email Link Configuration
The "2026 MIC ONLY" CTA in the ACTM+MIC invitation resolves to the same **Decline form** URL as the "2026 ACTM and MIC" link. Any attendee clicking "MIC ONLY" believes they are registering for MIC only but instead submits a Decline. **This is the third consecutive email in this event container with this misconfiguration (AES+MIC email and ACTM+MIC email both affected).**

**Recommended fix:** Create a distinct Cvent invitee link for the MIC-only path. Audit all remaining event emails for this pattern — the misconfiguration appears systemic.

### 🚨 Priority 2 — Decline Air Missing Follow-Up (Repeat)
On Path 1 (Advisor with Air Default), selecting "I do not need to book a flight" captures no decline reason and jumps directly to Registration Summary. This is a repeat Critical finding from both AES and MIC audit runs. The form configuration for the ACTM MIC path is also missing this conditional field.

---

### 💡 Optimization Recommendations

**System Prompt:**
- Add a rule to `CLAUDE.md`: "Never use `page.locator('[ref=eXXX]')` in `run-code` blocks — the `ref=` attribute is a playwright-cli snapshot annotation and does not exist as a real DOM attribute. Always use ARIA roles, `name` attributes, or `data-cvent-id` selectors in run-code."
- The compound batch fill pattern works for simple fields, but silently fails when `aria-label` values don't match exactly. Add a rule: "After any compound `run-code` fill block, verify at least one filled value with `inputValue()` before proceeding."

**Execution:**
- Address/City/ZIP fields exhibit silent fill failures when targeted by `aria-label` in compound fills. A dedicated sequential fill with `await field.fill(val); await field.inputValue()` check per field is safer than batching all mailing address fields together.

---

*Report generated in Test Mode. All data uses synthetic profiles from `MASTER_DATA/synthetic_profiles.json`. No real PII used.*
