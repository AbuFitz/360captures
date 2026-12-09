import { pool } from '@/lib/db';
import { sha256 } from '@/lib/tokens';
import { buildIcs, type FeedRow } from '@/lib/ics';
export const dynamic = 'force-dynamic';

// Revocable private feed. Token is hashed at rest; responses are not cacheable by shared proxies; no token is logged.
export async function GET(_req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const clean = token.replace(/\.ics$/, '');
  const rows = (await pool.query<FeedRow>(`select * from app.feed_events($1)`, [sha256(clean)])).rows;
  const valid = (await pool.query(`select 1 from app.feed_tokens where token_hash=$1 and revoked_at is null`, [sha256(clean)])).rowCount;
  if (!valid) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
  return new Response(buildIcs(rows, '360 Captures — events'), {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer' },
  });
}
