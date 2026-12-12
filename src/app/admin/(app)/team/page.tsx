import { cookies } from 'next/headers';
import { requireManager } from '@/lib/auth';
import { asMember } from '@/lib/db';
import { teamData } from '@/lib/queries';
import { fDateTime } from '@/lib/format';
import { Flash } from '@/components/admin/bits';
import { CopyLink } from '@/components/admin/CopyLink';
import { createFeed, createInvite, revokeFeed, teamAction } from '../../actions';
export const metadata = { title: 'Team' };
const ROLES = [['manager', 'Manager'], ['event_staff', 'Event staff'], ['viewer', 'Schedule viewer'], ['owner', 'Owner']] as const;
const ROLE_NAME: Record<string, string> = { owner: 'Owner', manager: 'Manager', event_staff: 'Event staff', viewer: 'Schedule viewer' };

export default async function Team({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams; const m = await requireManager(); const isOwner = m.role === 'owner';
  const d = await asMember(m.userId, ['owner', 'manager'], teamData);
  const link = (await cookies()).get('flash_link')?.value;
  const hid = (op: string, id: string) => <><input type="hidden" name="op" value={op} /><input type="hidden" name="id" value={id} /></>;
  return (<>
    <div className="pt-head"><h1>Team</h1></div><Flash ok={sp.ok} error={sp.error} />
    {link && <CopyLink link={link} label="Your link" note="It works once. Send it yourself by message or email. It is shown here for about a minute." />}
    {isOwner && <section className="pt-card"><h2 className="card-title">Invite someone</h2>
      <ol className="howto"><li>Enter their email and choose what they can do</li><li>Copy the link</li><li>Send it to them. They choose their own password</li></ol>
      <form action={createInvite} className="invite"><div className="field"><label htmlFor="email">Their email</label><input id="email" name="email" type="email" required autoComplete="off" placeholder="name@example.com" /></div><div className="field"><label htmlFor="role">What they can do</label><select id="role" name="role" defaultValue="event_staff"><option value="event_staff">Event staff</option><option value="manager">Manager</option><option value="viewer">Schedule viewer</option></select></div><button className="btn btn-primary" type="submit">Create invite link</button></form>
      <ul className="role-help"><li><b>Event staff:</b> sees only the events they are assigned to. No prices, no customer contact details.</li><li><b>Manager:</b> runs enquiries, bookings, customers and the calendar.</li><li><b>Schedule viewer:</b> can look at the schedule and cannot change anything.</li></ul>
      <p className="muted small" style={{ marginTop: 12 }}>The link only works for that email address, once, and stops working after 3 days. Email sending is not connected, so you send the link yourself.</p>
      {d.invites.length > 0 && <><h3 className="card-title" style={{ marginTop: 22 }}>Invites</h3><ul className="people">{d.invites.map((i: any) => <li className="person" key={i.id}><div className="who"><span className="avatar" aria-hidden>{String(i.email).charAt(0).toUpperCase()}</span><div><strong>{i.email}</strong><span className="em">{ROLE_NAME[i.role] ?? i.role}</span></div></div>
        <div>{i.accepted_at ? <span className="pill ok">Joined</span> : i.revoked_at ? <span className="pill off">Cancelled</span> : i.expires_at < new Date() ? <span className="pill off">Expired</span> : <span className="pill warn">Waiting · until {fDateTime(i.expires_at)}</span>}</div>
        <div />{!i.accepted_at && !i.revoked_at ? <div className="acts"><form action={teamAction}>{hid('revoke_invite', i.id)}<button className="btn btn-sm btn-danger" type="submit">Cancel invite</button></form></div> : <div />}</li>)}</ul></>}
    </section>}
    <section className="pt-card"><h2 className="card-title">People with access</h2>
      <ul className="people">{d.members.map((x: any) => (
        <li className="person" key={x.id}>
          <div className="who"><span className="avatar" aria-hidden>{String(x.display_name).trim().charAt(0).toUpperCase()}</span><div><strong>{x.display_name}</strong><span className="em">{x.email}</span></div></div>
          <div className="rolecell">{isOwner && x.active ? <form action={teamAction}>{hid('role', x.id)}<label className="sr" htmlFor={`r${x.id}`}>Role</label><select id={`r${x.id}`} name="role" defaultValue={x.role}>{ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select><button className="btn btn-sm btn-ghost" type="submit">Save</button></form> : <span className="role-t">{ROLE_NAME[x.role] ?? x.role}</span>}</div>
          <div>{x.active ? <span className="pill ok">Active</span> : <span className="pill off">Removed {fDateTime(x.revoked_at)}</span>}</div>
          {isOwner && x.active ? <div className="acts"><form action={teamAction}>{hid('password_link', x.id)}<button className="btn btn-sm btn-ghost" type="submit">Reset password</button></form><form action={teamAction}>{hid('revoke', x.id)}<button className="btn btn-sm btn-danger" type="submit">Remove access</button></form></div> : <div />}
        </li>))}</ul>
    </section>
    <section className="pt-card"><h2 className="card-title">Calendar links</h2>
      <p className="muted small" style={{ marginBottom: 14 }}>A link lets Google Calendar, Outlook or Apple Calendar show your confirmed events. It is read-only and refreshes by itself, not instantly. It shows only the event and its times, never customer details or prices.</p>
      <form action={createFeed} className="invite"><div className="field"><label htmlFor="scope">Which events</label><select id="scope" name="scope" defaultValue="all"><option value="all">All confirmed events</option><option value="staff">Only events I am assigned to</option></select></div><div className="field"><label htmlFor="label">Name it</label><input id="label" name="label" type="text" placeholder="e.g. My phone" /></div><button className="btn btn-ghost" type="submit">Create link</button></form>
      {d.feeds.length > 0 && <ul className="people" style={{ marginTop: 16 }}>{d.feeds.map((f: any) => <li className="person" key={f.id}><div className="who"><div><strong>{f.label || 'Calendar link'}</strong><span className="em">{f.scope === 'all' ? 'All confirmed events' : `Events for ${f.display_name}`} · {f.last_used_at ? `last used ${fDateTime(f.last_used_at)}` : 'not used yet'}</span></div></div><div>{f.revoked_at ? <span className="pill off">Turned off</span> : <span className="pill ok">On</span>}</div><div />{!f.revoked_at ? <div className="acts"><form action={revokeFeed}><input type="hidden" name="id" value={f.id} /><button className="btn btn-sm btn-danger" type="submit">Turn off</button></form></div> : <div />}</li>)}</ul>}
    </section>
  </>);
}
