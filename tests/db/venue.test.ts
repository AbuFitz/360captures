import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { close, db, fresh, person, type U } from './helpers';

let owner: U;
beforeAll(async () => { await fresh(); owner = await person('owner'); });
afterAll(close);

describe('venue address', () => {
  it('is stored on the enquiry, carried into the booking and the email data, and editable afterwards', async () => {
    const r = (await db().query(`select app.submit_enquiry($1::jsonb) as r`, [JSON.stringify({
      idempotency_key: 'venue-test-0001', name: 'Pat Customer', email: 'pat@example.test', phone: '07123456789', event_type: 'wedding',
      venue_name: 'The Old Barn', venue_address: '14 Mill Lane', venue_town: 'Watford', venue_postcode: 'WD17 1AB',
      guest_count: '80', preferred_date: '2027-06-12', message: 'hello' })])).rows[0].r;
    const e = (await db().query(`select id, venue_address, venue_town, venue_postcode from app.enquiries where public_ref=$1`, [r.ref])).rows[0];
    expect(e).toMatchObject({ venue_address: '14 Mill Lane', venue_town: 'Watford', venue_postcode: 'WD17 1AB' });
    const ack = (await db().query(`select payload from app.notification_outbox where kind='enquiry_acknowledgement'`)).rows[0].payload;
    expect(ack).toMatchObject({ venue_address: '14 Mill Lane', venue_town: 'Watford', event_type: 'wedding', guest_count: '80' });

    const b = (await db().query(`select app.create_booking($1,$2::jsonb) as r`, [owner.user, JSON.stringify({ enquiry_id: e.id, status: 'tentative', start_at: '2027-06-12T17:00:00Z', end_at: '2027-06-12T21:00:00Z' })])).rows[0].r;
    const bk = (await db().query(`select venue_name, venue_address, venue_town, venue_postcode, version from app.bookings where id=$1`, [b.id])).rows[0];
    expect(bk).toMatchObject({ venue_name: 'The Old Barn', venue_address: '14 Mill Lane', venue_town: 'Watford', venue_postcode: 'WD17 1AB' });

    await db().query(`select app.update_booking_details($1,$2,$3::jsonb,$4)`, [owner.user, b.id, JSON.stringify({ venue_town: 'Rickmansworth' }), bk.version]);
    expect((await db().query(`select venue_town from app.bookings where id=$1`, [b.id])).rows[0].venue_town).toBe('Rickmansworth');
  });
});
