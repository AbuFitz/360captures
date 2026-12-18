'use server';
import { after } from 'next/server';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import type pg from 'pg';
import { revalidatePath, updateTag } from 'next/cache';
import { bypassSignIn } from '@/lib/test-bypass';
import { beginSession, clientIp, consumePasswordLink, createCredential, credentialByEmail, getSession, isThrottled, passwordProblem, requireManager, requireMember, requireOwner, signIn, signOut, type Member } from '@/lib/auth';
import { AppError, asMember, asStaffRole, pool, toAppError, type Role } from '@/lib/db';
import { localInputToUtc } from '@/lib/format';
import { processOutbox } from '@/lib/outbox';
import { randomToken, sha256 } from '@/lib/tokens';

const s = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const n = (f: FormData, k: string) => (s(f, k) === '' ? null : Number(s(f, k)));
const pence = (f: FormData, k: string) => (s(f, k) === '' ? null : Math.round(Number(s(f, k)) * 100));
const q = (m: string, key: 'ok' | 'error') => `${key}=${encodeURIComponent(m)}`;
const withQ = (path: string, qs: string) => path + (path.includes('?') ? '&' : '?') + qs;

/** Runs the work; redirects back with a flash message. redirect() is called outside try so it is not swallowed. */
async function go(back: string, work: () => Promise<string | { to: string; msg?: string } | void>): Promise<never> {
  let to = back, msg = '', err = '';
  try { const r = await work(); if (typeof r === 'string') msg = r; else if (r) { to = r.to; msg = r.msg ?? ''; } }
  catch (e) { const a = toAppError(e); if (a instanceof AppError) err = a.userMessage; else { console.error('action.failed', (e as Error).message); err = 'Something went wrong. Nothing was changed.'; } }
  if (!err) after(() => processOutbox().catch(() => {}));
  redirect(err ? withQ(back, q(err, 'error')) : msg ? withQ(to, q(msg, 'ok')) : to);
}
const mgr = async () => requireManager();
/** Only ever return to a portal page of ours (never an external or protocol-relative URL). */
const safeBack = (f: FormData, fallback: string) => { const b = String(f.get('back') ?? ''); return /^\/admin(\/[a-z0-9_\-\/]*)?$/i.test(b) ? b : fallback; };
const run = <T,>(m: Member & { userId: string }, roles: Role[], fn: (c: pg.PoolClient) => Promise<T>) => asMember(m.userId, roles, fn);
const MG: Role[] = ['owner', 'manager'];

// ---------- auth ----------
export async function login(f: FormData) {
  const email = s(f, 'email'), pw = String(f.get('password') ?? ''), next = s(f, 'next');
  if (await bypassSignIn()) redirect(next.startsWith('/admin') && !next.startsWith('//') ? next : '/admin');   // TESTING ONLY, see lib/test-bypass.ts
  const res = await signIn(email, pw);
  if (res === 'throttled') redirect('/admin/login?error=' + encodeURIComponent('Too many attempts. Wait 15 minutes and try again.'));
  if (res !== 'ok') redirect('/admin/login?error=' + encodeURIComponent('Email or password is incorrect.'));
  const sess = await getSession();
  const m = sess ? (await pool.query(`select role from app.staff_members where user_id=$1 and active and revoked_at is null`, [sess.userId])).rows[0] : null;
  if (!m) { await signOut(); redirect('/admin/login?error=' + encodeURIComponent('This account has not been invited to the team, or access was revoked.')); }
  redirect(m.role === 'owner' || m.role === 'manager' ? (next.startsWith('/admin') && !next.startsWith('//') ? next : '/admin') : '/staff');
}
export async function logout() { await signOut(); redirect('/admin/login'); }

