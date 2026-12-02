const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const sig = require('../combat-signatures');
const {createReplayClock} = require('../replay-clock');

class Node {
 constructor(tag='div',doc){this.tagName=tag;this.ownerDocument=doc;this.children=[];this.style={setProperty:(name,value)=>{this.style[name]=value;}};this.attrs={};}
 setAttribute(name,value){this.attrs[name]=String(value);}
 appendChild(child){this.children.push(child);child.parent=this;return child;}
 remove(){this.parent.children=this.parent.children.filter(x=>x!==this);}
 getBoundingClientRect(){return this.rect;}
}
const document={
 hidden:false, documentElement:{dataset:{}}, addEventListener(){}, removeEventListener(){},
 createElement(tag){return new Node(tag,this);},createElementNS(_,tag){return this.createElement(tag);},
 createTextNode(value){return {textContent:value};}
};
function fixture(){
 const arena=new Node('section',document);arena.rect={left:0,top:0,width:390,height:400};
 const a=new Node('div',document);a.rect={left:12,top:80,width:65,height:80};a.src='/hashbyte.webp';
 const t=new Node('div',document);t.rect={left:220,top:195,width:75,height:80};
 return {arena, refs:{p1:[a,t],p2:[t]}, clock:createReplayClock({raf:()=>1,caf:()=>{},document})};
}
const event=(signature,params={})=>({t:'signature',type:'signature',side:'p1',idx:0,tside:'p2',tidx:0,signature,...params});
test('all six server signatures render transient effects driven by the existing replay clock',()=>{
 for(const key of ['miner','hashbyte','ledger','block','network','genesis']){
  const {arena,refs,clock}=fixture();
  const ev=event(key,{status:'target_mark',incomingSide:'p2',incomingIndex:0});
  assert.ok(sig.isSignature(ev));
  const delay=sig.start(arena,ev,refs,1,clock);
  assert.ok(delay>0);
  assert.equal(arena.children[0].className,'fa-signature');
  assert.match(arena.children[0].children[0].textContent,/\S/);
  assert.equal(arena.children[0].children.at(-1).tagName,'svg');
  clock.setPaused(true);
  clock.advance(4000);
  assert.equal(arena.children.length,1);
  clock.setPaused(false);
  clock.advance(4000);
  assert.equal(arena.children.length,0);
  clock.dispose();
 }
});
test('Block barrier persists to the redirected hit; cleanup and reduced motion are respected',()=>{
 const {arena,refs,clock}=fixture();
 const delay=sig.start(arena,event('block'),refs,1,clock);
 clock.advance(delay);
 assert.equal(arena.children.length,1);
 clock.cancel();
 assert.equal(arena.children.length,0);
 document.documentElement.dataset.reducedMotion='true';
 try {
  const d=sig.start(arena,event('genesis',{status:'target_mark'}),refs,1,clock);
  assert.equal(arena.children[0].children.length,1);
  assert.equal(arena.children[0].children[0].children[0].textContent,'Balise dissipée');
  clock.advance(d);
  assert.equal(arena.children.length,0);
 } finally {delete document.documentElement.dataset.reducedMotion;}
});
test('Network first shows the old order and then reveals the authored new order, highlights Miner',()=>{
 const {arena,refs,clock}=fixture();
 const network={side:'p1',idx:0,name:'Network'},miner={side:'p1',idx:1,name:'Miner'};
 const ev=event('network',{tside:'p1',tidx:1,orderBefore:[network,miner],orderAfter:[miner,network]});
 const delay=sig.start(arena,ev,refs,1,clock);
 const [,panel]=arena.children[0].children;
 const [heading,before,after]=panel.children;
 assert.equal(heading.textContent,'Ordre du tour');
 assert.equal(before.children[1].textContent,'Network');
 assert.equal(after.children[1].textContent,'Miner');
 assert.equal(after.children[1].className,'sig-next');
 assert.equal(after.style.visibility,'hidden');
 clock.advance(delay*.5);
 assert.equal(after.style.visibility,'visible');
 clock.dispose();
 assert.equal(arena.children.length,0);
});
test('only authoritative signatures are rendered and localized; Fosse unchanged',()=>{
 assert.equal(sig.isSignature({t:'sp',signature:'miner'}),false);
 assert.equal(sig.isSignature({type:'signature',signature:'constructor'}),false);
 assert.equal(sig.isSignature({type:'signature',signature:'miner'}),true);
 global.I18N={getLang:()=> 'ZH',t:key=>key};
 try {assert.equal(sig.name(event('ledger')),'冲销分录');}
 finally {delete global.I18N;}
 for (const file of ['campaign.jsx','arene-battle.jsx']) assert.match(fs.readFileSync(file,'utf8'), /FA_SIGNATURES\.start/);
 assert.doesNotMatch(fs.readFileSync('fosse.jsx','utf8'), /FA_SIGNATURES/);
});
test('Miner and Genesis source landmarks use displayed rank art and mirror horizontally',()=>{
 const miner='/assets/entities/original-ranks/miner-B.webp?v=605';
 assert.deepEqual(sig.artAnchor('miner',miner,'p2'),{x:.735,y:.745,boreDirection:-1});
 const mirrored=sig.artAnchor('miner',miner,'p1');
 assert.ok(Math.abs(mirrored.x+.735-1)<1e-8);
 assert.equal(mirrored.boreDirection,1);
 assert.notEqual(sig.artAnchor('genesis','/assets/entities/original-ranks/genesis-S.webp','p2').x,
                 sig.artAnchor('genesis','/assets/entities/Genesis.webp','p2').x);
 assert.equal(sig.artAnchor('miner','/assets/entities/fusions/miner+ledger-C.webp','p1'),null);
});
