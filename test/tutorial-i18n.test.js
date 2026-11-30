const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

// i18n.js est une IIFE qui fait `window.FA_I18N = {...}`. On shim `window`
// sur le global pour pouvoir le charger en Node (identifiant `window` nu).
globalThis.window = {};
require("../i18n.js");
const { T } = globalThis.window.FA_I18N;

const KEYS = [
  "TUT_TITLE", "TUT_SKIP", "TUT_NEXT", "TUT_START", "TUT_HELP",
  "TUT_S1_T", "TUT_S1_B", "TUT_S2_T", "TUT_S2_B", "TUT_S3_T", "TUT_S3_B",
  "TUT_S4_T", "TUT_S4_B", "TUT_S5_T", "TUT_S5_B",
];
const LANGS = ["FR", "EN", "ZH"];

test("les 15 clés TUT_* existent dans les 3 langues, non vides", () => {
  for (const k of KEYS) {
    assert.ok(T[k], `clé manquante : ${k}`);
    for (const lg of LANGS) {
      assert.ok(T[k][lg] && T[k][lg].trim().length > 0, `${k}.${lg} vide`);
    }
  }
});

test("toutes les clés des sections Comment jouer sont traduites en FR/EN/ZH", () => {
  // Les titres, paragraphes et puces passent par t(s.t), t(s.b) et t(k) :
  // le contrôle des appels I18N.t("CLE") ne voit pas ces références indirectes.
  const source = fs.readFileSync(path.join(__dirname, "..", "tutorial.jsx"), "utf8");
  const sections = source.match(/const SECTIONS = \[([\s\S]*?)\n\];/);
  assert.ok(sections, "sections du guide introuvables");
  const keys = [...sections[1].matchAll(/"([A-Z][A-Z0-9_]+)"/g)].map(m => m[1]);
  assert.ok(keys.length > 0, "aucune clé de section vérifiée");
  const missing = [];
  for (const key of keys) {
    for (const lang of LANGS) {
      if (!T[key]?.[lang]?.trim() || T[key][lang] === key) missing.push(`${key}.${lang}`);
    }
  }
  assert.deepStrictEqual(missing, [], "ces clés seraient affichées au joueur dans le guide");
});
