const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const app = fs.readFileSync(path.join(__dirname, "..", "app.jsx"), "utf8");

test("source Mempool avant Minage, sans l'ancienne animation simulee", () => {
  assert.ok(html.indexOf('<script src="chain-live.js') > -1);
  assert.ok(html.indexOf('<script src="chain-live.js') < html.indexOf('<script src="build/minage.js'));
  assert.doesNotMatch(html, /<script src="chain-bg/);
  assert.match(html, /connect-src[^"]+wss:\/\/mempool\.fractalbitcoin\.io/);
  assert.doesNotMatch(app, /FA_CHAIN_BG/);
});

test("cache-busting >= v89, plus aucun v87/v88", () => {
  // Comparaison numérique et non de forme : la regex d'origine (`89|9\d`) ne
  // reconnaissait que deux chiffres et déclarait la v100 « inférieure à 89 ».
  const versions = [...html.matchAll(/\?v=(\d+)/g)].map((m) => Number(m[1])).filter((v) => v !== 1);
  assert.ok(versions.length, "aucune balise versionnée");
  assert.ok(Math.max(...versions) >= 89, "une version >= 89 présente");
  assert.ok(!html.includes("?v=87") && !html.includes("?v=88"));
});

test("l'existant reste : .app-bg et braises inchangés", () => {
  assert.match(app, /className="app-bg"/);
  assert.match(app, /className="embers"/);
});
