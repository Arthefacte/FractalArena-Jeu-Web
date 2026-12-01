// Cadence du déroulé de combat (Fosse + campagne).
//
// Le nouveau design du 29/11 avait posé un plancher de 550 ms par attaque : un combat de Fosse
// durait alors 12 à 18 secondes à l'écran, contre ~3 secondes avant, alors que le serveur n'a
// jamais mis plus de ~60 ms à le calculer. Ces tests figent la cadence retenue le 01/12/2026
// pour qu'un futur passage de design ne la rallonge pas en silence.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const RACINE = path.join(__dirname, "..");
const lisible = (f) => fs.readFileSync(path.join(RACINE, f), "utf8");

for (const fichier of ["fosse.jsx", "campaign.jsx"]) {
  test(`${fichier} : plancher de 300 ms par attaque`, () => {
    const source = lisible(fichier);
    assert.match(source, /Math\.max\(delay, 300 \/ spd\)/,
      "le plancher d'attaque doit être de 300 ms");
    assert.doesNotMatch(source, /Math\.max\(delay, 550 \/ spd\)/,
      "l'ancien plancher de 550 ms ne doit pas revenir");
  });

  test(`${fichier} : base d'affichage conservée à 165 ms`, () => {
    const source = lisible(fichier);
    assert.match(source, /baseDelay = 165/);
  });
}

test("aucune trace du rythme lourd dans les deux écrans de combat", () => {
  for (const fichier of ["fosse.jsx", "campaign.jsx"]) {
    assert.ok(!/550 \/ spd/.test(lisible(fichier)), `${fichier} traîne encore 550 / spd`);
  }
});
