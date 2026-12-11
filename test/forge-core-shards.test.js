"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const cores=require("../core-assets.js");
const read=(file)=>fs.readFileSync(path.join(__dirname,"..",file));
test("each core has three lightweight, textured Forge shards and a compact result",()=>{
 assert.equal(cores.shards("../jeton"),null);
 assert.equal(cores.craftPath("unknown"),null);
 for(const id of cores.TYPES){
  const b=read(cores.shards(id));
  assert.equal(b.toString("ascii",0,4),"glTF");
  assert.ok(b.length<150000,id+" exceeds 150 kB");
  const j=JSON.parse(b.toString("utf8",20,20+b.readUInt32LE(12)));
  for(let i=1;i<=3;i++)assert.equal(j.nodes.filter(n=>n.name===id+"_piece_"+i&&Number.isInteger(n.mesh)).length,1);
  assert.ok(j.images.length>0);
  assert.ok(read(cores.craftPath(id)).length<400000,id);
 }
});
test("only successful core fragment crafting routes through the shard cinematic",()=>{
 const screens=read("screens.jsx").toString();
 assert.equal((screens.match(/mode: "craft-core"/g)||[]).length,1);
 assert.match(screens,/mode: "craft-core", success: true, tier: core.rarity, result: core, kind: "core", onDone: reveal/);
 const presentation=read("forge-presentation.js").toString();
 assert.match(presentation,/opts\.mode==='craft-core'&&opts\.kind==='core'&&opts\.success!==false/);
 assert.match(presentation,/coreCraft\?window\.FA_CORE_ASSETS\.shards\(opts\.result\.core_id\)/);
 assert.match(presentation,/kind==='core'\?'assets\/core-shard\.webp':'assets\/relic-shard\.webp'/);
 assert.match(presentation,/if\(matchMedia\('\(prefers-reduced-motion:reduce\)'\).matches\|\|document\.documentElement\.dataset\.reducedMotion==='true'\)\{done\(\);return;\}/);
});
