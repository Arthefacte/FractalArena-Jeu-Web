/* ============================================================
   FRACTAL ARENA — Reliques 3D : données pures (chemins + rareté).
   Global navigateur (window.FA_RELIC_ASSETS) + export Node.
   ============================================================ */
(function () {
  "use strict";

  const TYPES = [
    "ruby_shard", "sapphire_plate", "quartz_lens", "amber_cell",
    "cobalt_spring", "onyx_membrane", "jade_circuit", "prism_matrix",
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
  function shards(type) {
    return TYPES.includes(type) ? versioned("assets/forge-relic-shards/"+type+".glb") : null;
  }
  const CRAFT_PAINTED = new Set(TYPES);
  function isPainted(type) { return CRAFT_PAINTED.has(type); }
  function craftPitch(type) {
    return ({ruby_shard:.52,sapphire_plate:.55,quartz_lens:.48,amber_cell:.25,cobalt_spring:.06,onyx_membrane:.24,jade_circuit:.61,prism_matrix:.16})[type] ?? .20;
  }
  function craftPath(type) {
    return CRAFT_PAINTED.has(type) ? versioned("assets/forge-relic-results/"+type+".glb") : path(type);
  }
  function craftThumb(type) {
    return CRAFT_PAINTED.has(type) ? versioned("assets/forge-relic-results/"+type+".webp") : thumb(type);
  }
  function thumb(type) {
    return TYPES.includes(type) ? versioned(ROOT + type + ".webp") : null;
  }

  // Rareté = halo émissif (couleur + intensité). Préserve la couleur du modèle.
  const RARITY_GLOW = {
    Common:    { color: 0x9CA3AF, intensity: 0.15 },
    Rare:      { color: 0x3B82F6, intensity: 0.35 },
    Epic:      { color: 0xB026FF, intensity: 0.60 },
    Legendary: { color: 0xF7931A, intensity: 0.95 },
  };

  const api = { TYPES, path, shards, isPainted, craftPitch, craftPath, craftThumb, thumb, RARITY_GLOW };
  if (typeof window !== "undefined") window.FA_RELIC_ASSETS = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
