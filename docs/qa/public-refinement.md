# Public site redesign — 11 December 2026

Branch: `claude/lucid-tesla-q4z3oa`. Public pages and enquiry UI; booking transactions, CRM, supplied media and approved prices retained.

## Current direction

The public site and booking popup share ink, muted champagne, photographic framing and fine rules. Foil balloons are reserved for the interactive three-step experience and closing artwork. Seven repeating balloon headings have been replaced with small editorial indexes.

- Dark enquiry modal on desktop; full-screen dark sheet on mobile. Gold selection and action states, native dark date/time controls, event summary and a framed real photograph.
- Venue and guest inputs share a row where space allows. Short viewports keep actions in the document flow.
- Interactive experience scene: three touch/keyboard buttons update the photograph and caption, with a restrained camera-orbit motif. Reduced motion stops the orbit.
- Expandable booth details reduce the long feature stack.
- Staggered contact-sheet event cards use real photographs with captions outside the image. Two columns on mobile; four on desktop.
- Dark ticket-style packages and photo frames repeat the same materials. The closing balloon artwork now sits on ink.
- Footer logo remains removed.

## Form behaviour retained

Two explicit steps; choices never auto-advance. Shared client/server schema, UK calendar dates, retained drafts, package/hire presets, field error routing, stable retry key, submission lock, timeout and shared dialog scroll lock. No database schema or transaction changes.

## Verification and limits

- Production build including TypeScript passed after the dark redesign and the final venue/guest row adjustment.
- 22 validation unit tests passed.
- Desktop and mobile rendered screenshots were inspected before the execution workspace disconnected. The dark modal, interactive process composition and event cards were inspected directly. Double-clicking Wedding stayed on the event step at both sizes.
- The preceding revision's 13 browser regression groups passed across 16 public routes at 360, 390, 430, 768, 1024 and 1440px, including 200% text, touch, modal focus/scroll handling, API 422/403, draft/retry and pending submission behaviour.
- The updated automated suite adds interactive scene and expandable-detail checks. Its final rerun was interrupted by the workspace disconnect; this is not reported as a completed pass.
- Database persistence, notifications, real phones and cross-browser testing were not performed. Submit success/failure regression scenarios use intercepted responses and synthetic details.
- Earlier screenshots/results belonged to the preceding light-form revision and have been removed from the current tree to avoid presenting them as this design. They remain available in commit `5f65256`.

Live branch-preview smoke verification is recorded separately when complete.
