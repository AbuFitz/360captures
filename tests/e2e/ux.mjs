// Filters live in a panel; enquiry next-step flow; team photo upload; role help shows only for the chosen role.
import { spawn, execSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const DB = 'postgres://postgres@localhost:54329/captures_e2e_portal', PORT = 3626, BASE = `http://localhost:${PORT}`;
execSync(`node -e "import('./scripts/db.mjs').then(m=>m.resetDatabase('${DB}'))" && node scripts/demo-seed.mjs ${DB}`, { stdio: 'ignore' });
const server = spawn('node', ['node_modules/next/dist/bin/next', 'start', '-p', String(PORT)], { env: { ...process.env, DATABASE_URL: DB, PORT: String(PORT), SITE_URL: BASE }, stdio: 'ignore' });
for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
let n = 0, code = 0; const ok = (s) => console.log('✓', s, ++n && '');
// 1x1 PNG
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
try {
  for (const [w, mobile] of [[390, true], [1440, false]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 880 }, hasTouch: mobile, isMobile: mobile }); const p = await ctx.newPage();
    await p.goto(`${BASE}/admin/login`); await p.fill('#email', 'demo-owner@example.test'); await p.fill('#password', 'demo-password-1'); await p.click('button[type=submit]'); await p.waitForTimeout(1800);
    await p.goto(`${BASE}/admin/enquiries`);
    assert.equal(await p.locator('.fpanel').isVisible(), false); assert.equal(await p.locator('.chip').count(), 0); ok(`${w}px: filter options are hidden until you tap Filters`);
    await p.click('.fbar-btn'); await p.waitForSelector('.fpanel', { state: 'visible' }); await p.click('.fp-row:has-text("Replied")'); await p.click('.fp-foot .btn-primary'); await p.waitForURL(/status=contacted/);
    assert.match(await p.locator('.applied').innerText(), /Replied/); assert.match(await p.locator('.fbar-btn').innerText(), /1/); ok(`${w}px: applying a filter shows a removable chip and a count`);
    await p.click('.achip'); await p.waitForURL((u) => !u.search.includes('status')); ok(`${w}px: removing the chip clears the filter`);
    await p.click('.fbar-btn'); await p.keyboard.press('Escape'); assert.equal(await p.locator('.fpanel').isVisible(), false); ok(`${w}px: Esc closes the filter panel`);
    // enquiry flow
    await p.goto(`${BASE}/admin/enquiries?status=new`);
    const href = await p.locator('a[href^="/admin/enquiries/"]').first().getAttribute('href'); await p.goto(BASE + href);
    assert.match(await p.locator('#ns-h').innerText(), /Reply to/); await p.click('button:has-text("I have replied")'); await p.waitForSelector('#ns-h:has-text("Waiting for")'); ok(`${w}px: "I have replied" moves the enquiry on and updates the next step`);
    await p.click('.ns-more summary'); assert.ok(await p.locator('.ns-opts button:has-text("Decline")').isVisible()); ok(`${w}px: decline and close live under "More options"`);
    // team
    await p.goto(`${BASE}/admin/team`);
    assert.equal(await p.locator('.role-help').count(), 0); const t1 = await p.locator('.role-now').innerText(); await p.selectOption('#role', 'manager'); assert.notEqual(await p.locator('.role-now').innerText(), t1); ok(`${w}px: only the chosen role is explained`);
    if (!mobile) { await p.setInputFiles('#photo-file', { name: 'me.png', mimeType: 'image/png', buffer: PNG }); await p.waitForSelector('.photo-ed img.avatar', { timeout: 8000 }); ok('owner can add a profile photo'); const r = await p.request.get(`${BASE}${await p.locator('.photo-ed img.avatar').getAttribute('src')}`); assert.equal(r.status(), 200); assert.equal(r.headers()['content-type'], 'image/jpeg'); ok('photo is served to signed-in team only, as an image');
      const anon = await fetch(`${BASE}${await p.locator('.photo-ed img.avatar').getAttribute('src')}`); assert.equal(anon.status, 404); ok('signed-out request for a photo is refused');
      await p.click('.photo-ed button:has-text("Remove")'); await p.waitForSelector('.photo-ed span.avatar'); ok('photo can be removed'); }
    await ctx.close();
  }
  console.log(`\n${n} ux checks passed`);
} catch (e) { console.log('✗ FAILED:', e.message); code = 1; } finally { await browser.close(); server.kill(); process.exit(code); }
