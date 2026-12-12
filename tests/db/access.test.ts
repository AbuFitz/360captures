import crypto from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { asStaff, close, db, expectErr, fresh, mkBooking, person, version, type U } from './helpers';

let owner: U, mgr: U, crewA: U, crewB: U, viewer: U, outsider: U;
const q = (s: string, a: unknown[] = []) => db().query(s, a);
const sha = (t: string) => crypto.createHash('sha256').update(t).digest('hex');
beforeAll(async () => {
  await fresh();
  owner = await person('owner'); mgr = await person('manager'); crewA = await person('event_staff', 'crewA');
  crewB = await person('event_staff', 'crewB'); viewer = await person('viewer');
  outsider = { user: crypto.randomUUID(), staff: '', email: 'nobody@example.test' };
});
afterAll(close);

describe('crew assignment & conflicts', () => {
  it('concurrent assignment of one person to two overlapping bookings: exactly one succeeds', async () => {
    // two bookings on different days can't overlap on the booth, so use a manual overlap via two resources
    await q(`insert into app.resources (name) values ('Second booth')`);
    const rs = (await q(`select id from app.resources order by name`)).rows.map((r) => r.id);
    const a = await mkBooking(owner.user, '2027-03-01T14:00:00Z', '2027-03-01T18:00:00Z', { resource_id: rs[0] });
    const b = await mkBooking(owner.user, '2027-03-01T15:00:00Z', '2027-03-01T19:00:00Z', { resource_id: rs[1] });
    const res = await Promise.all([a, b].map((bk) =>
      q(`select app.assign_staff($1,$2,$3,'crew')`, [mgr.user, bk.id, crewA.staff]).then(() => 'ok', (e) => e.message)));
    expect(res.filter((r) => r === 'ok')).toHaveLength(1);
    expect(res.find((r) => r !== 'ok')).toMatch(/conflict:crew/);
  });

  it('leave blocks assignment; assignment blocks leave; reschedule into leave is refused', async () => {
    const a = await mkBooking(owner.user, '2027-04-01T14:00:00Z', '2027-04-01T18:00:00Z');
    await q(`select app.add_staff_block($1,$2,$3,$4,'leave','holiday')`, [crewB.user, crewB.staff, '2027-04-01T00:00:00Z', '2027-04-02T00:00:00Z']);
    await expectErr(q(`select app.assign_staff($1,$2,$3,'crew')`, [mgr.user, a.id, crewB.staff]), /conflict:crew/);
    await q(`select app.assign_staff($1,$2,$3,'crew')`, [mgr.user, a.id, crewA.staff]);
    await expectErr(q(`select app.add_staff_block($1,$2,$3,$4,'leave','x')`, [crewA.user, crewA.staff, '2027-04-01T10:00:00Z', '2027-04-01T20:00:00Z']), /conflict:crew_assigned/);
    // crewB leave 1–2 Apr; moving a booking assigned to crewB into it must fail, so assign crewB elsewhere first
    const c = await mkBooking(owner.user, '2027-04-10T14:00:00Z', '2027-04-10T18:00:00Z');
    await q(`select app.assign_staff($1,$2,$3,'crew')`, [mgr.user, c.id, crewB.staff]);
    await expectErr(q(`select app.reschedule_booking($1,$2,$3,$4,$5)`, [mgr.user, c.id, '2027-04-01T14:00:00Z', '2027-04-01T18:00:00Z', await version('bookings', c.id)]), /conflict:(crew|resource)/);
  });

  it('event staff cannot create leave for someone else', async () => {
    await expectErr(q(`select app.add_staff_block($1,$2,$3,$4,'leave','x')`, [crewA.user, crewB.staff, '2028-01-01T00:00:00Z', '2028-01-02T00:00:00Z']), /forbidden/);
  });
});

