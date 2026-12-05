"use strict";
const assert=require("node:assert/strict"),test=require("node:test");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const read=x=>fs.readFileSync(path.join(__dirname,"..",x),"utf8");
const screens=read("screens.jsx"),scene=read("forge-presentation.js");
test("l’instantané fige l’art et l’ancien rang, sans conserver de référence mutable",()=>{
 const helper=screens.slice(screens.indexOf("function rankSceneCards("),screens.indexOf("function ForgeRankPreview("));
 const f=vm.runInNewContext(helper+"\nrankSceneCards",{D:{artFor:b=>b.type+"_"+b.rank,displayName:b=>b.name}});
 const kept={name:"Ledger",type:"LEDGER",rank:"A"},first={name:"Miner",type:"MINER",rank:"A"},second={name:"Block",type:"BLOCK",rank:"A"};
 const before=f(kept,[first,second]);kept.rank="S";first.rank="B";
 assert.equal(before.kept.art,"LEDGER_A");
 assert.equal(before.kept.rank,"A");
 assert.equal(before.sacrificed.map(x=>x.art).join(","),"MINER_A,BLOCK_A");
});
test("les deux interfaces prennent l’instantané avant paiement et ne lancent la scène qu’après succès",()=>{
 for(const method of ["async function advance()","async function doRankFuse()"]){
  const seg=screens.slice(screens.indexOf(method,screens.indexOf("function ForgeRankPreview(")));
  assert.match(seg,/const rankCards\s*=\s*rankSceneCards[^]*?await actions\.rankFuse[^]*?if\s*\(!r\.ok\)[^]*?return;[^]*?mode:\s*"rank"[^]*?rankCards[^]*?result:\s*r\.beast/);
 }
 assert.match(scene,/opts\.mode==='rank'&&opts\.success!==false&&opts\.result/);
 assert.match(scene,/rankScene\?makeRankCard\(rankScene\.kept,'keep'\)/);
 assert.match(scene,/phase==='sacrifice'[\s\S]*?coinsAt=elapsed;setPhase\('prepare'\)/);
 assert.match(scene,/tokens\?\.draw\(Math\.max\(0,elapsed-coinsAt\)\/1000,phase\)/);
});
