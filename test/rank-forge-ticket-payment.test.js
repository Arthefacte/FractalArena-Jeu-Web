"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
const plain=o=>JSON.parse(JSON.stringify(o));

function fixture(rank,success=true){
 const values=[],calls=[],scene=[],toasts=[];
 const roster=[{id:"keep",type:"LEDGER",rank,rarity:"Common",level:5,xp:50},{id:"donor1",type:"BLOCK",rank,rarity:"Common",level:1},{id:"donor2",type:"NETWORK",rank,rarity:"Common",level:1}];
 let i=0;
 const React={createElement(type,props,...children){return {type,props:props||{},children}},Fragment:"Fragment"};
 function useState(initial){const index=i++;if(!(index in values))values[index]=typeof initial==="function"?initial():initial;return [values[index],v=>{values[index]=typeof v==="function"?v(values[index]):v}];}
 const c=vm.createContext({window:{},React});
 for(const f of ["data.js","i18n.js","forge-ui.js"])vm.runInContext(read(f),c);
 const D=c.window.FA_DATA,I18N=c.window.FA_I18N;
 I18N.setLang("FR");
 c.window.FA_FORGE_CINE={play(opts){scene.push(opts)}};
 Object.assign(c,{D,I18N,useState,fmt:String,rarityLabel:String,TokenIcon:"TokenIcon",TicketIcon:"TicketIcon",Modal:"Modal",CreatureCard:"CreatureCard",
  ReactDOM:{createPortal:n=>n},document:{body:{}},
  useFA:()=>({g:{roster,liquid:80000,locked:0,ticketsSilver:150,ticketsGold:12},actions:{async rankFuse(...args){
   calls.push(plain(args));
   if(!success)return {ok:false,reason:"rank_recipe_changed"};
   const result={...roster[0],rank:c.window.FA_FORGE_UI.rankNext(rank)};
   // Simulate in-place roster mutation/removal while awaiting the server.
   roster[0].rank=result.rank;roster.splice(1);
   return {ok:true,beast:result,newRank:result.rank,equipmentDetached:[]};
  }},toast(...args){toasts.push(args)},citadelle:false})});
 const bundle=read("build/screens.js");
 const render=vm.runInContext(bundle.slice(bundle.indexOf("function rankSceneCards("),bundle.indexOf("function ForgeRangs("))+"\nForgeRankPreview",c);
 return {values,calls,scene,toasts,render(){i=0;return render();}};
}
function flatten(root){let list=[];(function visit(n){if(Array.isArray(n))return n.forEach(visit);if(!n||typeof n!=="object")return;list.push(n);n.children.forEach(visit)})(root);return list}
const prop=(n,key)=>Object.hasOwn(n.props,key);
async function submit(f,method,donors){
 const render=()=>flatten(f.render());
 render().find(n=>prop(n,"data-rank-keep")).props.onClick();
 for(let j=0;j<donors;j++)render().find(n=>prop(n,"data-rank-donor")&&!n.props["aria-pressed"]).props.onClick();
 const radio=render().find(n=>n.props["data-rank-pay"]===method);
 assert.ok(radio);assert.equal(radio.props.disabled,false);radio.props.onChange();
 assert.equal(f.calls.length,0);
 const submit=render().find(n=>n.props.className==="btn rank-workshop-submit");
 assert.equal(submit.props.disabled,false);
 submit.props.onClick();
 await render().find(n=>prop(n,"data-rank-confirm")).props.onClick();
}

for(const [rank,method,cost,donors] of [["C","silver",100,1],["B","silver",30,1],["A","silver",50,2],["A","gold",4,2],["A","fa",50000,2]])test(`le vrai composant envoie ${rank} / ${method} au serveur fictif puis à la scène`,async()=>{
 const f=fixture(rank);await submit(f,method,donors);
 assert.deepEqual(f.calls,[[["keep","donor1",...(donors===2?["donor2"]:[])],"keep",method,cost]]);
 assert.equal(f.scene.length,1);
 const o=f.scene[0];assert.deepEqual(plain(o.rankPayment),{method,cost});assert.equal(o.mode,"rank");
 assert.equal(o.rankCards.kept.rank,rank);assert.equal(o.rankCards.sacrificed.length,donors);
 assert.equal(f.values[5],null,"la réinitialisation de la radio ne modifie pas le snapshot");
 o.onDone();assert.equal(f.values[3],false);
});
test("un refus serveur ne joue aucune cinématique",async()=>{const f=fixture("C",false);await submit(f,"silver",1);assert.equal(f.calls.length,1);assert.equal(f.scene.length,0);assert.equal(f.toasts.length,1)});

