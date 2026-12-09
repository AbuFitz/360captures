import { requireManager } from '@/lib/auth';
import { asMember } from '@/lib/db';
import { listCustomers } from '@/lib/queries';
import { fDate } from '@/lib/format';
export const metadata = { title: 'Customers' };
export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const sp = await searchParams; const m = await requireManager();
  const rows = await asMember(m.userId, ['owner', 'manager'], (c) => listCustomers(c, sp.q));
  return (<>
    <div className="ad-head"><h1>Customers</h1></div>
    <form className="filters"><div className="field"><label htmlFor="q">Search</label><input id="q" name="q" type="text" defaultValue={sp.q} placeholder="Name, email or phone" /></div><button className="btn btn-ghost" type="submit">Search</button></form>
    {rows.length === 0 ? <div className="ad-card empty">No customers yet. They are created when an enquiry or manual booking is saved.</div> : <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Enquiries</th><th>Bookings</th><th>Since</th></tr></thead><tbody>{rows.map((c: any) => <tr key={c.id}><td>{c.name}{c.dupes > 0 && <span className="pill warn" style={{ marginLeft: 8 }}>possible duplicate</span>}</td><td>{c.email}</td><td>{c.phone}</td><td>{c.enquiries}</td><td>{c.bookings}</td><td>{fDate(c.created_at)}</td></tr>)}</tbody></table></div>}
  </>);
}
