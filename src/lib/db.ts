import 'server-only';
import pg from 'pg';

const g = globalThis as unknown as { __pool?: pg.Pool };
export const pool: pg.Pool =
  g.__pool ?? (g.__pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10 }));

export type Role = 'owner' | 'manager' | 'event_staff' | 'viewer';

/** Domain error raised by SQL functions (message prefix: forbidden | not_found | invalid:* | conflict:*). */
export class AppError extends Error {
  constructor(public code: string, public detail?: string) { super(code); }
  get userMessage(): string { return explain(this.code, this.detail); }
}

const MESSAGES: Record<string, string> = {
  forbidden: 'You do not have permission to do that.',
  not_found: 'That record no longer exists.',
  'conflict:stale': 'Someone else changed this record. Reload and try again.',
  'conflict:resource': 'The booth is already reserved for that time (including setup, travel and teardown buffers).',
  'conflict:crew': 'That person is already committed or unavailable at that time.',
  'conflict:crew_assigned': 'That person is already assigned to an event during that time.',
  'conflict:hold_expired': 'The tentative hold expired and the slot was released. Create the booking again.',
  'conflict:enquiry_has_booking': 'This enquiry already has a live booking.',
  'conflict:last_owner': 'There must always be at least one active owner.',
  'invalid:package': 'That package is not available.',
  'invalid:hours': 'Hire length must be a whole number of hours between 1 and 24.',
  'invalid:hours_range': 'Each open day needs a closing time after its opening time.',
  'invalid:resource': 'No booth is set up yet, so it cannot be booked. Tell the developer.',
  'invalid:venue': 'Add the venue name.',
  'invalid:contact': 'Add the customer\'s name.',
  'invalid:status': 'That booking status is not allowed.',
  'invalid:data': 'One of the details is not valid. Check the dates, times and numbers.',
  'invalid:price': 'Enter a price of £0 or more.',
  'invalid:expiry': 'That link expiry is not allowed.',
  'invalid:times': 'The end time must be after the start time.',
  'invalid:invite': 'This invitation link is not valid.',
  'invalid:invite_used': 'This invitation has already been used.',
  'invalid:invite_expired': 'This invitation has expired. Ask the owner for a new one.',
  'invalid:invite_revoked': 'This invitation was revoked.',
  'invalid:invite_email_mismatch': 'This invitation was issued to a different email address.',
  'invalid:already_member': 'This account is already an active team member.',
  'invalid:enquiry_closed_reopen_first': 'Reopen the enquiry before creating a booking.',
  'invalid:enquiry_confirmed_cancel_booking_first': 'Cancel the booking before changing this enquiry.',
};
function explain(code: string, detail?: string) {
  const base = MESSAGES[code] ?? 'That could not be completed.';
  return detail ? `${base} (${detail})` : base;
}

export function toAppError(e: unknown): AppError | unknown {
  const err = e as { message?: string; detail?: string; code?: string };
  const m = err?.message ?? '';
  if (/^(forbidden|not_found|conflict:|invalid:)/.test(m)) return new AppError(m.split(/\s/)[0], err.detail);
  if (err?.code === '23514' || err?.code === '22P02' || err?.code === '22007' || err?.code === '22008') return new AppError('invalid:data');
  return e;
}

/** Run fn in a transaction after verifying the caller is an ACTIVE member with one of the roles (checked in the DB, every time). */
export async function asMember<T>(userId: string, roles: Role[], fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try {
    // One round trip instead of two. userId comes from our own session table and roles from code; both are checked before being inlined.
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId) || roles.some((r) => !/^[a-z_]+$/.test(r))) throw new AppError('forbidden');
    await c.query(`begin; select app.require_role('${userId}'::uuid, array[${roles.map((r) => `'${r}'`).join(',')}]::text[])`);
    const out = await fn(c);
    await c.query('commit');
    return out;
  } catch (e) {
    await c.query('rollback').catch(() => {});
    throw toAppError(e);
  } finally { c.release(); }
}

/** Run fn as the restricted app_staff DB role. It can read only the staff_* views, scoped to userId in the DB. */
export async function asStaffRole<T>(userId: string, fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try {
    await c.query('begin');
    await c.query('set local role app_staff');
    await c.query(`select set_config('app.user_id', $1, true)`, [userId]);
    const out = await fn(c);
    await c.query('commit');
    return out;
  } catch (e) {
    await c.query('rollback').catch(() => {});
    throw toAppError(e);
  } finally { c.release(); }
}

export async function query<T extends pg.QueryResultRow = any>(text: string, params: unknown[] = []) {
  return (await pool.query<T>(text, params)).rows;
}
