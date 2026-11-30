// Tirage d'invocation au plafond (badge « ✦ MAX », 1 sur 15) + garde anti-sacrifice en fusion.
//
// Deux décisions produit du 29/09/2026, invisibles côté serveur — donc à verrouiller ICI :
//  1. l'invocation au plafond se LIT (écran d'invocation + carte dans la collection) ;
//  2. la fusion prévient quand l'entité sacrifiée est plus forte que celle conservée, au lieu
//     de laisser un joueur qui ne lit pas le guide perdre son meilleur tirage.
//
// Les tests de LOGIQUE sont dans test/forge-ui.fusion.test.js (forge-ui.js). Ce fichier-ci
// vérifie le CÂBLAGE des composants : un helper correct que personne n'appelle ne protège rien.
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const RACINE = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(RACINE, f), "utf8");

// Découpe d'une fonction de premier niveau : jamais une fenêtre de N caractères
// (cf. « Tests qui lisent la source » — une addition légitime ferait sortir le symbole).
function fonction(src, nom) {
  const i = src.indexOf("function " + nom);
  if (i < 0) return "";
  const fin = src.indexOf("\n}", i);
  return src.slice(i, fin > i ? fin : src.length);
}

test("la qualité du tirage est une DONNÉE : elle vit dans le corps de la carte, jamais sur l'art", () => {
  // Doctrine du roster (test/card-badges.test.js) : l'art ne porte que les états
  // d'interaction (coche de sélection, badge de rôle) ; les données descendent dans le corps.
  const card = fonction(read("components.jsx"), "CreatureCard");
  assert.ok(card.length > 0, "CreatureCard introuvable dans components.jsx");
  const art = card.slice(card.indexOf('className="art"'), card.indexOf('<EntityCardReadout'));
  const corps = fonction(read("components.jsx"), "EntityCardReadout");
  const gauge = fonction(read("components.jsx"), "CardRoll");
  assert.ok(corps.includes("Number.isFinite(beast.summon_roll_pct)"), "le corps affiche la jauge seulement avec une donnée réelle");
  assert.ok(!art.includes("summon_roll_pct"), "le % ne doit pas être posé sur l’art");
  assert.match(gauge, /CARD_ROLL_TIP/, "l’explication passe par l’i18n");
  assert.match(gauge, /summon_roll_max/, "le plafond reste distingué en or");
});

test("l'écran d'invocation annonce la qualité du tirage (toast + ligne sous la carte)", () => {
  const src = read("screens.jsx");
  const summon = fonction(src, "ForgeSummon");
  const gauge = fonction(read("components.jsx"), "CardRoll");
  assert.match(summon, /<CreatureCard beast=\{last\} result/, "l’invocation utilise la même carte que la collection");
  assert.match(summon, /FG_SUMMON_OK_MAX/, "le toast doit distinguer le tirage parfait");
  assert.match(gauge, /FG_SUMMON_ROLL\b/, "la jauge indique tout tirage connu");
  assert.match(gauge, /FG_SUMMON_ROLL_MAX/, "la jauge nomme le plafond");
});

test("la fusion informe qui donne ses stats, sans armer de confirmation", () => {
  const src = read("screens.jsx");
  const fusion = fonction(src, "ForgeFusion");
  assert.ok(fusion.includes("fusionKeepWarning"), "la comparaison doit être appelée avec les deux entités sélectionnées");
  assert.match(fusion, /FG_FUSE_WARN/, "la ligne qui dit qui donne ses stats doit être affichée");
  // Depuis le 19/11/2026 la qualité vient de la plus forte des deux : garder la carte faible
  // ne détruit plus la meilleure, donc plus rien à confirmer avant de fusionner.
  assert.ok(!fusion.includes("FG_FUSE_CONFIRM"), "plus de double clic : la fusion n'a plus de perte à annoncer");
  assert.match(fusion, /onClick=\{\(\) => doFuse\(pay\)\}/, "le bouton fusionne au premier clic");
  assert.ok(!fusion.includes("confirmWeak"), "l'état de confirmation ne doit plus exister");
  // Garde de RÉTROGRADATION : une référence orpheline à l'état supprimé ne se voit pas dans
  // l'extrait d'une fonction (elle vivait dans `toggle`, une closure interne) et casse l'écran
  // au premier clic (vécu : v472 livrée avec `setConfirmWeak(false)` dans `toggle`).
  assert.ok(!src.includes("setConfirmWeak") && !src.includes("confirmWeak"),
    "aucune référence orpheline à confirmWeak ne doit rester dans screens.jsx");
});

test("les clés i18n du tirage et de la garde existent en FR, EN et ZH", () => {
  const I18N = read("i18n.js");
  for (const cle of ["CARD_ROLL_TIP", "FG_SUMMON_ROLL", "FG_SUMMON_OK_MAX", "FG_SUMMON_ROLL_MAX", "FG_SACRIFICED_STRONG", "FG_FUSE_WARN", "FG_FUSE_CONFIRM"]) {
    const m = I18N.match(new RegExp("\\b" + cle + ":\\s*\\{([^}]*)\\}"));
    assert.ok(m, "clé absente : " + cle);
    for (const lang of ["FR:", "EN:", "ZH:"]) {
      assert.ok(m[1].includes(lang), cle + " : langue manquante " + lang);
    }
  }
});
