const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const src=read('campaign.jsx'),built=read('build/campaign.js'),css=read('chronicle-map.css');
const pick=(code,start,end)=>code.slice(code.indexOf(start),code.indexOf(end,code.indexOf(start)));
const types=['BLOCK','MINING','LEDGER','NETWORK','GENESIS','MIX'];
const tree=(type,props,...children)=>({type,props:props||{},children:children.flat(Infinity)});
const find=(node,fn)=>node&&typeof node==='object'?(fn(node)?node:node.children?.map(c=>find(c,fn)).find(Boolean)):undefined;
const helper=pick(built,'function campaignWorldArt(','function Stars(');
for(const progress of [0,30])test('chapter 06 shows actual Core realm regardless of completion: '+progress,()=>{
  const world=types.map((type,id)=>({type,id,starsReq:id?10:0}));
  const ctx={window:{FA_ASSET_URL:p=>p+'?v=fixture',NewInterface:{entityArt:b=>'entity/'+b.type}},D:{WORLDS:world,STARS_PER_WORLD:30},useFA:()=>({g:{}}),worldStarTotal:()=>progress,totalStarsAll:()=>progress*6,fmt:String,I18N:{t:(k,...args)=>[k,...args].join(' ')},React:{createElement:tree},CampaignTitles:()=>null};
  const render=vm.runInNewContext(helper+'\n'+pick(built,'function WorldSelect(','function CampaignTitles(')+'\nWorldSelect',ctx);
  let picked;
  const result=render({onPickWorld:id=>picked=id});
  for(const [id,type] of types.entries()){
    const btn=find(result,n=>n.type==='button'&&n.props['data-world']===type);
    assert.ok(btn);
    const img=find(btn,n=>n.type==='img');
    assert.equal(img.props.src,id===5?'assets/expedition-sas/coeur.webp?v=fixture':'entity/'+type);
    btn.props.onClick();
    assert.equal(picked,id);
    if(id===5)assert.equal(btn.props.disabled,progress===0);
  }
});
test('all three campaign presentations share the same source; old fragment is gone',()=>{
  assert.doesNotMatch(src,/core-shard\.webp/);
  assert.match(src,/campaignWorldArt\(worldType\)/);
  assert.match(src,/campaignWorldArt\(world\.type\)/);
  assert.match(src,/campaignWorldArt\(w\.type\)/);
  assert.match(css,/\[data-world=MIX\] \.chronicle-art img\s*\{[^}]*object-fit:cover/);
  assert.doesNotMatch(css,/\[data-world=MIX\][^{]*\{[^}]*mask-image:radial-gradient/);
});