export async function acceptInvite(f: FormData) {
  const token = s(f, 'token'), email = s(f, 'email'), name = s(f, 'name'), pw = String(f.get('password') ?? '');
  const back = `/admin/invite/${encodeURIComponent(token)}`;
  const bad = passwordProblem(pw); if (bad) redirect(withQ(back, q(bad, 'error')));
  if (name.length < 2) redirect(withQ(back, q('Enter your name.', 'error')));
  if (await isThrottled(email, await clientIp())) redirect(withQ(back, q('Too many attempts. Wait 15 minutes and try again.', 'error')));
  // Validate the invite (and that the email matches) BEFORE creating a credential.
  const inv = (await pool.query(`select email, role, expires_at, accepted_at, revoked_at from app.staff_invites where token_hash=$1`, [sha256(token)])).rows[0];
  if (!inv || inv.revoked_at || inv.accepted_at || inv.expires_at < new Date() || inv.email.toLowerCase() !== email.toLowerCase()) {
    await pool.query(`insert into app.login_attempts (email_lc, ip, ok) values ($1,$2,false)`, [email.toLowerCase(), await clientIp()]);
    redirect(withQ(back, q(!inv ? 'This invitation link is not valid.' : inv.email.toLowerCase() !== email.toLowerCase() ? 'This invitation was issued to a different email address.' : inv.accepted_at ? 'This invitation has already been used.' : inv.revoked_at ? 'This invitation was revoked.' : 'This invitation has expired.', 'error')));
  }
  // An existing credential keeps its password: re-using an invite must never take over an account.
  const existing = await credentialByEmail(email);
  if (existing) redirect(withQ(back, q('That email already has an account. Sign in, or ask the owner for a password link.', 'error')));
  const userId = await createCredential(email, pw);
  let role: Role = 'event_staff', err = '';
  try { await pool.query(`select app.accept_invite($1,$2,$3,$4)`, [userId, email, sha256(token), name]); role = inv.role; }
  catch (e) { const a = toAppError(e); err = a instanceof AppError ? a.userMessage : 'Could not accept the invitation.'; await pool.query(`delete from app.credentials where user_id=$1`, [userId]); }
  if (err) redirect(withQ(back, q(err, 'error')));
  await beginSession(userId);
  redirect(role === 'owner' || role === 'manager' ? '/admin' : '/staff');
}

/** First-run owner setup. Only works while the team is empty AND the SETUP_CODE configured on the server is supplied. */
export async function setupOwner(f: FormData) {
  const back = '/admin/setup';
  const code = String(f.get('code') ?? ''), name = s(f, 'name'), email = s(f, 'email').toLowerCase(), pw = String(f.get('password') ?? ''), pw2 = String(f.get('password2') ?? '');
  const expected = process.env.SETUP_CODE ?? '';
  const ip = await clientIp();
  if (!expected || expected.length < 16) redirect(back);
  if (await isThrottled('setup', ip)) redirect(withQ(back, q('Too many attempts. Wait 15 minutes.', 'error')));
  const a = Buffer.from(code), b = Buffer.from(expected);
  if (a.length !== b.length || !(await import('node:crypto')).timingSafeEqual(a, b)) {
    await pool.query(`insert into app.login_attempts (email_lc, ip, ok) values ('setup',$1,false)`, [ip]);
    redirect(withQ(back, q('That setup code is not right.', 'error')));
  }
  if (name.length < 2) redirect(withQ(back, q('Enter your name.', 'error')));
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) redirect(withQ(back, q('Enter a valid email address.', 'error')));
  if (pw !== pw2) redirect(withQ(back, q('The two passwords do not match.', 'error')));
  const bad = passwordProblem(pw); if (bad) redirect(withQ(back, q(bad, 'error')));
  let userId = '', err = '';
  try {
    userId = await createCredential(email, pw);
    await pool.query(`select app.bootstrap_owner($1,$2,$3)`, [userId, email, name]);
  } catch (e) {
    if (userId) await pool.query(`delete from app.credentials where user_id=$1`, [userId]);
    const x = toAppError(e); err = x instanceof AppError && x.code === 'invalid:already_bootstrapped' ? 'Setup has already been completed. Sign in instead.' : 'Could not complete setup.';
    if (!(x instanceof AppError)) console.error('setup.failed', (e as Error).message);
  }
  if (err) redirect(withQ(back, q(err, 'error')));
  await beginSession(userId);
  redirect('/admin/welcome');
}

