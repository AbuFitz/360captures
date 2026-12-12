import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireManager } from '@/lib/auth';
import { asMember } from '@/lib/db';
import { getEnquiry } from '@/lib/queries';
import { fDate, fDateTime, gbp, duration } from '@/lib/format';
import { ACTION_LABEL, ENQ_STATUS, Flash, Pill, evType } from '@/components/admin/bits';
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
        {!d.booking && e.status !== 'declined' && e.status !== 'closed' && <Link className="btn btn-primary" href={`/admin/bookings/new?enquiry=${e.id}`}>Convert to booking</Link>}
        {d.booking && <Link className="btn btn-primary" href={`/admin/bookings/${d.booking.id}`}>Open booking {d.booking.public_ref}</Link>}
        <a className="btn btn-ghost" href={`tel:${String(e.phone ?? '').replace(/\s/g, '')}`}>Call</a>
        <a className="btn btn-ghost" href={`mailto:${e.email}`}>Email</a>
      </nav>
      {e.status !== 'confirmed' && <div className="notice warn flash">This is an <strong>enquiry</strong>, not a confirmed booking. It becomes confirmed only when a booking is confirmed.</div>}
      <div className="pt-grid g2">
        <div className="stack">
          <section className="pt-card"><h2 style={{ marginBottom: 10 }}>Customer</h2>
            <dl className="kv"><dt>Name</dt><dd>{e.name}</dd><dt>Email</dt><dd><a href={`mailto:${e.email}`}>{e.email}</a></dd><dt>Phone</dt><dd><a href={`tel:${e.phone.replace(/\s/g, '')}`}>{e.phone}</a></dd></dl>
            {d.dupes.length > 0 && <div className="notice warn" style={{ marginTop: 12 }}>Possible repeat customer — also enquired as {d.dupes.map((x: any, i: number) => <span key={x.id}>{i > 0 && ', '}<Link className="tlink" href={`/admin/enquiries/${x.id}`}>{x.public_ref}</Link></span>)}. Not merged automatically.</div>}
          </section>
          <section className="pt-card"><h2 style={{ marginBottom: 10 }}>Event</h2>
            <dl className="kv"><dt>Type</dt><dd>{evType(e.event_type)}</dd><dt>Date</dt><dd>{date}{e.preferred_start ? ` · ${String(e.preferred_start).slice(0, 5)}` : ''}</dd><dt>Venue</dt><dd>{e.venue_name}{e.venue_postcode ? `, ${e.venue_postcode}` : ''}</dd><dt>Guests</dt><dd>{e.guest_count ?? 'Not sure yet'}</dd>
              <dt>Package</dt><dd>{snap ? `${snap.name} — ${duration(snap.duration_minutes)} · ${snap.price_pence != null ? gbp(snap.price_pence) : 'Enquire for pricing'} (as shown at enquiry)` : 'None chosen'}</dd><dt>Message</dt><dd>{e.message || '—'}</dd><dt>Received</dt><dd>{fDateTime(e.created_at)} · {e.source}</dd></dl>
          </section>
          <section className="pt-card"><h2 style={{ marginBottom: 10 }}>Internal notes</h2>
            <form action={addNote} className="form"><input type="hidden" name="enquiry_id" value={e.id} /><div className="field"><label htmlFor="body">Add a note (management only)</label><textarea id="body" name="body" required maxLength={4000} style={{ minHeight: 80 }} /></div><button className="btn btn-ghost" type="submit" style={{ justifySelf: 'start' }}>Add note</button></form>
            <ul className="tl" style={{ marginTop: 12 }}>{d.notes.map((n: any) => <li key={n.id}><time>{n.display_name} · {fDateTime(n.created_at)}</time>{n.body}</li>)}</ul>
          </section>
        </div>
        <div className="stack">
          <section className="pt-card"><h2 style={{ marginBottom: 10 }}>Booking</h2>
            {d.booking ? <p>Linked booking <Link className="tlink" href={`/admin/bookings/${d.booking.id}`}>{d.booking.public_ref}</Link> ({d.booking.status}).</p> : (e.status === 'declined' || e.status === 'closed') ? <p className="muted">Reopen this enquiry to create a booking.</p> : <Link className="btn btn-primary" href={`/admin/bookings/new?enquiry=${e.id}`}>Convert to booking</Link>}
          </section>
          <section className="pt-card"><h2 style={{ marginBottom: 10 }}>Status</h2>
            {e.status === 'confirmed' ? <p className="muted">Confirmed via its booking. Cancel the booking to change this.</p> : (
              <form action={setEnquiryStatus} className="form"><input type="hidden" name="id" value={e.id} /><input type="hidden" name="version" value={e.version} />
                <div className="field"><label htmlFor="st">Set status</label><select id="st" name="status" defaultValue={e.status}>{(['new', 'contacted', 'awaiting_confirmation', 'declined', 'closed'] as const).map((k) => <option key={k} value={k}>{ENQ_STATUS[k][0]}</option>)}</select></div>
                <button className="btn btn-ghost" type="submit" style={{ justifySelf: 'start' }}>{['declined', 'closed'].includes(e.status) ? 'Reopen / update' : 'Update status'}</button></form>)}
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
