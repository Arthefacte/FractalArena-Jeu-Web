// test/retrait-plafond-lp.test.js
"use strict";
// ============================================================
// Regle « 500 par semaine sans apport de liquidite » (01/12/2026) : le volet CLIENT.
//
// Le serveur refuse desormais un retrait au-dela du plafond du joueur (500 FA et une
// fois par semaine sans liquidite au pool). Un refus que le joueur ne comprend pas est
// un bug : ces tests verrouillent les trois choses qui le rendent lisible —
//   1. la regle est ecrite dans le wallet AVANT la saisie (WL_WD_INFO) ;
//   2. le refus serveur « plafond_liquidite » a son propre message, avec les chiffres ;
//   3. il ne retombe jamais sur « Erreur retrait serveur » ni sur un code brut.
// ============================================================
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const I18N = read("i18n.js");
const SCREENS = read("screens.jsx");

// Le bloc d'une cle i18n, pour l'examiner sans dependre du reste du fichier.
function entry(key) {
  const m = I18N.match(new RegExp(key + ":\\s*\\{[^}]*\\}"));
  assert.ok(m, "cle i18n absente : " + key);
  return m[0];
}

test("le wallet explique la regle avant la saisie (FR, EN, ZH)", () => {
  const e = entry("WL_WD_INFO");
  assert.match(e, /500 FA/);
  assert.match(e, /5 000 FA de liquidit/);                  // FR : ce qu'il faut fournir
  assert.match(e, /5,000 FA of liquidity/);                 // EN
  assert.match(e, /5,000 FA 流动性/);                       // ZH
  for (const langue of ["FR", "EN", "ZH"]) assert.match(e, new RegExp(langue + ":"));
});

test("le refus serveur a son propre message, avec ses chiffres", () => {
  const e = entry("WL_WD_LP");
  assert.match(e, /%s FA/);        // plafond reel du joueur
  assert.match(e, /%s FA de liquidit|%s FA of liquidity|%s FA 流动性/); // ce qui ouvre le plafond
  for (const langue of ["FR", "EN", "ZH"]) assert.match(e, new RegExp(langue + ":"));
});

test("screens.jsx traite plafond_liquidite AVANT le message generique", () => {
  const iLp = SCREENS.indexOf('data.status === "plafond_liquidite"');
  assert.ok(iLp > 0, "la branche dediee doit exister");
  const bloc = SCREENS.slice(iLp, iLp + 600);
  assert.match(bloc, /I18N\.t\("WL_WD_LP", data\.maximum, data\.lp_required\)/,
    "les chiffres du serveur doivent etre passes au message");
  assert.match(bloc, /actions\.deposit\(n\)/, "le debit optimiste doit etre annule");
  // La branche generique (toast ERR_GENERIC) doit venir APRES, sinon le joueur voit
  // « Erreur retrait serveur » a la place de la regle.
  const iGeneric = SCREENS.indexOf("localizeServerError(data.code || data.status || data.error)");
  assert.ok(iGeneric > iLp, "un refus plafond ne doit jamais tomber dans le generique");
});

test("un plafond non chiffre garde un message comprehensible (pas de code brut)", () => {
  assert.match(I18N, /plafond_liquidite:\s*"WL_WD_LP_SHORT"/);
  const e = entry("WL_WD_LP_SHORT");
  assert.match(e, /liquidit/);
});
