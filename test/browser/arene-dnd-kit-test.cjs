'use strict';
const fs=require("node:fs"),path=require("node:path"),http=require("node:http"),assert=require("node:assert/strict");
const {chromium}=require("playwright-core");
const {html,script,css}=require("./arene-dnd-kit-fixture.cjs");
const ROOT=path.resolve(__dirname,"../..");
const MIME={".html":"text/html; charset=utf-8",".js":"application/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".webp":"image/webp",".png":"image/png",".woff2":"font/woff2",".svg":"image/svg+xml",".json":"application/json"};
const generated=script();
const server=http.createServer((req,res)=>{const u=new URL(req.url,"http://127.0.0.1");
if(u.pathname==="/"){res.setHeader("Content-Type","text/html; charset=utf-8");return res.end(html({library:u.searchParams.get("library")!=="0"}));}
if(u.pathname==="/arene-dnd-fixture.js"){res.setHeader("Content-Type","application/javascript; charset=utf-8");return res.end(generated);}
if(u.pathname==="/arene-dnd-fixture.css"){res.setHeader("Content-Type","text/css");return res.end(css);}
const file=path.resolve(ROOT,"."+decodeURIComponent(u.pathname));if(!file.startsWith(ROOT+path.sep)||!fs.existsSync(file)||fs.statSync(file).isDirectory()){res.writeHead(404);return res.end();}
res.setHeader("Content-Type",MIME[path.extname(file)]||"application/octet-stream");res.end(fs.readFileSync(file));
});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{await new Promise(r=>server.listen(0,"127.0.0.1",r));const base="http://127.0.0.1:"+server.address().port+"/";
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,args:["--disable-background-networking","--no-first-run"]});
const results=[];
try{
 async function open(width,{library=true,incomplete=false,reduced=false,lang="FR",systemReduced=false}={}){
  const context=await browser.newContext({viewport:{width,height:844},deviceScaleFactor:1,isMobile:width<600,hasTouch:width<600,reducedMotion:systemReduced?"reduce":"no-preference"});
  const page=await context.newPage();const errors=[];const outside=[];
  page.on("pageerror",e=>errors.push(String(e)));
  await page.route("**/*",route=>{if(route.request().url().startsWith(base))return route.continue();outside.push(route.request().url());return route.abort()});
  await page.goto(base+"?library="+(+library)+"&incomplete="+(+incomplete)+"&reduced="+(+reduced)+"&lang="+lang);
  const label=await page.evaluate(()=>window.FA_I18N.t("PLAY_DEFENSE"));
  await page.getByRole("button",{name:label,exact:true}).click();
  await page.locator(".arene-defense-lineup").waitFor();
  await page.evaluate(()=>document.querySelector(".arene-defense-formation").scrollIntoView({block:"start"}));
  await wait(180);
  return {context,page,errors,outside,finish:async id=>{assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);results.push(id);await context.close()}};
 }
 const get=page=>page.evaluate(()=>({selected:window.areneFixture.selected,calls:window.areneFixture.calls.slice()}));
 const grips=p=>p.locator('[data-fa="arene-defense-dnd-grip"]');
 const row=p=>p.locator(".arene-defense-station");
 async function layout(p,width){assert.equal(await row(p).count(),3);const v=await p.locator(".arene-defense-lineup").evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth,rows:[...el.children].map(c=>c.getBoundingClientRect().right)}));assert(v.scroll<=v.width+1,JSON.stringify(v));for(const right of v.rows)assert(right<=width+1);const t=await grips(p).first().evaluate(el=>({w:el.getBoundingClientRect().width,h:el.getBoundingClientRect().height,t:getComputedStyle(el).touchAction,other:getComputedStyle(el.closest("li").querySelector(".arene-defense-slot")).touchAction}));assert(t.w>=43&&t.h>=43);assert.equal(t.t,"none");assert.notEqual(t.other,"none");}
 async function touch({context,page},from,to,opts={}) {
  await page.evaluate(()=>document.querySelector(".arene-defense-formation").scrollIntoView({block:"start"}));await wait(100);
  const cdp=await context.newCDPSession(page);const grip=await grips(page).nth(from).boundingBox(),target=opts.outside?{x:0,y:0,width:0,height:0}:await row(page).nth(to).boundingBox();
  const x=grip.x+grip.width/2,y=grip.y+grip.height/2,tx=target.x+target.width/2,ty=target.y+target.height/2;
  await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y,id:0}]});
  for(let i=1;i<=16;i++){const u=i/16;await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x+(tx-x)*u,y:y+(ty-y)*u,id:0}]});await wait(18);}
  if(opts.stale)await page.evaluate(()=>window.areneFixture.setSelected(["b","a","c"]));
  if(opts.assertReduced)assert(await row(page).evaluateAll(rows=>rows.every(r=>parseFloat(getComputedStyle(r).transitionDuration)===0)));
  await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await wait(260);
  await cdp.detach();
 }
 for(const width of [320,390]){
  const h=await open(width),p=h.page;await layout(p,width);
  await touch(h,2,0);
  assert.deepEqual(await get(p),{selected:["c","b","a"],calls:[["pvpReorderDefense",2,0]]});
  assert.equal(await p.locator('[data-fa="arene-defense-replacements"]').count(),0);
  assert.match(await p.locator('[aria-live="assertive"]').textContent(),/Ledger échangé vers Avant/i);
  await touch(h,0,1,{outside:true});
  assert.deepEqual(await get(p),{selected:["c","b","a"],calls:[["pvpReorderDefense",2,0]]});
  // Legacy arrow remains accessible and swaps the same callback.
  await p.locator(".arene-defense-moves").first().locator("button:not(.arene-defense-dnd-grip)").nth(1).click();
  assert.deepEqual(await get(p),{selected:["b","c","a"],calls:[["pvpReorderDefense",2,0],["pvpReorderDefense",0,1]]});
  await h.finish("mobile "+width+": touch swap, outside cancel, legacy arrow, 44px handle, no overflow");
 }
 {const h=await open(1100),p=h.page;await layout(p,1100);
  const g=await grips(p).nth(0).boundingBox(),dest=await row(p).nth(2).boundingBox();await p.mouse.move(g.x+g.width/2,g.y+g.height/2);await p.mouse.down();await p.mouse.move(dest.x+dest.width/2,dest.y+dest.height/2,{steps:15});await p.mouse.up();await wait(200);
  assert.deepEqual(await get(p),{selected:["c","b","a"],calls:[["pvpReorderDefense",0,2]]});
  await grips(p).nth(0).focus();await p.keyboard.press("Space");await wait(80);await p.keyboard.press("ArrowRight");await wait(150);await p.keyboard.press("Space");await wait(160);
  assert.deepEqual(await get(p),{selected:["b","c","a"],calls:[["pvpReorderDefense",0,2],["pvpReorderDefense",0,1]]});
  await grips(p).nth(1).focus();await p.keyboard.press("Space");await wait(60);await p.keyboard.press("ArrowRight");await wait(80);await p.keyboard.press("Escape");await wait(120);
  assert.deepEqual(await get(p),{selected:["b","c","a"],calls:[["pvpReorderDefense",0,2],["pvpReorderDefense",0,1]]});
  await h.finish("PC 1100: mouse swap, keyboard swap, Escape cancellation");
 }
 {const h=await open(390,{library:false}),p=h.page;assert.equal(await grips(p).count(),0);await p.locator(".arene-defense-moves").first().locator("button").nth(1).click();assert.deepEqual(await get(p),{selected:["b","a","c"],calls:[["pvpReorderDefense",0,1]]});await h.finish("missing library: original arrows");}
 {const h=await open(320,{incomplete:true}),p=h.page;assert.equal(await grips(p).count(),0);assert(await p.locator(".arene-defense-moves button").evaluateAll(a=>a.every(b=>b.disabled)));await h.finish("incomplete formation: handles absent, arrows disabled");}
 for(const [reduced,systemReduced] of [[true,false],[false,true]]){
  const h=await open(390,{reduced,systemReduced});await touch(h,2,0,{assertReduced:true});assert.deepEqual(await get(h.page),{selected:["c","b","a"],calls:[["pvpReorderDefense",2,0]]});await h.finish("reduced motion "+(reduced?"game":"OS")+": exact swap without transition");
 }
 {const h=await open(390);await touch(h,2,0,{stale:true});assert.deepEqual(await get(h.page),{selected:["b","a","c"],calls:[]});assert.match(await h.page.locator('[aria-live="assertive"]').textContent(),/Déplacement annulé/i);await h.finish("selection changed during drag: stale drop ignored");}
 for(const lang of ["EN","ZH"]){const h=await open(320,{lang});await layout(h.page,320);assert.notEqual(await grips(h.page).first().getAttribute("aria-label"),"");await h.finish(lang+" mobile layout/labels");}
 console.log(JSON.stringify({passed:results.length,results},null,2));
}finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1;});