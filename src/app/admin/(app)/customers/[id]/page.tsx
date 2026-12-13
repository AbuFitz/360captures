import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CalendarPlus, Mail, Phone } from 'lucide-react';
import { requireManager } from '@/lib/auth';
import { asMember } from '@/lib/db';
import { getCustomer } from '@/lib/queries';
import { fDate, fDateTime, gbp } from '@/lib/format';
import { BK_STATUS, ENQ_STATUS, Pill, evType } from '@/components/admin/bits';
export const metadata = { title: 'Customer' };

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const m = await requireManager();
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const d = await asMember(m.userId, ['owner', 'manager'], (c) => getCustomer(c, id));
  if (!d) notFound();
  const { ct, enquiries, bookings, same } = d;
  const now = Date.now(), live = (s: string) => s === 'confirmed' || s === 'tentative';
  const upcoming = bookings.filter((b: any) => live(b.status) && +new Date(b.start_at) >= now).sort((a: any, b: any) => +new Date(a.start_at) - +new Date(b.start_at));
  const past = bookings.filter((b: any) => !upcoming.includes(b));
  const spent = bookings.filter((b: any) => (b.status === 'confirmed' || b.status === 'completed') && b.quote_pence != null).reduce((n: number, b: any) => n + b.quote_pence, 0);
  const tel = String(ct.phone).replace(/\s/g, '');
  const bookingRow = (b: any) => <li key={b.id}><Link href={`/admin/bookings/${b.id}`} className="crow"><span className="crow-main"><b>{b.public_ref}</b><Pill map={BK_STATUS} v={b.status} /></span><span className="crow-sub">{fDateTime(b.start_at)} · {evType(b.event_type)} · {[b.venue_name, b.venue_town].filter(Boolean).join(', ')}{b.quote_pence != null ? ` · ${gbp(b.quote_pence)}` : ''}</span></Link></li>;
  return (<>
    <Link href="/admin/customers" className="back">Customers</Link>
    <div className="pt-head"><div className="row"><h1>{ct.name}</h1></div><span className="muted">Customer since {fDate(ct.created_at)}</span></div>
    <nav className="qa" aria-label="Quick actions">
      <a className="btn btn-ghost" href={`tel:${tel}`}><Phone size={16} aria-hidden="true" />Call</a>
      <a className="btn btn-ghost" href={`mailto:${ct.email}`}><Mail size={16} aria-hidden="true" />Email</a>
      <Link className="btn btn-primary" href={`/admin/bookings/new?contact=${ct.id}`}><CalendarPlus size={16} aria-hidden="true" />New booking</Link>
    </nav>
    {same.length > 0 && <div className="notice warn cust-dup" role="status"><b>Possible duplicate</b><span>{same.length === 1 ? 'Another customer record uses' : `${same.length} other customer records use`} this email address: {same.map((s: any, i: number) => <span key={s.id}>{i > 0 && ', '}<Link className="tlink" href={`/admin/customers/${s.id}`}>{s.name}</Link></span>)}. They are not merged automatically.</span></div>}
    <div className="pt-grid g2 cust-grid">
      <div className="stack">
        <section className="pt-card"><h2 className="card-title">Upcoming bookings</h2>
          {upcoming.length ? <ul className="clist">{upcoming.map(bookingRow)}</ul> : <p className="muted">Nothing coming up.</p>}
        </section>
        <section className="pt-card"><h2 className="card-title">Enquiries</h2>
          {enquiries.length ? <ul className="clist">{enquiries.map((e: any) => <li key={e.id}><Link href={`/admin/enquiries/${e.id}`} className="crow"><span className="crow-main"><b>{e.public_ref}</b><Pill map={ENQ_STATUS} v={e.status} /></span><span className="crow-sub">{evType(e.event_type)} · {e.preferred_date ? fDate(e.preferred_date.toISOString?.() ?? e.preferred_date) : 'Date not set'} · {e.venue_name} · received {fDate(e.created_at)}</span></Link></li>)}</ul> : <p className="muted">No enquiries.</p>}
        </section>
        <section className="pt-card"><h2 className="card-title">Past and cancelled bookings</h2>
          {past.length ? <ul className="clist">{past.map(bookingRow)}</ul> : <p className="muted">None yet.</p>}
        </section>
      </div>
      <div className="stack">
        <section className="pt-card"><h2 className="card-title">Contact</h2>
          <ul className="kvl"><li><span>Email</span><a href={`mailto:${ct.email}`}>{ct.email}</a></li><li><span>Phone</span><a href={`tel:${tel}`}>{ct.phone}</a></li></ul>
        </section>
        <section className="pt-card"><h2 className="card-title">At a glance</h2>
          <ul className="kvl"><li><span>Enquiries</span><b>{enquiries.length}</b></li><li><span>Bookings</span><b>{bookings.filter((b: any) => b.status !== 'cancelled' && b.status !== 'expired').length}</b></li><li><span>Booked value</span><b>{spent ? gbp(spent) : '—'}</b></li><li><span>Next event</span><b>{upcoming[0] ? fDate(upcoming[0].start_at) : '—'}</b></li></ul>
        </section>
      </div>
    </div>
  </>);
}
