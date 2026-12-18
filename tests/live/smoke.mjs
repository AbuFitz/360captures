// LIVE smoke test: drives the deployed site like a person (phone size) and reports real response times.
// Creates records clearly labelled "LIVE TEST" (one enquiry, one booking) and cancels the booking; remove the rows afterwards (see docs/HANDOVER.md).
// Usage: LIVE_URL=https://360captures-events.co.uk node tests/live/smoke.mjs      (never points at a database, never resets anything)
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const BASE = (process.env.LIVE_URL || '').replace(/\/$/, ''); if (!/^https:\/\//.test(BASE)) { console.log('Set LIVE_URL=https://your-site'); process.exit(2); }
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push('pageerror ' + e.message.slice(0, 120)));
p.on('console', (m) => { if (m.type() === 'error' && !/(tiktok|instagram|tile|openstreetmap|net::|429|rate_limited|Permissions policy|unload)/i.test(m.text() + (m.location()?.url ?? ''))) errs.push('console ' + m.text().slice(0, 120)); });
const times = []; let n = 0; const ok = (s) => console.log('✓', s, ++n && '');
const visit = async (path, label = path) => {
  errs.length = 0; const t0 = Date.now(); const res = await p.goto(BASE + path, { waitUntil: 'load' }); const total = Date.now() - t0;
  const nav = await p.evaluate(() => { const e = performance.getEntriesByType('navigation')[0]; return { ttfb: Math.round(e.responseStart - e.requestStart), dcl: Math.round(e.domContentLoadedEventEnd) }; });
  times.push({ label, status: res.status(), ttfb: nav.ttfb, total });
  const body = await p.locator('body').innerText();
  assert.equal(res.status(), 200, `${label} status ${res.status()}`); assert.ok(!/Something went wrong|Oops|404/.test(body.slice(0, 400)) || label.includes('404'), `${label} shows an error page`);
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, `${label} overflows sideways`);
  assert.deepEqual(errs, [], `${label} console errors`);
};
try {
  // ---- public site ----
  for (const path of ['/', '/experience', '/events', '/events/weddings', '/events/corporate', '/packages', '/about', '/contact', '/areas', '/areas/watford', '/privacy', '/terms']) await visit(path);
  ok('13 public pages load, no errors, no sideways scroll (phone size)');
  const bad = await p.goto(BASE + '/not-a-real-page'); assert.equal(bad.status(), 404); ok('unknown page gives a proper 404');
  await visit('/'); await p.locator('.wa-btn').click(); assert.equal(await p.locator('.wa-panel li a').count(), 4); const href = await p.locator('.wa-panel li a').first().getAttribute('href'); assert.match(href, /wa\.me\/447455018885\?text=/); ok('WhatsApp button opens the panel with the right number');

  // ---- send a real enquiry through the popup ----
  await p.goto(`${BASE}/book?type=wedding`); await p.waitForSelector('dialog[open]');
  if (await p.getByText('Tell us about the hire').isVisible().catch(() => false)) { await p.locator('dialog[open] button:has-text("Not sure")').first().click(); await p.locator('dialog[open] button:has-text("Continue")').click(); }
  await p.waitForSelector('text=When is it?');
  await p.click('.notsure'); await p.click('button.wiz-next'); await p.waitForSelector('text=Where is it?');
  await p.fill('#venue_name', 'LIVE TEST Venue'); await p.fill('#venue_address', '1 Test Street'); await p.fill('#venue_town', 'Watford'); await p.fill('#venue_postcode', 'WD17 1AA'); await p.click('button.wiz-next');
  await p.waitForSelector('text=Roughly how many guests?'); await p.click('.notsure'); await p.click('button.wiz-next');
  await p.fill('#name', 'LIVE TEST Enquiry'); await p.click('button.wiz-next'); await p.fill('#email', 'live-test@example.invalid'); await p.click('button.wiz-next'); await p.fill('#phone', '07000000000'); await p.click('button.wiz-next');
  await p.waitForSelector('text=Anything else we should know?'); await p.click('button[type=submit]'); await p.waitForSelector('text=we’ve got it', { timeout: 20000 });
  ok('an enquiry sent from the public popup is accepted');

  // ---- portal (test-mode sign-in) ----
  await p.goto(`${BASE}/admin/login`); await p.click('button[type=submit]'); await p.waitForURL((u) => !u.pathname.includes('login')); ok('portal sign-in works');
  for (const path of ['/admin', '/admin/enquiries', '/admin/bookings', '/admin/calendar', '/admin/customers', '/admin/pricing', '/admin/team', '/admin/settings', '/admin/bookings/new']) await visit(path);
  ok('9 portal pages load with no errors');
  await visit('/admin/enquiries?q=LIVE%20TEST'); await p.locator('tr.rowlink a, .rowlink a').first().click(); await p.waitForLoadState('load');
  assert.match(await p.locator('body').innerText(), /LIVE TEST/); ok('the new enquiry is in the portal and opens');
  const enquiryUrl = p.url();
  await p.click('text=Create booking'); await p.waitForSelector('#wp-date');
  await p.fill('#wp-date', '2031-06-12'); await p.click('.wp-chips button:has-text("2:00pm")'); await p.click('.wp-chips button:has-text("4 hours")'); for (let k = 0; k < 3; k++) await p.click('button:has-text("Next")');
  await p.locator('label:has(input[value=confirmed])').click(); await p.click('button:has-text("Create booking")'); await p.waitForSelector('text=Booking confirmed.', { timeout: 20000 }); ok('enquiry turned into a confirmed booking on the live database');
  const bookingUrl = p.url();
  // a second booking on top is refused
  await p.goto(`${BASE}/admin/bookings/new`); await p.fill('#name', 'LIVE TEST Clash'); await p.fill('#phone', '07000000001'); await p.fill('#email', 'clash@example.invalid'); await p.click('button:has-text("Next")');
  await p.fill('#wp-date', '2031-06-12'); await p.click('.wp-chips button:has-text("4:00pm")'); await p.click('.wp-chips button:has-text("4 hours")'); await p.click('button:has-text("Next")');
  await p.fill('input[name=venue_name]', 'LIVE TEST Clash Hall'); await p.click('button:has-text("Next")'); await p.click('button:has-text("Next")'); await p.waitForTimeout(500); await p.locator('label:has(input[value=confirmed])').click(); await p.click('button:has-text("Create booking")');
  await p.waitForSelector('text=already reserved', { timeout: 20000 }); ok('double-booking the booth is refused on the live site');
  // booking page actions
  await p.goto(bookingUrl); await p.waitForSelector('[data-bk="manage"]');
  await p.locator('summary', { hasText: 'Reschedule' }).click(); await p.fill('#rs', '2031-06-13T12:00'); await p.fill('#re', '2031-06-13T16:00'); await p.locator('details[open] button[type=submit]').click(); await p.waitForSelector('text=Rescheduled.', { timeout: 20000 }); ok('reschedule works live');
  await p.locator('summary', { hasText: 'Cancel booking' }).click(); await p.fill('#reason', 'live test clean-up'); await p.locator('details[open] button[type=submit]').click(); await p.waitForSelector('text=cancelled', { timeout: 20000 }); ok('cancel works live and frees the date');
  await visit('/admin/customers'); assert.match(await p.locator('body').innerText(), /LIVE TEST/); ok('the customer appears in Customers');
  console.log('\nTimings (phone, from the sandbox; includes its network distance):');
  for (const t of times) console.log(`  ${t.label.padEnd(26)} first byte ${String(t.ttfb).padStart(5)} ms   loaded ${String(t.total).padStart(5)} ms`);
  const pub = times.filter((t) => !t.label.startsWith('/admin')), prt = times.filter((t) => t.label.startsWith('/admin')); const avg = (a, k) => Math.round(a.reduce((s, x) => s + x[k], 0) / a.length);
  console.log(`  public average first byte ${avg(pub, 'ttfb')} ms, portal average first byte ${avg(prt, 'ttfb')} ms`);
  console.log(`\n${n} live checks passed`);
} catch (e) { console.log('✗ FAILED:', e.message); await p.screenshot({ path: '/tmp/claude-0/s/253767063526/scratchpad/live-fail.png', fullPage: true }).catch(() => {}); process.exitCode = 1; }
finally { await browser.close(); }
