# Research notes (9 Dec 2026)

## What the business is
360 Captures & Events hires out a **360 video booth** for events (weddings, corporate, birthdays, proms, graduations). Guests stand on a platform; an arm carrying a camera/phone rotates around them; the clip is edited into slow-motion video with music/effects and shared instantly. The client's own bio (Instagram and TikTok, verified 9 Dec): "360 PhotoBooth with LED Enclosure · 4K Visuals · Custom Filters · Props". Old site adds: wireless booth, HD visuals with music of choice, instant sharing (AirDrop, email, SMS), custom filters, on-site staff. Base: Hertfordshire, UK-wide.

## How UK competitors explain it (search 9 Dec 2026)
360photohire.co.uk, bluediamondentertainment.co.uk, thespotlightbooth.co.uk, ace360booth.co.uk, exhibitiongamehire.co.uk, pixelphotobooth.co.uk, alltimeevents.co.uk, disctilldawn.co.uk, surreyfacebooth.co.uk, alwaysonevents.co.uk. Common pattern: a 3-step "step on / spin / share" explainer, the phrase "slow-motion", instant sharing, branded overlays, on-site attendant, area lists. We follow the explainer but keep our own wording and claim nothing the client hasn't published (no capacity, timings or prices).

## Decisions
- Say plainly what it is ("360 video booth hire") rather than a vague "360 experience".
- Booking is always a popup (bottom sheet on phones, centred panel on desktop); `/book` redirects into it. Mobile gets a persistent bottom "Check your date" bar.
- Components are built mobile-first (swipe rows on phones, grids from 860px) in the Next.js app so they share the CRM backend. A Framer build was not made: no 360 Captures Framer project exists in the connected workspace.
