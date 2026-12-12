# Event category images

12 December 2026. The homepage and `/events` now share the four owner-selected category images. Original wedding upload and approved cake are retained; the corporate image uses the requested basic dinner setup, and the prom group received a detail retouch.

The existing four-column desktop, two-column tablet and stacked phone layout now uses portrait cards. Each image has an individual focal point, a lower gradient for text contrast, matching caption baselines and a 44px arrow. WebP sources have smaller responsive derivatives and lazy loading. No changes to event detail pages, their real equipment photos, booking data or the social gallery.

Validation:

- `npm ci`, `npm run typecheck`, `npm run build`, `git diff --check` passed.
- Production build served locally. Headless Chromium checked `/` and `/events` at 360, 390, 430, 768, 1024 and 1440px.
- All four images decoded at every size, filled their cards and selected the smaller source at device scale 1. Captions fit within the cards; no horizontal document overflow or browser page errors.
- Desktop and phone screenshots inspected for composition, image/text balance and readable category names. The fixed navigation can appear in tall element captures; it is not part of the cards.
- All four event links opened the correct event detail page using touch emulation at 390px.
- Reduced-motion mode used for layout checks; CSS disables both card and image movement in that mode.

Media provenance and served dimensions are recorded in `docs/MEDIA-MANIFEST.md`. Generated category artwork is kept separate from the real event gallery.
