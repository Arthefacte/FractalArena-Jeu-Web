"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");
const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");

function fixture({ selected = ["a","c","b"], withChampion = false, autoRunning = false, free = true, active = true } = {}) {
  const calls = [], values = [];
  let i = 0;
  const roster = [
    { id:"a", name:"HashByte #1002", type:"HASH", image_key:"HashByte", rarity:"Legendary", rank:"S", level:100 },
    { id:"b", name:"Miner #321", type:"MINING", image_key:"Miner", rarity:"Rare", rank:"B", level:22 },
    { id:"c", name:"L'archiviste des profondeurs #9011", type:"LEDGER", image_key:"LEDGER", rarity:"Epic", rank:"A", level:41 },
    { id:"d", name:"Genesis #441",type:"GENESIS",image_key:"GENESIS",rarity:"Common",rank:"C",level:5 },
  ];
  const score = { best_floor: 8, claimed_tiers: [1,5], free_run_used: true, runs_paid: free ? 0 : 1 };
  const run = { floor: 9, free, roster_state: { a:{hp_frac:.86}, b:{hp_frac:.24}, c:{hp_frac:1}, d:{hp_frac:0,dead:true} } };
  values[0] = { loading:false,error:false,weekKey:"fixture",weekEndsAt:Date.now()+3600000,score,run:active ? run:null,mutators:[] };
  values[10] = autoRunning;
  const React = {
    createElement(type,props,...children) {return { type, props:props || {}, children };},
    useState(initial) {const index=i++; if(!(index in values))values[index]=initial; return [values[index],v=>{values[index]=typeof v==="function"?v(values[index]):v;}];},
    useEffect(){}, useRef(value){return {current:value};},
  };
  const context = vm.createContext({ window:{}, React, console });
  for (const f of ["data.js","i18n.js","tour-ui.js","champion-ui.js"]) vm.runInContext(read(f),context);
  const W=context.window, I=W.FA_I18N;
  I.setLang("FR");
  const g = {
    wallet:"fixture", authToken:"fake", roster, selected, options:{}, championsList:[], towerPrizesHistory:[],
    championBorrow:withChampion?{name:"Ally",ownerId:"ally",beast:{id:"champ"}}:null,
  };
  const actions = {toggleSelect(id,n){calls.push([id,n]);}};
  Object.assign(W,{useFA:()=>({g,actions,toast(){}}), cx:(...x)=>x.join(" "),fmt:String,rarityLabel:String,
    Bar:"Bar",Modal:"Modal",PostureSelect:"PostureSelect",DesignTower:"DesignTower",ChampionRow:"ChampionRow",IllustratedMark:"IllustratedMark"});
  vm.runInContext(read("build/tour.js"),context);
  function render(){i=0;return W.Tour();}
  return { render,calls,values,W,roster,run };
}
const walk = root => {
  const nodes=[];
  (function visit(n) {
    if(Array.isArray(n)) return n.forEach(visit);
    if(!n || typeof n!=="object")return;
    nodes.push(n); n.children.forEach(visit);
  })(root);
  return nodes;
};
const named=(root,name)=>walk(root).find(n=>n.props.className===name);
const textOf=n=>Array.isArray(n)?n.map(textOf).join(""):n&&typeof n==="object"?textOf(n.children):typeof n==="boolean"||n==null?"":String(n);

