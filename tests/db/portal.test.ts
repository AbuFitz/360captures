import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import crypto from 'node:crypto';
import { close, db, expectErr, fresh, person } from './helpers';

const q = (sql: string, p: unknown[] = []) => db().query(sql, p);
const sha = (v: string) => crypto.createHash('sha256').update(v).digest('hex');
beforeAll(async () => { await fresh(); });
afterAll(async () => { await close(); });

describe('hire pricing (owner-editable)', () => {
  it('starts with the two approved price points', async () => {
    const r = await q(`select hours, plain_pence, led_pence from app.hire_options order by hours`);
    expect(r.rows).toEqual([{ hours: 4, plain_pence: 40000, led_pence: 60000 }, { hours: 6, plain_pence: 55000, led_pence: 75000 }]);
  });
  it('only an owner can change or remove prices; managers, staff, viewers and strangers are refused', async () => {
    const owner = await person('owner'); const mgr = await person('manager'); const staff = await person('event_staff'); const viewer = await person('viewer');
    for (const u of [mgr, staff, viewer]) {
      await expectErr(q(`select app.save_hire_option($1,4,1,2,true,1)`, [u.user]), /forbidden/);
      await expectErr(q(`select app.delete_hire_option($1,4)`, [u.user]), /forbidden/);
    }
    await expectErr(q(`select app.save_hire_option($1,4,1,2,true,1)`, [crypto.randomUUID()]), /forbidden/);
    await q(`select app.save_hire_option($1,4,42000,62000,true,1)`, [owner.user]);
    const r = await q(`select plain_pence, led_pence from app.hire_options where hours=4`);
    expect(r.rows[0]).toEqual({ plain_pence: 42000, led_pence: 62000 });
  });
  it('rejects nonsense values and keeps the old price', async () => {
    const owner = await person('owner');
    await expectErr(q(`select app.save_hire_option($1,0,100,null,true,1)`, [owner.user]), /invalid:hours/);
    await expectErr(q(`select app.save_hire_option($1,25,100,null,true,1)`, [owner.user]), /invalid:hours/);
    await expectErr(q(`select app.save_hire_option($1,6,-5,null,true,1)`, [owner.user]), /invalid:price/);
    await expectErr(q(`select app.save_hire_option($1,6,100,-1,true,1)`, [owner.user]), /invalid:price/);
    await expectErr(q(`select app.save_hire_option($1,6,null,null,true,1)`, [owner.user]), /invalid:price/);
    expect((await q(`select plain_pence from app.hire_options where hours=6`)).rows[0].plain_pence).toBe(55000);
  });
  it('can add a length with no LED option, hide it, and remove it; every change is logged with the old value', async () => {
    const owner = await person('owner');
    await q(`select app.save_hire_option($1,8,70000,null,true,3)`, [owner.user]);
    expect((await q(`select led_pence from app.hire_options where hours=8`)).rows[0].led_pence).toBeNull();
    await q(`select app.save_hire_option($1,8,72000,null,false,3)`, [owner.user]);
    expect((await q(`select published from app.hire_options where hours=8`)).rows[0].published).toBe(false);
    const log = await q(`select action, metadata from app.activity where action like 'pricing.%' and metadata->>'hours'='8' order by id`);
    expect(log.rows.map((x) => x.action)).toEqual(['pricing.added', 'pricing.changed']);
    expect(log.rows[1].metadata.was.plain_pence).toBe(70000);
    await q(`select app.delete_hire_option($1,8)`, [owner.user]);
    await expectErr(q(`select app.delete_hire_option($1,8)`, [owner.user]), /not_found/);
    expect((await q(`select count(*)::int n from app.activity where action='pricing.removed'`)).rows[0].n).toBeGreaterThan(0);
  });
  it('database constraints stop a direct bad write too', async () => {
    await expectErr(q(`insert into app.hire_options (hours, plain_pence) values (30, 100)`), /check constraint/);
    await expectErr(q(`insert into app.hire_options (hours, plain_pence) values (9, -1)`), /check constraint/);
  });
});

describe('one-time password links', () => {
  it('only the owner can issue one, expiry is bounded, and a newer link replaces the older one', async () => {
    const owner = await person('owner'); const mgr = await person('manager'); const staff = await person('event_staff');
    const exp = (h: number) => new Date(Date.now() + h * 3600e3).toISOString();
    await expectErr(q(`select app.issue_password_link($1,$2,$3,$4)`, [mgr.user, staff.staff, sha('a'), exp(1)]), /forbidden/);
    await expectErr(q(`select app.issue_password_link($1,$2,$3,$4)`, [owner.user, staff.staff, sha('a'), exp(24 * 8)]), /invalid:expiry/);
    await expectErr(q(`select app.issue_password_link($1,$2,$3,$4)`, [owner.user, staff.staff, sha('a'), exp(-1)]), /invalid:expiry/);
    await expectErr(q(`select app.issue_password_link($1,$2,$3,$4)`, [owner.user, crypto.randomUUID(), sha('a'), exp(1)]), /not_found/);
    await q(`select app.issue_password_link($1,$2,$3,$4)`, [owner.user, staff.staff, sha('first'), exp(1)]);
    await q(`select app.issue_password_link($1,$2,$3,$4)`, [owner.user, staff.staff, sha('second'), exp(1)]);
    const live = await q(`select token_hash from app.password_links where user_id=$1 and used_at is null`, [staff.user]);
    expect(live.rows.map((r) => r.token_hash)).toEqual([sha('second')]);
  });
  it('a revoked member cannot be issued a link', async () => {
    const owner = await person('owner'); await person('owner'); const gone = await person('event_staff');
    await q(`select app.revoke_member($1,$2)`, [owner.user, gone.staff]);
    await expectErr(q(`select app.issue_password_link($1,$2,$3,now() + interval '1 hour')`, [owner.user, gone.staff, sha('x')]), /not_found/);
  });
});

describe('credentials and sessions', () => {
  it('emails are unique; deleting a credential removes its sessions', async () => {
    const id = crypto.randomUUID();
    await q(`insert into app.credentials (user_id,email,password_hash) values ($1,'a@example.test','h')`, [id]);
    await expectErr(q(`insert into app.credentials (user_id,email,password_hash) values ($1,'a@example.test','h')`, [crypto.randomUUID()]), /unique/);
    await q(`insert into app.sessions (token_hash,user_id,expires_at) values ('t',$1,now()+interval '1 day')`, [id]);
    await q(`delete from app.credentials where user_id=$1`, [id]);
    expect((await q(`select count(*)::int n from app.sessions where token_hash='t'`)).rows[0].n).toBe(0);
  });
  it('a session cannot exist without a credential', async () => {
    await expectErr(q(`insert into app.sessions (token_hash,user_id,expires_at) values ('orphan',$1,now()+interval '1 day')`, [crypto.randomUUID()]), /foreign key/);
  });
});
