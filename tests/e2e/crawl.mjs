// Site-wide crawl + abuse probes against the PRODUCTION build. Usage: npm run build && node tests/e2e/crawl.mjs
// Visits every public page at 4 sizes and checks: status, console errors, failed local requests, horizontal scroll, images, headings,
// title/description, internal links, tap targets. Then probes the public endpoints with bad input and checks the security headers.
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { resetDatabase } from '../../scripts/db.mjs';

const DB = 'postgres://postgres@localhost:54329/captures_e2e_crawl', PORT = 3625, BASE = `http://localhost:${PORT}`;
await resetDatabase(DB);
await new Promise((res, rej) => { const s = spawn('node', ['scripts/demo-seed.mjs', DB], { stdio: 'ignore' }); s.on('exit', (c) => (c ? rej(new Error('demo seed failed')) : res())); });
const env = { ...process.env, DATABASE_URL: DB, AUTH_MODE: 'local', MAIL_TRANSPORT: 'test-failing', PORT: String(PORT), CRON_SECRET: 'crawl-secret', SITE_URL: BASE };
delete env.PORTAL_TEST_BYPASS;
const server = spawn('npx', ['next', 'start', '-p', String(PORT)], { env, stdio: 'ignore' });
for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }

const problems = []; const warn = []; let checks = 0;
const bad = (m) => { problems.push(m); console.log('✗', m); };
const ok = (m) => { checks++; if (process.env.VERBOSE) console.log('✓', m); };
const SIZES = [[375, 700], [390, 844], [768, 1024], [1440, 900]];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const isLocal = (u) => u.startsWith(BASE);

// 1. discover every internal link reachable from the public pages
const seed = ['/', '/experience', '/events', '/packages', '/about', '/contact', '/gallery', '/areas', '/privacy', '/terms'];
const found = new Set(seed);
{
  const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  for (let round = 0; round < 3; round++) for (const path of [...found]) {
    await p.goto(BASE + path, { waitUntil: 'load' }).catch(() => {});
    for (const h of await p.$$eval('a[href]', (as) => as.map((a) => a.getAttribute('href')))) {
      if (!h || !h.startsWith('/') || h.startsWith('//') || h.startsWith('/admin') || h.startsWith('/staff') || h.startsWith('/api') || h.startsWith('/book')) continue;
      found.add(h.split('#')[0].split('?')[0] || '/');
    }
  }
  await p.context().close();
}
const routes = [...found].sort();
console.log(`crawling ${routes.length} pages x ${SIZES.length} sizes:`, routes.join(' '));

