"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");

const CSS = read("forge-rank-workshop.css");
const rules = CSS.slice(CSS.indexOf("/* Le menu mobile occupe le bas"));
const STYLES = read("styles.css");

test("la réserve fait partie du vrai écran Forge scrollable, pas de sa dernière carte ou d'une modale", () => {
  assert.match(read("design-layout.jsx"), /className=\{'view-content design-view design-'\+g\.view\}/);
  const designFrame = read("design-layout.jsx").split("function DesignFrame")[1].split("function EntityImage")[0];
  assert.doesNotMatch(designFrame,/page-footer/);
  assert.match(read("index.html"), /forge-rank-workshop\.css\?v=\d+/);
  assert.match(rules,/^@media \(max-width:700px\)\s*\{/m);
  assert.match(rules,/\.design-client \.design-view\.design-forge\s*\{[^}]*padding-block-end:calc\(84px \+ env\(safe-area-inset-bottom, 0px\)\)/);
  assert.match(rules,/\.rank-workshop :where\(button, \[tabindex\], input\)\s*\{[^}]*scroll-margin-block-end:calc\(84px \+ env\(safe-area-inset-bottom, 0px\)\)/);
});

test("la hauteur réservée couvre la barre fixe et 20 px de marge, même avec une zone sûre", () => {
  assert.match(STYLES,/@media\(max-width:700px\)\{[^\n]*\.design-client \.mobile-nav\{display:flex\}/);
  const m = STYLES.match(/\.mobile-nav\{display:flex;position:fixed;left:0;right:0;bottom:0;height:(\d+)px;/);
  assert.ok(m,"hauteur de navigation mobile introuvable");
  const p = rules.match(/padding-block-end:calc\((\d+)px \+ env\(safe-area-inset-bottom, 0px\)\)/);
  assert.ok(p,"réserve mobile absente");
  // Calcul de garde : à la limite du scroll, la ligne peut remonter de nav+20px.
  // Une zone sûre éventuelle est prise en compte des deux côtés.
  for (const width of [320,360,390,430,600,700]) for (const safe of [0,20,34,48]) {
    const nav = Number(m[1]) + safe;
    const clearance = Number(p[1]) + safe;
    assert.ok(clearance-nav >= 20, "réserve insuffisante à "+width+"px, zone sûre "+safe);
  }
  assert.equal((rules.match(/@media/g)||[]).length,1,"pas de réserve supplémentaire sur desktop");
});

function rankFixture() {
  const values = [], calls = [];
  let i=0;
  const roster = [
    {id:"x",name:"Miner #177",type:"MINING",rank:"A",rarity:"Common"},
    {id:"y",name:"Ledger #3",type:"LEDGER",rank:"S",rarity:"Common"},
    {id:"883",name:"Network #883",type:"NETWORK",rank:"B",rarity:"Common",level:13},
    {id:"634",name:"Block #634",type:"BLOCK",rank:"C",rarity:"Common",level:1},
  ];
  const React = {
    createElement(type,props,...children) {return {type,props:props||{},children};},
    Fragment:"Fragment"
  };
  function useState(initial) {
    const index=i++;
    if (!(index in values)) values[index]=typeof initial==="function"?initial():initial;
    return [values[index],v=>{values[index]=typeof v==="function"?v(values[index]):v;}];
  }
  const context = vm.createContext({ window:{}, React });
  for (const f of ["data.js","i18n.js","forge-ui.js"]) vm.runInContext(read(f),context);
  context.window.FA_I18N.setLang("FR");
  const D=context.window.FA_DATA, I18N=context.window.FA_I18N;
  Object.assign(context,{D,I18N,useState,fmt:String,rarityLabel:String,TokenIcon:"TokenIcon",TicketIcon:"TicketIcon",
    CreatureCard:"CreatureCard",useFA:()=>({g:{roster,liquid:50000,locked:0,ticketsSilver:99,ticketsGold:99},
      actions:{rankFuse(...x){calls.push(x);}},toast(){},citadelle:false})});
  const bundle = read("build/screens.js");
  const start = bundle.indexOf("function ForgeRankPreview(");
  const end = bundle.indexOf("function ForgeRangs(",start);
  assert.ok(start>=0&&end>start,"composant compilé introuvable");
  const render = vm.runInContext(bundle.slice(start,end)+"\nForgeRankPreview",context);
  return {values,calls,render(){i=0;return render();}};
}
function flatten(root) {
  const list=[];
  (function visit(n) {
    if(Array.isArray(n)) return n.forEach(visit);
    if(!n||typeof n!=="object")return;
    list.push(n); n.children.forEach(visit);
  })(root);
  return list;
}
function hasProp(n,key) {return Object.hasOwn(n.props,key);}

test("les deux cartes finales du jeu compilé ne sont pas inéligibles : les boutons existent et les deux choix fonctionnent",()=>{
  for (const id of ["883","634"]) {
    const f=rankFixture();
    const card=flatten(f.render()).find(n=>n.props["data-rank-card"]===id);
    assert.ok(card);
    const keep=flatten(card).find(n=>n.type==="button"&&hasProp(n,"data-rank-keep"));
    assert.ok(keep);
    assert.equal(keep.props.disabled,false);
    assert.equal(keep.children[0],"Conserver");
    keep.props.onClick();
    assert.equal(f.values[0],id);
    assert.equal(flatten(f.render()).find(n=>n.props["data-rank-card"]===id).props["data-rank-role"],"kept");
    assert.deepEqual(f.calls,[],"aucune forge ni dépense déclenchée par le choix");
  }
  const f=rankFixture();
  const max=flatten(f.render()).find(n=>n.props["data-rank-card"]==="y");
  assert.equal(flatten(max).some(n=>hasProp(n,"data-rank-keep")),false,"rang max S reste non sélectionnable");
  f.values[3]=true;
  const card=flatten(f.render()).find(n=>n.props["data-rank-card"]==="634");
  assert.equal(flatten(card).find(n=>hasProp(n,"data-rank-keep")).props.disabled,true,"respect du verrou busy");
});
