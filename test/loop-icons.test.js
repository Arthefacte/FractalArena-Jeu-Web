const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),sharp=require("sharp");
const root=path.resolve(__dirname,".."),read=f=>fs.readFileSync(path.join(root,f),"utf8");
const auto="assets/nav-icons/citadel/loop-auto.webp",pass="assets/nav-icons/citadel/loop-pass.webp";
test("the two separate transparent illustrated icons are small and preloaded on all devices",async()=>{
 const ctx={self:{}};vm.runInNewContext(read("runtime-assets.js"),ctx);
 for(const name of [auto,pass]){const file=path.join(root,name),meta=await sharp(file).metadata();assert.equal(meta.width,128);assert.equal(meta.height,128);assert.equal(meta.hasAlpha,true);assert.ok(fs.statSync(file).size<16000);const row=ctx.self.FA_RUNTIME_ASSETS.find(r=>r[0]==="/"+name);assert.ok(row);assert.equal(row[3],"all");assert.equal(row[1],fs.statSync(file).size);}
 assert.notDeepEqual(fs.readFileSync(path.join(root,auto)),fs.readFileSync(path.join(root,pass)));
});
test("Fosse keeps accessibility, state and handlers, using separate icons",()=>{
 const src=read("fosse.jsx");
 assert.match(src,/className="btn pit-loop" data-guide="fosse-loop" aria-pressed=\{loop\} disabled=\{mobileBlocking\|\|!ready&&!loop\} onClick=\{\(\)=>onLoop\(false\)\}/);
 assert.ok(src.includes('className="pit-loop-icon" src="'+auto+'"'));assert.ok(src.includes('className="pit-pass-emblem" src="'+pass+'"'));
 assert.match(src,/I18N.t\(loop \? "PIT_LOOP_ACTIVE" : "PIT_LOOP"\)/);
 assert.match(src,/\(loopPass\?\.status\|\|mobile\?\.entitled\|\|mobile\?\.live\|\|mobile\?\.pending\) && !tutorialFirstWin/);
});
test("the pass uses the same asset in Fosse, shop and monitoring rail, without new purchase logic",()=>{
 assert.ok(read("components.jsx").includes('className="fa-loop-emblem" src="'+pass+'"'));
 assert.ok(read("screens.jsx").includes('it.id==="loop_pass_30d"&&<img src="'+pass+'"'));
 assert.match(read("screens.jsx"),/disabled=\{localCatalog\|\|busy\|\|!valid\(n\)\|\|balance<n\} onClick=\{\(\)=>select\(it,currency\)\}/);
});