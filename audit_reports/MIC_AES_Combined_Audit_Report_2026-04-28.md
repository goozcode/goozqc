# QA Audit Report: MIC / AES Combined Email Audit
## Merrill Institutional Consulting Conference (MIC) + Advanced Education Symposium (AES)

**Event Container:** Advanced Education Symposium June 2026 (Cvent event ID: f02f2e53-e79b-4ec5-bb5e-96788c636ef1)  
**Host:** Bank of America / Merrill Lynch  
**MIC Dates:** Wednesday, June 24 – Friday, June 26, 2026  
**AES Dates:** Monday, June 22 – Wednesday, June 24, 2026  
**Venue:** The Diplomat, Hollywood, Florida  
**Registration Path Tested (MIC):** Path 1 - Advisor with Air (Default), Advisor | MIC  
**Test Profile:** James Harrington | james.harrington.qa01@testmail.dev | 312-555-0101  
**MIC Confirmation Number:** LHN6G3956XZ  
**Audit Date:** April 28, 2026  
**Auditor:** Claude QA Agent (claude-sonnet-4-6)

---

## Section 1 — Coverage Summary

### Website Pages Audited
- Welcome page (MIC invitee token)
- Schedule of Events — Wednesday June 24 / Thursday June 25 / Friday June 26
- General Information (Hotel info, Airline reservations, Arrival/departure dates)
- FAQ (all accordions expanded)

### Registration Pages Audited
- Email #1 — MIC standalone invitation email
- Email #2 — Combined AES + MIC invitation email
- Decline page — Email #1 (MIC path)
- Decline page — Email #2 (AES & MIC path)
- ID Confirmation (Person number entry)
- Registration Information (badge, address, emergency contact, dietary/medical, consents)
- Hotel (ROH Standard Room, Jun 24–26)
- Travel / Air Request (ORD → FLL Jun 24 / FLL → ORD Jun 26)
- Registration Summary
- Confirmation page

---

## Section 2 — Audit Findings

