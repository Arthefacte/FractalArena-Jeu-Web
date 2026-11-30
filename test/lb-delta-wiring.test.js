// test/lb-delta-wiring.test.js
// Indicateur de mouvement de rang (▲/▼/═/🆕) vs le snapshot quotidien.
// Les .jsx sont transformés par Babel-in-browser (non requérables en node) →
// on verrouille le câblage au niveau source, comme juice-wiring.test.js.
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");

test("leaderboard.jsx affiche l'indicateur de delta de rang (tous les rangs)", () => {
  const src = read("leaderboard.jsx");
  assert.ok(!/row\.rank <= 100/.test(src), "l'indicateur ne doit plus être limité au top 100 (snapshot étendu à tous les joueurs)");

  assert.match(src, /row\.delta\s*==\s*null\s*\?\s*'new'\s*:\s*row\.delta\s*>\s*0\s*\?\s*'up'\s*:\s*row\.delta\s*<\s*0\s*\?\s*'down'\s*:\s*'stable'/);
  assert.ok(src.includes('className={"rank-delta "+trend}'));
  assert.match(src, /↑/);
  assert.match(src, /↓/);
  assert.ok(src.includes('I18N.t("LB_DELTA_"+trend.toUpperCase()'));
  assert.ok(src.includes('title={trendLabel} aria-label={trendLabel}'));
});

test("rank-ledger.css distingue les mouvements positifs, négatifs et les nouveaux joueurs", () => {
  const css = read("rank-ledger.css");
  for (const trend of ["up", "down", "new"]) {
    assert.ok(css.includes(".rank-delta."+trend));
  }
});

test("i18n.js fournit les tooltips du delta en FR/EN/ZH", () => {
  const src = read("i18n.js");
  for (const k of ["LB_DELTA_UP", "LB_DELTA_DOWN", "LB_DELTA_STABLE", "LB_DELTA_NEW"]) {
    const m = src.match(new RegExp(`${k}:\\s*\\{([^}]*)\\}`));
    assert.ok(m, `clé ${k} absente de i18n.js`);
    for (const lang of ["FR", "EN", "ZH"]) {
      assert.match(m[1], new RegExp(`${lang}:`), `${k} doit avoir la langue ${lang}`);
    }
  }
});
