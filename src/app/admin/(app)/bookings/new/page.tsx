import { WhenPicker } from './WhenPicker';
import Link from 'next/link';
import { requireManager } from '@/lib/auth';
import { asMember } from '@/lib/db';
import { createBooking } from '../../../actions';
import { Flash } from '@/components/admin/bits';
import { EVENT_TYPES, utcToLocalInput } from '@/lib/format';
export const metadata = { title: 'New booking' };

export default async function NewBooking({ searchParams }: { searchParams: Promise<{ enquiry?: string; date?: string; error?: string }> }) {
  const sp = await searchParams; const m = await requireManager();
  const data = await asMember(m.userId, ['owner', 'manager'], async (c) => ({
    enq: sp.enquiry ? (await c.query(`select e.*, ct.name, ct.email from app.enquiries e join app.contacts ct on ct.id=e.contact_id where e.id=$1`, [sp.enquiry])).rows[0] : null,
    pkgs: (await c.query(`select id, name, duration_minutes from app.packages where not archived order by sort_order, duration_minutes`)).rows,
    s: (await c.query(`select * from app.site_settings`)).rows[0],
  }));
  const e = data.enq;
  const day = sp.date ?? (e?.preferred_date ? new Date(e.preferred_date).toISOString().slice(0, 10) : '');
  const start = day ? `${day}T${e?.preferred_start ? String(e.preferred_start).slice(0, 5) : '14:00'}` : '';
  return (
    <>
      <Link href={e ? `/admin/enquiries/${e.id}` : '/admin/bookings'} className="back">Back</Link>
      <div className="pt-head"><div className="row"><h1>{e ? `Convert ${e.public_ref} to a booking` : 'New booking'}</h1></div></div>
      <Flash error={sp.error} />
      <form action={createBooking} className="pt-card form" style={{ maxWidth: 820 }}>
        {e && <input type="hidden" name="enquiry_id" value={e.id} />}
        {e ? <p>Customer: <strong>{e.name}</strong> ({e.email}) · {e.venue_name}</p> : (
          <fieldset><legend>Customer</legend><div className="row2"><div className="field"><label htmlFor="name">Name</label><input id="name" name="name" type="text" required /></div><div className="field"><label htmlFor="phone">Phone</label><input id="phone" name="phone" type="tel" required /></div></div><div className="field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" required /></div></fieldset>)}
        <fieldset><legend>When (UK time)</legend>
          <WhenPicker defaultDate={day} defaultTime={e?.preferred_start ? String(e.preferred_start).slice(0, 5) : '14:00'} />
          <div className="row2" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}><div className="field"><label htmlFor="setup">Setup (min)</label><input id="setup" name="setup" type="number" min="0" defaultValue={data.s.setup_minutes} /></div><div className="field"><label htmlFor="teardown">Teardown (min)</label><input id="teardown" name="teardown" type="number" min="0" defaultValue={data.s.teardown_minutes} /></div><div className="field"><label htmlFor="travel">Travel each way (min)</label><input id="travel" name="travel" type="number" min="0" defaultValue={data.s.travel_minutes} /></div></div>
          <p className="muted small">The booth is reserved from before setup and travel until after teardown and travel. The system refuses overlaps.</p></fieldset>
        <fieldset><legend>Details</legend>
          {!e && <div className="row2"><div className="field"><label htmlFor="venue_name">Venue</label><input id="venue_name" name="venue_name" type="text" required /></div><div className="field"><label htmlFor="event_type">Event type</label><select id="event_type" name="event_type" defaultValue="other">{Object.entries(EVENT_TYPES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div></div>}
          <div className="row2"><div className="field"><label htmlFor="venue_address">Street address</label><input id="venue_address" name="venue_address" type="text" defaultValue={e?.venue_address ?? ''} /></div></div>
          <div className="row2"><div className="field"><label htmlFor="venue_town">Town or city</label><input id="venue_town" name="venue_town" type="text" defaultValue={e?.venue_town ?? ''} /></div><div className="field"><label htmlFor="venue_postcode">Postcode</label><input id="venue_postcode" name="venue_postcode" type="text" defaultValue={e?.venue_postcode ?? ''} /></div></div>
          <div className="row2"><div className="field"><label htmlFor="package_id">Package</label><select id="package_id" name="package_id" defaultValue=""><option value="">{e?.package_snapshot ? `Keep: ${e.package_snapshot.name}` : 'None'}</option>{data.pkgs.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div><div className="field"><label htmlFor="quote">Agreed price (£)</label><input id="quote" name="quote" type="number" step="0.01" min="0" defaultValue={e?.quote_pence != null ? e.quote_pence / 100 : ''} /></div></div>
          <div className="field"><label htmlFor="staff_instructions">Instructions for crew (visible to assigned staff)</label><textarea id="staff_instructions" name="staff_instructions" style={{ minHeight: 70 }} /></div>
        </fieldset>
        <fieldset><legend>Booking type</legend><div className="opts">
          <label className="opt"><input type="radio" name="status" value="tentative" defaultChecked /><b>Hold the date</b><span>Keeps the date free for {data.s.hold_hours} hours while the customer decides. It is released automatically if they do not confirm.</span></label>
          <label className="opt"><input type="radio" name="status" value="confirmed" /><b>Confirm now</b><span>The customer has agreed. The date is booked straight away.</span></label>
        </div></fieldset>
        <button className="btn btn-primary" type="submit" style={{ justifySelf: 'start' }}>Create booking</button>
      </form>
    </>
  );
}
