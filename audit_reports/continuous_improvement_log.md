
---
## 2026-04-28 — AES June 2026

### UI Fixes Discovered
1. **Dialog overlay block** — `.Dialog__placeholder___YB4y4` blocks Hotel/Travel page interactions. Fix: JS hide + direct click.
2. **Iframe accordion invisibility** — General Info / FAQ accordions not visible in a11y snapshot. Fix: JS expand-all + innerText.
3. **React-Select comboboxes** — Not native `<select>`. Fix: type-to-filter then click option.
4. **Radio labels blocking input clicks** — Fix: target the `<label>` or use JS click.

### Architectural Prompt Improvements
1. **Add overlay-suppression step** to the Hotel and Travel page interaction protocol: before any button click on these pages, proactively check for and hide `.Dialog__placeholder___YB4y4`.
2. **Iframe content extraction** should be the default approach for General Information and FAQ pages — skip a11y snapshot, go straight to JS evaluate with expand-all + innerText.
3. **Pre-flight browser check** — After clicking "Submit" on any page, wait for URL change confirmation before reading new page content, rather than relying on snapshot timing.

---
## 2026-04-28 — MIC June 2026

### UI Fixes Discovered
1. **SuggestiveTextbox airport autocomplete** — `fill()` silently sets value without triggering suggestions. Fix: use `pressSequentially` (slow typing) to fire key events.
2. **Calendar auto-close requires JS wrapper reopen** — After date selection, calendar closes and the icon ref is stale. Fix: use JS to find the wrapper's `.Icons-All__schedule___AOnlY` icon and click it.
3. **Shared event container `<title>` tag** — MIC/AES share container f02f2e53; `document.title` reflects AES. Fix: always validate `document.title` in Phase 2 as a mandatory check against the expected event name.
4. **Hotel vs Air calendar boundary inconsistency** — Hotel allows ±4 days; Air enforces ±3. Always test both independently.

### Architectural Prompt Improvements
1. **Mandatory `<title>` check in Phase 2** — Add explicit `document.title` validation step for every page audited. Flag mismatches between the browser title and the invitation-level event name as 🔴 Critical. This catches shared-container template errors that body-copy scanning would miss.
2. **SuggestiveTextbox detection step** — Before filling any free-text field in the Air Request widget, check if the parent has `SuggestiveTextbox` class. If so, use `pressSequentially` instead of `fill()`.
3. **Calendar ±3 test protocol (per updated CLAUDE.md)** — Test hotel and air calendars independently. For each: (a) open picker, (b) confirm target date (±3) is enabled and not `DayPicker__disabled`, (c) physically click it, (d) verify field value updated, (e) reset to original date. Document each step in journal.
