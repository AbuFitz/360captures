import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { pool, query, type Role } from './db';
import { hashPassword, randomToken, sha256, verifyPassword } from './tokens';

export type Session = { userId: string; email: string };
export type Member = { id: string; display_name: string; role: Role; viewer_scope: string; email: string };

const COOKIE = 'cap_session';
export const authMode = () => (process.env.AUTH_MODE === 'supabase' ? 'supabase' : 'local');

// ---------- Local development credential store (AUTH_MODE=local) ----------
async function localSession(): Promise<Session | null> {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (!t) return null;
  const r = await query(
    `select s.user_id, c.email from app.dev_sessions s join app.dev_credentials c on c.user_id = s.user_id
      where s.token_hash = $1 and s.expires_at > now()`, [sha256(t)]);
  return r[0] ? { userId: r[0].user_id, email: r[0].email } : null;
}

export async function localSignIn(email: string, password: string): Promise<boolean> {
  if (authMode() !== 'local') return false;
  const r = await query(`select user_id, password_hash from app.dev_credentials where lower(email) = lower($1)`, [email]);
  // constant-ish work even when the user does not exist
  const ok = r[0] ? verifyPassword(password, r[0].password_hash) : (verifyPassword(password, 'scrypt$00$00'), false);
  if (!ok) return false;
  const token = randomToken();
  await pool.query(`insert into app.dev_sessions (token_hash, user_id, expires_at) values ($1,$2, now() + interval '7 days')`, [sha256(token), r[0].user_id]);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 7 * 86400 });
  return true;
}

export async function localCreateUser(email: string, password: string): Promise<string> {
  const id = crypto.randomUUID();
  await pool.query(`insert into app.dev_credentials (user_id, email, password_hash) values ($1,$2,$3)`, [id, email.toLowerCase(), hashPassword(password)]);
  return id;
}

// ---------- Supabase Auth adapter (AUTH_MODE=supabase). Not exercised in this repo without a project. ----------
async function supabaseSession(): Promise<Session | null> {
  const { createServerClient } = await import('@supabase/ssr');
  const jar = await cookies();
  const sb = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: { getAll: () => jar.getAll(), setAll: (list) => { try { list.forEach((c) => jar.set(c.name, c.value, c.options)); } catch { /* read-only in RSC */ } } },
  });
  const { data } = await sb.auth.getUser();          // verifies the JWT with Supabase; never trust getSession() on the server
  return data.user?.email ? { userId: data.user.id, email: data.user.email } : null;
}

export async function getSession(): Promise<Session | null> {
  return authMode() === 'supabase' ? supabaseSession() : localSession();
}

export async function signOut() {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (t && authMode() === 'local') await pool.query(`delete from app.dev_sessions where token_hash = $1`, [sha256(t)]);
  jar.delete(COOKIE);
}

/** Active membership is read from the database on EVERY call. */
export async function getMember(): Promise<Member | null> {
  const s = await getSession();
  if (!s) return null;
  const r = await query<Member>(
    `select id, display_name, role, viewer_scope, email from app.staff_members where user_id = $1 and active and revoked_at is null`, [s.userId]);
  return r[0] ?? null;
}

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
