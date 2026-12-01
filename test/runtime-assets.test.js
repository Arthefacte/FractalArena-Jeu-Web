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
 vm.runInContext(read('sw.js'),ctx);
 const req=(u,opts={})=>({url:u,method:'GET',mode:'cors',headers:new Headers(),...opts});
 assert.equal(ctx.staticAsset(req(base+'/assets/sound.mp3')), '/assets/sound.mp3?fa-asset='+stamp);
 for(const r of [req(base+'/save'),req(base+'/assets/sound.mp3?token=sample'),
   req('https://else.test/assets/sound.mp3'),req(base+'/assets/sound.mp3',{method:'POST'}),
   req(base+'/assets/sound.mp3',{headers:new Headers({Authorization:'Bearer sample'})}),req(base+'/i18n.js?v=599')]) assert.equal(ctx.staticAsset(r),null);
 assert.ok(ctx.staticAsset(req(base+'/i18n.js?v=582')));
 const rsp=await ctx.serveStatic(req(base+'/assets/sound.mp3',{headers:new Headers({Range:'bytes=1-3'})}),'/cache-key');
 assert.equal(rsp.status,206);
 assert.equal(rsp.headers.get('Content-Range'),'bytes 1-3/5');
 assert.equal(await rsp.text(),'234');
 assert.deepEqual(network,[]);
});
