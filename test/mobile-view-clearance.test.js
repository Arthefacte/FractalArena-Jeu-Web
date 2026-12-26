const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const mobile=read('mobile.css'),styles=read('styles.css'),layout=read('design-layout.jsx'),build=read('build/design-progress.js');
const rules=mobile.slice(mobile.indexOf('/* Le menu ci-dessous est fixe'));
test('common mobile view wrapper reserves space for the actual fixed navigation',()=>{
  assert.match(layout,/className=\{'view-content design-view design-'\+g\.view\}/);
  const designFrame=layout.split('function DesignFrame')[1].split('function EntityImage')[0];
  assert.doesNotMatch(designFrame,/page-footer/);
  assert.match(read('index.html'),/mobile\.css\?v=\d+/);
  const fixed=styles.match(/\.mobile-nav\{display:flex;position:fixed;left:0;right:0;bottom:0;height:(\d+)px;/);
  assert.ok(fixed);
  assert.match(styles,/@media\(max-width:700px\)\{[^\n]*\.design-client \.mobile-nav\{display:flex\}/);
  assert.match(rules,/@media \(max-width:700px\)\s*\{\s*\.design-client \.design-view \{\s*padding-block-end:calc\(84px \+ env\(safe-area-inset-bottom, 0px\)\)/);
  assert.match(rules,/\.design-client \.design-view :where\(button, \[tabindex\], input, select, textarea\)\s*\{[^}]*scroll-margin-block-end:calc\(84px \+ env\(safe-area-inset-bottom, 0px\)\)/);
  for(const width of [320,360,390,430,600,700])for(const safe of [0,20,34,48])assert.ok(84+safe-(Number(fixed[1])+safe)>=20, width+'px');
});
test('existing expedition internal spacer is not duplicated on narrow mobile',()=>{
  assert.match(rules,/@media \(max-width:600px\) \{\s*\.design-client \.design-view\.design-expeditions:has\(\.design-exp-layout\) \{\s*padding-block-end:0/);
  assert.match(read('expedition-dock.css'),/@media\(max-width:600px\)\s*\{[^}]*\.design-client \.design-exp-layout \{padding-block-end:calc\(76px \+ env\(safe-area-inset-bottom, 0px\)\)/);
});
const tree=(type,props,...children)=>({type,props:props||{},children:children.flat(Infinity)});
const visit=(node,fn)=>{if(!node||typeof node!=='object')return undefined;return fn(node)?node:node.children?.map(c=>visit(c,fn)).find(Boolean)};
function renderFixture({done=true,claimed=false,busy=false}={}){
 const claims=[],nav=[],ev=[];
 const section=build.slice(build.indexOf('const questRoutes'),build.indexOf('function BoostModule('));
 const ctx={React:{createElement:tree},useState:()=>[null,()=>{}],I:{T:{},t:(k,...args)=>[k,...args].join(' ')},D:{},num:String,window:{useFA:()=>({actions:{setView:x=>nav.push(x)}}),IllustratedMark:'mark',dispatchEvent:x=>ev.push(x.type)},Event:class{constructor(type){this.type=type}}};
 const component=vm.runInNewContext(section+'\nDesignQuests',ctx);
 const quests=[{id:'wins',target:50,progress:50,reward:40,done:true,claimed:true},{id:'chat',target:1,progress:done?1:0,reward:10,done,claimed}];
 const node=component({st:{data:{quests,weekly:{quests:[]},streak:1},loading:false,error:false},disc:null,showDisc:false,reset:5,resetW:5,claiming:busy?'chat':null,onClaim:id=>claims.push(id)});
 return {claims,nav,ev,card:visit(node,n=>n.type==='article'&&n.props['data-activity']==='chat')};
}
test('real compiled board has a claim button for the last completed chat quest and invokes exactly its claim',()=>{
 const f=renderFixture();assert.equal(f.card.props['data-state'],'ready');
 const button=visit(f.card,n=>n.type==='button'&&n.props.className==='button button-primary');
 assert.ok(button);assert.equal(button.props.disabled,false);button.props.onClick();
 assert.deepEqual(f.claims,['chat']);
});
test('not-done, already claimed and in-progress quests remain correctly guarded',()=>{
 let f=renderFixture({done:false});assert.equal(f.card.props['data-state'],'open');const go=visit(f.card,n=>n.type==='button');go.props.onClick();assert.deepEqual(f.ev,['fa:open-room']);assert.deepEqual(f.claims,[]);
 f=renderFixture({claimed:true});assert.equal(f.card.props['data-state'],'claimed');assert.equal(visit(f.card,n=>n.type==='button'),undefined);
 f=renderFixture({busy:true});assert.equal(visit(f.card,n=>n.type==='button').props.disabled,true);
});
