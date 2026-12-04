
"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const path=require("node:path");
const fs=require("node:fs");
const {execFileSync}=require("node:child_process");
const root=path.join(__dirname,"..");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");

test("battle cutouts retain measured support pixels after art changes",()=>{
  const output=execFileSync(process.execPath,[path.join(root,"tools/calibrate-combat-ground.cjs"),"--check"],{cwd:root,encoding:"utf8"});
  assert.match(output,/151 combat cutouts calibrated/);
});
test("originals and fusions use the stage contact anchor without changing mirrored orientation",()=>{
  const stage=read("interface.jsx");
  const rule=read("styles.css");
  assert.match(stage,/sole=COMBAT_SOLES\[art\]/);
  assert.match(stage,/--ni-sprite-sole/);
  assert.match(rule,/--ni-contact-y:90%/);
  assert.match(rule,/calc\(var\(--ni-contact-y\) - var\(--ni-sprite-sole\)\)/);
  assert.match(rule,/\.ni-contact\{[^}]*top:calc\(var\(--ni-contact-y\) - 4%\)/);
  assert.match(read("preview-rooms.css"),/top:calc\(var\(--ni-contact-y\) - 4\.5%\)/);
  assert.match(read("fusion-cards.css"),/var\(--ni-ground-lift,-6\.923%\)\) scaleX\(-1\)/);
});
