'use strict';
// Mock-browser fixture for the actual DesignModels source. No authenticated account,
// server mutations, or generated build edits. Requires separately installed esbuild
// 0.28.2 and Playwright core; optional executable path for local Chrome.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..');
const compiled=process.env.FA_REACT_BITS_USE_BUILD==='1';
const {chromium}=require(process.env.FA_PLAYWRIGHT_PATH||'playwright-core');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const code=compiled?read('build/design-progress.js'):require(process.env.FA_ESBUILD_PATH||'esbuild').transformSync(read('design-progress.jsx'),{loader:'jsx',jsx:'transform'}).code;
const origin='http://fa-react-bits.test';
const scripts=['vendor/react.production.min.js','vendor/react-dom.production.min.js','data.js','i18n.js','core-ui.js','fixture-globals.js','design-progress-fixture.js','fixture-render.js'];
const globals=`window.fixtureCalls=[]; window.useFA=()=>({actions:{setView:view=>window.fixtureCalls.push(view)}});window.rarityLabel=r=>window.FA_I18N.t(r);
window.RelicIcon=window.CoreIcon=({type})=>React.createElement("span",{style:{display:"inline-block",width:36,height:36,background:"#455c65"},title:type});
window.RelicViewer=window.CoreViewer=({type})=>React.createElement("div",{"data-fixture-viewer":type,style:{width:120,height:120,background:"#213d40"}});`;
const render=`const params=new URLSearchParams(location.search),lang=params.get('lang')||'FR'; window.FA_I18N.setLang(lang);ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(window.DesignModels,{kind:params.get('kind')||'relic'}));`;
const css=read('index.html').matchAll(/<link rel="stylesheet" href="([^"]+)"/g);
const styles=[...css].map(m=>'<link rel="stylesheet" href="/'+m[1]+'">').join('');
function html(enhanced){return '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'self\';script-src \'self\';style-src \'self\' \'unsafe-inline\';img-src \'self\' data:;font-src \'self\';connect-src \'none\'"><title>FA React Bits fixture</title>'+styles+(enhanced?'<link rel="stylesheet" href="/vendor/react-bits-fa.css">':'')+'</head><body class="design-client"><div id="root"></div><div style="height:600px" aria-hidden="true"></div>'+scripts.flatMap(s=>s==='data.js'&&enhanced?['vendor/react-bits-fa.js',s]:[s]).map(s=>'<script src="/'+s+'"></script>').join('')+'</body></html>'}
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.woff':'font/woff','.svg':'image/svg+xml'};
async function fixture(browser,{width=390,lang='FR',enhanced=true,reduce='no-preference',kind='relic',unsupported=false}={}){
 const page=await browser.newPage({viewport:{width,height:844},deviceScaleFactor:1,isMobile:width<651,hasTouch:width<651,reducedMotion:reduce});
 const errors=[],external=[];page.on('pageerror',e=>errors.push(String(e)));
 if(unsupported)await page.addInitScript(()=>{window.IntersectionObserver=undefined});
 await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==origin){external.push(u.origin);return r.abort()}const n=u.pathname.slice(1);if(n==='')return r.fulfill({contentType:'text/html',body:html(enhanced)});if(n==='fixture-globals.js')return r.fulfill({contentType:'application/javascript',body:globals});if(n==='design-progress-fixture.js')return r.fulfill({contentType:'application/javascript',body:code});if(n==='fixture-render.js')return r.fulfill({contentType:'application/javascript',body:render});const p=path.resolve(root,n);if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile())return r.fulfill({status:404,body:''});return r.fulfill({contentType:types[path.extname(p)]||'application/octet-stream',body:fs.readFileSync(p)})});
 await page.goto(origin+'/?lang='+lang+'&kind='+kind);
 await page.locator('.market-specimen').first().waitFor();
 if(kind==='relic'){
   const label=await page.evaluate(()=>window.FA_I18N.t('RELIC_PRISM_MATRIX'));
   const button=page.locator('.market-specimen').filter({hasText:label});assert.equal(await button.count(),1);
   await button.click();assert.equal(await button.getAttribute('aria-pressed'),'true');
   assert.equal(await page.getByRole('heading',{name:label,exact:true}).count(),1);
   assert.equal(await page.locator('[data-fixture-viewer]').getAttribute('data-fixture-viewer'),'prism_matrix');
 }
 await page.evaluate(()=>document.fonts.ready);
 return {page,errors,external};
}
const dims=page=>page.evaluate(()=>{const e=document.querySelector('.market-artifact-copy'),h=e.querySelector('h3'),b=e.querySelector('.market-forge-link'),m=document.querySelector('.market-display-model');const box=x=>{const {x:a,y,width,height}=x.getBoundingClientRect();return [a,y,width,height]};return {copy:box(e),title:box(h),button:box(b),model:box(m),viewport:innerWidth,scroll:document.documentElement.scrollWidth,react:React.version}});
const close=async f=>{assert.deepEqual(f.errors,[]);assert.deepEqual(f.external,[]);await f.page.close()};
(async()=>{const browser=await chromium.launch({executablePath:process.env.FA_CHROME_PATH||(process.platform==='win32'&&fs.existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe')?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined),headless:true,args:['--disable-background-networking','--no-first-run']});let cases=0;try{
 for(const [width,lang] of [[320,'FR'],[390,'EN'],[1366,'ZH']]){
  const base=await fixture(browser,{width,lang,enhanced:false});const cand=await fixture(browser,{width,lang});
  assert.equal(await base.page.locator('.spotlight-card').count(),0);
  assert.equal(await cand.page.locator('.fa-rb-market-spotlight').count(),1);
  assert.equal(await cand.page.locator('.shiny-text').count(),1);
  // aria-hidden glow is decorative and must not duplicate accessible title.
  assert.equal(await cand.page.locator('.shiny-text__glow').getAttribute('aria-hidden'),'true');
  await cand.page.locator('.market-artifact').scrollIntoViewIfNeeded();
  await base.page.locator('.market-artifact').scrollIntoViewIfNeeded();
  const a=await dims(base.page),b=await dims(cand.page);
  assert.equal(a.react,b.react);assert.equal(b.viewport,b.scroll);
  for(const key of ['copy','title','button','model'])for(const i of [2,3])assert(Math.abs(a[key][i]-b[key][i])<=2,key+' size changed '+a[key]+' vs '+b[key]);
  const spot=cand.page.locator('.fa-rb-market-spotlight');
  assert.equal(await spot.evaluate(e=>getComputedStyle(e).pointerEvents),'none');
  if(width===390){
    // Touch/pointer must animate the real decorative layer and not intercept controls.
    await cand.page.waitForTimeout(1400);
    const box=await spot.boundingBox();const cdp=await cand.page.context().newCDPSession(cand.page);
    const x=Math.round(box.x+10),y=Math.round(box.y+30);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+65,y:y+4}]});
    await cand.page.waitForTimeout(100);
    const first=await spot.locator('.spotlight-card__light').evaluate(el=>el.style.background);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+130,y:y+8}]});
    await cand.page.waitForTimeout(130);
    const second=await spot.locator('.spotlight-card__light').evaluate(el=>el.style.background);
    assert.notEqual(first,second,'touch gradient unchanged');
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    // The effect settles once the entrance and pointer movement finish.
    await cand.page.waitForFunction(()=>Number(document.querySelector('.fa-rb-market-spotlight .spotlight-card__light').style.opacity)<0.02);
    const settled=await spot.locator('.spotlight-card__light').evaluate(el=>el.style.background);
    await cand.page.waitForTimeout(140);
    assert.equal(await spot.locator('.spotlight-card__light').evaluate(el=>el.style.background),settled);
    // Actual vertical touch scrolling remains browser-controlled.
    await spot.scrollIntoViewIfNeeded();
    const before=await cand.page.evaluate(()=>scrollY),r=await spot.boundingBox();
    const vx=Math.round(r.x+r.width/2), vy=Math.round(r.y+Math.min(r.height-20,140));
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:vx,y:vy}]});
    for(let i=1;i<=5;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:vx,y:vy-i*20}]});await cand.page.waitForTimeout(35);}
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await cand.page.waitForFunction(before=>scrollY>before,before);
    // Game option changes live; existing navigation control must not be remounted.
    const handle=await cand.page.locator('.market-forge-link').elementHandle();
    await cand.page.evaluate(()=>document.documentElement.dataset.reducedMotion='true');
    await cand.page.locator('.fa-rb-market-spotlight').waitFor({state:'detached'});
    assert.equal(await cand.page.locator('.shiny-text').count(),0);
    assert.equal(await handle.evaluate(e=>e.isConnected),true);
    await cand.page.evaluate(()=>document.documentElement.dataset.reducedMotion='false');
    await cand.page.locator('.fa-rb-market-spotlight').waitFor();
    await cand.page.locator('.market-forge-link').click();
    assert.deepEqual(await cand.page.evaluate(()=>window.fixtureCalls),['forge']);
    await cand.page.locator('.market-specimen').first().click();
    assert.equal(await cand.page.locator('.fa-rb-market-spotlight').count(),0);
    assert.equal(await cand.page.locator('.shiny-text').count(),0);
  }
  await close(base);await close(cand);cases+=2;
 }
 for(const config of [{reduce:'reduce'},{unsupported:true},{kind:'core'}]){
   const f=await fixture(browser,config);assert.equal(await f.page.locator('.fa-rb-market-spotlight').count(),0);assert.equal(await f.page.locator('.shiny-text').count(),0);await close(f);cases++;
 }
 console.log(JSON.stringify({cases,passed:true,scope:compiled?'actual compiled DesignModels; mocked viewer and navigation':'actual DesignModels source; mocked viewer and navigation',widths:[320,390,1366],languages:['FR','EN','ZH'],touch:true,verticalScroll:true,settled:true,systemAndGameMotion:true,missingAPIs:true,noCDN:true,coreUnaffected:true}));
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
