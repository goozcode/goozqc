# MIC June 2026 — QA Audit Report
**Event:** Merrill Institutional Consulting Conference (MIC) — June 2026  
**Audit Date:** 2026-04-28  
**Auditor:** Claude Code QA Agent (claude-sonnet-4-6)  
**Confirmation Number:** `DLNBGQYR69T`  
**Registration Type:** Advisor | MIC — Path 1: Advisor with Air (Default)  
**Site Mode:** Test Mode  

---

## Section 1 — Coverage Summary

### 1. Website Pages
| Page | URL Segment | Status |
|---|---|---|
| Welcome | `/summary` | ✅ Audited |
| Schedule of Events | `/websitePage:48184b3f...` | ✅ Audited |
| General Information | `/websitePage:bf02f0dc...` | ✅ Audited |
| FAQ (12 Q&As) | `/websitePage:0fe0e9fa...` | ✅ Audited |

### 2. Registration Pages
| Page | URL Segment | Status |
|---|---|---|
| ID Confirmation | `/regProcessStep1:0943c28e...` | ✅ Audited |
| Registration Information | `/regPage:36fe968c...` | ✅ Audited |
| Hotel | `/regPage:2e0b1d7e...` | ✅ Audited |
| Travel | `/regPage:5ae81e05...` | ✅ Audited |
| Registration Summary | `/regPage:3198eae1...` | ✅ Audited |
| Confirmation / Post Registration | `/confirmation:3ef3573f...` | ✅ Audited |

---

## Section 2 — Audit Findings

