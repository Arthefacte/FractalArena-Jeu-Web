// totem-ui.js — logique UI pure du Totem (art de repli + libellés)
(function () {
  "use strict";

  // Portrait fixe par type, partage par tous les paliers.
  const TYPE_ART = {
    HASH: "assets/HASHBYTE.webp", MINING: "assets/MINER.webp", LEDGER: "assets/LEDGER.webp",
    NETWORK: "assets/NETWORK.webp", BLOCK: "assets/BLOCK.webp", GENESIS: "assets/GENESIS.webp",
  };
  const TIER_NAMES = ["Dormant", "Hatchling", "Fledgling", "Ascendant", "Sovereign", "Ascended"];

  function totemArtFallback(type) { return TYPE_ART[type] || "assets/HASHBYTE.webp"; }
  function tierName(tier) { return TIER_NAMES[tier] || TIER_NAMES[0]; }
  function pct(x) { return Math.round((x || 0) * 100); }
  function auraSummary(aura) {
    if (!aura || (!aura.ampSameType && !aura.globalBuff)) return "Aucun bonus (dormant)";
    return `+${pct(aura.ampSameType)}% même type · +${pct(aura.globalBuff)}% global`;
  }
  const TOTEM_SEAL = "assets/totem-sealed.webp";
  function isAwakened(t) { return t?.tier >= 1 && Object.hasOwn(TYPE_ART, t.type); }
  function totemArt(t) { return isAwakened(t) ? totemArtFallback(t.type) : TOTEM_SEAL; }

  // Miroir STRICT de totem.js serveur (accomplishmentLevel) — parité testée.
  // acc 0..3 = meilleur des deux chemins : mondes bouclés (1/2/4) ou
  // victoires payantes (100/400/1200).
  const AWAKEN_MIN_FA = 100000;
  const TIER_PATH = Object.freeze([
    Object.freeze({ tier: 2, days: 7, worlds: 1, wins: 100 }),
    Object.freeze({ tier: 3, days: 14, worlds: 2, wins: 400 }),
    Object.freeze({ tier: 4, days: 21, worlds: 4, wins: 1200 }),
    Object.freeze({ tier: 5, days: 30, loyaltyOnly: true }),
  ]);

  function accomplishmentLevel(worldsCompleted, paidWins) {
    return TIER_PATH.filter(row => !row.loyaltyOnly && (worldsCompleted >= row.worlds || paidWins >= row.wins)).length;
  }

  const api = { totemArtFallback, totemArt, isAwakened, TOTEM_SEAL, tierName, auraSummary, accomplishmentLevel, TIER_NAMES, AWAKEN_MIN_FA, TIER_PATH };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.FA_TOTEM_UI = api;
})();
