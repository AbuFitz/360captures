import Link from 'next/link';
import { requireManager } from '@/lib/auth';
import { asMember } from '@/lib/db';
import { dashboard } from '@/lib/queries';
import { fDateTime, fDate } from '@/lib/format';
import { actionLabel, evType } from '@/components/admin/bits';

const ago = (d: Date) => { const h = Math.floor((Date.now() - +new Date(d)) / 36e5); return h < 1 ? 'just now' : h < 24 ? `${h}h ago` : `${Math.floor(h / 24)}d ago`; };
export default async function Overview() {
  const m = await requireManager();
  const d = await asMember(m.userId, ['owner', 'manager'], dashboard);
  const hc = await asMember(m.userId, ['owner', 'manager'], async (c) => (await c.query(`select hours_confirmed from app.site_settings`)).rows[0].hours_confirmed as boolean);
  const pending = d.outbox.reduce((a: number, r: { n: number }) => a + r.n, 0);
  const now = Date.now();
  const attn: { key: string; title: string; why: string; href: string; cta: string }[] = [
    ...d.tentative.filter((b: any) => +new Date(b.hold_expires_at) - now < 24 * 36e5).map((b: any) => ({ key: 'h' + b.id, title: `The hold for ${b.name} ends ${+new Date(b.hold_expires_at) < now ? 'now' : 'within 24 hours'}`, why: `${b.public_ref}, event on ${fDate(b.start_at)}. Confirm it or let the date go.`, href: `/admin/bookings/${b.id}`, cta: 'Decide' })),
    ...d.nocrew.map((b: any) => ({ key: 'c' + b.id, title: `Nobody is assigned to ${b.name}’s event`, why: `${b.public_ref} on ${fDate(b.start_at)}`, href: `/admin/bookings/${b.id}`, cta: 'Assign crew' })),
  ];
  return (
    <>
      {!hc && m.role === 'owner' && <div className="notice warn action" role="status" style={{ marginBottom: 14 }}><div><b>Set your opening hours</b><span>The booking form uses them to suggest start times.</span></div><Link className="btn btn-sm btn-primary" href="/admin/welcome">Set hours</Link></div>}
      <div className="pt-head"><h1>Overview</h1><Link className="btn btn-primary" href="/admin/bookings/new">New booking</Link></div>
      <div className="pt-card stat-row"><div><b>{d.newCount}</b><span>new enquiries</span></div><div><b>{d.upcoming.length}</b><span>confirmed events coming up</span></div><div><b>{d.tentative.length}</b><span>dates on hold</span></div><div><b>{pending}</b><span>emails not sent yet</span></div></div>
      <section className="pt-card" style={{ marginTop: 16 }}><h2 className="card-title">Needs attention</h2>{attn.length === 0 ? <div className="empty">All clear. Nothing is waiting on you.</div> : <ul className="attn">{attn.map((a) => <li key={a.key}><div><b>{a.title}</b><span>{a.why}</span></div><Link className="btn btn-primary btn-sm" href={a.href}>{a.cta}</Link></li>)}</ul>}</section>
      <div className="pt-grid g2" style={{ marginTop: 16 }}>
        <div className="stack">
          <section className="pt-card"><h2 className="card-title">Needs a reply</h2>
            {d.recent.length === 0 ? <div className="empty">No new enquiries.</div> : <ul className="attn">{[...d.recent].sort((x: any, y: any) => +new Date(x.created_at) - +new Date(y.created_at)).map((e: any) => <li key={e.id}><div><b>{e.name}{Date.now() - +new Date(e.created_at) > 24 * 36e5 && <span className="pill warn">Waiting {ago(e.created_at).replace(' ago', '')}</span>}</b><span>{evType(e.event_type)}{e.preferred_date ? ` on ${fDate(new Date(e.preferred_date).toISOString())}` : ', date not set'} · received {ago(e.created_at)}</span></div><Link className="btn btn-primary btn-sm" href={`/admin/enquiries/${e.id}`}>Process</Link></li>)}</ul>}
          </section>
          <section className="pt-card"><h2 className="card-title">Next events</h2>
            {d.upcoming.length === 0 ? <div className="empty">No confirmed events coming up.</div> : <ul className="attn">{d.upcoming.map((b: any) => <li key={b.id}><div><b>{b.name}</b><span>{fDateTime(b.start_at)} · {b.venue_name}</span></div><Link className="btn btn-ghost btn-sm" href={`/admin/bookings/${b.id}`}>Open</Link></li>)}</ul>}
          </section>
          {d.tentative.length > 0 && <section className="pt-card"><h2 className="card-title">Dates on hold</h2><ul className="attn">{d.tentative.map((b: any) => <li key={b.id}><div><b>{b.name}</b><span>Event {fDateTime(b.start_at)} · held until {fDateTime(b.hold_expires_at)}</span></div><Link className="btn btn-ghost btn-sm" href={`/admin/bookings/${b.id}`}>Open</Link></li>)}</ul></section>}
        </div>
        <section className="pt-card"><h2 className="card-title">Recent activity</h2>
          <ul className="feed">{d.activity.map((a: any, i: number) => <li key={i}><b>{actionLabel(a.action)}</b><span>{a.display_name ? `${a.display_name} · ` : ''}<time title={fDateTime(a.created_at)}>{ago(a.created_at)}</time></span></li>)}</ul>
        </section>
      </div>
    </>
  );
}
