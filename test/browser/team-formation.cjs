'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{spawn}=require('node:child_process');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../..'),base='http://127.0.0.1:8139';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const server=spawn(process.execPath,['tools/preview-server.mjs'],{cwd:root,env:{...process.env,FA_PREVIEW_PORT:'8139'},stdio:'ignore'});
 let browser;
 try {
  for(let i=0;i<80;i++){try{if((await fetch(base+'/version.json')).ok)break;}catch{}await delay(200);}
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,args:['--disable-background-networking','--no-first-run']});
  for(const [width,lang] of [[320,'FR'],[390,'FR'],[430,'EN'],[390,'ZH'],[1366,'FR']]){
   const context=await browser.newContext({viewport:{width,height:844},deviceScaleFactor:1,isMobile:width<600,hasTouch:width<600,serviceWorkers:'block',reducedMotion:'reduce'});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(String(e)));
   await context.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin!==base)return route.abort();if(u.pathname==='/preview-preload.js')return route.fulfill({contentType:'text/javascript',body:'/* isolated fixture */'});return route.continue();});
   await page.goto(base+'/?preview=1&view=team&lang='+lang,{waitUntil:'domcontentloaded'});
   const strip=page.locator('.play-trio'),stations=strip.locator('.play-trio-member'),grips=strip.locator('[data-fa="team-portrait-grip"]');
   await strip.waitFor({timeout:60000});
   await strip.scrollIntoViewIfNeeded();
   const names=()=>stations.locator('.play-member-caption > strong').allTextContents();
   const before=await names();assert.equal(before.length,3);assert.equal(await grips.count(),3);
   const widths=await strip.evaluate(a=>({w:a.clientWidth,scroll:a.scrollWidth,buttons:[...a.querySelectorAll('.stage-slot')].map(b=>[b.offsetWidth,b.offsetHeight])}));
   assert(widths.scroll<=widths.w+1,JSON.stringify(widths));assert(widths.buttons.every(([w,h])=>w>=43&&h>=43),JSON.stringify(widths));
   assert.equal(await strip.locator('[data-move], .team-direct-arrows').count(),0);
   if(width<600){
     if(process.env.FA_TEAM_CAPTURE)await strip.screenshot({path:process.env.FA_TEAM_CAPTURE});
     const drag=await grips.nth(0).boundingBox(),target=await grips.nth(2).boundingBox(),cdp=await context.newCDPSession(page);
     const x=drag.x+drag.width/2,y=drag.y+drag.height/2,tx=target.x+target.width/2,ty=target.y+target.height/2;
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:0}]});
     for(let i=1;i<=16;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(tx-x)*i/16,y:y+(ty-y)*i/16,id:0}]});await delay(24);}
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await delay(200);
     assert.deepEqual(await names(),[before[2],before[1],before[0]]);
     assert.equal(await page.locator('dialog[open]').count(),0,'drag must not open details');
     assert.equal(await page.locator('.entity-detail').count(),0);
     if(width===390&&lang==='FR'){
     // A vertical swipe scrolls the page instead of swapping.
     await strip.scrollIntoViewIfNeeded();const vb=await grips.nth(1).boundingBox(),seq=await names(),scrollBefore=await page.evaluate(()=>scrollY);
     const sx=vb.x+vb.width/2,sy=vb.y+vb.height*.8;
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:sx,y:sy,id:0}]});
     for(let i=1;i<=8;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:sx,y:sy-14*i,id:0}]});await delay(12);}
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await delay(200);
     assert.deepEqual(await names(),seq);assert((await page.evaluate(()=>scrollY))>scrollBefore+10,'vertical swipe must scroll');
     await grips.nth(1).scrollIntoViewIfNeeded();await grips.nth(1).tap();await page.locator('.entity-detail').waitFor();await page.keyboard.press('Escape');await page.locator('.entity-detail').waitFor({state:'hidden'});
     }
   }
   if(width===1366){const a=await grips.nth(0).boundingBox(),z=await grips.nth(2).boundingBox();await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();await page.mouse.move(z.x+z.width/2,z.y+z.height/2,{steps:20});await page.mouse.up();await delay(150);assert.deepEqual(await names(),[before[2],before[1],before[0]]);await grips.nth(1).focus();await page.keyboard.press('Space');await page.keyboard.press('Escape');await delay(150);assert.deepEqual(await names(),[before[2],before[1],before[0]]);assert.equal(await stations.locator('[data-arena-dnd-active=true]').count(),0);}
   await page.locator('.team-slot-action').first().click();
   const dialog=page.locator('dialog.team-replacement-dialog');await dialog.waitFor();
   assert.equal(await dialog.locator('.team-picker-group').count(),2);
   assert.equal(await dialog.locator('[data-swap="true"]').count(),2);
   const box=await dialog.boundingBox();assert(box.x>=0&&box.x+box.width<=width+1&&box.y>=0&&box.y+box.height<=845,JSON.stringify(box));
   assert.equal(await dialog.locator('.team-picker-rank').count(),await dialog.locator('.team-replacement-option').count());
   if(width===390&&lang==='FR'&&process.env.FA_PICK_CAPTURE)await dialog.screenshot({path:process.env.FA_PICK_CAPTURE});
   const swapName=(await names())[1],prior=(await names())[0];
   await dialog.locator('[data-swap="true"]').filter({hasText:swapName}).click();await dialog.waitFor({state:'hidden'});
   assert.equal((await names())[0],swapName);assert.equal((await names())[1],prior);
   await page.locator('.team-slot-action').first().click();
   const reserve=dialog.locator('[data-swap="false"]:enabled').first();const reserveName=await reserve.locator('strong').textContent();
   await reserve.click();await dialog.waitFor({state:'hidden'});assert.equal((await names())[0],reserveName);
   await page.locator('.team-slot-action').first().click();await dialog.locator('.team-picker-close').click();await dialog.waitFor({state:'hidden'});
   assert.equal(await page.locator('.team-slot-action').first().evaluate(e=>e===document.activeElement),true);
   assert.deepEqual(errors,[]);
   console.log(width,lang,'formation, swap, reserve, focus passed');await context.close();
  }
 }finally{if(browser)await browser.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