/** Sets a new password from a one-time link issued by the owner. */
export async function resetPassword(f: FormData) {
  const token = s(f, 'token'), pw = String(f.get('password') ?? ''), pw2 = String(f.get('password2') ?? '');
  const back = `/admin/reset/${encodeURIComponent(token)}`;
  if (pw !== pw2) redirect(withQ(back, q('The two passwords do not match.', 'error')));
  const bad = passwordProblem(pw); if (bad) redirect(withQ(back, q(bad, 'error')));
  if (await isThrottled('reset', await clientIp())) redirect(withQ(back, q('Too many attempts. Wait 15 minutes.', 'error')));
  const uid = await consumePasswordLink(token, pw);
  if (!uid) { await pool.query(`insert into app.login_attempts (email_lc, ip, ok) values ('reset',$1,false)`, [await clientIp()]); redirect(withQ(back, q('This link is not valid any more. Ask the owner for a new one.', 'error'))); }
  await beginSession(uid);
  const m = (await pool.query(`select role from app.staff_members where user_id=$1 and active and revoked_at is null`, [uid])).rows[0];
  redirect(!m ? '/admin/login?error=' + encodeURIComponent('This account is not an active team member.') : m.role === 'owner' || m.role === 'manager' ? '/admin' : '/staff');
}

// ---------- enquiries ----------
export async function setEnquiryStatus(f: FormData) {
  const id = s(f, 'id'); const m = await mgr();
  await go(`/admin/enquiries/${id}`, async () => { await run(m, MG, (c) => c.query(`select app.set_enquiry_status($1,$2,$3,$4)`, [m.userId, id, s(f, 'status'), n(f, 'version')])); return 'Status updated.'; });
}
export async function updateEnquiry(f: FormData) {
  const id = s(f, 'id'); const m = await mgr();
  await go(`/admin/enquiries/${id}`, async () => { await run(m, MG, (c) => c.query(`select app.update_enquiry($1,$2,$3,$4,$5)`, [m.userId, id, pence(f, 'quote'), s(f, 'assignee') || null, n(f, 'version')])); return 'Saved.'; });
}
export async function addNote(f: FormData) {
  const m = await mgr(); const enq = s(f, 'enquiry_id') || null, bk = s(f, 'booking_id') || null;
  await go(enq ? `/admin/enquiries/${enq}` : `/admin/bookings/${bk}`, async () => { await run(m, MG, (c) => c.query(`select app.add_note($1,$2,$3,$4)`, [m.userId, enq, bk, s(f, 'body')])); return 'Note added.'; });
}

