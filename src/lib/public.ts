import 'server-only';
import { unstable_cache } from 'next/cache';
import { query } from './db';

export type PublicPackage = { id: string; name: string; duration_minutes: number; price_pence: number | null; summary: string };
const readPackages = unstable_cache(async (): Promise<PublicPackage[]> =>
  query<PublicPackage>(`select id, name, duration_minutes, price_pence, summary from app.packages where published and not archived order by sort_order, duration_minutes`),
  ['published-packages'], { revalidate: Number(process.env.PUBLIC_DATA_TTL) || 60, tags: ['site-data'] });
export async function getPublishedPackages(): Promise<PublicPackage[]> {
  try { return await readPackages(); } catch { return []; }   // site must still render (and say nothing false) if the database is unreachable
}
export const FAQ = [
  { q: 'Which areas do you cover in the UK?', a: 'We are based in Hertfordshire and cover anywhere in the UK, including Watford and surrounding areas, London, Luton, Harrow and Essex. Tell us where your event is when you enquire.' },
  { q: 'Is there a limit on the number of 360 videos I can take?', a: 'Ask us — we will confirm exactly what your package includes when we talk through your event.' },
  { q: 'Can I add my own song to the video?', a: 'Yes. Our visuals are HD with any music of your choice.' },
  { q: 'Can I add my own brand or filters?', a: 'Custom filters are available to tailor to your event. Tell us what you have in mind.' },
  { q: 'Is my booking confirmed when I enquire?', a: 'No. An enquiry is a request, not a booking. We will confirm separately once we have agreed the details and checked availability.' },
];
