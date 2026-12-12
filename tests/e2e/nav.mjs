// Phone navigation e2e: tab bar, More sheet, active states, keyboard, overlap, sizes. Needs the portal e2e DB/server: run via node tests/e2e/nav.mjs
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import pg from 'pg';
import { chromium } from 'playwright';
import { resetDatabase } from '../../scripts/db.mjs';
const DB = 'postgres://postgres@localhost:54329/captures_e2e_portal', PORT = 3613, BASE = `http://localhost:${PORT}`;
await resetDatabase(DB);
const db = new pg.Client({ connectionString: DB }); await db.connect();
const salt = crypto.randomBytes(16); const hash = `scrypt$${salt.toString('hex')}$${crypto.scryptSync('nav-test-password', salt, 64).toString('hex')}`;
const uid = crypto.randomUUID();
await db.query(`insert into app.credentials (user_id,email,password_hash) values ($1,'nav@example.test',$2)`, [uid, hash]);
await db.query(`insert into app.staff_members (user_id,display_name,email,role) values ($1,'Nav Owner','nav@example.test','owner')`, [uid]);
const server = spawn('node', ['node_modules/next/dist/bin/next', 'start', '-p', String(PORT)], { env: { ...process.env, DATABASE_URL: DB, PORT: String(PORT), SITE_URL: BASE }, stdio: 'ignore' });
for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
let n = 0; const ok = (s) => console.log('✓', s, ++n && '');
const settle = async (p) => { await p.waitForTimeout(500); await p.waitForLoadState('networkidle'); };
try {
  for (const [w, h] of [[360, 640], [390, 844], [768, 1024]]) {
    const p = await (await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true })).newPage();
    await p.goto(`${BASE}/admin/login`); await p.fill('#email', 'nav@example.test'); await p.fill('#password', 'nav-test-password'); await p.click('button[type=submit]'); await settle(p);
    const tabs = p.locator('.pt-tabs');
    assert.ok(await tabs.isVisible(), `tab bar visible at ${w}`);
    assert.equal(await p.locator('.pt-rail-nav').isVisible(), false);
    // every tab: >=44px, inside viewport, labels not clipped/overlapping
    const boxes = await tabs.locator('a,button').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); const s = e.scrollWidth > e.clientWidth + 1; return { t: e.textContent.trim(), x: r.x, r: r.right, w: r.width, h: r.height, clip: s }; }));
    assert.equal(boxes.length, 5);
    for (const b of boxes) { assert.ok(b.h >= 44 && b.w >= 44, `${b.t} target ${b.w}x${b.h}`); assert.ok(!b.clip, `${b.t} label clipped at ${w}`); assert.ok(b.x >= 0 && b.r <= w, `${b.t} off screen`); }
    for (let i = 1; i < boxes.length; i++) assert.ok(boxes[i].x >= boxes[i - 1].r - 1, 'tabs overlap');
    ok(`${w}px: five tabs, 44px targets, no clipping or overlap`);
    // each tab navigates and marks itself current
    for (const [label, path] of [['Enquiries', '/admin/enquiries'], ['Calendar', '/admin/calendar'], ['Bookings', '/admin/bookings'], ['Overview', '/admin']]) {
      await tabs.getByText(label, { exact: true }).click(); await settle(p);
      assert.equal(new URL(p.url()).pathname, path);
      assert.equal(await tabs.locator('[aria-current=page]').innerText().then((s) => s.replace(/\d+/, '').trim()), label);
    }
    ok(`${w}px: tabs navigate and show the current page`);
    // last content is not hidden behind the bar
    await p.goto(`${BASE}/admin/settings`); await settle(p);
    await p.evaluate(() => scrollTo(0, document.body.scrollHeight));
    const gap = await p.evaluate(() => { const m = document.querySelector('.pt-main'); const t = document.querySelector('.pt-tabs').getBoundingClientRect(); return t.top - m.lastElementChild.getBoundingClientRect().bottom; });
    assert.ok(gap >= 0, `content hidden behind tab bar by ${-gap}px`); ok(`${w}px: bottom content clears the tab bar`);
    // More sheet
    const more = tabs.getByRole('button', { name: 'More' });
    await more.click(); const sheet = p.locator('#pt-more'); assert.ok(await sheet.isVisible());
    assert.equal(await more.getAttribute('aria-expanded'), 'true');
    const items = await sheet.locator('a,button').evaluateAll((els) => els.map((e) => ({ t: e.textContent.trim(), h: e.getBoundingClientRect().height, a: getComputedStyle(e).justifyContent })));
    assert.match(items[0].t, /Your profile/); items.shift();
    assert.deepEqual(items.map((i) => i.t), ['Customers', 'Pricing', 'Team', 'Settings', 'Sign out']);
    for (const i of items) { assert.ok(i.h >= 44, `${i.t} height`); if (i.t !== 'Sign out') assert.match(i.a, /start/, `${i.t} aligned`); }
    const sb = await sheet.boundingBox(); assert.ok(sb.y >= 0 && sb.x >= 0 && sb.x + sb.width <= w, 'sheet inside viewport');
    ok(`${w}px: More sheet lists Customers, Pricing, Team, Settings, Sign out`);
    await p.keyboard.press('Escape'); assert.equal(await sheet.count(), 0); ok(`${w}px: Escape closes the sheet`);
    await more.click(); await p.mouse.click(w / 2, 40); await p.waitForTimeout(200); assert.equal(await sheet.count(), 0); ok(`${w}px: tapping outside closes the sheet`);
    await more.click(); await sheet.getByText('Pricing', { exact: true }).click(); await settle(p);
    assert.equal(new URL(p.url()).pathname, '/admin/pricing'); assert.equal(await p.locator('#pt-more').count(), 0);
    assert.equal(await tabs.getByRole('button', { name: 'More' }).getAttribute('aria-current'), 'page'); ok(`${w}px: a More link navigates, closes the sheet and highlights More`);
    assert.ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, 'no horizontal overflow');
    if (w === 390) { await more.click(); await p.screenshot({ path: 'docs/qa/screenshots/portal-more-390.png' }); await p.keyboard.press('Escape'); await p.screenshot({ path: 'docs/qa/screenshots/portal-pricing-390.png' }); }
    // sign out from the sheet
    await more.click(); await sheet.getByText('Sign out').click(); await settle(p); assert.match(p.url(), /\/admin\/login/); ok(`${w}px: Sign out from the sheet works`);
  }
  console.log(`\n${n} nav checks passed`);
} catch (e) { console.error('✗ FAILED after check', n, '\n', e.message); process.exitCode = 1; } finally { await browser.close(); server.kill(); await db.end(); }