describe('staff data isolation (enforced by DB role, not UI)', () => {
  let mine: { id: string }, other: { id: string }, assigned: U, unassigned: U;
  beforeAll(async () => {
    assigned = await person('event_staff', 'assigned'); unassigned = await person('event_staff', 'unassigned');
    mine = await mkBooking(owner.user, '2028-02-01T14:00:00Z', '2028-02-01T18:00:00Z', { venue_name: 'Assigned Hall', staff_instructions: 'Arrive via loading bay', quote_pence: 77700 });
    other = await mkBooking(owner.user, '2028-02-05T14:00:00Z', '2028-02-05T18:00:00Z', { venue_name: 'Unassigned Hall' });
    await q(`select app.assign_staff($1,$2,$3,'lead')`, [mgr.user, mine.id, assigned.staff]);
    await q(`select app.add_task($1,$2,'Check LED panels',true)`, [mgr.user, mine.id]);
    await q(`select app.add_task($1,$2,'Chase final payment',false)`, [mgr.user, mine.id]);
    await q(`select app.add_note($1,null,$2,'private: customer is difficult about price')`, [mgr.user, mine.id]);
  });

  it('assigned staff sees only their event, with no price/customer/notes columns', async () => {
    const rows = await asStaff(assigned.user, (c) => c.query(`select * from app.staff_events`));
    expect(rows.rows).toHaveLength(1);
    expect(rows.rows[0].venue_name).toBe('Assigned Hall');
    const cols = Object.keys(rows.rows[0]).join(',');
    expect(cols).not.toMatch(/quote|price|email|phone|contact|note|payment/);
    const tasks = await asStaff(assigned.user, (c) => c.query(`select title from app.staff_event_tasks`));
    expect(tasks.rows.map((r) => r.title)).toEqual(['Check LED panels']);            // private task hidden
  });

  it('unassigned staff sees nothing; direct table access is denied at the database', async () => {
    expect((await asStaff(unassigned.user, (c) => c.query(`select * from app.staff_events`))).rows).toHaveLength(0);
    for (const t of ['bookings', 'enquiries', 'contacts', 'notes', 'activity', 'packages', 'staff_members', 'notification_outbox']) {
      await expectErr(asStaff(assigned.user, (c) => c.query(`select * from app.${t}`)), /permission denied/);
    }
    await expectErr(asStaff(assigned.user, (c) => c.query(`select app.confirm_booking($1,$2,1)`, [assigned.user, mine.id])), /permission denied/);
  });

  it('staff cannot acknowledge/complete tasks of events they are not assigned to', async () => {
    await expectErr(q(`select app.staff_acknowledge($1,$2,'acknowledged')`, [unassigned.user, mine.id]), /forbidden/);
    const t = (await q(`select id from app.event_tasks where title='Check LED panels'`)).rows[0].id;
    await expectErr(q(`select app.staff_set_task($1,$2,true)`, [unassigned.user, t]), /forbidden/);
    const hidden = (await q(`select id from app.event_tasks where title='Chase final payment'`)).rows[0].id;
    await expectErr(q(`select app.staff_set_task($1,$2,true)`, [assigned.user, hidden]), /forbidden/);
    await q(`select app.staff_set_task($1,$2,true)`, [assigned.user, t]);
    await q(`select app.staff_acknowledge($1,$2,'acknowledged')`, [assigned.user, mine.id]);
    const st = await asStaff(assigned.user, (c) => c.query(`select assignment_status from app.staff_events`));
    expect(st.rows[0].assignment_status).toBe('acknowledged');
  });

  it('staff, viewers and strangers cannot call management functions', async () => {
    const v = await version('bookings', mine.id);
    for (const who of [assigned.user, viewer.user, outsider.user]) {
      await expectErr(q(`select app.cancel_booking($1,$2,'x',$3)`, [who, mine.id, v]), /forbidden/);
      await expectErr(q(`select app.assign_staff($1,$2,$3,'crew')`, [who, other.id, assigned.staff]), /forbidden/);
      await expectErr(q(`select app.create_invite($1,'x@example.test','owner',$2,now()+interval '1 day')`, [who, sha(who)]), /forbidden/);
    }
    await expectErr(q(`select app.create_invite($1,'x@example.test','manager',$2,now()+interval '1 day')`, [mgr.user, sha('m')]), /forbidden/);  // managers cannot invite
  });

  it('schedule viewer: sanitised view, assigned-only by default', async () => {
    expect((await asStaff(viewer.user, (c) => c.query(`select * from app.viewer_schedule`))).rows).toHaveLength(0);
    await q(`update app.staff_members set viewer_scope='all' where id=$1`, [viewer.staff]);
    const r = await asStaff(viewer.user, (c) => c.query(`select * from app.viewer_schedule`));
    expect(r.rows.length).toBeGreaterThan(0);
    expect(Object.keys(r.rows[0]).join()).not.toMatch(/email|phone|quote|note|contact/);
    await q(`update app.staff_members set viewer_scope='assigned' where id=$1`, [viewer.staff]);
  });

  it('a revoked member loses access immediately, assignments are released and feeds die', async () => {
    const tok = 'feed-token-assigned';
    await q(`select app.create_feed_token($1,'staff',null,'phone',$2)`, [assigned.user, sha(tok)]);
    expect((await q(`select * from app.feed_events($1)`, [sha(tok)])).rows).toHaveLength(1);
    await q(`select app.revoke_member($1,$2)`, [owner.user, assigned.staff]);
    expect((await asStaff(assigned.user, (c) => c.query(`select * from app.staff_events`))).rows).toHaveLength(0);
    await expectErr(q(`select app.staff_acknowledge($1,$2,'acknowledged')`, [assigned.user, mine.id]), /forbidden/);
    await expectErr(q(`select app.add_staff_block($1,$2,now(),now()+interval '1 hour','leave','x')`, [assigned.user, assigned.staff]), /forbidden/);
    expect((await q(`select * from app.feed_events($1)`, [sha(tok)])).rows).toHaveLength(0);
    expect((await q(`select count(*)::int n from app.crew_commitments where staff_id=$1 and released_at is null`, [assigned.staff])).rows[0].n).toBe(0);
  });
});

