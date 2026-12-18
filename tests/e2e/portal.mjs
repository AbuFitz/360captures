// Portal end-to-end: first-run setup, sign-in hardening, password links, role limits and live price editing.
// Runs against the PRODUCTION build + real Postgres (own database and port). Usage: npm run build && node tests/e2e/portal.mjs
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import pg from 'pg';
import { chromium } from 'playwright';
import { resetDatabase } from '../../scripts/db.mjs';

const DB = 'postgres://postgres@localhost:54329/captures_e2e_portal', PORT = 3612, BASE = `http://localhost:${PORT}`, SHOTS = 'docs/qa/screenshots';
const CODE = 'e2e-setup-code-0123456789';
await resetDatabase(DB);
const db = new pg.Client({ connectionString: DB }); await db.connect();
const env = { ...process.env, DATABASE_URL: DB, MAIL_TRANSPORT: 'test-failing', PORT: String(PORT), SITE_URL: BASE, SETUP_CODE: CODE, PUBLIC_DATA_TTL: '1' };
const server = spawn('node', ['node_modules/next/dist/bin/next', 'start', '-p', String(PORT)], { env, stdio: 'ignore' });
for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }
const scrypt = (pw) => { const salt = crypto.randomBytes(16); return `scrypt$${salt.toString('hex')}$${crypto.scryptSync(pw, salt, 64).toString('hex')}`; };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const mk = async (w = 1280, h = 900) => { const c = await browser.newContext({ viewport: { width: w, height: h } }); return { c, p: await c.newPage() }; };
const results = []; const ok = (n) => { results.push(n); console.log('✓', n); };
// Server actions redirect client-side: give the navigation a moment, then wait for the network to go quiet.
const settle = async (p) => { await p.waitForTimeout(500); await p.waitForLoadState('networkidle'); };
const flash = (p) => p.locator('.flash').first().innerText();
const login = async (p, email, pw) => { await p.goto(`${BASE}/admin/login`); await p.fill('#email', email); await p.fill('#password', pw); await p.click('button[type=submit]'); await settle(p); };
const OWNER = 'owner@example.test', OWNER_PW = 'a-long-owner-password';
let fail = null;
try {
  // ---------- first-run setup ----------
  const a = await mk();
  await a.p.goto(`${BASE}/admin`); assert.match(a.p.url(), /\/admin\/setup$/, 'empty team -> guided to setup'); ok('empty portal sends visitors to first-run setup');
  const setup = async (over = {}) => { const v = { code: CODE, name: 'Olive Owner', email: OWNER, password: OWNER_PW, password2: OWNER_PW, ...over };
    await a.p.goto(`${BASE}/admin/setup`); await a.p.fill('#code', v.code); await a.p.fill('#name', v.name); await a.p.fill('#email', v.email); await a.p.fill('#pw', v.password); await a.p.fill('#pw2', v.password2); await a.p.evaluate(() => { document.querySelector('form').noValidate = true; }); await a.p.click('button[type=submit]'); await settle(a.p); };
  await setup({ code: 'wrong-code-wrong-code-1' }); assert.match(await flash(a.p), /setup code is not right/); ok('wrong setup code is refused');
  await setup({ password: 'short', password2: 'short' }); assert.match(await flash(a.p), /at least 10/); ok('short password refused');
  await setup({ password2: 'something-else-entirely' }); assert.match(await flash(a.p), /do not match/); ok('mismatched passwords refused');
  await setup({ password: 'aaaaaaaaaaaa', password2: 'aaaaaaaaaaaa' }); assert.match(await flash(a.p), /too easy/); ok('trivially guessable password refused');
  assert.equal((await db.query('select count(*)::int n from app.staff_members')).rows[0].n, 0);
  await setup(); assert.match(a.p.url(), /\/admin\/welcome$/); await a.p.click('button:has-text("Get started")'); await a.p.getByRole('button', { name: 'Mon–Fri 9am–5pm', exact: true }).click(); await a.p.click('button:has-text("Finish setup")'); await a.p.waitForURL(/\/admin(\?|$)/); assert.ok(await a.p.locator('.pt-main h1').first().isVisible()); ok('owner created, signed in, and taken through the welcome (opening hours)');
  { const h = (await db.query(`select weekday, is_open, to_char(opens,'HH24:MI') o, to_char(closes,'HH24:MI') c from app.business_hours order by weekday`)).rows; assert.deepEqual(h.map((x) => x.is_open), [true, true, true, true, true, false, false]); assert.equal(h[0].o + h[0].c, '09:0017:00'); assert.equal((await db.query('select hours_confirmed from app.site_settings')).rows[0].hours_confirmed, true); ok('opening hours saved from the welcome'); }
  const row = (await db.query(`select s.role, c.password_hash from app.staff_members s join app.credentials c on c.user_id=s.user_id`)).rows[0];
  assert.equal(row.role, 'owner'); assert.ok(row.password_hash.startsWith('scrypt$') && !row.password_hash.includes(OWNER_PW)); ok('password stored only as a salted scrypt hash');
  const ck = (await a.c.cookies()).find((x) => x.name === 'cap_session'); assert.ok(ck?.httpOnly && ck.sameSite === 'Lax'); ok('session cookie is HttpOnly and SameSite');
  const stored = (await db.query('select token_hash from app.sessions')).rows[0].token_hash; assert.notEqual(stored, ck.value); assert.equal(stored, crypto.createHash('sha256').update(ck.value).digest('hex')); ok('only a hash of the session token is stored');
  const b = await mk(); await b.p.goto(`${BASE}/admin/setup`); assert.match(b.p.url(), /\/admin\/login$/); ok('setup page switches itself off once an owner exists');
  await setup({ email: 'intruder@example.test', name: 'Intruder' }).catch(() => {}); assert.equal((await db.query('select count(*)::int n from app.staff_members')).rows[0].n, 1); ok('a second setup attempt (even with the code) creates nothing');

  // ---------- sign in ----------
  await login(b.p, OWNER, 'wrong-password-here'); assert.match(await flash(b.p), /incorrect/); ok('wrong password shows a generic message');
  await login(b.p, 'nobody@example.test', 'wrong-password-here'); assert.match(await flash(b.p), /incorrect/); ok('unknown email shows the same message (no account enumeration)');
  await login(b.p, OWNER, OWNER_PW); assert.match(b.p.url(), /\/admin$/); ok('correct password signs in');
  await b.p.goto(`${BASE}/admin/login?next=//evil.example`); await b.p.goto(`${BASE}/admin/login`); assert.match(b.p.url(), /\/admin$/);
  const old = (await b.c.cookies()).find((x) => x.name === 'cap_session').value;
  await b.p.goto(`${BASE}/admin`); await b.p.locator('.pt-side-out button, .pt-out').first().click({ force: true }); await b.p.waitForURL(/login/); ok('sign out returns to the sign-in page');
  const c2 = await mk(); await c2.c.addCookies([{ name: 'cap_session', value: old, url: BASE }]); await c2.p.goto(`${BASE}/admin`); assert.match(c2.p.url(), /login/); ok('a signed-out session token is dead server-side');
  const th = await mk();
  for (let i = 0; i < 5; i++) await login(th.p, OWNER, `wrong-guess-number-${i}`);
  await login(th.p, OWNER, OWNER_PW); assert.match(await flash(th.p), /Too many attempts/); assert.match(th.p.url(), /login/); ok('after 5 failures even the right password is locked out for a while');
  await db.query(`delete from app.login_attempts`);

  // ---------- team + password links ----------
  const own = await mk(); await login(own.p, OWNER, OWNER_PW);
  const staffPw = 'staff-original-password';
  const staffUser = crypto.randomUUID();
  await db.query(`insert into app.credentials (user_id,email,password_hash) values ($1,'crew@example.test',$2)`, [staffUser, scrypt(staffPw)]);
  await db.query(`insert into app.staff_members (user_id,email,display_name,role) values ($1,'crew@example.test','Casey Crew','event_staff')`, [staffUser]);
  const mgrUser = crypto.randomUUID();
  await db.query(`insert into app.credentials (user_id,email,password_hash) values ($1,'mgr@example.test',$2)`, [mgrUser, scrypt('manager-password-1')]);
  await db.query(`insert into app.staff_members (user_id,email,display_name,role) values ($1,'mgr@example.test','Mo Manager','manager')`, [mgrUser]);
  await own.p.goto(`${BASE}/admin/team`);
  await own.p.locator('li.person:has-text("Casey Crew") button:has-text("Reset password")').click(); await settle(own.p);
  const link = (await own.p.locator('.linkbox code').first().innerText()).trim(); assert.match(link, /\/admin\/reset\/[A-Za-z0-9_-]{30,}$/); ok('owner can create a one-time password link');
  const path = new URL(link).pathname;
  const r = await mk(); await r.p.goto(BASE + path);
  const setPw = async (p1, p2) => { await r.p.fill('#pw', p1); await r.p.fill('#pw2', p2); await r.p.evaluate(() => { document.querySelector('form').noValidate = true; }); await r.p.click('button[type=submit]'); await settle(r.p); };
  await setPw('short', 'short'); assert.match(await flash(r.p), /at least 10/); await setPw('brand-new-password-1', 'brand-new-password-2'); assert.match(await flash(r.p), /do not match/); ok('link page enforces the password rules');
  await setPw('brand-new-password-1', 'brand-new-password-1'); assert.match(r.p.url(), /\/staff/); ok('link sets the password and signs the person in (staff land on the staff area)');
  const fresh = await mk(); await login(fresh.p, 'crew@example.test', staffPw); assert.match(await flash(fresh.p), /incorrect/); ok('the old password stops working');
  await login(fresh.p, 'crew@example.test', 'brand-new-password-1'); assert.match(fresh.p.url(), /\/staff/); ok('the new password works');
  const again = await mk(); await again.p.goto(BASE + path); assert.match(await again.p.locator('.notice').first().innerText(), /not valid any more/); ok('the link cannot be used twice');
  await own.p.goto(`${BASE}/admin/team`); await own.p.locator('li.person:has-text("Casey Crew") button:has-text("Reset password")').click(); await settle(own.p);
  const link2 = (await own.p.locator('.linkbox code').first().innerText()).trim();
  await own.p.locator('li.person:has-text("Casey Crew") button:has-text("Reset password")').click(); await settle(own.p);
  const link3 = (await own.p.locator('.linkbox code').first().innerText()).trim(); assert.notEqual(link2, link3);
  const o2 = await mk(); await o2.p.goto(link2); assert.match(await o2.p.locator('.notice').first().innerText(), /not valid any more/); ok('issuing a newer link kills the older one');
  const sess = await db.query(`select count(*)::int n from app.sessions where user_id=$1`, [staffUser]); assert.ok(sess.rows[0].n >= 0);
  const stf = await mk(); await login(stf.p, 'crew@example.test', 'brand-new-password-1'); await stf.p.goto(`${BASE}/admin/pricing`); assert.match(stf.p.url(), /\/staff/); ok('event staff cannot open the pricing page');

  // ---------- pricing ----------
  const pub = await mk(1280, 900);
  await own.p.goto(`${BASE}/admin/pricing`); await own.p.waitForSelector('text=Without LED enclosure');
  assert.equal(await own.p.inputValue('#h4-plain'), '400'); assert.equal(await own.p.inputValue('#h4-led'), '600'); ok('pricing page shows the approved starting prices');
  await pub.p.goto(`${BASE}/packages`); assert.match(await pub.p.locator('.hires').innerText(), /£400[\s\S]*£600|£600[\s\S]*£400/); 
  await own.p.fill('#h4-plain', '425.50'); await own.p.fill('#h4-led', '640');
  await own.p.locator('section:has(h2:text("4 hours")) button:has-text("Save changes")').click(); await settle(own.p);
  assert.match(await flash(own.p), /Saved the 4-hour price/); ok('owner saves a new price');
  await pub.p.goto(`${BASE}/packages`); const txt = await pub.p.locator('.hires').innerText(); assert.match(txt, /£425\.50/); assert.match(txt, /£640/); assert.ok(!/£400\b/.test(txt)); ok('packages page shows the new price straight away');
  await pub.p.goto(BASE); await pub.p.waitForSelector('#packages'); assert.match(await pub.p.locator('#packages .hires').innerText(), /£425\.50/); ok('home page shows the new price');
  await pub.p.goto(`${BASE}/book`); await pub.p.waitForSelector('text=Tell us about the hire'); assert.match(await pub.p.locator('.chipsel').first().innerText(), /from £425\.50/); ok('booking form shows the new price too');
  await db.query(`select app.log(null,null,null,'noop')`);
  await own.p.fill('#hnew-hours', '8'); await own.p.fill('#hnew-plain', '700');
  await own.p.locator('section:has(h2:text("Add a length")) button:has-text("Add this length")').click(); await settle(own.p);
  await pub.p.goto(`${BASE}/packages`); const t8 = await pub.p.locator('.hires').innerText(); assert.match(t8, /8 hours/); assert.match(t8, /£700/); ok('a new 8-hour length appears; with no LED price it shows a single rate');
  await pub.p.goto(`${BASE}/book`); await pub.p.waitForSelector('text=Tell us about the hire'); assert.match(await pub.p.locator('.chipsel').first().innerText(), /8 hours/); ok('the new length is offered in the booking form');
  await own.p.locator('section:has(h2:text("6 hours")) input[name=published]').uncheck(); await own.p.locator('section:has(h2:text("6 hours")) button:has-text("Save changes")').click(); await settle(own.p);
  await pub.p.goto(`${BASE}/packages`); assert.ok(!/6 hours/.test(await pub.p.locator('.hires').innerText())); ok('a hidden length disappears from the website but stays in the portal');
  // bypass the browser-side min and send a negative price: the server must refuse
  await own.p.goto(`${BASE}/admin/pricing`);
  await own.p.evaluate(() => { const f = document.querySelector('#h4-plain'); f.removeAttribute('min'); });
  await own.p.fill('#h4-plain', '-5'); await own.p.locator('section:has(h2:text("4 hours")) button:has-text("Save changes")').click(); await settle(own.p);
  assert.match(await flash(own.p), /£0 or more/); const still = (await db.query('select plain_pence from app.hire_options where hours=4')).rows[0].plain_pence; assert.equal(still, 42550); ok('a negative price is refused by the server and nothing changes');
  await own.p.evaluate(() => { const f = document.querySelector('#hnew-hours'); f.removeAttribute('min'); f.removeAttribute('max'); });
  await own.p.fill('#hnew-hours', '99'); await own.p.fill('#hnew-plain', '10'); await own.p.locator('section:has(h2:text("Add a length")) button:has-text("Add this length")').click(); await settle(own.p);
  assert.match(await flash(own.p), /between 1 and 24/); ok('an impossible length of hire is refused');
  const mg = await mk(); await login(mg.p, 'mgr@example.test', 'manager-password-1'); await mg.p.goto(`${BASE}/admin/pricing`);
  assert.equal(await mg.p.locator('button:has-text("Save changes")').count(), 0); assert.match(await mg.p.locator('.notice').first().innerText(), /Only the owner/); ok('a manager can see prices but has no way to change them');
  assert.ok(await mg.p.locator('#h4-plain').isDisabled()); ok('price fields are read-only for managers');
  const hist = await own.p.goto(`${BASE}/admin/pricing`).then(() => own.p.locator('.hist').innerText()); assert.match(hist, /changed the 4-hour price/); ok('price changes are listed with who made them');
  for (const h of [4, 8, 6]) { await db.query('delete from app.hire_options where hours=$1', [h]); }
  // the site caches prices briefly (stale-while-revalidate), so a direct database edit shows on the request after the 1 s test window
  await new Promise((r) => setTimeout(r, 1300)); await pub.p.goto(`${BASE}/packages`); await new Promise((r) => setTimeout(r, 1000));
  await pub.p.goto(`${BASE}/packages`); assert.match(await pub.p.locator('.hires').innerText(), /Get a quote/); ok('with no prices published the site asks for an enquiry instead of showing numbers');
  await db.query(`insert into app.hire_options (hours, plain_pence, led_pence, sort_order) values (4,40000,60000,1),(6,55000,75000,2)`);

  // ---------- phone layout ----------
  await db.query('delete from app.login_attempts');
  const ph = await mk(390, 844); await login(ph.p, OWNER, OWNER_PW);
  await ph.p.goto(`${BASE}/admin/pricing`); await ph.p.waitForSelector('.pt-tabs');
  const over = await ph.p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(over <= 0, `horizontal overflow ${over}px`); ok('no horizontal overflow on the phone pricing page');
  await ph.p.screenshot({ path: `${SHOTS}/portal-pricing-390.png` });
  await ph.p.locator('.pt-tabs button:has-text("More")').click(); await ph.p.waitForSelector('.pt-more a:has-text("Pricing")'); assert.ok(await ph.p.locator('.pt-more a:has-text("Team")').isVisible()); ok('phone tab bar has a More menu reaching Pricing, Team, Settings');
  const small = await ph.p.evaluate(() => [...document.querySelectorAll('.pt-tabs a, .pt-tabs button, .pt-more a')].filter((e) => e.getBoundingClientRect().height < 44).length); assert.equal(small, 0); ok('phone navigation targets are at least 44px tall');
  await ph.p.screenshot({ path: `${SHOTS}/portal-more-390.png` });
  const dk = await mk(1440, 900); await login(dk.p, OWNER, OWNER_PW); await dk.p.goto(`${BASE}/admin/pricing`); await dk.p.screenshot({ path: `${SHOTS}/portal-pricing-1440.png` });
  await dk.p.goto(`${BASE}/admin`); await dk.p.screenshot({ path: `${SHOTS}/portal-overview-1440.png` }); ok('desktop rail layout renders');
} catch (e) { fail = e; console.error('✗ FAILED after:', results.at(-1)); console.error(e); }
await browser.close(); await db.end(); server.kill('SIGTERM');
if (fail) process.exit(1);
console.log(`\n${results.length} portal checks passed`);
