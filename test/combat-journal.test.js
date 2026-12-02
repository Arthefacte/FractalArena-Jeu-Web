"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const source = (name) => fs.readFileSync(path.join(__dirname, "..", name), "utf8");

test("la Fosse affiche le journal natif sans entête terminal dupliquée", () => {
  assert.match(source("fosse.jsx"), /<CombatJournal entries=\{logLines\} \/>/);
  assert.doesNotMatch(source("fosse.jsx"), /terminal:\/\/fractal\.arena/);
  const component = source("components.jsx").split("function CombatJournal(")[1];
  assert.match(component, /<details className="play-journal combat-journal"/);
  assert.match(component, /<summary className="combat-journal-heading"/);
  assert.match(component, /role="region" aria-label=\{title\}/);
});

test("dégâts, soins et K.O. viennent du rejeu, sans recalcul", () => {
  const pit = source("fosse.jsx");
  assert.match(pit, /critical \? "crit" : ev\.t === "sp" \? "special" : "hit", -ev\.dmg/);
  assert.match(pit, /log\(ev\.name, "lc-green", "heal", ev\.heal\)/);
  assert.match(pit, /if \(ev\.down\).*I18N\.t\("L_DOWN", ev\.tname\), "lc-yellow", "ko"/);
  const keys = source("i18n.js");
  assert.match(keys, /AR_ROUND: \{ FR: "Tour %d", EN: "Round %d", ZH: "回合 %d"/);
  for (const key of ["EMPTY","HIT","SPECIAL","CRIT","HEAL","KO","MISS"]) {
    assert.match(keys, new RegExp("JOURNAL_" + key + ":\\{FR:[^\\n]+EN:[^\\n]+ZH:"));
  }
});
