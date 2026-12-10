# Media status

| Slot | File | Status |
|---|---|---|
| Logo | `public/media/logo.webp` | **Missing.** The only logo evidence is the old-site screen recording (848×480, logo ≈ 50 px) — too small to use. The site shows a provisional typographic lockup (gold "360°", silver "CAPTURES", script "& Events") that is NOT the client's artwork. Supply the original file and it is picked up automatically. |
| Equipment photos | `booth-enclosure.webp`, `booth-platform.webp`, `booth-detail.webp` | **Missing.** Photos were pasted into chat as images, not files; they cannot be committed from there. The site has no photo slots on the public pages until they are supplied. |
| Old-site video | — | Source evidence only (not published). Used for the colour scheme (black, gold, violet/magenta, gold glitter) and the client's own wording: hero line, four key features, event types, FAQ questions, package inclusions. |

Wording taken from the old site is the client's own but unverified; confirm before launch. Historical prices are not published.

## 3D booth (added)
`src/components/BoothScene.tsx` is a **procedural** Three.js model (LED-rimmed platform, orbiting arm and phone, banner stand). It was built from the old-site render and written description — the client's equipment photos were not available as files, so it is NOT matched to the real equipment. Replace/refine when the photos are in the repo. A static SVG shows with reduced motion, no WebGL, or before load.

## Social strip
`SocialReel.tsx` links only to the two verified profiles. Verified from public pages (9 Dec 2026): Instagram bio "360 PhotoBooth with LED Enclosure · 4K Visuals · Custom Filters Available · Props"; TikTok bio the same wording. No post media is hotlinked or reused; approved clip covers can be added as cards.

## Update 10 Dec 2026
Client uploaded the logo and equipment photos. See `docs/MEDIA-MANIFEST.md` — the real logo, enclosure and platform photos are now live; the guest photo is withheld pending permission. The "provisional lockup" is only a fallback when `public/media/logo.webp` is missing.

## Redesign, 10 Dec 2026 (second pass)
The public front-end was deleted and rebuilt: black/white/gold, Inter Tight + Instrument Serif, full-bleed real photography, typographic rows instead of cards, mobile-first with a thumb-reach booking dock and full-screen menu, booking always a popup. The procedural 3D booth was **removed** (it did not match the real equipment); the real photos replace it. Three.js is no longer a dependency.
