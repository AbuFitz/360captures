import { requireManager } from '@/lib/auth';
import { asMember } from '@/lib/db';
import { settingsData } from '@/lib/queries';
import { fDateTime } from '@/lib/format';
import { getTransport } from '@/lib/outbox';
import { Flash } from '@/components/admin/bits';
import { createBlock, releaseBlock, runOutbox, saveSettings } from '../../actions';
export const metadata = { title: 'Settings' };

export default async function Settings({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams; const m = await requireManager(); const isOwner = m.role === 'owner';
  const d = await asMember(m.userId, ['owner', 'manager'], settingsData); const s = d.settings; const t = getTransport();
  const google = !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET), ms = !!(process.env.MICROSOFT_CLIENT_ID && process.env.MICROSOFT_CLIENT_SECRET);
  return (<>
    <div className="ad-head"><h1>Settings</h1></div><Flash ok={sp.ok} error={sp.error} />
    <div className="ad-grid g2">
      <div className="stack">
        <section className="ad-card"><h2 style={{ marginBottom: 8 }}>Scheduling &amp; notifications</h2>
          <form action={saveSettings} className="form"><fieldset disabled={!isOwner} style={{ display: 'grid', gap: 14 }}>
            <div className="row2" style={{ gridTemplateColumns: 'repeat(2,1fr)' }}><div className="field"><label htmlFor="setup">Default setup (min)</label><input id="setup" name="setup" type="number" min="0" defaultValue={s.setup_minutes} /></div><div className="field"><label htmlFor="teardown">Default teardown (min)</label><input id="teardown" name="teardown" type="number" min="0" defaultValue={s.teardown_minutes} /></div><div className="field"><label htmlFor="travel">Default travel each way (min)</label><input id="travel" name="travel" type="number" min="0" defaultValue={s.travel_minutes} /></div><div className="field"><label htmlFor="hold_hours">Tentative hold length (hours)</label><input id="hold_hours" name="hold_hours" type="number" min="1" defaultValue={s.hold_hours} /></div></div>
            <div className="field"><label htmlFor="recipients">Enquiry notification recipients (comma separated; empty = {s.business_email})</label><input id="recipients" name="recipients" type="text" defaultValue={s.notification_recipients.join(', ')} /></div>
            <label className="check"><input type="checkbox" name="feed_venue" defaultChecked={s.feed_include_venue} />Include venue name in calendar feeds (never customer details)</label>
            {isOwner && <button className="btn btn-ghost" type="submit" style={{ justifySelf: 'start' }}>Save settings</button>}</fieldset>{!isOwner && <p className="muted small">Only the owner can change these.</p>}</form></section>
        <section className="ad-card"><h2 style={{ marginBottom: 8 }}>Block the booth</h2>
          <form action={createBlock} className="form"><div className="row2"><div className="field"><label htmlFor="bs">From (UK time)</label><input id="bs" name="start" type="datetime-local" required /></div><div className="field"><label htmlFor="be">Until</label><input id="be" name="end" type="datetime-local" required /></div></div>
            <div className="row2"><div className="field"><label htmlFor="bk">Reason</label><select id="bk" name="kind"><option value="maintenance">Maintenance</option><option value="blackout">Not available (blackout)</option></select></div><div className="field"><label htmlFor="bn">Private note</label><input id="bn" name="note" type="text" /></div></div>
            <input type="hidden" name="resource_id" value={d.resources[0]?.id} /><button className="btn btn-ghost" type="submit" style={{ justifySelf: 'start' }}>Create block</button></form>
          {d.blocks.length > 0 && <div className="tbl-wrap" style={{ marginTop: 12 }}><table className="tbl"><tbody>{d.blocks.map((b: any) => <tr key={b.id}><td>{b.kind}</td><td>{fDateTime(b.reserved_from)} → {fDateTime(b.reserved_until)}</td><td>{b.private_note}</td><td><form action={releaseBlock}><input type="hidden" name="id" value={b.id} /><button className="btn btn-sm btn-ghost" type="submit">Release</button></form></td></tr>)}</tbody></table></div>}
        </section>
        <section className="ad-card"><h2 style={{ marginBottom: 8 }}>Notification jobs</h2>
          <p className="small">Mail transport: <strong>{t.configured ? t.name : 'Not configured'}</strong>. {t.configured ? '' : 'Jobs are saved and stay pending until a verified sender is configured. No customer or staff email has been sent.'}</p>
          <form action={runOutbox} style={{ margin: '10px 0' }}><button className="btn btn-ghost btn-sm" type="submit">Process pending now</button></form>
          {d.outbox.length === 0 ? <div className="empty">No jobs yet.</div> : <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Type</th><th>To</th><th>State</th><th>Tries</th><th>Created</th></tr></thead><tbody>{d.outbox.map((o: any) => <tr key={o.id}><td>{o.kind.replaceAll('_', ' ')}</td><td>{o.recipient}</td><td><span className={`pill ${o.state === 'sent' ? 'ok' : o.state === 'pending' ? 'warn' : 'bad'}`}>{o.state}</span>{o.last_error && <div className="muted small">{o.last_error}</div>}</td><td>{o.attempts}</td><td>{fDateTime(o.created_at)}</td></tr>)}</tbody></table></div>}</section>
      </div>
      <div className="stack">
        <section className="ad-card"><h2 style={{ marginBottom: 8 }}>External calendars</h2>
          <p className="muted small" style={{ marginBottom: 10 }}>Three different things: <strong>subscription feeds</strong> (read-only links, see Team), <strong>outbound sync</strong> (confirmed bookings mirrored to a dedicated calendar) and <strong>imported busy time</strong> (blocks availability).</p>
          {[['Google Calendar', google], ['Microsoft Outlook / 365', ms]].map(([name, ok]) => (
            <div key={String(name)} style={{ padding: '10px 0', borderTop: '1px solid #eceef2' }}><div className="row" style={{ justifyContent: 'space-between' }}><strong>{String(name)}</strong><span className={`pill ${ok ? 'warn' : 'off'}`}>{ok ? 'Credentials present — not connected' : 'Not configured'}</span></div><p className="muted small">{ok ? 'No account has been connected or tested yet.' : 'Requires OAuth credentials from the owner. Nothing syncs until a real connection test passes.'}</p></div>))}
        </section>
      </div>
    </div>
  </>);
}
