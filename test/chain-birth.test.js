const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname,'../build/minage.js'),'utf8');
const css = fs.readFileSync(path.join(__dirname,'../chain-observatory.css'),'utf8');
const fixture = {id:'a'.repeat(64),height:123456,timestamp:1798300000};
function mount(data, lang='FR', replay=null) {
  let first=true, nextScene=null;
  const React={createElement(type,props,...children){return {type,props:props||{},children}},useState(init){if(first){first=false;return[data,()=>{}]}const scene=replay||init();return [scene,f=>{nextScene=f(scene)}]},useEffect(){}};
  const window={useFA:()=>({g:{lang,options:{}}}),FA_I18N:{t:(key,...args)=>key+args.join(' ')},FA_CHAIN_LIVE:{origin:'https://mempool.fractalbitcoin.io'}};
  vm.runInNewContext(src,{window,React,Intl,Date});
  const tree=window.Minage();return {tree,next:()=>nextScene};
}
function flatten(v){return Array.isArray(v)?v.flatMap(flatten):v&&typeof v==='object'&&'children'in v?[v,...flatten(v.children)]:[]}
function hero(tree){return flatten(tree).find(n=>typeof n.type==='function'&&n.type.name==='BlockBirth')}
function render(data,lang='FR',scene=null){const m=mount(data,lang,scene),h=hero(m.tree),view=h.type(h.props);return {h,view,nodes:flatten(view),next:m.next}}
test('birth scene uses only real feed tip; no block without entry', ()=>{
  assert.equal(hero(mount({status:'loading',blocks:[],newId:null}).tree),undefined);
  assert.equal(hero(mount({status:'offline',blocks:[],newId:null}).tree),undefined);
  const h=hero(mount({status:'polling',blocks:[{...fixture,id:'b'.repeat(64),height:fixture.height-1},fixture],newId:null}).tree);
  assert.equal(h.props.key,fixture.id);assert.equal(h.props.block,fixture);assert.equal(h.props.isNew,false);
});
test('initial snapshot and duplicate tip stream show pending, never manufacture confirmation',()=>{
  for(const status of ['live','polling']){
    const r=render({status,blocks:[fixture],newId:null}); assert.equal(r.view.props['data-phase'],'waiting');
    assert.equal(r.h.props.key,fixture.id);assert.equal(r.nodes.find(n=>n.type==='strong').children[0],'En attente du réseau');
  }
  const newBlock={...fixture,id:'b'.repeat(64),height:fixture.height+1};
  const r=render({status:'live',blocks:[fixture,newBlock],newId:newBlock.id,birthId:newBlock.id});
  assert.equal(r.view.props['data-phase'],'confirmed');assert.equal(r.h.props.key,newBlock.id);assert.equal(r.nodes.find(n=>n.type==='strong').children[0],'#'+newBlock.height);
});
test('replay labels are localized, visual restarts only after explicit replay',()=>{
  for(const [lang,label] of [['FR','Rejouer'],['EN','Replay'],['ZH','重播']]) {
    const data={status:'live',blocks:[fixture],newId:null}; const r=render(data,lang); const button=r.nodes.find(n=>n.type==='button');const art=r.nodes.find(n=>n.type==='svg');
    assert.equal(button.props['aria-label'],label);assert.equal(art.props.key,fixture.id+':waiting:0');button.props.onClick();assert.equal(r.next().mode,'replay');assert.equal(r.next().seq,1);
    const r2=render(data,lang,{mode:'replay',seq:1});assert.equal(r2.nodes.find(n=>n.type==='svg').props.key,fixture.id+':replay:1');
  }
});
test('offline shows last known confirmed block and never plays live effect',()=>{
  const r=render({status:'offline',blocks:[fixture],birthId:fixture.id});assert.equal(r.view.props['data-phase'],'offline');assert.equal(r.nodes.find(n=>n.type==='button'),undefined);
  assert.match(css,/data-phase=offline[^\n]*animation:none!important/);assert.match(css,/data-phase=waiting[^\n]*birth-panel[^\n]*opacity:0/);assert.match(css,/prefers-reduced-motion:reduce/);
});
