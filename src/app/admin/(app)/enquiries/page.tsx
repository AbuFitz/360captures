import Link from 'next/link';
import { requireManager } from '@/lib/auth';
import { asMember } from '@/lib/db';
import { listEnquiries } from '@/lib/queries';
import { fDate, fDateTime } from '@/lib/format';
import { FilterBar } from '@/components/admin/FilterBar';
import { ENQ_STATUS, Pill, evType } from '@/components/admin/bits';
export const metadata = { title: 'Enquiries' };

export default async function Enquiries({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams; const m = await requireManager();
  const rows = await asMember(m.userId, ['owner', 'manager'], (c) => listEnquiries(c, sp));
  return (
    <>
      <div className="pt-head"><h1>Enquiries</h1><span className="muted">{rows.length} shown</span></div>
      <FilterBar base="/admin/enquiries" sp={sp} placeholder="Name, email, reference or venue" dates dateLabel="Received" options={Object.entries(ENQ_STATUS).map(([key, d]) => ({ key, label: d.label }))} />
      {rows.length === 0 ? <div className="pt-card empty">No enquiries match. New website enquiries appear here as soon as they are saved.</div> : (
        <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Reference</th><th>Status</th><th>Customer</th><th>Event</th><th>Venue</th><th>Guests</th><th>Package</th><th>Received</th></tr></thead><tbody>
          {rows.map((e: any) => <tr key={e.id} className="rowlink"><td><Link href={`/admin/enquiries/${e.id}`}>{e.public_ref}</Link></td><td><Pill map={ENQ_STATUS} v={e.status} /></td><td>{e.name}<div className="muted small">{e.email}</div></td><td>{evType(e.event_type)}<div className="muted small">{e.preferred_date ? fDate(e.preferred_date.toISOString?.() ?? e.preferred_date) : 'Date not set'}</div></td><td>{e.venue_name}</td><td>{e.guest_count ?? 'Not sure'}</td><td>{e.package_name ?? '—'}</td><td>{fDateTime(e.created_at)}</td></tr>)}
        </tbody></table></div>)}
    </>
  );
}
