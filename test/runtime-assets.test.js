const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const cp=require('node:child_process');
const root=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
test('runtime manifest is current and includes playable mobile and desktop assets',()=>{
  const output=cp.execFileSync(process.execPath,['tools/runtime-assets.mjs','--check'],{cwd:root,encoding:'utf8'});
  assert.match(output,/mobile: \d+ assets/);
  const scope={self:{}};
  vm.runInNewContext(read('runtime-assets.js'),scope);
  const table=new Map(scope.self.FA_RUNTIME_ASSETS.map(x=>[x[0],x]));
  for(const name of ['/assets/jeton.glb','/assets/FA_intro.mp3','/assets/equipment-pilots/fury_core.glb','/assets/fusions/block-genesis-A.webp','/assets/equipment-pilots/ruby_shard.glb']) assert.equal(table.get(name)?.[3],'all',name);
  assert.equal(table.get('/assets/brand-masters/fa-original.glb')?.[3],'desktop');
  assert.equal(table.get('/assets/equipment-pilots/fury_core-hq.glb')?.[3],'desktop');
});
test('worker reuses static bytes and audio ranges, never a protected or external request',async()=>{
 const base='https://game.test';
 const stamp='1'.repeat(20);
 const network=[];
 const self={location:{origin:base},addEventListener(){},FA_RUNTIME_ASSETS:[['/assets/sound.mp3',5,stamp,'all',null],['/i18n.js',5,stamp,'all','?v=582']]};
 const ctx={self,URL,Headers,Response,Blob,importScripts(){},caches:{open:async()=>({match:async()=>new Response('12345',{headers:{'Content-Length':'5','Content-Type':'audio/mpeg'}})})},fetch:req=>{network.push(req.url);return Promise.resolve(new Response('network'));}};
 vm.createContext(ctx);
 vm.runInContext(read('sw-policy.js'),ctx);
 vm.runInContext(read('sw.js'),ctx);
 const req=(u,opts={})=>({url:u,method:'GET',mode:'cors',headers:new Headers(),...opts});
 assert.equal(ctx.staticAsset(req(base+'/assets/sound.mp3')), '/assets/sound.mp3?fa-asset='+stamp);
 for(const r of [req(base+'/save'),req(base+'/assets/sound.mp3?token=sample'),
   req('https://else.test/assets/sound.mp3'),req(base+'/assets/sound.mp3',{method:'POST'}),
   req(base+'/assets/sound.mp3',{headers:new Headers({Authorization:'Bearer sample'})}),req(base+'/i18n.js?v=600')]) assert.equal(ctx.staticAsset(r),null);
 assert.ok(ctx.staticAsset(req(base+'/i18n.js?v=582')));
 const rsp=await ctx.serveStatic(req(base+'/assets/sound.mp3',{headers:new Headers({Range:'bytes=1-3'})}),'/cache-key');
 assert.equal(rsp.status,206);
 assert.equal(rsp.headers.get('Content-Range'),'bytes 1-3/5');
 assert.equal(await rsp.text(),'234');
 assert.deepEqual(network,[]);
});
test('the opening group preserves the complete high-quality PC intro without blocking mobile on desktop models',()=>{
 const scope={self:{}};
 vm.runInNewContext(read('runtime-assets.js'),scope);
 const entries=scope.self.FA_RUNTIME_ASSETS;
 const group=profile=>entries.filter(r=>r[5]==='opening'&&(r[3]==='all'||r[3]===profile));
 const mobile=group('mobile'),desktop=group('desktop');
 for (const f of ['/opening-cinematic.js','/assets/jeton.glb','/assets/FA_intro.mp3','/assets/opening-design-20261101/arena-awakening-mobile.webp']) assert.ok(mobile.some(x=>x[0]===f),f);
 assert.ok(desktop.some(x=>x[0]==='/assets/brand-masters/fa-original.glb'));
 assert.ok(!mobile.some(x=>x[0].includes('brand-masters')));
 assert.ok(!desktop.some(x=>x[0].includes('fury_core')));
 assert.ok(mobile.reduce((n,x)=>n+x[1],0)<8e6);
 assert.ok(desktop.reduce((n,x)=>n+x[1],0)<105e6);
});

test('an on-demand static miss caches the stamped content and never stores a partial response',async()=>{
 const base='https://game.test', stamp='2'.repeat(20);
 const network=[], stored=new Map(), pending=[];
 const self={location:{origin:base},addEventListener(){},FA_RUNTIME_ASSETS:[['/assets/sound.mp3',5,stamp,'all',null]]};
 const ctx={self,URL,Headers,Response,Blob,importScripts(){},caches:{open:async()=>({match:async k=>stored.get(k)?.clone(),put:async(k,v)=>stored.set(k,v)})},fetch:req=>{
  network.push(typeof req==='string'?req:req.url);
  return Promise.resolve(new Response('12345',{headers:{'Content-Length':'5','Content-Type':'audio/mpeg'}}));
 }};
 vm.createContext(ctx);
 vm.runInContext(read('sw-policy.js'),ctx);
 vm.runInContext(read('sw.js'),ctx);
 const event={waitUntil(p){pending.push(p);}};
 const req={url:base+'/assets/sound.mp3?v=634',method:'GET',mode:'cors',headers:new Headers()};
 const key=ctx.staticAsset(req);
 const orig=await ctx.serveStatic(req,key,event);
 await Promise.all(pending);
 assert.equal(await orig.text(),'12345');
 assert.deepEqual(network,[base+key]);
 assert.equal(stored.size,1);
 const again=await ctx.serveStatic(req,key,event);
 assert.equal(await again.text(),'12345');
 assert.equal(network.length,1);
 stored.clear();
 const partial={...req,headers:new Headers({Range:'bytes=0-2'})};
 await ctx.serveStatic(partial,key,event);
 assert.equal(stored.size,0);
 assert.equal(network.at(-1),req.url);
});
