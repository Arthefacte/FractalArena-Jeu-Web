const {readFileSync,statSync}=require("node:fs");
const path=require("node:path");
const test=require("node:test");
const assert=require("node:assert/strict");
const root=path.join(__dirname,"..");
const source=readFileSync(path.join(root,"expeditions.jsx"),"utf8");

test("Return rewards use dedicated painted thumbnails for every fragment family",()=>{
  for(const [family,heading,line] of [["relics","EXP_LOOT_RELIC_TITLE","EXP_FRAG_LINE"],["cores","EXP_LOOT_CORE_TITLE","EXP_FRAG_CORE_LINE"]]){
    const begin=source.indexOf(heading), end=source.indexOf(line,begin);
    assert.ok(begin>=0 && end>begin);
    const section=source.slice(begin,end);
    assert.ok(section.includes("expedition-loot-painted-"+family+".webp"));
    const filename="expedition-loot-thumb-"+family+".webp";
    assert.ok(section.includes(filename));
    assert.doesNotMatch(section,/assets\/(relic|core)-shard/);
    const asset=path.join(root,"assets",filename);
    assert.ok(statSync(asset).size<16000);
    assert.equal(readFileSync(asset).subarray(8,12).toString(),"WEBP");
  }
});
