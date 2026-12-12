# Media manifest

Source: files the client supplied by upload to this repo (commit d903b70, 10 Dec 2026), kept unmodified in `docs/`.

| Served file | Source file | Use | Alt / notes | Size |
|---|---|---|---|---|
| `public/media/logo.webp`, `logo-sm.webp` | `docs/image_2026-12-10_202843482.png` | Header/footer logo; 3D booth deck + totem texture | Black background converted to transparency, cropped to artwork | 1176×873 / half |
| `public/media/booth-enclosure.webp` | `docs/WhatsApp Image … (1).jpeg` | Home + Experience gallery | Curved black enclosure, blue LED strips, totem, rope barriers, props table | 1320×943 |
| `public/media/booth-platform.webp` | `docs/WhatsApp Image … (2).jpeg` | Home + Experience gallery | Platform with LED edge, ring light, totem | 1213×1600 |

## Not published
- `docs/WhatsApp Image … (3).jpeg` — shows identifiable guests at an event; **no permission on record**. Not used anywhere. Needs the client's confirmation that the guests agreed before it can be published.
- `docs/WhatsApp Image … 14.05.48.jpeg` — lower-quality duplicate of the logo; the PNG is used instead.

## Open
- Client to confirm these photos may be published (they are the client's own equipment shots).
- Provenance of the logo is the client's upload; vector original still preferable.

## Social thumbnails (fetched 10 Dec 2026 from the client's own public profiles)
Source pages: instagram.com/360captures_events, tiktok.com/@360capturesevents, facebook.com (client page). Fetched with TinyFish from public pages only; no login, no bypass. Copied locally (not hotlinked) to `public/media/social/`.

| File | Origin | Shows |
|---|---|---|
| `booth-room.webp` | Instagram reel cover | Booth set up in a room, no people |
| `celebration-booth.webp` | Instagram reel cover | Guests on the platform at a venue |
| `couple-overlay.webp` | Instagram reel cover | A couple in the booth with a custom overlay |
| `friends-platform.webp` | TikTok cover | Group of friends on the platform |

Deliberately not used: covers with guests' names in overlays, a street shot, and individual portraits. Tiles link to the profiles (the mapping between cover images and specific post URLs could not be verified).

## Findings for the client
- Instagram shows a price list post (4h / 6h, with or without enclosure, props and custom filters included). **Prices are not published on the site** until the client confirms they are current; the *structure* (4 hours / 6 hours, enclosure optional) is used on the Packages page.
- Facebook flyer lists event types: weddings, birthday parties, corporate events, graduation parties, prom parties.
- Facebook location says London; old site says Hertfordshire. Needs confirming.
- Client to confirm guests in the social clips are happy for those covers to appear on the site.

## Licensed atmosphere
- `public/media/gold-bokeh.mp4` (+ `-poster.jpg`): "Glowing golden bokeh particles background" by Chandresh Uike, Pexels (https://www.pexels.com/video/glowing-golden-bokeh-particles-background-34645311/). Pexels Licence: free for commercial use, no attribution required. Trimmed to 10 s, 960 px wide, audio removed. Used only as abstract background texture, never as footage of the client's events.
- TikTok videos are shown through TikTok's official player (`tiktok.com/player/v1/<id>`, from the oEmbed endpoint), so they play from TikTok with attribution and are not copied. IDs: 7414179705043062049, 7360786170327960865, 7357296688387656993, 7324836965378034977, 7309746676791594272, 7281375680980356384.

## Hero render
`public/media/hero-desktop.webp` (1672×941) and `hero-mobile.webp` (941×1672) are converted from the client-supplied renders in `docs/source-assets/`. They are a rendered illustration of the client's booth (including a props table that is not the real set-up); permission and provenance to be confirmed by the client, and it should not be presented as a photo of a real event.

## Added social covers (client confirmed guests in them are fine to show)
`welcome-sign.webp`, `anniversary-dance.webp`, `engagement.webp`, `engagement-friends.webp` — downloaded from the client's public Instagram covers (not hotlinked).

## Event category artwork — approved 12 December 2026

Abukar selected all four category images and explicitly requested adding them to `claude/lucid-tesla-q4z3oa`. These images illustrate event types on the homepage and `/events`; they are not evidence of the company's past bookings. The actual booth photos and social gallery remain separate.

| Served file in `public/media/events/` | Source | Dimensions | Image description |
|---|---|---|---|
| `weddings.webp` | Owner upload `weddings(1).webp`, kept at its native resolution | 463×662 | Ivory wedding stage, chandeliers and floral aisle |
| `corporate.webp` | Generated category artwork, simplified at owner's request: no stage, projectors, theatrical lighting or equipment | 960×1200 | Company dinner tables in a modest hotel dining room |
| `birthdays.webp` | Owner-approved generated birthday cake image | 960×1200 | Ivory buttercream cake with lit 30 candles and balloons |
| `proms-graduations.webp` | Owner-selected generated group photograph, retouched for hand, clutch and clothing detail | 960×1200 | Four young adult friends in formal evening wear outside a venue |

Each has a `-small.webp` derivative, 400px wide (572px tall for weddings, 500px for the others). WebP quality 90; metadata removed. Native wedding image is not upscaled. Responsive `srcset` and lazy loading are used; images have reserved dimensions. Category labels provide the accessible link names, so the image alt is deliberately empty.

The three generated images were made with the built-in image generation tool. Prom and corporate received detail passes before inclusion. The final corporate image replaces the earlier blue-lit stage version, which is not shipped. The birthday cake is unchanged from the approved image. Generated originals remain in the originating conversation.

Art direction: retain the approved compositions and real photographic materials; corporate is a simple dinner room with coherent glassware and cutlery, birthday is a close cake detail, prom preserves the selected four friends while repairing small anatomical/accessory artifacts. Research references from the preceding image-selection pass: [ALARM awards dinner](https://www.alarmrisk.com/risk-awards-2026.html), [Stock Farm private parties](https://stockfarmbarn.co.uk/private-parties), and [Christine Constantine birthday photography](https://www.christineconstantine.co.uk/blog/-the-alligator-bar-at-louie-london-a-chic-spot-for-your-30th-birthday-celebration). Reference photographs are not shipped.
