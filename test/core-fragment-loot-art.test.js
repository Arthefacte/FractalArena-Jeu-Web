'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');

test('core fragment forge displays the exact same thumbnail as expedition loot on every rank',()=>{
  const loot=read('expeditions.jsx');
  const expected=loot.match(/src="(assets\/expedition-loot-thumb-cores\.webp)"/)[1];
  const compiled=read('build/screens.js');
  const start=compiled.indexOf('function ForgeCoreFragments(');
  const end=compiled.indexOf('\nfunction ',start+1);
  assert.ok(start>=0&&end>start);
  const amounts={C:516,B:179,A:137,S:873};
  const costs={C:100,B:250,A:600,S:1000};
  const context={window:{FA_EXPEDITIONS_UI:{CORE_FRAGMENT_COSTS:costs}},useFA:()=>({g:{expCoreFragments:amounts},actions:{},toast(){}}),
    useState:v=>[v,()=>{}], D:{CORE_KEYS:['vitality','speed','guardian','critical','focus','attack'],RANK_LIST:['C','B','A','S'],RARITY_LIST:['Common','Rare','Epic','Legendary'],RARITY_COLORS:{}},
    I18N:{t:(k,...args)=>[k,...args].join(' ')},fmt:String,rarityLabel:String,
    React:{createElement:(type,props,...children)=>({type,props:props||{},children:children.flat(Infinity)})}};
  const tree=vm.runInNewContext(compiled.slice(start,end)+'\nForgeCoreFragments({})',context);
  const find=(node,p)=>typeof node==='object'&&node!==null?[...(p(node)?[node]:[]),...(node.children||[]).flatMap(n=>find(n,p))]:[];
  const ranks=find(tree,n=>n.props.className==='core-fragment-rank');
  assert.equal(ranks.length,4);
  for(const [i,rank] of ranks.entries()){
    const pic=find(rank,n=>n.type==='img');
    assert.equal(pic.length,1);assert.equal(pic[0].props.src,expected);
    const meter=find(rank,n=>n.props.role==='progressbar')[0];
    const k=context.D.RANK_LIST[i];
    assert.equal(meter.props['aria-valuemax'],costs[k]);
    assert.equal(meter.props['aria-valuenow'],Math.min(amounts[k],costs[k]));
    assert.equal(find(rank,n=>n.type==='button')[0].props.disabled,amounts[k]<costs[k]);
  }
  assert.ok(fs.statSync(path.join(root,expected)).size>0);
  assert.match(read('screens.jsx'),/className="core-recycle-yield"[\s\S]{0,130}src="assets\/expedition-loot-thumb-cores\.webp"/);
  assert.doesNotMatch(read('screens.jsx'),/assets\/core-fragments\/pile\.webp|art\("pile"\)/);
  // The six specimen images still show possible completed outputs, not the fragment inventory.
  assert.equal(find(tree,n=>n.type==='img'&&n.props.src.startsWith('assets/core-fragments/')).length,6);
});

test('relic forge and recycling re-use the expedition relic thumbnail (not the core thumbnail)',()=>{
  const loot=read('expeditions.jsx');
  const expected=loot.match(/src="(assets\/expedition-loot-thumb-relics\.webp)"/)[1];
  const compiled=read('build/screens.js');
  const start=compiled.indexOf('function ForgeFragments(');
  const end=compiled.indexOf('\nfunction ',start+1);
  assert.ok(start>=0&&end>start);
  const amounts={C:101,B:19,A:600,S:870},costs={C:100,B:250,A:600,S:1000};
  const context={window:{FA_EXPEDITIONS_UI:{FRAGMENT_COSTS:costs},FA_FORGE_UI:{RANK_OF_RARITY:{Common:'C',Rare:'B',Epic:'A',Legendary:'S'}}},
    useFA:()=>({g:{expFragments:amounts},actions:{},toast(){}}),useState:v=>[v,()=>{}],D:{RARITY_COLORS:{}},
    I18N:{t:(k,...args)=>[k,...args].join(' '),getLang:()=>'FR'},rarityLabel:String,
    React:{createElement:(type,props,...children)=>({type,props:props||{},children:children.flat(Infinity)})}};
  const tree=vm.runInNewContext(compiled.slice(start,end)+'\nForgeFragments({})',context);
  const find=(node,p)=>typeof node==='object'&&node!==null?[...(p(node)?[node]:[]),...(node.children||[]).flatMap(n=>find(n,p))]:[];
  const pics=find(tree,n=>n.type==='img');
  assert.equal(pics.length,5,'four ranks plus header');
  for(const pic of pics)assert.equal(pic.props.src,expected);
  const ranks=find(tree,n=>n.props.className==='relic-fragment-rack');
  for(const r of ranks){
    const rank=r.props['data-rank'];const meter=find(r,n=>n.props.role==='progressbar')[0];
    assert.equal(meter.props['aria-valuenow'],Math.min(amounts[rank],costs[rank]));
    assert.equal(meter.props['aria-valuemax'],costs[rank]);
    assert.equal(r.props['data-ready'],amounts[rank]>=costs[rank]);
    assert.equal(find(r,n=>n.type==='button').length,amounts[rank]>=costs[rank]?1:0);
  }
  const recycle=read('screens.jsx').split('function ForgeEquipement()')[1].split('\nfunction ')[0];
  const thumbs=[...recycle.matchAll(/src="(assets\/expedition-loot-thumb-relics\.webp)"/g)];
  assert.equal(thumbs.length,3,'recycling header, quoted output and receipt');
  assert.doesNotMatch(recycle,/expedition-loot-thumb-cores|assets\/relic-shard\.webp/);
});
