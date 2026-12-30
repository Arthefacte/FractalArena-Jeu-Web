"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const rarities=["Common","Rare","Epic","Legendary"],order={Common:0,Rare:1,Epic:2,Legendary:3};
const labels={FR:["Commune","Rare","Épique","Légendaire"],EN:rarities,ZH:["普通","稀有","史诗","传说"]};
const ranks={C:"#9ca3af",B:"#3b82f6",A:"#f7931a",S:"#facc15"},colors={Common:"#9ca3af",Rare:"#3b82f6",Epic:"#b026ff",Legendary:"#f7931a"};
for(const file of ["expeditions.jsx","build/expeditions.js"]) {
 function renderer(lang){
 const src=fs.readFileSync(file,"utf8"),a=src.indexOf("function ExpeditionRosterCard("),b=src.indexOf("function fmtClock(",a);
 assert.ok(a>=0&&b>a);
 const code=src.slice(a,b),react=code.includes("React.createElement")?code:require("@babel/standalone").transform(code,{presets:["react"]}).code;
 const I18N={t:k=>({FG_RANK:"Rang",DA_RARITY:"Rareté",EXP_ACTIVE_TEAM:"Équipe active",EXP_IN_EXPEDITION:"En expédition",EXP_EXHAUSTED_TAG:"Épuisée"})[k]||k};
 const ctx={React:{createElement:(type,props,...children)=>({type,props:props||{},children})},D:{RANK_LIST:Object.keys(ranks),RANK_COLORS:ranks,RARITY_ORDER:order,RARITY_COLORS:colors,displayName:b=>b.name},I18N,typeMeta:()=>({color:"#abc",rgb:"0,1,2"}),window:{rarityLabel:r=>labels[lang][order[r]],NewInterface:{entityArt:b=>"portrait-"+b.id,entityCardArt:b=>"card-"+b.id}}};
 return vm.runInNewContext(react+"\nExpeditionRosterCard",ctx);
 }
 test(file+" : reserved running or paused trio is disabled and visibly labelled independently of rarity",()=>{
  const render=renderer("FR");const b={id:"test",name:"Block",rank:"A",rarity:"Epic",type:"BLOCK",level:13};
  for(const paused of [false,true])for(const citadelle of [false,true]){
   const view=render({b,isBusy:true,isTired:false,selected:false,activeTeam:true,loopReserved:true,loopPaused:paused,citadelle,ready3:false,toggle(){}});
   assert.equal(view.props.disabled,true);assert.equal(view.props["data-loop-reserved"],"true");
   assert.equal(view.children[3].props["data-rarity"],"Epic");const label=view.children[4];assert.equal(label.props.className,"exq-loop-reserved");
   assert.equal(label.children[0].props.src,"assets/nav-icons/citadel/loop-auto.webp");assert.equal(label.children[1].children[0],paused?"EXP_LOOP_PAUSED":"EXP_LOOP_RESERVED");
   assert.equal(view.children[0].props.style.filter,"none");
  }
 });
 test(file+" : four rarities independent from rank A, always visible with active/busy/exhausted states",()=>{
 for(const lang of Object.keys(labels)){
  const render=renderer(lang);
  for(const [index,rarity] of rarities.entries())for(const status of ["available","active","busy","tired"]){
   const b={id:"test",name:"Block",rank:"A",rarity,type:"BLOCK",level:13},toggle=()=>{};
   const view=render({b,isTired:status==="tired",isBusy:["busy","tired"].includes(status),selected:false,activeTeam:status==="active",citadelle:true,ready3:false,toggle});
   const rank=view.children[1],badge=view.children[3],statusNode=view.children[4];
   assert.equal(rank.props["data-rank"],"A");assert.equal(rank.children[0].children[0],"Rang");
   assert.equal(badge.props["data-rarity"],rarity);assert.equal(badge.props.style["--rarity-tone"],colors[rarity]);
   assert.equal(badge.children[0].children[0].length,index+1);assert.equal(badge.children[1].children[0],labels[lang][index]);
   assert.equal(statusNode.children[0],{available:"BLOCK",active:"Équipe active",busy:"En expédition",tired:"Épuisée"}[status]);
   assert.equal(view.props["data-portrait-motion"],["busy","tired"].includes(status)?"still":"ready");assert.equal(view.props.disabled,["busy","tired"].includes(status));assert.equal(view.props.onClick,toggle);
  }
 }
 });
 test(file+" : rarity neither changes selection limit nor fabricates an unavailable value",()=>{
  const render=renderer("FR"),b={id:"x",name:"Block",rank:"A",rarity:"Mystery",type:"BLOCK",level:1};
  const v=render({b,isBusy:false,isTired:false,selected:false,activeTeam:false,citadelle:true,ready3:true,toggle(){}});
  assert.equal(v.props.disabled,true);const badge=v.children[3];assert.equal(badge.props["data-rarity"],"unknown");assert.equal(badge.children[0].children[0].length,0);
  assert.match(badge.children[1].children[0],/Rareté/);
  const u=render({b,isBusy:false,isTired:false,selected:true,activeTeam:false,citadelle:true,ready3:true,toggle(){}});
  assert.equal(u.props.disabled,false);assert.equal(u.props["aria-pressed"],true);
 });
}
test("roster still uses authoritative selector and availability",()=>{const src=fs.readFileSync("expeditions.jsx","utf8");assert.match(src,/if \(isBusy\) return;/);assert.match(src,/s.length < 3 \? \[\.\.\.s, b.id\] : s/);assert.match(src,/activeTeam=\{\(g.selected \|\| \[\]\).includes\(b.id\)\}/);});
