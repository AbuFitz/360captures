import { NextResponse, after } from 'next/server';
import { processOutbox } from '@/lib/outbox';
import { pool, toAppError, AppError } from '@/lib/db';
import { enquirySchema, rateLimited } from '@/lib/validation';

export const dynamic = 'force-dynamic';
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(req: Request) {
  // CSRF / origin control: the browser must send this from our own origin.
  const origin = req.headers.get('origin'); const host = req.headers.get('host');
  if (!origin || !host || new URL(origin).host !== host) return json({ ok: false, error: 'Request blocked.' }, 403);
  if ((Number(req.headers.get('content-length')) || 0) > 20_000) return json({ ok: false, error: 'Request too large.' }, 413);
  const ip = (req.headers.get('x-forwarded-for') ?? 'local').split(',')[0].trim();
  if (rateLimited(`enq:${ip}`)) return json({ ok: false, error: 'Too many attempts. Please wait a few minutes or email us directly.' }, 429);

  let body: unknown; try { body = await req.json(); } catch { return json({ ok: false, error: 'Invalid request.' }, 400); }
  const parsed = enquirySchema.safeParse(body);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const i of parsed.error.issues) fields[String(i.path[0] ?? 'form')] ??= i.message;
    return json({ ok: false, fields }, 422);
  }
  const v = parsed.data;
  if (v.website) return json({ ok: true, ref: 'ENQ-RECEIVED', duplicate: false });      // honeypot: pretend success, store nothing

  try {
    const r = await pool.query(`select app.submit_enquiry($1::jsonb) as r`, [JSON.stringify({ ...v, venue_name: v.venue_name || 'Venue to be confirmed', package_id: v.package_id || null })]);
    // Success is reported ONLY after the row is committed. Emails go out right after the response (the daily cron retries any that fail).
    if (!r.rows[0].r.duplicate) after(() => processOutbox().catch(() => {}));
    return json({ ok: true, ref: r.rows[0].r.ref, duplicate: r.rows[0].r.duplicate });
  } catch (e) {
    const err = toAppError(e);
    if (err instanceof AppError && err.code === 'invalid:package') return json({ ok: false, fields: { package_id: 'That package is no longer available. Choose another.' } }, 422);
    console.error('enquiry.persist_failed', (e as Error).message);                     // no PII in logs
    return json({ ok: false, error: 'We could not save your enquiry. Nothing was sent — please try again, or email us.' }, 500);
  }
}
