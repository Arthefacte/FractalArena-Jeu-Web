// Aucune carte du jeu ne pose plus la rareté ni le niveau sur sa vignette.
// Sur le plateau de combat, les cartes tiennent à 3 par rangée (~108 px de large
// sur un écran de 390). Rareté et niveau y étaient posés sur la vignette, tous
// deux ancrés en haut : mesuré dans un navigateur, 23 px de recouvrement en
// Légendaire, 4 en Commune. Ils vivent maintenant dans le CORPS de la carte, en
// jauge — la vignette ne porte plus rien.
//
// La jauge ne mesure pas un plafond pour les raretés basses : à MAX_LEVEL_UPGRADE (100)
// la rareté monte d'un cran et le niveau repart à 1 (data.js). Elle dit donc ce qu'il
// reste avant la rareté SUIVANTE. La Légendaire est exclue de ce cycle et ne repart
// jamais au niveau 1 : sa cible est le plafond absolu MAX_LEVEL_CAP (200).
//
// Le rendu n'est couvert par aucun test : sans ce verrou, un retour des badges
// sur la vignette repasserait en silence.
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const COMBAT = ["fosse.jsx", "campaign.jsx"];

test("la vignette des cartes de combat ne porte plus de badge", () => {
  for (const f of COMBAT) {
    const src = read(f);
    assert.doesNotMatch(src, /className="rar-tag"/, f + " : la rareté ne doit plus être posée sur l'art");
    assert.doesNotMatch(src, /className="lvl-tag"/, f + " : le niveau ne doit plus être posé sur l'art");
  }
});

test("rareté et niveau sont dans le corps, avec la jauge de progression", () => {
  for (const f of COMBAT) {
    const src = read(f);
    assert.match(src, /kind="rar"/, f + " : la jauge de rareté doit exister");
    assert.match(src, /rarityLabel\(meta\.rarity\)/, f + " : le libellé de rareté doit rester affiché");
  }
});

test("la jauge vise le palier de rareté, pas un nombre écrit en dur", () => {
  // Si 100 est recopié à la main, le jour où MAX_LEVEL_UPGRADE bouge la jauge ment.
  for (const f of COMBAT) {
    const src = read(f);
    assert.match(src, /D\.ECON\.MAX_LEVEL_UPGRADE/, f + " : le palier doit venir de la constante");
    assert.doesNotMatch(src, /meta\.level \/ 100/, f + " : pas de 100 en dur");
  }
});

test("la Légendaire a une cible : le plafond absolu, pas un « LV n » sans mesure", () => {
  // Une Légendaire ne repart jamais au niveau 1 : MAX_LEVEL_UPGRADE n'est donc pas son
  // dénominateur. Depuis la décision du 22/10/2026 (MAX_LEVEL_CAP = 200) elle a une cible
  // réelle, et la jauge doit la mesurer au lieu d'être pleine d'office.
  // E1 (clôture de l'audit 2026-09) : la montée de rareté n'est PLUS publiée dans data.js — le
  // miroir du moteur de la Fosse a été retiré du fichier servi aux visiteurs. Ce qu'on épingle
  // ici, c'est le MODÈLE qui justifie la jauge et qui reste publié : `RARITY_UPGRADE` renvoie
  // une Légendaire sur elle-même, c'est-à-dire au bout de l'échelle.
  const data = read("data.js");
  assert.match(data, /RARITY_UPGRADE\s*=\s*\{[^}]*Legendary:\s*"Legendary"/,
    "le modèle doit toujours dire qu'une Légendaire est au bout de l'échelle — sinon revoir ce que la jauge raconte");
  assert.match(data, /MAX_LEVEL_CAP:\s*200/, "le plafond absolu doit être publié dans data.js");
  for (const f of COMBAT) {
    const src = read(f);
    assert.match(src, /maxRarity = meta\.rarity === "Legendary"/, f + " : le cas Légendaire doit être distingué");
    assert.match(src, /D\.ECON\.MAX_LEVEL_CAP/, f + " : la jauge de la Légendaire doit viser le plafond");
    assert.doesNotMatch(src, /maxRarity \? 1 :/, f + " : plus de jauge pleine sans mesure");
  }
  assert.match(read("components.jsx"), /D\.ECON\.MAX_LEVEL_CAP/,
    "le roster doit viser le même plafond que le combat");
});

test("le roster suit la même règle (mesuré : -11 px en Légendaire à 320 px)", () => {
  const src = read("components.jsx");
  assert.doesNotMatch(src, /className="rar-tag"/, "la rareté ne doit plus être posée sur l'art");
  assert.doesNotMatch(src, /className="lvl-tag"/, "le niveau ne doit plus être posé sur l'art");
  assert.match(src, /forge-cap-track/, "le roster doit porter la même jauge qu'en combat");
  assert.match(src, /D\.ECON\.MAX_LEVEL_UPGRADE/, "le palier doit venir de la constante");
});

test("la vignette du roster garde ses ÉTATS (coche, badge de rôle)", () => {
  // Distinction volontaire : les données descendent dans le corps, les états
  // d'interaction restent sur l'art — c'est là qu'ils veulent dire quelque chose.
  const src = read("components.jsx");
  assert.match(src, /className="sel-check"/, "la coche de sélection reste sur l'art");
  assert.match(src, /\{badge\}/, "le badge de rôle reste sur l'art");
});

test("plus aucun CSS de badge ne subsiste (code mort)", () => {
  // Aucune carte ne les rend plus : les laisser inviterait à les ressusciter.
  for (const f of ["styles.css", "mobile.css"]) {
    assert.doesNotMatch(read(f), /^\s*\.[a-z.\- ]*(rar|lvl)-tag\s*\{/m, f + " : règle devenue morte");
  }
});

test("le décompte de niveau ne peut pas être rogné (mesuré : 7 px manquants à 360)", () => {
  // Défaut vu en jeu le 16/11/2026 : sur une Légendaire, la ligne affichait
  // « LégendaireLV 190/20 ». Ce n'était pas un niveau au-delà du plafond, mais
  // les 5 derniers pixels de « 190/200 » mangés par .card{overflow:hidden} — le
  // couple rareté + décompte demande 122 px et la colonne n'en offre que 98 px à
  // 360, 90 px à 390 et 116 px à 1024. Le remède est au CSS : la rareté passe
  // au-dessus du décompte et les deux spans cessent d'être compressibles.
  // Ce test épingle les trois pièces qui, ensemble, empêchent la rechute.
  const css = read("styles.css");
  assert.match(css, /\.arena-board-row \.bar-label\.rar-line\s*\{[^}]*flex-direction:\s*column/,
    "styles.css : la ligne rareté + niveau doit passer en colonne avant 1100 px");
  assert.match(css, /\.arena-board-row \.bar-label\.rar-line > span\s*\{[^}]*white-space:\s*nowrap/,
    "styles.css : un décompte ne se coupe jamais au milieu d'un nombre");
  assert.match(css, /@media \(max-width: 1099px\)/,
    "styles.css : le seuil de bascule est mesuré, pas deviné — 1100 px est la première largeur où la ligne tient sur une seule ligne");
  for (const f of COMBAT) {
    const src = read(f);
    assert.match(src, /className="bar-label rar-line"/,
      f + " : la ligne rareté + niveau doit porter la classe rar-line, sinon le CSS ne la vise pas");
  }
});
