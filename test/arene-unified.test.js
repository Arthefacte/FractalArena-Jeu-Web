"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const Babel = require("@babel/standalone");

const source = fs.readFileSync(path.join(__dirname, "..", "arene.jsx"), "utf8");
const component = source.slice(source.indexOf("function UnifiedArenaRanking("), source.indexOf("function Arene()"));
const compiled = Babel.transform(component, {presets:["react"],sourceType:"script"}).code;
const context = {React:{createElement:(type, props, ...children)=>({type,props:props||{},children})},
  window:{IllustratedMark:"IllustratedMark"},I18N:{t:(key,...values)=>[key,...values].join(" ")}};
const render = vm.runInNewContext(compiled+"\nUnifiedArenaRanking",context);
function nodes(o) { return Array.isArray(o) ? o.flatMap(nodes) : o?.children ? [o,...o.children.flatMap(nodes)] : []; }
function text(o) { return Array.isArray(o) ? o.map(text).join("") : o?.children ? text(o.children) : o ?? ""; }

const omni={rank:2,opponent_kind:"agent",player_id:"agent-omni",name:"Omni",rating:1125,wins:35,losses:19};
const human={rank:1,opponent_kind:"human",player_id:"j-human",name:"Mineur",rating:1180,wins:4,losses:1};
const offered={opponent_id:omni.player_id,opponent_kind:"agent",team:[{},{},{}]};
const rank={ranking:[human,omni],me:{...human,rank:108,rating:970}};
test("joueurs et agents partagent les mêmes rangs serveur sans faux rang local",()=>{
 const tree=render({ranking:rank,opponents:[]});
 const rows=nodes(tree).filter(x=>x.type==="li");
 assert.equal(rows.length,2);
 assert.match(text(rows[0]),/#1Mineur/);
 assert.match(text(rows[1]),/#2OmniAR2_AGENT_TAG1125/);
 assert.match(text(tree),/AR2_UNIFIED_POSITION 108 970/);
 assert.match(text(tree),/AR2_UNIFIED_NO_MATCH/);
 assert.equal(nodes(tree).filter(x=>x.type==="button").length,0);
});
test("défi Omni : seule une carte d’appariement complète, jamais sa ligne publique, peut ouvrir le duel",()=>{
 const picked=[];
 const props={ranking:rank,canAttack:true,onChallenge:x=>picked.push(x)};
 assert.equal(nodes(render({...props,opponents:[{...offered,team:[]}]})).some(x=>x.type==="button"),false);
 const button=nodes(render({...props,opponents:[offered]})).find(x=>x.type==="button");
 assert.equal(button.props.disabled,false);
 button.props.onClick();
 assert.equal(picked[0],offered);
 const blocked=nodes(render({...props,canAttack:false,opponents:[offered]})).find(x=>x.type==="button");
 assert.equal(blocked.props.disabled,true);
 assert.match(text(render({...props,ranking:null,opponents:[offered]})),/AR2_UNIFIED_UNAVAILABLE/);
});
test("la nouvelle semaine sans combat explique l’absence de classement sans bouton de défi",()=>{
 const tree=render({ranking:{ranking:[],me:null},opponents:[offered],canAttack:true});
 assert.match(text(tree),/AR2_UNIFIED_EMPTY/);
 assert.doesNotMatch(text(tree),/AR2_UNIFIED_UNAVAILABLE/);
 assert.equal(nodes(tree).some(x=>x.type==="button"),false);
});

test("a friendly offer is explicitly labelled and is not presented as a ranked attack", () => {
  const picked = [];
  const card = { ...offered, friendly: true };
  const button = nodes(render({ranking: rank, opponents: [card], canAttack: true, onChallenge: x => picked.push(x)}))
    .find(x => x.type === "button");
  assert.match(text(button), /AR2_FRIENDLY/);
  assert.doesNotMatch(text(button), /AR2_ATTACK/);
  button.props.onClick();
  assert.equal(picked[0], card);
});

test("le classement propose Attaquer sur la vraie defense d un humain et d un agent", () => {
  const picked=[];
  const cards=[{...offered,rank_attack:true},{...offered,opponent_id:human.player_id,opponent_kind:"human",rank_attack:true}];
  const me={rank:4,player_id:"self",opponent_kind:"human",rating:1000};
  const tree=render({ranking:{ranking:[human,omni,me],me,rank_duels:true}, opponents:cards, realRankAttacks:true, canAttack:true, onChallenge:o=>picked.push(o)});
  const buttons=nodes(tree).filter(x=>x.type==="button");
  assert.equal(buttons.length,2);
  for (const b of buttons) { assert.match(text(b),/AR2_ATTACK/); assert.doesNotMatch(text(b),/AR2_RANK_DUEL/); b.props.onClick(); }
  assert.deepEqual(picked,[cards[1],cards[0]]);
  assert.match(text(tree),/AR2_REAL_RANK_REWARDS/);
});
