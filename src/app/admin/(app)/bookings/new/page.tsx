import { BookingWizard } from './BookingWizard';
import Link from 'next/link';
import { requireManager } from '@/lib/auth';
import { asMember } from '@/lib/db';
import { createBooking } from '../../../actions';
import { Flash } from '@/components/admin/bits';
import { hoursSql } from '@/lib/queries';
import { EVENT_TYPES } from '@/lib/format';
export const metadata = { title: 'New booking' };

export default async function NewBooking({ searchParams }: { searchParams: Promise<{ enquiry?: string; contact?: string; date?: string; error?: string }> }) {
  const sp = await searchParams; const m = await requireManager();
  const data = await asMember(m.userId, ['owner', 'manager'], async (c) => ({
    enq: sp.enquiry ? (await c.query(`select e.*, ct.name, ct.email from app.enquiries e join app.contacts ct on ct.id=e.contact_id where e.id=$1`, [sp.enquiry])).rows[0] : null,
    contact: sp.contact && /^[0-9a-f-]{36}$/.test(sp.contact) ? (await c.query(`select name, email, phone from app.contacts where id=$1`, [sp.contact])).rows[0] ?? null : null,
    pkgs: (await c.query(`select id, name, duration_minutes from app.packages where not archived order by sort_order, duration_minutes`)).rows,
    s: (await c.query(`select * from app.site_settings`)).rows[0],
    hours: (await c.query(hoursSql)).rows,
    prices: (await c.query(`select hours, plain_pence, led_pence from app.hire_options where published order by sort_order, hours`)).rows,
  }));
  const e = data.enq;
  const day = sp.date ?? (e?.preferred_date ? new Date(e.preferred_date).toISOString().slice(0, 10) : '');
  return (
    <>
      <Link href={e ? `/admin/enquiries/${e.id}` : '/admin/bookings'} className="back">Back</Link>
      <div className="pt-head"><div className="row"><h1>{e ? `Convert ${e.public_ref} to a booking` : 'New booking'}</h1></div></div>
      <Flash error={sp.error} />
      <BookingWizard prefill={data.contact} prices={data.prices} action={createBooking} enq={e ? { id: e.id, public_ref: e.public_ref, name: e.name, email: e.email, venue_name: e.venue_name, venue_address: e.venue_address, venue_town: e.venue_town, venue_postcode: e.venue_postcode, quote_pence: e.quote_pence, message: e.message, package_snapshot: e.package_snapshot } : null} pkgs={data.pkgs.map((p: any) => ({ id: p.id, name: p.name }))} eventTypes={EVENT_TYPES} settings={{ setup_minutes: data.s.setup_minutes, teardown_minutes: data.s.teardown_minutes, travel_minutes: data.s.travel_minutes, hold_hours: data.s.hold_hours }} hours={data.hours} day={day} time={e?.preferred_start ? String(e.preferred_start).slice(0, 5) : '14:00'} />
    </>
  );
}