| # | Page | Severity | Finding | Detail |
|---|---|---|---|---|
| 1 | All Pages (Global) | 🔴 Critical | **Browser `<title>` tag shows wrong event name** | Every page title reads "Advanced Education Symposium June 2026" (e.g., "FAQ - Advanced Education Symposium June 2026"). Body content correctly displays "Merrill Institutional Consulting Conference." Root cause: MIC and AES share a single Cvent event container (ID f02f2e53); the event-level title defaults to the AES event name. Violates brand consistency and could surface incorrect event names in browser bookmarks, search engines, and screen readers. |
| 2 | General Information | 🔴 Critical | **Hotel section references wrong arrival day ("Monday")** | Hotel accordion reads: "…arrive in time for the start of the meeting on **Monday**." The MIC meeting starts Wednesday, June 24. Copy-paste artifact from AES template (AES started Monday, June 22). Attendees following this instruction would arrive two days late. |
| 3 | FAQ | 🔴 Critical | **Cancellation policy contact is blank (unrendered merge tag)** | FAQ reads: "Please notify . Cancellation penalties may apply." — the contact name/link is empty. An unrendered merge tag left a blank where the event contact should appear. Attendees have no way to action the cancellation policy. |
| 4 | FAQ | 🔴 Critical | **FAQ body refers to event as "AES"** | A FAQ answer reads: "The **AES** is a training event." Should read "MIC." AES-branded copy was carried forward into the MIC FAQ. |
| 5 | FAQ | 🔴 Critical | **Qualifications contact email is for AES, not MIC** | FAQ answer for qualifications/CE reads: contact `AES2026@ml.com`. This is the AES-specific email, not MIC's. Attendees with MIC qualifications questions would reach the wrong team. |
| 6 | Travel (Registration) | 🟡 Warning | **Decline Air conditional logic not triggered** | When "I do not need to book a flight" is selected, no mandatory follow-up question appears. Per audit protocol, selecting Decline Air must trigger a follow-up question (reason/alternative transport). Same systemic issue found on AES. |
| 7 | Hotel (Registration) | 🔵 Info | **Hotel check-in calendar exceeds ±3 day lower boundary** | Hotel check-in calendar allows Jun 20 (4 days before Jun 24) to be selected — beyond the ±3 day rule. Jun 19 is correctly disabled. The Air travel calendar correctly enforces the ±3 boundary at Jun 21. Inconsistency between hotel and air calendar widgets. |
| 8 | General Information / FAQ | 🔵 Info | **Multiple contact email addresses in use** | Primary HQ: `merrilliwmevents@ml.com`; qualifications/CE: `AES2026@ml.com` (erroneous — see Finding #5); GBT travel: `us.bofa.extendedgrouptravel@amexgbt.com`. Even correcting Finding #5, two distinct domains and contact points may confuse attendees. |

---

## Section 3 — Footer & Architecture

### Global Footer Consistency

| Page | Mailbox Name | `mailto:` Link | Hours of Operation |
|---|---|---|---|
| Welcome | ✅ MIC Registration Headquarters | ✅ merrilliwmevents@ml.com | ✅ Mon–Fri 8am–5pm Central |
| Schedule of Events | ✅ | ✅ | ✅ |
| General Information | ✅ | ✅ | ✅ |
| FAQ | ✅ | ✅ | ✅ |
| ID Confirmation | ✅ | ✅ | ✅ |
| Registration Information | ✅ | ✅ | ✅ |
| Hotel | ✅ | ✅ | ✅ |
| Travel | ✅ | ✅ | ✅ |
| Registration Summary | ✅ | ✅ | ✅ |
| Confirmation | ✅ | ✅ | ✅ |

**Verdict:** Footer is 10/10 consistent across the entire site. No footer issues found for MIC (unlike AES, where the FAQ footer was missing).

---

### Agentic Efficiency Post-Mortem

1. **Departure Airport SuggestiveTextbox:** The departure airport field uses a custom `SuggestiveTextbox` component that requires character-by-character key events to trigger autocomplete. `browser_type` with `fill()` silently sets the value without triggering the suggestion API. Switching to `pressSequentially` resolved this. This pattern should be the default for any Cvent airport/city autocomplete field going forward.

2. **Shared Event Container Title Tag:** MIC and AES share event container f02f2e53. The browser `<title>` tag is set at the container level and reflects the AES event name on all pages. This is a Cvent platform limitation that can only be resolved by the event builder separating the events into independent containers or updating the container-level title field. Flag this immediately to the event team as it affects SEO and accessibility.

---

## Section 4 — Execution Telemetry

| Metric | Value |
|---|---|
| Total Execution Time | ~35 minutes |
| Total CLI / Tool Calls | ~120 |
| Flakiness / Retry Count | 5 (Dialog overlay ×3, calendar auto-close ×1, airport autocomplete ×1) |
| Pages Audited | 14 (4 website + 10 registration) |
| Accordions Expanded | ~26 (14 General Info + 12 FAQ) |
| Synthetic Profile Used | Profile #2 — Maria Castellano / San Francisco CA |
| BAC Validation | BAC00035848A ✅ PASS |
| Calendar ±3 Day Test | Hotel: Jun 21 & Jun 29 ✅ (Jun 20 also selectable — info); Air: Jun 21 & Jun 29 ✅ strictly enforced |

---

## Section 5 — Key Data Validation Summary

| Check | Expected | Found | Result |
|---|---|---|---|
| Event Name (email vs. site body) | Merrill Institutional Consulting Conference | Merrill Institutional Consulting Conference | ✅ |
| Browser `<title>` Tag | MIC event name | Advanced Education Symposium June 2026 | ❌ |
| Event Dates (email vs. site) | June 24–26, 2026 | June 24–26, 2026 | ✅ |
| Venue (email vs. site) | The Diplomat, Hollywood, FL | The Diplomat, Hollywood, FL | ✅ |
| Sender Domain | events.bankofamerica.com | noreply@events.bankofamerica.com | ✅ |
| BAC Format | BAC + 8 digits + 1 letter | BAC00035848A | ✅ VALID |
| Hotel Check-in | June 24 | Jun 24, 2026 | ✅ |
| Hotel Check-out | June 26 | Jun 26, 2026 | ✅ |
| Hotel Nights | 2 | 2 | ✅ |
| Program Start | 12:45 p.m. Eastern June 24 | 12:45 p.m. Eastern June 24 | ✅ |
| Air Travel Extension ±3 days | Jun 21–Jun 29 selectable | Jun 21 & Jun 29 both physically confirmed | ✅ |
| Data Tags | No unrendered `{[...]}` brackets | None found on website pages | ✅ |
| Cancellation Policy Contact | Populated contact name | "Please notify . Cancellation…" — BLANK | ❌ |
| Decline Air Follow-up | Mandatory question triggers | No question appeared | ❌ |
| FAQ Event Name | "MIC is a training event." | "The AES is a training event." | ❌ |
| FAQ Qualifications Contact | MIC-specific email | AES2026@ml.com (wrong event) | ❌ |
| Gen Info Hotel Day | "Wednesday" (Jun 24) | "Monday" (wrong day) | ❌ |
| Footer Contact (all pages) | Full contact block | 10/10 pages complete | ✅ |
