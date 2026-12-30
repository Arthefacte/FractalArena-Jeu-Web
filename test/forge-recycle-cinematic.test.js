'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const src=read('forge-presentation.js'),relics=require('../relic-assets.js'),cores=require('../core-assets.js');
const window={FA_RELIC_ASSETS:relics,FA_CORE_ASSETS:cores,FA_ASSET_URL:p=>p};
vm.runInNewContext(src,{window});
const api=window.FA_FORGE_PRESENTATION;
test('every equipment uses its real current thumbnail and own family of expedition fragments',()=>{
 for(const [kind,types,key,assets] of [['relic',relics.TYPES,'type',relics],['core',cores.TYPES,'core_id',cores]])for(const id of types){
  const receipt={fragments:75,rank:'B',value:0};
  const r=api.recyclePresentation({mode:'disenchant',kind,inputItem:{[key]:id},recycleResult:receipt});
  assert.equal(r.art,assets.thumb(id));assert.equal(r.count,1);assert.equal(r.model,'equipment');
  assert.match(r.resultArt,new RegExp('expedition-loot-thumb-'+(kind==='core'?'cores':'relics')+'\\.webp$'));
  assert.ok(fs.existsSync(path.join(root,r.art)));assert.ok(fs.existsSync(path.join(root,r.resultArt)));
  assert.equal(r.rank,'B');assert.equal(r.fragments,75);assert.doesNotMatch(JSON.stringify(r),/jeton|TOKEN|ticket/);
 }
});
test('unknown or unconfirmed recycle data never starts a coin animation',()=>{
 for(const opts of [{mode:'disenchant',kind:'relic'},{mode:'disenchant',kind:'core',inputItem:{core_id:'guardian_core'},recycleResult:{rank:'C',fragments:0}},{mode:'disenchant',kind:'core',inputItem:{core_id:'guardian_core'},recycleResult:{rank:'C',fragments:30},success:false}]){
  assert.equal(api.recyclePresentation(opts),null);let done=0;api.play({...opts,onDone:()=>done++});assert.equal(done,1);
 }
});
test('all three real call sites pass actual selected item and server response to free recycle scene',()=>{
 const s=read('screens.jsx');assert.match(s,/mode:"disenchant",kind:"relic",inputItem:item,recycleResult:r/);
 assert.match(s,/mode:"disenchant",kind:"core",inputItem:sel\[0\],recycleResult:r/);assert.match(s,/mode:"disenchant",kind:"core",inputItem:selected,recycleResult:result/);
 assert.match(src,/if\(recycle\)tokens=mountTicketRain[\s\S]*?else if\(tickets\)/);assert.match(src,/if\(recycle\)\{mountRecycleOutput/);
});
