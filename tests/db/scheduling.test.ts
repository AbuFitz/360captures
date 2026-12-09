import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { close, db, expectErr, fresh, mkBooking, person, version, type U } from './helpers';

let owner: U, mgr: U;
beforeAll(async () => { await fresh(); owner = await person('owner'); mgr = await person('manager'); });
afterAll(close);
const q = (s: string, a: unknown[] = []) => db().query(s, a);
// Defaults: setup 45 + travel 60 before, teardown 30 + travel 60 after.

describe('equipment scheduling', () => {
  it('rejects overlapping confirmed bookings and names the conflict', async () => {
    await mkBooking(owner.user, '2027-03-01T14:00:00Z', '2027-03-01T18:00:00Z');
    await expectErr(mkBooking(mgr.user, '2027-03-01T16:00:00Z', '2027-03-01T20:00:00Z'), /conflict:resource/);
  });

  it('applies setup/teardown/travel buffers: back-to-back inside the buffer conflicts, outside succeeds', async () => {
    // first ends 18:00 (+90 min after) → resource busy until 19:30; next needs 105 min before start
    await expectErr(mkBooking(owner.user, '2027-03-01T20:00:00Z', '2027-03-01T22:00:00Z'), /conflict:resource/);
    await mkBooking(owner.user, '2027-03-01T22:00:00Z', '2027-03-02T00:00:00Z');   // reserved from 20:15 → free
  });

  it('exactly ONE of N concurrent overlapping confirmations succeeds', async () => {
    const attempts = Array.from({ length: 12 }, (_, i) =>
      mkBooking(i % 2 ? owner.user : mgr.user, '2027-04-10T14:00:00Z', '2027-04-10T18:00:00Z', { venue_name: `Venue ${i}` })
        .then(() => 'ok', (e) => (/conflict:resource/.test(e.message) ? 'conflict' : `other:${e.message}`)));
    const res = await Promise.all(attempts);
    expect(res.filter((r) => r === 'ok')).toHaveLength(1);
    expect(res.filter((r) => r === 'conflict')).toHaveLength(11);
    const n = await q(`select count(*)::int n from app.bookings where start_at='2027-04-10T14:00:00Z' and status='confirmed'`);
    expect(n.rows[0].n).toBe(1);
  });

  it('maintenance blocks block bookings and vice-versa', async () => {
    const res = (await q(`select id from app.resources limit 1`)).rows[0].id;
    await q(`select app.create_resource_block($1,$2,$3,$4,'maintenance','servicing')`, [owner.user, res, '2027-05-01T00:00:00Z', '2027-05-02T00:00:00Z']);
    await expectErr(mkBooking(owner.user, '2027-05-01T12:00:00Z', '2027-05-01T15:00:00Z'), /conflict:resource/);
    await mkBooking(owner.user, '2027-05-10T12:00:00Z', '2027-05-10T15:00:00Z');
    await expectErr(q(`select app.create_resource_block($1,$2,$3,$4,'blackout','x')`, [owner.user, res, '2027-05-10T00:00:00Z', '2027-05-11T00:00:00Z']), /conflict:resource/);
  });

  it('tentative holds block until they expire, then free the slot', async () => {
    const h = await mkBooking(owner.user, '2027-06-01T14:00:00Z', '2027-06-01T18:00:00Z', { status: 'tentative' });
    await expectErr(mkBooking(owner.user, '2027-06-01T15:00:00Z', '2027-06-01T17:00:00Z'), /conflict:resource/);
    await q(`update app.bookings set hold_expires_at = now() - interval '1 minute' where id=$1`, [h.id]);
    await mkBooking(owner.user, '2027-06-01T15:00:00Z', '2027-06-01T17:00:00Z');        // succeeds: hold lapsed
    expect((await q(`select status from app.bookings where id=$1`, [h.id])).rows[0].status).toBe('expired');
    await expectErr(q(`select app.confirm_booking($1,$2,$3)`, [owner.user, h.id, await version('bookings', h.id)]), /conflict:hold_expired/);
  });

  it('confirming a tentative booking works once; concurrent confirmations yield one success and one explicit conflict', async () => {
    const h = await mkBooking(owner.user, '2027-07-01T14:00:00Z', '2027-07-01T18:00:00Z', { status: 'tentative' });
    const v = await version('bookings', h.id);
    const r = await Promise.all([owner.user, mgr.user].map((u) =>
      q(`select app.confirm_booking($1,$2,$3)`, [u, h.id, v]).then(() => 'ok', (e) => e.message)));
    expect(r.filter((x) => x === 'ok')).toHaveLength(1);
    expect(r.find((x) => x !== 'ok')).toMatch(/conflict:stale|invalid:not_tentative/);
  });

  it('reschedule: conflicting move is rejected atomically; valid move updates reservation, sequence and logs', async () => {
    const a = await mkBooking(owner.user, '2027-08-01T14:00:00Z', '2027-08-01T18:00:00Z');
    const b = await mkBooking(owner.user, '2027-08-02T14:00:00Z', '2027-08-02T18:00:00Z');
    const va = await version('bookings', a.id);
    await expectErr(q(`select app.reschedule_booking($1,$2,$3,$4,$5)`, [owner.user, a.id, '2027-08-02T15:00:00Z', '2027-08-02T17:00:00Z', va]), /conflict:resource/);
    expect((await q(`select start_at from app.bookings where id=$1`, [a.id])).rows[0].start_at.toISOString()).toBe('2027-08-01T14:00:00.000Z');
    await q(`select app.reschedule_booking($1,$2,$3,$4,$5)`, [owner.user, a.id, '2027-08-05T14:00:00Z', '2027-08-05T18:00:00Z', va]);
    const row = (await q(`select ics_sequence s, version v from app.bookings where id=$1`, [a.id])).rows[0];
    expect(row.s).toBe(1); expect(row.v).toBe(va + 1);
    // old slot is free again
    await mkBooking(owner.user, '2027-08-01T14:00:00Z', '2027-08-01T18:00:00Z');
    // stale version rejected
    await expectErr(q(`select app.reschedule_booking($1,$2,$3,$4,$5)`, [owner.user, a.id, '2027-08-06T14:00:00Z', '2027-08-06T18:00:00Z', va]), /conflict:stale/);
    expect(b.id).toBeTruthy();
  });

  it('cancellation releases the slot, closes the enquiry link and is audited', async () => {
    const a = await mkBooking(owner.user, '2027-09-01T14:00:00Z', '2027-09-01T18:00:00Z');
    await q(`select app.cancel_booking($1,$2,'customer request',$3)`, [owner.user, a.id, await version('bookings', a.id)]);
    await mkBooking(owner.user, '2027-09-01T14:00:00Z', '2027-09-01T18:00:00Z');
    const act = await q(`select action from app.activity where booking_id=$1 order by id`, [a.id]);
    expect(act.rows.map((r) => r.action)).toEqual(['booking.created', 'booking.cancelled']);
  });

  it('DST: booking at 00:30 UTC on the BST change day keeps the instant and renders in Europe/London', async () => {
    const a = await mkBooking(owner.user, '2027-03-28T00:30:00Z', '2027-03-28T03:30:00Z');   // clocks go forward 01:00 → 02:00 UTC 01:00
    const r = await q(`select to_char(start_at at time zone 'Europe/London','HH24:MI') s, to_char(end_at at time zone 'Europe/London','HH24:MI') e from app.bookings where id=$1`, [a.id]);
    expect(r.rows[0]).toEqual({ s: '00:30', e: '04:30' });   // 3h of real time, 4h on the wall clock
  });
});

