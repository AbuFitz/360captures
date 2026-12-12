import { cookies } from 'next/headers';
import { requireMember } from '@/lib/auth';
import { asMember, query } from '@/lib/db';
import { fDateTime } from '@/lib/format';
import { Flash } from '@/components/admin/bits';
import { PhotoEditor } from '@/components/admin/PhotoEditor';
import { photoIds } from '@/lib/team-photos';
import { createFeed, revokeFeed, staffLeave } from '../../admin/actions';
export const metadata = { title: 'Me' };

export default async function Profile({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams; const m = await requireMember(['owner', 'manager', 'event_staff', 'viewer'], { login: '/admin/login' });
  const feeds = await query(`select id, label, scope, created_at, last_used_at, revoked_at from app.feed_tokens where created_by=$1 order by created_at desc limit 10`, [m.id]);
  const blocks = m.role === 'event_staff' ? await query(`select reserved_from, reserved_until, kind from app.crew_commitments where staff_id=$1 and kind in ('leave','unavailable') and released_at is null and reserved_until > now() order by reserved_from`, [m.id]) : [];
  const mine = (await photoIds()).has(m.id);
  const link = (await cookies()).get('flash_link')?.value;
  void asMember;
  return (<>
    <h1>Me</h1><Flash ok={sp.ok} error={sp.error} />
    {link && <div className="notice" role="status"><strong>Your private calendar link (shown once):</strong><br /><code style={{ wordBreak: 'break-all' }}>{link}</code></div>}
    <section className="st-card"><PhotoEditor id={m.id} name={m.display_name} has={mine} /></section>
    <section className="st-card"><h2>Calendar subscription</h2><p className="muted small">Subscribe in Google, Outlook or Apple Calendar. It is read-only, refreshes on the calendar app&rsquo;s schedule, and shows only {m.role === 'viewer' ? 'permitted' : 'your assigned'} events with no customer details. Anyone with the link can see them — revoke it if shared.</p>
      <form action={createFeed}><input type="hidden" name="scope" value={m.role === 'viewer' && m.viewer_scope === 'all' ? 'all' : 'staff'} /><input type="hidden" name="label" value="My phone" /><button className="btn btn-ghost" type="submit">Create my feed link</button></form>
      {feeds.map((f: any) => <div key={f.id} className="row" style={{ justifyContent: 'space-between' }}><span>{f.label || 'Feed'} · {f.revoked_at ? 'revoked' : f.last_used_at ? `used ${fDateTime(f.last_used_at)}` : 'not used yet'}</span>{!f.revoked_at && <form action={revokeFeed}><input type="hidden" name="id" value={f.id} /><button className="btn btn-sm btn-danger" style={{ width: 'auto' }} type="submit">Revoke</button></form>}</div>)}</section>
    {m.role === 'event_staff' && <section className="st-card"><h2>My unavailability</h2>
      <form action={staffLeave} className="form"><div className="field"><label htmlFor="s">From (UK time)</label><input id="s" name="start" type="datetime-local" required /></div><div className="field"><label htmlFor="e">Until</label><input id="e" name="end" type="datetime-local" required /></div><div className="field"><label htmlFor="k">Type</label><select id="k" name="kind"><option value="leave">Leave</option><option value="unavailable">Unavailable</option></select></div><div className="field"><label htmlFor="n">Note (management only)</label><input id="n" name="note" type="text" /></div><button className="btn btn-primary" type="submit">Add</button></form>
      {blocks.map((b: any, i: number) => <div key={i}>{b.kind}: {fDateTime(b.reserved_from)} → {fDateTime(b.reserved_until)}</div>)}</section>}
  </>);
}
