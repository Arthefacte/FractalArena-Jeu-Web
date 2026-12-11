/* ============================================================
   FRACTAL ARENA — Cores 3D : données pures (chemins + rareté).
   Global navigateur (window.FA_CORE_ASSETS) + export Node.
   ============================================================ */
(function () {
  "use strict";

  const TYPES = [
    "fury_core", "guardian_core", "overclock_core",
    "regen_core", "feedback_core", "last_stand_core",
  ];

  // Keep the original item IDs: only the display assets are replaced.
  const ROOT = "assets/equipment-pilots/";
  function versioned(raw) {
    const url = typeof window !== "undefined" && window.FA_ASSET_URL;
    return url ? url(raw) : raw;
  }
  function path(type) {
    if (!TYPES.includes(type)) return null;
    const hq = typeof window !== "undefined" && window.matchMedia?.("(min-width: 800px) and (hover: hover) and (pointer: fine)")?.matches;
    return versioned(ROOT + type + (hq ? "-hq" : "") + ".glb");
  }
  // Reuse the compact game model in the fragment cinematic on any viewport.
  function craftPath(type) {
    return TYPES.includes(type) ? versioned(ROOT + type + ".glb") : null;
  }
  function shards(type) {
    return TYPES.includes(type) ? versioned("assets/forge-core-shards/" + type + ".glb") : null;
  }
  function thumb(type) {
    return TYPES.includes(type) ? versioned(ROOT + type + ".webp") : null;
  }

  // Rareté = halo émissif (couleur + intensité). Préserve la couleur du modèle.
  // v1 : tous les cores sont Common, mais la table complète prépare les raretés.
  const RARITY_GLOW = {
    Common:    { color: 0x9CA3AF, intensity: 0.15 },
    Rare:      { color: 0x3B82F6, intensity: 0.35 },
    Epic:      { color: 0xB026FF, intensity: 0.60 },
    Legendary: { color: 0xF7931A, intensity: 0.95 },
  };

  const api = { TYPES, path, thumb, craftPath, shards, RARITY_GLOW };
  if (typeof window !== "undefined") window.FA_CORE_ASSETS = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
