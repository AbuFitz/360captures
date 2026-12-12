/** Category artwork and real booth media have separate provenance; see docs/MEDIA-MANIFEST.md. */
type EventCardImage = { src: string; small: string; width: number; height: number; position: string };
export type EventPage = { slug: string; name: string; type: 'wedding' | 'corporate' | 'private' | 'other'; title: string; lead: string; points: [string, string][]; media: string[]; cardImage: EventCardImage };
export const EVENT_PAGES: EventPage[] = [
  { slug: 'weddings', name: 'Weddings', type: 'wedding', title: 'A 360 booth for your wedding', lead: 'Give every guest a turn on the platform, from the first dance to the last song, and send everyone home with a slow-motion clip of their night.',
    cardImage: { src: '/media/events/weddings.webp', small: '/media/events/weddings-small.webp', width: 463, height: 662, position: '50% 36%' },
    points: [['Everyone joins in', 'The platform takes groups, so guests can step on together.'], ['Your look', 'Custom filters and overlays can carry your names, date or monogram.'], ['Runs itself, with us on hand', 'Our staff operate the booth throughout, so you and your guests just enjoy it.']],
    media: ['/media/booth-enclosure.webp', '/media/booth-platform.webp'] },
  { slug: 'corporate', name: 'Corporate events', type: 'corporate', title: '360 video booth for corporate events', lead: 'A talking point for launches, parties and away days: something people queue for, film, and share.',
    cardImage: { src: '/media/events/corporate.webp', small: '/media/events/corporate-small.webp', width: 960, height: 1200, position: '50% 42%' },
    points: [['On-brand', 'Custom filters and overlays can carry your logo and colours.'], ['Easy to host', 'Wireless set-up, on-site staff and a compact footprint: tell us the venue and we will talk through the space.'], ['Shareable on the day', 'Clips go to guests straight away, so your event travels beyond the room.']],
    media: ['/media/booth-enclosure.webp', '/media/booth-platform.webp'] },
  { slug: 'birthdays', name: 'Birthdays', type: 'private', title: '360 video booth for birthday parties', lead: 'The party piece for milestone birthdays and everything in between: props, music and a clip of every group.',
    cardImage: { src: '/media/events/birthdays.webp', small: '/media/events/birthdays-small.webp', width: 960, height: 1200, position: '50% 44%' },
    points: [['Props and music', 'Pick the soundtrack for the clips, and use the props to get everyone moving.'], ['Any age', 'Tell us the occasion and the age group and we will talk through what suits.'], ['Your theme', 'Ask about custom filters to match your colours or theme.']],
    media: ['/media/booth-enclosure.webp', '/media/booth-platform.webp'] },
  { slug: 'proms-graduations', name: 'Proms & graduations', type: 'private', title: '360 video booth for proms and graduations', lead: 'Big nights deserve a big clip to remember them by, with friends, in the outfits, under the lights.',
    cardImage: { src: '/media/events/proms-graduations.webp', small: '/media/events/proms-graduations-small.webp', width: 960, height: 1200, position: '50% 30%' },
    points: [['Built for groups', 'Friends step on together and the camera arm circles the lot of them.'], ['Instant sharing', 'Clips go straight to phones, which is exactly how this crowd wants them.'], ['LED lighting', 'The lit enclosure makes even a school hall look like an event.']],
    media: ['/media/booth-enclosure.webp', '/media/booth-platform.webp'] },
];
export const eventBySlug = (s: string) => EVENT_PAGES.find((e) => e.slug === s);
