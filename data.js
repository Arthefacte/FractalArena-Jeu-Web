/* ============================================================
   FRACTAL ARENA — Game data & beast factory
   (mirrors fractal_arena_source.gd constants)
   ============================================================ */
// Aiguillage API — une seule source pour toute l'app : stack locale quand la
// page tourne sur localhost (cf. _dev/ du repo serveur), prod Railway sinon.
// Garde typeof : les tests node chargent ce fichier sans objet location.
window.FA_API_URL = window.FA_LOCAL_CONNECTED ? "/api" : (typeof location !== "undefined" &&
  (location.hostname === "localhost" || location.hostname === "127.0.0.1"))
  ? "http://localhost:3000"
  : "https://fractal-arena-server-production.up.railway.app";

// Version des assets binaires (.glb). Les scripts portent « ?v=N » dans index.html ;
// les modèles 3D, eux, étaient chargés par des URL nues — et le 07/08/2026 on a
// découvert que Cloudflare servait encore les .glb d'avant l'allègement de la PR #90
// (12,7 Mo au lieu de 492 Ko, Age de 5 jours, et un 404 mis en cache sur
// assets/emblem.glb). Rien ne signalait au CDN que le fichier avait changé : le
// correctif du crash mobile n'atteignait aucun joueur. Une URL neuve à chaque
// livraison force le CDN à revenir chercher le fichier à l'origine.
// À BUMPER AVEC LES BALISES ?v= D'index.html — un test le vérifie.
// Le bump touche CINQ endroits : index.html, cette constante, le CACHE de
// sw-policy.js, le test épinglé (account-wiring), et les icônes du
// manifest.webmanifest. Ce dernier a été oublié jusqu'au 2026-08-21 : sans
// version sur ses icônes, le navigateur installe la PWA avec celle qu'il a
// déjà en cache HTTP (max-age=14400, 4 h) — l'ancien emblème est apparu à
// l'installation alors que la prod servait le nouveau depuis une heure.
// Ne sert plus que de REPLI : un asset absent du manifeste doit rester cache-busté
// plutôt que servi indéfiniment par le CDN.
window.FA_ASSET_V = "665";

// L'URL porte l'empreinte du CONTENU du fichier (asset-hashes.js, généré au build),
// et non la version du jeu. Versionner par la version du jeu — ce que faisait la
// PR #92 — donnait une URL neuve à chaque livraison pour un fichier inchangé :
// mesuré le 07/08/2026, `emblem.glb` était retéléchargé en entier (1350 Ko) à
// chaque déploiement, et c'était la requête la plus lente du service worker.
// Un fichier inchangé garde son URL, donc son cache ; un fichier modifié en change.
window.FA_ASSET_URL = function (chemin) {
  var table = window.FA_ASSET_HASHES || {};
  var v = table[chemin] || window.FA_ASSET_V;
  return chemin + (chemin.indexOf("?") === -1 ? "?v=" : "&v=") + v;
};

