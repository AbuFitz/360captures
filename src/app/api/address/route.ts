import { NextResponse } from 'next/server';
import { rateLimited } from '@/lib/validation';

export const dynamic = 'force-dynamic';
const json = (b: unknown, status = 200) => NextResponse.json(b, { status, headers: { 'Cache-Control': 'no-store' } });

/**
 * Venue and address search using OpenStreetMap's Nominatim (free, no key, ODbL data).
 * Usage policy: identifying User-Agent, max 1 request/second, cache results, search only on request (never as-you-type).
 * Open data lacks many house numbers (full UK address lists are Royal Mail PAF, licensed), so every field stays editable.
 */
type Hit = { label: string; venue_name: string; venue_address: string; venue_town: string; venue_postcode: string };
const cache = new Map<string, { at: number; hits: Hit[] }>();
let chain: Promise<unknown> = Promise.resolve(), last = 0;
const throttled = <T,>(fn: () => Promise<T>): Promise<T> => {
  const run = chain.then(async () => { const wait = Math.max(0, last + 1100 - Date.now()); if (wait) await new Promise((r) => setTimeout(r, wait)); last = Date.now(); return fn(); });
  chain = run.catch(() => {}); return run;
};
const NOT_A_VENUE = new Set(['road', 'residential', 'unclassified', 'service', 'tertiary', 'secondary', 'primary', 'footway', 'postcode', 'house', 'yes', 'apartments', 'terrace', 'detached']);

export async function GET(req: Request) {
  const host = req.headers.get('host'); const origin = req.headers.get('origin') ?? req.headers.get('referer');
  if (!origin || !host || new URL(origin).host !== host) return json({ ok: false }, 403);
  const ip = (req.headers.get('x-forwarded-for') ?? 'local').split(',')[0].trim();
  if (rateLimited(`addr:${ip}`, 20, 10 * 60_000)) return json({ ok: false, error: 'rate' }, 429);
  const q = (new URL(req.url).searchParams.get('q') ?? '').replace(/\s+/g, ' ').trim();
  if (q.length < 3 || q.length > 120) return json({ ok: false, error: 'short' }, 422);
  const key = q.toLowerCase(); const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 3_600_000) return json({ ok: true, hits: hit.hits });
  try {
    const hits = await throttled(async (): Promise<Hit[]> => {
      const u = new URL('https://nominatim.openstreetmap.org/search');
      u.search = new URLSearchParams({ q, countrycodes: 'gb', format: 'jsonv2', addressdetails: '1', limit: '6', 'accept-language': 'en-GB' }).toString();
      const res = await fetch(u, { signal: AbortSignal.timeout(6000), headers: { 'User-Agent': '360captures-website/1.0 (venue search for an events website)', Accept: 'application/json' } });
      if (!res.ok) throw new Error(`nominatim ${res.status}`);
      const rows = (await res.json()) as any[];
      const seen = new Set<string>(); const out: Hit[] = [];
      for (const r of rows) {
        const a = r.address ?? {};
        const street = [a.house_number, a.road].filter(Boolean).join(' ');
        const town = a.town || a.city || a.village || a.suburb || a.hamlet || a.county || '';
        const name = r.name && !NOT_A_VENUE.has(r.type) && r.name !== a.road ? String(r.name) : '';
        const postcode = String(a.postcode ?? '').toUpperCase();
        const label = [name || street, name ? street : '', town, postcode].filter(Boolean).join(', ');
        if (!label || seen.has(label)) continue; seen.add(label);
        out.push({ label, venue_name: name, venue_address: street, venue_town: town, venue_postcode: postcode });
      }
      return out;
    });
    cache.set(key, { at: Date.now(), hits });
    if (cache.size > 500) cache.delete(cache.keys().next().value as string);
    return json({ ok: true, hits });
  } catch { return json({ ok: false, error: 'unavailable' }); }
}
