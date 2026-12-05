"use strict";
const assert=require("node:assert/strict"),test=require("node:test");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.join(__dirname,".."),read=f=>fs.readFileSync(path.join(root,f),"utf8");
const source=read("design-layout.jsx");
const block=source.match(/const teamPedestalAnchors=(\{[\s\S]*?\n\});/)[1];
const anchors=vm.runInNewContext("("+block+")");
const battle=read("interface.jsx").match(/const COMBAT_SOLES=(\{[\s\S]*?\n\});/)[1];
const soles=vm.runInNewContext("("+battle+")");
test("le socle d’Équipe utilise le contact de chaque détourage, par rang et fusion",()=>{
 assert.equal(Object.keys(anchors).length,Object.keys(soles).length);
 for(const [name,y] of Object.entries(soles)){
  const [x,sole,hover]=anchors[name.replace("assets/entities/","")];
  assert.ok(x>=44&&x<=56,name);
  assert.equal(sole,y,name);
  assert.equal(!!hover,/(?:^|\/)(?:hashbyte|ledger)(?:-[CBAS])?\.webp$/i.test(name),name);
 }
 assert.match(source,/const sprite=window\.NewInterface\?\.entityArt\?\.\(entity\)/);
 assert.match(source,/anchor\[0\]\+'%'.*anchor\[1\]\+'%'/);
});
test("les appuis sont communs au sprite et à son ombre, sans déplacer le décor",()=>{
 const css=read("styles.css"),start=css.indexOf("/* Composition du trio sur ses trois socles. */");
 const team=css.slice(start,css.indexOf(".design-team-stage .play-member-caption",start));
 assert.match(team,/\.decor-team-backdrop img\s*\{[^}]*top: var\(--team-surface-y\)/);
 assert.match(team,/\.stage-slot > \.stage-entity\s*\{[^}]*inset: calc\(var\(--team-contact-y\) - var\(--team-hover-clearance, 0cqw\)\)/);
 assert.match(team,/\.team-ground-shadow\s*\{[^}]*top: var\(--team-contact-y\)/);
});
