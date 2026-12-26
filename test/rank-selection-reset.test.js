const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../screens.jsx'),'utf8');
const start=source.indexOf('  async function advance(){',source.indexOf('function ForgeRankPreview()'));
const end=source.indexOf('  const same =',start);
const method=source.slice(start,end);

function fixture({success=true,cinematic=true,pay='fa',ready=true,busy=false,throws=false}={}) {
  const kept={id:'keep',rank:'C'},donors=[{id:'a',rank:'C'},{id:'b',rank:'C'}],beast={id:'keep',rank:'B'};
  const state={keptId:kept.id,donorIds:donors.map(d=>d.id),pay,confirm:true,busy,result:null},calls=[],toasts=[];
  let scene;
  const F={
    ready,busy,kept,donors,keptId:state.keptId,pay,payment:{cost:100},
    rankSceneCards:(k,d)=>({kept:k,donors:d}),
    setBusy:v=>state.busy=v,setKeptId:v=>state.keptId=v,setDonorIds:v=>state.donorIds=v,setPay:v=>state.pay=v,setConfirm:v=>state.confirm=v,setResult:v=>state.result=v,
    toast:(...args)=>toasts.push(args),
    I18N:{t:(...a)=>a,localizeServerError:r=>r},
    D:{RANK_COLORS:{B:'#fff'}},
    actions:{rankFuse:async(...a)=>{calls.push(a);if(throws)throw Error('network');return success?{ok:true,beast,newRank:'B',equipmentDetached:[]}:{ok:false,reason:'denied'};}},
    window:{FA_FORGE_CINE:cinematic?{play:o=>{scene=o;}}:undefined}
  };
  return {state,calls,toasts,beast,kept,donors,scene:()=>scene,advance:vm.runInNewContext('('+method+')',F)};
}
for (const pay of ['fa','silver','gold']) {
  test('successful rank upgrade clears both slots and payment, keeps cinematic snapshot: '+pay,async()=>{
    const f=fixture({pay});
    await f.advance();
    assert.equal(f.calls.length,1);
    assert.deepEqual(Array.from(f.calls[0][0]),['keep','a','b']);
    assert.equal(f.calls[0][1],'keep');
    assert.equal(f.state.keptId,null);
    assert.equal(f.state.donorIds.length,0);
    assert.equal(f.state.pay,null);
    assert.equal(f.state.confirm,false);
    assert.equal(f.state.busy,true);
    assert.equal(f.scene().rankCards.kept,f.kept);
    assert.equal(f.scene().rankCards.donors,f.donors);
    f.scene().onDone();
    assert.equal(f.state.result,f.beast);
    assert.equal(f.state.busy,false);
    assert.equal(f.state.keptId,null);
    assert.equal(f.state.donorIds.length,0);
  });
}
test('without animation, result is displayed and no cards remain selected',async()=>{
  const f=fixture({cinematic:false});
  await f.advance();
  assert.equal(f.state.result,f.beast);
  assert.equal(f.state.keptId,null);
  assert.equal(f.state.donorIds.length,0);
  assert.equal(f.state.busy,false);
});
for (const throws of [false,true]) test('on failure the player keeps their selection to retry: '+throws,async()=>{
  const f=fixture({success:false,throws});
  await f.advance();
  assert.equal(f.state.keptId,'keep');
  assert.deepEqual(f.state.donorIds,['a','b']);
  assert.equal(f.state.pay,'fa');
  assert.equal(f.scene(),undefined);
  assert.equal(f.state.busy,false);
  assert.equal(f.toasts.length,1);
});
test('submission is impossible without readiness or while cinematic busy',async()=>{
  for (const opts of [{ready:false},{busy:true}]){const f=fixture(opts);await f.advance();assert.equal(f.calls.length,0);}
});
