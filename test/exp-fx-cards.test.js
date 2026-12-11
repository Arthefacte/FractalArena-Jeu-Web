"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const load = name => fs.readFileSync(path.join(__dirname, "..", name), "utf8");
const src = load("expeditions.jsx");
const css = load("expedition-dock.css");
const scene = src.slice(src.indexOf("function ExpeditionSas("),src.indexOf("function Expeditions("));
const claim = src.slice(src.indexOf("async function claim("),src.indexOf("async function doRecall("));
test("le sas garde la carte canonique et retire les stats au départ comme au retour", () => {
  assert.match(scene,/trip\.cards\.map/);
  assert.match(scene,/<window\.CreatureCard beast=\{b\} result hideStats \/>/);
  const card = load("components.jsx");
  const readout = card.slice(card.indexOf("function EntityCardReadout("), card.indexOf("function CreatureCard("));
  assert.match(readout, /forge-calibration-id[\s\S]*forge-rank-seal[\s\S]*\{!hideStats && <>[\s\S]*CardRoll[\s\S]*forge-matrix[\s\S]*forge-calibration-level[\s\S]*forge-card-xp[\s\S]*<\/>\}/);
  assert.doesNotMatch(scene,/\.entityArt\(|fa-sas-unit/);
  assert.match(load("components.jsx"),/entityCardArt\(beast\)/);
  assert.match(scene,/fmtClock\(trip\.endsAt, locale\)/);
  assert.match(css,/--card-fit/);
});
test("la réclamation est confirmée avant le retour, puis le butin reste disponible", () => {
  assert.ok(claim.indexOf("cardsById(e.beast_ids)") < claim.indexOf("await actions.expeditionsClaim"));
  assert.ok(claim.indexOf("if (!r.ok)") < claim.indexOf("setRfx"));
  assert.ok(claim.indexOf('setView("loot")') < claim.indexOf("setRfx"));
  assert.match(src, /<ExpeditionSas trip=\{fx\}/);
  assert.match(src, /<ExpeditionSas trip=\{rfx\} returning/);
  assert.match(claim,/!reducedMotion\(\) && !g.options\?\.reducedMotion/);
});
test("les cartes remontent dans le même décor, y compris si le retour est difficile", () => {
  assert.match(scene,/returning \? 1 - sasEase/);
  assert.match(scene,/trip.success === false \? "RECOVERED"/);
  for (const id of ["blocs","mines","registre","reseau","genesis","coeur"]) {
    assert.ok(scene.includes("assets/expedition-sas/"));
    assert.match(src,new RegExp("  " + id + ": "));
    assert.ok(fs.statSync(path.join(__dirname,"..","assets","expedition-sas",id+".webp")).size<210000);
  }
  assert.ok(Number(src.match(/SAS_DURATION = (\d+)/)[1]) >= 3020);
  assert.match(scene,/frame = requestAnimationFrame\(step\);\s*else onDone\(\)/);
  assert.match(scene,/timeLimit = setTimeout\(onDone, SAS_DURATION \+ 200\)/);
  assert.match(css,/prefers-reduced-motion:reduce/);
});

test("le cadre du sas reste compact sans recadrer les trois cartes", () => {
  assert.match(css, /width:clamp\(58px,15\.2cqw,132px\)/);
  assert.match(css, /\.fa-sas-card-shell .*?\.art img\{[^}]*object-fit:contain/);
  assert.doesNotMatch(css, /\[data-direction="return"\][^\n]*height:224px/);
  assert.match(scene, /slot\.clientWidth-4\)\/Math\.max\(1,card\.offsetWidth\)/);
  assert.match(scene, /slot\.clientHeight-6\)\/Math\.max\(1,card\.offsetHeight\)/);
});
