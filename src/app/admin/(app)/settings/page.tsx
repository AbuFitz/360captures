import { requireManager } from '@/lib/auth';
import { asMember } from '@/lib/db';
import { settingsData } from '@/lib/queries';
import { fDateTime } from '@/lib/format';
import { getTransport } from '@/lib/outbox';
import { Flash } from '@/components/admin/bits';
import { createBlock, releaseBlock, runOutbox, saveBusinessHours, saveSettings } from '../../actions';
import { HoursEditor } from '@/components/admin/HoursEditor';
export const metadata = { title: 'Settings' };

export default async function Settings({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams; const m = await requireManager(); const isOwner = m.role === 'owner';
  const d = await asMember(m.userId, ['owner', 'manager'], settingsData); const s = d.settings; const t = getTransport();
  const google = !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET), ms = !!(process.env.MICROSOFT_CLIENT_ID && process.env.MICROSOFT_CLIENT_SECRET);
  return (<>
    <div className="pt-head"><h1>Settings</h1></div><Flash ok={sp.ok} error={sp.error} />
    <div className="pt-grid g2">
      <div className="stack">
        <section className="pt-card" id="hours"><h2 style={{ marginBottom: 4 }}>Opening hours</h2>
          <p className="muted small" style={{ marginBottom: 12 }}>The days and times you take bookings. The booking form uses these to suggest start times.{!s.hours_confirmed && ' These are placeholders until you save them.'}</p>
          <form action={saveBusinessHours} className="form"><fieldset disabled={!isOwner} style={{ display: 'grid', gap: 14 }}>
            <HoursEditor initial={d.hours} />
            {isOwner && <button className="btn btn-primary" type="submit" style={{ justifySelf: 'start' }}>Save opening hours</button>}</fieldset>{!isOwner && <p className="muted small">Only the owner can change these.</p>}</form></section>
        <section className="pt-card"><h2 style={{ marginBottom: 8 }}>Booking rules and alerts</h2>
          <form action={saveSettings} className="form"><fieldset disabled={!isOwner} style={{ display: 'grid', gap: 14 }}>
            <div className="row2" style={{ gridTemplateColumns: 'repeat(2,1fr)' }}><div className="field"><label htmlFor="setup">Setup time before an event (minutes)</label><input id="setup" name="setup" type="number" min="0" defaultValue={s.setup_minutes} /></div><div className="field"><label htmlFor="teardown">Pack-down time after an event (minutes)</label><input id="teardown" name="teardown" type="number" min="0" defaultValue={s.teardown_minutes} /></div><div className="field"><label htmlFor="travel">Default travel each way (min)</label><input id="travel" name="travel" type="number" min="0" defaultValue={s.travel_minutes} /></div><div className="field"><label htmlFor="hold_hours">How long a date on hold is kept (hours)</label><input id="hold_hours" name="hold_hours" type="number" min="1" defaultValue={s.hold_hours} /></div></div>
            <div className="field"><label htmlFor="recipients">Who gets told about new enquiries (separate emails with commas; blank means {s.business_email})</label><input id="recipients" name="recipients" type="text" defaultValue={s.notification_recipients.join(', ')} /></div>
            <label className="check"><input type="checkbox" name="feed_venue" defaultChecked={s.feed_include_venue} />Show the venue name in crew calendar links (customer details are never included)</label>
            {isOwner && <button className="btn btn-ghost" type="submit" style={{ justifySelf: 'start' }}>Save settings</button>}</fieldset>{!isOwner && <p className="muted small">Only the owner can change these.</p>}</form></section>
        <section className="pt-card"><h2 style={{ marginBottom: 8 }}>Block out dates</h2>
          <form action={createBlock} className="form"><div className="row2"><div className="field"><label htmlFor="bs">From (UK time)</label><input id="bs" name="start" type="datetime-local" required /></div><div className="field"><label htmlFor="be">Until</label><input id="be" name="end" type="datetime-local" required /></div></div>
            <div className="row2"><div className="field"><label htmlFor="bk">Reason</label><select id="bk" name="kind"><option value="maintenance">Booth being serviced</option><option value="blackout">Not available</option></select></div><div className="field"><label htmlFor="bn">Note for yourself</label><input id="bn" name="note" type="text" /></div></div>
            <input type="hidden" name="resource_id" value={d.resources[0]?.id} /><button className="btn btn-ghost" type="submit" style={{ justifySelf: 'start' }}>Block these dates</button></form>
          {d.blocks.length > 0 && <div className="tbl-wrap" style={{ marginTop: 12 }}><table className="tbl"><tbody>{d.blocks.map((b: any) => <tr key={b.id}><td>{b.kind === 'maintenance' ? 'Booth being serviced' : 'Not available'}</td><td>{fDateTime(b.reserved_from)} → {fDateTime(b.reserved_until)}</td><td>{b.private_note}</td><td><form action={releaseBlock}><input type="hidden" name="id" value={b.id} /><button className="btn btn-sm btn-ghost" type="submit">Remove</button></form></td></tr>)}</tbody></table></div>}
        </section>
        <section className="pt-card"><h2 style={{ marginBottom: 8 }}>Emails waiting to send</h2>
          <p className="small">Email sending: <strong>{t.configured ? t.name : 'Not set up'}</strong>. {t.configured ? '' : 'Email is not connected yet, so nothing has been sent to customers or crew. Messages wait here until sending is set up.'}</p>
          <form action={runOutbox} style={{ margin: '10px 0' }}><button className="btn btn-ghost btn-sm" type="submit">Try sending now</button></form>
          {d.outbox.length === 0 ? <div className="empty">Nothing waiting.</div> : <div className="tbl-wrap"><table className="tbl"><thead><tr><th>What</th><th>To</th><th>Status</th><th>Attempts</th><th>Created</th></tr></thead><tbody>{d.outbox.map((o: any) => <tr key={o.id}><td>{o.kind.replaceAll('_', ' ')}</td><td>{o.recipient}</td><td><span className={`pill ${o.state === 'sent' ? 'ok' : o.state === 'pending' ? 'warn' : 'bad'}`}>{{ sent: 'Sent', pending: 'Waiting', failed: 'Failed' }[o.state as string] ?? o.state}</span>{o.last_error && <div className="muted small">{o.last_error}</div>}</td><td>{o.attempts}</td><td>{fDateTime(o.created_at)}</td></tr>)}</tbody></table></div>}</section>
      </div>
      <div className="stack">
        <section className="pt-card"><h2 style={{ marginBottom: 8 }}>Google and Outlook calendars</h2>
          <p className="muted small" style={{ marginBottom: 10 }}>Calendar links for your crew are in Team. Connecting Google or Outlook is not set up yet, and nothing syncs until it is.</p>
          {[['Google Calendar', google], ['Microsoft Outlook / 365', ms]].map(([name, ok]) => (
            <div key={String(name)} style={{ padding: '10px 0', borderTop: '1px solid #eceef2' }}><div className="row" style={{ justifyContent: 'space-between' }}><strong>{String(name)}</strong><span className={`pill ${ok ? 'warn' : 'off'}`}>{ok ? 'Keys added, not connected' : 'Not set up'}</span></div><p className="muted small">{ok ? 'No account is connected yet.' : 'Needs setting up with the owner’s Google or Microsoft account. Nothing syncs until then.'}</p></div>))}
        </section>
      </div>
    </div>
  </>);
}
