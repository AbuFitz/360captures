import 'server-only';
import { query } from './db';

export type PublicPackage = { id: string; name: string; duration_minutes: number; price_pence: number | null; summary: string };
export async function getPublishedPackages(): Promise<PublicPackage[]> {
  try {
    return await query<PublicPackage>(`select id, name, duration_minutes, price_pence, summary from app.packages where published and not archived order by sort_order, duration_minutes`);
  } catch { return []; }   // site must still render (and say nothing false) if the database is unreachable
}
export const FAQ = [
  { q: 'Where do you cover?', a: 'Based in Hertfordshire. Available across Watford and surrounding areas, London, Luton, Harrow, Essex and the rest of the UK. Tell us where your event is when you enquire.' },
  { q: 'How do I book?', a: 'Choose a package and send your event details; we will contact you to confirm availability.' },
  { q: 'Is my booking confirmed when I enquire?', a: 'No. An enquiry is a request, not a booking. We will confirm separately once we have agreed the details and checked availability.' },
  { q: 'Can I customise the visuals?', a: 'Custom filters are available — ask us about options.' },
  { q: 'What equipment is included?', a: 'We offer a 360 photo booth with LED enclosure, 4K visuals and props. Ask us to confirm your package details.' },
];
