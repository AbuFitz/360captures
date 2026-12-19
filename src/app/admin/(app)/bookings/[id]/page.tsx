import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireManager } from '@/lib/auth';
import { asMember } from '@/lib/db';
import { getBooking } from '@/lib/queries';
import { duration, fDate, fDateTime, gbp, utcToLocalInput, venueLine, venueParts, mapsUrl, calendarLinks } from '@/lib/format';
import { CalendarDays, Clock, Lock, MapPin, Package, PartyPopper, PoundSterling, Truck, Users } from 'lucide-react';
import { actionLabel, BK_STATUS, Fact, Facts, Flash, Pill, evType } from '@/components/admin/bits';
import { addNote, addTask, assignStaff, bookingAction, unassignStaff } from '../../../actions';
export const metadata = { title: 'Booking' };

export default async function BookingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { id } = await params; const sp = await searchParams; const m = await requireManager();
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const d = await asMember(m.userId, ['owner', 'manager'], (c) => getBooking(c, id));
  if (!d) notFound();
  const { b } = d; const live = b.status === 'tentative' || b.status === 'confirmed';
  const assignedIds = new Set(d.crew.map((x: any) => x.staff_id));
  return (
    <>
      <Link href="/admin/bookings" className="back">Bookings</Link>
      <div className="pt-head"><div className="row"><h1>{b.public_ref}</h1><Pill map={BK_STATUS} v={b.status} /></div>
        <div className="row">{b.enquiry_id && <Link className="btn btn-ghost btn-sm" href={`/admin/enquiries/${b.enquiry_id}`}>Enquiry {b.enquiry_ref}</Link>}</div></div>
      <Flash ok={sp.ok} error={sp.error} />
      <nav className="qa" aria-label="Quick actions">
        <a className="btn btn-ghost" href={`tel:${String(b.phone).replace(/\s/g, '')}`}>Call</a>
        <a className="btn btn-ghost" href={`mailto:${b.email}`}>Email</a>
        {venueLine(b) && <a className="btn btn-ghost" target="_blank" rel="noopener noreferrer" href={mapsUrl(b)}>Directions</a>}
        <details className="cal-menu"><summary className="btn btn-ghost">Add to calendar</summary>
          <div className="cal-list">{(() => { const l = calendarLinks(b); return <>
            <a href={l.google} target="_blank" rel="noopener noreferrer">Google Calendar</a>
            <a href={l.outlook} target="_blank" rel="noopener noreferrer">Outlook.com</a>
            <a href={l.microsoft365} target="_blank" rel="noopener noreferrer">Microsoft 365</a>
            <a href={`/admin/bookings/${b.id}/ics`}>Apple or other (.ics)</a></>; })()}</div></details>
      </nav>
      {b.status === 'tentative' && <div className="notice warn flash"><strong>On hold, not confirmed yet.</strong> The booth is held until {fDateTime(b.hold_expires_at)}; after that the slot is released automatically.</div>}
      <div className="pt-grid g2 bk-grid">
        <div className="stack bk-main">
          <section className="pt-card" data-bk="customer"><h2 className="card-title">Customer</h2>
            <div className="who"><div><strong>{b.name}</strong><div className="who-links"><a href={`mailto:${b.email}`}>{b.email}</a><a href={`tel:${String(b.phone).replace(/\s/g, '')}`}>{b.phone}</a></div></div></div></section>
          <section className="pt-card" data-bk="event"><h2 className="card-title">Event</h2>
            <Facts cols={2}>
              <Fact icon={CalendarDays} label="Date">{new Intl.DateTimeFormat('en-GB', { dateStyle: 'full', timeZone: 'Europe/London' }).format(b.start_at)}</Fact>
              <Fact icon={Clock} label="Time">{new Intl.DateTimeFormat('en-GB', { timeStyle: 'short', timeZone: 'Europe/London' }).format(b.start_at)} to {new Intl.DateTimeFormat('en-GB', { timeStyle: 'short', timeZone: 'Europe/London' }).format(b.end_at)} <span className="muted">({duration(Math.round((+b.end_at - +b.start_at) / 60000))})</span></Fact>
              <Fact icon={PartyPopper} label="Type">{evType(b.event_type)}</Fact>
              <Fact icon={Users} label="Guests">{b.guest_count ?? 'Not sure yet'}</Fact>
              <Fact icon={Package} label="Package">{b.package_snapshot ? `${b.package_snapshot.name} (${duration(b.package_snapshot.duration_minutes)})` : 'Not chosen'}</Fact>
              <Fact icon={PoundSterling} label="Agreed price">{b.quote_pence != null ? gbp(b.quote_pence) : 'Not set'}</Fact>
            </Facts></section>
          <section className="pt-card" data-bk="venue"><h2 className="card-title">Venue and timing</h2>
            <Facts cols={2}>
              <Fact icon={MapPin} label="Venue" wide><span className="addr">{venueParts(b).map((x, i) => <span key={i}>{x}</span>)}</span><a className="tlink" target="_blank" rel="noopener noreferrer" href={mapsUrl(b)}>Directions</a></Fact>
              <Fact icon={Truck} label="Crew arrival">{b.arrival_at ? fDateTime(b.arrival_at) : 'Not set'}</Fact>
              <Fact icon={Lock} label="Booth kept free">{fDateTime(b.reserved_from)} to {fDateTime(b.reserved_until)} <span className="muted">(setup {b.setup_minutes}m, pack-down {b.teardown_minutes}m, travel {b.travel_minutes}m each way)</span></Fact>
            </Facts></section>
          {live && <section className="pt-card" data-bk="edit"><h2 style={{ marginBottom: 10 }}>Edit details</h2>
            <form action={bookingAction} className="form"><input type="hidden" name="id" value={b.id} /><input type="hidden" name="version" value={b.version} /><input type="hidden" name="op" value="details" />
              <div className="row2"><div className="field"><label htmlFor="venue_name">Venue</label><input id="venue_name" name="venue_name" type="text" defaultValue={b.venue_name} /></div><div className="field"><label htmlFor="venue_postcode">Postcode</label><input id="venue_postcode" name="venue_postcode" type="text" defaultValue={b.venue_postcode ?? ''} /></div></div>
              <div className="row2"><div className="field"><label htmlFor="venue_address">Street address</label><input id="venue_address" name="venue_address" type="text" defaultValue={b.venue_address ?? ''} /></div><div className="field"><label htmlFor="venue_town">Town or city</label><input id="venue_town" name="venue_town" type="text" defaultValue={b.venue_town ?? ''} /></div></div>
              <div className="row2"><div className="field"><label htmlFor="arrival">Crew arrival (UK time)</label><input id="arrival" name="arrival" type="datetime-local" defaultValue={b.arrival_at ? utcToLocalInput(b.arrival_at) : ''} /></div></div>
              <div className="row2"><div className="field"><label htmlFor="guest_count">Guests</label><input id="guest_count" name="guest_count" type="number" min="1" defaultValue={b.guest_count ?? ''} /></div><div className="field"><label htmlFor="quote">Agreed price (£)</label><input id="quote" name="quote" type="number" step="0.01" min="0" defaultValue={b.quote_pence != null ? b.quote_pence / 100 : ''} /></div></div>
              <div className="field"><label htmlFor="staff_instructions">Instructions for crew (visible to assigned staff only)</label><textarea id="staff_instructions" name="staff_instructions" defaultValue={b.staff_instructions} style={{ minHeight: 70 }} /></div>
              <button className="btn btn-ghost" type="submit" style={{ justifySelf: 'start' }}>Save details</button></form></section>}
          <section className="pt-card" data-bk="crew"><h2 style={{ marginBottom: 10 }}>Crew</h2>
            {d.crew.length === 0 ? <p className="muted">No one assigned yet.</p> : <div className="tbl-wrap"><table className="tbl"><tbody>{d.crew.map((c: any) => <tr key={c.id}><td>{c.display_name}</td><td>{c.role_on_event}</td><td>{c.status === 'acknowledged' ? <span className="pill ok">Acknowledged</span> : <span className="pill warn">Awaiting acknowledgement</span>}</td><td>{live && <form action={unassignStaff}><input type="hidden" name="booking_id" value={b.id} /><input type="hidden" name="staff_id" value={c.staff_id} /><button className="btn btn-sm btn-danger" type="submit">Remove</button></form>}</td></tr>)}</tbody></table></div>}
            {live && <form action={assignStaff} className="row assign-row" style={{ marginTop: 12, alignItems: 'end' }}><input type="hidden" name="booking_id" value={b.id} /><div className="field" style={{ minWidth: 200 }}><label htmlFor="staff_id">Assign</label><select id="staff_id" name="staff_id" required defaultValue=""><option value="" disabled>Choose person…</option>{d.staff.filter((x: any) => !assignedIds.has(x.id)).map((x: any) => <option key={x.id} value={x.id}>{x.display_name} ({x.role.replace('_', ' ')})</option>)}</select></div><div className="field" style={{ width: 140 }}><label htmlFor="role">Role</label><input id="role" name="role" type="text" defaultValue="crew" /></div><button className="btn btn-ghost" type="submit">Assign</button></form>}
          </section>
          <section className="pt-card" data-bk="checklist"><h2 style={{ marginBottom: 10 }}>Event checklist</h2>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>{d.tasks.map((t: any) => <li key={t.id} style={{ padding: '6px 0', borderBottom: '1px solid #eceef2' }}>{t.completed_at ? '☑' : '☐'} {t.title} {!t.staff_visible && <span className="pill off">management only</span>}</li>)}{d.tasks.length === 0 && <li className="muted">No checklist items.</li>}</ul>
            <form action={addTask} className="row" style={{ marginTop: 10, alignItems: 'end' }}><input type="hidden" name="booking_id" value={b.id} /><div className="field" style={{ flex: 1, minWidth: 200 }}><label htmlFor="title">New item</label><input id="title" name="title" type="text" required /></div><label className="check"><input type="checkbox" name="staff_visible" defaultChecked />Visible to crew</label><button className="btn btn-ghost" type="submit">Add</button></form>
          </section>
          <section className="pt-card" data-bk="notes"><h2 style={{ marginBottom: 10 }}>Internal notes</h2><form action={addNote} className="form"><input type="hidden" name="booking_id" value={b.id} /><div className="field"><label htmlFor="body">Management-only note (never shown to crew)</label><textarea id="body" name="body" required style={{ minHeight: 70 }} /></div><button className="btn btn-ghost" type="submit" style={{ justifySelf: 'start' }}>Add note</button></form><ul className="hist" style={{ marginTop: 12 }}>{d.notes.map((n: any) => <li key={n.id}><time>{n.display_name} · {fDateTime(n.created_at)}</time>{n.body}</li>)}</ul></section>
        </div>
        <div className="stack bk-side">
          {(b.status === 'tentative' || b.status === 'confirmed' || live) && <section className="pt-card bk-manage" data-bk="manage"><h2 className="card-title">Manage booking</h2>
          {b.status === 'tentative' && <form action={bookingAction}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="version" value={b.version} /><input type="hidden" name="op" value="confirm" /><button className="btn btn-primary" type="submit">Confirm booking</button></form>}
          {b.status === 'confirmed' && <form action={bookingAction}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="version" value={b.version} /><input type="hidden" name="op" value="complete" /><button className="btn btn-ghost" type="submit">Mark as done</button></form>}
          {live && <details className="fold"><summary><h2>Reschedule</h2></summary>
            <form action={bookingAction} className="form"><input type="hidden" name="id" value={b.id} /><input type="hidden" name="version" value={b.version} /><input type="hidden" name="op" value="reschedule" />
              <div className="field"><label htmlFor="rs">New start (UK time)</label><input id="rs" name="start" type="datetime-local" required defaultValue={utcToLocalInput(b.start_at)} /></div><div className="field"><label htmlFor="re">New end</label><input id="re" name="end" type="datetime-local" required defaultValue={utcToLocalInput(b.end_at)} /></div>
              <p className="muted small">Checked against all other bookings, blocks and assigned crew before saving.</p><button className="btn btn-ghost" type="submit" style={{ justifySelf: 'start' }}>Reschedule</button></form></details>}
          {live && <details className="fold fold-danger"><summary><h2>Cancel booking</h2></summary>
            <form action={bookingAction} className="form"><input type="hidden" name="id" value={b.id} /><input type="hidden" name="version" value={b.version} /><input type="hidden" name="op" value="cancel" /><div className="field"><label htmlFor="reason">Reason</label><input id="reason" name="reason" type="text" required /></div>
              <p className="muted small">Releases the booth and crew. Assigned crew are queued a cancellation notice. The customer is not emailed automatically.</p><button className="btn btn-danger" type="submit" style={{ justifySelf: 'start' }}>Cancel booking</button></form></details>}
          </section>}
          {b.status === 'cancelled' && <section className="pt-card" data-bk="manage"><p><strong>Cancelled</strong> {b.cancelled_at && fDate(b.cancelled_at)} — {b.cancel_reason}</p></section>}
          <section className="pt-card" data-bk="history"><h2 style={{ marginBottom: 8 }}>History</h2><ul className="hist">{d.activity.map((a: any) => <li key={a.id}><time>{fDateTime(a.created_at)}{a.display_name ? ` · ${a.display_name}` : ''}</time>{actionLabel(a.action)}</li>)}</ul></section>
        </div>
      </div>
    </>
  );
}