// ---------- bookings ----------
export async function createBooking(f: FormData) {
  const m = await mgr(); const enq = s(f, 'enquiry_id');
  const back = enq ? `/admin/enquiries/${enq}` : '/admin/bookings/new';
  await go(back, async () => {
    const payload: Record<string, unknown> = {
      enquiry_id: enq || undefined, status: s(f, 'status') || 'tentative',
      start_at: localInputToUtc(s(f, 'start')), end_at: localInputToUtc(s(f, 'end')),
      setup_minutes: n(f, 'setup'), teardown_minutes: n(f, 'teardown'), travel_minutes: n(f, 'travel'),
      venue_name: s(f, 'venue_name') || undefined, venue_address: s(f, 'venue_address'), venue_town: s(f, 'venue_town'), venue_postcode: s(f, 'venue_postcode'),
      guest_count: s(f, 'guest_count'), event_type: s(f, 'event_type') || undefined, package_id: s(f, 'package_id') || undefined,
      quote_pence: pence(f, 'quote'), staff_instructions: s(f, 'staff_instructions'),
    };
    if (!enq) payload.contact = { name: s(f, 'name'), email: s(f, 'email'), phone: s(f, 'phone') };
    for (const k of Object.keys(payload)) if (payload[k] === null) delete payload[k];
    const r = await run(m, MG, (c) => c.query(`select app.create_booking($1,$2::jsonb) as r`, [m.userId, JSON.stringify(payload)]));
    return { to: `/admin/bookings/${r.rows[0].r.id}`, msg: payload.status === 'confirmed' ? 'Booking confirmed.' : 'Tentative hold created.' };
  });
}
export async function bookingAction(f: FormData) {
  const m = await mgr(); const id = s(f, 'id'); const op = s(f, 'op'); const v = n(f, 'version');
  await go(`/admin/bookings/${id}`, async () => {
    await run(m, MG, async (c) => {
      if (op === 'confirm') await c.query(`select app.confirm_booking($1,$2,$3)`, [m.userId, id, v]);
      else if (op === 'cancel') await c.query(`select app.cancel_booking($1,$2,$3,$4)`, [m.userId, id, s(f, 'reason'), v]);
      else if (op === 'complete') await c.query(`select app.complete_booking($1,$2,$3)`, [m.userId, id, v]);
      else if (op === 'reschedule') await c.query(`select app.reschedule_booking($1,$2,$3,$4,$5)`, [m.userId, id, localInputToUtc(s(f, 'start')), localInputToUtc(s(f, 'end')), v]);
      else if (op === 'details') await c.query(`select app.update_booking_details($1,$2,$3::jsonb,$4)`, [m.userId, id, JSON.stringify({
        venue_name: s(f, 'venue_name'), venue_address: s(f, 'venue_address'), venue_town: s(f, 'venue_town'), venue_postcode: s(f, 'venue_postcode'), guest_count: s(f, 'guest_count'),
        quote_pence: pence(f, 'quote'), staff_instructions: s(f, 'staff_instructions'),
        arrival_at: s(f, 'arrival') ? localInputToUtc(s(f, 'arrival')) : '' }), v]);
      else throw new Error('unknown op');
    });
    return { confirm: 'Booking confirmed.', cancel: 'Booking cancelled and the slot released.', complete: 'Marked completed.', reschedule: 'Rescheduled.', details: 'Saved.' }[op];
  });
}
export async function assignStaff(f: FormData) {
  const m = await mgr(); const id = s(f, 'booking_id');
  await go(`/admin/bookings/${id}`, async () => { await run(m, MG, (c) => c.query(`select app.assign_staff($1,$2,$3,$4)`, [m.userId, id, s(f, 'staff_id'), s(f, 'role') || 'crew'])); return 'Staff assigned.'; });
}
export async function unassignStaff(f: FormData) {
  const m = await mgr(); const id = s(f, 'booking_id');
  await go(`/admin/bookings/${id}`, async () => { await run(m, MG, (c) => c.query(`select app.unassign_staff($1,$2,$3)`, [m.userId, id, s(f, 'staff_id')])); return 'Removed from event.'; });
}
export async function addTask(f: FormData) {
  const m = await mgr(); const id = s(f, 'booking_id');
  await go(`/admin/bookings/${id}`, async () => { await run(m, MG, (c) => c.query(`select app.add_task($1,$2,$3,$4)`, [m.userId, id, s(f, 'title'), f.get('staff_visible') === 'on'])); return 'Checklist item added.'; });
}

