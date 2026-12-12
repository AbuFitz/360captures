import { cookies } from 'next/headers';
import { requireManager } from '@/lib/auth';
import { asMember } from '@/lib/db';
import { teamData } from '@/lib/queries';
import { fDateTime } from '@/lib/format';
import { Flash } from '@/components/admin/bits';
import { createFeed, createInvite, revokeFeed, teamAction } from '../../actions';
export const metadata = { title: 'Team' };
const ROLES = [['manager', 'Manager'], ['event_staff', 'Event staff'], ['viewer', 'Schedule viewer'], ['owner', 'Owner']] as const;

export default async function Team({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams; const m = await requireManager(); const isOwner = m.role === 'owner';
  const d = await asMember(m.userId, ['owner', 'manager'], teamData);
  const link = (await cookies()).get('flash_link')?.value;
  return (<>
    <div className="pt-head"><h1>Team</h1></div><Flash ok={sp.ok} error={sp.error} />
    {link && <div className="notice flash" role="status"><strong>Link (shown for about a minute):</strong><br /><code style={{ wordBreak: 'break-all' }}>{link}</code></div>}
    <section className="pt-card"><h2 style={{ marginBottom: 8 }}>Members</h2>
      <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th>{isOwner && <th>Actions</th>}</tr></thead><tbody>{d.members.map((x: any) => (
        <tr key={x.id}><td>{x.display_name}</td><td>{x.email}</td><td>{isOwner && x.active ? <form action={teamAction} className="row"><input type="hidden" name="op" value="role" /><input type="hidden" name="id" value={x.id} /><label className="sr" htmlFor={`r${x.id}`}>Role</label><select id={`r${x.id}`} name="role" defaultValue={x.role} style={{ minHeight: 36, width: 160 }}>{ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select><button className="btn btn-sm btn-ghost" type="submit">Change</button></form> : x.role.replace('_', ' ')}</td><td>{x.active ? <span className="pill ok">Active</span> : <span className="pill off">Revoked {fDateTime(x.revoked_at)}</span>}</td>{isOwner && <td>{x.active && <div className="row"><form action={teamAction}><input type="hidden" name="op" value="password_link" /><input type="hidden" name="id" value={x.id} /><button className="btn btn-sm btn-ghost" type="submit">Password link</button></form><form action={teamAction}><input type="hidden" name="op" value="revoke" /><input type="hidden" name="id" value={x.id} /><button className="btn btn-sm btn-danger" type="submit">Revoke access</button></form></div>}</td>}</tr>))}</tbody></table></div></section>
    {isOwner && <section className="pt-card"><h2 style={{ marginBottom: 8 }}>Invite someone</h2>
      <form action={createInvite} className="row" style={{ alignItems: 'end' }}><div className="field" style={{ minWidth: 240 }}><label htmlFor="email">Email (the invite only works for this address)</label><input id="email" name="email" type="email" required /></div><div className="field"><label htmlFor="role">Role</label><select id="role" name="role" defaultValue="event_staff">{ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div><button className="btn btn-primary" type="submit">Create invitation</button></form>
      <p className="muted small" style={{ marginTop: 8 }}>Links are single-use and expire after 3 days. Email delivery is not configured — you copy the link and send it yourself.</p>
      {d.invites.length > 0 && <div className="tbl-wrap" style={{ marginTop: 12 }}><table className="tbl"><tbody>{d.invites.map((i: any) => <tr key={i.id}><td>{i.email}</td><td>{i.role.replace('_', ' ')}</td><td>{i.accepted_at ? <span className="pill ok">Accepted</span> : i.revoked_at ? <span className="pill off">Revoked</span> : i.expires_at < new Date() ? <span className="pill off">Expired</span> : <span className="pill warn">Pending · expires {fDateTime(i.expires_at)}</span>}</td><td>{!i.accepted_at && !i.revoked_at && <form action={teamAction}><input type="hidden" name="op" value="revoke_invite" /><input type="hidden" name="id" value={i.id} /><button className="btn btn-sm btn-danger" type="submit">Revoke</button></form>}</td></tr>)}</tbody></table></div>}
    </section>}
    <section className="pt-card"><h2 style={{ marginBottom: 8 }}>Calendar subscription feeds</h2>
      <p className="muted small" style={{ marginBottom: 10 }}>A feed lets Google Calendar, Outlook or Apple Calendar <em>subscribe</em> (read-only, refreshed by the provider, not instant). It shows “360 Captures — confirmed event” and times only — never customer details or prices. This is not two-way sync.</p>
      <form action={createFeed} className="row" style={{ alignItems: 'end' }}><div className="field"><label htmlFor="scope">Scope</label><select id="scope" name="scope" defaultValue="all"><option value="all">All confirmed events</option><option value="staff">Only events I am assigned to</option></select></div><div className="field"><label htmlFor="label">Label</label><input id="label" name="label" type="text" placeholder="e.g. Owner phone" /></div><button className="btn btn-ghost" type="submit">Create feed link</button></form>
      {d.feeds.length > 0 && <div className="tbl-wrap" style={{ marginTop: 12 }}><table className="tbl"><tbody>{d.feeds.map((f: any) => <tr key={f.id}><td>{f.label || '—'}</td><td>{f.scope === 'all' ? 'All events' : `Assigned to ${f.display_name}`}</td><td>{f.revoked_at ? <span className="pill off">Revoked</span> : <span className="pill ok">Active</span>}<div className="muted small">{f.last_used_at ? `last fetched ${fDateTime(f.last_used_at)}` : 'never fetched'}</div></td><td>{!f.revoked_at && <form action={revokeFeed}><input type="hidden" name="id" value={f.id} /><button className="btn btn-sm btn-danger" type="submit">Revoke</button></form>}</td></tr>)}</tbody></table></div>}
    </section>
  </>);
}
