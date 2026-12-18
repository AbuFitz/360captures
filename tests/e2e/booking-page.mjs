// Booking detail page: layout of the action buttons (Confirm / Mark as done / Reschedule / Cancel) at phone, tablet and desktop widths,
// plus the real actions end to end (confirm, reschedule, reschedule conflict, cancel, complete). Run: npm run build && node tests/e2e/booking-page.mjs
import { spawn, execSync } from 'node:child_process';
import assert from 'node:assert/strict';
import pg from 'pg';
import { chromium } from 'playwright';
const DB = 'postgres://postgres@localhost:54329/captures_e2e_portal', PORT = 3691, BASE = `http://localhost:${PORT}`;
execSync(`node -e "import('./scripts/db.mjs').then(m=>m.resetDatabase('${DB}'))" && node scripts/demo-seed.mjs ${DB}`, { stdio: 'ignore' });
const db = new pg.Client({ connectionString: DB }); await db.connect();
const server = spawn('node', ['node_modules/next/dist/bin/next', 'start', '-p', String(PORT)], { env: { ...process.env, DATABASE_URL: DB, PORT: String(PORT), SITE_URL: BASE, MAIL_TRANSPORT: 'test-failing' }, stdio: 'ignore' });
for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
let n = 0; const ok = (s) => console.log('✓', s, ++n && '');
const login = async (p) => { await p.goto(`${BASE}/admin/login`); await p.fill('#email', 'demo-owner@example.test'); await p.fill('#password', 'demo-password-1'); await p.click('button[type=submit]'); await p.waitForURL((u) => !u.pathname.includes('login')); };
const pick = async (status, extra = '') => (await db.query(`select id, public_ref from app.bookings where status=$1 ${extra} order by start_at limit 1`, [status])).rows[0];
const ids = { tentative: (await pick('tentative')).id, confirmed: (await pick('confirmed', 'and start_at > now()')).id, cancelled: (await pick('cancelled')).id, completed: (await pick('completed')).id };
try {
  // ---- layout geometry at every width, for every booking status ----
  for (const w of [360, 390, 768, 999, 1000, 1280, 1440]) {
    const touch = w < 800; const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, hasTouch: touch, isMobile: touch }); const p = await ctx.newPage(); await login(p);
    for (const [status, id] of Object.entries(ids)) {
      await p.goto(`${BASE}/admin/bookings/${id}`); await p.waitForSelector('h1');
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, `${w} ${status}: no horizontal scroll`);
      const g = await p.evaluate(() => {
        const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.x, y: b.y + scrollY, w: b.width, h: b.height, r: b.right }; };
        const main = document.querySelector('.pt-main') || document.body;
        const ctrls = [...main.querySelectorAll('a.btn, button, summary, input:not([type=hidden]), select, textarea')].filter((e) => e.offsetParent !== null && e.closest('details:not([open])') ? e.tagName === 'SUMMARY' : e.offsetParent !== null).map((e) => { const b = e.getBoundingClientRect(); return { t: (e.innerText || e.name || e.id || e.tagName).trim().slice(0, 24), tag: e.tagName, x: b.x, y: b.y + scrollY, w: b.width, h: b.height }; }).filter((c) => c.w > 0 && c.h > 0);
        return { manage: r('[data-bk="manage"]'), customer: r('[data-bk="customer"]'), event: r('[data-bk="event"]'), edit: r('[data-bk="edit"]'), venue: r('[data-bk="venue"]'), history: r('[data-bk="history"]'), ctrls, vw: innerWidth };
      });
      const live = status === 'tentative' || status === 'confirmed';
      if (live) assert.ok(g.manage, `${w} ${status}: manage card present`); else if (status === 'cancelled') assert.ok(g.manage, 'cancelled summary present'); else assert.equal(g.manage, null, `${w} completed: no manage card`);
      if (g.manage) {
        assert.ok(g.manage.x >= 0 && g.manage.r <= g.vw, `${w} ${status}: manage card inside the screen`);
        if (w >= 1000) { assert.ok(g.manage.x > g.customer.r - 2, `${w} ${status}: manage card sits beside the details`); assert.ok(Math.abs(g.manage.y - g.customer.y) < 6, `${w} ${status}: manage card top-aligned with the first card`); assert.ok(g.manage.h < 420, `${w} ${status}: manage card not stretched (${Math.round(g.manage.h)}px)`); }
        else { assert.ok(g.manage.y > g.event.y && g.manage.y < g.venue.y, `${w} ${status}: manage card right after the event details on small screens`); if (g.edit) assert.ok(g.manage.y < g.edit.y, `${w} ${status}: actions above the edit form`); assert.ok(Math.abs(g.manage.w - g.customer.w) < 2, `${w} ${status}: manage card as wide as the other cards`); }
      }
      // every control big enough to hit, none overlapping another
      const minH = touch ? 44 : 32;
      for (const c of g.ctrls) { if (c.tag === 'INPUT' && c.w < 30) continue; assert.ok(c.h >= minH - 0.5, `${w} ${status}: "${c.t}" is ${Math.round(c.h)}px tall`); }
      for (let i = 0; i < g.ctrls.length; i++) for (let j = i + 1; j < g.ctrls.length; j++) { const a = g.ctrls[i], b = g.ctrls[j]; const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); assert.ok(!(ox > 2 && oy > 2), `${w} ${status}: "${a.t}" overlaps "${b.t}"`); }
    }
    ok(`${w}px: all four statuses lay out correctly (no overflow, no overlap, taps big enough, actions placed right)`);
    // the folds open without pushing anything off screen
    await p.goto(`${BASE}/admin/bookings/${ids.confirmed}`);
    for (const label of ['Reschedule', 'Cancel booking']) {
      const sum = p.locator('[data-bk="manage"] summary', { hasText: label }); await sum.click(); await p.waitForTimeout(150);
      const box = await p.locator('[data-bk="manage"] details[open]').boundingBox(); assert.ok(box.x >= 0 && box.x + box.width <= w, `${w}: open "${label}" fits`);
      const btn = p.locator('[data-bk="manage"] details[open] button[type=submit]'); const bb = await btn.boundingBox(); assert.ok(bb.height >= (touch ? 44 : 32) - 0.5 && bb.x + bb.width <= w, `${w}: "${label}" submit button fits and is tappable`);
      await sum.click();
    }
    ok(`${w}px: Reschedule and Cancel folds open inside the card`);
    await ctx.close();
  }

  // ---- real actions, on a phone and on desktop ----
  for (const [w, label] of [[390, 'phone'], [1440, 'desktop']]) {
    const touch = w < 800; const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, hasTouch: touch, isMobile: touch }); const p = await ctx.newPage(); await login(p);
    const tents = (await db.query(`select id, public_ref from app.bookings where status='tentative' order by start_at`)).rows;
    const conf = (await db.query(`select id, public_ref, start_at, end_at from app.bookings where status='confirmed' and start_at > now() order by start_at`)).rows;
    const flash = () => p.locator('.notice.ok.flash, .notice.bad.flash').first().innerText();
    // confirm a tentative booking
    const t = tents[label === 'phone' ? 0 : 1]; await p.goto(`${BASE}/admin/bookings/${t.id}`);
    await p.locator('[data-bk="manage"] button:has-text("Confirm booking")').click(); await p.waitForSelector('.notice.ok.flash, .notice.bad.flash');
    assert.match(await flash(), /Booking confirmed/); assert.equal((await db.query('select status from app.bookings where id=$1', [t.id])).rows[0].status, 'confirmed');
    assert.ok(await p.locator('[data-bk="manage"] button:has-text("Mark as done")').isVisible(), 'after confirming, Mark as done appears'); assert.equal(await p.locator('button:has-text("Confirm booking")').count(), 0);
    ok(`${label}: Confirm works, the card switches to Mark as done`);
    // reschedule onto a free time
    const c1 = conf[0]; await p.goto(`${BASE}/admin/bookings/${c1.id}`);
    await p.locator('[data-bk="manage"] summary', { hasText: 'Reschedule' }).click();
    const fmt = (d) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/London', dateStyle: 'short', timeStyle: 'short' }).format(d).replace(' ', 'T');
    const day = label === 'phone' ? 10 : 20; const free = new Date(Date.UTC(2031, 5, day, 12, 0)), freeEnd = new Date(Date.UTC(2031, 5, day, 16, 0));
    await p.fill('#rs', fmt(free)); await p.fill('#re', fmt(freeEnd)); await p.locator('[data-bk="manage"] details[open] button[type=submit]').click(); await p.waitForSelector('.notice.ok.flash, .notice.bad.flash');
    assert.match(await flash(), /Rescheduled/); assert.equal(new Date((await db.query('select start_at from app.bookings where id=$1', [c1.id])).rows[0].start_at).toISOString(), free.toISOString());
    ok(`${label}: Reschedule saves the new time`);
    // reschedule onto another booking's slot -> a clear conflict message, nothing changed
    const c2 = conf[1]; await p.goto(`${BASE}/admin/bookings/${c1.id}`);
    await p.locator('[data-bk="manage"] summary', { hasText: 'Reschedule' }).click(); await p.fill('#rs', fmt(new Date(c2.start_at))); await p.fill('#re', fmt(new Date(c2.end_at)));
    await p.locator('[data-bk="manage"] details[open] button[type=submit]').click(); await p.waitForSelector('.notice.ok.flash, .notice.bad.flash');
    const msg = await flash(); assert.match(msg, /already reserved|committed|booth/i); assert.doesNotMatch(msg, /could not be completed|went wrong/i);
    assert.equal(new Date((await db.query('select start_at from app.bookings where id=$1', [c1.id])).rows[0].start_at).toISOString(), free.toISOString(), 'conflict changed nothing');
    ok(`${label}: clashing reschedule is refused with a clear message (${msg.slice(0, 50)}…)`);
    // end before start
    await p.goto(`${BASE}/admin/bookings/${c1.id}`); await p.locator('[data-bk="manage"] summary', { hasText: 'Reschedule' }).click(); await p.fill('#rs', '2031-06-11T18:00'); await p.fill('#re', '2031-06-11T10:00');
    await p.locator('[data-bk="manage"] details[open] button[type=submit]').click(); await p.waitForSelector('.notice.ok.flash, .notice.bad.flash'); assert.match(await flash(), /end time must be after/i);
    ok(`${label}: end-before-start is refused with a clear message`);
    // cancel needs a reason, then releases the slot
    const c3 = conf[2]; await p.goto(`${BASE}/admin/bookings/${c3.id}`);
    await p.locator('[data-bk="manage"] summary', { hasText: 'Cancel booking' }).click(); await p.locator('[data-bk="manage"] details[open] button[type=submit]').click(); await p.waitForTimeout(400);
    assert.equal((await db.query('select status from app.bookings where id=$1', [c3.id])).rows[0].status, 'confirmed', 'no reason, nothing cancelled');
    await p.fill('#reason', 'Customer changed plans'); await p.locator('[data-bk="manage"] details[open] button[type=submit]').click(); await p.waitForSelector('.notice.ok.flash, .notice.bad.flash');
    assert.match(await flash(), /cancelled/i); assert.equal((await db.query('select status, cancel_reason from app.bookings where id=$1', [c3.id])).rows[0].cancel_reason, 'Customer changed plans');
    assert.equal((await db.query(`select count(*)::int n from app.resource_reservations where booking_id=$1 and released_at is null`, [c3.id])).rows[0].n, 0, 'slot released');
    assert.match(await p.locator('[data-bk="manage"]').innerText(), /Cancelled/); assert.equal(await p.locator('button:has-text("Cancel booking")').count(), 0);
    ok(`${label}: Cancel asks for a reason, then cancels and releases the slot`);
    // mark as done
    const c4 = conf[3]; await p.goto(`${BASE}/admin/bookings/${c4.id}`); await p.locator('[data-bk="manage"] button:has-text("Mark as done")').click(); await p.waitForSelector('.notice.ok.flash, .notice.bad.flash');
    assert.match(await flash(), /completed/i); assert.equal((await db.query('select status from app.bookings where id=$1', [c4.id])).rows[0].status, 'completed'); assert.equal(await p.locator('[data-bk="manage"]').count(), 0);
    ok(`${label}: Mark as done completes it and removes the action card`);
    // stale version: another tab changed the booking first
    const c5 = conf[4]; await p.goto(`${BASE}/admin/bookings/${c5.id}`); await db.query('update app.bookings set version=version+1 where id=$1', [c5.id]);
    await p.locator('[data-bk="manage"] summary', { hasText: 'Cancel booking' }).click(); await p.fill('#reason', 'x'); await p.locator('[data-bk="manage"] details[open] button[type=submit]').click(); await p.waitForSelector('.notice.ok.flash, .notice.bad.flash');
    assert.match(await flash(), /Someone else changed/i); assert.equal((await db.query('select status from app.bookings where id=$1', [c5.id])).rows[0].status, 'confirmed');
    ok(`${label}: a stale page cannot overwrite a newer change`);
    await ctx.close();
  }
  // crew can never reach the management page
  { const ctx = await browser.newContext(); const p = await ctx.newPage(); await p.goto(`${BASE}/admin/login`); await p.fill('#email', 'demo-crew1@example.test'); await p.fill('#password', 'demo-password-1'); await p.click('button[type=submit]'); await p.waitForURL((u) => !u.pathname.includes('login'));
    const r = await p.goto(`${BASE}/admin/bookings/${ids.confirmed}`); assert.ok(!(await p.content()).includes('Manage booking'), 'crew does not see the manage card'); ok('crew account cannot see the booking management page'); await ctx.close(); }
  console.log(`\n${n} booking-page checks passed`);
} catch (e) { console.log('✗ FAILED:', e.message); process.exitCode = 1; }
finally { await browser.close(); server.kill(); await db.end(); }