function rendererFixture(){
 const scene=read("forge-presentation.js"),created=[];
 const element=()=>({dataset:{},children:[],attrs:new Set(),style:{removeProperty(k){delete this[k]}},
  replaceChildren(...c){this.children=c},toggleAttribute(k,v){if(v)this.attrs.add(k);else this.attrs.delete(k)}});
 const host=element();
 host.getBoundingClientRect=()=>({left:0,top:0,height:260,width:320});
 host.parentElement={querySelector:s=>s===".forge-hopper"?{getBoundingClientRect:()=>({left:101,right:219,top:134,width:118})}:{getBoundingClientRect:()=>({top:180})}};
 const c=vm.createContext({window:{FA_ASSET_URL:p=>p},document:{createElement(){const e=element();created.push(e);return e;}},DOMException});
 const module=vm.runInContext(scene.slice(scene.indexOf(" function rankTicketFeed"),scene.indexOf(" function makeRankCard"))+"\n({rankTicketFeed,mountTicketRain})",c);
 return {...module,created,host};
}
for(const [method,file,cost,count] of [["silver","ticket-argent.svg",50,7],["gold","ticket-or.svg",4,4]])test(`pluie réelle des sprites ${method}, chute, réception et nettoyage`,()=>{
 const f=rendererFixture(),feed=f.rankTicketFeed({mode:"rank",success:true,rankPayment:{method,cost}});
 assert.equal(feed.art,"assets/"+file);assert.ok(fs.existsSync(path.join(__dirname,"..",feed.art)));
 assert.equal(feed.count,count);
 const ctrl=new AbortController(),drops=[],motors=[];
 const rain=f.mountTicketRain(f.host,feed,ctrl.signal,{onToken:i=>drops.push(i),onReceived:()=>motors.push(1)});
 assert.equal(f.host.children.length,count);assert.ok(f.host.children.every(x=>x.src===feed.art));
 assert.equal(f.host.style.clipPath,"inset(0px 0px 80.5px 0px)");
 rain.draw(0,"sacrifice");assert.ok(f.host.children.every(x=>x.hidden));
 rain.draw(.8,"prepare");assert.ok(f.host.children.some(x=>!x.hidden));assert.match(f.host.children[0].style.transform,/^translate\(/);
 assert.equal(f.host.attrs.has("data-received"),false);
 rain.draw(2.2,"prepare");assert.equal(f.host.attrs.has("data-received"),true);assert.equal(drops.length,count);assert.equal(motors.length,1);
 rain.draw(3,"act");assert.ok(f.host.children.every(x=>x.hidden));assert.equal(motors.length,1);assert.equal(drops.length,count);
 ctrl.abort();assert.equal(f.host.children.length,0);assert.equal(f.host.attrs.has("data-received"),false);
 rain.dispose();assert.equal(f.host.children.length,0);
});
test("FA, anciens rangs et autres forges gardent la branche existante des jetons/fragments",()=>{
 const f=rendererFixture();
 for(const opts of [{mode:"rank",rankPayment:{method:"fa",cost:50000}},{mode:"rank"},{mode:"fuse",rankPayment:{method:"silver",cost:50}},{mode:"craft-core"},{mode:"craft-relic"},{mode:"rank",success:false,rankPayment:{method:"gold",cost:4}}])assert.equal(f.rankTicketFeed(opts),null);
 const src=read("forge-presentation.js");
 assert.match(src,/if\(tickets\)tokens=mountTicketRain[\s\S]*?else try\{[\s\S]*?relicCraft\?window\.FA_RELIC_ASSETS\.shards[\s\S]*?coreCraft\?window\.FA_CORE_ASSETS\.shards[\s\S]*?'assets\/jeton\.glb'/);
 assert.match(read("forge-cine.js"),/window\.FA_FORGE_PRESENTATION\.play\(opts\)/);
 assert.match(read("index.html"),/forge-presentation\.css\?v=\d+/);
 assert.match(read("forge-presentation.css"),/\.forge-ticket-drop\[hidden\]\{display:none\}/);
});
