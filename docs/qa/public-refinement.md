# Public site refinement — 10 December 2026

Branch: `claude/lucid-tesla-q4z3oa`. Scope: public pages and enquiry UI; existing booking transactions, CRM, pricing and supplied media retained.

## Review findings and resulting changes

| Finding | Result |
| --- | --- |
| Repeated oversized dark sections made the page feel long and uniform | Compact foil indexes, a paper-coloured process section, staggered event photography, ticket-style package cards and tighter page headings |
| Mobile hero made the booth too small | Deliberate portrait crop showing the equipment at a useful scale; separate desktop composition |
| Double-tapping an event type skipped the date question | Two explicit steps: event details, then contact details; choices never auto-advance |
| Client validation allowed values the server rejected | Shared schema for both; whole guest counts, usable phone numbers, real calendar dates and valid times; today calculated in Europe/London |
| Closing the old form lost a draft | Draft and in-flight request survive close/reopen; successful submission starts a fresh draft next time |
| Package CTAs lost the chosen duration | 4/6-hour presets carried into the enquiry and its message; published database packages remain supported |
| Error/retry and modal handoffs were fragile | Field errors return to the appropriate step; stable idempotency key, submission lock, timeout, retained answers, focus management, shared dialog scroll lock and unpinned actions on short viewports |
| Reel loaded duplicate photos and autoplay embeds | Single native scroll-snap photo rail, previous/next buttons, lazy images and direct original social links |
| Map could remain a blank grey panel | Tile/import failure displays actual coverage links |
| Footer contained an unwanted logo and tall mobile link stack | Logo removed; mobile navigation uses two columns with 44px targets |

The original gold balloon cutouts remain. No new guest imagery, dependencies, database migrations or prices were introduced. Design references reviewed: [Popset](https://www.framer.com/marketplace/templates/popset/) and [Snapstrip](https://www.framer.com/marketplace/templates/snapstrip/); no template assets copied.

## Verification

- `npm run build` — passes, including TypeScript.
- `npx vitest run tests/enquiry-validation.test.ts` — 22 cases pass (contact validation, guest bounds, impossible dates/times, leap day, UK summer-time day boundary, optional undecided answers).
- `node tests/e2e/public-refinement.mjs` — production Next server in Chromium, 13 regression groups. 16 routes at 360, 390, 430, 768, 1024 and 1440px; both form steps at each width. Checks viewport overflow, package geometry, footer removal, 200% text on a short mobile viewport, touch, reduced-motion anchor scrolling, keyboard/Escape, scroll locks, drafts, errors, retry, idempotency and pending requests. Checks real API 422/403 responses. Tile failures are deliberately induced.
- `node tests/e2e/closing-balloon.mjs` — existing generated-artwork regression, responsive assets, touch CTA, no JavaScript / no WebGL artwork and no client exceptions.
- Screenshots inspected across desktop, tablet and phone; selected captures are in `screenshots/refinement/`. Linux screenshots use Chromium software rendering to avoid SwiftShader scroll-tile capture artefacts. Navbar is hidden only during section screenshots so its fixed position does not obscure the captured content.
- Existing database e2e public-form selectors updated to the two-step UI.

## Boundaries

Submission success, failure and 422 browser scenarios use intercepted responses and synthetic details. Real enquiries were not sent. This environment has no test PostgreSQL service, so the CRM/database e2e suite, persistence and notification delivery were not rerun. No claim of a real-device or cross-browser test: this pass uses desktop Chromium with viewport, touch and reduced-motion emulation. Deployment verification is separate from the local production-build checks above.
