/** Production-build public UI regressions. Submit responses are intercepted; no customer lead is created.
 * npm run build && CHROMIUM=/path/to/chromium node tests/e2e/public-refinement.mjs
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const port = 3627, base = `http://127.0.0.1:${port}`, shots = process.env.PUBLIC_SHOTS || '/tmp/360-public-qa';
const server = spawn('node', ['node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '-p', String(port)], { stdio: 'ignore' });
const results = [], metrics = [], exceptions = [];
const ok = name => { results.push(name); console.log('✓', name); };
let browser;
try {
  await mkdir(shots, { recursive: true });
  for (let i = 0; i < 80; i++) { try { if ((await fetch(base)).ok) break; } catch {} await new Promise(r => setTimeout(r, 200)); }
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: process.env.CHROMIUM_ARGS ? JSON.parse(process.env.CHROMIUM_ARGS) : ['--no-sandbox'], headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-GB', reducedMotion: 'reduce', hasTouch: true });
  // Offline tile failure is deliberate: test useful coverage content instead of an empty map.
  await context.route('https://tile.openstreetmap.org/**', route => route.abort());
  const page = await context.newPage(); page.on('pageerror', error => exceptions.push(error.message));
  const open = async () => { await page.locator('.nav-book').click(); await page.locator('#brief-heading').waitFor(); };
  const next = () => page.getByRole('button', { name: 'Continue →', exact: true }).click();
  const submit = () => page.locator('.event-brief button[type=submit]').click();
  const heading = () => page.locator('#brief-heading').textContent();
  await page.goto(base); assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), 'auto'); await open();
  await page.getByRole('button', { name: 'Wedding', exact: true }).dblclick();
  assert.match(await heading(), /about your event/); ok('double-tapping an event choice never skips the date');
  await next(); await page.locator('#preferred_date-err').waitFor(); await page.locator('#venue_name-err').waitFor(); await page.locator('#guest_count-err').waitFor();
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-invalid') === 'true'), true);
  await page.getByLabel('Date not set yet').check(); await page.getByLabel('Venue or town').fill('Hemel Hempstead');
  await page.getByLabel('Rough guest numbers').fill('12.5'); await next(); await page.locator('#guest_count-err').waitFor();
  assert.match(await heading(), /about your event/); ok('missing event fields and fractional guest counts stay on the event step with focused errors');
  await page.getByLabel('Rough guest numbers').fill('100'); await page.getByLabel('Hire length').selectOption('6'); await page.getByLabel('LED enclosure', { exact: true }).selectOption('with'); await next();
  await page.getByLabel('Your name').fill('QA Guest'); await page.getByLabel('Email address').fill('guest@example.test'); await page.getByLabel('Phone number').fill('letters123456789'); await submit(); await page.locator('#phone-err').waitFor();
  await page.getByLabel('Phone number').fill('07123 456789'); await page.getByLabel('Anything else?').fill('Please call in the afternoon.');
  await page.getByRole('button', { name: '← Back' }).click(); assert.equal(await page.inputValue('#venue_name'), 'Hemel Hempstead'); await next(); assert.equal(await page.inputValue('#email'), 'guest@example.test');
  await page.getByRole('button', { name: 'Close booking form' }).click(); await open(); assert.equal(await page.inputValue('#message'), 'Please call in the afternoon.'); ok('phone validation, Back and close/reopen preserve the complete draft');
  let received = [], count = 0, release;
  await page.route('**/api/enquiries', async route => {
    received.push(route.request().postDataJSON()); count++;
    if (count === 1) return route.fulfill({ status: 422, json: { ok: false, fields: { venue_name: 'Please check this venue.' } } });
    if (count === 2) return route.fulfill({ status: 500, json: { ok: false, error: 'Temporary test failure.' } });
    await new Promise(resolve => { release = resolve; });
    return route.fulfill({ status: 200, json: { ok: true, ref: 'ENQ-QA-ONLY' } });
  });
  await submit(); await page.getByText('Please check this venue.', { exact: true }).waitFor(); assert.match(await heading(), /about your event/); assert.equal(await page.inputValue('#venue_name'), 'Hemel Hempstead');
  await page.getByLabel('Venue or town').fill('The Old Barn'); await next(); await submit(); await page.getByRole('alert').filter({ hasText: 'Temporary test failure.' }).waitFor(); assert.equal(await page.inputValue('#email'), 'guest@example.test');
  await page.locator('button[type=submit]').evaluate(el => { el.click(); el.click(); });
  await page.getByRole('button', { name: 'Sending…' }).waitFor();
  assert.equal(await page.getByRole('button', { name: '← Back' }).isDisabled(), true);
  assert.equal(await page.locator('.ref').count(), 0);
  await page.getByRole('button', { name: 'Close booking form' }).click(); await open(); assert.equal(await page.getByRole('button', { name: 'Sending…' }).isDisabled(), true);
  assert.equal(count, 3); release(); await page.locator('.ref').waitFor(); assert.equal(await page.locator('.ref').textContent(), 'ENQ-QA-ONLY');
  assert.equal(new Set(received.map(body => body.idempotency_key)).size, 1); assert.match(received[2].message, /6 hours; LED enclosure: with/); assert.match(received[2].message, /Please call/);
  ok('422 returns to the right field; failure preserves answers; retry reuses the key; busy double clicks and reopening produce one request; success waits for acknowledgement');
  await page.getByRole('button', { name: 'Close', exact: true }).click(); await open(); assert.match(await heading(), /about your event/); assert.equal(await page.inputValue('#venue_name'), ''); await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.body.classList.contains('menu-open'));
  await page.getByRole('button', { name: 'Open menu' }).click(); await page.getByRole('button', { name: 'Check your date', exact: true }).click();
  await page.waitForFunction(() => document.body.classList.contains('menu-open') && document.querySelector('.sheet').open && !document.querySelector('.menu').open);
  await page.keyboard.press('Tab'); assert.equal(await page.evaluate(() => !!document.activeElement.closest('.sheet')), true);
  await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.body.classList.contains('menu-open')); ok('fresh enquiry resets after success; menu-to-book handoff keeps scroll locked; keyboard focus remains in dialog; Escape releases it');
  await page.goto(`${base}/packages`); await page.getByRole('link', { name: 'Enquire about 4 hours' }).click(); await page.waitForFunction(() => document.querySelector('#hire-hours')?.value === '4'); await page.keyboard.press('Escape');
  await page.getByRole('link', { name: 'Enquire about 6 hours' }).click(); await page.waitForFunction(() => document.querySelector('#hire-hours')?.value === '6'); await page.keyboard.press('Escape');
  await page.goto(`${base}/book?hours=6&type=wedding&package=unavailable`); await page.locator('#brief-heading').waitFor(); await page.waitForFunction(() => document.querySelector('#hire-hours')?.value === '6'); assert.equal(await page.getByRole('button', { name: 'Wedding', exact: true }).getAttribute('aria-pressed'), 'true'); assert.equal(new URL(page.url()).search, '');
  await page.keyboard.press('Escape'); ok('both hire buttons and /book deep links carry the selection; stale package presets cannot block completion');
  await page.goto(`${base}/gallery`); await page.locator('.gal button').first().click(); assert.equal(await page.evaluate(() => document.body.classList.contains('menu-open')), true); await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.body.classList.contains('menu-open')); ok('photo viewer locks the background and restores scrolling on Escape');
  await page.goto(base); await page.locator('.areamap').scrollIntoViewIfNeeded(); await page.locator('.map-fallback').waitFor(); assert.ok(await page.locator('.map-fallback a').count() > 0); ok('failed map tiles show real coverage links');
  await page.locator('#moments').scrollIntoViewIfNeeded(); assert.equal(await page.locator('#moments iframe').count(), 0); await page.getByRole('button', { name: 'Next moments' }).click(); await page.waitForFunction(() => document.querySelector('.reel').scrollLeft > 0); await page.locator('button[aria-label="Previous moments"]:enabled').waitFor(); ok('photo rail supports buttons and reduced motion without autoplay players');
  await page.locator('#how').scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: /Share it The clip/ }).click();
  assert.equal(await page.locator('.spin-step[aria-pressed=true]').count(), 1);
  assert.equal(await page.locator('.spin-photo img').getAttribute('src'), '/media/social/couple-overlay.webp');
  await page.getByRole('button', { name: /We spin A camera/ }).focus(); await page.keyboard.press('Space');
  assert.equal(await page.locator('.spin-photo img').getAttribute('src'), '/media/social/friends-platform.webp');
  assert.equal(await page.locator('.spin-orbit').evaluate(el => getComputedStyle(el).animationName), 'none');
  await page.locator('.feature-details summary').nth(1).click(); assert.equal(await page.locator('.feature-details details').nth(1).getAttribute('open'), '');
  ok('experience scene changes with touch/keyboard choices; reduced motion stops the orbit; booth details expand');
  // Real API guardrails, stopped before any database write.
  const invalid = await fetch(`${base}/api/enquiries`, { method: 'POST', headers: { Origin: base, 'Content-Type': 'application/json' }, body: '{}' }); assert.equal(invalid.status, 422);
  const csrf = await fetch(`${base}/api/enquiries`, { method: 'POST', headers: { Origin: 'https://invalid.example', 'Content-Type': 'application/json' }, body: '{}' }); assert.equal(csrf.status, 403); ok('real API rejects invalid data and cross-origin submission');
  const routes = ['/', '/experience', '/events', '/gallery', '/packages', '/about', '/contact', '/areas', '/privacy', '/terms', '/events/weddings', '/events/corporate', '/events/birthdays', '/events/proms-graduations', '/areas/london', '/areas/hertfordshire'];
  for (const width of [360, 390, 430, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 960 });
    for (const path of routes) {
      const response = await page.goto(base + path); assert.equal(response.status(), 200, `${path} status`); await page.evaluate(() => document.fonts.ready);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${path} overflow at ${width}`);
      assert.equal(await page.locator('.foot img, .foot .brand').count(), 0);
      metrics.push({ width, path, height: await page.evaluate(() => document.documentElement.scrollHeight) });
    }
    await page.goto(base);
    const tickets = await page.locator('.hire-ticket').evaluateAll(els => els.map(el => { const r = el.getBoundingClientRect(); return { x:r.x, y:r.y, right:r.right, bottom:r.bottom }; }));
    assert.ok(tickets[0].bottom <= tickets[1].y || tickets[0].right <= tickets[1].x, `package cards do not overlap at ${width}`);
    await open(); assert.ok(await page.locator('.sheet-body').evaluate(el => el.scrollWidth <= el.clientWidth), `form overflow ${width}`);
    await page.getByRole('button', { name: 'Wedding', exact: true }).click(); await page.getByLabel('Date not set yet').check(); await page.getByLabel('Venue or town').fill('Hemel Hempstead'); await page.getByLabel('Guest count not sure yet').check(); await next();
    assert.ok(await page.locator('.sheet-body').evaluate(el => el.scrollWidth <= el.clientWidth), `contact overflow ${width}`); await page.keyboard.press('Escape');
    if ([390, 768, 1440].includes(width)) {
      await page.goto(base); await page.screenshot({ path: `${shots}/home-${width}.png` });
      for (const selector of ['#how', '.wyg', '.events-section', '#packages', '#moments', '.closing-sculpted', '.foot']) {
        const el = page.locator(selector); await el.scrollIntoViewIfNeeded(); await el.locator('img').evaluateAll(imgs => Promise.all(imgs.map(img => { img.loading = 'eager'; return img.decode().catch(() => {}); }))); await el.screenshot({ animations: 'disabled', style: '.nav { visibility: hidden !important; }', path: `${shots}/${selector.replace(/[.#]/g, '')}-${width}.png` });
      }
      await open(); await page.screenshot({ path: `${shots}/form-${width}.png` }); await page.keyboard.press('Escape');
    }
  }
  ok('16 public routes and both form steps fit at 360, 390, 430, 768, 1024 and 1440px; footer logo absent throughout');
  await page.setViewportSize({ width: 390, height: 660 }); await page.goto(base); await page.addStyleTag({ content: 'html { font-size: 200% !important; }' }); await open();
  await page.getByRole('button', { name: 'Wedding', exact: true }).click(); await page.getByLabel('Date not set yet').check(); await page.getByLabel('Venue or town').fill('Hemel'); await page.getByLabel('Guest count not sure yet').check(); await next();
  assert.ok(await page.locator('.sheet-body').evaluate(el => el.scrollWidth <= el.clientWidth)); await page.getByLabel('Your name').fill('QA Guest'); await page.getByLabel('Your name').scrollIntoViewIfNeeded(); assert.ok(await page.locator('#name').evaluate(el => { const r=el.getBoundingClientRect(), body=document.querySelector('.sheet-body').getBoundingClientRect(); return r.top>=body.top && r.bottom<=body.bottom; })); await page.screenshot({ path: `${shots}/form-200-percent.png` }); ok('200% text on a short mobile viewport remains scrollable and can reach the contact step');
  await page.keyboard.press('Escape');
  const touch = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'en-GB' }); const tp = await touch.newPage(); await tp.goto(base); await tp.locator('.nav-book').tap(); await tp.getByRole('button', { name: 'Wedding', exact: true }).tap(); assert.match(await tp.locator('#brief-heading').textContent(), /about your event/); await touch.close(); ok('touch booking works with normal motion enabled');
  assert.deepEqual(exceptions, [], 'no client exceptions');
  await writeFile(`${shots}/report.json`, JSON.stringify({ results, metrics, exceptions, boundary: 'Mocked submit responses; real 422/403 guards. Database persistence and notification delivery not tested.' }, null, 2));
  console.log(`${results.length} groups passed. Screenshots: ${shots}`);
} finally { await browser?.close(); server.kill(); }
