const { test } = require("node:test");
const assert = require("node:assert");
const TU = require("../totem-ui");

test("totemArtFallback : asset du type", () => {
  assert.strictEqual(TU.totemArtFallback("HASH"), "assets/HASHBYTE.webp");
  assert.strictEqual(TU.totemArtFallback("GENESIS"), "assets/GENESIS.webp");
});

test("tierName : paliers 0..5", () => {
  assert.strictEqual(TU.tierName(0), "Dormant");
  assert.strictEqual(TU.tierName(1), "Hatchling");
  assert.strictEqual(TU.tierName(5), "Ascended");
});

test("auraSummary : pourcentages lisibles", () => {
  assert.strictEqual(TU.auraSummary({ ampSameType: 0.15, globalBuff: 0.06, signature: null }), "+15% même type · +6% global");
  assert.strictEqual(TU.auraSummary({ ampSameType: 0, globalBuff: 0, signature: null }), "Aucun bonus (dormant)");
});

test("le sceau ne trahit pas le type avant l'eveil", () => {
  for (const t of [null, {}, { type:"HASH", tier:0, artUrl:"legacy.webp" }, {type:"UNKNOWN",tier:2}]) {
    assert.equal(TU.isAwakened(t), false);
    assert.equal(TU.totemArt(t), "assets/totem-sealed.webp");
  }
});

test("chaque type eveille garde le meme portrait du palier 1 au palier 5", () => {
  const arts = new Set();
  for (const type of ["HASH","MINING","LEDGER","NETWORK","BLOCK","GENESIS"]) {
    const expected = TU.totemArtFallback(type);
    arts.add(expected);
    for (let tier=1;tier<=5;tier++) {
      const t={type,tier,artUrl:"legacy.webp",displayArtUrl:"older.webp"};
      assert.equal(TU.isAwakened(t),true);
      assert.equal(TU.totemArt(t),expected);
    }
  }
  assert.equal(arts.size,6);
});

// Parité STRICTE avec totem.js serveur (accomplishmentLevel) — les seuils
// affichés par l'écran Lien doivent être ceux que le serveur applique.
test("accomplishmentLevel : miroir exact du serveur (mondes 1/2/4, victoires 100/400/1200)", () => {
  assert.strictEqual(TU.accomplishmentLevel(0, 0), 0);
  assert.strictEqual(TU.accomplishmentLevel(1, 0), 1);
  assert.strictEqual(TU.accomplishmentLevel(2, 0), 2);
  assert.strictEqual(TU.accomplishmentLevel(4, 0), 3);
  assert.strictEqual(TU.accomplishmentLevel(0, 100), 1);
  assert.strictEqual(TU.accomplishmentLevel(0, 400), 2);
  assert.strictEqual(TU.accomplishmentLevel(0, 1200), 3);
  assert.strictEqual(TU.accomplishmentLevel(1, 400), 2, "meilleur des deux chemins");
});
