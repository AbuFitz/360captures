import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireMember } from '@/lib/auth';
import { staffEvent } from '@/lib/staff';
import { fDate, fTime, fDateTime } from '@/lib/format';
import { Flash, evType } from '@/components/admin/bits';
import { staffAcknowledge, staffTask } from '../../../admin/actions';
import { AutoSubmitCheck } from './AutoSubmitCheck';
export const metadata = { title: 'Event' };

export default async function StaffEventPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { id } = await params; const sp = await searchParams;
  const m = await requireMember(['owner', 'manager', 'event_staff'], { login: '/admin/login' });
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const d = await staffEvent(m.userId, id);
  if (!d) notFound();                       // unassigned → indistinguishable from nonexistent
  const { e } = d;
  return (<>
    <Link className="tlink small" href="/staff/upcoming">← Upcoming</Link>
    <Flash ok={sp.ok} error={sp.error} />
    {e.status === 'cancelled' && <div className="notice bad" role="alert"><strong>This event was cancelled.</strong> You no longer need to attend.</div>}
    <h1>{e.venue_name}</h1>
    <div className="st-card"><div className="when">{fDate(e.start_at)}</div><div>{fTime(e.start_at)}–{fTime(e.end_at)}{e.arrival_at && <> · <strong>Arrive {fTime(e.arrival_at)}</strong></>}</div></div>
    <dl className="kv st-card" style={{ gridTemplateColumns: '110px 1fr' }}><dt>Venue</dt><dd>{e.venue_name}{e.venue_address ? `, ${e.venue_address}` : ''}{e.venue_postcode ? `, ${e.venue_postcode}` : ''}{e.venue_postcode && <><br /><a className="tlink" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.venue_postcode)}`}>Open directions</a></>}</dd><dt>Event</dt><dd>{evType(e.event_type)}{e.guest_count ? ` · ~${e.guest_count} guests` : ''}</dd><dt>Your role</dt><dd>{e.role_on_event}</dd><dt>Instructions</dt><dd>{e.staff_instructions || 'None added.'}</dd></dl>
    {e.status !== 'cancelled' && e.assignment_status === 'assigned' && (
      <div className="st-card"><strong>Can you do this event?</strong>
        <form action={staffAcknowledge}><input type="hidden" name="booking_id" value={e.booking_id} /><input type="hidden" name="status" value="acknowledged" /><button className="btn btn-primary" type="submit">Acknowledge — I&rsquo;ll be there</button></form>
        <form action={staffAcknowledge}><input type="hidden" name="booking_id" value={e.booking_id} /><input type="hidden" name="status" value="declined" /><button className="btn btn-ghost" type="submit">I can&rsquo;t make it</button></form></div>)}
    {e.assignment_status === 'acknowledged' && <div className="notice ok">You acknowledged this event.</div>}
    <section className="st-card"><h2>Checklist</h2>{d.tasks.length === 0 ? <span className="muted">No checklist for this event.</span> : d.tasks.map((t: any) => (
      <form key={t.task_id} action={staffTask}><input type="hidden" name="booking_id" value={e.booking_id} /><input type="hidden" name="task_id" value={t.task_id} /><AutoSubmitCheck done={!!t.completed_at} title={t.title} /></form>))}</section>
    {d.crew.length > 0 && <section className="st-card"><h2>Team on this event</h2>{d.crew.map((c: any, i: number) => <div key={i}>{c.display_name} <span className="muted">· {c.role_on_event}</span></div>)}</section>}
    <p className="muted small">You only see events you are assigned to. Customer contact details are held by management.</p>
  </>);
}
