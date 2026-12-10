# Design research — Framer references and social sources (10 Dec 2026)

Method: TinyFish `fetch_content`/`search` on the public pages only. Nothing behind a login was accessed. Paid template assets are not copied; patterns are re-implemented in our own code.

## Framer templates reviewed
| Template | What it does well | What we took (re-implemented) |
|---|---|---|
| Snapstrip (photo booth & party rental; lists "360 video") | 7 pages, rentals CMS with "what's included + add-ons", **three-tier packages**, event gallery, **FAQ accordion**, booking form "that asks the right questions", subtle appear effects | Package cards with inclusions; FAQ accordion; enquiry form limited to event-relevant questions; subtle motion only |
| POPSET (photo booths with personality) | Interactive printer, **four-step event brief builder with live summary**, filterable gallery + viewer, reduced-motion alternative, "demo mode doesn't reserve dates" honesty | **Stepped enquiry (Event → Details → You) in the booking popup**, a 3D booth as the interactive piece, reduced-motion fallbacks, copy that says an enquiry doesn't reserve a date |
| Unposed (warm portfolio) | Video hero + "Book a shoot", short philosophy, three service showcases, closing CTA with availability | Closing "Check your date" band; short explainer before services |
| CÉLESTE (editorial wedding) | Full-screen imagery, refined type, considered enquiry journey, FAQ page | Editorial spacing and a calm enquiry journey (popup instead of a page) |
Also noted via search: Framer "Marquee Testimonials" component, Reshoot (packages + FAQ), Street Photo Site (spinning sticker, marquee, colour-block stats), Lumen Photo Studio (hero video, bento, marquee, FAQ, CTA). We use a marquee strip and a spinning badge; no testimonials/stats are shown because none are verified.

## Client social sources (public pages, 10 Dec 2026)
- **Instagram** @360captures_events — bio: "360 PhotoBooth with LED Enclosure · 4K Visuals · Custom Filters Available · Props. For inquiries, DM or email"; link 360captures-events.co.uk; 11 posts, 204 followers (login wall hides captions/media; not bypassed).
- **TikTok** @360capturesevents — same bio wording; 6 videos; 14 followers; 598 likes. (The TikTok URL in the 10 Dec message was the Instagram URL pasted twice; the verified handle above is used.)
- **Facebook** "360 Captures & Events" (id 61550958492785) — category "Party Entertainment Service"; location shown as **London, United Kingdom** (the old site says Hertfordshire — **client to confirm**); email Info@360captures-events.co.uk; 5 followers; 0 reviews. Clean URL used: https://www.facebook.com/people/360-Captures-Events/61550958492785/
No captions, pricing or FAQ text were available publicly, so none is claimed.

## Still blocked
The five images mentioned on 10 Dec are not on disk or in the repo and are not visible to this session (only the old-site MP4 was ever received as a file). The 3D booth remains a procedural stand-in until the files are committed to `public/media/`.
