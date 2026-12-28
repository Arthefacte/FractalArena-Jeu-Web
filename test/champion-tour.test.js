"use strict";
/* Integration du Champion de soutien dans la Tour (manuel + auto). */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const SRC = fs.readFileSync(path.join(__dirname, "..", "tour.jsx"), "utf8");

test("la Tour integre le champion : rangee, envoi, validation a 2, erreur traduite", () => {
  assert.match(SRC, /ChampionRow/);
  assert.match(SRC, /championsList\(\)/);
  assert.match(SRC, /championBorrow/);
  assert.match(SRC, /requiredOwnCount/);
  assert.match(SRC, /champion_indisponible/);
  assert.match(SRC, /champion_epuise/);
  assert.match(SRC, /CHAMP_ACTIVE/);
});

test("l auto-combat conserve le champion et cumule la commission", () => {
  const auto = SRC.slice(SRC.indexOf("async function onAuto"), SRC.indexOf("async function onAbandon"));
  assert.match(auto, /champRef/);
  assert.match(auto, /championRunState/);
  assert.match(auto, /commission/);
  assert.match(SRC, /CHAMP_COMMISSION_GAIN/);
});

test("auto-combat : un champion epuise est RETIRE de l ecran, pas seulement du champ local", () => {
  // Vecu le 21/10/2026 : le champion atteignait son plafond d appels pendant un run
  // auto ; seul `champRef` etait purge, donc l ecran gardait « Champion actif : X »
  // et chaque combat manuel suivant relancait le meme message. L invariant est que la
  // branche d erreur purge AUSSI l emprunt visible (et re-liste pour griser la tuile).
  const auto = SRC.slice(SRC.indexOf("async function onAuto"), SRC.indexOf("async function onAbandon"));
  const i = auto.indexOf('r.reason === "champion_epuise"');
  assert.ok(i > 0, "branche champion_epuise absente de l auto-combat");
  const bloc = auto.slice(i, i + 700);
  assert.match(bloc, /champRef\.current = null/);
  assert.match(bloc, /actions\.championClearBorrow\(curChamp,curState/);
  assert.match(bloc, /actions\.championsList\(\)/);
  assert.match(bloc, /CHAMP_ERR_/);
});

test("le resultat manuel affiche la commission", () => {
  const modal = SRC.slice(SRC.indexOf("function TourResultModal"), SRC.indexOf("function Tour("));
  assert.match(modal, /CHAMP_COMMISSION_ROW/);
});

test("la selection est plafonnee a 2 avec un champion (pas de 4e entite jetee)", () => {
  // La grille de la Tour passe ownNeeded (2 avec champion, 3 sans) au toggleSelect :
  // impossible de cocher une 3e entite propre qui serait jetee silencieusement.
  assert.match(SRC, /toggleSelect\(beast\.id, ownNeeded\)/);
  // Le prompt de combat suit le champion (CHAMP_NEED2) au lieu d'un TOUR_NEED3 trompeur.
  assert.match(SRC, /I18N\.t\(champ \? "CHAMP_NEED2" : "TOUR_NEED3"\)/);
  // app.jsx : toggleSelect accepte un plafond et championPickBorrow tronque a 2.
  const APP = fs.readFileSync(path.join(__dirname, "..", "app.jsx"), "utf8");
  assert.match(APP, /toggleSelect\(id, cap = 3\)/);
  assert.match(APP, /FA_CHAMPION_UI\.pickBorrowState/);
  // La Tour passe mon wallet a ChampionRow : mon propre champion est retire de la liste.
  assert.match(SRC, /myWallet=\{g\.wallet\}/);
});

const vm=require("node:vm");
globalThis.window=globalThis.window||{};
require("../champion-ui.js");require("../tour-ui.js");
const CU=window.FA_CHAMPION_UI,TU=window.FA_TOUR_UI;
test("Tour : le dixième combat libère le champion et le suivant emploie exactement l'arrière initial",async()=>{
 const roster=["A","B","D","C"].map(id=>({id,name:id})),champ={owner_id:"op_test",name:"Test",beast:{id:"CH"}};
 const g=CU.pickBorrowState({roster,selected:["A","B","C"],championsList:[champ]},champ);
 let live=g,calls=[],refresh=0;
 const ctx={g,champ,CU,TU,run:{floor:1,roster_state:{}},posture:"equilibre",busy:false,runningRef:{current:false},mountedRef:{current:true},stopRef:{current:false},
  actions:{async towerFight(ids,posture,entry){calls.push({ids:[...ids],champ:entry?.beast.id||null});const n=calls.length;return {ok:true,won:true,floor:n+1,bestFloor:n,runOver:n===11,rosterState:{},rewards:{tiers:[]},champion:entry?{commission:0,epuise:n===10}:null};},championClearBorrow(...args){live=CU.clearBorrowState(live,...args);},championsList(){refresh++;}},
  setAutoRunning(){},setAutoLog(){},setAutoRecap(){},setSt(){},newCasualties:()=>[],sleep:async()=>{},toast(){},I18N:{t:k=>k},tourErr:x=>x};
 await vm.runInNewContext(SRC.slice(SRC.indexOf("async function onAuto"),SRC.indexOf("async function onAbandon"))+"\nonAuto()",ctx);
 assert.equal(calls.length,11);for(const call of calls.slice(0,10)){assert.deepEqual(call.ids,["A","B"]);assert.equal(call.champ,"CH");}
 assert.deepEqual(calls[10],{ids:["A","B","C"],champ:null});assert.deepEqual(live.selected,["A","B","C"]);assert.equal(live.championBorrow,null);assert.equal(refresh,1);
});
test("Tour manuel : dixième combat préserve le replay emprunté et rétablit l'arrière",async()=>{
 const roster=["A","B","C"].map(id=>({id})),champ={owner_id:"op_test",name:"Test",beast:{id:"CH"}};
 const g=CU.pickBorrowState({roster,selected:["A","B","C"],championsList:[champ]},champ);let live=g,battle;
 const ctx={g,champ,CU,run:{floor:10},engage:{ok:true},ownNeeded:2,selectedBeasts:roster.slice(0,2),rosterState:{},posture:"equilibre",busy:false,setBusy(){},setBattle(x){battle=x;},setResult(){},setSt(){},refresh(){},toast(){},I18N:{t:k=>k},
  actions:{async towerFight(){return {ok:true,won:true,events:[],enemy:[],floor:11,bestFloor:10,rosterState:{},runOver:false,rewards:{tiers:[]},champion:{commission:1,epuise:true}}},championClearBorrow(...args){live=CU.clearBorrowState(live,...args)},championsList(){} }};
 await vm.runInNewContext(SRC.slice(SRC.indexOf("async function onFight"),SRC.indexOf("function sleep"))+"\nonFight()",ctx);
 assert.deepEqual(Array.from(battle.p1Team,b=>b.id),["A","B","CH"]);assert.deepEqual(live.selected,["A","B","C"]);
});

test("Tour : défaite / fin de run avant le dixième, puis Fosse conserve les trois entités",async()=>{
 const roster=["A","B","C"].map(id=>({id})),champ={owner_id:"op_test",name:"Test",beast:{id:"CH"}};
 const g=CU.pickBorrowState({roster,selected:["A","B","C"],view:"tour"},champ);let live=g;
 const ctx={g,champ,CU,run:{floor:10},engage:{ok:true},ownNeeded:2,selectedBeasts:roster.slice(0,2),rosterState:{},posture:"equilibre",busy:false,setBusy(){},setBattle(){},setResult(){},setSt(){},refresh(){},toast(){},I18N:{t:k=>k},
  actions:{async towerFight(){return {ok:true,won:false,events:[],enemy:[],floor:null,bestFloor:10,rosterState:{C:{dead:true}},runOver:true,rewards:{tiers:[]},champion:{commission:0,epuise:false}}},championClearBorrow(...args){live=CU.clearBorrowState(live,...args)},championsList(){} }};
 await vm.runInNewContext(SRC.slice(SRC.indexOf("async function onFight"),SRC.indexOf("function sleep"))+"\nonFight()",ctx);
 assert.equal(live.championBorrow,null);assert.deepEqual(CU.leaveBorrowView(live,"fosse").selected,["A","B","C"]);
});
