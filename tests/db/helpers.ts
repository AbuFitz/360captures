import pg from 'pg';
// @ts-expect-error plain JS helper
import { resetDatabase } from '../../scripts/db.mjs';

export const TEST_URL = process.env.TEST_DATABASE_URL || 'postgres://postgres@localhost:54329/test_captures';
let pool: pg.Pool | null = null;
export const db = () => pool!;
/** Reset the test database and open a fresh pool. */
export async function fresh() {
  if (pool) { await pool.end().catch(() => {}); pool = null; }
  await resetDatabase(TEST_URL);
  pool = new pg.Pool({ connectionString: TEST_URL, max: 25 });
  pool.on('error', () => {});
  return pool;
}
export async function close() { if (pool) await pool.end(); pool = null; }

export type U = { user: string; staff: string; email: string };
export async function person(role: string, name = role): Promise<U> {
  const user = crypto.randomUUID();
  const email = `${name}-${user.slice(0, 6)}@example.test`;
  const r = await db().query(
    `insert into app.staff_members (user_id,email,display_name,role) values ($1,$2,$3,$4) returning id`, [user, email, name, role]);
  return { user, staff: r.rows[0].id, email };
}
export async function expectErr(promise: Promise<unknown>, re: RegExp) {
  let msg = ''; try { await promise; } catch (e: any) { msg = e.message; }
  if (!re.test(msg)) throw new Error(`expected error ${re}, got "${msg || 'no error'}"`);
}
export async function mkBooking(user: string, start: string, end: string, over: Record<string, unknown> = {}) {
  const r = await db().query(`select app.create_booking($1,$2::jsonb) as r`, [user, JSON.stringify({
    contact: { name: 'Test Customer', email: 'cust@example.test', phone: '07000000000' },
    venue_name: 'Test Hall', event_type: 'wedding', status: 'confirmed', start_at: start, end_at: end, quote_pence: 12300, ...over })]);
  return r.rows[0].r as { id: string; ref: string };
}
export async function version(table: 'bookings' | 'enquiries', id: string) {
  return (await db().query(`select version from app.${table} where id=$1`, [id])).rows[0].version as number;
}
/** Run fn inside a transaction as the restricted staff DB role, with the user id set (exactly as the server does). */
export async function asStaff<T>(user: string, fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await db().connect();
  try {
    await c.query('begin'); await c.query('set local role app_staff'); await c.query(`select set_config('app.user_id',$1,true)`, [user]);
    const r = await fn(c); await c.query('rollback'); return r;
  } catch (e) { await c.query('rollback').catch(() => {}); throw e; } finally { c.release(); }
}
