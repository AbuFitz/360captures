import { requireMember } from '@/lib/auth';
import { staffEvents } from '@/lib/staff';
import { EventCard } from '../page';
export const metadata = { title: 'Upcoming' };
export default async function Upcoming() {
  const m = await requireMember(['owner', 'manager', 'event_staff', 'viewer'], { login: '/admin/login' });
  const all = (await staffEvents(m.userId, m.role)).filter((e: any) => new Date(e.end_at) > new Date());
  return (<><h1>Upcoming</h1>{m.role === 'viewer' && <p className="muted small">Read-only schedule. Customer details are not shown.</p>}{all.length === 0 ? <div className="st-card"><strong>No upcoming events.</strong><span className="muted">Events you are assigned to appear here.</span></div> : all.map((e: any) => <EventCard key={e.booking_id} e={e} />)}</>);
}
