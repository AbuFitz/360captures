// Mobile sanity over every portal and crew page with demo data: no overflow, 16px inputs (no iOS zoom), 44px targets, tables as cards.
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { chromium } from 'playwright';
const DB = 'postgres://postgres@localhost:54329/captures_e2e_portal', PORT = 3619, BASE = `http://localhost:${PORT}`;
execSync(`node -e "import('./scripts/db.mjs').then(m=>m.resetDatabase('${DB}'))" && node scripts/demo-seed.mjs ${DB}`, { stdio: 'ignore' });
const server = spawn('node', ['node_modules/next/dist/bin/next', 'start', '-p', String(PORT)], { env: { ...process.env, DATABASE_URL: DB, PORT: String(PORT), SITE_URL: BASE }, stdio: 'ignore' });
for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
let n = 0, code = 0; const ok = (s) => console.log('✓', s, ++n && '');
const audit = async (p, label) => {
  await p.waitForTimeout(700);
  const r = await p.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && !e.closest('[hidden]') && !(e.closest('details:not([open]) > :not(summary)')); };
    const small = [...document.querySelectorAll('a[href],button,summary,select,input:not([type=hidden]):not([type=checkbox]):not([type=radio]),textarea')].filter(vis).filter((e) => !e.closest('.sr,.pt-rail-nav,thead') && getComputedStyle(e).position !== 'absolute' && !(e.tagName === 'A' && e.closest('p,dd,li') && e.getBoundingClientRect().height < 44 && getComputedStyle(e).display === 'inline'))
      .filter((e) => e.getBoundingClientRect().height < 43.5).map((e) => (e.textContent || e.name || e.tagName).trim().slice(0, 24) + ':' + Math.round(e.getBoundingClientRect().height));
    const fonts = [...document.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=hidden]),select,textarea')].filter(vis).filter((e) => parseFloat(getComputedStyle(e).fontSize) < 16).map((e) => e.name || e.id);
    const clipped = [...document.querySelectorAll('.pt-main *')].filter(vis).filter((e) => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 && !e.closest('.fc-scroller,.fc-view-harness,thead'); }).slice(0, 3).map((e) => e.tagName + '.' + e.className);
    return { overflow: document.documentElement.scrollWidth - innerWidth, small, fonts, clipped };
  });
  assert.ok(r.overflow <= 0, `${label}: horizontal overflow ${r.overflow}px`);
  assert.deepEqual(r.fonts, [], `${label}: inputs under 16px (iOS zooms): ${r.fonts}`);
  assert.deepEqual(r.clipped, [], `${label}: content wider than screen: ${r.clipped}`);
  assert.deepEqual(r.small, [], `${label}: targets under 44px: ${r.small}`);
};
try {
  for (const w of [360, 390]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 800 }, hasTouch: true, isMobile: true });
    const p = await ctx.newPage();
    await p.goto(`${BASE}/admin/login`); await p.fill('#email', 'demo-owner@example.test'); await p.fill('#password', 'demo-password-1'); await p.click('button[type=submit]'); await p.waitForTimeout(1800);
    await p.goto(`${BASE}/admin/enquiries`); const eh = await p.locator('a[href^="/admin/enquiries/"]').first().getAttribute('href');
    await p.goto(`${BASE}/admin/bookings`); const bh = await p.locator('a[href^="/admin/bookings/"]:not([href$="new"])').first().getAttribute('href');
    for (const u of ['/admin', '/admin/enquiries', eh, '/admin/calendar', '/admin/bookings', bh, '/admin/bookings/new', '/admin/customers', '/admin/pricing', '/admin/team', '/admin/settings']) {
      await p.goto(BASE + u); await audit(p, `${w}px ${u.replace(/[0-9a-f-]{36}/, ':id')}`);
    }
    ok(`${w}px: all 11 portal pages — no overflow, 16px inputs, 44px targets`);
    // tables are labelled cards
    await p.goto(`${BASE}/admin/enquiries`); await p.waitForTimeout(600);
    assert.equal(await p.locator('.tbl thead').evaluate((e) => getComputedStyle(e).position), 'absolute');
    assert.ok((await p.locator('.tbl tbody tr:first-child td[data-label="Status"]').count()) === 1); ok(`${w}px: enquiries list shows labelled cards`);
    await p.goto(`${BASE}/admin/team`); await p.waitForTimeout(600);
    const roleBox = await p.locator('.person select').first().boundingBox(); assert.ok(roleBox && roleBox.x >= 0 && roleBox.x + roleBox.width <= w, 'role control fully on screen'); ok(`${w}px: team role and actions are reachable (no sideways scroll)`);
    // booking quick actions + folds
    await p.goto(BASE + bh); const qa = await p.locator('.qa > a, .qa summary').allInnerTexts(); assert.deepEqual(qa, ['Call', 'Email', 'Directions', 'Add to calendar']); await p.locator('.cal-menu summary').click(); const cal = await p.locator('.cal-list a').evaluateAll((a) => a.map((x) => [x.textContent, x.getAttribute('href')])); assert.equal(cal.length, 4); assert.match(cal[0][1], /^https:\/\/calendar\.google\.com\/calendar\/render\?action=TEMPLATE&text=360\+booth/); assert.match(cal[1][1], /^https:\/\/outlook\.live\.com\/calendar\/0\/deeplink\/compose/); assert.match(cal[2][1], /^https:\/\/outlook\.office\.com\//); assert.match(cal[3][1], /\/ics$/); assert.ok((await p.locator('.cal-list a').first().boundingBox()).height >= 44); await p.locator('.cal-menu summary').click(); ok(`${w}px: booking has Call / Email / Directions / Add to calendar up top`);
    const rs = p.locator('details.fold', { hasText: 'Reschedule' }); assert.equal(await rs.evaluate((e) => e.open), false); await rs.locator('summary').click(); assert.equal(await rs.evaluate((e) => e.open), true); await audit(p, `${w}px booking with fold open`); ok(`${w}px: reschedule folds open without breaking layout`);
    // calendar defaults to a list on phones
    await p.goto(`${BASE}/admin/calendar`); await p.waitForTimeout(800); assert.ok(await p.locator('.fc-list').count() > 0, 'agenda by default on phones'); ok(`${w}px: calendar opens as an agenda`);
    await ctx.close();
    // crew app
    const c2 = await browser.newContext({ viewport: { width: w, height: 800 }, hasTouch: true, isMobile: true }); const q = await c2.newPage();
    await q.goto(`${BASE}/admin/login`); await q.fill('#email', 'demo-crew1@example.test'); await q.fill('#password', 'demo-password-1'); await q.click('button[type=submit]'); await q.waitForTimeout(1800);
    for (const u of ['/staff', '/staff/upcoming', '/staff/profile']) { await q.goto(BASE + u); await q.waitForTimeout(500); const ov = await q.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(ov <= 0, `crew ${u} overflow ${ov}`); }
    ok(`${w}px: crew app pages fit the screen`);
    await q.goto(`${BASE}/staff/upcoming`); await q.waitForTimeout(600); const card = await q.locator('.st-card').first().innerText(); assert.match(card, /\d{2}:\d{2}.*\d{4}/s); assert.ok(!/£|550|quote/i.test(await q.locator('body').innerText()), 'crew never sees money'); ok(`${w}px: crew sees their assigned event and no prices`);
    await q.locator('.st-card').first().click(); await q.waitForTimeout(900); const body = await q.locator('body').innerText(); assert.match(body, /arrive 60 minutes early/i); assert.match(body, /Charge the booth batteries/); assert.ok(!/£|550|demo-owner|a@example.test|07700/i.test(body), 'no financials or customer contact for crew');
    const ov = await q.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(ov <= 0); ok(`${w}px: crew event page shows instructions and checklist, hides money and customer contact`); await c2.close();
  }
  console.log(`\n${n} mobile checks passed`);
} catch (e) { console.error('✗ FAILED after check', n, '\n', e.message); code = 1; } finally { await browser.close(); server.kill(); process.exit(code); }