(function () {
  "use strict";

  // ---- Rarity ----
  const RARITY_ORDER = { Common: 0, Rare: 1, Epic: 2, Legendary: 3 };
  const RARITY_LIST = ["Common", "Rare", "Epic", "Legendary"];
  const RARITY_COLORS = {
    Common: "#9CA3AF", Rare: "#3B82F6", Epic: "#B026FF", Legendary: "#F7931A",
  };
  const RARITY_UPGRADE = { Common: "Rare", Rare: "Epic", Epic: "Legendary", Legendary: "Legendary" };
  // Mint odds
  const MINT_ODDS = [ ["Common", 0.70], ["Rare", 0.20], ["Epic", 0.08], ["Legendary", 0.02] ];

  // ---- Reliques (miroir serveur — data.node.js, fait foi) ----
  const RELIC_RARITY_MULT = { Common: 1.0, Rare: 1.25, Epic: 1.5, Legendary: 2.0 };
  const RELICS = {
    ruby_shard:     { name: "Ruby Shard",     stat: "atk",      bonus: 0.12 },
    sapphire_plate: { name: "Sapphire Plate", stat: "def",      bonus: 0.10 },
    quartz_lens:    { name: "Quartz Lens",    stat: "mag",      bonus: 0.10 },
    amber_cell:     { name: "Amber Cell",     stat: "hp",       bonus: 0.08 },
    cobalt_spring:  { name: "Cobalt Spring",  stat: "spd",      bonus: 0.10 },
    onyx_membrane:  { name: "Onyx Membrane",  stat: "dmgTaken", bonus: 0.08 },
    jade_circuit:   { name: "Jade Circuit",   stat: "crit",     bonus: 0.05 },
    prism_matrix:   { name: "Prism Matrix",   stat: "all",      bonus: 0.06 },
  };
  const RELIC_KEYS = Object.keys(RELICS);
  function relicEffect(type, rarity) {          // IDENTIQUE serveur (Object.hasOwn)
    const r = Object.hasOwn(RELICS, type) ? RELICS[type] : null;
    const m = Object.hasOwn(RELIC_RARITY_MULT, rarity) ? RELIC_RARITY_MULT[rarity] : null;
    if (!r || m == null) return null;
    return { stat: r.stat, bonus: r.bonus * m };
  }
  // Libellé court pour l'affichage des stats effectives (bonus déjà mis à l'échelle par rareté).
  const RELIC_STAT_LABEL = {
    atk: "ATK", def: "DEF", spd: "SPD", mag: "MAG", hp: "PV",
    all: "toutes stats", crit: "crit", dmgTaken: "dégâts subis",
  };
  function relicStatDelta(effect) {
    if (!effect) return "";
    const pct = Math.round(effect.bonus * 100);
    const label = RELIC_STAT_LABEL[effect.stat] || effect.stat;
    if (effect.stat === "dmgTaken") return "−" + pct + "% " + label; // − U+2212
    return "+" + pct + "% " + label;
  }

  // ---- Forge d'équipement (miroir serveur — forge.js, fait foi) ----
  // Fusion : 3 reliques de même rareté → 1 relique de la rareté supérieure
  // (RARITY_UPGRADE), succès 100 %. Legendary = rareté max, absente de la table.
  const RELIC_FUSE_COSTS = { Common: 2000, Rare: 5000, Epic: 15000 };
  const RELIC_UPGRADE_COSTS = Object.freeze({ Common: 8000, Rare: 20000, Epic: 50000 });
  // Anciens barèmes FA conservés pour compatibilité. Le recyclage ne les lit plus :
  // forge-ui.js calcule les fragments, sans crédit ni frais FA (15/11/2026).
  const RELIC_BUYBACK = { Common: 1600, Rare: 4000, Epic: 10000, Legendary: 25000 };
  // Frais historiques, sans effet sur le recyclage.
  const DISENCHANT_FEE = 600;
  // Cores : même coût de fusion ; CORE_BUYBACK est aussi un barème historique.
  const CORE_FUSE_COSTS = { Common: 2000, Rare: 5000, Epic: 15000 };
  const CORE_BUYBACK = { Common: 1600, Rare: 4000, Epic: 10000, Legendary: 25000 };

  // ---- Cores (miroir serveur — data.node.js, fait foi) ----
  // Slot « effet déclenché en combat » : un seul par bête. La rareté scale
  // l'effet côté serveur — même échelle que RELIC_RARITY_MULT.
  const CORE_RARITY_MULT = { Common: 1.0, Rare: 1.25, Epic: 1.5, Legendary: 2.0 };
  const CORES = {
    fury_core:       { name: "Fury Core",       trigger: "team_kill",          effect: { atk: 0.15, stacking: true } },
    guardian_core:   { name: "Guardian Core",   trigger: "first_hit_taken",    effect: { shield: 0.20, duration: 1 } },
    overclock_core:  { name: "Overclock Core",  trigger: "passive",            effect: { first_strike: true } },
    regen_core:      { name: "Regen Core",      trigger: "round_end",          effect: { heal: 0.08 } },
    feedback_core:   { name: "Feedback Core",   trigger: "magic_damage_taken", effect: { reflect: 0.15 } },
    last_stand_core: { name: "Last Stand Core", trigger: "hp_below_30",        effect: { atk: 0.25, def: 0.15 } },
  };
  const CORE_KEYS = Object.keys(CORES);
  // Reliques et cores COEXISTENT dans le même tableau `equipment` : une relique
  // porte `type`, un core porte `core_id`. Toute liste qui affiche l'un des deux
  // doit trier avec ces helpers — `RELIC_ + type.toUpperCase()` plante sinon.
  function isRelicItem(e) { return !!e && typeof e.type === "string"; }
  function isCoreItem(e) { return !!e && typeof e.core_id === "string"; }

  // ---- Presets ----
  const PRESET_COLORS = {
    aggressive: "#FF3B5C", berserker: "#F7931A", tactician: "#9F00FF",
    controller: "#00F0FF", lifesteal: "#27E08A", sniper: "#FFE600",
  };
  const TYPE_TO_PRESET = {
    HASH: "aggressive", MINING: "berserker", LEDGER: "tactician",
    NETWORK: "controller", BLOCK: "lifesteal", GENESIS: "sniper",
  };

  // ---- Creature art (real assets) ----
  const ART = {
    HashByte: "assets/HASHBYTE.webp",
    Miner: "assets/MINER.webp",
    LEDGER: "assets/LEDGER.webp",
    NETWORK: "assets/NETWORK.webp",
    BLOCK: "assets/BLOCK.webp",
    GENESIS: "assets/GENESIS.webp",
  };
  // Display names per type
  const TYPE_LABEL = {
    HASH: "HashByte", MINING: "Miner", LEDGER: "Ledger",
    NETWORK: "Network", BLOCK: "Block", GENESIS: "Genesis",
  };

  // ---- Rangs (qualité des stats de base ; fixé à l'invocation, à vie) ----
  // PARITÉ STRICTE avec data.node.js (serveur) — ne jamais diverger.
  const RANK_LIST = ["C", "B", "A", "S"];
  const RANK_FACTOR = { C: 1.0, B: 1.25, A: 1.6, S: 2.0 };
  const RANK_ODDS = [ ["C", 0.55], ["B", 0.28], ["A", 0.13], ["S", 0.04] ];
  const RANK_COLORS = { C: "#9CA3AF", B: "#38BDF8", A: "#FB923C", S: "#FACC15" };

  // Cartes originales évolutives C/B/A/S (7 novembre 2026), distinctes des fusions.
  // image_key (clé ART) → préfixe de fichier.
  const ART_FILE_KEY = {
    HashByte: "HASHBYTE", Miner: "miner-ecusson-fa/MINER", LEDGER: "LEDGER",
    NETWORK: "network-full-body/NETWORK", BLOCK: "BLOCK", GENESIS: "GENESIS",
  };
  // Référence cosmétique persistée par la Forge : l'ordre conservée/sacrifiée compte.
  const FUSION_ART_TYPES = { HASH:'hbit', BLOCK:'block', GENESIS:'genesis', LEDGER:'ledger', NETWORK:'network', MINING:'miner' };
  function fusionParentName(type) {
    return type === 'HASH' ? 'Hbit' : TYPE_LABEL[type];
  }
  function fusionArtKey(b) {
    const art = b && b.fusion_art;
    if (!art || art.primary !== b.type || art.primary === art.secondary) return null;
    const primary = Object.hasOwn(FUSION_ART_TYPES,art.primary) && FUSION_ART_TYPES[art.primary];
    const secondary = Object.hasOwn(FUSION_ART_TYPES,art.secondary) && FUSION_ART_TYPES[art.secondary];
    return primary && secondary ? primary + '-' + secondary : null;
  }
  function artFor(b) {
    const fusion = fusionArtKey(b);
    const rk = RANK_LIST.includes(b?.rank) ? b.rank : "C";
    if (fusion) return 'assets/fusions/' + fusion + '-' + rk + '.webp';
    const imageKey = b?.image_key;
    const identity = imageKey || b?.type;
    let key = imageKey;
    if (/^network$/i.test(identity)) key = "NETWORK";
    if (/^(miner|mining)$/i.test(identity)) key = "Miner";
    const fk = ART_FILE_KEY[key];
    if (!fk) return ART[imageKey]; // repli : art de base du type
    return "assets/original-evolutions/" + fk + "_" + rk + ".webp";
  }

  // ---- Affinités entre types (cf. specs/GAMEPLAY_DEPTH_PACK.md §1) ----
  // Cycle fermé : HASH > MINING > LEDGER > NETWORK > BLOCK > GENESIS > HASH
  const TYPE_ADVANTAGE = {
    HASH: { strong: "MINING", weak: "GENESIS" },
    MINING: { strong: "LEDGER", weak: "HASH" },
    LEDGER: { strong: "NETWORK", weak: "MINING" },
    NETWORK: { strong: "BLOCK", weak: "LEDGER" },
    BLOCK: { strong: "GENESIS", weak: "NETWORK" },
    GENESIS: { strong: "HASH", weak: "BLOCK" },
  };
  // ×1.25 si l'attaquant bat le type du défenseur, ×0.80 s'il est battu par lui.
  function getTypeMultiplier(atkType, defType) {
    const adv = TYPE_ADVANTAGE[atkType];
    if (!adv) return 1.0;
    if (adv.strong === defType) return 1.25;
    if (adv.weak === defType) return 0.80;
    return 1.0;
  }

  // ---- Templates (18) ----
  const TEMPLATES = {
    "HashByte-1": { hp: 115, atk: 18, def: 5, spd: 14, mag: 20, type: "HASH", img: "HashByte" },
    "HashByte-2": { hp: 108, atk: 20, def: 4, spd: 17, mag: 23, type: "HASH", img: "HashByte" },
    "HashByte-3": { hp: 121, atk: 15, def: 6, spd: 11, mag: 18, type: "HASH", img: "HashByte" },
    "Miner-1": { hp: 147, atk: 16, def: 7, spd: 11, mag: 10, type: "MINING", img: "Miner" },
    "Miner-2": { hp: 160, atk: 14, def: 10, spd: 9, mag: 9, type: "MINING", img: "Miner" },
    "Miner-3": { hp: 141, atk: 17, def: 6, spd: 12, mag: 11, type: "MINING", img: "Miner" },
    "Ledger-1": { hp: 119, atk: 12, def: 7, spd: 11, mag: 19, type: "LEDGER", img: "LEDGER" },
    "Ledger-2": { hp: 113, atk: 11, def: 8, spd: 10, mag: 21, type: "LEDGER", img: "LEDGER" },
    "Ledger-3": { hp: 124, atk: 14, def: 6, spd: 12, mag: 18, type: "LEDGER", img: "LEDGER" },
    "Network-1": { hp: 104, atk: 18, def: 5, spd: 14, mag: 20, type: "NETWORK", img: "NETWORK" },
    "Network-2": { hp: 108, atk: 15, def: 6, spd: 16, mag: 18, type: "NETWORK", img: "NETWORK" },
    "Network-3": { hp: 112, atk: 16, def: 4, spd: 15, mag: 21, type: "NETWORK", img: "NETWORK" },
    "Block-1": { hp: 148, atk: 14, def: 8, spd: 9, mag: 11, type: "BLOCK", img: "BLOCK" },
    "Block-2": { hp: 151, atk: 12, def: 11, spd: 7, mag: 9, type: "BLOCK", img: "BLOCK" },
    "Block-3": { hp: 139, atk: 15, def: 7, spd: 11, mag: 12, type: "BLOCK", img: "BLOCK" },
    "Genesis-1": { hp: 113, atk: 15, def: 7, spd: 11, mag: 21, type: "GENESIS", img: "GENESIS" },
    "Genesis-2": { hp: 108, atk: 16, def: 6, spd: 12, mag: 19, type: "GENESIS", img: "GENESIS" },
    "Genesis-3": { hp: 118, atk: 14, def: 8, spd: 10, mag: 22, type: "GENESIS", img: "GENESIS" },
  };
  const TEMPLATE_KEYS = Object.keys(TEMPLATES);
  const TEMPLATES_BY_TYPE = {};
  TEMPLATE_KEYS.forEach((k) => {
    const ty = TEMPLATES[k].type;
    (TEMPLATES_BY_TYPE[ty] = TEMPLATES_BY_TYPE[ty] || []).push(k);
  });

  // ---- Economy ----
  const ECON = {
    MINT_COST: 10000,
    // Invocation d'équipement (miroir de forge.js RELIC_SUMMON_COST / CORE_SUMMON_COST,
    // baissés de 8 000 à 5 000 FA le 2026-11-06). Lus par la Forge et par les actions :
    // aucun écran ne recopie le prix en dur, sinon un changement serveur laisse un
    // bouton qui annonce l'ancien montant.
    RELIC_SUMMON_COST: 5000,
    CORE_SUMMON_COST: 5000,
    FREE_FIGHTS_PER_DAY: 5,
    BET: { bronze: 10, silver: 25, gold: 50 },
    BET_GAIN: { bronze: 7, silver: 17, gold: 35 }, // net win
    PAYOUT_MULT: 1.7,
    LP_PAYOUT_MULT: { G1: 1.9, G2: 2.1 }, // bonus liquidité (miroir fight.js payoutMultForTier)
    MILESTONE_EVERY: 100,
    MILESTONE_REWARD: 50,
    LOOP_SILVER_MAX: 100,
    LOOP_GOLD_MAX: 50,
    TICKET_SILVER_PER_MS: 2,
    TICKET_GOLD_PER_MS: 0,
    // Information seulement : le serveur décide (DUST_SATS + 1).
    FIRST_PROOF_MIN_FB_SATS: 1001,
    WITHDRAW_MIN: 500,
    WITHDRAW_MAX: 20000,
    DEPOSIT_MIN: 100,
    XP_PER_VICTORY: 50,
    MAX_LEVEL_UPGRADE: 100,
    // Plafond absolu (miroir de MAX_LEVEL_CAP côté serveur) : seule une Légendaire peut
    // le toucher, puisqu'elle est au bout de la chaîne des raretés et ne repart jamais au
    // niveau 1. Sert au dénominateur de sa jauge — avant, elle n'en avait aucun.
    MAX_LEVEL_CAP: 200,
    WELCOME_LOCKED: 1000,
    WELCOME_LIQUID: 0,
    WELCOME_TICKETS_SILVER: 5,
    VANITY_RENAME: 100,
    VANITY_TITLE: 1000,
  };

  const FORGE = {
    FUSION_COST: { Common: 3000, Rare: 8000, Epic: 25000 },
    // Taux UNIQUE de 75 % aux trois paliers (décision fondateur 13/10/2026 : 60/45/30
    // avant). Le même chiffre partout est VOULU : un barème dégressif se lisait comme
    // une punition des petits paliers, et le joueur ne pouvait pas savoir lequel il payait.
    FUSION_RATE: { Common: 0.75, Rare: 0.75, Epic: 0.75 },
    // Deuxième vitesse du 100 % : tickets Argent, prix PROGRESSIF par palier (miroir
    // forge.js FUSION_SILVER_TICKETS). Le ticket remplace le coût en FA : aucun FA débité.
    FUSION_SILVER_TICKETS: { Common: 5, Rare: 15, Epic: 50 },
    // Fusion de RANG 3 → 1 (miroir forge.js RANK_FUSE_COSTS) : prix du palier d'ENTRÉE.
    // S = sommet, absent de la table — on ne fusionne pas un rang S.
    RANK_FUSE_COST: { C: 5000, B: 15000, A: 50000 },
    REROLL_BASE: { Common: 1000, Rare: 3000, Epic: 8000, Legendary: 25000 },
  };

  const BOOSTS = {
    xp_boost: { cost: 500, charges: 100, color: "#FFE600" },
    lucky_strike: { cost: 750, charges: 100, color: "#F7931A" },
    momentum: { cost: 750, charges: 100, color: "#9B5CFF" },
    catalyst: { cost: 750, charges: 100, color: "#27E08A" },
  };

  // ---- helpers ----
  // Aléa du jeu : source UNIQUE et INJECTABLE (miroir exact de data.node.js / server).
  // Le combat se résout CÔTÉ SERVEUR : le navigateur ne pose jamais de graine (défaut
  // Math.random) — la fonction existe pour que les deux jumeaux restent alignés.
  let RNG = Math.random;
  function setRng(fn) { RNG = typeof fn === "function" ? fn : Math.random; }
  function rng() { return RNG(); }
  function getRng() { return RNG; }
  function rand(a, b) { return a + rng() * (b - a); }
  function pick(arr) { return arr[(rng() * arr.length) | 0]; }
  function levelMult(level) { return 1 + 0.03 * (level - 1); }

  const STARTER_ROLL_MIN = 0.85, STARTER_ROLL_MAX = 1;
  function rarityVariance(rarity) {
    switch (rarity) {
      case "Common": return rand(STARTER_ROLL_MIN, STARTER_ROLL_MAX);
      case "Rare": return rand(1.2, 1.4);
      case "Epic": return rand(1.65, 1.9);
      case "Legendary": return rand(2.25, 2.6);
      default: return 1.0;
    }
  }
  function rollRarity() {
    const r = Math.random();
    let acc = 0;
    for (const [name, p] of MINT_ODDS) { acc += p; if (r < acc) return name; }
    return "Common";
  }
  function rollRank() {
    const r = Math.random();
    let acc = 0;
    for (const [name, p] of RANK_ODDS) { acc += p; if (r < acc) return name; }
    return "C";
  }

  let _idc = 0;
  function newId() { return "beast_" + (_idc++) + "_" + ((Math.random() * 1e6) | 0); }

  // Effective stat getters
  function eff(beast, key) { return Math.floor(beast["base_" + key] * levelMult(beast.level)); }
  function maxHp(b) { return eff(b, "hp"); }

  // Format compact pour les cellules de stats (≤ 4 caractères — elles font ~28px) :
  // < 10k brut, 10k–999k arrondi en "Nk", au-delà "N.NM". La valeur exacte reste
  // accessible via l'attribut title posé par les composants.
  function fmtStat(n) {
    if (n < 10000) return String(Math.floor(n));
    if (n < 999500) return Math.round(n / 1000) + "k";
    return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
  }

  // Make a beast from template
  function mintBeast(templateName, forceRarity, idx, rank, starter = false) {
    const tpl = TEMPLATES[templateName];
    const rarity = forceRarity || rollRarity();
    const rk = RANK_FACTOR[rank] ? rank : "C";
    const v = rarityVariance(rarity) * RANK_FACTOR[rk];
    const b = {
      id: newId(),
      template_name: templateName,
      type: tpl.type,
      image_key: tpl.img,
      preset: TYPE_TO_PRESET[tpl.type],
      rarity,
      rank: rk,
      base_hp: Math.floor(tpl.hp * v),
      base_atk: Math.floor(tpl.atk * v),
      base_def: Math.floor(tpl.def * v),
      base_spd: Math.floor(tpl.spd * v),
      base_mag: Math.floor(tpl.mag * v),
      level: 1,
      xp: 0,
      reroll_count: 0,
      name: TYPE_LABEL[tpl.type] + " #" + (idx == null ? ((Math.random() * 900 + 100) | 0) : idx),
      custom_name: null,
      ...(starter ? { starter_roll_pct: 0 } : {}),
      sv: 1, // version de stats (rééquilibrage des types) — évite un double-scaling à la migration
    };
    return b;
  }

  function starterRoster() {
    return [
      mintBeast("HashByte-1", "Common", 1, "C", true),
      mintBeast("Block-1", "Common", 2, "C", true),
      mintBeast("Ledger-1", "Common", 3, "C", true),
    ];
  }

  const PREVIEW_SPECIALIZE_LIMIT = 20;
  const specializeStats = Object.freeze(["hp","atk","def","spd","mag"]);
  function specializeQuote(beast, from, to, points) {
    const stats = specializeStats;
    const i=stats.indexOf(from),j=stats.indexOf(to),cost=beast&&FORGE.REROLL_BASE[beast.rarity];
    if(!beast||!cost||i<0||j<0||i===j||!Number.isSafeInteger(points)||points<1)return null;
    const current=stats.map(k=>beast["base_"+k]),anchor=beast.previewSpecAnchor||current;
    const valid=list=>Array.isArray(list)&&list.length===stats.length&&list.every(v=>Number.isSafeInteger(v)&&v>0);
    if(!valid(current)||!valid(anchor))return null;
    const sum=list=>list.reduce((a,b)=>a+b,0);
    const scale=sum(current)/sum(anchor),limit=PREVIEW_SPECIALIZE_LIMIT/100;
    const ref=anchor.map(v=>Math.round(v*scale)),spread=v=>Math.floor(v*limit);
    const min=Math.max(1,ref[i]-spread(ref[i])),max=ref[j]+spread(ref[j]);
    const available=Math.max(0,Math.min(current[i]-min,max-current[j]));
    const next=points<=available?{...beast,["base_"+from]:current[i]-points,["base_"+to]:current[j]+points,previewSpecAnchor:anchor.slice()}:null;
    const token=next?JSON.stringify([beast.id,beast.rank,beast.rarity,beast.level,current,anchor,from,to,points,cost]):null;
    return {cost,available,next,token};
  }
  const PREVIEW_RANK_DONORS = Object.freeze({ C: 1, B: 1, A: 2 });
  // Local rank pricing; gold is an alternative only for the final promotion.
  const PREVIEW_RANK_PAY = Object.freeze({
    C: Object.freeze({ fa: 10000, silver: 100 }),
    B: Object.freeze({ fa: 30000, silver: 30 }),
    A: Object.freeze({ fa: 50000, silver: 50, gold: 4 }),
  });
  const RARITY_XP_FA_PER_1000 = Object.freeze({ Common: 6, Rare: 12, Epic: 24, Legendary: 32 });
  const RARITY_XP_MULTIPLIERS = Object.freeze({ Common: 1, Rare: 1.25, Epic: 1.5, Legendary: 1.5 });
  function rarityXpActive(serverRule) {
    return typeof serverRule === "boolean" ? serverRule : window.FA_LOCAL_CONNECTED === true || window.FA_LOCAL_PREVIEW === true;
  }
  function xpToNext(beast, serverRule) { return beast.level * 100 * (rarityXpActive(serverRule) ? (RARITY_XP_MULTIPLIERS[beast.rarity] ?? 1) : 1); }
  function rarityXpQuote(beast, serverRule) {
    if (!beast || !Number.isSafeInteger(beast.level) || beast.level < 1 || !Object.hasOwn(RARITY_XP_FA_PER_1000, beast.rarity)) return null;
    const rarityUpgrade = beast.rarity !== "Legendary";
    const threshold = rarityUpgrade ? ECON.MAX_LEVEL_UPGRADE : ECON.MAX_LEVEL_CAP;
    if (beast.level >= threshold) return null;
    const earned = Number.isSafeInteger(beast.xp) ? Math.max(0, Math.min(beast.xp, xpToNext(beast, serverRule) - 1)) : 0;
    let xp = -earned;
    for (let level = beast.level; level < threshold; level++) xp += xpToNext({level, rarity:beast.rarity}, serverRule);
    const cost = Math.ceil(RARITY_XP_FA_PER_1000[beast.rarity] * xp / 1000);
    return {xp, cost, next:RARITY_UPGRADE[beast.rarity], threshold, rarityUpgrade, stamp:[beast.rarity,beast.level,earned].join(":")};
  }
  function displayName(b) {
    if (b.custom_name) return b.custom_name;
    if (fusionArtKey(b)) return [b.fusion_art.primary,b.fusion_art.secondary].map(fusionParentName).join(' – ');
    return b.name;
  }

  // Grant XP to a team, returns events


  // Average / majority rarity of a team
  function avgRarity(team) {
    const counts = { Common: 0, Rare: 0, Epic: 0, Legendary: 0 };
    team.forEach((c) => { counts[c.rarity]++; });
    let best = "Common", bc = 0;
    for (const r of RARITY_LIST) {
      if (counts[r] > bc) { bc = counts[r]; best = r; }
      else if (counts[r] === bc && RARITY_ORDER[r] > RARITY_ORDER[best]) best = r;
    }
    return best;
  }
  function avgLevel(team) {
    if (!team.length) return 1;
    return Math.round(team.reduce((s, c) => s + c.level, 0) / team.length);
  }

  // Generate a mirror-style enemy team with a difficulty multiplier

  // ============================================================
  //  PvE CAMPAIGN — 6 mondes × 10 étages, génération procédurale des étages
  //  (cf. specs/CAMPAIGN.spec.md), déterministe côté client. Le COMBAT, lui, est
  //  résolu côté serveur (FA_ENGINE/engine.js client est obsolète et retiré).
  // ============================================================
  const FLOORS_PER_WORLD = 10;
  const BOSS_FLOOR = 9;               // 10e étage (index 0-based)
  const STARS_PER_WORLD = FLOORS_PER_WORLD * 3; // 30 étoiles = 100 %
  const CAMP_REWARD_FLOOR = 20;        // FRACTALARENA locked par étage (base)
  const CAMP_REWARD_BOSS = 20;        // FRACTALARENA locked pour un boss
  // Récompense progressive : +4 par étage, bonus ×2 pour le boss
  function campReward(floorIndex, isBoss) {
    const base = 12 + floorIndex * 4;
    return base + (isBoss ? base + 20 : 0);
  }
  const ALL_ENEMY_TYPES = ["HASH", "MINING", "LEDGER", "NETWORK", "BLOCK", "GENESIS"];

  // Config des 6 mondes. `type` = type dominant (ou "MIX" pour Le Cœur).
  // `img` = clé d'art (D.ART) pour la vignette. `starsReq` = étoiles
  // cumulées (tous mondes) requises pour déverrouiller ce monde.
  const WORLDS = [
    { id: 0, type: "BLOCK",   img: "BLOCK",   color: "#9CA3AF", starsReq: 0 },
    { id: 1, type: "MINING",  img: "Miner",   color: "#F7931A", starsReq: 10 },
    { id: 2, type: "LEDGER",  img: "LEDGER",  color: "#3B82F6", starsReq: 20 },
    { id: 3, type: "NETWORK", img: "NETWORK", color: "#00F0FF", starsReq: 40 },
    { id: 4, type: "GENESIS", img: "GENESIS", color: "#B026FF", starsReq: 65 },
    { id: 5, type: "MIX",     img: "NETWORK", color: "#FF3B5C", starsReq: 90 },
  ];

  // Les Blocs (pilote) : ordre des slots utilisé par le ciblage du moteur.
  const BLOCK_ENCOUNTERS = [
    ["BLOCK", "BLOCK", "BLOCK"],
    ["BLOCK", "BLOCK", "BLOCK"],
    ["BLOCK", "BLOCK", "BLOCK"],
    ["MINING", "BLOCK", "BLOCK"],
    ["BLOCK", "LEDGER", "BLOCK"],
    ["BLOCK", "BLOCK", "HASH"],
    ["BLOCK", "MINING", "MINING"],
    ["LEDGER", "BLOCK", "LEDGER"],
    ["HASH", "BLOCK", "MINING"],
    ["MINING", "BLOCK", "LEDGER"],
  ];
  function blockEncounter(w, f) {
    return w === 0 && BLOCK_ENCOUNTERS[f] ? BLOCK_ENCOUNTERS[f].slice() : null;
  }

  // Rareté/niveau AFFICHÉS par bande de difficulté (cf. spec §2.3). Purement
  // cosmétiques : la PUISSANCE réelle est pilotée par pveAbsPower (absolue, fixée
  // par l'étage) — la campagne se joue aux stats des entités, pas en relatif au joueur.
  function pveLevel(worldIndex, floorIndex) {
    let base;
    if (floorIndex <= 2) base = 1 + floorIndex;             // 1..3
    else if (floorIndex <= 5) base = 5 + (floorIndex - 3) * 2; // 5,7,9
    else if (floorIndex <= 8) base = 10 + (floorIndex - 6) * 4; // 10,14,18
    else base = 25;                                          // boss
    return base + worldIndex * 3;
  }
  function pveRarity(worldIndex, floorIndex) {
    if (WORLDS[worldIndex].type === "MIX") {
      return floorIndex === BOSS_FLOOR ? "Legendary" : (Math.random() < 0.5 ? "Epic" : "Legendary");
    }
    const r = Math.random();
    if (floorIndex === 0) return "Common"; // étage 1 = 100% Common (tutorial)
    if (floorIndex === BOSS_FLOOR) return r < 0.5 ? "Epic" : "Legendary";
    if (floorIndex <= 2) return r < 0.7 ? "Common" : "Rare";
    if (floorIndex <= 5) return r < 0.5 ? "Rare" : "Epic";
    return r < 0.6 ? "Epic" : "Legendary";
  }
  // Puissance ABSOLUE de l'étage (multiplicateur vs le template brut), pilotée par
  // (monde, étage) UNIQUEMENT — plus aucune référence à l'équipe du joueur. La campagne
  // « se joue aux stats » : monter ses bêtes / fusionner / reroll change réellement l'issue,
  // et un étage peut murer une équipe trop faible. Courbe quadratique : douce à l'ouverture
  // (un starter Common passe les 2-3 premiers étages), raide en fin de monde, +scaling/monde.
  const PVE_BOSS_MULT = 1.12;
  function pveAbsPower(worldIndex, floorIndex) {
    // Les trois premiers étages terminent le guide (une seule entité niv. 3 suffit).
    if (worldIndex === 0 && floorIndex === 2) return 0.85;
    return 0.72 + 0.08 * floorIndex + 0.018 * floorIndex * floorIndex + 0.40 * worldIndex;
  }
  function generatePvEBeast(worldIndex, floorIndex, slot) {
    const world = WORLDS[worldIndex];
    const formation = blockEncounter(worldIndex, floorIndex);
    const type = formation ? formation[slot] : world.type === "MIX" ? pick(ALL_ENEMY_TYPES) : world.type;
    const isBoss = floorIndex === BOSS_FLOOR && slot === 1;
    const level = pveLevel(worldIndex, floorIndex);
    const rarity = pveRarity(worldIndex, floorIndex);        // rareté/niveau = affichage cosmétique
    const variant = (floorIndex % 3) + 1;                    // 1, 2 ou 3
    const templateName = TYPE_LABEL[type] + "-" + variant;   // ex "Block-1"
    const tpl = TEMPLATES[templateName];

    let scale = pveAbsPower(worldIndex, floorIndex);
    if (isBoss) scale *= PVE_BOSS_MULT;                      // l'unité boss frappe un cran au-dessus
    scale *= 0.92 + Math.random() * 0.16;                   // variance ±8 % (casse les timeouts déterministes)
    // Puissance EFFECTIVE = template × scale ; eff() ré-applique levelMult(level) pour
    // l'affichage du niveau, on neutralise donc ce facteur ici.
    const lm = levelMult(level);
    const b = mintBeast(templateName, rarity);
    b.level = level;
    b.xp = 0;
    for (const k of ["hp", "atk", "def", "spd", "mag"]) {
      b["base_" + k] = Math.max(1, Math.floor(tpl[k] * scale / lm));
    }
    b.name = TYPE_LABEL[type];
    b.is_boss = isBoss;
    return b;
  }
  // Renvoie une ÉQUIPE de 3 ennemis pour un (monde, étage). Puissance absolue,
  // aucune référence à l'équipe du joueur.

  // ============================================================
  //  Contraintes d'étage — MIROIR CLIENT de campaign-mods.js (serveur).
  //  Le serveur APPLIQUE les contraintes au combat ; le client ne fait
  //  qu'afficher. Toute divergence ferait afficher une contrainte que le
  //  serveur n'applique pas — mêmes ids, mêmes effets, mêmes sorties hash32.
  //  PUR : ni Math.random(), ni horloge, ni I/O.
  // ============================================================
  // FNV-1a 32 bits — copie bit à bit de mutators.js (serveur) : le tirage
  // doit rester identique pour toujours.
  function hash32(s) {
    let h = 0x811c9dc5;
    const str = String(s);
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h >>> 0;
  }

  // `kind` pilote la couleur du chip côté UI : "stat" (shift symétrique,
  // les deux camps) vs "restrict" (équipement/talent interdit).
  const CONSTRAINTS = {
    surchauffe:   { id: "surchauffe",   kind: "stat", effects: { spd: 1.30, def: 0.85 } },
    blindage:     { id: "blindage",     kind: "stat", effects: { def: 1.35, spd: 0.85 } },
    decharge:     { id: "decharge",     kind: "stat", effects: { atk: 1.30, hp: 0.80 } },
    masse:        { id: "masse",        kind: "stat", effects: { hp: 1.40, atk: 0.85 } },
    resonance:    { id: "resonance",    kind: "stat", effects: { mag: 1.40, atk: 0.85 } },
    critique:     { id: "critique",     kind: "stat", effects: { crit: 0.18 } },
    sans_relique: { id: "sans_relique", kind: "restrict" },
    sans_core:    { id: "sans_core",    kind: "restrict" },
    sans_talent:  { id: "sans_talent",  kind: "restrict" },
  };
  const CONSTRAINT_STAT = ["surchauffe", "blindage", "decharge", "masse", "resonance", "critique"];
  const CONSTRAINT_RESTRICT = ["sans_relique", "sans_core", "sans_talent"];

  // Affectation déterministe par (monde, étage). Étage 1 : aucune contrainte
  // (tutorial). Boss : toujours un stat-shift (jamais de restriction — le
  // boss se gagne avec l'équipement). 25 % de restrictions sur les étages 2-9.
  function floorConstraint(w, f) {
    if (f === 0) return null;
    if (f === BOSS_FLOOR) return CONSTRAINTS[CONSTRAINT_STAT[hash32(`${w}-9`) % 6]];
    const r = hash32(`${w}-${f}`) % 100;
    if (r < 25) return CONSTRAINTS[CONSTRAINT_RESTRICT[r % 3]];
    return CONSTRAINTS[CONSTRAINT_STAT[r % 6]];
  }

  // Titres de campagne : fonction PURE de la progression imbriquée
  // ({ [w]: { stars: number[] } }). Rien à persister — un monde à 30/30 vaut
  // son titre, tous les mondes à 100 % valent en plus le titre Légende.
  function deriveCampaignTitles(progress) {
    const titles = [];
    WORLDS.forEach((_, i) => {
      const wp = progress && progress[i];
      const total = wp ? wp.stars.reduce((a, b) => a + b, 0) : 0;
      if (total === STARS_PER_WORLD) titles.push("CAMP_W" + (i + 1) + "_TITLE");
    });
    if (titles.length === WORLDS.length) titles.push("CAMP_LEGEND_TITLE");
    return titles;
  }

  // ============================================================
  //  Défi hebdo — TOUS les étages clear — MIROIR CLIENT de campaign.js
  //  (serveur). Le serveur tranche le re-clear (cooldown, récompense
  //  créditée) ; le client ne fait qu'AFFICHER « dispo » / « reviens dans
  //  X ». Mêmes constantes, mêmes conditions, sinon on annonce « dispo » là
  //  où le serveur refuse. PUR : `now` passé en paramètre, aucune horloge
  //  interne.
  //  - progress / weekly sont la forme PLATE servie par le serveur
  //    ({ "w-f": stars } / { "w-f": lastClearMs }).
  //  - Un étage f est « défi hebdo » ssi progress["w-f"] > 0 (déjà clear).
  //  - Cooldown 7 j PAR étage (clé "w-f").
  // ============================================================
  const WEEKLY_COOLDOWN_MS = 7 * 24 * 3600 * 1000;
  // Aperçu de récompense (le serveur fait foi sur le montant crédité) :
  // boss = 50 % du locked FA du boss + 1 ticket Argent, jamais d'Or.
  const WEEKLY_REWARD = { faRatio: 0.5, silver: 1, gold: 0 };
  function floorWeeklyState(progress, weekly, w, f, now) {
    const key = w + "-" + f;
    const cleared = Number((progress || {})[key] || 0) > 0;
    if (!cleared) return { cleared: false, available: false, remainingMs: 0 };
    const last = Number((weekly || {})[key] || 0);
    const elapsed = now - last;
    return {
      cleared: true,
      available: elapsed >= WEEKLY_COOLDOWN_MS,
      remainingMs: Math.max(0, WEEKLY_COOLDOWN_MS - elapsed),
    };
  }
  // Rétro-compat : ancien point d'entrée limité au boss.
  function bossWeeklyState(progress, weekly, w, now) {
    return floorWeeklyState(progress, weekly, w, BOSS_FLOOR, now);
  }
  // Aperçu PUR de la récompense du re-clear hebdo (miroir serveur) :
  //  - boss (f = BOSS_FLOOR) : 50 % du locked FA (116 → 58) + 1 Argent,
  //    difficulté power-scalée → hint « proportionnel à ton équipe ».
  //  - non-boss : miette floor((12 + 4f) / 4) FA (3..11), pas de ticket,
  //    difficulté fixe → pas de hint.
  function weeklyRewardPreview(w, f) {
    if (f === BOSS_FLOOR) {
      return { fa: Math.floor(campReward(BOSS_FLOOR, true) * WEEKLY_REWARD.faRatio), silver: WEEKLY_REWARD.silver, hint: true };
    }
    return { fa: Math.floor((12 + 4 * f) / 4), silver: 0, hint: false };
  }

  window.FA_DATA = {
    RARITY_ORDER, RARITY_LIST, RARITY_COLORS, RARITY_UPGRADE, MINT_ODDS,
    RANK_LIST, RANK_FACTOR, RANK_ODDS, RANK_COLORS, rollRank, artFor, fusionArtKey, fusionParentName, FUSION_ART_TYPES,
    RELICS, RELIC_KEYS, RELIC_RARITY_MULT, relicEffect, relicStatDelta,
    RELIC_FUSE_COSTS, RELIC_UPGRADE_COSTS, RELIC_BUYBACK, DISENCHANT_FEE, CORE_FUSE_COSTS, CORE_BUYBACK,
    CORES, CORE_KEYS, CORE_RARITY_MULT, isRelicItem, isCoreItem,
    PRESET_COLORS, TYPE_TO_PRESET, TYPE_LABEL, ART,
    TYPE_ADVANTAGE, getTypeMultiplier,
    TEMPLATES, TEMPLATE_KEYS, TEMPLATES_BY_TYPE,
    ECON, FORGE, BOOSTS,
    rand, pick, rng, setRng, getRng, levelMult, rarityVariance, newId,
    eff, maxHp, fmtStat, mintBeast, starterRoster, xpToNext, rarityXpQuote, rarityXpActive, PREVIEW_SPECIALIZE_LIMIT, specializeQuote, specializeStats, PREVIEW_RANK_DONORS, PREVIEW_RANK_PAY, PREVIEW_RARITY_XP_FA_PER_1000: RARITY_XP_FA_PER_1000, displayName,
    avgRarity, avgLevel,
    // PvE Campaign
    WORLDS, FLOORS_PER_WORLD, BOSS_FLOOR, STARS_PER_WORLD,
    campReward, blockEncounter,
    deriveCampaignTitles,
    CONSTRAINTS, floorConstraint, hash32,
    WEEKLY_COOLDOWN_MS, WEEKLY_REWARD, floorWeeklyState, bossWeeklyState, weeklyRewardPreview,
  };
})();

// Définitions de démonstration du projet Design ; jamais utilisées pour attribuer une récompense.
window.FA_DATA.QUEST_PREVIEW = {
    daily: [
      { id: "wins", target: 20, reward: 40 },
      { id: "paid", target: 50, reward: 75 },
      { id: "chat", target: 1, reward: 10 },
    ],
    weekly: [
      { id: "w_pvp", target: 5, reward: 80 },
      { id: "w_tower", target: 5, reward: 100 },
      { id: "w_fosse", target: 150, reward: 70 },
    ],
    discovery: [
      { id: "d_win", target: 1, reward: 50 },
      { id: "d_paid", target: 1, reward: 75 },
      { id: "d_level", target: 3, reward: 100 },
      { id: "d_camp", target: 3, reward: 125 },
      { id: "d_tower", target: 1, reward: 150 },
      { id: "d_pvp", target: 1, reward: 175 },
    ],
  };
