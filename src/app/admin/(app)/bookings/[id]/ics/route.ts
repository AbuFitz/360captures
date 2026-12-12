import { requireManager } from '@/lib/auth';
import { asMember } from '@/lib/db';
import { buildIcs } from '@/lib/ics';
export const dynamic = 'force-dynamic';
// Individual .ics export for management: sanitised like the feeds (no customer, price or notes).
export async function GET(_r: Request, ctx: { params: Promise<{ id: string }> }) {
  const m = await requireManager(); const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response('Not found', { status: 404 });
  const rows = await asMember(m.userId, ['owner', 'manager'], async (c) => (await c.query(`select id::text as uid, public_ref as booking_ref, status, start_at, end_at, concat_ws(', ', venue_name, venue_address, venue_town, venue_postcode) as venue_name, ics_sequence as sequence, updated_at from app.bookings where id=$1`, [id])).rows);
  if (!rows[0]) return new Response('Not found', { status: 404 });
  return new Response(buildIcs(rows, `Booking ${rows[0].booking_ref}`), { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': `attachment; filename="${rows[0].booking_ref}.ics"`, 'Cache-Control': 'private, no-store' } });
}
