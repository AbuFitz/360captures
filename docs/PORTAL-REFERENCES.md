# Portal: open-source references, what we adopted, what is still open

Read for patterns only. No code was copied from any project; AGPL/GPL projects are reference-only.

| Source (licence as stated by the project) | Pattern we used |
|---|---|
| FullCalendar standard (MIT) | The calendar itself: month/week/agenda, list view on phones, event classes for confirmed / tentative / blocked |
| Easy!Appointments (GPL-3.0) | Per-person time off blocks the schedule (crew leave blocks assignment); roles admin / provider / secretary → owner / manager / event staff; breaks and days off shown on the calendar |
| Louez (open-source rental platform) and Signals Rental Framework | Rental lifecycle thinking: enquiry → quote → booking → completed; customer record with history; contract/deposit/document stages noted as future work |
| AmuseOS (commercial, public feature list) | "Collision-safe availability": setup, teardown and travel windows reserved around each event; the database refuses overlaps |
| cal.diy / OpenCalendar / Tymeslot (AGPL) | Calendar feed and external-sync design only (revocable ICS feeds; Google/Microsoft adapters stay "Not configured") |
| Mobile conventions (iOS/Material guidance, as used by the above) | Agenda-first calendar on phones, tables become labelled row cards, 16px inputs (stops iOS zoom), 44px+ targets, primary actions at the top (Call / Email / Directions / Add to calendar, Convert to booking), rarely used actions (reschedule, cancel) folded away, bottom tab bar with a More sheet |

## Verified by automated tests
- `tests/db/*` (60 tests): overlap and buffer rules, concurrent confirmations, holds expiring, crew conflicts and leave, role limits, revoked access, last owner, pricing owner-only, password links, anon denied.
- `tests/e2e/run.mjs` (25): enquiry → booking → conflict → invite → crew view → reschedule → cancel → revoked access.
- `tests/e2e/portal.mjs` (43), `nav.mjs` (24), `bypass.mjs` (7), `mobile.mjs` (18: every page at 360 and 390 px, crew pages, no money shown to crew).

## Known gaps (not built; do not assume they exist)
- Real email delivery, Google/Microsoft calendar sync, Stripe/deposits, PDF quotes or contracts, customer self-service area.
- Per-person weekly working hours (only dated leave blocks exist).
- Tested in headless Chromium only: no real iPhone/Android, no screen reader pass.
