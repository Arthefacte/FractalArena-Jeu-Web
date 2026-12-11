const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..");
const read=f=>fs.readFileSync(path.join(root,f),"utf8");
const icons="discovery daily weekly fosse tour campaign arene expeditions academie xp_boost lucky_strike momentum catalyst tour-mutator tour-trophy arena-attack arena-revenge campaign-boss".split(" ");
test("18 illustrations WebP publiées et présentes dans le préchargement",()=>{
  let bytes=0;
  for(const name of icons){
    const rel="assets/quest-boost-icons/"+name+".webp";
    const b=fs.readFileSync(path.join(root,rel));
    assert.equal(b.toString("ascii",8,12),"WEBP");
    assert.ok(b.length<28_000,name);
    assert.ok(read("runtime-assets.js").includes('"/'+rel+'"'),name);
    bytes+=b.length;
  }
  assert.ok(bytes<200_000);
});
test("les nouvelles illustrations sont décoratives et les actions restent libellées",()=>{
  assert.match(read("components.jsx"),/data-fa-mark=\{name\}[^\n]+alt=""/);
  assert.match(read("design-progress.jsx"),/<window\.IllustratedMark name=\{c\}/);
  assert.match(read("design-progress.jsx"),/<window\.IllustratedMark name=\{type\}/);
  assert.match(read("tour.jsx"),/name="tour-mutator"\s*\/>\s*<div>\s*<h2 id="tower-mutators-title">\{I18N\.t\("MUT_TITLE"\)/);
  assert.match(read("arene.jsx"),/name="arena-attack".*AR2_ATTACK/);
  assert.match(read("campaign.jsx"),/name="campaign-boss".*bossName/);
});
