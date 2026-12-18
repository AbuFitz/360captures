import 'server-only';
import { unstable_cache } from 'next/cache';
import { query } from './db';
import { gbpWhole, type HireOption } from './pricing-shared';
export { gbpWhole, type HireOption };

/**
 * Hire prices come from the database (owner-editable in the portal). The starting values were the prices the client
 * approved from their own Instagram price list. If the database cannot be read we return NO prices rather than
 * guess, so the site never shows a number that may be out of date.
 */
const readHireOptions = unstable_cache(async (): Promise<HireOption[]> => {
  const rows = await query<{ hours: number; plain_pence: number; led_pence: number | null }>(
    `select hours, plain_pence, led_pence from app.hire_options where published order by sort_order, hours`);
  return rows.map((r) => ({ hours: r.hours, plain: r.plain_pence, led: r.led_pence }));   // a thrown error is never cached
}, ['hire-options'], { revalidate: Number(process.env.PUBLIC_DATA_TTL) || 60, tags: ['site-data'] });

export async function getHireOptions(): Promise<{ options: HireOption[]; ok: boolean }> {
  try { return { ok: true, options: await readHireOptions() }; }
  catch (e) { console.error('pricing.read_failed', (e as Error).message); return { ok: false, options: [] }; }
}
