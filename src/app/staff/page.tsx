import Link from 'next/link';
import { requireMember } from '@/lib/auth';
import { staffEvents } from '@/lib/staff';
import { fDate, fTime, TZ } from '@/lib/format';

const dayKey = (d: Date | string) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(d));
export function EventCard({ e }: { e: any }) {
  return (
    <Link className="st-card" href={e.assignment_status ? `/staff/events/${e.booking_id}` : '#'} aria-disabled={!e.assignment_status}>
      <div className="when">{fTime(e.start_at)}–{fTime(e.end_at)} · {fDate(e.start_at)}</div>
      <div><strong>{e.venue_name}</strong></div>
      <div className="row">{e.status === 'cancelled' && <span className="pill bad">Cancelled</span>}{e.assignment_status === 'assigned' && <span className="pill warn">Please acknowledge</span>}{e.assignment_status === 'acknowledged' && <span className="pill ok">Acknowledged</span>}</div>
    </Link>
  );
}
export default async function Today() {
  const m = await requireMember(['owner', 'manager', 'event_staff', 'viewer'], { login: '/admin/login' });
  const all = await staffEvents(m.userId, m.role); const today = dayKey(new Date());
  const todays = all.filter((e: any) => dayKey(e.start_at) === today && e.status !== 'cancelled');
  const pending = all.filter((e: any) => e.assignment_status === 'assigned' && e.status !== 'cancelled' && new Date(e.end_at) > new Date());
  return (<>
    <h1>Today</h1>
    {pending.length > 0 && <div className="notice warn" role="status">{pending.length} event{pending.length > 1 ? 's' : ''} waiting for you to acknowledge.</div>}
    {todays.length === 0 ? <div className="st-card"><strong>Nothing scheduled today.</strong><span className="muted">Check Upcoming for your next event.</span></div> : todays.map((e: any) => <EventCard key={e.booking_id} e={e} />)}
    {pending.filter((e: any) => dayKey(e.start_at) !== today).length > 0 && <><h2>To acknowledge</h2>{pending.filter((e: any) => dayKey(e.start_at) !== today).map((e: any) => <EventCard key={e.booking_id} e={e} />)}</>}
  </>);
}
