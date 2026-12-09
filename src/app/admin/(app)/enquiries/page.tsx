import Link from 'next/link';
import { requireManager } from '@/lib/auth';
import { asMember } from '@/lib/db';
import { listEnquiries } from '@/lib/queries';
import { fDate, fDateTime } from '@/lib/format';
import { ENQ_STATUS, Pill, evType } from '@/components/admin/bits';
export const metadata = { title: 'Enquiries' };

export default async function Enquiries({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams; const m = await requireManager();
  const rows = await asMember(m.userId, ['owner', 'manager'], (c) => listEnquiries(c, sp));
  return (
    <>
      <div className="ad-head"><h1>Enquiries</h1><span className="muted">{rows.length} shown</span></div>
      <form className="filters" method="get">
        <div className="field"><label htmlFor="q">Search</label><input id="q" name="q" type="text" defaultValue={sp.q} placeholder="Name, email, reference, venue" /></div>
        <div className="field"><label htmlFor="status">Status</label><select id="status" name="status" defaultValue={sp.status ?? ''}><option value="">All</option>{Object.entries(ENQ_STATUS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select></div>
        <div className="field"><label htmlFor="from">Received from</label><input id="from" name="from" type="date" defaultValue={sp.from} /></div>
        <div className="field"><label htmlFor="to">to</label><input id="to" name="to" type="date" defaultValue={sp.to} /></div>
        <button className="btn btn-ghost" type="submit">Filter</button>{(sp.q || sp.status || sp.from || sp.to) && <Link className="btn btn-sm" href="/admin/enquiries">Clear</Link>}
      </form>
      {rows.length === 0 ? <div className="ad-card empty">No enquiries match. New website enquiries appear here as soon as they are saved.</div> : (
        <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Reference</th><th>Status</th><th>Customer</th><th>Event</th><th>Venue</th><th>Guests</th><th>Package</th><th>Received</th></tr></thead><tbody>
          {rows.map((e: any) => <tr key={e.id}><td><Link href={`/admin/enquiries/${e.id}`}>{e.public_ref}</Link></td><td><Pill map={ENQ_STATUS} v={e.status} /></td><td>{e.name}<div className="muted small">{e.email}</div></td><td>{evType(e.event_type)}<div className="muted small">{e.preferred_date ? fDate(e.preferred_date.toISOString?.() ?? e.preferred_date) : 'Date not set'}</div></td><td>{e.venue_name}</td><td>{e.guest_count ?? 'Not sure'}</td><td>{e.package_name ?? '—'}</td><td>{fDateTime(e.created_at)}</td></tr>)}
        </tbody></table></div>)}
    </>
  );
}
