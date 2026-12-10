/** Service areas. Locations come from the client's own coverage statement (docs/CONTENT.md); copy avoids invented local facts. */
export type Area = {
  slug: string; name: string; metaTitle: string; metaDesc: string; h1: string; lead: string; paras: string[];
  venues: string[]; nearby: string[]; faq: { q: string; a: string }[]; lat: number; lng: number; zoom: number; label: string;
};
export const AREAS: Area[] = [
  { slug: 'hertfordshire', name: 'Hertfordshire', label: 'Hertfordshire (our base)', lat: 51.8, lng: -0.2, zoom: 9,
    metaTitle: '360 Photo Booth Hire in Hertfordshire', metaDesc: 'Hertfordshire-based 360 video booth hire for weddings, birthdays, proms and corporate events. LED enclosure optional, props and custom filters included.',
    h1: '360 video booth hire in Hertfordshire', lead: 'We are based in Hertfordshire, so your booth and team start the day close to your venue.',
    paras: ['360 Captures & Events is a Hertfordshire business. The booth, the lighting and the people who run it all set off from here, which keeps planning simple for events across the county.', 'Guests step onto the platform, the camera arm circles them, and a slow-motion 360° clip is ready to share within moments. You choose a 4 or 6 hour hire, with or without the LED enclosure, and props and custom filters are included.', 'Tell us your venue and date and we will check availability and talk through the space, power and access.'],
    venues: ['Village and community halls', 'Hotels and banqueting suites', 'Golf and country clubs', 'Marquees and private gardens', 'Offices and company sites'], nearby: ['watford', 'luton', 'london'],
    faq: [{ q: 'Are you based in Hertfordshire?', a: 'Yes. We are based in Hertfordshire and cover the rest of the UK too.' }, { q: 'Do you charge extra to travel within Hertfordshire?', a: 'Tell us your venue when you enquire and we will confirm the details for your date.' }] },
  { slug: 'watford', name: 'Watford', label: 'Watford', lat: 51.6565, lng: -0.3903, zoom: 10,
    metaTitle: '360 Photo Booth Hire in Watford', metaDesc: '360 video booth hire in Watford and surrounding areas. Slow-motion 360° clips for weddings, birthdays, proms and corporate events.',
    h1: '360 video booth hire in Watford', lead: 'Watford and the surrounding areas are on our doorstep, so setting up for your event is straightforward.',
    paras: ['We cover Watford and surrounding areas as part of our Hertfordshire base. Whether it is a wedding reception, a milestone birthday or a company party, the booth arrives with our team, who set it up and run it all night.', 'The 360 booth takes groups, so friends and families can step on together. Each clip is filmed in slow motion with the music of your choice and can be shared straight to phones.', 'Share the venue name and your date and we will confirm availability.'],
    venues: ['Function rooms and hotels', 'Community and sports halls', 'Restaurants and private dining rooms', 'Home parties with enough space', 'Offices and company events'], nearby: ['harrow', 'hertfordshire', 'london'],
    faq: [{ q: 'Do you cover Watford?', a: 'Yes. Watford and the surrounding areas are part of our core coverage.' }, { q: 'How much space does the booth need?', a: 'Tell us about the venue and we will talk through the space needed for the platform and enclosure.' }] },
  { slug: 'london', name: 'London', label: 'London', lat: 51.5074, lng: -0.1278, zoom: 10,
    metaTitle: '360 Photo Booth Hire in London', metaDesc: '360 video booth hire across London for weddings, corporate events, birthdays and graduations. Wireless set-up, on-site staff, LED enclosure optional.',
    h1: '360 video booth hire in London', lead: 'We bring the booth and the team to events across London.',
    paras: ['We cover London from our Hertfordshire base, for weddings, corporate events, birthdays, graduations and more. The booth is wireless, so we can set up where your event actually is.', 'City venues often have set times for load-in and rules about lifts and access. Tell us early what your venue requires and we will plan around it.', 'Send us your date, venue and rough guest numbers and we will check availability.'],
    venues: ['Hotels and banqueting suites', 'Event spaces and bars', 'Office and company venues', 'Wedding venues', 'Graduation and prom venues'], nearby: ['harrow', 'watford', 'essex'],
    faq: [{ q: 'Do you cover all of London?', a: 'We cover London. Tell us the venue and date when you enquire and we will confirm.' }, { q: 'Can you work around venue access times?', a: 'Tell us your venue’s load-in details and we will plan the set-up around them.' }] },
  { slug: 'luton', name: 'Luton', label: 'Luton', lat: 51.8787, lng: -0.42, zoom: 10,
    metaTitle: '360 Photo Booth Hire in Luton', metaDesc: '360 video booth hire in Luton for weddings, birthdays, proms and corporate events. Props and custom filters included.',
    h1: '360 video booth hire in Luton', lead: 'From Luton weddings to birthday parties, we bring a 360 booth and a team to run it.',
    paras: ['Luton is part of the area we cover from Hertfordshire. We bring the platform, the camera arm, the lighting and an operator who looks after the booth for the whole hire.', 'Choose 4 or 6 hours, and add the LED enclosure if you want a lit, branded backdrop. Props and custom filters are included either way.', 'Tell us your venue and date and we will confirm availability.'],
    venues: ['Banqueting and wedding venues', 'Community and function halls', 'Hotels and restaurants', 'Marquees', 'Company events'], nearby: ['hertfordshire', 'watford', 'london'],
    faq: [{ q: 'Do you cover Luton?', a: 'Yes, Luton is within the area we cover.' }, { q: 'Can I choose the music?', a: 'Yes. Clips can carry the music of your choice.' }] },
  { slug: 'harrow', name: 'Harrow', label: 'Harrow', lat: 51.5806, lng: -0.342, zoom: 11,
    metaTitle: '360 Photo Booth Hire in Harrow', metaDesc: '360 video booth hire in Harrow: slow-motion 360° clips for weddings, birthdays, proms, graduations and corporate events.',
    h1: '360 video booth hire in Harrow', lead: 'Harrow events get the full 360 booth experience, with our team on site throughout.',
    paras: ['We cover Harrow alongside Watford and the rest of north-west London. The platform takes groups, so a whole table of guests can spin together.', 'Our staff set up, run the booth during your event and pack down afterwards, so you can enjoy the day.', 'Tell us your date and venue to check availability.'],
    venues: ['Wedding and banqueting venues', 'Community halls', 'Restaurants and function rooms', 'School and college events', 'Company parties'], nearby: ['watford', 'london', 'hertfordshire'],
    faq: [{ q: 'Do you cover Harrow?', a: 'Yes. Harrow is one of the areas we cover.' }, { q: 'Do you provide staff?', a: 'Yes. Our team set up, run the booth throughout your event and pack down.' }] },
  { slug: 'essex', name: 'Essex', label: 'Essex', lat: 51.7356, lng: 0.4685, zoom: 9,
    metaTitle: '360 Photo Booth Hire in Essex', metaDesc: '360 video booth hire in Essex for weddings, birthdays and corporate events. Hertfordshire-based, LED enclosure optional.',
    h1: '360 video booth hire in Essex', lead: 'We travel from Hertfordshire to events across Essex.',
    paras: ['Essex is part of the area we cover. For events further from our base, give us your venue and date early and we will confirm everything for your event.', 'The booth runs wirelessly, so it can go where your party is, indoors or under a marquee, with the staff and lighting to match.', 'Send us the date, the venue and the guest numbers and we will check availability.'],
    venues: ['Wedding barns and venues', 'Hotels and golf clubs', 'Marquees', 'Function suites', 'Corporate events'], nearby: ['london', 'hertfordshire', 'luton'],
    faq: [{ q: 'Do you cover Essex?', a: 'Yes. Tell us the venue when you enquire and we will confirm the details for your date.' }, { q: 'Can you set up in a marquee?', a: 'Tell us about the space and surface and we will talk through what is needed.' }] },
];
export const areaBySlug = (s: string) => AREAS.find((a) => a.slug === s);
