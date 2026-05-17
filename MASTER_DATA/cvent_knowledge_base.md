
---
## Session: 2026-04-28 — AES June 2026

### UI Pattern: Dialog Overlay Blocks Native Clicks
**Symptom:** `.Dialog__placeholder___YB4y4` CSS class renders a full-screen overlay that intercepts all Playwright pointer events on Hotel and Travel registration pages. Click attempts time out with "subtree intercepts pointer events."
**Workaround:**
```js
const overlay = document.querySelector('.Dialog__placeholder___YB4y4');
if (overlay) overlay.style.display = 'none';
document.getElementById('forward').click(); // or target button directly
```
**Applies to:** Hotel page "Done" button, Travel page "Submit air request" / "Next".

### UI Pattern: Iframe Accordion Content — Invisible to A11y Snapshot
**Symptom:** General Information and FAQ pages render content in `<iframe>` elements with accordion widgets. Content does not appear in Playwright accessibility snapshot even when buttons show `[expanded]`.
**Workaround:**
```js
const iframe = document.querySelector('iframe');
const doc = iframe.contentDocument;
doc.querySelectorAll('button').forEach(btn => btn.click()); // expand all
return doc.body.innerText; // extract full text
```

### UI Pattern: Custom React-Select Comboboxes
**Symptom:** State/Province and other dropdowns are React-Select custom comboboxes (not native `<select>`). `browser_select_option` fails with "Element is not a <select> element."
**Workaround:** Type into the combobox to filter, then click the matching option from the listbox that appears.

### UI Pattern: Radio Buttons Blocked by Label
**Symptom:** Cvent radio buttons are wrapped in `<label>` elements that intercept pointer events. Direct `click()` on the `<input type="radio">` times out.
**Workaround:** Click the adjacent `<label>` element, or use JS: `document.querySelector('label[for="<id>"]').click()`.

---
## Session: 2026-04-28 — MIC June 2026

### UI Pattern: Airport SuggestiveTextbox — fill() Does Not Trigger Autocomplete
**Symptom:** The departure airport field uses a Cvent `SuggestiveTextbox` component. Using `browser_type` with `fill()` or the standard `fill` method sets the value silently without firing the keypress events the component listens for. No suggestion dropdown appears.
**Workaround:** Use `pressSequentially` (slow typing) to fire key events character by character:
```js
// In playwright: use browser_type with slowly: true
// This triggers pressSequentially which fires keyboard events
```
Then wait for the listbox to appear and click the matching option button.
**Applies to:** All airport/city autocomplete fields in the Cvent Air Request widget.

### UI Pattern: Calendar Auto-Close After Date Selection
**Symptom:** After clicking a date in the Cvent HotelDatePicker or DayPicker calendar, the calendar widget closes automatically. To reopen it for further interaction (e.g., to reset the date), you cannot use a standard click on the ref because the ref is stale after calendar close.
**Workaround:** Reopen by targeting the wrapper element and finding the schedule icon via JS:
```js
const overlay = document.querySelector('.Dialog__placeholder___YB4y4');
if (overlay) overlay.style.display = 'none';
const dateInputs = document.querySelectorAll('[placeholder="mm/dd/yyyy"]');
const targetInput = dateInputs[N]; // 0=DOB, 1=departure/check-in, 2=return/check-out
const wrapper = targetInput.closest('[class*="dateInput"], [class*="inputContainer"]');
const icon = wrapper.querySelector('[class*="schedule"]');
icon.click();
```

### UI Pattern: Shared Cvent Event Container — `<title>` Tag Reflects Container Event, Not Invitation Event
**Symptom:** When multiple events share a single Cvent event container (same event ID in the URL), the browser `<title>` tag displays the container-level event name, not the invitation-specific event name. For MIC/AES sharing container f02f2e53, all MIC pages show "Advanced Education Symposium June 2026" in the title while body content correctly shows "Merrill Institutional Consulting Conference."
**Audit Implication:** Always separately validate the `<title>` tag against the invitation-specific event name. A mismatched title is a 🔴 Critical finding (SEO, accessibility, brand), even when body content is correct.
**Check:** `document.title` — compare against expected event name from Phase 1 email.

### UI Pattern: Hotel Calendar Lower Boundary Less Strict Than Air Calendar
**Symptom:** For the same ±3 day rule, the Hotel HotelDatePicker allows one extra day beyond the expected earliest date (e.g., Jun 20 selectable for a Jun 24 event, where Jun 21 is the expected ±3 minimum). The Air DayPicker correctly enforces the ±3 boundary (Jun 20 disabled).
**Audit Implication:** Test both hotel and air calendars independently. A discrepancy between them is an 🔵 Info finding (inconsistent boundary enforcement).
