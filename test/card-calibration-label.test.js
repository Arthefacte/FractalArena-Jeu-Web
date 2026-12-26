const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const css=read('fusion-cards.css'),build=read('build/components.js');
const code=build.slice(build.indexOf('function EntityCardReadout('),build.indexOf('function CreatureCard('));
const tree=(type,props,...children)=>({type,props:props||{},children:children.flat(Infinity)});
const find=(node,fn)=>node&&typeof node==='object'?(fn(node)?node:node.children?.map(c=>find(c,fn)).find(Boolean)):undefined;
for(const [role,rarity] of [['Contrôleur','Commune'],['Controller','Common'],['控制者','普通']])test('complete role, rarity and rank remain separate: '+role,()=>{
  const ctx={useFA:()=>({g:{}}),D:{displayName:b=>b.name,RANK_COLORS:{B:'#38BDF8'},TYPE_LABEL:{NETWORK:'Network'},ECON:{MAX_LEVEL_CAP:200,MAX_LEVEL_UPGRADE:100}},I18N:{t:k=>k},presetLabel:()=>role,rarityLabel:()=>rarity,React:{createElement:tree}};
  const render=vm.runInNewContext(code+'\nEntityCardReadout',ctx);
  const x=render({beast:{id:'fixture',name:'Network #132',rank:'B',rarity:'Common',type:'NETWORK',preset:'controller'},hideStats:true});
  const get=cl=>find(x,n=>n.props.className===cl);
  assert.equal(get('forge-calibration-preset').children.join(''),role);
  assert.equal(get('forge-calibration-rarity').children.at(-1),rarity);
  assert.equal(get('forge-rank-seal').children.join(''),'B');
});
test('header reserves the complete width of a second line for labels and protects the rank badge',()=>{
  assert.match(css,/\.forge-calibration-id\s*\{[^}]*grid-template-columns:minmax\(0,1fr\) auto/);
  assert.match(css,/\.forge-calibration-id p\s*\{[^}]*grid-column:1\/-1;grid-row:2;[^}]*flex-wrap:wrap/);
  assert.match(css,/\.forge-calibration-id :is\(\.forge-calibration-preset,\.forge-calibration-rarity\)\s*\{[^}]*white-space:nowrap/);
  assert.match(css,/\.forge-calibration-id \.forge-rank-seal\s*\{grid-column:2;grid-row:1/);
  assert.doesNotMatch(css,/\.forge-calibration-id p\s*\{[^}]*overflow-wrap:anywhere/);
});
