import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireManager } from '@/lib/auth';
import { asMember } from '@/lib/db';
import { getEnquiry } from '@/lib/queries';
import { fDate, fDateTime, gbp, duration } from '@/lib/format';
import { CalendarDays, Inbox, MapPin, MessageSquare, Package, PartyPopper, Users } from 'lucide-react';
import { ACTION_LABEL, ENQ_STATUS, Fact, Facts, Flash, Pill, evType } from '@/components/admin/bits';
import { addNote, setEnquiryStatus, updateEnquiry } from '../../../actions';
export const metadata = { title: 'Enquiry' };

export default async function EnquiryPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { id } = await params; const sp = await searchParams; const m = await requireManager();
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const d = await asMember(m.userId, ['owner', 'manager'], (c) => getEnquiry(c, id));
  if (!d) notFound();
  const { e } = d; const snap = e.package_snapshot;
  const date = e.preferred_date ? fDate(new Date(e.preferred_date).toISOString()) : 'Date not set';
  return (
    <>
      <Link href="/admin/enquiries" className="back">Enquiries</Link>
      <div className="pt-head"><div className="row"><h1>{e.public_ref}</h1><Pill map={ENQ_STATUS} v={e.status} /></div></div>
      <Flash ok={sp.ok} error={sp.error} />
      <nav className="qa" aria-label="Quick actions">
        {!d.booking && e.status !== 'declined' && e.status !== 'closed' && <Link className="btn btn-primary" href={`/admin/bookings/new?enquiry=${e.id}`}>Create booking</Link>}
        {d.booking && <Link className="btn btn-primary" href={`/admin/bookings/${d.booking.id}`}>Open booking {d.booking.public_ref}</Link>}
        <a className="btn btn-ghost" href={`tel:${String(e.phone ?? '').replace(/\s/g, '')}`}>Call</a>
        <a className="btn btn-ghost" href={`mailto:${e.email}`}>Email</a>
      </nav>
      {e.status !== 'confirmed' && <div className="notice warn flash">This is an <strong>enquiry</strong>, not a confirmed booking. It becomes confirmed only when a booking is confirmed.</div>}
      <div className="pt-grid g2">
        <div className="stack">
          <section className="pt-card"><h2 className="card-title">Customer</h2>
            <div className="who"><span className="avatar" aria-hidden>{String(e.name).trim().charAt(0).toUpperCase()}</span><div><strong>{e.name}</strong><div className="muted"><a href={`mailto:${e.email}`}>{e.email}</a> · <a href={`tel:${String(e.phone).replace(/\s/g, '')}`}>{e.phone}</a></div></div></div>
            {d.dupes.length > 0 && <div className="notice warn" style={{ marginTop: 12 }}>Possible repeat customer, also enquired as {d.dupes.map((x: any, i: number) => <span key={x.id}>{i > 0 && ', '}<Link className="tlink" href={`/admin/enquiries/${x.id}`}>{x.public_ref}</Link></span>)}. Not merged automatically.</div>}
          </section>
          <section className="pt-card"><h2 className="card-title">Event</h2>
            <Facts cols={2}>
              <Fact icon={PartyPopper} label="Type">{evType(e.event_type)}</Fact>
              <Fact icon={CalendarDays} label="Date">{date}{e.preferred_start ? ` at ${String(e.preferred_start).slice(0, 5)}` : ''}</Fact>
              <Fact icon={Users} label="Guests">{e.guest_count ?? 'Not sure yet'}</Fact>
              <Fact icon={Package} label="Package">{snap ? `${snap.name}, ${duration(snap.duration_minutes)}${snap.price_pence != null ? ` · ${gbp(snap.price_pence)}` : ''}` : 'None chosen'}</Fact>
              <Fact icon={MapPin} label="Venue" wide>{e.venue_name || 'Not given'}{e.venue_postcode ? `, ${e.venue_postcode}` : ''}{e.venue_postcode && <> · <a className="tlink" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.venue_postcode)}`}>Directions</a></>}</Fact>
              <Fact icon={MessageSquare} label="Their message" wide>{e.message || 'No message'}</Fact>
              <Fact icon={Inbox} label="Received" wide>{fDateTime(e.created_at)} · {e.source}</Fact>
            </Facts>
          </section>
          <section className="pt-card"><h2 style={{ marginBottom: 10 }}>Internal notes</h2>
            <form action={addNote} className="form"><input type="hidden" name="enquiry_id" value={e.id} /><div className="field"><label htmlFor="body">Add a note (management only)</label><textarea id="body" name="body" required maxLength={4000} style={{ minHeight: 80 }} /></div><button className="btn btn-ghost" type="submit" style={{ justifySelf: 'start' }}>Add note</button></form>
            <ul className="tl" style={{ marginTop: 12 }}>{d.notes.map((n: any) => <li key={n.id}><time>{n.display_name} · {fDateTime(n.created_at)}</time>{n.body}</li>)}</ul>
          </section>
        </div>
        <div className="stack">
          {!d.booking && ['new', 'contacted', 'awaiting_confirmation'].includes(e.status) && <section className="pt-card next"><h2 className="card-title">Next step</h2>
            {e.status === 'new' && <><p>Reply to {String(e.name).split(' ')[0]} by phone or email, then mark it as replied.</p>
              <form action={setEnquiryStatus}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="version" value={e.version} /><input type="hidden" name="status" value="contacted" /><button className="btn btn-primary" type="submit">I have replied</button></form></>}
            {e.status === 'contacted' && <><p>You have replied. If they are still deciding, mark it as waiting on them. If they want to go ahead, create the booking.</p>
              <form action={setEnquiryStatus}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="version" value={e.version} /><input type="hidden" name="status" value="awaiting_confirmation" /><button className="btn btn-ghost" type="submit">Waiting on customer</button></form></>}
            {e.status === 'awaiting_confirmation' && <p>Waiting for the customer to decide. When they say yes, create the booking. If they do not want it, decline below.</p>}
            <Link className="btn btn-primary" style={{ marginTop: 10 }} href={`/admin/bookings/new?enquiry=${e.id}`}>Create booking from this</Link>
          </section>}
          <section className="pt-card"><h2 style={{ marginBottom: 10 }}>Booking</h2>
            {d.booking ? <p>Linked booking <Link className="tlink" href={`/admin/bookings/${d.booking.id}`}>{d.booking.public_ref}</Link> ({d.booking.status}).</p> : (e.status === 'declined' || e.status === 'closed') ? <p className="muted">Reopen this enquiry to create a booking.</p> : <Link className="btn btn-primary" href={`/admin/bookings/new?enquiry=${e.id}`}>Create booking</Link>}
          </section>
          <section className="pt-card"><h2 style={{ marginBottom: 10 }}>Status</h2>
            {e.status === 'confirmed' ? <p className="muted">Confirmed via its booking. Cancel the booking to change this.</p> : (
              <form action={setEnquiryStatus} className="form"><input type="hidden" name="id" value={e.id} /><input type="hidden" name="version" value={e.version} />
                <div className="field"><label htmlFor="st">Change status</label><select id="st" name="status" defaultValue={e.status}>{(['new', 'contacted', 'awaiting_confirmation', 'declined', 'closed'] as const).map((k) => <option key={k} value={k}>{ENQ_STATUS[k].label}</option>)}</select></div>
                <button className="btn btn-ghost" type="submit" style={{ justifySelf: 'start' }}>{['declined', 'closed'].includes(e.status) ? 'Reopen or update' : 'Save status'}</button></form>)}
          </section>
          <section className="pt-card"><h2 style={{ marginBottom: 10 }}>Quote &amp; owner</h2>
            <form action={updateEnquiry} className="form"><input type="hidden" name="id" value={e.id} /><input type="hidden" name="version" value={e.version} />
              <div className="field"><label htmlFor="quote">Quoted total (£)</label><input id="quote" name="quote" type="number" step="0.01" min="0" defaultValue={e.quote_pence != null ? e.quote_pence / 100 : ''} /></div>
              <div className="field"><label htmlFor="assignee">Handled by</label><select id="assignee" name="assignee" defaultValue={e.assigned_to ?? ''}><option value="">Unassigned</option>{d.managers.map((x: any) => <option key={x.id} value={x.id}>{x.display_name}</option>)}</select></div>
              <button className="btn btn-ghost" type="submit" style={{ justifySelf: 'start' }}>Save</button></form>
          </section>
          <section className="pt-card"><h2 style={{ marginBottom: 8 }}>History</h2><ul className="tl">{d.activity.map((a: any) => <li key={a.id}><time>{fDateTime(a.created_at)}{a.display_name ? ` · ${a.display_name}` : ''}</time>{ACTION_LABEL[a.action] ?? a.action}{a.metadata?.to ? ` → ${a.metadata.to}` : ''}</li>)}</ul></section>
        </div>
      </div>
    </>
  );
}
