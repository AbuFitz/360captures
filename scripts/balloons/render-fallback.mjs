// Capture the real WebGL sculpture with a transparent background, not generated artwork.
// Run after npm run build. CHROMIUM may point to an installed Chromium binary.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
const base = 'http://127.0.0.1:3622';
const server = spawn('node', ['node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '-p', '3622'], { stdio: 'ignore' });
let browser;
try {
  for (let i = 0; i < 80; i++) { try { if ((await fetch(base)).ok) break; } catch {} await new Promise(r => setTimeout(r, 200)); }
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: process.env.CHROMIUM_ARGS ? JSON.parse(process.env.CHROMIUM_ARGS) : ['--no-sandbox', '--enable-unsafe-swiftshader'], headless: true });
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' });
  await page.goto(base);
  await page.locator('.closing-sculpted').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector('.closing-balloon')?.dataset.renderer === 'webgl');
  await page.addStyleTag({ content: `html, body, .site, .closing-sculpted { background: transparent !important; }
    .closing-sculpted { padding: 0 !important; min-height: 0 !important; display: block !important; }
    .closing-sculpted > .in, .closing-sculpted::before, .closing-balloon::after { display: none !important; }
    .closing-balloon { width: 1500px !important; height: 860px !important; position: relative !important; inset: auto !important; }` });
  await page.locator('.closing-balloon').scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  await page.locator('.closing-balloon canvas').screenshot({ path: '/tmp/360-foil-fallback.png', omitBackground: true });
  console.log('Rendered /tmp/360-foil-fallback.png (1500 × 860). Convert to WebP with Pillow.');
} finally { await browser?.close(); server.kill(); }
