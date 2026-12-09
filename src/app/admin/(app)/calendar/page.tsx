import { requireManager } from '@/lib/auth';
import { asMember } from '@/lib/db';
import { calendarItems } from '@/lib/queries';
import { CalendarView, type CalItem } from './CalendarView';
export const metadata = { title: 'Calendar' };

export default async function CalendarPage() {
  const m = await requireManager();
  const d = await asMember(m.userId, ['owner', 'manager'], calendarItems);
  const items: CalItem[] = [
    ...d.bookings.flatMap((b: any): CalItem[] => [
      { id: `b-${b.id}`, title: `${b.status === 'tentative' ? '◌ Hold · ' : ''}${b.name} — ${b.venue_name}${b.crew ? ` · ${b.crew}` : ''}`, start: b.start_at.toISOString(), end: b.end_at.toISOString(), kind: b.status, url: `/admin/bookings/${b.id}`, crew: b.crew ?? '' },
      { id: `buf-${b.id}`, title: 'Setup / travel / teardown', start: b.reserved_from.toISOString(), end: b.reserved_until.toISOString(), kind: 'buffer', crew: '' },
    ]),
    ...d.blocks.map((x: any): CalItem => ({ id: `x-${x.id}`, title: `⛔ ${x.kind === 'maintenance' ? 'Maintenance' : 'Unavailable'}${x.private_note ? ` — ${x.private_note}` : ''}`, start: x.reserved_from.toISOString(), end: x.reserved_until.toISOString(), kind: 'block', crew: '' })),
    ...d.leave.map((x: any): CalItem => ({ id: `l-${x.id}`, title: `${x.display_name}: ${x.kind === 'leave' ? 'leave' : 'unavailable'}`, start: x.reserved_from.toISOString(), end: x.reserved_until.toISOString(), kind: 'leave', crew: x.display_name })),
  ];
  return (<><div className="ad-head"><h1>Calendar</h1></div><CalendarView items={items} /></>);
}