test("compiled active Tour shows inherited selection, dedicated slot meta row, full labels and actual run HP",()=>{
  const f=fixture(),screen=f.render(), roster=named(screen,"tour-run-roster");
  const entries=walk(roster).filter(x=>typeof x.type==="function"&&x.type.name==="TourBeastTile");
  assert.deepEqual(entries.map(n=>n.props.beast.id),["a","b","c","d"]);
  const cards=entries.map(n=>n.type(n.props));
  assert.deepEqual(cards.map(n=>n.props["aria-pressed"]),[true,true,true,false]);
  assert.deepEqual(cards.slice(0,3).map(n=>textOf(named(n,"tower-run-slot mono"))),["AV","AR","MI"]);
  for (const [card,index] of cards.map((c,i)=>[c,i])) {
    const meta=named(card,"tower-run-card-meta"),art=named(card,"tower-run-card-art");
    assert.ok(meta && art && card.children.indexOf(meta)<card.children.indexOf(art));
    assert.equal(textOf(named(card,"tower-run-card-name")),f.roster[index].name);
    assert.equal(textOf(named(card,"tower-run-card-level mono")),"LV"+f.roster[index].level);
    const img=walk(art).find(x=>x.type==="img");
    assert.equal(img.props.src,f.W.FA_DATA.artFor(f.roster[index]));
    const bar=walk(card).find(x=>x.type==="Bar");
    assert.equal(bar.props.frac,[.86,.24,1,0][index]);
    assert.equal(named(card,"tower-run-card-hp").type,"div");
    assert.match(textOf(named(card,"tower-run-card-hp")),/^(86%|24%|100%|MORTE)$/);
  }
  assert.equal(cards[3].props.disabled,true);
  assert.equal(named(screen,"tower-run-alive mono").children.join(""),"3 vivantes");
  cards[1].props.onClick();
  assert.deepEqual(f.calls,[["b",3]]);
});

test("champion still limits own selection to two; abandon opens existing confirmation and free cap stays conditional",()=>{
  const f=fixture({selected:["c","a"],withChampion:true,free:false});
  const screen=f.render();
  assert.equal(named(screen,"tower-run-free mono"),undefined);
  const tile=walk(named(screen,"tour-run-roster")).find(n=>typeof n.type==="function"&&n.type.name==="TourBeastTile");
  tile.props.onToggle();
  assert.deepEqual(f.calls,[["a",2]]);
  named(screen,"btn ghost sm tower-run-abandon").props.onClick();
  const confirm=walk(f.render()).find(n=>n.type==="Modal");
  assert.ok(confirm);
  assert.match(textOf(confirm),/Abandonner ce run/);
  const free=f.render(); assert.equal(named(free,"tower-run-panel").type,"section");
  const a=fixture({autoRunning:true});
  assert.equal(named(a.render(),"btn ghost sm tower-run-abandon").props.disabled,true);
  assert.equal(walk(a.render()).some(n=>n.type==="ChampionRow"),false);
  assert.ok(named(fixture().render(),"tower-run-free mono"));
  assert.equal(named(fixture({active:false}).render(),"tower-run-panel"),undefined);
});

test("responsive stylesheet is scoped to the run, restores visible HP bars and has a truly narrow grid fallback",()=>{
  const css=read("tower-station.css");
  assert.match(css,/\.tower-run-panel\s*\{[^}]*container:tower-run\s*\/\s*inline-size/);
  assert.match(css,/\.tower-run-panel \.tour-run-roster\s*\{[^}]*grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(css,/@container tower-run \(max-width:243px\)\s*\{\s*\.tower-run-panel \.tour-run-roster\s*\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(css,/\.tower-run-card-hp \.bar[^{}]*\{[^}]*height:7px/);
  assert.match(css,/\.tower-run-slot\s*\{[^}]*min-height:20px/);
  assert.match(css,/\.tower-run-header \.btn\.tower-run-abandon\s*\{[^}]*min-height:44px/);
  assert.match(css,/\.design-client \.design-view\.design-tour\s*\{[^}]*padding-bottom:calc\(84px \+ env\(safe-area-inset-bottom/);
  assert.match(read("tour.jsx"),/onToggle=\{\(\) => actions\.toggleSelect\(beast\.id, ownNeeded\)\}/);
  const src=read("tour.jsx").replace(/\r\n/g,"\n");
  assert.equal(JSON.parse(read("build/sources.json"))["tour.jsx"],crypto.createHash("sha256").update(src).digest("hex"));
});
