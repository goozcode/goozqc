
---
## Session: AES June 2026 | Date: 2026-04-28

### PHASE 1 — Email Auditor COMPLETE

**URL Audited:** https://www.cvent.com/Pub/WebEmails/WebEmail.aspx?te=CF5D7B47-C29E-488B-9670-5A7D6C6C6B0A&ti=5C04EF9A-D448-47FF-8514-816C632551A0&tc=E065D755-D715-4EBE-81C2-76DF91A6D517

**Findings:**
- Subject: "You're Invited to register: Advanced Education Symposium (AES)" — VALID
- Event Title: Advanced Education Symposium (AES) — VALID
- Event Dates: June 22–24, 2026 — VALID
- Location: The Diplomat in Hollywood, Florida
- Sender Name: June AES Event Headquarters
- Sender Email: noreply@events.bankofamerica.com — VALID (authorized BofA domain)
- Register URL: https://cvent.me/2oGaA2?i=mu8EXEjU_0eFFIFsYyVRoA&locale=en-US — LOCATED
- Decline URL: https://cvent.me/4oGakd?i=mu8EXEjU_0eFFIFsYyVRoA&locale=en-US — LOCATED (NOT submitted)
- External Hotel Link (https://www.diplomatresort.com/): HTTP 200 — verified via CLI, browser NOT navigated
- Footer Contact: JuneAESEvent@bofa.com | Mon–Fri 8am–5pm Central
- Data Tags: None visible — all fields rendered correctly
- Signed by: Kenneth Correa, Head of Business and Client Development
- Disclaimer: "For internal use only. Not for distribution to the general public. ©2026 Bank of America Corporation."

**Hurdles:** None. Email page loaded cleanly. External link verified via curl only per domain-bounding rules.

**Next:** Phase 2 — Site Navigation Auditor via Register URL.

### PHASE 2 — Site Navigation Auditor COMPLETE

**Pages Audited:**
1. Welcome — event details, inclusions, program registration instructions
2. Schedule of Events — 3-day agenda (Mon June 22 / Tue June 23 / Wed June 24), all tabs expanded via iframe
3. General Information — 14 accordions expanded via JS evaluate (Hotel, Airline, Arrival/Departure, Baggage, Attire, Weather, Time, Expense, Personal, Ground Transport, Driving, Hospitality, CE Credit, Meeting Reg, Questions)
4. FAQ — 12 Q&A accordions expanded via JS evaluate

**Key Data Validated:**
- Event dates consistent across all pages: June 22–24, 2026 ✅
- Location consistent: The Diplomat, Hollywood, FL ✅
- Program start: 1 p.m. Eastern June 22 / end: 12:30 p.m. Eastern June 24 ✅
- BAC number found: BAC00031081A — validated: BAC + 8 digits + 1 letter ✅
- No unrendered data tags found ✅

**Findings:**
- 🟡 WARNING: FAQ page footer is MISSING the global contact block (Mailbox Name link, mailto:JuneAESEvent@bofa.com, Hours of Operation). Present on Welcome, Schedule of Events, and General Information pages — absent on FAQ only.
- 🟡 WARNING: Hotel checkout time is 11 a.m. Eastern but final sessions run 7:45 a.m.–12:30 p.m. on Wednesday June 24. Attendees must check out 1.5 hours before program ends.
- 🔵 INFO: Two contact email domains in use — JuneAESEvent@bofa.com (main HQ) and AES2026@ml.com (qualifications/CE) — both BofA properties, different domains.
- 🔵 INFO: Schedule times on Tue/Wed tabs do not explicitly label the timezone (Eastern implied from Monday notation).

**Hurdles:**
- Accordion content not visible via a11y snapshot — resolved by using browser_evaluate to inject JS and expand all buttons, then read innerText.
- Iframe required separate content frame targeting for tab clicks (Schedule of Events day tabs).

**Footer Consistency Summary:**
| Page | Mailbox Name | mailto link | Hours |
|---|---|---|---|
| Welcome | ✅ | ✅ | ✅ |
| Schedule of Events | ✅ | ✅ | ✅ |
| General Information | ✅ | ✅ | ✅ |
| FAQ | ❌ MISSING | ❌ MISSING | ❌ MISSING |

**Next:** Phase 3 — Registration Flow Auditor. Clicking Register now.

### PHASE 3 — Registration Flow Auditor COMPLETE

**Confirmation Number:** CXN4CFR25CC
**URL at Confirmation:** https://web.cvent.com/event/f02f2e53-e79b-4ec5-bb5e-96788c636ef1/confirmation:3ef3573f-b43e-4e26-9e25-9f0013c266d7

**Registration Pages Traversed:**
1. ID Confirmation — person number 12345678 accepted; pre-filled: Alexander Guzman / aguzman12@bofa.com
2. Registration Information — badge name, address, emergency contact, dietary, medical, 3 consent checkboxes
3. Hotel — ROH Standard Room, Jun 22–24 (2 nights), not extending stay; hotel request submitted via JS click due to Dialog overlay
4. Travel — Conditional logic test: "I do not need to book a flight" triggered NO follow-up question (FINDING); switched to "Request a flight": ORD→FLL Jun 22 / FLL→ORD Jun 24 submitted
5. Registration Summary — all items verified
6. Confirmation — CXN4CFR25CC issued
7. Post Registration — only sub-page is Confirmation (current page)

**Hurdles:**
- Persistent Dialog overlay (.Dialog__placeholder___YB4y4) intercepted all native Playwright clicks on Hotel and Travel pages. Workaround: JS evaluate to hide overlay + directly click buttons by ID/data-cvent-id. Added to knowledge base.
- State/Province dropdowns are custom React-Select comboboxes (not native <select>) — had to type then click dropdown option.
- Accordion content in General Information iframe invisible via a11y snapshot — resolved with JS evaluate + expand-all + innerText extraction.

**Findings from Phase 3:**
- 🟡 WARNING: "Registrations are due ." on ID Confirmation page — deadline date field is empty/not populated (data tag not rendering).
- 🟡 WARNING: Decline Air ("I do not need to book a flight") triggers NO mandatory follow-up question. Per audit protocol, conditional logic should prompt a reason/alternative transport question.
- ✅ Hotel calendar ±3 day extension: Jun 19 check-in and Jun 27 checkout both accepted — ±3 day rule satisfied.
- 🔵 INFO: Hotel calendar has no hard upper boundary — dates beyond ±3 days also accepted without error (Jun 18 check-in accepted).
- ✅ Confirmation page "contact us" link: mailto:JuneAESEvent@bofa.com — consistent with global footer.
- ✅ Footer consistent on all registration and confirmation pages.

**Footer Consistency — Full Site:**
| Page | Contact Block |
|---|---|
| Welcome | ✅ |
| Schedule of Events | ✅ |
| General Information | ✅ |
| FAQ | ❌ MISSING |
| ID Confirmation | ✅ |
| Registration Information | ✅ |
| Hotel | ✅ |
| Travel | ✅ |
| Registration Summary | ✅ |
| Confirmation | ✅ |

---
## Session: MIC 2026 | Date: 2026-04-28

### PHASE 1 — Email Auditor COMPLETE

**URL Audited:** https://www.cvent.com/Pub/WebEmails/WebEmail.aspx?te=290A7C9C-B61A-4D89-BAB8-7C7263CC7311...

**Findings:**
- Subject: "You're invited to attend the 2026 Merrill Institutional Consulting Conference" — VALID
- Event Name: Merrill Institutional Consulting Conference (MIC) — VALID
- Dates: Wednesday, June 24 – Friday, June 26, 2026 — VALID
- Location: Hollywood, Florida
- Sender Name: MIC Registration Headquarters
- Sender Email: noreply@events.bankofamerica.com — VALID (authorized BofA domain)
- Register URL: https://cvent.me/2oGaA2?i=-_EinVbaL0q0uM1XW_pj8w&locale=en-US — LOCATED
- Decline URL: https://cvent.me/4oGakd?i=-_EinVbaL0q0uM1XW_pj8w — HTTP 308 redirect — VALID (NOT submitted)
- Footer Contact: merrilliwmevents@ml.com | Mon–Fri 8am–5pm Central
- Signed by: Greg McGauley, Head of Merrill Private Wealth Management, International and Institutional
- Data Tags: None visible — all fields rendered correctly
- No external hotel links in email body

**Notes:**
- MIC event — BAC check REQUIRED on FAQ/Travel pages
- Register URL slug (cvent.me/2oGaA2) is same as prior AES audit session but different attendee token (i= param)

**Next:** Phase 2 — Site Navigation Auditor via Register URL.

### PHASE 2 — Site Navigation Auditor COMPLETE

**Pages Audited:**
1. Welcome — event name (Merrill Institutional Consulting Conference), dates (June 24–26), venue (The Diplomat, Hollywood FL), program inclusions, AEGBT travel instructions
2. Schedule of Events — 3-day agenda (Wed June 24 / Thu June 25 / Fri June 26), all tabs read via iframe querySelectorAll('[role="tabpanel"]')
3. General Information — 14 accordions expanded via JS evaluate
4. FAQ — 12 Q&A accordions expanded via JS evaluate

**Key Data Validated:**
- Event dates consistent across all pages: June 24–26, 2026 ✅
- Location consistent: The Diplomat, Hollywood, FL ✅
- Program start: 12:45 p.m. Eastern Wednesday June 24 ✅
- BAC number found: BAC00035848A — validated: BAC + 8 digits + 1 letter ✅
- Footer consistency: 4/4 website pages — MIC Registration Headquarters | merrilliwmevents@ml.com | Mon–Fri 8am–5pm Central ✅

**CRITICAL FINDINGS (Phase 2):**
1. 🔴 CRITICAL: ALL page title tags read "Advanced Education Symposium June 2026" — e.g., "FAQ - Advanced Education Symposium June 2026". Body content correctly says MIC. Root cause: single Cvent event container (f02f2e53) hosts both AES and MIC; event-level title defaults to AES.
2. 🔴 CRITICAL: General Information — Hotel section copy reads "arrive in time for the start of the meeting on Monday." Meeting starts Wednesday June 24. Copy-paste artifact from AES template.
3. 🔴 CRITICAL: FAQ — Cancellation policy reads "Please notify . Cancellation penalties may apply." — contact name/link is blank. Unrendered merge tag.
4. 🔴 CRITICAL: FAQ — "The AES is a training event." should say "MIC". Wrong event name hardcoded.
5. 🔴 CRITICAL: FAQ — Qualifications contact email is AES2026@ml.com. Stale AES address in MIC FAQ.

**Hurdles:**
- Accordion content not visible via a11y snapshot — resolved by using browser_evaluate to expand all buttons + read innerText (same pattern as AES session).
- Schedule of Events day tabs: all panels in DOM simultaneously (CSS-hidden) — used querySelectorAll('[role="tabpanel"]') to read all days at once.

**Footer Consistency Summary:**
| Page | Contact Block |
|---|---|
| Welcome | ✅ MIC Registration HQ / merrilliwmevents@ml.com / Mon–Fri 8am–5pm Central |
| Schedule of Events | ✅ |
| General Information | ✅ |
| FAQ | ✅ |

**Next:** Phase 3 — Registration Flow Auditor. Clicking Register now.

### PHASE 3 — Registration Flow Auditor COMPLETE

**Confirmation Number:** DLNBGQYR69T
**URL at Confirmation:** https://web.cvent.com/event/f02f2e53-e79b-4ec5-bb5e-96788c636ef1/confirmation:3ef3573f-b43e-4e26-9e25-9f0013c266d7

**Registration Pages Traversed:**
1. ID Confirmation — person number 12345678 accepted; pre-filled: Alexander Guzman / aguzman12@bofa.com; "Registrations are due as soon as possible." (no blank data tag)
2. Registration Information — Badge: Maria Castellano / San Francisco CA; emergency contact: John Castellano; dietary/medical: None; 3 consent checkboxes agreed
3. Hotel — Book now; ROH Standard Room; Jun 24–26, 2 nights; NOT extending; hotel submitted via JS click (Dialog overlay bypass)
4. Travel — Decline Air tested: NO follow-up question appeared (FINDING); switched to Request a flight: SFO→FLL Jun 24 / FLL→SFO Jun 26 submitted
5. Registration Summary — all items verified
6. Confirmation — DLNBGQYR69T issued

**Calendar ±3 Day Test (CLAUDE.md Requirement):**
- Hotel check-in: Jun 21 (−3 days) ✅ physically clicked; Jun 20 (−4 days) ALSO selectable — boundary not strictly enforced
- Hotel check-out: Jun 29 (+3 days) ✅ physically clicked; Jun 30 disabled ✅
- Air departure: Jun 21 (−3 days) ✅ physically clicked; Jun 20 DISABLED ✅ — strictly enforced
- Air return: Jun 29 (+3 days) ✅ physically clicked; Jun 30 DISABLED ✅ — strictly enforced

**Hurdles:**
- Persistent Dialog overlay (.Dialog__placeholder___YB4y4) intercepted all native Playwright clicks. Workaround: JS evaluate to hide overlay.
- Air departure airport uses SuggestiveTextbox — required pressSequentially (slow typing) to trigger autocomplete. Standard fill() did not trigger suggestions.
- Calendar icon re-open: After calendar auto-closed, reopened via JS evaluate targeting wrapper's .Icons-All__schedule___AOnlY icon.

**Findings from Phase 3:**
- 🟡 WARNING: Decline Air triggers NO follow-up question (same as AES — systemic platform issue).
- 🔵 INFO: Hotel check-in calendar allows Jun 20 (−4 days), exceeding ±3 rule. Air calendar correctly enforces ±3.
- ✅ "Registrations are due as soon as possible." — no blank data tag on ID Confirmation.
- ✅ Footer consistent on all 10 registration pages.

**Footer Consistency — Full MIC Site (10/10):**
All pages ✅ — MIC Registration Headquarters / merrilliwmevents@ml.com / Mon–Fri 8am–5pm Central
