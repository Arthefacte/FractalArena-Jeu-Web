const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../runtime-preload.js'),'utf8');
function fixture({fail=false}={}) {
  const sectors=['blocs','mines','registre','reseau','genesis','coeur'].map(w=>'/assets/expedition-sas/'+w+'.webp');
  const cards=Array.from({length:10},(_,i)=>'/assets/cards/'+i+'.webp');
  const window={FA_RUNTIME_ASSETS:[...sectors,...cards].map(path=>[path,100,'stamp','all',null,null])};
  let calls=[];
  class Image {
    constructor(){this.naturalWidth=1024;this.naturalHeight=1024;}
    async decode(){calls.push(this.src);if(fail)throw Error('decode failed');}
  }
  vm.runInNewContext(source,{window,Image,URL,location:{href:'https://game.test/?ouvert=1',origin:'https://game.test'},Date,setTimeout,clearTimeout});
  const root={querySelectorAll:()=>[...cards.map(path=>({src:path})),{src:'https://outside.test/asset.webp'},{src:'/api/wallet'}]};
  return {calls,root,prepare:window.FA_RUNTIME_PRELOAD.prepareVisuals};
}
test('prepares six sector images and six visible cards, with bounded retained pixels',async()=>{
  const f=fixture();let p=await f.prepare(f.root);
  assert.equal(p.prepared,12);
  assert.equal(f.calls.length,12);
  assert.ok(f.calls.every(url=>url.startsWith('https://game.test/assets/')));
  assert.equal(p.decodedBytes,36*1024*1024);
  assert.equal(p.retained,9);
});
test('failed decoding rejects instead of falsely confirming visual readiness',async()=>{
  const f=fixture({fail:true});
  await assert.rejects(f.prepare(f.root),/decode failed/);
});
