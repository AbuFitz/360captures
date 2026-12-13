import Link from 'next/link';
import { requireManager } from '@/lib/auth';
import { asMember } from '@/lib/db';
import { listBookings } from '@/lib/queries';
import { fDateTime, gbp } from '@/lib/format';
import { FilterBar } from '@/components/admin/FilterBar';
import { BK_STATUS, Pill } from '@/components/admin/bits';
export const metadata = { title: 'Bookings' };

export default async function Bookings({ searchParams }: { searchParams: Promise<{ scope?: string; ok?: string; q?: string }> }) {
  const sp = await searchParams; const m = await requireManager();
  const scope = sp.scope === 'past' ? 'past' : 'upcoming';
  const rows = await asMember(m.userId, ['owner', 'manager'], (c) => listBookings(c, scope, sp.q?.slice(0, 80)));
  return (
    <>
      <div className="pt-head"><h1>Bookings</h1><Link className="btn btn-primary" href="/admin/bookings/new">New booking</Link></div>
      <FilterBar base="/admin/bookings" sp={{ scope: sp.scope, q: sp.q }} optionKey="scope" optionLabel="Show" allLabel="Upcoming bookings" options={[{ key: 'past', label: 'Past and closed bookings' }]} placeholder="Name, reference or venue" />
      {rows.length === 0 ? <div className="pt-card empty">{scope === 'upcoming' ? 'No upcoming bookings. Convert an enquiry or add one manually.' : 'Nothing here yet.'}</div> : (
        <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Reference</th><th>Status</th><th>When</th><th>Customer</th><th>Venue</th><th>Package</th><th>Crew</th><th>Quote</th></tr></thead><tbody>
          {rows.map((b: any) => <tr key={b.id} className="rowlink"><td><Link href={`/admin/bookings/${b.id}`}>{b.public_ref}</Link></td><td><span className="stcell"><Pill map={BK_STATUS} v={b.status} />{b.status === "tentative" && b.hold_expires_at && <small className="muted">Held to {fDateTime(b.hold_expires_at)}</small>}</span></td><td>{fDateTime(b.start_at)}</td><td>{b.name}</td><td>{b.venue_name}</td><td>{b.package_name ?? '—'}</td><td>{b.crew || <span className="muted">none</span>}</td><td>{gbp(b.quote_pence)}</td></tr>)}
        </tbody></table></div>)}
    </>
  );
}
