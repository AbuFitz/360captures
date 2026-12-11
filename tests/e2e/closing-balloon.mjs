/** Generated balloon image QA against a production build. No enquiry submission or database. */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const base='http://127.0.0.1:3623', shots=process.env.BALLOON_SHOTS || '/tmp/360-balloon-images-qa';
const server=spawn('node',['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','-p','3623'],{stdio:'ignore'});
let browser;
try {
  await mkdir(shots,{recursive:true});
  for(let i=0;i<80;i++){try{if((await fetch(base)).ok)break;}catch{}await new Promise(r=>setTimeout(r,200));}
  browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined,args:process.env.CHROMIUM_ARGS?JSON.parse(process.env.CHROMIUM_ARGS):['--no-sandbox'],headless:true});
  const context=await browser.newContext({viewport:{width:1440,height:960},reducedMotion:'reduce'});
  await context.addInitScript(()=>{
    window.__webglRequests=0;
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){if(/webgl/.test(type)){window.__webglRequests++;return null;}return original.call(this,type,...args);};
  });
  const page=await context.newPage(), errors=[], requests=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
  await page.goto(base);
  assert.equal(await page.locator('.stitle .balloon').count(),0);
  assert.deepEqual(await page.locator('.section-index > span').allTextContents(),['01','02','03','04','05','06','07']);
  assert.deepEqual(await page.locator('.spin-controls .balloon').evaluateAll(els=>els.map(el=>el.getAttribute('aria-label'))),['1','2','3']);
  for(const number of await page.locator('.balloon').all()){
    await number.scrollIntoViewIfNeeded();await number.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
    assert.ok(await number.locator('img').evaluateAll(imgs=>imgs.every(img=>img.complete&&img.naturalHeight===320)));
    assert.equal(await number.evaluate(el=>getComputedStyle(el).filter),'none');
  }
  assert.equal(await page.locator('.balloon svg, svg#balloon, filter#balloon, .closing-balloon canvas').count(),0);
  console.log('✓ small folios replace the seven decorative balloon headings; the three experience steps retain generated foil cutouts');
  for(const width of [1440,768,390,375]){
    await page.setViewportSize({width,height:960});
    await page.locator('#how').scrollIntoViewIfNeeded();await page.waitForTimeout(500);
    await page.locator('#how').screenshot({path:`${shots}/steps-${width}.png`});
    await page.locator('.closing-sculpted').scrollIntoViewIfNeeded();
    await page.locator('.closing-balloon img').evaluate(img=>img.decode());await page.waitForTimeout(500);
    const current=await page.locator('.closing-balloon img').evaluate(img=>img.currentSrc);
    assert.ok(current.endsWith(width<900?'360-gold-800.webp':'360-gold-1600.webp'));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`no overflow at ${width}`);
    await page.locator('.closing-sculpted').screenshot({path:`${shots}/closing-${width}.png`});
  }
  assert.equal(await page.evaluate(()=>window.__webglRequests),0,'artwork never creates a WebGL context');
  assert.ok(!requests.some(url=>url.endsWith('.glb')),'no 3D model requested');
  assert.equal(await page.locator('.closing-sculpted a').nth(1).getAttribute('href'),'mailto:info@360captures-events.co.uk');
  await page.locator('.closing-sculpted a').first().click();await page.getByRole('dialog').locator('form').waitFor();
  console.log('✓ responsive image selection, layout, email link and original booking dialog');
  const phone=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const pp=await phone.newPage();await pp.goto(base);await pp.locator('.closing-sculpted').scrollIntoViewIfNeeded();
  await pp.locator('.closing-sculpted a').first().tap();await pp.getByRole('dialog').locator('form').waitFor();
  console.log('✓ touch booking remains accessible');
  const noJS=await browser.newContext({viewport:{width:390,height:844},javaScriptEnabled:false});
  const np=await noJS.newPage();await np.goto(base);
  await np.locator('.closing-sculpted').scrollIntoViewIfNeeded();await np.locator('.closing-balloon img').evaluate(img=>img.decode());
  assert.ok(await np.locator('.closing-balloon img').evaluate(img=>img.complete&&img.naturalWidth===800));
  assert.equal(await np.locator('.closing-balloon canvas').count(),0);
  assert.deepEqual(errors,[],'no unexpected page exceptions');
  console.log(`✓ artwork works without JavaScript or WebGL. Screenshots: ${shots}`);
} finally {await browser?.close();server.kill();}
