import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireManager } from '@/lib/auth';
import { asMember } from '@/lib/db';
import { getEnquiry } from '@/lib/queries';
import { fDate, fDateTime, gbp, duration, venueParts, mapsUrl } from '@/lib/format';
import { CalendarDays, Inbox, MapPin, Package, PartyPopper, Phone, Mail, Users } from 'lucide-react';
import { ENQ_STATUS, Fact, Facts, Flash, Pill, evType } from '@/components/admin/bits';
import { addNote, setEnquiryStatus } from '../../../actions';
export const metadata = { title: 'Enquiry' };

export default async function EnquiryPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { id } = await params; const sp = await searchParams; const m = await requireManager();
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const d = await asMember(m.userId, ['owner', 'manager'], (c) => getEnquiry(c, id));
  if (!d) notFound();
  const { e } = d; const snap = e.package_snapshot;
  const date = e.preferred_date ? fDate(new Date(e.preferred_date).toISOString()) : 'Date not set';
  const first = String(e.name).trim().split(/\s+/)[0];
  const closed = e.status === 'declined' || e.status === 'closed';
  const tel = String(e.phone ?? '').replace(/\s/g, '');
  const setTo = (status: string, label: string, cls = 'btn btn-ghost') => (
    <form action={setEnquiryStatus}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="version" value={e.version} /><input type="hidden" name="status" value={status} /><button className={cls} type="submit">{label}</button></form>);
  const ago = (() => { const h = Math.floor((Date.now() - +new Date(e.created_at)) / 36e5); return h < 1 ? 'just now' : h < 24 ? `${h} ${h === 1 ? "hour" : "hours"} ago` : `${Math.floor(h / 24)} ${Math.floor(h / 24) === 1 ? "day" : "days"} ago`; })();
  return (
    <>
      <Link href="/admin/enquiries" className="back">Enquiries</Link>
      <header className="eh">
        <div><h1>{e.name}</h1><p className="eh-sub">{evType(e.event_type)} · {date}{e.guest_count ? ` · ${e.guest_count} guests` : ''}</p><p className="eh-ref">{e.public_ref} · received {ago}</p></div>
        <Pill map={ENQ_STATUS} v={e.status} />
      </header>
      <Flash ok={sp.ok} error={sp.error} />
      <div className="enq">
        <section className="pt-card ns" aria-labelledby="ns-h">
          <p className="ns-k">Next step</p>
          {e.status === 'new' && <><h2 id="ns-h">Reply to {first}</h2><p className="ns-p">Call or email them, then mark it as replied.</p></>}
          {e.status === 'contacted' && <><h2 id="ns-h">Waiting for {first} to decide</h2><p className="ns-p">When they say yes, create the booking to hold their date.</p></>}
          {e.status === 'awaiting_confirmation' && <><h2 id="ns-h">Waiting on {first}</h2><p className="ns-p">When they say yes, create the booking to hold their date.</p></>}
          {e.status === 'confirmed' && <><h2 id="ns-h">Booked</h2><p className="ns-p">This enquiry became a booking.</p></>}
          {closed && <><h2 id="ns-h">{e.status === 'declined' ? 'Declined' : 'Closed'}</h2><p className="ns-p">Reopen it if {first} gets back in touch.</p></>}
          {!closed && e.status !== 'confirmed' && <div className="ns-contact"><a className="btn btn-ghost" href={`tel:${tel}`}><Phone size={16} aria-hidden="true" />Call</a><a className="btn btn-ghost" href={`mailto:${e.email}`}><Mail size={16} aria-hidden="true" />Email</a></div>}
          <div className="ns-main">
            {e.status === 'new' && setTo('contacted', 'I have replied', 'btn btn-primary')}
            {(e.status === 'new' || e.status === 'contacted' || e.status === 'awaiting_confirmation') && !d.booking && <Link className={e.status === 'new' ? 'btn btn-ghost' : 'btn btn-primary'} href={`/admin/bookings/new?enquiry=${e.id}`}>Create booking</Link>}
            {d.booking && <Link className="btn btn-primary" href={`/admin/bookings/${d.booking.id}`}>Open booking {d.booking.public_ref}</Link>}
            {closed && setTo('contacted', 'Reopen', 'btn btn-primary')}
          </div>
          {e.status !== 'confirmed' && !closed && <details className="fold ns-more"><summary><h2>More options</h2></summary>
            <div className="ns-opts">
              {e.status !== 'awaiting_confirmation' && e.status !== 'new' && setTo('awaiting_confirmation', 'Mark as waiting on customer')}
              {e.status === 'contacted' || e.status === 'awaiting_confirmation' ? null : null}
              {setTo('declined', 'Decline this enquiry', 'btn btn-danger')}
              {setTo('closed', 'Close without a booking')}
            </div></details>}
        </section>
        <section className="pt-card" aria-labelledby="cu-h"><h2 id="cu-h" className="card-title">Customer</h2>
          <ul className="contact-list"><li><span>Name</span><b>{e.name}</b></li><li><span>Phone</span><a href={`tel:${tel}`}>{e.phone}</a></li><li><span>Email</span><a href={`mailto:${e.email}`}>{e.email}</a></li></ul>
          {d.dupes.length > 0 && <div className="notice warn" style={{ marginTop: 12 }}>Possible repeat customer, also enquired as {d.dupes.map((x: any, i: number) => <span key={x.id}>{i > 0 && ', '}<Link className="tlink" href={`/admin/enquiries/${x.id}`}>{x.public_ref}</Link></span>)}. Not merged automatically.</div>}
        </section>
        <section className="pt-card" aria-labelledby="ev-h"><h2 id="ev-h" className="card-title">Event</h2>
          <Facts cols={2}>
            <Fact icon={PartyPopper} label="Type">{evType(e.event_type)}</Fact>
            <Fact icon={CalendarDays} label="Date">{date}{e.preferred_start ? ` at ${String(e.preferred_start).slice(0, 5)}` : ''}</Fact>
            <Fact icon={Users} label="Guests">{e.guest_count ?? 'Not sure yet'}</Fact>
            <Fact icon={Package} label="Package">{snap ? `${snap.name}, ${duration(snap.duration_minutes)}${snap.price_pence != null ? ` · ${gbp(snap.price_pence)}` : ''}` : 'None chosen'}</Fact>
            <Fact icon={MapPin} label="Venue" wide><span className="addr">{venueParts(e).map((x, i) => <span key={i}>{x}</span>)}</span>{venueParts(e).length === 0 && 'Not given'}{venueParts(e).length > 0 && <a className="tlink" target="_blank" rel="noopener noreferrer" href={mapsUrl(e)}>Directions</a>}</Fact>
            <Fact icon={Inbox} label="Received" wide>{fDateTime(e.created_at)} · {e.source}</Fact>
          </Facts>
          {e.message && <blockquote className="their-msg"><span>Their message</span>{e.message}</blockquote>}
        </section>
        <section className="pt-card" aria-labelledby="nt-h"><h2 id="nt-h" className="card-title">Notes for the team</h2>
          <form action={addNote} className="form"><input type="hidden" name="enquiry_id" value={e.id} /><div className="field"><label htmlFor="body" className="sr">Add a note</label><textarea id="body" name="body" required maxLength={4000} placeholder="Add a note only the team can see" style={{ minHeight: 76 }} /></div><button className="btn btn-ghost" type="submit" style={{ justifySelf: 'start' }}>Save note</button></form>
          {d.notes.length > 0 && <ul className="hist" style={{ marginTop: 14 }}>{d.notes.map((n: any) => <li key={n.id}><time>{n.display_name} · {fDateTime(n.created_at)}</time>{n.body}</li>)}</ul>}
        </section>
      </div>
    </>
  );
}
