// Câblage UI de l'invocation des cores : ForgeCoreSummon (screens.jsx, onglet
// Forge → Cores) doit offrir un bouton « Invoquer un core » branché sur
// actions.coreSummon (app.jsx), avec le coût du miroir D.ECON et garde de solde. Le bloc vivait
// avant au bas de ForgeEquipement, où il était noyé sous la fusion de reliques.
// Vérification au niveau SOURCE (pattern forge-equip-wiring) : le JSX n'est pas
// exécutable en node.
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const SCREENS = fs.readFileSync(path.join(__dirname, "..", "screens.jsx"), "utf8");
const APP = fs.readFileSync(path.join(__dirname, "..", "app.jsx"), "utf8");
const I18N = fs.readFileSync(path.join(__dirname, "..", "i18n.js"), "utf8");

function bloc(src, marker, len) {
  const i = src.indexOf(marker);
  assert.ok(i >= 0, marker + " absent");
  return src.slice(i, i + (len || 1600));
}

test("ForgeCoreSummon : un bouton Invoquer un core branché sur actions.coreSummon", () => {
  const b = bloc(SCREENS, "function ForgeCoreSummon", 4000);
  assert.match(b, /doCoreSummon/, "handler doCoreSummon manquant");
  assert.match(b, /actions\.coreSummon\(\)/, "actions.coreSummon non appelée");
  assert.match(b, /data-core-summon/, "bouton data-core-summon manquant");
  assert.match(b, /coreCost/, "coût de summon absent");
  assert.match(b, /coreBalOk/, "garde de solde absente");
  assert.match(b, /FG_RARITY_SHORT/, "message solde insuffisant absent");
});

test("ForgeEquipement ne porte plus l'invocation d'un core (elle a son onglet)", () => {
  const b = bloc(SCREENS, "function ForgeEquipement", 6000);
  assert.ok(!/CORE_SUMMON_BTN/.test(b), "l'invocation de core doit vivre dans ForgeCoreSummon");
  assert.ok(!/coreSummon/.test(b), "ForgeEquipement ne doit plus appeler coreSummon");
});

test("coreSummon (app.jsx) : route, Bearer, coût lu dans D.ECON, resync /save", () => {
  const action = bloc(APP, "coreSummon()", 100);
  const b = bloc(APP, "async function buyEquipmentSummon", 2450);
  assert.match(action, /buyEquipmentSummon\("core",/); assert.match(b, /kind\+"-summon"/);
  assert.match(b, /Authorization/, "Bearer manquant");
  // Le prix vient du miroir, jamais d'un littéral : c'est ce qui a permis de le baisser
  // à 5 000 FA (06/11/2026) sans laisser un bouton annoncer l'ancien montant.
  assert.match(action, /D\.ECON\.CORE_SUMMON_COST/, "coût du core doit venir de D.ECON.CORE_SUMMON_COST");
  assert.ok(!/\b8000\b/.test(b), "aucun prix en dur dans coreSummon");
  assert.match(b, /syncEquipSummon\(syncing\)/, "resync /save manquante");
  assert.match(bloc(APP, "async function syncEquipSummon", 2500), /applySave\(save, task\.wallet, task\.authToken/, "la réponse /save doit passer par la garde d'identité applySave");
});

test("i18n : les clés CORE_SUMMON_* existent dans les 3 langues, avec %s pour les args", () => {
  for (const k of ["CORE_SUMMON_TITLE", "CORE_SUMMON_HINT", "CORE_SUMMON_BTN", "CORE_SUMMON_OK"]) {
    assert.match(I18N, new RegExp(k + ": \\{ FR: \""), k + " absente ou non FR");
    assert.match(I18N, new RegExp(k + ": \\{ FR: \"[^\"]*\", EN: \""), k + " : EN manquant");
    assert.match(I18N, new RegExp(k + ": \\{ FR: \"[^\"]*\", EN: \"[^\"]*\", ZH: \""), k + " : ZH manquant");
  }
  // % présent dans les clés à argument, absent de CORE_SUMMON_TITLE/HINT (0-arg)
  // %d (coût numérique) comme FG_SUMMON_BTN — pas de parenthèses, miroir reliques.
  assert.match(I18N, /CORE_SUMMON_BTN: \{ FR: "[^"]*%d[^"]*"/);
  assert.match(I18N, /CORE_SUMMON_OK: \{ FR: "[^"]*%s[^"]*"/);
  assert.ok(!/CORE_SUMMON_TITLE: \{ FR: "[^"]*%/.test(I18N), "CORE_SUMMON_TITLE ne doit pas porter de %");
  assert.ok(!/CORE_SUMMON_HINT: \{ FR: "[^"]*%/.test(I18N), "CORE_SUMMON_HINT ne doit pas porter de %");
});
