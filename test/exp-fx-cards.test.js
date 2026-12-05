// test/exp-fx-cards.test.js
// Les animations d'expédition doivent montrer LES cartes du joueur (visuel réel
// via NewInterface.entityArt et badge de rang), au sas de départ comme au portail de retour.
// Verrouillage au niveau source, comme finisher-hooks.test.js.
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const src = fs.readFileSync(path.join(__dirname, "..", "expeditions.jsx"), "utf8");
const css = fs.readFileSync(path.join(__dirname, "..", "styles.css"), "utf8");
const fnBody = (name) => {
  const i = src.indexOf("function " + name + "(");
  assert.ok(i >= 0, name + " introuvable");
  const j = src.indexOf("\n  }", i);
  assert.ok(j > i, name + " : fin de fonction introuvable");
  return src.slice(i, j);
};

test("la carte animée porte le vrai visuel des entités (artFor)", () => {
  const card = fnBody("fxCard");
  assert.match(card, /window\.NewInterface\.entityArt\(b\)/, "les cartes de l'animation doivent porter le détourage original de chaque type (NewInterface.entityArt)");
  assert.match(card, /D\.ART\[b\.image_key\]/, "le repli d'image (onError → D.ART) doit exister, comme sur les autres cartes");
});

test("le glyphe générique ne subsiste qu'en repli (entité introuvable)", () => {
  const glyphes = [...fnBody("fxCard").matchAll(/EXP_GLYPH/g)];
  assert.ok(glyphes.length <= 1, "le glyphe ne doit servir que de repli, pas de visuel principal");
});

test("le sas montre les cartes sélectionnées et l'heure renvoyée par le serveur", () => {
  const component = src.slice(src.indexOf("function ExpeditionDeparture("), src.indexOf("function Expeditions("));
  assert.match(component, /departure\.cards\.map/);
  assert.match(component, /window\.NewInterface\.entityArt\(b\)/);
  assert.match(component, /D\.ART\[b\.image_key\]/);
  assert.match(component, /EXP_BACK_AT", fmtClock\(departure\.endsAt, locale\)/);
  assert.match(fnBody("launch"), /if \(!r\.ok\).*return;[^]*cards: sel\.map\(beastById\), endsAt: new Date\(r\.expedition\.ends_at\)/);
  assert.match(fnBody("renderFx"), /<ExpeditionDeparture/);
  assert.match(fnBody("renderReturnFx"), /cards\.map\(fxCard\)/);
});

test("le portail de retour conserve sa trajectoire", () => {
  // Même point de fuite : le centre du portail. Si l'un des deux dérive, le
  // sens « elles y rentrent / elles en sortent » se casse en silence.
  const vanish = /calc\(var\(--fx-x, 0\) \* -114%\),-157%,0\) scale\(\.08\)/g;
  assert.strictEqual([...css.matchAll(vanish)].length, 2, "exqSuck et exqSpit doivent viser le même point de fuite");
  assert.match(css, /\.exq-rfx \.exq-fx-card \{ animation: exqSpit/, "le retour doit rejouer la carte en éjection");
});

test("le portail de retour conserve ses cartes décalées", () => {
  // L'entrée est décalée carte par carte (délai inline sur le slot) mais
  // l'aspiration part d'un délai FIXE en CSS : sinon elles repartent en file.
  assert.match(fnBody("fxCard"), /className="exq-fx-slot" style=\{\{ animationDelay: \(0\.2 \+ i \* 0\.26\)/, "l'entrée doit être décalée par carte");
  assert.match(css, /\.exq-fx-card \{[\s\S]*?animation: exqSuck [^;]*? 1\.24s both; \}/, "l'aspiration doit avoir un délai fixe (départ simultané)");
});

test("le retour respecte prefers-reduced-motion", () => {
  assert.match(src, /if \(!reducedMotion\(\)\) \{\s*\n\s*if \(rfxTimer\.current\)/, "claim() doit sauter l'animation en mouvement réduit");
  assert.match(css, /\.exq-fx, \.exq-claimfx, \.exq-rfx \{ display: none !important; \}/, "l'overlay de retour doit être masqué en mouvement réduit");
});

test("le sas a un visuel par destination et se termine sur la fin réelle du mouvement", () => {
  const ui = fs.readFileSync(path.join(__dirname, "..", "expeditions-ui.js"), "utf8");
  for (const id of ["blocs", "mines", "registre", "reseau", "genesis", "coeur"]) {
    assert.match(ui, new RegExp('id: "' + id + '"'));
    assert.match(src, new RegExp("  " + id + ": "));
    assert.ok(fs.statSync(path.join(__dirname, "..", "assets", "expedition-sas", id + ".webp")).size < 210000);
  }
  assert.ok(Number(src.match(/SAS_DURATION = (\d+)/)[1]) >= 3020);
  assert.match(src, /if \(elapsed < SAS_DURATION\) frame = requestAnimationFrame\(step\);\s*else onDone\(\)/);
  assert.match(src, /timeLimit = setTimeout\(onDone, SAS_DURATION \+ 200\)/);
  assert.doesNotMatch(fnBody("launch"), /2500/);
});
