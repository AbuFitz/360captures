// Calendar: tap/click opens a popover or sheet in place (no navigation), Esc and outside-tap close it, day card and filter card work.
import { spawn, execSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const DB = 'postgres://postgres@localhost:54329/captures_e2e_portal', PORT = 3621, BASE = `http://localhost:${PORT}`;
execSync(`node -e "import('./scripts/db.mjs').then(m=>m.resetDatabase('${DB}'))" && node scripts/demo-seed.mjs ${DB}`, { stdio: 'ignore' });
const server = spawn('node', ['node_modules/next/dist/bin/next', 'start', '-p', String(PORT)], { env: { ...process.env, DATABASE_URL: DB, PORT: String(PORT), SITE_URL: BASE }, stdio: 'ignore' });
for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
let n = 0, code = 0; const ok = (s) => console.log('✓', s, ++n && '');
try {
  for (const [w, mobile] of [[1440, false], [390, true]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, hasTouch: mobile, isMobile: mobile }); const p = await ctx.newPage();
    await p.goto(`${BASE}/admin/login`); await p.fill('#email', 'demo-owner@example.test'); await p.fill('#password', 'demo-password-1'); await p.click('button[type=submit]'); await p.waitForTimeout(1800);
    await p.goto(`${BASE}/admin/calendar`); await p.waitForTimeout(800);
    await p.click('.seg button:has-text("Month")'); await p.waitForTimeout(500);
    for (let i = 0; i < 3 && !(await p.locator('.fc-event[role=button]').count()); i++) { await p.click('button[aria-label=Next]'); await p.waitForTimeout(500); }
    const before = p.url();
    await p.locator('.fc-event[role=button]').first().click(); await p.waitForSelector('[role=dialog]');
    assert.equal(p.url(), before, 'no redirect'); const txt = await p.locator('[role=dialog]').innerText();
    assert.match(txt, /Open booking/); assert.doesNotMatch(txt, /Tentative|Buffer|leave/i); ok(`${w}px: tapping an event opens details in place, no page change`);
    await p.waitForTimeout(400); const box = await p.locator('[role=dialog]').boundingBox(); assert.ok(box.x >= -1 && box.x + box.width <= w + 1 && box.y >= 0 && box.y + box.height <= 901, 'dialog on screen ' + JSON.stringify(box)); ok(`${w}px: details stay fully on screen`);
    await p.keyboard.press('Escape'); await p.waitForTimeout(200); assert.equal(await p.locator('[role=dialog]').count(), 0); ok(`${w}px: Esc closes it`);
    await p.locator('.fc-event[role=button]').first().click(); await p.waitForSelector('[role=dialog]'); await p.mouse.click(5, 5); await p.waitForTimeout(250);
    assert.equal(await p.locator('[role=dialog]').count(), 0); ok(`${w}px: tapping outside closes it`);
    await p.click('button:has-text("Show")'); await p.waitForSelector('[role=dialog]'); assert.match(await p.locator('[role=dialog]').innerText(), /What to show/); await p.keyboard.press('Escape'); ok(`${w}px: "Show" filter card opens`);
    if (!mobile) { await p.locator('.fc-daygrid-day.fc-day-future:not(:has(.fc-event))').last().click(); await p.waitForSelector('[role=dialog]'); const d = await p.locator('[role=dialog]').innerText(); assert.match(d, /Add booking/); assert.match(d, /Block/i); assert.equal(p.url(), before); ok('1440px: clicking a day opens the day card with Add booking and Block'); await p.keyboard.press('Escape'); }
    await p.screenshot({ path: `/tmp/claude-0/s/253767063526/scratchpad/audit/cal-${w}.png` });
    await ctx.close();
  }
  console.log(`\n${n} calendar checks passed`);
} catch (e) { console.log('✗ FAILED:', e.message); code = 1; } finally { await browser.close(); server.kill(); process.exit(code); }
