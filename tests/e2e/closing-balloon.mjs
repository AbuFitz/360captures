/** Production-browser QA for the isolated booking artwork. No database or form submission. */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const base='http://127.0.0.1:3623', shots=process.env.BALLOON_SHOTS || '/tmp/360-balloon-qa';
const server=spawn('node',['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','-p','3623'],{stdio:'ignore'});
let browser;
try {
  await mkdir(shots,{recursive:true});
  for(let i=0;i<80;i++){try{if((await fetch(base)).ok)break;}catch{}await new Promise(r=>setTimeout(r,200));}
  browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined,args:process.env.CHROMIUM_ARGS?JSON.parse(process.env.CHROMIUM_ARGS):['--no-sandbox','--enable-unsafe-swiftshader'],headless:true});
  const context=await browser.newContext({viewport:{width:1440,height:960},reducedMotion:'reduce'});
  // Observe actual GPU draws and model matrices, without exposing debug hooks in the app.
  await context.addInitScript(()=>{
    window.__foilDraws=0;window.__foilMatrices=[];
    const proto=WebGL2RenderingContext.prototype, names=new WeakMap();
    const locate=proto.getUniformLocation;
    proto.getUniformLocation=function(program,name){const location=locate.call(this,program,name);if(location)names.set(location,name);return location;};
    const matrix=proto.uniformMatrix4fv;
    proto.uniformMatrix4fv=function(location,transpose,data,...args){
      if(names.get(location)==='modelViewMatrix'&&this.canvas.closest('.closing-balloon')){window.__foilMatrices.push(Array.from(data));window.__foilMatrices=window.__foilMatrices.slice(-4);}
      return matrix.call(this,location,transpose,data,...args);
    };
    const draw=proto.drawElements;
    proto.drawElements=function(...args){if(this.canvas.closest('.closing-balloon'))window.__foilDraws++;return draw.apply(this,args);};
  });
  const page=await context.newPage(), errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base);await page.waitForTimeout(300);
  assert.equal(await page.locator('.closing-balloon canvas').count(),0,'3D is deferred below the fold');
  await page.locator('.closing-sculpted').scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelector('.closing-balloon')?.dataset.renderer==='webgl');
  await page.waitForTimeout(200);
  const draws=()=>page.evaluate(()=>window.__foilDraws);
  let count=await draws();await page.waitForTimeout(300);assert.equal(await draws(),count,'reduced motion renders no ongoing frames');
  await page.locator('.closing-sculpted').screenshot({path:`${shots}/desktop-1440.png`});
  console.log('✓ lazy loading, WebGL, reduced-motion still frame');

  await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForTimeout(300);
  count=await draws();await page.waitForTimeout(250);assert.ok(await draws()>count,'visible floating scene renders');
  const canvas=page.locator('.closing-balloon canvas');
  const box=await canvas.boundingBox();
  const matrices=()=>page.evaluate(()=>[...window.__foilMatrices].sort((a,b)=>a[12]-b[12]));
  const points=[[.25,.22],[.48,.769],[.811,.50],[.908,.234]];
  for(let i=0;i<4;i++){
    await page.mouse.move(10,10);await page.waitForTimeout(450);
    const [x,y]=points[i], px=box.x+box.width*x,py=box.y+box.height*y;
    await page.mouse.move(px,py);await page.waitForTimeout(50);
    assert.equal(await canvas.evaluate(el=>el.style.cursor),'grab',`character ${i+1} is independently hit-testable`);
    const before=await matrices();
    await page.mouse.down();await page.mouse.up();
    await page.mouse.move(10,10); // release the hover pull while the buoyant impulse settles
    const frameStart=await draws();
    await page.waitForFunction(n=>window.__foilDraws>=n+12,frameStart);
    const after=await matrices();
    assert.ok(Math.abs(after[i][13]-before[i][13])>.025,`character ${i+1} reacts to its own spring impulse`);
  }
  console.log('✓ individual 3 / 6 / 0 / degree raycasts and spring impulses');
  await page.locator('h1').scrollIntoViewIfNeeded();await page.waitForTimeout(200);
  count=await draws();await page.waitForTimeout(300);assert.ok((await draws())-count<=4,'offscreen scene stops drawing after at most one queued frame');
  await page.locator('.closing-sculpted').scrollIntoViewIfNeeded();await page.waitForTimeout(100);
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
  await page.waitForTimeout(100);count=await draws();await page.waitForTimeout(250);assert.ok((await draws())-count<=4,'hidden tab stops drawing after at most one queued frame');
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'));});
  console.log('✓ offscreen and hidden-tab suspension');

  await page.emulateMedia({reducedMotion:'reduce'});
  for(const width of [375,390,768]){
    await page.setViewportSize({width,height:900});await page.locator('.closing-sculpted').scrollIntoViewIfNeeded();await page.waitForTimeout(200);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`no horizontal overflow at ${width}`);
    await page.waitForTimeout(500);
    await page.locator('.closing-sculpted').screenshot({path:`${shots}/phone-tablet-${width}.png`});
  }
  await page.locator('.closing-sculpted a').first().click();
  await page.getByRole('dialog').waitFor();await page.getByRole('dialog').locator('form').waitFor();
  console.log('✓ phone/tablet composition and original booking dialog opens');

  const touch=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const phone=await touch.newPage();await phone.goto(base);await phone.locator('.closing-sculpted').scrollIntoViewIfNeeded();
  await phone.waitForFunction(()=>document.querySelector('.closing-balloon')?.dataset.renderer==='webgl');
  const tb=await phone.locator('.closing-balloon canvas').boundingBox();
  await phone.touchscreen.tap(tb.x+tb.width*.811,tb.y+tb.height*.50);
  await phone.locator('.closing-sculpted a').first().tap();await phone.getByRole('dialog').waitFor();
  console.log('✓ touch interaction retains booking access');

  const fallback=await browser.newContext({viewport:{width:390,height:844}});
  await fallback.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/.test(type)?null:original.call(this,type,...args);};});
  const fp=await fallback.newPage();await fp.goto(base);await fp.locator('.closing-sculpted').scrollIntoViewIfNeeded();
  await fp.waitForFunction(()=>document.querySelector('.closing-balloon')?.dataset.renderer==='fallback');
  assert.ok(await fp.locator('.closing-balloon-fallback').evaluate(el=>el.complete&&el.naturalWidth===1500));
  assert.equal(await fp.locator('.closing-balloon canvas').count(),0);
  await fp.waitForTimeout(1000); // let the site's existing reveal transition finish
  await fp.locator('.closing-sculpted').screenshot({path:`${shots}/no-webgl.png`});
  await fp.locator('.closing-sculpted a').first().click();await fp.getByRole('dialog').waitFor();
  console.log('✓ WebGL-unavailable fallback, booking remains usable');
  const loss=await browser.newContext({viewport:{width:1440,height:960}});
  const lp=await loss.newPage();await lp.goto(base);await lp.locator('.closing-sculpted').scrollIntoViewIfNeeded();
  await lp.waitForFunction(()=>document.querySelector('.closing-balloon')?.dataset.renderer==='webgl');
  await lp.evaluate(()=>document.querySelector('.closing-balloon canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
  await lp.waitForFunction(()=>document.querySelector('.closing-balloon')?.dataset.renderer==='fallback');
  assert.ok(await lp.locator('.closing-balloon-fallback').isVisible());
  console.log('✓ context loss switches to the real-render fallback');
  const assetFail=await browser.newContext({viewport:{width:390,height:844}});
  await assetFail.route('**/360-foil.glb',r=>r.fulfill({status:503,body:'Asset unavailable'}));
  const ap=await assetFail.newPage();await ap.goto(base);await ap.locator('.closing-sculpted').scrollIntoViewIfNeeded();
  await ap.waitForFunction(()=>document.querySelector('.closing-balloon')?.dataset.renderer==='fallback');
  assert.ok(await ap.locator('.closing-balloon-fallback').isVisible());
  console.log('✓ model failure is contained within the artwork');
  const noJS=await browser.newContext({viewport:{width:390,height:844},javaScriptEnabled:false});
  const np=await noJS.newPage();await np.goto(base);await np.locator('.closing-sculpted').scrollIntoViewIfNeeded();
  assert.ok(await np.locator('.closing-balloon-fallback').evaluate(el=>el.complete&&el.naturalWidth===1500));
  console.log('✓ server-rendered image remains available without JavaScript');
  assert.deepEqual(errors,[],'no page errors');
  console.log(`All balloon browser checks passed. Screenshots: ${shots}`);
} finally {await browser?.close();server.kill();}
