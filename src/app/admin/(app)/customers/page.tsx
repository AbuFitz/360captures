import Link from 'next/link';
import { requireManager } from '@/lib/auth';
import { asMember } from '@/lib/db';
import { listCustomers } from '@/lib/queries';
import { FilterBar } from '@/components/admin/FilterBar';
import { fDate } from '@/lib/format';
export const metadata = { title: 'Customers' };
export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const sp = await searchParams; const m = await requireManager();
  const rows = await asMember(m.userId, ['owner', 'manager'], (c) => listCustomers(c, sp.q));
  return (<>
    <div className="pt-head"><h1>Customers</h1></div>
    <FilterBar base="/admin/customers" sp={sp} placeholder="Name, email or phone" />
    {rows.length === 0 ? <div className="pt-card empty">No customers yet. They are created when an enquiry or manual booking is saved.</div> : <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Enquiries</th><th>Bookings</th><th>Since</th></tr></thead><tbody>{rows.map((c: any) => <tr key={c.id} className="rowlink"><td><Link href={`/admin/customers/${c.id}`}>{c.name}</Link>{c.dupes > 0 && <span className="pill warn" style={{ marginLeft: 8 }}>possible duplicate</span>}</td><td>{c.email}</td><td>{c.phone}</td><td>{c.enquiries}</td><td>{c.bookings}</td><td>{fDate(c.created_at)}</td></tr>)}</tbody></table></div>}
  </>);
}
