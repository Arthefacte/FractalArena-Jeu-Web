"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {TYPES,shards}=require("../relic-assets.js");
const read=(file)=>fs.readFileSync(path.join(__dirname,"..",file));
test("each relic has three individually renderable, compact Forge shards",()=>{
 assert.equal(shards("../jeton"),null);
 for(const id of TYPES){
  const b=read(shards(id));
  assert.equal(b.toString("ascii",0,4),"glTF");
  assert.ok(b.length<120000,id+" exceeds 120 kB");
  const j=JSON.parse(b.toString("utf8",20,20+b.readUInt32LE(12)));
  for(let i=1;i<=3;i++)assert.equal(j.nodes.filter(n=>n.name===id+"_piece_"+i&&Number.isInteger(n.mesh)).length,1);
  assert.ok(j.images.length>0);
 }
});
test("the fragment forge swaps out FA coins only on the free relic crafting path",()=>{
 const screens=read("screens.jsx").toString();
 assert.match(screens,/mode: "craft-relic", success: true, tier: relic.rarity, result: relic, kind: "relic"/);
 assert.equal((screens.match(/mode: "craft-relic"/g)||[]).length,1);
 const presentation=read("forge-presentation.js").toString();
 assert.match(presentation,/relicCraft\?window\.FA_RELIC_ASSETS\.shards\(opts\.result\.type\):window\.FA_ASSET_URL\(\x27assets\/jeton\.glb\x27\)/);
 assert.match(presentation,/if\(!relicCraft\|\|finished\)throw error;tokens=mountShardFallback/);
});

test("each painted model is Forge-only, textured, and stays within the mobile budget",()=>{
 const {path:legacyPath,craftPath,craftThumb}=require("../relic-assets.js");
 assert.equal(craftPath("unknown"),null);assert.equal(craftThumb("unknown"),null);
 for(const id of TYPES){
  assert.equal(legacyPath(id),"assets/equipment-pilots/"+id+".glb");
  assert.equal(craftPath(id),"assets/forge-relic-results/"+id+".glb");
  const b=read(craftPath(id));
  assert.equal(b.toString("ascii",0,4),"glTF");assert.ok(b.length<180000,id);
  const d=JSON.parse(b.toString("utf8",20,20+b.readUInt32LE(12)));
  assert.ok(d.meshes.length>0&&d.images.length>0,id);
  assert.equal(read(craftThumb(id)).toString("ascii",8,12),"WEBP");
 }
});
