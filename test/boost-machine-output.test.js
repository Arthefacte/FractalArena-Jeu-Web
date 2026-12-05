"use strict";
const assert=require("node:assert/strict"),test=require("node:test");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const read=x=>fs.readFileSync(path.join(__dirname,"..",x),"utf8");
const source=read("forge-presentation.js"),screens=read("screens.jsx");
test("chaque boost sort avec son illustration WebP officielle",()=>{
 const window={FA_ASSET_URL:url=>url+"?v=fixture"};
 vm.runInNewContext(source,{window});
 const {boostPresentation}=window.FA_FORGE_PRESENTATION;
 for(const key of ["xp_boost","lucky_strike","momentum","catalyst"]){
  const basename="assets/quest-boost-icons/"+key+".webp";
  const image=fs.readFileSync(path.join(__dirname,"..",basename));
  assert.equal(image.subarray(8,12).toString(),"WEBP");
  assert.equal(boostPresentation(key).image,basename+"?v=fixture");
 }
 assert.equal(boostPresentation("constructor"),null);
 assert.equal(boostPresentation("../../other"),null);
});
test("la boutique ne déclenche la scène qu’après confirmation de l’achat",()=>{
 const pane=screens.indexOf("function BoostsPane");
 const buy=screens.slice(screens.indexOf("async function buy(key)",pane),screens.indexOf("async function arm(key)",pane));
 assert.match(buy,/await actions\.buyBoost\(key\)/);
 assert.match(buy,/if \(!r\.ok\)[^\n]*return;[^]*?play\(\{mode:"purchase",kind:"boost",boostKey:key/);
 assert.match(source,/if\(boost\)\{mountBoostOutput\(output,boost,abort\.signal,t\);/);
});
