// Testing sign-in bypass: off by default, on with PORTAL_TEST_BYPASS=yes, always off once LAUNCH_APPROVED=yes.
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import pg from 'pg';
import { chromium } from 'playwright';
import { resetDatabase } from '../../scripts/db.mjs';
const DB = 'postgres://postgres@localhost:54329/captures_e2e_portal', PORT = 3615, BASE = `http://localhost:${PORT}`;
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
let n = 0; const ok = (s) => console.log('✓', s, ++n && '');
const start = async (extra) => { const s = spawn('node', ['node_modules/next/dist/bin/next', 'start', '-p', String(PORT)], { env: { ...process.env, DATABASE_URL: DB, PORT: String(PORT), SITE_URL: BASE, SETUP_CODE: 'e2e-setup-code-0123456789', ...extra }, stdio: 'ignore' });
  for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); } return s; };
const attempt = async () => { const p = await (await browser.newContext()).newPage(); await p.goto(`${BASE}/admin/login`); return p; };
const submit = async (p) => { await p.evaluate(() => (document.querySelector('form').noValidate = true)); await p.click('button[type=submit]'); await p.waitForTimeout(1500); await p.waitForLoadState('networkidle'); };
let server; let code = 0;
try {
  await resetDatabase(DB); const db = new pg.Client({ connectionString: DB }); await db.connect();
  // 1. default: no bypass
  server = await start({}); let p = await attempt();
  assert.match(p.url(), /\/admin\/setup/); ok('default: empty team still goes to setup (no bypass)');
  server.kill(); await new Promise((r) => setTimeout(r, 800));
  // 2. bypass on, empty team: press Sign in with nothing typed
  server = await start({ PORTAL_TEST_BYPASS: 'yes' }); p = await attempt();
  assert.match(p.url(), /\/admin\/login/); assert.ok(await p.locator('text=Testing mode').first().isVisible()); ok('bypass on: sign-in page shows the testing-mode notice');
  await submit(p); assert.match(p.url(), /\/admin$/); assert.ok(await p.locator('.pt-main h1').first().isVisible()); assert.ok(await p.locator('text=Testing mode').first().isVisible()); ok('bypass on: pressing Sign in with no credentials opens the portal (with a banner)');
  const owners = (await db.query(`select display_name from app.staff_members where role='owner'`)).rows; assert.equal(owners.length, 1); ok('bypass on: a single Test owner was created');
  await p.goto(`${BASE}/admin/pricing`); assert.ok(await p.locator('#h4-plain').isVisible()); ok('bypass on: owner pages (pricing) work');
  await p.locator('button:has-text("Sign out")').first().click({ force: true }).catch(() => {}); await p.waitForTimeout(800);
  server.kill(); await new Promise((r) => setTimeout(r, 800));
  // 3. launch gate wins
  server = await start({ PORTAL_TEST_BYPASS: 'yes', LAUNCH_APPROVED: 'yes' }); p = await attempt();
  assert.equal(await p.locator('text=Testing mode').count(), 0); await submit(p); assert.match(p.url(), /\/admin\/login/); ok('LAUNCH_APPROVED=yes switches the bypass off even if the variable is still set');
  server.kill(); await new Promise((r) => setTimeout(r, 800));
  // 4. variable removed: real credentials required again
  server = await start({}); p = await attempt(); await submit(p); assert.match(p.url(), /\/admin\/login/); assert.equal(await p.locator('text=Testing mode').count(), 0); ok('variable removed: empty sign-in is refused again');
  console.log(`\n${n} bypass checks passed`);
} catch (e) { console.error('✗ FAILED after check', n, '\n', e.message); code = 1; } finally { server?.kill(); await browser.close(); process.exit(code); }