describe('invitations & owners', () => {
  const email = 'newperson@example.test';
  it('single-use, email-bound, expiring, revocable; concurrent accepts yield one member', async () => {
    const tok = 't-' + crypto.randomUUID();
    await q(`select app.create_invite($1,$2,'event_staff',$3,now()+interval '1 day')`, [owner.user, email, sha(tok)]);
    await expectErr(q(`select app.accept_invite($1,'other@example.test',$2,'X')`, [crypto.randomUUID(), sha(tok)]), /invite_email_mismatch/);
    await expectErr(q(`select app.accept_invite($1,$2,$3,'X')`, [crypto.randomUUID(), email, sha('wrong')]), /invalid:invite/);
    const results = await Promise.all(Array.from({ length: 6 }, () =>
      q(`select app.accept_invite($1,$2,$3,'New Person')`, [crypto.randomUUID(), email.toUpperCase(), sha(tok)]).then(() => 'ok', (e) => e.message)));
    expect(results.filter((r) => r === 'ok')).toHaveLength(1);
    expect(results.filter((r) => /invite_used/.test(r))).toHaveLength(5);
    await expectErr(q(`select app.accept_invite($1,$2,$3,'Again')`, [crypto.randomUUID(), email, sha(tok)]), /invite_used/);
  });
  it('expired and revoked invites are refused', async () => {
    const t1 = 'exp-' + crypto.randomUUID();
    await q(`select app.create_invite($1,'e@example.test','viewer',$2,now()+interval '1 hour')`, [owner.user, sha(t1)]);
    await q(`update app.staff_invites set expires_at = now() - interval '1 second' where token_hash=$1`, [sha(t1)]);
    await expectErr(q(`select app.accept_invite($1,'e@example.test',$2,'E')`, [crypto.randomUUID(), sha(t1)]), /invite_expired/);
    const t2 = 'rev-' + crypto.randomUUID();
    const id = (await q(`select app.create_invite($1,'r@example.test','viewer',$2,now()+interval '1 day') id`, [owner.user, sha(t2)])).rows[0].id;
    await q(`select app.revoke_invite($1,$2)`, [owner.user, id]);
    await expectErr(q(`select app.accept_invite($1,'r@example.test',$2,'R')`, [crypto.randomUUID(), sha(t2)]), /invite_revoked/);
  });
  it('last owner cannot be demoted or revoked, even by two concurrent owners', async () => {
    const owner2 = await person('owner', 'owner2');
    const res = await Promise.all([
      q(`select app.set_member_role($1,$2,'manager')`, [owner.user, owner2.staff]),
      q(`select app.set_member_role($1,$2,'manager')`, [owner2.user, owner.staff]),
    ].map((p) => p.then(() => 'ok', (e) => e.message)));
    expect(res.filter((r) => r === 'ok')).toHaveLength(1);
    expect(res.find((r) => r !== 'ok')).toMatch(/last_owner|forbidden/);
    const owners = await q(`select count(*)::int n from app.staff_members where role='owner' and active`);
    expect(owners.rows[0].n).toBe(1);
    const survivor = (await q(`select user_id, id from app.staff_members where role='owner' and active`)).rows[0];
    await expectErr(q(`select app.revoke_member($1,$2)`, [survivor.user_id, survivor.id]), /last_owner/);
  });
  it('bootstrap owner only works on an empty team', async () => {
    await expectErr(q(`select app.bootstrap_owner($1,'x@example.test','X')`, [crypto.randomUUID()]), /already_bootstrapped/);
  });
});