// ---------- availability / settings / packages ----------
export async function createBlock(f: FormData) {
  const m = await mgr();
  await go(safeBack(f, '/admin/settings'), async () => { await run(m, MG, (c) => c.query(`select app.create_resource_block($1,$2,$3,$4,$5,$6)`, [m.userId, s(f, 'resource_id'), localInputToUtc(s(f, 'start')), localInputToUtc(s(f, 'end')), s(f, 'kind'), s(f, 'note')])); return 'Block created.'; });
}
export async function releaseBlock(f: FormData) {
  const m = await mgr();
  await go(safeBack(f, '/admin/settings'), async () => { await run(m, MG, (c) => c.query(`select app.release_resource_block($1,$2)`, [m.userId, s(f, 'id')])); return 'Block released.'; });
}
export async function saveSettings(f: FormData) {
  const m = await requireOwner();
  await go('/admin/settings', async () => {
    await run(m, ['owner'], (c) => c.query(`update app.site_settings set setup_minutes=$1, teardown_minutes=$2, travel_minutes=$3, hold_hours=$4, notification_recipients=$5, feed_include_venue=$6, updated_at=now()`,
      [n(f, 'setup'), n(f, 'teardown'), n(f, 'travel'), n(f, 'hold_hours'), s(f, 'recipients').split(/[\s,;]+/).filter(Boolean), f.get('feed_venue') === 'on']));
    return 'Settings saved.';
  });
}
const hoursFromForm = (f: FormData) => Array.from({ length: 7 }, (_, i) => {
  const is_open = f.get(`h${i}_open`) === 'on', opens = s(f, `h${i}_from`), closes = s(f, `h${i}_to`);
  if (!/^\d\d:\d\d$/.test(opens) || !/^\d\d:\d\d$/.test(closes) || (is_open && closes <= opens)) throw new AppError('invalid:hours_range');
  return { i, is_open, opens, closes };
});
const writeHours = async (c: pg.PoolClient, rows: ReturnType<typeof hoursFromForm>) => {
  for (const r of rows) await c.query(`update app.business_hours set is_open=$2, opens=$3, closes=$4 where weekday=$1`, [r.i, r.is_open, r.opens, r.closes]);
  await c.query(`update app.site_settings set hours_confirmed=true, updated_at=now()`);
};
export async function saveBusinessHours(f: FormData) {
  const m = await requireOwner();
  await go('/admin/settings', async () => { const rows = hoursFromForm(f); await run(m, ['owner'], (c) => writeHours(c, rows)); return 'Opening hours saved.'; });
}
/** Finishes the first-run welcome: saves the opening hours. Setup, pack-down and travel times keep their defaults and live in Settings. */
export async function completeSetup(f: FormData) {
  const m = await requireOwner();
  await go('/admin/welcome', async () => {
    const rows = hoursFromForm(f);
    await run(m, ['owner'], (c) => writeHours(c, rows));
    return { to: '/admin', msg: 'You are all set. Opening hours saved.' };
  });
}
export async function saveHireOption(f: FormData) {
  const m = await requireOwner();
  await go('/admin/pricing', async () => {
    const hours = Number(s(f, 'hours')), plain = pence(f, 'plain'), led = pence(f, 'led');
    if (!Number.isInteger(hours) || hours < 1 || hours > 24) throw new AppError('invalid:hours');
    if (plain == null || !Number.isFinite(plain) || plain < 0) throw new AppError('invalid:price');
    if (led != null && (!Number.isFinite(led) || led < 0)) throw new AppError('invalid:price');
    await run(m, ['owner'], (c) => c.query(`select app.save_hire_option($1,$2,$3,$4,$5,$6)`, [m.userId, hours, plain, led, f.get('published') === 'on', n(f, 'sort') ?? hours]));
    revalidatePath('/', 'layout'); updateTag('site-data');
    return `Saved the ${hours}-hour price. The website updates within a minute.`;
  });
}
export async function deleteHireOption(f: FormData) {
  const m = await requireOwner();
  await go('/admin/pricing', async () => {
    await run(m, ['owner'], (c) => c.query(`select app.delete_hire_option($1,$2)`, [m.userId, n(f, 'hours')]));
    revalidatePath('/', 'layout'); updateTag('site-data');
    return 'Price removed from the website.';
  });
}

