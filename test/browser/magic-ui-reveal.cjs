'use strict';
// Actual loopback Forge preview, real components/assets and UI; only the rank draw
// and cinema completion are test fixtures. No authenticated account or API request.
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
const {spawn}=require('node:child_process');const {once}=require('node:events');
const ROOT=path.resolve(__dirname,'../..');
const {chromium}=require('playwright-core');
const PORT=8193,base='http://127.0.0.1:'+PORT;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let server,browser;
async function fixture(width,systemReduced,gameReduced) {
 const context=await browser.newContext({viewport:{width,height:844},deviceScaleFactor:1,
  isMobile:width<800,hasTouch:width<800,locale:'fr-FR',reducedMotion:systemReduced?'reduce':'no-preference',serviceWorkers:'block'});
 const errors=[],blockedWrites=[];
 await context.route('**/*',async r=>{
  const u=new URL(r.request().url()), method=r.request().method();
  if(u.origin!==base||!['GET','HEAD'].includes(method)){if(!['GET','HEAD'].includes(method))blockedWrites.push(method+" "+u.pathname);return r.abort();}
  if(u.pathname==='/preview-preload.js')return r.fulfill({contentType:'text/javascript',body:'/* source fixture, no catalogue preload */'});
  return r.continue();
 });
 try{
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/?preview=1&view=forge&lang=FR',{waitUntil:'domcontentloaded'});
  const trigger=page.locator('.forge-summon-trigger');await trigger.waitFor({state:'visible',timeout:45000});
  const stage=page.locator('.forge-summon-stage');
  assert.equal(await stage.locator('.fa-magic-beam-overlay,.fa-magic-beam-static').count(),0);
  await page.evaluate(game=>{window.FA_DATA.rollRank=()=> 'S';window.FA_FORGE_CINE.play=o=>{window.__magicReveal=o.onDone;};document.documentElement.dataset.reducedMotion=String(game);},gameReduced);
  await trigger.click();
  await page.waitForFunction(()=>typeof window.__magicReveal==='function');
  assert.equal(await stage.locator('.fa-magic-beam-overlay,.fa-magic-beam-static').count(),0,'no beam during cinema');
  await page.evaluate(game=>{document.documentElement.dataset.reducedMotion=String(game);window.__magicReveal();},gameReduced);
  await page.waitForFunction(()=>document.querySelector('.forge-summon-stage')?.dataset.magicReveal==='true');
  await stage.scrollIntoViewIfNeeded();
  const reduced=systemReduced||gameReduced;
  if(reduced){
   await stage.locator('.fa-magic-beam-static').waitFor();
   assert.equal(await stage.locator('.fa-magic-beam-runner').count(),0);
   await page.evaluate(()=>document.documentElement.dataset.reducedMotion='false');
   await sleep(120);
   assert.equal(await stage.locator('.fa-magic-beam-runner').count(),0,'do not replay if preference changes back');
  }else{
   const runner=stage.locator('.fa-magic-beam-runner');await runner.waitFor({state:'visible',timeout:5000});
   const first=await runner.evaluate(e=>getComputedStyle(e).offsetDistance);await sleep(250);
   const second=await runner.evaluate(e=>getComputedStyle(e).offsetDistance);assert.notEqual(first,second,'real motion advances');
   assert.equal(await stage.locator('.fa-magic-beam-overlay').evaluate(e=>getComputedStyle(e).pointerEvents),'none');
   if(width===390){await stage.screenshot({path:process.env.FA_UI_CAPTURE||'magic-ui-forge-s-test.png'});await page.evaluate(()=>document.documentElement.dataset.reducedMotion='true');await stage.locator('.fa-magic-beam-static').waitFor();assert.equal(await runner.count(),0);await page.evaluate(()=>document.documentElement.dataset.reducedMotion='false');await sleep(100);assert.equal(await runner.count(),0,'never restart same reveal');}
   else {await runner.waitFor({state:'detached',timeout:6500});assert.equal(await stage.locator('.fa-magic-beam-overlay').count(),0,'one cycle then unmount');}
  }
  assert.equal(await stage.locator('.rank-card').count(),1);
  const x=await stage.boundingBox();assert.ok(x.x>=-1&&x.x+x.width<=width+1,'no horizontal clipping');
  await page.evaluate(()=>{window.FA_DATA.rollRank=()=> 'B';window.__magicReveal=null;});
  await trigger.click();await page.waitForFunction(()=>typeof window.__magicReveal==='function');await page.evaluate(()=>window.__magicReveal());
  await page.waitForFunction(()=>document.querySelector('.forge-summon-stage')?.dataset.forged==='true');
  assert.equal(await stage.locator('.fa-magic-beam-overlay,.fa-magic-beam-static').count(),0,'rank B has no effect');
  assert.deepEqual(errors,[]);assert.deepEqual(blockedWrites,[],'no attempted network writes');
  console.log('Magic UI actual Forge preview: passed', {width,systemReduced,gameReduced});
 }finally{await context.close();}
}
(async()=>{
 server=spawn(process.execPath,['tools/preview-server.mjs'],{cwd:ROOT,windowsHide:true,env:{...process.env,FA_PREVIEW_PORT:String(PORT)},stdio:['ignore','pipe','inherit']});
 try{
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('preview server failed');})]);
  browser=await chromium.launch({executablePath:process.env.FA_CHROME_PATH||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined),headless:true,args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
  await fixture(390,false,false);
  await fixture(1366,false,false);
  await fixture(320,true,false);
  await fixture(390,false,true);
 }finally{if(browser)await browser.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
