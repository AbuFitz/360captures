# Build brief — 360 Captures & Events
Read README.md, docs/CONTENT.md and docs/CRM.md before coding. Build a complete bespoke website plus private CRM, not a generic landing page or template clone. Follow content provenance and launch gates. Do not invent facts or use wrong social profiles.
## Visual direction
Editorial event brand, playful movement with premium restraint. Use the old logo's black/gold/purple as source cues, not an obligation to use all colours everywhere. Proposed warm off-white #F7F5F0, ink #171619, gold #C8A65D for accents, muted purple #7652A8 sparingly; adjust for logo and contrast. Strong typographic hierarchy: explore Space Grotesk or Manrope for headings and Inter for UI, verify licences, no gratuitous all-caps eyebrow labels. Use actual event footage where approved; avoid generic AI stock people and fake booth product images. Full-bleed video/photo hero with readable overlay, fallback poster, reduced-motion support, no audio autoplay. Desktop max width ~1280, 12-column grid, deliberate whitespace, mobile 16–24px gutters, 44px touch targets. No confetti background, repetitive rounded cards, gratuitous badges, neon gradients, generic AI slogans or banners between every section.
References (inspect actual layouts before implementation, no copying paid template assets):
- https://www.framer.com/marketplace/templates/snapstrip/ — free photo booth/rental layout; service/package hierarchy.
- https://www.framer.com/marketplace/templates/popset/ — photo booth interaction and event brief; inspiration only, not required interaction.
- https://www.framer.com/marketplace/templates/unposed/ — free human-led editorial photography, service showcases.
- https://www.framer.com/marketplace/templates/c-leste/ — cinematic event/wedding composition.
## Routes and components
/ home: concise nav (logo, Experience, Events, Packages, About, Contact, Enquire); split or full-bleed hero, real event reel, experience section with four feature details, event types as editorial image panels, selected real gallery, two package previews, coverage, FAQ, final enquiry CTA, footer exact social links.
/experience: show setup and explain features without inventing technical specs; gallery with accessible captions and lightbox if real media.
/events: weddings/corporate and approved additional types with distinct content.
/about: story, coverage, actual team imagery only with permission.
/book: two package options, selected summary, short enquiry form, date not set option, success/error, no checkout.
/contact: email, socials, enquiry link; /faq or anchored FAQ; /privacy and /terms only approved legal content.
/admin/login and /admin/* as CRM spec. Dashboard visual system distinct from marketing: neutral, compact data table, simple calendar, clean typography, no oversized KPI cards.
Optional /links for social bio only if requested/approved; do not make it mandatory. Social icons point ONLY to supplied URLs.
## Media workflow
Inspect exact client handles in docs/CONTENT.md. If browser access fails, ask for original logo and approved clips/photos; no fake stock replacement presented as real. Maintain asset manifest (source URL, permission, alt, file, dimensions, poster). Use optimised WebP/AVIF and compressed video, lazy load below fold, responsive crops, do not hotlink unstable Instagram CDN. Public repo: never upload guest images until explicit permission; use private storage as appropriate. Old video is source evidence not a usable hero asset. Do not publish provisional prices.
## Execution order
1. Inspect repo, verify dependency versions/licences, plan routes and design tokens; record visual references and asset gaps.
2. Implement public pages and responsive components using content inventory, wire all navigation/form states, SEO/accessibility.
3. Implement local DB migrations, auth, policies, enquiry endpoint, booking transactions, package admin and calendar. Use local or isolated test DB pending project credentials.
4. Integrate owner-provided Supabase project only when authorised; configure environment variables via secure environment, never commit keys; configure notifications if verified.
5. Run acceptance tests in CRM spec; screenshot desktop/mobile at 375/390/768/1440, check navigation, no overflow, contrast, performance, real end-to-end persistence and negative auth tests. Document setup, migrations, seed, operational handoff, release blockers. Do not claim launch ready until all gates clear.

## Mandatory expanded specifications (9 Dec 2026)
Read docs/DESIGN-SPEC.md and docs/CALENDAR-TEAM.md in full before implementation. These override conflicting earlier tentative directions (including hero video, roles, and integration scope). The supplied real equipment photos and logo are the basis for art direction; binary assets are not yet in repo and must be transferred separately. Implement staff assignments, permissions, ICS feeds, and Google/Microsoft adapters with clear configuration gates. Do not pretend integrations are live. Follow section-level and responsive QA gates.