// ---------- team & feeds ----------
async function baseUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '');
  const h = await headers(); const host = h.get('host') ?? 'localhost';
  return `${h.get('x-forwarded-proto') ?? (/^(localhost|127\.)/.test(host) ? 'http' : 'https')}://${host}`;
}
async function flash(name: string, value: string) { (await cookies()).set(name, value, { httpOnly: true, sameSite: 'strict', path: '/admin', maxAge: 90 }); }
export async function createInvite(f: FormData) {
  const m = await requireOwner();
  await go('/admin/team', async () => {
    const token = randomToken();
    await run(m, ['owner'], (c) => c.query(`select app.create_invite($1,$2,$3,$4,now() + interval '3 days')`, [m.userId, s(f, 'email'), s(f, 'role'), sha256(token)]));
    await flash('flash_link', `${await baseUrl()}/admin/invite/${token}`);
    return 'Invitation created. Copy the link below — it is shown once and expires in 3 days. No email has been sent.';
  });
}
export async function teamAction(f: FormData) {
  const m = await requireOwner(); const op = s(f, 'op'); let pwLink = '';
  await go('/admin/team', async () => {
    await run(m, ['owner'], async (c) => {
      if (op === 'revoke_invite') await c.query(`select app.revoke_invite($1,$2)`, [m.userId, s(f, 'id')]);
      else if (op === 'role') await c.query(`select app.set_member_role($1,$2,$3)`, [m.userId, s(f, 'id'), s(f, 'role')]);
      else if (op === 'revoke') await c.query(`select app.revoke_member($1,$2)`, [m.userId, s(f, 'id')]);
      else if (op === 'password_link') {
        const token = randomToken();
        await c.query(`select app.issue_password_link($1,$2,$3,now() + interval '24 hours')`, [m.userId, s(f, 'id'), sha256(token)]);
        pwLink = `${await baseUrl()}/admin/reset/${token}`;
      }
    });
    if (pwLink) { await flash('flash_link', pwLink); return 'Password link created. Copy it below — it works once, expires in 24 hours and replaces any earlier link. Nothing has been emailed.'; }
    return 'Team updated.';
  });
}
export async function createFeed(f: FormData) {
  const m = await requireMember(['owner', 'manager', 'event_staff', 'viewer'], { login: '/admin/login' });
  const back = m.role === 'owner' || m.role === 'manager' ? '/admin/team' : '/staff/profile';
  await go(back, async () => {
    const token = randomToken(24);
    await asMember(m.userId, ['owner', 'manager', 'event_staff', 'viewer'], (c) => c.query(`select app.create_feed_token($1,$2,null,$3,$4)`, [m.userId, s(f, 'scope') || 'staff', s(f, 'label'), sha256(token)]));
    await flash('flash_link', `${await baseUrl()}/calendar/${token}.ics`);
    return 'Calendar feed created. Copy the link below — it is shown once. Anyone with the link can see these events, so revoke it if shared by mistake.';
  });
}
export async function revokeFeed(f: FormData) {
  const m = await requireMember(['owner', 'manager', 'event_staff', 'viewer']);
  await go(m.role === 'owner' || m.role === 'manager' ? '/admin/team' : '/staff/profile', async () => { await asMember(m.userId, ['owner', 'manager', 'event_staff', 'viewer'], (c) => c.query(`select app.revoke_feed_token($1,$2)`, [m.userId, s(f, 'id')])); return 'Feed revoked.'; });
}
export async function runOutbox() {
  await requireManager();
  await go('/admin/settings', async () => {
    const r = await processOutbox();
    return r.note ? r.note : `Processed ${r.processed}: ${r.sent} sent, ${r.failed} failed (will retry with backoff).`;
  });
}

// ---------- staff workspace ----------
export async function staffAcknowledge(f: FormData) {
  const m = await requireMember(['owner', 'manager', 'event_staff'], { login: '/admin/login' }); const id = s(f, 'booking_id');
  await go(`/staff/events/${id}`, async () => { await asStaffRole(m.userId, (c) => c.query(`select app.staff_acknowledge($1,$2,$3)`, [m.userId, id, s(f, 'status')])); return s(f, 'status') === 'acknowledged' ? 'Thanks — acknowledged.' : 'You have declined this event.'; });
}
export async function staffTask(f: FormData) {
  const m = await requireMember(['owner', 'manager', 'event_staff'], { login: '/admin/login' }); const id = s(f, 'booking_id');
  await go(`/staff/events/${id}`, async () => { await asStaffRole(m.userId, (c) => c.query(`select app.staff_set_task($1,$2,$3)`, [m.userId, s(f, 'task_id'), f.get('done') === 'on'])); });
}
export async function staffLeave(f: FormData) {
  const m = await requireMember(['event_staff'], { login: '/admin/login' });
  await go('/staff/profile', async () => { await asMember(m.userId, ['event_staff'], (c) => c.query(`select app.add_staff_block($1,$2,$3,$4,$5,$6)`, [m.userId, m.id, localInputToUtc(s(f, 'start')), localInputToUtc(s(f, 'end')), s(f, 'kind'), s(f, 'note')])); return 'Unavailability added.'; });
}