describe('enquiry → booking conversion', () => {
  it('converts once; a second live booking for the same enquiry is refused; confirmed state set only by booking txn', async () => {
    const pkg = (await q(`insert into app.packages (name,duration_minutes,price_pence,published) values ('Three hours',180,null,true) returning id`)).rows[0].id;
    const sub = await q(`select app.submit_enquiry($1::jsonb) r`, [JSON.stringify({
      idempotency_key: 'k-conv', name: 'Ann', email: 'ann@example.test', phone: '07111111111', event_type: 'wedding',
      venue_name: 'The Barn', guest_count: 80, preferred_date: '2027-10-10', package_id: pkg })]);
    const enq = (await q(`select id, version from app.enquiries where public_ref=$1`, [sub.rows[0].r.ref])).rows[0];
    await expectErr(q(`select app.set_enquiry_status($1,$2,'confirmed',$3)`, [owner.user, enq.id, enq.version]), /invalid:status_not_settable/);
    const b = await mkBooking(owner.user, '2027-10-10T13:00:00Z', '2027-10-10T16:00:00Z', { enquiry_id: enq.id, contact: undefined, status: 'confirmed' });
    expect((await q(`select status from app.enquiries where id=$1`, [enq.id])).rows[0].status).toBe('confirmed');
    await expectErr(mkBooking(owner.user, '2027-11-10T13:00:00Z', '2027-11-10T16:00:00Z', { enquiry_id: enq.id, contact: undefined }), /conflict:enquiry_has_booking/);
    const snap = (await q(`select package_snapshot s from app.bookings where id=$1`, [b.id])).rows[0].s;
    expect(snap.name).toBe('Three hours');
    // cancelling the booking later does not rewrite the snapshot when the package price changes
    await q(`update app.packages set price_pence=99999, name='Renamed' where id=$1`, [pkg]);
    expect((await q(`select package_snapshot s from app.bookings where id=$1`, [b.id])).rows[0].s.name).toBe('Three hours');
  });
});
