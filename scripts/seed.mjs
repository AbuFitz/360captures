// Local development seed: creates ONE owner login and DRAFT (unpublished) packages. No customer data, nothing public.
import pg from 'pg';
import crypto from 'node:crypto';
const url = process.env.DATABASE_URL || 'postgres://postgres@localhost:54329/captures_dev';
const [email = 'owner@example.test', password = 'dev-owner-password'] = process.argv.slice(2);
const c = new pg.Client({ connectionString: url }); await c.connect();
const salt = crypto.randomBytes(16); const hash = `scrypt$${salt.toString('hex')}$${crypto.scryptSync(password, salt, 64).toString('hex')}`;
const id = crypto.randomUUID();
await c.query(`insert into app.credentials (user_id,email,password_hash) values ($1,$2,$3) on conflict (email) do nothing`, [id, email, hash]);
const uid = (await c.query(`select user_id from app.credentials where email=$1`, [email])).rows[0].user_id;
await c.query(`select app.bootstrap_owner($1,$2,$3)`, [uid, email, 'Dev Owner']).catch((e) => console.log('owner:', e.message));
// Durations below are the HISTORICAL offers from the old site; unverified, unpublished and with no price.
await c.query(`insert into app.packages (name, duration_minutes, price_pence, published, sort_order) select * from (values ('Draft — 3 hour hire', 180, null::int, false, 1), ('Draft — 6 hour hire', 360, null::int, false, 2)) v where not exists (select 1 from app.packages)`);
console.log(`seeded owner ${email} (local dev only; production owner is created at /admin/setup)`); await c.end();
