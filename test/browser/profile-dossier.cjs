'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
const {chromium}=require('playwright-core');
const ROOT=path.resolve(__dirname,'../..');
const base='http://127.0.0.1:8138';
const sleep=t=>new Promise(r=>setTimeout(r,t));
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const qa=path.join(ROOT,'qa','new-interface');
(async()=>{
 fs.mkdirSync(qa,{recursive:true});
 const server=spawn(process.execPath,['tools/preview-server.mjs'],{cwd:ROOT,env:{...process.env,FA_PREVIEW_PORT:'8138'},stdio:'ignore',windowsHide:true});
 let browser;
 try {
  for(let i=0;i<60;i++){try{if((await fetch(base+'/version.json')).ok)break;}catch{}await sleep(250)}
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--disable-background-networking','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost','--enable-unsafe-swiftshader']});
  let checked=0;
  for(const [w,h,lang,tier,filled,reduced] of [[320,568,'FR','G2',false,false],[390,844,'FR','G2',false,false],[430,932,'EN','G1',true,false],[844,390,'FR',null,true,true],[1366,768,'FR','G2',true,false],[320,568,'ZH',null,true,true],[390,844,'FR','G2',false,true]]){
   const context=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:w<600,hasTouch:w<600,serviceWorkers:'block',reducedMotion:reduced?'reduce':'no-preference'});
   const page=await context.newPage(),errors=[],outside=[];
   page.on('pageerror',e=>errors.push(String(e)));
   await context.route('**/*',async r=>{
    const url=new URL(r.request().url());
    if(url.origin!==base){outside.push(url.href);return r.abort();}
    if(url.pathname==='/preview-preload.js')return r.fulfill({contentType:'text/javascript',body:'/* fixture */'});
    if(url.pathname==='/build/app.js'){
     let b=read('build/app.js');
     const marker="playerName: '',";
     assert.equal(b.split(marker).length,2);
     b=b.replace(marker,'playerName: '+JSON.stringify(filled?'Long-Test-Player-Identity-For-Small-Display':'Arthefacte.fb')+', playerTitle: '+JSON.stringify(filled?'Titre de démonstration':'')+', ordinalName: '+JSON.stringify(filled?'example-long-ordinal.fb':'')+', lpTier: '+JSON.stringify(tier)+', lpFa: '+(filled&&tier?500000:'null')+',');
     return r.fulfill({contentType:'text/javascript',body:b});
    }
    // Same live heading surface: suppress the local-only forged room accent for this test.
    if(url.pathname==='/build/design-layout.js'){
     let b=read('build/design-layout.js');
     const before=b; b=b.replace(/const room = \(window\.FA_LOCAL_PREVIEW[^;]+;/,'const room = undefined;');
     assert.notEqual(b,before);
     return r.fulfill({contentType:'text/javascript',body:b});
    }
    if(!['GET','HEAD'].includes(r.request().method()))return r.abort();
    return r.continue();
   });
   await page.goto(base+'/?preview=1&view=perso&lang='+lang,{waitUntil:'domcontentloaded',timeout:60000});
   const card=page.locator('.profile-dossier');await card.waitFor({timeout:60000});
   await page.waitForFunction(()=>getComputedStyle(document.querySelector('.profile-id-hero')).display==='grid');
   await page.evaluate(()=>document.fonts.ready);
   await page.locator('.profile-dossier').scrollIntoViewIfNeeded();
   if(!reduced){await page.waitForFunction(()=>document.querySelector('.profile-emblem-fallback').complete,{timeout:10000});}
   await sleep(900);
   const v=await page.evaluate(()=>{
    const card=document.querySelector('.profile-dossier'),hero=card.querySelector('.profile-id-hero'),grid=document.querySelector('.profile-roster');
    const rect=e=>e.getBoundingClientRect();
    return {width:innerWidth,scroll:document.documentElement.scrollWidth,cardH:Math.round(rect(card).height),cardW:Math.round(rect(card).width),heroH:Math.round(rect(hero).height),nav:[...document.querySelectorAll('.design-identity-links button')].map(e=>({h:rect(e).height,w:rect(e).width,scroll:e.scrollWidth,client:e.clientWidth})),canvas:card.querySelectorAll('canvas').length,pickerCols:getComputedStyle(grid).gridTemplateColumns,images:[...card.querySelectorAll('img')].every(e=>e.complete&&e.naturalWidth>0),details:card.querySelector('.profile-id-facts').innerText,lp:card.querySelector('.profile-lp-chip')?.innerText||null};
   });
   assert(v.scroll<=w+1,JSON.stringify(v));assert(v.nav.length===3&&v.nav.every(x=>x.h>=43&&x.scroll<=x.client+1),JSON.stringify(v));assert(v.canvas===(reduced?0:1));assert(v.images);assert.equal(!!v.lp,!!tier);
   assert(v.cardH<(filled?490:380),JSON.stringify(v));
   if(w===390&&lang==='FR'&&!filled&&!reduced){await page.evaluate(()=>document.querySelector('.page-heading').scrollIntoView({block:'start'}));await sleep(3000);await page.screenshot({path:path.join(qa,'profil-v708-mobile.png')});}
   if(w===1366){await page.screenshot({path:path.join(qa,'profil-v708-desktop.png')});}
   const picker=page.locator('.profile-roster .profile-entity');assert(await picker.count()>0);await picker.first().click();
   assert.equal(await picker.first().getAttribute('aria-pressed'),'true');
   await page.locator('#profile-new-entity-name').fill('Test preview');
   assert.equal(await page.locator('.profile-name-form button[type=submit]').isEnabled(),true);
   await page.locator('.profile-switch button').nth(1).click();await page.locator('.profile-title-form').waitFor();
   await page.locator('#profile-new-title').fill('Test');
   assert.equal(await page.locator('.profile-title-confirm').isEnabled(),true);
   await page.locator('.profile-switch button').first().click();await picker.first().waitFor();
   for(const [i,target] of [[0,'lien'],[1,'parrainage'],[2,'options']]){
    await page.locator('.design-identity-links button').nth(i).click();
    await page.locator('.design-'+target).waitFor();
    await page.goto(base+'/?preview=1&view=perso&lang='+lang,{waitUntil:'domcontentloaded'});await card.waitFor();
   }
   assert.deepEqual(errors,[]);console.log(JSON.stringify({w,h,lang,tier,reduced,...v,externalBlocked:outside.length}));checked++;await context.close();
  }
  console.log('Profile scenarios passed: '+checked);
 }finally{await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
