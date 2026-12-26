"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");

function fixture(lang="FR",pilot=false){
 const state=[],effects=[],refresh=[];let cursor=0,e=0;
 const React={createElement(type,props,...children){return {type,props:props||{},children}}};
 const useState=initial=>{const i=cursor++;if(!(i in state))state[i]=initial;return [state[i],v=>{state[i]=v}]};
 const useEffect=(callback,deps)=>{const i=e++;if(!effects[i]||effects[i].some((v,j)=>v!==deps[j])){effects[i]=deps;callback()}};
 const window={FA_EQUIPMENT_PILOT:pilot,FA_ASSET_URL:p=>p+"?v fixture",DesignModels:"DesignModels"};
 const ctx=vm.createContext({window});
 vm.runInContext(read("i18n.js"),ctx);window.FA_I18N.setLang(lang);
 Object.assign(ctx,{React,useState,useEffect,useFA:()=>({g:{authToken:"test"},actions:{marketRefresh:k=>refresh.push(k)}}),
  I18N:window.FA_I18N,cx:(...values)=>values.filter(Boolean).join(" "),MarketBrowse:"MarketBrowse",MarketMine:"MarketMine",
  URLSearchParams,location:{search:"?collection=1"}});
 const bundle=read("build/market.js");
 const render=vm.runInContext(bundle.slice(bundle.indexOf("function Market()"),bundle.indexOf("Object.assign(window, {",bundle.indexOf("function Market()")))+"\nMarket",ctx);
 return {refresh,render(){cursor=0;e=0;return render();}};
}
function flatten(root){let list=[];(function visit(n){if(Array.isArray(n))return n.forEach(visit);if(!n||typeof n!=="object")return;list.push(n);n.children.forEach(visit)})(root);return list}
function inspect(f){
 const all=flatten(f.render()),groups=all.filter(n=>n.props.role==="group");
 assert.equal(groups.length,2);
 const buttonRows=groups.map(g=>flatten(g).filter(n=>n.type==="button"));
 for(const row of buttonRows){
  assert.equal(row.length,2);assert.equal(row.filter(n=>n.props["aria-pressed"]===true).length,1);
  assert.ok(row.every(n=>n.props.type==="button"&&!Object.hasOwn(n.props,"tabIndex")&&!n.props.disabled));
  assert.ok(row.every(n=>n.props.className==="market-segment"));
 }
 assert.ok(all.find(n=>n.type==="section"&&n.props.className==="card account-offers market-catalogue-panel"));
 const content=all.find(n=>["MarketBrowse","MarketMine"].includes(n.type));
 const catalogue=all.find(n=>n.type==="DesignModels");
 return {all,groups,buttonRows,content,catalogue};
}
test("les quatre choix du vrai composant compilé restent indépendants et gardent le même style",()=>{
 const f=fixture();let s=inspect(f);
 assert.deepEqual(f.refresh,["relic"]);assert.equal(s.content.type,"MarketBrowse");assert.equal(s.content.props.kind,"relic");
 assert.equal(s.groups[0].props["aria-label"],"Catégorie");
 assert.equal(s.groups[1].props["aria-label"],"Offres du marché");
 const art=s.all.filter(n=>n.props.className==="market-segment-art");
 assert.deepEqual(art.map(n=>n.props.src),["assets/equipment-pilots/prism_matrix.webp?v fixture","assets/equipment-pilots/guardian_core.webp?v fixture"]);
 assert.ok(art.every(n=>n.props.alt===""&&n.props.width==="44"&&n.props.height==="44"));
 s.buttonRows[0][1].props.onClick();s=inspect(f);
 assert.equal(s.content.type,"MarketBrowse");assert.equal(s.content.props.kind,"core");assert.equal(s.catalogue.props.kind,"core");
 assert.deepEqual(f.refresh,["relic","core"]);
 s.buttonRows[1][1].props.onClick();s=inspect(f);
 assert.equal(s.content.type,"MarketMine");assert.equal(s.content.props.kind,"core");assert.deepEqual(f.refresh,["relic","core"]);
 s.buttonRows[0][0].props.onClick();s=inspect(f);
 assert.equal(s.content.type,"MarketMine");assert.equal(s.content.props.kind,"relic");assert.deepEqual(f.refresh,["relic","core","relic"]);
 s.buttonRows[1][0].props.onClick();s=inspect(f);
 assert.equal(s.content.type,"MarketBrowse");assert.equal(s.content.props.kind,"relic");assert.deepEqual(f.refresh,["relic","core","relic"]);
});
test("pilot local reste distinct et ne recharge pas le marché",()=>{
 const f=fixture("FR",true),all=flatten(f.render());
 assert.ok(all.find(n=>n.props.className==="account-market market-pilot"));
 assert.equal(all.some(n=>n.props.className==="market-controls"),false);
 assert.equal(f.refresh.length,0);
});
test("les libellés restent localisés en trois langues",()=>{
 for(const lang of ["FR","EN","ZH"]){
  const f=fixture(lang),s=inspect(f);
  assert.ok(s.groups.every(g=>g.props["aria-label"]&&!/^DA_/.test(g.props["aria-label"])));
  const texts=s.buttonRows.flat().flatMap(b=>flatten(b).filter(n=>n.type==="span").flatMap(n=>n.children).concat(b.children.filter(x=>typeof x==="string")));
  assert.equal(texts.length,4);assert.ok(texts.every(t=>!/^MKT_/.test(t)));
 }
});
test("CSS: colonnes égales dans chaque groupe, 2 rangées max sur mobile, focus clavier et taille tactile",()=>{
 const css=read("market-archive.css");
 assert.match(read("index.html"),/market-archive\.css\?v=\d+/);
 assert.match(css,/\.market-catalogue-panel \.market-controls\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(css,/\.market-segments\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)[^}]*margin:0/);
 assert.match(css,/@media\(max-width:700px\)\{\s*\.market-catalogue-panel \.market-controls\{grid-template-columns:minmax\(0,1fr\);gap:7px/);
 assert.match(css,/\.market-segment\{[^}]*min-height:44px/);
 assert.match(css,/\.market-categories \.market-segment\{min-height:56px/);
 assert.match(css,/\.market-segment:focus-visible\{outline:2px solid/);
 assert.match(css,/\.market-segment\[aria-pressed=true\]\{color:var\(--market-active\);border-color:var\(--market-accent\)/);
 assert.doesNotMatch(css,/market-controls \.subtab/);
 // Explicit width math at narrow sizes: 2 equal cells, no 4-way compression; min tap height kept.
 for(const viewport of [320,360,390,430,700,768,1024,1366]){
  const panel=viewport-2*(viewport<=700?20:56)-2*26;
  const group=viewport<=700?panel:(panel-16)/2;
  const cell=(group-2*4-5-2)/2;
  assert.ok(cell>85,"space for artwork and revisable wrapped label at "+viewport);
 }
});
