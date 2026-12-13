// Customers: list rows open the customer page; the page shows every linked enquiry and booking; New booking prefills; access control; no overflow.
import { spawn, execSync } from 'node:child_process';
import assert from 'node:assert/strict';
import pg from 'pg';
import { chromium } from 'playwright';
const DB = 'postgres://postgres@localhost:54329/captures_e2e_portal', PORT = 3690, BASE = `http://localhost:${PORT}`;
execSync(`node -e "import('./scripts/db.mjs').then(m=>m.resetDatabase('${DB}'))" && node scripts/demo-seed.mjs ${DB}`, { stdio: 'ignore' });
const db = new pg.Client({ connectionString: DB }); await db.connect();
const server = spawn('node', ['node_modules/next/dist/bin/next', 'start', '-p', String(PORT)], { env: { ...process.env, DATABASE_URL: DB, PORT: String(PORT), SITE_URL: BASE }, stdio: 'ignore' });
for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
let n = 0; const ok = (s) => console.log('✓', s, ++n && '');
const login = async (p, email) => { await p.goto(`${BASE}/admin/login`); await p.fill('#email', email); await p.fill('#password', 'demo-password-1'); await p.click('button[type=submit]'); await p.waitForTimeout(1800); };
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
try {
  // a customer with the most linked records
  const top = (await db.query(`select ct.id, ct.name, ct.email, ct.phone,
      (select count(*)::int from app.enquiries e where e.contact_id=ct.id) enq, (select count(*)::int from app.bookings b where b.contact_id=ct.id) bk
    from app.contacts ct order by (select count(*) from app.bookings b where b.contact_id=ct.id) desc, ct.created_at limit 1`)).rows[0];
  assert.ok(top.enq + top.bk >= 2, 'seed has a customer with several records');
  const enqRows = (await db.query(`select public_ref from app.enquiries where contact_id=$1`, [top.id])).rows.map((r) => r.public_ref);
  const bkRows = (await db.query(`select public_ref from app.bookings where contact_id=$1`, [top.id])).rows.map((r) => r.public_ref);

  for (const [w, mobile] of [[1440, false], [768, false], [390, true], [360, true]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, hasTouch: mobile, isMobile: mobile }); const p = await ctx.newPage();
    await login(p, 'demo-owner@example.test');
    // list → click on the far right of the row (not only the name)
    await p.goto(`${BASE}/admin/customers?q=${encodeURIComponent(top.phone)}`); await p.waitForSelector('tr.rowlink');
    const row = p.locator('tr.rowlink').first(); await row.scrollIntoViewIfNeeded(); const box = await row.boundingBox();
    if (mobile) await p.touchscreen.tap(box.x + box.width - 24, Math.max(box.y + 40, 12)); else await p.mouse.click(box.x + box.width - 20, box.y + box.height / 2);
    await p.waitForURL(/\/admin\/customers\/[0-9a-f-]{36}$/, { timeout: 6000 });
    ok(`${w}px: tapping anywhere on a customer row opens their page`);
    assert.equal(await overflow(p), false, 'no sideways scroll'); ok(`${w}px: customer page fits the screen`);
    const body = await p.locator('body').innerText();
    assert.match(body, new RegExp(top.name)); assert.ok(body.includes(top.email) && body.includes(top.phone));
    for (const r of [...enqRows, ...bkRows]) assert.ok(body.includes(r), `${r} listed`);
    ok(`${w}px: shows contact details and all ${enqRows.length} enquiries and ${bkRows.length} bookings`);
    // linked rows open the right record
    if (bkRows.length) { await p.locator('a.crow', { hasText: bkRows[0] }).first().click(); await p.waitForURL(/\/admin\/bookings\/[0-9a-f-]{36}/); assert.match(await p.locator('h1').first().innerText(), new RegExp(bkRows[0])); await p.goBack(); ok(`${w}px: a booking row opens that booking`); }
    if (enqRows.length) { await p.locator('a.crow', { hasText: enqRows[0] }).first().click(); await p.waitForURL(/\/admin\/enquiries\/[0-9a-f-]{36}/); await p.goBack(); ok(`${w}px: an enquiry row opens that enquiry`); }
    // touch target size of the rows
    const small = await p.evaluate(() => [...document.querySelectorAll('a.crow, .qa a, .back')].filter((e) => e.getBoundingClientRect().height < 40).length); assert.equal(small, 0); ok(`${w}px: rows and actions are at least 40px tall`);
    // New booking prefills
    await p.click('a:has-text("New booking")'); await p.waitForURL(/bookings\/new\?contact=/); await p.waitForSelector('#name');
    assert.equal(await p.inputValue('#name'), top.name); assert.equal(await p.inputValue('#email'), top.email); assert.equal(await p.inputValue('#phone'), top.phone); ok(`${w}px: New booking starts with the customer's details filled in`);
    await ctx.close();
  }

  const own = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage(); await login(own, 'demo-owner@example.test');
  // duplicate notice
  const dup = (await db.query(`select lower(email) e, count(*) from app.contacts group by 1 having count(*) > 1 limit 1`)).rows[0];
  if (dup) { const id = (await db.query(`select id from app.contacts where lower(email)=$1 limit 1`, [dup.e])).rows[0].id; await own.goto(`${BASE}/admin/customers/${id}`); assert.match(await own.locator('.notice').first().innerText(), /Possible duplicate/); ok('duplicate records are flagged with links'); }
  // empty / unknown / hostile ids
  const noRecords = (await db.query(`insert into app.contacts (name,email,phone) values ('Lonely Lee','lonely@example.test','07000 111222') returning id`)).rows[0].id;
  await own.goto(`${BASE}/admin/customers/${noRecords}`); const t = await own.locator('body').innerText(); assert.match(t, /No enquiries/); assert.match(t, /Nothing coming up/); ok('a customer with no history shows clear empty states');
  for (const bad of ['not-a-uuid', '00000000-0000-0000-0000-000000000000', "'; drop table app.contacts;--", '%00']) { const r = await own.goto(`${BASE}/admin/customers/${encodeURIComponent(bad)}`); assert.equal(r.status(), 404, bad); }
  assert.equal((await db.query('select count(*)::int c from app.contacts')).rows[0].c > 5, true); ok('unknown or hostile ids return 404 and change nothing');
  // list search still works and shows count
  await own.goto(`${BASE}/admin/customers?q=zzzz-none`); assert.match(await own.locator('body').innerText(), /No customers/); ok('searching with no match shows the empty state');
  // crew and anonymous cannot see customers
  const crew = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage(); await login(crew, 'demo-crew1@example.test');
  const r1 = await crew.goto(`${BASE}/admin/customers/${top.id}`); const crewText = await crew.locator('body').innerText();
  assert.ok(!crewText.includes(top.email) && !crewText.includes(top.phone), 'crew sees no customer contact'); ok(`crew cannot open a customer page (${crew.url().replace(BASE, '')})`);
  const anon = await (await browser.newContext()).newPage(); await anon.goto(`${BASE}/admin/customers/${top.id}`); assert.match(anon.url(), /\/admin\/login/); ok('anonymous visitors are sent to sign in');
  const res = await fetch(`${BASE}/admin/customers/${top.id}`, { redirect: 'manual' }); assert.ok(res.status >= 300 && res.status < 400); ok('direct request without a session redirects and leaks nothing');
} catch (e) { console.log('✗ FAILED:', e.message); process.exitCode = 1; }
finally { await browser.close(); server.kill(); await db.end(); console.log(`${n} customer checks passed`); }
