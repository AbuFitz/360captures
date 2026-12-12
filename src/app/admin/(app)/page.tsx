import Link from 'next/link';
import { requireManager } from '@/lib/auth';
import { asMember } from '@/lib/db';
import { dashboard } from '@/lib/queries';
import { fDateTime, fDate } from '@/lib/format';
import { ACTION_LABEL, evType } from '@/components/admin/bits';

export default async function Overview() {
  const m = await requireManager();
  const d = await asMember(m.userId, ['owner', 'manager'], dashboard);
  const pending = d.outbox.reduce((a: number, r: { n: number }) => a + r.n, 0);
  return (
    <>
      <div className="pt-head"><h1>Overview</h1><Link className="btn btn-primary" href="/admin/bookings/new">New booking</Link></div>
      <div className="pt-card stat-row"><div><b>{d.newCount}</b><span>new enquiries</span></div><div><b>{d.upcoming.length}</b><span>confirmed events coming up</span></div><div><b>{d.tentative.length}</b><span>dates on hold</span></div><div><b>{pending}</b><span>emails not sent yet</span></div></div>
      <div className="pt-grid g2" style={{ marginTop: 16 }}>
        <div className="stack">
          <section className="pt-card"><h2 style={{ marginBottom: 8 }}>Needs a reply</h2>
            {d.recent.length === 0 ? <div className="empty">No new enquiries.</div> : <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Reference</th><th>Name</th><th>Event</th><th>Received</th><th></th></tr></thead><tbody>{d.recent.map((e: any) => <tr key={e.id}><td><Link href={`/admin/enquiries/${e.id}`}>{e.public_ref}</Link></td><td>{e.name}</td><td>{evType(e.event_type)}{e.preferred_date ? ` · ${fDate(e.preferred_date + 'T12:00:00Z')}` : ' · date not set'}</td><td>{fDateTime(e.created_at)}</td><td><Link className="btn btn-primary btn-sm" href={`/admin/enquiries/${e.id}`}>Process</Link></td></tr>)}</tbody></table></div>}
          </section>
          <section className="pt-card"><h2 style={{ marginBottom: 8 }}>Next events</h2>
            {d.upcoming.length === 0 ? <div className="empty">No confirmed events coming up events.</div> : <div className="tbl-wrap"><table className="tbl"><tbody>{d.upcoming.map((b: any) => <tr key={b.id}><td><Link href={`/admin/bookings/${b.id}`}>{b.public_ref}</Link></td><td>{fDateTime(b.start_at)}</td><td>{b.name}</td><td>{b.venue_name}</td></tr>)}</tbody></table></div>}
          </section>
          {d.tentative.length > 0 && <section className="pt-card"><h2 style={{ marginBottom: 8 }}>Dates on hold, running out</h2><div className="tbl-wrap"><table className="tbl"><tbody>{d.tentative.map((b: any) => <tr key={b.id}><td><Link href={`/admin/bookings/${b.id}`}>{b.public_ref}</Link></td><td>{b.name}</td><td>{fDateTime(b.start_at)}</td><td>held until {fDateTime(b.hold_expires_at)}</td></tr>)}</tbody></table></div></section>}
        </div>
        <section className="pt-card"><h2 style={{ marginBottom: 8 }}>Recent activity</h2>
          <ul className="tl">{d.activity.map((a: any, i: number) => <li key={i}><time>{fDateTime(a.created_at)}</time>{ACTION_LABEL[a.action] ?? a.action}{a.display_name ? ` — ${a.display_name}` : ''}</li>)}</ul>
        </section>
      </div>
    </>
  );
}
