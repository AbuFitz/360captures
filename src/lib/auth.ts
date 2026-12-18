import 'server-only';
import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { pool, query, type Role } from './db';
import { hashPassword, randomToken, sha256, verifyPassword } from './tokens';

export type Session = { userId: string; email: string };
export type Member = { id: string; display_name: string; role: Role; viewer_scope: string; email: string };

/**
 * Sign-in is built in: scrypt-hashed passwords in the app's own tables, an opaque random session token
 * (only its SHA-256 is stored), HttpOnly + SameSite cookie, server-side expiry and revocation, and throttling.
 * Supabase is used as the database; membership and roles are re-read from it on every request.
 */
const COOKIE = 'cap_session';
const SESSION_DAYS = 14;
export const MIN_PASSWORD = 10;
const MAX_FAILS_PER_EMAIL = 5, MAX_FAILS_PER_IP = 30, WINDOW = '15 minutes';

export function passwordProblem(pw: string): string | null {
  if (pw.length < MIN_PASSWORD) return `Choose a password of at least ${MIN_PASSWORD} characters.`;
  if (pw.length > 200) return 'That password is too long.';
  if (/^(.)\1+$/.test(pw) || ['password123', '1234567890', 'qwertyuiop'].includes(pw.toLowerCase())) return 'That password is too easy to guess.';
  return null;
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get('x-forwarded-for')?.split(',')[0] ?? h.get('x-real-ip') ?? 'unknown').trim().slice(0, 64);
}

async function setCookie(token: string) {
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: SESSION_DAYS * 86400 });
}
async function startSession(userId: string) {
  const token = randomToken();
  await pool.query(`insert into app.sessions (token_hash, user_id, expires_at) values ($1,$2, now() + make_interval(days => $3))`, [sha256(token), userId, SESSION_DAYS]);
  await setCookie(token);
}

/** Memoised per request: the layout and the page both ask, and each lookup is a network round trip to the database. */
export const getSession = cache(async function getSession(): Promise<Session | null> {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  const r = await query(`select s.user_id, c.email from app.sessions s join app.credentials c on c.user_id = s.user_id where s.token_hash = $1 and s.expires_at > now()`, [sha256(t)]);
  return r[0] ? { userId: r[0].user_id, email: r[0].email } : null;
});

/** True when too many recent failures for this email or address. Also prunes old rows. */
export async function isThrottled(email: string, ip: string): Promise<boolean> {
  await pool.query(`delete from app.login_attempts where at < now() - interval '1 day'`);
  const r = await pool.query(
    `select count(*) filter (where email_lc = $1 and not ok)::int as e, count(*) filter (where ip = $2 and not ok)::int as i
       from app.login_attempts where at > now() - interval '${WINDOW}'`, [email.toLowerCase(), ip]);
  return r.rows[0].e >= MAX_FAILS_PER_EMAIL || r.rows[0].i >= MAX_FAILS_PER_IP;
}
const record = (email: string, ip: string, ok: boolean) =>
  pool.query(`insert into app.login_attempts (email_lc, ip, ok) values ($1,$2,$3)`, [email.toLowerCase(), ip, ok]);

export type SignInResult = 'ok' | 'bad' | 'throttled';
export async function signIn(email: string, password: string): Promise<SignInResult> {
  const ip = await clientIp();
  if (await isThrottled(email, ip)) return 'throttled';
  const r = await query(`select user_id, password_hash from app.credentials where lower(email) = lower($1)`, [email]);
  // Do the same hashing work whether or not the account exists.
  const ok = r[0] ? verifyPassword(password, r[0].password_hash) : (verifyPassword(password, 'scrypt$00$00'), false);
  await record(email, ip, ok);
  if (!ok) return 'bad';
  await startSession(r[0].user_id);
  return 'ok';
}

export async function createCredential(email: string, password: string): Promise<string> {
  const id = crypto.randomUUID();
  await pool.query(`insert into app.credentials (user_id, email, password_hash) values ($1,$2,$3)`, [id, email.toLowerCase(), hashPassword(password)]);
  return id;
}
export const credentialByEmail = async (email: string): Promise<string | undefined> =>
  (await query(`select user_id from app.credentials where lower(email) = lower($1)`, [email]))[0]?.user_id;

/** Changing a password signs the person out everywhere. */
export async function setPassword(userId: string, password: string) {
  await pool.query(`update app.credentials set password_hash = $2, updated_at = now() where user_id = $1`, [userId, hashPassword(password)]);
  await pool.query(`delete from app.sessions where user_id = $1`, [userId]);
}

/** Consumes a one-time password link atomically. Returns the user id, or null when invalid/expired/used. */
export async function consumePasswordLink(token: string, password: string): Promise<string | null> {
  const c = await pool.connect();
  try {
    await c.query('begin');
    const r = await c.query(`select user_id from app.password_links where token_hash = $1 and used_at is null and expires_at > now() for update`, [sha256(token)]);
    if (!r.rows[0]) { await c.query('rollback'); return null; }
    const uid = r.rows[0].user_id as string;
    await c.query(`update app.password_links set used_at = now() where token_hash = $1`, [sha256(token)]);
    await c.query(`update app.credentials set password_hash = $2, updated_at = now() where user_id = $1`, [uid, hashPassword(password)]);
    await c.query(`delete from app.sessions where user_id = $1`, [uid]);
    await c.query('commit');
    return uid;
  } catch (e) { await c.query('rollback').catch(() => {}); throw e; } finally { c.release(); }
}
export async function passwordLinkValid(token: string): Promise<boolean> {
  return (await query(`select 1 from app.password_links where token_hash = $1 and used_at is null and expires_at > now()`, [sha256(token)])).length > 0;
}

export async function beginSession(userId: string) { await startSession(userId); }

export async function signOut() {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (t) await pool.query(`delete from app.sessions where token_hash = $1`, [sha256(t)]);
  jar.delete(COOKIE);
}

/** Active membership is read from the database on EVERY call. */
export const getMember = cache(async function getMember(): Promise<Member | null> {
  const s = await getSession();
  if (!s) return null;
  const r = await query<Member>(
    `select id, display_name, role, viewer_scope, email from app.staff_members where user_id = $1 and active and revoked_at is null`, [s.userId]);
  return r[0] ?? null;
});

export async function requireMember(roles: Role[], opts: { login?: string } = {}): Promise<Member & { userId: string }> {
  const s = await getSession();
  if (!s) redirect(opts.login ?? '/admin/login');
  const m = await getMember();
  if (!m) redirect((opts.login ?? '/admin/login') + '?error=no-access');
  if (!roles.includes(m.role)) redirect(m.role === 'owner' || m.role === 'manager' ? '/admin' : '/staff');
  return { ...m, userId: s.userId };
}
export const requireManager = () => requireMember(['owner', 'manager']);
export const requireOwner = () => requireMember(['owner']);