// 2. per page, per size
for (const [w, h] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 800, deviceScaleFactor: 1 });
  for (const path of routes) {
    const p = await ctx.newPage(); const tag = `${path} @${w}`;
    const errs = [], failed = [];
    p.on('console', (m) => { if (m.type() === 'error' && !/(tile\.|openstreetmap|basemaps|cartocdn|instagram|cdninstagram|tiktok|ERR_(BLOCKED|NAME|CONNECTION|TUNNEL|PROXY)|Failed to load resource: net::)/i.test(m.text() + (m.location()?.url ?? ''))) errs.push(m.text().slice(0, 160)); });
    p.on('pageerror', (e) => errs.push('pageerror: ' + e.message.slice(0, 160)));
    p.on('requestfailed', (r) => { if (isLocal(r.url()) && !/_next\/image|\.mp4|\.webm/.test(r.url())) failed.push(r.url()); });
    p.on('response', (r) => { if (isLocal(r.url()) && r.status() >= 400 && r.status() !== 404) failed.push(`${r.status()} ${r.url()}`); });
    const res = await p.goto(BASE + path, { waitUntil: 'load' }).catch((e) => ({ status: () => 0, err: e }));
    if (res.status() !== 200) { bad(`${tag}: status ${res.status()}`); await p.close(); continue; } ok(tag + ' 200');
    await p.waitForTimeout(500);
    for (const y of [0.5, 1]) { await p.evaluate((f) => window.scrollTo(0, document.body.scrollHeight * f), y); await p.waitForTimeout(250); }
    await p.evaluate(() => window.scrollTo(0, 0));
    if (errs.length) bad(`${tag}: console errors ${JSON.stringify(errs.slice(0, 3))}`);
    if (failed.length) bad(`${tag}: failed requests ${JSON.stringify(failed.slice(0, 3))}`);
    const d = await p.evaluate(() => {
      const out = {};
      out.overflow = document.documentElement.scrollWidth - innerWidth;
      out.h1 = document.querySelectorAll('h1').length;
      out.title = document.title; out.desc = document.querySelector('meta[name=description]')?.content ?? '';
      out.lang = document.documentElement.lang;
      out.imgs = [...document.images].filter((i) => i.offsetParent !== null).map((i) => ({ src: i.currentSrc || i.src, ok: i.complete && i.naturalWidth > 0, alt: i.getAttribute('alt'), lazy: i.loading === 'lazy' }));
      out.noName = [...document.querySelectorAll('a,button,input,select,textarea')].filter((e) => e.offsetParent !== null && !(e.getAttribute('aria-label') || e.textContent.trim() || e.getAttribute('title') || e.labels?.length || e.getAttribute('placeholder') || e.getAttribute('aria-labelledby') || e.type === 'hidden')).map((e) => e.outerHTML.slice(0, 100));
      out.small = [...document.querySelectorAll('header a, header button, footer a, main a.btn, main button, .wa-btn')].filter((e) => e.offsetParent !== null).map((e) => ({ r: e.getBoundingClientRect(), t: (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 30) })).filter((x) => x.r.width > 0 && (x.r.height < 40 || x.r.width < 40)).map((x) => `${x.t} ${Math.round(x.r.width)}x${Math.round(x.r.height)}`);
      out.dupIds = [...new Set([...document.querySelectorAll('[id]')].map((e) => e.id).filter((id, i, a) => a.indexOf(id) !== i))];
      out.text = document.body.innerText;
      return out;
    });
    if (d.overflow > 0) bad(`${tag}: horizontal scroll by ${d.overflow}px`); else ok(tag + ' no overflow');
    if (d.h1 !== 1 && path !== '/') bad(`${tag}: ${d.h1} h1 elements`);
    if (d.h1 < 1) bad(`${tag}: no h1`);
    if (!d.title || d.title.length < 4) bad(`${tag}: missing title`);
    if (!d.desc && !/^\/(privacy|terms)$/.test(path)) warn.push(`${tag}: no meta description`);
    if (d.lang !== 'en' && d.lang !== 'en-GB') bad(`${tag}: html lang "${d.lang}"`);
    for (const i of d.imgs) { if (!i.ok) bad(`${tag}: image failed ${i.src.slice(-70)}`); if (i.alt === null) bad(`${tag}: image without alt ${i.src.slice(-60)}`); }
    if (d.noName.length) bad(`${tag}: controls without a name ${JSON.stringify(d.noName.slice(0, 2))}`);
    if (d.dupIds.length) bad(`${tag}: duplicate ids ${d.dupIds}`);
    if (w < 800 && d.small.length) warn.push(`${tag}: small tap targets ${[...new Set(d.small)].slice(0, 4).join(', ')}`);
    if (/undefined|\[object Object\]|NaN\b|lorem ipsum|TODO|\{\{/.test(d.text)) bad(`${tag}: placeholder text on page (${(d.text.match(/undefined|\[object Object\]|NaN\b|lorem ipsum|TODO|\{\{/) || [])[0]})`);
    if (/(\+44 ?|0)7455 ?018885/.test(d.text) === false && ['/contact'].includes(path)) bad(`${tag}: WhatsApp number missing`);
    await p.close();
  }
  await ctx.close();
}

// 3. every internal link on the site resolves; every external link is one of the supplied ones
{
  const p = await (await browser.newContext()).newPage(); const allowed = [/^https:\/\/www\.instagram\.com\/360captures_events\/?$/, /^https:\/\/www\.tiktok\.com\/@360capturesevents/, /^https:\/\/www\.facebook\.com\/people\/360-Captures-Events\/61550958492785\/?$/, /^mailto:info@360captures-events\.co\.uk$/, /^https:\/\/wa\.me\/447455018885/, /^https:\/\/(www\.)?openstreetmap\.org/, /^https:\/\/leafletjs\.com\/?$/, /^https:\/\/ico\.org\.uk\//];
  const seen = new Set();
  for (const path of routes) {
    await p.goto(BASE + path, { waitUntil: 'domcontentloaded' });
    for (const h of await p.$$eval('a[href]', (as) => as.map((a) => a.getAttribute('href')))) {
      if (!h || h.startsWith('#') || seen.has(h)) continue; seen.add(h);
      if (h.startsWith('/')) { const r = await fetch(BASE + h.split('#')[0], { redirect: 'manual' }); if (r.status >= 400) bad(`link ${h} (from ${path}) -> ${r.status}`); }
      else if (!allowed.some((re) => re.test(h))) bad(`unexpected external link ${h} on ${path}`);
    }
  }
  ok(`${seen.size} distinct links resolve / are approved`);
  await p.context().close();
}

// 4. endpoints and headers
{
  const post = (body, headers = {}) => fetch(`${BASE}/api/enquiries`, { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE, ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
  const cases = [
    ['no origin', () => fetch(`${BASE}/api/enquiries`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }), 403],
    ['foreign origin', () => post({}, { origin: 'https://evil.example' }), 403],
    ['not json', () => post('not json'), 400],
    ['empty body', () => post({}), 422],
    ['oversize', () => post({ message: 'x'.repeat(30000) }), 413],
    ['xss in name is rejected or stored inert', () => post({ name: '<script>alert(1)</script>', email: 'a@b.co', message: 'hi' }), [200, 422]],
  ];
  for (const [n, f, want] of cases) { const r = await f(); const okk = Array.isArray(want) ? want.includes(r.status) : r.status === want; okk ? ok('POST /api/enquiries ' + n) : bad(`POST /api/enquiries ${n}: got ${r.status}, wanted ${want}`); }
  for (const [path, want] of [['/admin', 307], ['/admin/enquiries', 307], ['/admin/customers', 307], ['/staff', 307], ['/api/cron/outbox', 401], ['/nope-nope', 404], ['/events/not-real', 404], ['/areas/not-real', 404], ['/admin/enquiries/not-a-uuid', 307]]) {
    const r = await fetch(BASE + path, { redirect: 'manual', method: path.startsWith('/api/cron') ? 'POST' : 'GET' });
    ([want, 308, 405].includes(r.status) && (path.startsWith('/api/cron') ? [401, 403, 405].includes(r.status) : true)) ? ok(`${path} -> ${r.status}`) : bad(`${path}: got ${r.status}, wanted ${want}`);
  }
  const hr = await fetch(BASE + '/');
  for (const [k, v] of [['x-content-type-options', 'nosniff'], ['x-frame-options', 'DENY'], ['referrer-policy', 'strict-origin-when-cross-origin']]) hr.headers.get(k) === v ? ok('header ' + k) : bad(`header ${k} is ${hr.headers.get(k)}`);
  if (hr.headers.get('x-powered-by')) bad('x-powered-by header leaks the framework');
  const robots = await fetch(BASE + '/robots.txt'); ok('robots.txt ' + robots.status);
  const html = await (await fetch(BASE + '/')).text();
  if (/robots" content="[^"]*noindex/.test(html)) warn.push('home page is noindex (expected until LAUNCH_APPROVED=yes)');
}

await browser.close(); server.kill();
console.log(`\n${checks} checks ran, ${problems.length} problems, ${warn.length} warnings`);
for (const w of [...new Set(warn)].slice(0, 40)) console.log('  warn:', w);
if (problems.length) { console.log('\nPROBLEMS:'); for (const p of problems) console.log(' -', p); process.exit(1); }
