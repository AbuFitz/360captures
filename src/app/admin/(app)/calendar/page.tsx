import { requireManager } from '@/lib/auth';
import { asMember } from '@/lib/db';
import { calendarItems } from '@/lib/queries';
import { CalendarView, type CalItem } from './CalendarView';
export const metadata = { title: 'Calendar' };

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams;
  const m = await requireManager();
  const d = await asMember(m.userId, ['owner', 'manager'], async (c) => ({ ...(await calendarItems(c)), resource: (await c.query(`select id from app.resources where active order by name limit 1`)).rows[0]?.id as string | undefined }));
  const iso = (x: Date) => x.toISOString();
  const items: CalItem[] = [
    ...d.bookings.flatMap((b: any): CalItem[] => [
      { id: `b-${b.id}`, kind: b.status, title: b.name, start: iso(b.start_at), end: iso(b.end_at), crew: b.crew ?? '', ref: b.public_ref, href: `/admin/bookings/${b.id}`, phone: b.phone, venue: b.venue_name, postcode: b.venue_postcode ?? '', eventType: b.event_type, guests: b.guest_count ?? null, reservedFrom: iso(b.reserved_from), reservedUntil: iso(b.reserved_until) },
      { id: `buf-${b.id}`, kind: 'buffer', title: 'Setup & travel', start: iso(b.reserved_from), end: iso(b.reserved_until), crew: '' },
    ]),
    ...d.blocks.map((x: any): CalItem => ({ id: `x-${x.id}`, refId: x.id, kind: 'block', title: x.kind === 'maintenance' ? 'Maintenance' : 'Booth unavailable', start: iso(x.reserved_from), end: iso(x.reserved_until), crew: '', note: x.private_note ?? '' })),
    ...d.leave.map((x: any): CalItem => ({ id: `l-${x.id}`, kind: 'leave', title: `${x.display_name} — time off`, start: iso(x.reserved_from), end: iso(x.reserved_until), crew: x.display_name, person: x.display_name })),
  ];
  return (<><div className="pt-head"><h1>Calendar</h1></div>
    {(sp.ok || sp.error) && <div className={`notice ${sp.error ? 'bad' : 'ok'} flash`} role={sp.error ? 'alert' : 'status'}>{sp.error ?? sp.ok}</div>}
    <CalendarView items={items} resourceId={d.resource ?? ''} /></>);
}
