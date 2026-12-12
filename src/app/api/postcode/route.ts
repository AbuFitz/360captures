import { NextResponse } from 'next/server';
import { isUkPostcode, normalisePostcode, rateLimited } from '@/lib/validation';

export const dynamic = 'force-dynamic';
const json = (b: unknown, status = 200) => NextResponse.json(b, { status, headers: { 'Cache-Control': 'no-store' } });

/**
 * Postcode check for the enquiry form, using postcodes.io (free, no key; ONS/OS open data under the Open Government Licence).
 * Open data has no street-level addresses (those are Royal Mail's licensed PAF), so this confirms the postcode and suggests the
 * town or area. Failure is never fatal: the form still works by hand.
 */
export async function GET(req: Request) {
  const host = req.headers.get('host'); const origin = req.headers.get('origin') ?? req.headers.get('referer');
  if (!origin || !host || new URL(origin).host !== host) return json({ ok: false }, 403);
  const ip = (req.headers.get('x-forwarded-for') ?? 'local').split(',')[0].trim();
  if (rateLimited(`pc:${ip}`, 40, 10 * 60_000)) return json({ ok: false, error: 'rate' }, 429);
  const q = new URL(req.url).searchParams.get('q') ?? '';
  if (!isUkPostcode(q)) return json({ ok: false, error: 'format' }, 422);
  const pc = normalisePostcode(q);
  try {
    const res = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(pc)}`, { signal: AbortSignal.timeout(4000), headers: { Accept: 'application/json' } });
    if (res.status === 404) return json({ ok: false, error: 'unknown', postcode: pc });
    if (!res.ok) return json({ ok: false, error: 'unavailable' });
    const r = (await res.json()).result ?? {};
    const area = r.admin_district || r.parish || r.admin_ward || '';
    return json({ ok: true, postcode: r.postcode ?? pc, area, county: r.admin_county ?? '', region: r.region ?? '' });
  } catch { return json({ ok: false, error: 'unavailable' }); }
}