describe('feeds', () => {
  it('feed rows carry no customer/price/note data; revoked token returns nothing', async () => {
    const own2 = (await q(`select user_id from app.staff_members where role='owner' and active`)).rows[0].user_id;
    const tok = 'all-feed-' + crypto.randomUUID();
    const id = (await q(`select app.create_feed_token($1,'all',null,'cal',$2) id`, [own2, sha(tok)])).rows[0].id;
    const r = await q(`select * from app.feed_events($1)`, [sha(tok)]);
    expect(r.rows.length).toBeGreaterThan(3);
    expect(Object.keys(r.rows[0]).join()).toBe('uid,booking_ref,status,start_at,end_at,venue_name,sequence,updated_at');
    expect(r.rows.every((x) => x.venue_name === null)).toBe(true);        // venue off by default
    await q(`select app.revoke_feed_token($1,$2)`, [own2, id]);
    expect((await q(`select * from app.feed_events($1)`, [sha(tok)])).rows).toHaveLength(0);
    expect((await q(`select * from app.feed_events('nonsense')`)).rows).toHaveLength(0);
  });
});

describe('public surface', () => {
  it('anon/authenticated roles cannot read any app table, credential, session or price table', async () => {
    await q(`insert into app.packages (name,duration_minutes,published) values ('Draft',180,false),('Live',360,true)`);
    for (const role of ['anon', 'authenticated']) {
      const c = await db().connect();
      try {
        await c.query(`set role ${role}`);
        await expectErr(c.query(`select * from app.contacts`), /permission denied/);
        await expectErr(c.query(`select * from app.bookings`), /permission denied/);
        // Nothing is served through the Supabase public API: the view is not readable by these roles either.
        await expectErr(c.query(`select name, price_pence from public.published_packages`), /permission denied/);
        await expectErr(c.query(`select * from app.hire_options`), /permission denied/);
        await expectErr(c.query(`select * from app.credentials`), /permission denied/);
        await expectErr(c.query(`select * from app.sessions`), /permission denied/);
        await expectErr(c.query(`select * from app.password_links`), /permission denied/);
      } finally { await c.query('reset role').catch(() => {}); c.release(); }
    }
  });
  it('enquiry submission: idempotent (incl. concurrent), rejects unpublished package, enqueues notifications once', async () => {
    const draft = (await q(`select id from app.packages where name='Draft'`)).rows[0].id;
    const base = { name: 'Bea', email: 'bea@example.test', phone: '07222222222', event_type: 'corporate', venue_name: 'Office', guest_count_unknown: true, date_not_set: true };
    await expectErr(q(`select app.submit_enquiry($1::jsonb)`, [JSON.stringify({ ...base, idempotency_key: 'k-draft', package_id: draft })]), /invalid:package/);
    const rs = await Promise.all(Array.from({ length: 8 }, () => q(`select app.submit_enquiry($1::jsonb) r`, [JSON.stringify({ ...base, idempotency_key: 'k-dupe' })]).then((r) => r.rows[0].r)));
    expect(new Set(rs.map((r) => r.ref)).size).toBe(1);
    expect(rs.filter((r) => !r.duplicate)).toHaveLength(1);
    const n = await q(`select count(*)::int n from app.enquiries where idempotency_key='k-dupe'`);
    expect(n.rows[0].n).toBe(1);
    const ob = await q(`select kind, count(*)::int n from app.notification_outbox where event_key like 'enquiry:' || (select id::text from app.enquiries where idempotency_key='k-dupe') || '%' group by kind order by kind`);
    expect(ob.rows).toEqual([{ kind: 'enquiry_acknowledgement', n: 1 }, { kind: 'enquiry_owner_alert', n: 1 }]);
    await expectErr(q(`select app.submit_enquiry($1::jsonb)`, [JSON.stringify({ ...base, idempotency_key: 'k-bad', guest_count_unknown: false, event_type: 'wedding' })]), /check constraint|violates/);
  });
});
