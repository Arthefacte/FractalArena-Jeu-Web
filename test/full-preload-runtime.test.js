const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const crypto=require('node:crypto');
const source=fs.readFileSync(require('node:path').join(__dirname,'../runtime-preload.js'),'utf8');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex').slice(0,20);
function fixture({desktop=false,noWorker=false,quota=false,wrong=false,partial=false,workerState='ready'}={}) {
  const values={'/assets/a.png':'abcd','/assets/b.glb':'012345','/assets/desktop.glb':'desktop','/assets/mobile.webp':'mobile','/intro.js':'intro\n'};
  const entries=Object.entries(values).map(([p,b])=>[p,Buffer.byteLength(b),sha(b),p.includes('desktop')?'desktop':p.includes('mobile')?'mobile':'all',p.endsWith('.js')?'?v=1':null,p.includes('a.png')?'opening':null]);
  const stored=new Map(),network=[],updates=[];
  const cache={match:async k=>stored.get(k)?.clone(),put:async(k,v)=>stored.set(k,v),delete:async k=>stored.delete(k)};
  const listeners=new Set();
  const serviceWorker=noWorker?undefined:{controller:workerState==='ready'?{}:null,addEventListener:(t,cb)=>listeners.add(cb),removeEventListener:(t,cb)=>listeners.delete(cb)};
  const caches={open:async()=>{if(quota)throw Error('cache disabled');return cache;}};
  const window={FA_RUNTIME_ASSETS:entries,caches,crypto:crypto.webcrypto};
  const key=p=>p+'?fa-asset='+sha(values[p]);
  const runtime={window,navigator:{serviceWorker},caches,Response,Blob,AbortController,Uint8Array,setTimeout:(cb,ms)=>setTimeout(cb,ms===15000&&workerState==='failed'?1:ms),clearTimeout,matchMedia:()=>({matches:desktop}),fetch:async(url,opt)=>{
    network.push({url,opt});let p=url.split('?')[0];let body=values[p];
    if(p==='/assets/a.png' && wrong)body='WXYZ';
    if(p==='/assets/a.png' && partial)body='ab';
    if(p==='/intro.js')body=body.replace(/\n/g,'\r\n');
    return new Response(body,{status:200,headers:{'Content-Type':p.endsWith('.js')?'text/javascript':'application/octet-stream'}});
  }};
  vm.runInNewContext(source,runtime);
  return {values,entries,stored,network,updates,key,activate(){serviceWorker.controller={}; for(const cb of listeners)cb();},warm:(scope)=>window.FA_RUNTIME_PRELOAD.warm((n,t)=>updates.push([n,t]),scope?{scope}:undefined)};
}
test('first mobile startup warms every mobile/all file and verifies normalized bytes before completion',async()=>{
  const f=fixture();await f.warm();
  assert.equal(f.network.length,4);
  assert.ok(f.network.every(x=>x.opt.credentials==='omit'));
  assert.ok(f.network.every(x=>!x.url.includes('desktop')));
  const total=f.entries.filter(x=>x[3]!=='desktop').reduce((n,x)=>n+x[1],0);
  assert.deepEqual(f.updates.at(-1),[total,total]);
  assert.equal(f.stored.size,4);
  for(const [key,res] of f.stored){assert.equal(res.headers.get('X-FA-Asset-Stamp'),key.split('=')[1]);}
  await f.warm();
  assert.equal(f.network.length,4,'no second download for warm cache');
  assert.deepEqual(f.updates.at(-1),[total,total]);
});
test('desktop selects full desktop profile, not mobile-only images',async()=>{
  const f=fixture({desktop:true});await f.warm();
  assert.equal(f.network.length,4);
  assert.ok(f.network.some(x=>x.url.includes('desktop')));
  assert.ok(f.network.every(x=>!x.url.includes('mobile')));
});
test('a valid older unstamped cache entry is verified, not fetched again',async()=>{
  const f=fixture();f.stored.set(f.key('/assets/a.png'),new Response('abcd'));
  await f.warm();assert.equal(f.network.length,3);
  assert.equal(f.stored.get(f.key('/assets/a.png')).headers.get('X-FA-Asset-Stamp'),sha('abcd'));
});
test('invalid cache entry is replaced by exact asset',async()=>{
  const f=fixture();f.stored.set(f.key('/assets/a.png'),new Response('WXYZ'));
  await f.warm();assert.equal(f.network.length,4);
  assert.equal(await f.stored.get(f.key('/assets/a.png')).text(),'abcd');
});
for(const flag of ['wrong','partial'])test('corrupt or incomplete content stalls entry: '+flag,async()=>{
  const f=fixture({[flag]:true});
  await assert.rejects(f.warm(),/Asset (content changed|incomplete)/);
  assert.equal(f.stored.has(f.key('/assets/a.png')),false);
});
for(const flag of ['noWorker','quota'])test('WebView without usable persistent cache still downloads all matching resources: '+flag,async()=>{
  const f=fixture({[flag]:true});
  await f.warm();
  assert.equal(f.network.length,4);
  assert.ok(f.network.every(x=>!x.url.includes('fa-asset=')));
  assert.equal(f.stored.size,0);
  assert.equal(f.updates.at(-1)[0],f.updates.at(-1)[1]);
});
test('worker recognizes preloaded late imports only for their exact public URL',()=>{
  const base='https://game.test',stamp='1'.repeat(20);
  const scope={self:{location:{origin:base},addEventListener(){},FA_RUNTIME_ASSETS:[
    ['/demo-renderer.mjs',5,stamp,'all',null],
    ['/forge-tokens.mjs',5,stamp,'all',null],
    ['/preview-combat-engine.js',5,stamp,'all',null],
  ]},URL,Headers,Response,Blob,importScripts(){}};
  vm.createContext(scope);
  const root=require('node:path').join(__dirname,'..');
  for(const name of ['sw-policy.js','sw.js']) vm.runInContext(fs.readFileSync(require('node:path').join(root,name),'utf8'),scope);
  const v=scope.self.FA_SW_POLICY.CACHE.replace(/^fa-v/,'');
  const req=(url,headers={})=>({url:base+url,method:'GET',mode:'cors',headers:new Headers(headers)});
  for(const p of ['/demo-renderer.mjs','/forge-tokens.mjs?v='+v,'/preview-combat-engine.js?v='+v])assert.ok(scope.staticAsset(req(p)),p);
  for(const p of ['/demo-renderer.mjs?token=sample','/forge-tokens.mjs?v=1','/preview-combat-engine.js?v=1','/api/wallet'])assert.equal(scope.staticAsset(req(p)),null,p);
  assert.equal(scope.staticAsset(req('/demo-renderer.mjs',{Authorization:'Bearer sample'})),null);
});

test('first launch waits for worker control before filling durable cache',async()=>{
  const f=fixture({workerState:'pending'}),ready=f.warm();
  assert.equal(f.network.length,0);
  f.activate();await ready;
  assert.equal(f.stored.size,4);
});
test('failed worker activation falls back once rather than wasting a full download',async()=>{
  const f=fixture({workerState:'failed'});await f.warm();
  assert.equal(f.network.length,4);
  assert.equal(f.stored.size,0);
  assert.ok(f.network.every(x=>!x.url.includes('fa-asset=')));
});
