// Usage: node scripts/shots.mjs <outDir> <label> <path[,path...]> [widths] [--cookie=name=value]
import { chromium } from 'playwright';
const [out, label, paths, widthsArg = '390,768,1440'] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const cookie = process.argv.find((a) => a.startsWith('--cookie='))?.slice(9);
const base = process.env.BASE || 'http://localhost:3600';
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const w of widthsArg.split(',').map(Number)) {
  const ctx = await b.newContext({ viewport: { width: w, height: w < 600 ? 844 : 900 }, deviceScaleFactor: 1 });
  if (cookie) { const [n, v] = cookie.split('='); await ctx.addCookies([{ name: n, value: v, url: base }]); }
  const page = await ctx.newPage();
  for (const p of paths.split(',')) {
    await page.goto(base + p, { waitUntil: 'networkidle' }); await page.waitForTimeout(1500);
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 140)); } window.scrollTo(0, 0); });
    await page.waitForTimeout(2200);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const name = `${label}-${p.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '') || 'home'}-${w}.png`;
    await page.screenshot({ path: `${out}/${name}`, fullPage: true });
    console.log(name, overflow > 0 ? `OVERFLOW ${overflow}px` : 'ok');
  }
  await ctx.close();
}
await b.close();
