"use strict";
const assert=require("node:assert/strict"),test=require("node:test");
const fs=require("node:fs"),path=require("node:path");
const dir=path.join(__dirname,"..","mini-jeux","hbit-la-trace");
const read=f=>fs.readFileSync(path.join(dir,f),"utf8");
test("la loupe automatique utilise le master original sans re-dessiner un trait dans le verre",()=>{
 const js=read("interface.js");
 const effects=js.slice(js.indexOf("function sceneEffects("),js.indexOf("function scenePoint("));
 assert.match(js,/ctx\.drawImage\(chamber,/);
 assert.match(effects,/createRadialGradient/);
 assert.doesNotMatch(effects,/ctx\.(?:moveTo|lineTo|stroke)\(/);
 assert.match(js,/for \(let i = 0; !scene && i < 3; i\+\+\)/);
 assert.match(read("index.html"),/id="chamber" src="assets\/hbit-la-trace-original\.webp"/);
});
test("l’animation consomme une arrivée et ne se réarme qu’après avoir quitté l’accueil",()=>{
 const js=read("interface.js"),css=read("trace.css");
 assert.match(js,/if \(!sceneConsumed\) \{\n\s*sceneConsumed = true/);
 assert.match(js,/if \(byId\('home'\)\.hidden\) sceneConsumed = false/);
 assert.match(js,/if \(reducedMotion\.matches\) \{\n\s*sceneConsumed = true;\n\s*stopScene/);
 assert.match(css,/#home \.hbit-scene-plane \{animation:none;inset:0;\}/);
});
