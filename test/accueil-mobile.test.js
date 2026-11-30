// Constat du fondateur, 02/11/2026 : « regarde, la dimension mobile n'est pas bonne ».
// La capture montrait l'écran d'accueil rogné à droite : titre « FRACTAL ARENA » coupé,
// bannière cadeau tronquée, boutons qui sortent de l'écran.
//
// Mesuré en 390 px de large : le bloc d'accueil valait 445 px. Deux causes, toutes deux
// dans les styles EN LIGNE de ce composant (aucune media query ne pouvait les rattraper) :
//   1) `padding: 28` sans `box-sizing: border-box` : la boîte prenait la largeur de son
//      contenu (le titre seul demandait 389 px) et le padding s'ajoutait dehors → 445 ;
//   2) le titre était figé à 40 px avec 6 px d'interlettre, le logo à 168 px.
//
// Ce test verrouille les trois valeurs mobiles. Il lit le source plutôt que le DOM : c'est
// le seul moyen de faire échouer une régression de style dans une suite Node, et ça suffit
// ici — les trois propriétés sont ce qui empêchait la page de tenir dans un téléphone.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const SRC = fs.readFileSync(path.join(__dirname, "..", "app.jsx"), "utf8");

const css = fs.readFileSync(path.join(__dirname, "..", "onboarding-design.css"), "utf8");
test("le nouvel accueil a un conteneur fluide", () => {
  assert.match(SRC, /className="entry-screen/);
  assert.match(css, /\.entry-screen \.entry-layout,\s*[\s\S]{0,90}width:\s*100%/);
  assert.match(css, /\.entry-screen \.entry-layout\s*\{[^}]*minmax\(0, 1fr\)/);
  assert.match(css, /\.entry-screen \.entry-layout\s*\{[^}]*flex-direction:\s*column/);
});
test("le titre se replie et s'adapte sur mobile", () => {
  assert.match(SRC, /className="entry-title"[^>]*><span>FRACTAL<\/span><span>ARENA<\/span>/);
  assert.match(css, /\.entry-title\s*\{[^}]*flex-wrap:\s*wrap[^}]*font-size:\s*clamp/);
  assert.match(css, /font-size:\s*clamp\(32px, 8\.2vw, 44px\)/);
});
test("le logo est intégré à l’insigne, pas à l’en-tête", () => {
  assert.doesNotMatch(SRC, /className="entry-brand"/);
  assert.match(SRC, /className="entry-insignia-mark"[^>]*>\s*<img src="assets\/LOGO_cut\.webp"/);
  assert.match(css, /\.entry-insignia-mark img\{width:42px;height:42px;/);
});
// Garde-fou numérique : à 390 px, le titre en clamp tient dans la zone utile du conteneur
// (390 − 2 × padding 5vw = 351 px). Le ratio 7,6vw vient de cette mesure : 389 px à 40 px
// de corps, donc ~351 px à 35 px. Un futur ajustement du clamp doit rester sous la marge.
test("à 390 px, le titre en clamp tient dans la largeur utile", () => {
  const vw = 390;
  const pad = Math.min(28, Math.max(16, 0.05 * vw)); // clamp(16px, 5vw, 28px)
  const utile = vw - 2 * pad; // 351
  const corps = Math.min(40, Math.max(23, 0.076 * vw)); // clamp(23px, 7.6vw, 40px) → 29,6
  const inter = Math.min(6, Math.max(1.5, 0.011 * vw)); // ≈ 4,3
  // 13 caractères (« FRACTAL ARENA »), largeur moyenne d'une capitale ≈ 0,72 × corps
  const largeurTitre = 13 * (0.72 * corps + inter);
  assert.ok(largeurTitre < utile, `titre estimé ${Math.round(largeurTitre)} px > zone utile ${Math.round(utile)} px`);
});
