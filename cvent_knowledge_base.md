

# Cvent UI Mechanics & Knowledge Base

**Purpose:** This file contains the physical UI mechanics, Playwright workarounds, and known HTML quirks for the Cvent Flex registration system. Consult this file if standard Playwright interactions (click, fill) fail.

## 🏨 Travel & Guest Widgets (High Failure Risk)
- **The "Double-Submit" Rule:** On Hotel and Air request pages, selecting a room/flight or entering dates is not enough. You must explicitly locate and click the widget-specific action button (labeled 'Add Room', 'Save', or 'Submit Request') to attach it to the profile *before* attempting to click the page's main 'Next' button.
- **Guest Travel Sequencing:** Cvent enforces a strict sequence. You cannot process guest travel until the primary attendee's travel form is completely filled out. Always complete the Primary tab before attempting to click Guest tabs.
- **Hotel Radio Buttons:** Hotel radio inputs are often hidden for styling purposes. You must click the `<label>` element associated with the radio button, not the `<input>` element itself.
- **Flight Request Radios:** Flight request radios may require a forced click (`--force` in Playwright) if intercepted by Cvent's custom CSS overlays.
- **Airport Autocomplete:** The airport search field relies on an external API. You must type the full city name and enforce a deliberate delay (wait for the DOM to update) before attempting to click the rendered dropdown option.

## 📝 Form Fields & Standard Inputs
- **Identity Field Lockout:** You cannot change all three primary ID fields (First Name, Last Name, Email) simultaneously if modifying an existing record. You must restore the original email and modify only the name, or vice versa.
- **DOB Overlays:** Date of Birth fields often trigger a calendar overlay that blocks the rest of the UI. This overlay must be explicitly dismissed (e.g., sending an 'Escape' keypress) before interacting with subsequent fields.
- **Combobox Submission:** For custom combobox/dropdowns, simply highlighting the choice is insufficient. You must explicitly click the "Select" or "Apply" button inside the combobox UI.
- **Silent Address Failures:** Cvent address fields may fail silently if auto-fill logic interrupts them. Always verify the field values rendered correctly after filling.

## 📅 Session & Agenda Logic
- **Overlapping Sessions:** If you attempt to select a session that overlaps with an already selected session, Cvent uses a hidden "Switch" logic popup. Be prepared to handle this modal.
- **Auto-Population Quirks:** The final confirmation page may auto-populate mandatory sessions based on the Reg Path. Strictly validate these dates to ensure they match the Source of Truth.

## 🤖 Playwright Execution Quirks
- **Fake DOM Attributes:** Be aware that attributes looking like `ref=eXXX` are often dynamically generated React/Cvent artifacts, not stable DOM attributes. Do not rely on them as strict Playwright selectors; use standard ARIA roles, text, or stable test-IDs where possible.
- **React Hydration Delays (Missing Data Tags):** Cvent pages load static text before hydrating dynamic data tags (like RSVP dates or custom fields). If a sentence looks like it has a missing variable (e.g., "Registrations are due ."), DO NOT immediately flag it. You must enforce a 2-3 second wait, or wait for network idle, and take a fresh snapshot to allow the data tag to render.
- **Iframe Context Switching (Missing Footers):** When auditing pages with heavy iframes (like the FAQ or General Info widgets), you must switch your Playwright context back to the `main` or `parent` document before attempting to validate global page elements like the Footer. If you search for the footer while trapped inside the FAQ iframe, you will falsely report it as missing.

---
*(Note to Agent: If you discover a new UI quirk during an audit, append it to the bottom of this file per your Post-Run Protocol).*

### Travel & Guest Quirks:
- **Travel Request Buttons**: On Hotel and Air request pages, selecting a room or flight is not enough. You must explicitly locate and click the 'Submit Request' or 'Add Request' element before attempting to click the page's main 'Next' button.
- **Guest Travel Sequencing**: Cvent enforces a strict sequence. You cannot process guest travel until the primary attendee's travel form is completely filled out. Always complete Primary before attempting to click Guest tabs or add-ons.
- **Travel Extension Dates**: When validating Hotel and Air request widgets, explicitly check the calendar bounds first. You MUST assert that the system allows for pre- and post-extensions by verifying the selectable dates start exactly **three days before** the primary event start date, and end exactly **three days after** the primary event end date.
- **Footer Contact & Mailto Validation**: On every page, locate the footer support email link. You must validate two things: 1) The display text must logically match the Source of Truth event title (e.g., if the event is 'June AES', the text must be 'June AES Registration Headquarters'), and 2) Inspect the underlying `mailto:` link in the DOM to ensure the destination email address logically corresponds to the program name, not a generic or leftover email.
