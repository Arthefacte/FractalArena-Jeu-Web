const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {inspectGlb}=require('../tools/asset-budget');
const dir=path.join(__dirname,'../assets/equipment-pilots');
test('Each catalogue pilot GLB including embedded textures is at most 1 MB',()=>{
  const glbs=fs.readdirSync(dir).filter(n=>n.endsWith('.glb'));
  for(const required of ['ruby_shard.glb','guardian_core.glb','ruby_shard-hq.glb','guardian_core-hq.glb']) assert.ok(glbs.includes(required),required);
  for(const name of glbs){
    const b=fs.readFileSync(path.join(dir,name));
    assert.ok(b.length<=1_000_000,name+': '+b.length+' bytes');
    assert.ok(inspectGlb(b)?.triangles>0,name+' is not a renderable GLB');
    const json=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
    assert.ok(json.images?.length && json.images.every(i=>i.bufferView!=null && !i.uri),name+' has non-embedded textures');
  }
});

const vm=require("node:vm");
test("All 14 canonical keys use the new GLB and thumbnail without requiring a preview flag",()=>{
  let count=0;
  for(const group of ["relic","core"]){
    const source=fs.readFileSync(path.join(__dirname,"../"+group+"-assets.js"),"utf8");
    for(const hq of [false,true]){
      const module={exports:{}};
      vm.runInNewContext(source,{module,window:{matchMedia:()=>({matches:hq}),FA_ASSET_URL:x=>x+"?v=hash"}});
      const A=module.exports;
      if(!hq)count+=A.TYPES.length;
      for(const type of A.TYPES){
        assert.equal(A.path(type),"assets/equipment-pilots/"+type+(hq?"-hq":"")+".glb?v=hash");
        assert.equal(A.thumb(type),"assets/equipment-pilots/"+type+".webp?v=hash");
        for(const ext of [".webp", ".glb", "-hq.glb"])assert.ok(fs.statSync(path.join(dir,type+ext)).size<=1_000_000);
      }
      assert.equal(A.path("pilot:"+A.TYPES[0]),null);
    }
  }
  assert.equal(count,14);
});