| # | Item Flagged | Page Name | Phase | Severity |
|---|---|---|---|---|
| 1 | 🚨 Email #2: "2026 AES ONLY" and "2026 AES and MIC" use identical URL (cvent.me/2oGaA2) — registrations cannot be differentiated | Email #2 — Link Configuration | Phase 1 | **CRITICAL** |
| 2 | 🚨 Email #2: "2026 MIC ONLY" and "Decline 2026 AES and MIC" use identical URL (cvent.me/4oGakd) — a registrant clicking "MIC ONLY" is taken to the Decline form, not a MIC registration | Email #2 — Link Configuration | Phase 1 | **CRITICAL** |
| 3 | ⚠️ Email #1 + Email #2 Decline pages: Page `<title>` tag reads "Advanced Education Symposium June 2026" when MIC content is displayed — incorrect browser tab title for MIC invitees | Decline pages (MIC path) | Phase 1 | **MEDIUM** |
| 4 | ⚠️ MIC FAQ: Cancellation instructions reference "June AES Event Headquarters" instead of "MIC Registration Headquarters" — wrong contact for MIC attendees | FAQ page — Cancellation policy | Phase 2 | **MEDIUM** |
| 5 | ⚠️ MIC FAQ: Qualification question references "AES2026@ml.com" — AES email address surfaced in MIC FAQ | FAQ page — Qualifications question | Phase 2 | **LOW** |
| 6 | 🚨 (Repeat from prior run) Decline Air path: selecting "I do not need to book a flight" skips any follow-up question and jumps directly to Registration Summary — no decline reason captured | Travel Page | Phase 3 | **CRITICAL** |
| 7 | ✅ MIC Decline page (Email #1): Mandatory "Why are you unable to attend?" field present | Decline Form — MIC path | Phase 1 | PASS |
| 8 | ✅ Email #2 Decline page: Conditional "Will you be attending MIC?" question present after declining AES | Decline Form — AES & MIC path | Phase 1 | PASS |
| 9 | ✅ Email sender domain: noreply@events.bankofamerica.com — legitimate BofA domain | Both emails | Phase 1 | PASS |
| 10 | ✅ No raw Cvent data tags ({[...]}) in either email | Both emails | Phase 1 | PASS |
| 11 | ✅ Welcome page: Event title, dates (Jun 24–26), venue (The Diplomat, Hollywood, FL) all accurate | Welcome Page | Phase 2 | PASS |
| 12 | ✅ Schedule of Events: All 3 days (Jun 24–26) present with accurate session times | Schedule of Events | Phase 2 | PASS |
| 13 | ✅ General Information: Hotel check-in Jun 24 / check-out Jun 26 correctly displayed | General Information | Phase 2 | PASS |
| 14 | ✅ Hotel cross-phase date validation: Check-in 06/24/2026, Check-out 06/26/2026 match Phase 2 MIC dates | Hotel Page | Phase 3 | PASS |
| 15 | ✅ Air cross-phase date validation: Departure 06/24/2026, Return 06/26/2026 match Phase 2 MIC dates | Travel Page | Phase 3 | PASS |
| 16 | ✅ Hotel booked: ROH Standard Room, Jun 24–26, 2026 | Hotel Page | Phase 3 | PASS |
| 17 | ✅ Air booked: ORD → FLL Jun 24 / FLL → ORD Jun 26 (James Harrington) | Travel Page | Phase 3 | PASS |
| 18 | ✅ All 3 consent checkboxes present and checkable (photography, attendance, data sharing) | Registration Information | Phase 3 | PASS |
| 19 | ✅ Registration submitted successfully. Confirmation: LHN6G3956XZ | Confirmation Page | Phase 3 | PASS |
| 20 | ✅ No sessions auto-populated on confirmation page | Confirmation Page | Phase 3 | PASS |

---

## Section 3 — Footer & Architecture

### Global Footer Consistency
| Page | Footer Contact Displayed | Correct? |
|---|---|---|
| Welcome (MIC) | MIC Registration Headquarters / merrilliwmevents@ml.com | ✅ |
| Schedule of Events | MIC Registration Headquarters / merrilliwmevents@ml.com | ✅ |
| General Information | MIC Registration Headquarters / merrilliwmevents@ml.com | ✅ |
| FAQ | MIC Registration Headquarters / merrilliwmevents@ml.com | ✅ |
| All Registration Forms | MIC Registration Headquarters / merrilliwmevents@ml.com | ✅ |
| Decline Page (MIC Email #1) | MIC Registration Headquarters / merrilliwmevents@ml.com | ✅ |
| Decline Page (Email #2) | June AES Event and MIC Headquarters / JuneAESEvent@bofa.com | ✅ (combined path) |

**Overall Footer Consistency:** ✅ Correct contacts displayed per registration type

### Agentic Efficiency Post-Mortem
**What worked well:**
- Batching all form fills into single `run-code` calls dramatically reduced CLI command count vs. individual `fill` calls
- Airport autocomplete pattern from prior run applied immediately without re-discovery (2s wait + city name + list-5 index)
- Escape key used proactively after DOB entry to prevent calendar overlay blocking

**What could improve:**
- The "State for badge" dropdown uses abbreviations (IL) while "State/Province" for address uses full names (Illinois) — this inconsistency caused a strict mode violation that broke a batch fill. Consider a helper that normalizes the target field before selecting.
- Email #2 link config bugs (CRITICAL items 1 & 2) were only discoverable via URL inspection — no visual difference between the links. Future audits should automate URL comparison of all CTA links in every email.

---

## Section 4 — Execution Telemetry

| Metric | Value |
|---|---|
| Total Pages Audited | 13 (2 emails + 4 website + 7 registration) |
| Registration Paths Tested | 1 (MIC — Advisor with Air, Default) |
| CLI Command Count (approx.) | ~55 |
| Flakiness / Retries | 1 (State for badge strict-mode violation, fixed immediately) |
| Resume Registration Modals | 1 (dismissed with "No") |
| Cross-Phase Date Validations | 4 (hotel check-in, hotel check-out, air departure, air return) — all PASS |
| Critical Findings | 3 (2 email link config + 1 air decline missing follow-up) |
| Medium Findings | 2 (page title mismatch + FAQ wrong contact) |
| Low Findings | 1 (FAQ wrong email address) |
| Confirmation Number | LHN6G3956XZ |

---

## Critical Action Items

### 🚨 Priority 1 — Email #2 Link Configuration
The "2026 MIC ONLY" CTA in the combined AES+MIC invitation resolves to the **Decline form** URL, not a MIC-only registration. Any attendee clicking this button believes they are registering for MIC but instead submits a decline. **This must be fixed before the email goes live.**

**Recommended fix:** Create a distinct Cvent invitee link for the MIC-only path that routes to the MIC registration type selection page. The current note in the email body ("a registration manager will send you the MIC-only invitation under separate cover") is insufficient to prevent accidental declines.

### 🚨 Priority 2 — Decline Air Missing Follow-Up
On Path 1 (Advisor with Air Default), selecting "I do not need to book a flight" requires no explanation and jumps to Registration Summary. For an event where air is the default expectation, this missing conditional logic is a data quality gap.

---

### 💡 Optimization Recommendations

**System Prompt:**
- The `CLAUDE.md` rule "Never use CSS classes for targeting elements" conflicts with the need to find airport suggestion list items by `data-cvent-id` attributes. Consider amending to: "Prefer ARIA refs and roles; use `data-cvent-id` attributes when ARIA roles are absent (e.g., Cvent suggestive text widgets)."

**Execution:**
- Add a standard pre-flight batch that fills all Registration Information fields in a single `run-code` call using a map of field names to synthetic profile values. This would cut that page's CLI interaction from ~15 commands to 1.

---

*Report generated in Test Mode. All data uses synthetic profiles from `MASTER_DATA/synthetic_profiles.json`. No real PII used.*
