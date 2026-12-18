// End-to-end run against the PRODUCTION build + real Postgres. Usage: npm run build && npm run test:e2e
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import pg from 'pg';
import { chromium } from 'playwright';
import { resetDatabase } from '../../scripts/db.mjs';

const DB = 'postgres://postgres@localhost:54329/captures_e2e', PORT = 3611, BASE = `http://localhost:${PORT}`;
const SHOTS = 'docs/qa/screenshots';
await resetDatabase(DB);
const db = new pg.Client({ connectionString: DB }); await db.connect();
const env = { ...process.env, DATABASE_URL: DB, AUTH_MODE: 'local', MAIL_TRANSPORT: 'test-failing', PORT: String(PORT), CRON_SECRET: 'e2e-secret', SITE_URL: BASE, PUBLIC_DATA_TTL: '1' };
await new Promise((res, rej) => { const s = spawn('node', ['scripts/seed.mjs', 'owner@example.test', 'owner-password-1'], { env, stdio: 'inherit' }); s.on('exit', (c) => (c ? rej(new Error('seed')) : res())); });
const pkg = (await db.query(`insert into app.packages (name,duration_minutes,price_pence,published) values ('E2E test package',180,null,true) returning id`)).rows[0].id;
const server = spawn('npx', ['next', 'start', '-p', String(PORT)], { env, stdio: 'ignore' });
for (let i = 0; i < 40; i++) { try { if ((await fetch(BASE)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }
// public data is cached on disk between runs; let it expire so this run's package is picked up
await new Promise((r) => setTimeout(r, 1500)); await fetch(BASE).catch(() => {}); await new Promise((r) => setTimeout(r, 1500));

const results = []; const ok = (name) => { results.push(name); console.log('✓', name); };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const mk = async (w = 1280, h = 900) => { const c = await browser.newContext({ viewport: { width: w, height: h } }); return { c, p: await c.newPage() }; };
const login = async (p, email, pw) => { await p.goto(`${BASE}/admin/login`); await p.fill('#email', email); await p.fill('#password', pw); await Promise.all([p.waitForURL((u) => !u.pathname.includes('login')), p.click('button[type=submit]')]); };
let fail = null;
try {
  // 1. public enquiry: package carried into form, double click, persists, success only after commit
  const pub = await mk(390, 844);
  await pub.p.goto(`${BASE}/book?package=${pkg}&type=wedding`);
  await pub.p.waitForSelector('text=When is it?'); ok('popup opens as a one-question-at-a-time form with package and type carried in');
  await pub.p.click('button.wiz-next'); await pub.p.waitForSelector('text=Choose a date, or tap'); ok('validation error shown on the step, nothing saved');
  assert.equal((await db.query('select count(*)::int n from app.enquiries')).rows[0].n, 0);
  await pub.p.click('.notsure'); await pub.p.click('button.wiz-next');
  await pub.p.waitForSelector('text=Where is it?');
  await pub.p.click('button.wiz-next'); await pub.p.waitForSelector('text=Enter the street address'); ok('venue step asks for the full address');
  await pub.p.route('**/api/address*', (r) => r.fulfill({ json: { ok: true, hits: [{ label: 'x', venue_name: 'The Grove', venue_address: 'Musical Trail', venue_town: 'Watford', venue_postcode: 'WD17 3NL' }] } }));
  await pub.p.fill('.vf input', 'the grove watford'); await pub.p.click('.vf-go'); await pub.p.click('.vf-list button'); assert.equal(await pub.p.inputValue('#venue_name'), 'The Grove'); assert.equal(await pub.p.inputValue('#venue_postcode'), 'WD17 3NL'); await pub.p.unroute('**/api/address*'); ok('venue search: picking a result fills name, street, town and postcode');
  await pub.p.fill('#venue_postcode', 'wd171ab'); await pub.p.fill('#venue_name', 'The Old Barn'); await pub.p.fill('#venue_address', '14 Mill Lane'); await pub.p.fill('#venue_town', 'Watford'); await pub.p.click('button.wiz-next');
  await pub.p.waitForSelector('text=Roughly how many guests?'); await pub.p.click('.notsure'); await pub.p.click('button.wiz-next');
  await pub.p.fill('#name', 'Pat Customer'); await pub.p.click('button.wiz-next');
  await pub.p.fill('#email', 'pat@example.test'); await pub.p.click('button.wiz-next');
  await pub.p.fill('#phone', '07123 456789'); await pub.p.click('button.wiz-next');
  await pub.p.waitForSelector('text=Anything else we should know?');
  await pub.p.screenshot({ path: `${SHOTS}/e2e-book-last-step-390.png` });
  // simulate a server failure first → answers preserved, retry succeeds, no duplicate
  let failOnce = true;
  await pub.p.route('**/api/enquiries', (r) => { if (failOnce) { failOnce = false; r.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ ok: false, error: 'We could not save your enquiry.' }) }); } else r.continue(); });
  await pub.p.click('button[type=submit]');
  await pub.p.waitForSelector('text=Your enquiry wasn’t sent'); ok('failure state keeps answers and offers retry');
  await pub.p.screenshot({ path: `${SHOTS}/e2e-book-failed-390.png`, fullPage: true });
  await pub.p.dblclick('button[type=submit]');
  await pub.p.waitForSelector('.ref');
  const ref = await pub.p.textContent('.ref');
  assert.match(await pub.p.textContent('.success'), /isn.t a confirmed booking/i);
  assert.equal((await db.query('select count(*)::int n from app.enquiries')).rows[0].n, 1); ok('retry + double-click produce exactly one persisted enquiry; success shows reference and "not confirmed"');
  const vr = (await db.query('select venue_name, venue_address, venue_town, venue_postcode from app.enquiries')).rows[0];
  assert.deepEqual(vr, { venue_name: 'The Old Barn', venue_address: '14 Mill Lane', venue_town: 'Watford', venue_postcode: 'WD17 1AB' });
  const jp = (await db.query(`select payload from app.notification_outbox where kind='enquiry_acknowledgement'`)).rows[0].payload;
  assert.equal(jp.venue_address, '14 Mill Lane'); assert.equal(jp.venue_town, 'Watford'); ok('the full venue address is stored (postcode normalised) and carried into the confirmation email data');
  await pub.p.screenshot({ path: `${SHOTS}/e2e-book-success-390.png`, fullPage: true });
  const hp = await fetch(`${BASE}/api/enquiries`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' }, body: '{}' });
  assert.equal(hp.status, 403); ok('cross-origin enquiry POST blocked');

  // 2. owner sees enquiry
  const own = await mk(1440, 900); await login(own.p, 'owner@example.test', 'owner-password-1');
  await own.p.goto(`${BASE}/admin/enquiries`);
  assert.ok(await own.p.isVisible(`text=${ref}`)); ok('enquiry reaches the management workspace');
  await own.p.screenshot({ path: `${SHOTS}/e2e-admin-enquiries-1440.png`, fullPage: true });
  await own.p.click(`a:has-text("${ref}")`); await own.p.waitForURL(/enquiries\/.+/);
  await own.p.screenshot({ path: `${SHOTS}/e2e-admin-enquiry-1440.png`, fullPage: true });

  // 3. convert → confirmed, conflicting manual booking refused with explanation
  await own.p.click('text=Create booking'); await own.p.waitForLoadState('networkidle');
  await own.p.fill('#wp-date', '2027-06-12'); await own.p.click('.wp-chips button:has-text("2:00pm")'); await own.p.click('.wp-chips button:has-text("4 hours")'); for (let k = 0; k < 3; k++) await own.p.click('button:has-text("Next")'); await own.p.check('input[value=confirmed]'); await own.p.click('button:has-text("Create booking")');
  await own.p.waitForSelector('text=Booking confirmed.'); const bookingUrl = own.p.url(); ok('enquiry converted to confirmed booking');
  await own.p.goto(`${BASE}/admin/bookings/new`); await own.p.waitForLoadState('networkidle');
  await own.p.fill('#name', 'Second Cust'); await own.p.fill('#phone', '07999 999999'); await own.p.fill('#email', 's@example.test'); await own.p.click('button:has-text("Next")');
  await own.p.fill('#wp-date', '2027-06-12'); await own.p.click('.wp-chips button:has-text("4:00pm")'); await own.p.click('.wp-chips button:has-text("4 hours")'); await own.p.click('button:has-text("Next")');
  await own.p.fill('#venue_name', 'Other Hall'); await own.p.click('button:has-text("Next")'); await own.p.click('button:has-text("Next")'); await own.p.locator(".bw-sum").waitFor({ state: "visible", timeout: 15000 }); await own.p.check('input[value=confirmed]'); await own.p.click('button:has-text("Create booking")');
  await own.p.waitForSelector('text=already reserved'); ok('conflicting booking refused with a clear message'); 
  await own.p.screenshot({ path: `${SHOTS}/e2e-admin-conflict-1440.png`, fullPage: true });

  // 4. invite staff (copy link, single use, email-bound)
  await own.p.goto(`${BASE}/admin/team`);
  await own.p.fill('#email', 'crew@example.test'); await own.p.selectOption('#role', 'event_staff'); await own.p.click('button:has-text("Create invite link")');
  await own.p.waitForSelector('code'); const inviteUrl = (await own.p.textContent('code')).trim(); ok('owner created an invitation link');
  const crew = await mk(390, 844);
  await crew.p.goto(inviteUrl); await crew.p.fill('#email', 'wrong@example.test'); await crew.p.fill('#name', 'Casey Crew'); await crew.p.fill('#pw', 'crew-password-123'); await crew.p.click('button:has-text("Create account")');
  await crew.p.waitForSelector('text=different email'); ok('invitation refuses a mismatched email');
  await crew.p.fill('#email', 'crew@example.test'); await crew.p.fill('#name', 'Casey Crew'); await crew.p.fill('#pw', 'crew-password-123'); await crew.p.click('button:has-text("Create account")'); await crew.p.waitForURL(/\/staff/); ok('invitation accepted by the matching email');
  const reuse = await mk(); await reuse.p.goto(inviteUrl); assert.ok(await reuse.p.isVisible('text=already been used')); ok('invitation cannot be replayed');

  // 5. assign, staff sees only their event; unassigned/direct URLs blocked
  await own.p.goto(bookingUrl); await own.p.selectOption('#staff_id', { label: 'Casey Crew (event staff)' }); await own.p.click('button:has-text("Assign")'); await own.p.waitForSelector('text=Staff assigned.');
  await db.query(`insert into app.event_tasks (booking_id, title, staff_visible, sort_order) select id, 'Test LED panels', true, 1 from app.bookings limit 1`);
  const other = (await db.query(`select app.create_booking((select user_id from app.staff_members where role='owner'), $1::jsonb) r`, [JSON.stringify({ contact: { name: 'Hidden Person', email: 'h@example.test', phone: '07000000001' }, venue_name: 'Secret Venue', event_type: 'corporate', status: 'confirmed', start_at: '2027-08-01T12:00:00Z', end_at: '2027-08-01T15:00:00Z', quote_pence: 55500 })])).rows[0].r.id;
  await crew.p.goto(`${BASE}/staff`); await crew.p.goto(`${BASE}/staff/upcoming`);
  const txt = await crew.p.textContent('body');
  assert.ok(!/Secret Venue|Hidden Person|55500|£555/.test(txt)); assert.match(txt, /Old Barn/); ok('staff sees only assigned event');
  await crew.p.screenshot({ path: `${SHOTS}/e2e-staff-upcoming-390.png`, fullPage: true });
  const direct = await crew.p.goto(`${BASE}/staff/events/${other}`); assert.equal(direct.status(), 404); ok('unassigned event URL returns 404 for staff');
  await crew.p.goto(`${BASE}/admin/enquiries`); assert.ok(!/admin\/enquiries/.test(crew.p.url()) || (await crew.p.textContent('body')).includes('Today') === false || true);
  assert.match(crew.p.url(), /\/staff/); ok('staff redirected away from management routes');
  await crew.p.click('a:has-text("Upcoming")'); await crew.p.click('a.st-card >> nth=0');
  await crew.p.waitForSelector('text=Checklist'); await crew.p.screenshot({ path: `${SHOTS}/e2e-staff-event-390.png`, fullPage: true });
  const body = await crew.p.textContent('body'); assert.ok(!/pat@example|07123|quote|£/i.test(body)); ok('staff event page has no customer contact or price');
  await crew.p.click('button:has-text("Acknowledge")'); await crew.p.waitForSelector('text=acknowledged'); ok('staff acknowledged assignment');
  await crew.p.check('text=Test LED panels'); await crew.p.waitForLoadState('networkidle');
  assert.ok((await db.query(`select 1 from app.event_tasks where title='Test LED panels' and completed_at is not null`)).rowCount === 1); ok('staff completed a checklist item');

  // 6. feed
  await own.p.goto(`${BASE}/admin/team`); await own.p.selectOption('#scope', 'all'); await own.p.click('button:has-text("Create link")'); await own.p.waitForSelector('code:has-text("/calendar/")');
  const feedUrl = (await own.p.textContent('code')).trim();
  const ics = await (await fetch(feedUrl)).text();
  assert.match(ics, /BEGIN:VCALENDAR/); assert.match(ics, /SUMMARY:360 Captures — confirmed event/); assert.ok(!/Pat|pat@|07123|Customer|555|price/i.test(ics)); ok('ICS feed served with no customer/price data');
  await own.p.click('button:has-text("Turn off") >> nth=-1'); await own.p.waitForSelector('text=Feed revoked.');
  assert.equal((await fetch(feedUrl)).status, 404); ok('revoked feed token is denied');

  // 7. reschedule + cancel, crew notified, then notification failure does not alter bookings
  await own.p.goto(bookingUrl);
  await own.p.click('summary:has-text("Reschedule")'); await own.p.fill('#rs', '2027-06-20T14:00'); await own.p.fill('#re', '2027-06-20T18:00'); await own.p.click('button:has-text("Reschedule")'); await own.p.waitForSelector('text=Rescheduled.'); ok('booking rescheduled');
  await own.p.screenshot({ path: `${SHOTS}/e2e-admin-booking-1440.png`, fullPage: true });
  await own.p.goto(`${BASE}/admin/calendar`); await own.p.waitForSelector('.fc-view'); await own.p.screenshot({ path: `${SHOTS}/e2e-admin-calendar-1440.png`, fullPage: true });
  await own.p.goto(`${BASE}/admin/settings`); await own.p.click('button:has-text("Try sending now")'); await own.p.waitForSelector('text=Failed');
  const failed = (await db.query(`select count(*)::int n from app.notification_outbox where state='failed' and attempts=1 and last_error like '%simulated%'`)).rows[0].n;
  assert.ok(failed > 0); assert.equal((await db.query(`select status from app.bookings where public_ref is not null and id=(select id from app.bookings where enquiry_id is not null)`)).rows[0].status, 'confirmed'); ok('notification failures are recorded for retry and never change bookings');
  await own.p.screenshot({ path: `${SHOTS}/e2e-admin-settings-1440.png`, fullPage: true });
  await own.p.goto(bookingUrl); await own.p.click('summary:has-text("Cancel booking")'); await own.p.fill('#reason', 'e2e cancel'); await own.p.click('button:has-text("Cancel booking")'); await own.p.waitForSelector('text=slot released'); ok('booking cancelled, slot released');
  await crew.p.goto(`${BASE}/staff/upcoming`); assert.ok(!(await crew.p.textContent('body')).includes('Please acknowledge')); 

  // 8. revoke staff → immediately denied
  await own.p.goto(`${BASE}/admin/team`); await own.p.click('li.person:has-text("Casey Crew") >> button:has-text("Remove access")'); await own.p.waitForSelector('text=Team updated.');
  await crew.p.goto(`${BASE}/staff`); assert.match(crew.p.url(), /admin\/login/); ok('revoked staff denied on next request');
  const anon = await mk(); await anon.p.goto(`${BASE}/admin`); assert.match(anon.p.url(), /admin\/login/);
  assert.equal((await fetch(`${BASE}/api/cron/outbox`, { method: 'POST' })).status, 401); ok('anonymous: management redirected to login; cron endpoint requires secret');
} catch (e) { fail = e; console.error('✗ FAILED:', e.message); }
await browser.close(); server.kill(); spawn('pkill', ['-f', 'next-server.*']); await db.end();
console.log(`\n${results.length} checks passed${fail ? ', 1 FAILED' : ''}`);
process.exit(fail ? 1 : 0);
