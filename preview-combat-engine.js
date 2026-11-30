/* Généré par tools/local-game/build-preview-combat.cjs.
 * engine.node.js SHA-256 cc2cb08c9178726ab76260b0697cf9642776c4b2439f8ad1ee104b6c35a47c90
 * totem.js SHA-256 ddb75347ee19b5af90dfa8e05eb88bd7a334540d8aff985be4caa654c8d940fb
 */
(function(){ if (!window.FA_LOCAL_PREVIEW) return;
/* ============================================================
   FRACTAL ARENA — Combat engine (auto, faithful)
   Produces a timed event stream the UI replays.
   ============================================================ */
(function () {
  "use strict";
  const D = window.FA_DATA;
// Multiplicateur de stats pour une unité, selon l'Aura du Totem.
// Même type que le Totem → global + amp ; autre type → global seul.
function auraUnitMultiplier(unitType, totemType, aura) {
  if (!aura) return 1;
  const sameType = totemType && unitType === totemType;
  return 1 + (aura.globalBuff || 0) + (sameType ? aura.ampSameType || 0 : 0);
}

// Construit les opts moteur depuis un état totem. null si dormant (pas d'Aura).

// ----- Signature T5 (consommée par le moteur de combat, Plan 3) -----
// Toutes pures. `sig` = { kind, value } de T5_SIGNATURE, ou null/undefined.

const SIG_LOWHP_THRESHOLD = 0.5; // MINING : sous 50% PV (calibrable)

// NETWORK : +SPD, appliqué au setup comme un bump de stat.
function sigSpdMult(sig) {
  return sig && sig.kind === "spd" ? 1 + sig.value : 1;
}
// HASH : bonus de chance de crit au round 1.
function sigCritBonus(sig, round) {
  return sig && sig.kind === "crit_round1" && round === 1 ? sig.value : 0;
}
// MINING (PV bas) / GENESIS (special) : multiplicateur de dégâts sortants.
function sigOutgoingMult(sig, ctx) {
  if (!sig || !ctx) return 1;
  if (sig.kind === "lowhp_damage" && ctx.hpFrac < SIG_LOWHP_THRESHOLD) return 1 + sig.value;
  if (sig.kind === "special_damage" && ctx.special) return 1 + sig.value;
  return 1;
}
// LEDGER : réduction des dégâts subis (l'unité est cible).
function sigIncomingMult(sig) {
  return sig && sig.kind === "damage_reduction" ? 1 - sig.value : 1;
}
// BLOCK : taux de vol de vie augmenté.
function sigLifestealRate(base, sig) {
  return sig && sig.kind === "lifesteal" ? base + sig.value : base;
}

// Partie PURE de la dérivation (testable). Prend les données brutes déjà lues.
  const ROUND_CAP = 22;
  const CRIT_CHANCE = 0.12;
  const CRIT_MULT = 1.6;
  const SPECIAL_MISS = 0.4;
  const RAGE_PER_ROUND = 0.16;
  // Synergies de composition (buffs de setup, gated formation) — voir spec 2026-06-28.
  const SYN_AFFINITY = 0.08;  // 3 même type
  const SYN_SPECTRE  = 0.04;  // 3 types distincts
  const SYN_DUO      = 0.05;  // exactement 2 même type (la paire)
  const SYN_CASTE    = 0.04;  // 3 même rareté (cumulable)
  const SYN_CAP      = 1.12;  // plafond global du multiplicateur de compo
  // Pondération de ciblage par position (formation ON) : Avant / Milieu / Arrière.
  const POS_WEIGHT = [3, 1.5, 1];
  const IDEAL_TARGET_BIAS = 2; // biais ×2 sur la cible idéale du preset
  const DEFENDER_EDGE = 0.14; // avantage « terrain » du défenseur en PvP : +PV +DEF (gated opts.defenderEdge) — calibré 2026-06-29 (counter-pick edge ~73% vs ~87% sans edge)

  // Postures pré-combat (parti-pris de setup, gated opts.posture/posture2) — voir spec 2026-06-30.
  // Sidegrades (bonus + malus) : pas de power creep, triangle de contres émergent.
  // crit = bonus additif de CHANCE de crit ; idealBias = biais de ciblage sur la cible idéale.
  const POSTURE = {
    equilibre: { atk: 1,    def: 1,    spd: 1,    hp: 1,    crit: 0,    idealBias: null },
    assaut:    { atk: 1.07, def: 0.88, spd: 1.10, hp: 1,    crit: 0,    idealBias: null },
    rempart:   { atk: 1,    def: 1.14, spd: 0.90, hp: 1.10, crit: 0,    idealBias: null },
    tactique:  { atk: 0.94, def: 1,    spd: 1,    hp: 1,    crit: 0.06, idealBias: 3 },
  };
  const DEFAULT_POSTURE = "equilibre";
  function normalizePosture(key) {
    return (typeof key === "string" && POSTURE[key]) ? key : DEFAULT_POSTURE;
  }
  function postureMultipliers(key) { return { ...POSTURE[normalizePosture(key)] }; } // copie : protège la table interne

  // Tirage « roulette » pondéré : retourne l'élément choisi (items[0] en repli).
  function weightedPick(items, weightFn) {
    const weights = items.map(weightFn);
    let r = D.rng() * weights.reduce((s, w) => s + w, 0);
    for (let i = 0; i < items.length; i++) { r -= weights[i]; if (r <= 0) return items[i]; }
    return items[0];
  }

  function eff(b, k) { return Math.floor(b["base_" + k] * (1 + 0.03 * (b.level - 1))); }

  // ---- live combatant from a beast ----
  function toUnit(beast, side, idx) {
    return {
      ref: beast, side, idx,
      name: D.displayName(beast),
      type: beast.type,
      preset: beast.preset,
      rarity: beast.rarity,
      image_key: beast.image_key,
      level: beast.level,
      maxHp: eff(beast, "hp"),
      hp: eff(beast, "hp"),
      atk: eff(beast, "atk"),
      def: eff(beast, "def"),
      spd: eff(beast, "spd"),
      mag: eff(beast, "mag"),
      alive: true,
      tl: [],     // talents résolus de l'unité (Talents par palier) ; [] si aucun
      _ts: null,  // état runtime des talents (stacks, buffs, bases…), voir talAttach
    };
  }
  function alive(team) { return team.filter((u) => u.alive); }

  function snapshot(p1, p2) {
    return {
      p1: p1.map((u) => ({ hp: u.hp, maxHp: u.maxHp, alive: u.alive })),
      p2: p2.map((u) => ({ hp: u.hp, maxHp: u.maxHp, alive: u.alive })),
    };
  }

  // ---- targeting ----
  // Cible « idéale » déterministe du preset (ou null pour le preset par défaut).
  function presetIdealTarget(unit, live) {
    const byMax = (k) => live.reduce((a, b) => (b[k] > a[k] ? b : a));
    const byMinHp = () => live.reduce((a, b) => (b.hp < a.hp ? b : a));
    switch (unit.preset) {
      case "aggressive": return byMax("maxHp");
      case "berserker": return byMax("maxHp");
      case "controller": return byMax("spd");
      case "sniper": return byMax("mag");
      case "tactician": return byMinHp();
      case "lifesteal": return byMinHp();
      default: return null;
    }
  }
  function defaultWeightedTarget(live) {
    return weightedPick(live, (u) => 1 + (1 - u.hp / u.maxHp) * 2);
  }
  function posWeight(idx) { return POS_WEIGHT[idx] != null ? POS_WEIGHT[idx] : 1; }
  // Provocation : biaise le ciblage adverse vers le porteur (formation ON uniquement,
  // comme tout le ciblage positionnel). Le bias ne scale PAS avec la rareté (équilibre).
  function tauntWeight(u) {
    if (!u.tl || !u.tl.length) return 1;
    let w = 1;
    for (const t of tal(u, "taunt")) w *= t.p.bias;
    return w;
  }

  function chooseTarget(unit, oppTeam, formationOn) {
    const live = alive(oppTeam);
    if (!live.length) return null;
    // finish rule (conservée dans les deux modes) : toute cible <32% PV → on finit la plus basse
    const wounded = live.filter((u) => u.hp / u.maxHp < 0.32);
    if (wounded.length) {
      return wounded.reduce((a, b) => (b.hp < a.hp ? b : a));
    }
    if (!formationOn) {
      // comportement historique (Fosse) : preset déterministe / aléatoire pondéré
      const ideal = presetIdealTarget(unit, live);
      return ideal || defaultWeightedTarget(live);
    }
    // formation ON : pondération position × biais de preset (×2, ou idealBias de la posture)
    // × Provocation (taunt), qui ne s'applique qu'en mode formation comme le reste du ciblage positionnel.
    const ideal = presetIdealTarget(unit, live);
    const bias = unit.idealBias || IDEAL_TARGET_BIAS;
    return weightedPick(live, (u) => posWeight(u.idx) * (u === ideal ? bias : 1) * tauntWeight(u));
  }
  function useSpecial(unit, target) {
    switch (unit.preset) {
      case "aggressive": case "controller": case "sniper": return true;
      case "berserker": case "lifesteal": return false;
      case "tactician": {
        const md = unit.mag * 1.5 - target.def * 0.5;
        const ad = unit.atk - target.def * 0.5;
        return md > ad;
      }
      default: return false;
    }
  }
  function mostWoundedAlly(unit, myTeam) {
    const live = alive(myTeam);
    let best = null, bestR = 2;
    for (const u of live) {
      const r = u.hp / u.maxHp;
      if (r < bestR) { bestR = r; best = u; }
    }
    return best && best.hp < best.maxHp ? best : (live.find((u) => u !== unit) || unit);
  }

  // ---- synergies de composition (buffs de setup, gated par opts.formation) ----
  function computeSynergies(team) {
    const mult = [1, 1, 1];
    if (!Array.isArray(team) || team.length !== 3) return mult;
    const types = team.map((b) => b && b.type);
    const rarities = team.map((b) => b && b.rarity);
    const distinctTypes = types.every(Boolean) ? new Set(types).size : 0;
    if (distinctTypes === 1) {
      for (let i = 0; i < 3; i++) mult[i] += SYN_AFFINITY;            // Affinité
    } else if (distinctTypes === 3) {
      for (let i = 0; i < 3; i++) mult[i] += SYN_SPECTRE;             // Spectre
    } else {
      const counts = {};
      types.forEach((t) => { counts[t] = (counts[t] || 0) + 1; });
      for (let i = 0; i < 3; i++) if (counts[types[i]] === 2) mult[i] += SYN_DUO; // Duo (paire)
    }
    if (new Set(rarities).size === 1 && rarities[0]) {
      for (let i = 0; i < 3; i++) mult[i] += SYN_CASTE;              // Caste
    }
    for (let i = 0; i < 3; i++) mult[i] = Math.min(mult[i], SYN_CAP); // plafond
    return mult;
  }

  // ---- postures pré-combat (buffs/malus de setup, gated par opts.posture/posture2) ----
  function applyPosture(units, key) {
    const p = POSTURE[normalizePosture(key)];
    for (const u of units) {
      if (p.hp !== 1)  { u.maxHp = Math.max(1, Math.round(u.maxHp * p.hp)); u.hp = u.maxHp; }
      if (p.atk !== 1) u.atk = Math.max(1, Math.round(u.atk * p.atk));
      if (p.def !== 1) u.def = Math.max(0, Math.round(u.def * p.def));
      if (p.spd !== 1) u.spd = Math.max(1, Math.round(u.spd * p.spd));
      if (p.crit)      u.critBonus = (u.critBonus || 0) + p.crit;
      if (p.idealBias) u.idealBias = p.idealBias;
    }
  }

  // ---- reliques (équipement, gated par opts.relics/relics2) ----
  function applyRelics(units, effects) {
    if (!Array.isArray(effects)) return;
    for (let i = 0; i < units.length; i++) {
      const e = effects[i]; if (!e) continue;
      const u = units[i]; if (!u) continue;
      const b = e.bonus;
      switch (e.stat) {
        case "atk": u.atk = Math.max(1, Math.round(u.atk * (1 + b))); break;
        case "def": u.def = Math.max(0, Math.round(u.def * (1 + b))); break;
        case "spd": u.spd = Math.max(1, Math.round(u.spd * (1 + b))); break;
        case "mag": u.mag = Math.max(1, Math.round(u.mag * (1 + b))); break;
        case "hp":  u.maxHp = Math.max(1, Math.round(u.maxHp * (1 + b))); u.hp = u.maxHp; break;
        case "all":
          u.atk = Math.max(1, Math.round(u.atk * (1 + b)));
          u.def = Math.max(0, Math.round(u.def * (1 + b)));
          u.spd = Math.max(1, Math.round(u.spd * (1 + b)));
          u.mag = Math.max(1, Math.round(u.mag * (1 + b)));
          u.maxHp = Math.max(1, Math.round(u.maxHp * (1 + b))); u.hp = u.maxHp; break;
        case "crit": u.critBonus = (u.critBonus || 0) + b; break;
        case "dmgTaken": u.dmgTakenMult = (u.dmgTakenMult || 1) * (1 - b); break;
      }
    }
  }

  // ---- Cores (équipement, slot effet — gated opts.cores/cores2 ; jamais la Fosse) ----
  // Consomme le format de resolveTeamCores (data.node.js) : array parallèle à l'équipe,
  // entrée = { id, trigger, effect } ou null. Zéro tirage ajouté et zéro event
  // sans porteur : sans core, l'event stream reste byte-identique (invariant Fosse).
  function coreAttach(units, resolved) {
    if (!Array.isArray(resolved)) return;
    for (let i = 0; i < units.length; i++) {
      const c = resolved[i]; if (!c || !c.id) continue;
      const u = units[i]; if (!u) continue;
      u.core = c.id;
      u.coreFx = c.effect || {};
      u.coreState = {};
      // Overclock Core (passif) : l'ordre SPD desc garantit déjà « agit avant un
      // adversaire strictement plus lent » ; le core étend la garantie aux égalités
      // de SPD (gagne le tiebreak, sans jamais doubler une unité plus rapide).
      if (u.coreFx.priority) u.corePriority = true;
    }
  }
  // Boost DURABLE d'une stat par un core (Fury/Last Stand) : écrit la stat effective
  // ET la base talents si présente — talRecompute recalcule depuis _ts.baseX, un boost
  // posé seulement sur la stat serait écrasé en silence au prochain recalcul.
  const CORE_STAT_FLOOR = { atk: 1, def: 0, spd: 1, mag: 1 };
  function coreStatMult(u, stat, mult) {
    u[stat] = Math.max(CORE_STAT_FLOOR[stat], Math.round(u[stat] * mult));
    if (u._ts) {
      const bk = TAL_BASE_KEY[stat];
      if (bk && u._ts[bk] != null) u._ts[bk] = Math.max(CORE_STAT_FLOOR[stat], Math.round(u._ts[bk] * mult));
    }
  }

  // ---- Mutateurs de la Tour (gated opts.mutators ; jamais la Fosse/PvP/Campagne) ----
  // SYMÉTRIQUE : le même objet d'effets est appliqué aux deux camps par runBattle.
  // Forme attendue (mutators.js#mutatorEffects) :
  //   { stats: {hp,atk,def,spd,mag}, crit: number, typeMods: {TYPE: mult} }
  // Planchers et arrondis identiques à applyPosture — toute divergence ferait
  // dériver les stats entre deux chemins qui doivent rester comparables.
  function applyMutators(units, m) {
    if (!m || !m.stats) return;
    for (const u of units) {
      // Piège : `|| 1` confond "pas de mod pour ce type" et "mod == 0" — un futur
      // mutateur à multiplicateur nul (annulation totale d'un type) serait donc
      // silencieusement ramené à "aucun effet". Inoffensif tant qu'aucun mod ne vaut 0.
      const t = (m.typeMods && m.typeMods[u.type]) || 1;
      const hp = m.stats.hp * t;
      const atk = m.stats.atk * t;
      const def = m.stats.def * t;
      const spd = m.stats.spd * t;
      const mag = m.stats.mag * t;
      if (hp !== 1)  { u.maxHp = Math.max(1, Math.round(u.maxHp * hp)); u.hp = u.maxHp; }
      if (atk !== 1) u.atk = Math.max(1, Math.round(u.atk * atk));
      if (def !== 1) u.def = Math.max(0, Math.round(u.def * def));
      if (spd !== 1) u.spd = Math.max(1, Math.round(u.spd * spd));
      if (mag !== 1) u.mag = Math.max(1, Math.round(u.mag * mag));
      if (m.crit)    u.critBonus = (u.critBonus || 0) + m.crit;
    }
  }

  // ---- Talents par palier : couche runtime moteur ----
  // Consomme opts.talents/talents2 (format de resolveTeamTalents, talents.js) :
  // array parallèle à l'équipe, entrée = array de {id, kind, hook, p, m} ou null.
  // Le moteur ne voit JAMAIS d'IDs bruts (résolus en amont) ; PvE/PvP uniquement,
  // jamais la Fosse (fight.js n'appelle runBattle qu'avec les opts existants).
  // INVARIANT : ne jamais muter t.p (référence partagée au catalogue global
  // talents-data.js) — tout état runtime va dans u._ts.

  // Attache les talents résolus à chaque unité + initialise l'état runtime,
  // en capturant les bases APRÈS aura/synergies/posture/reliques (fin de setup).
  function talAttach(units, resolved) {
    if (!Array.isArray(resolved)) return;
    for (let i = 0; i < units.length; i++) {
      const tl = resolved[i];
      if (!tl || !tl.length) continue;
      const u = units[i];
      u.tl = tl;
      u._ts = {
        baseAtk: u.atk, baseDef: u.def, baseSpd: u.spd, baseMag: u.mag,
        // Registre central de modificateurs de stats : nom → { stats:{atk?,def?,spd?,mag?}, until? }
        // (m = multiplicateur). Toute stat effective = baseX × Π mods[k].stats[stat] (talRecompute).
        // Ceci permet à plusieurs effets concurrents (Croissance/Apogée/Malédiction/Cadence/…) de
        // coexister sans s'écraser mutuellement round après round.
        mods: {},
        stacks: {},          // par kind : compteurs de stacks (croissance, cadence, corrosion subie…)
        critCount: 0,        // crits infligés (surcadence)
        hitPrevRound: false, hitThisRound: false, // focalisation
        killsThisRound: 0,
        extraActionRound: 0, // chaîne (cap 1/round)
        reviveUsed: false, lethalUsed: false, debuffImmuneUsed: false, debuffImmune: false,
        firstHitDone: false, // surchauffe
        lastAttackerType: null, // adaptation
      };
    }
  }
  // Talents de l'unité pour un kind donné (array vide si aucun talent ou aucun match).
  function tal(u, kind) {
    if (!u.tl || !u.tl.length) return [];
    return u.tl.filter((t) => t.kind === kind);
  }
  // Magnitude scalée par la rareté du porteur : part bonus × m (m vient du résolveur).
  function tv(t, base) { return base * t.m; }

  // Recalcule atk/def/spd/mag d'une unité depuis ses bases figées à l'attache
  // (ts.baseX, post aura/synergies/posture/reliques) × le produit de TOUS les
  // mods actifs de son registre (ts.mods). Ne touche jamais maxHp/hp (les
  // régénérations sont des écritures directes sur hp, hors registre).
  const TAL_FLOORS = { atk: 1, def: 0, spd: 1, mag: 1 };
  const TAL_BASE_KEY = { atk: "baseAtk", def: "baseDef", spd: "baseSpd", mag: "baseMag" };
  function talRecompute(u) {
    const ts = u._ts;
    for (const stat of ["atk", "def", "spd", "mag"]) {
      let mult = 1;
      for (const k in ts.mods) {
        const s = ts.mods[k].stats;
        if (s && s[stat] != null) mult *= s[stat];
      }
      u[stat] = Math.max(TAL_FLOORS[stat], Math.round(ts[TAL_BASE_KEY[stat]] * mult));
    }
  }

  // Setup : talents à effet immédiat (avant le round 1).
  function talSetup(units, opp) {
    for (const u of units) {
      for (const t of tal(u, "opener_spd_decay")) {
        // Célérité : +start% SPD, décroît de decay%/round (mod mis à jour à talRoundStart).
        u._ts.celerite = { start: tv(t, t.p.start), decay: t.p.decay };
        u._ts.mods.celerite = { stats: { spd: 1 + u._ts.celerite.start } };
        talRecompute(u);
      }
      for (const t of tal(u, "curse_strongest")) {
        // Malédiction : le plus fort (ATK) adverse perd mult% ATK tout le combat, posé comme
        // mod PERMANENT sur la CIBLE. Une cible sans talents propres (pas de _ts) doit quand
        // même pouvoir PORTER un mod infligé par l'adversaire → on lui crée un _ts minimal.
        const live = opp.filter((x) => x.alive);
        if (!live.length) continue;
        const strongest = live.reduce((a, b) => (b.atk > a.atk ? b : a));
        if (!strongest._ts) {
          if (!strongest.tl) strongest.tl = [];
          strongest._ts = {
            baseAtk: strongest.atk, baseDef: strongest.def, baseSpd: strongest.spd, baseMag: strongest.mag,
            mods: {}, stacks: {}, critCount: 0,
            hitPrevRound: false, hitThisRound: false, killsThisRound: 0,
            extraActionRound: 0, reviveUsed: false, lethalUsed: false, debuffImmuneUsed: false, debuffImmune: false,
            firstHitDone: false, lastAttackerType: null,
          };
        }
        strongest._ts.mods.malediction = { stats: { atk: 1 - tv(t, t.p.mult) } };
        talRecompute(strongest);
      }
      // first_hit_crit (Surchauffe) : flag lu au calcul de dégâts (Task 6).
    }
  }

  // Début de round : stacks, régén, décroissances, expirations — UN talRecompute par unité
  // qui a un état runtime (registre de mods), pas de recalcul destructif direct sur les stats.
  function talRoundStart(p1, p2, round, events, snapFn) {
    for (const u of p1.concat(p2)) {
      if (!u.alive || !u._ts) continue;
      const ts = u._ts;
      // Purge des mods expirés (until = dernier round d'effet inclus).
      for (const k in ts.mods) {
        if (ts.mods[k].until != null && round > ts.mods[k].until) delete ts.mods[k];
      }
      // Insaisissable : expiration de l'esquive (dodgeUntil = dernier round d'effet inclus).
      if (ts.dodgeUntil && round > ts.dodgeUntil) { ts.dodgeChance = 0; ts.dodgeUntil = 0; }
      // Croissance : +per%/round toutes stats, cap — pose/actualise un mod (jamais de
      // recalcul destructif qui écraserait Apogée/Malédiction posés par ailleurs).
      for (const t of tal(u, "round_stack_all")) {
        const per = tv(t, t.p.per), cap = tv(t, t.p.cap);
        ts.stacks.croissance = Math.min((ts.stacks.croissance || 0) + per, cap);
        const m = 1 + ts.stacks.croissance;
        ts.mods.croissance = { stats: { atk: m, def: m, spd: m, mag: m } };
      }
      // Apogée : après le round N, +mult% toutes stats — mod PERMANENT posé une seule fois
      // (persiste ensuite à chaque talRecompute, y compris si Croissance continue d'empiler).
      for (const t of tal(u, "late_all_stats")) {
        if (round > t.p.afterRound && !ts.apogeeOn) {
          ts.apogeeOn = true;
          const m = 1 + tv(t, t.p.mult);
          ts.mods.apogee = { stats: { atk: m, def: m, spd: m, mag: m } };
        }
      }
      // Célérité : décroissance de l'ouverture (jamais sous la SPD de base) — mod retiré à 0.
      if (ts.celerite) {
        const cur = Math.max(0, ts.celerite.start - ts.celerite.decay * (round - 1));
        if (cur <= 0) { ts.celerite = null; delete ts.mods.celerite; }
        else ts.mods.celerite = { stats: { spd: 1 + cur } };
      }
      // Recalcul unique des stats depuis les bases × tous les mods actifs du registre.
      talRecompute(u);
      // Régén : regen_below (Récupération below=1.01 → toujours ; Second souffle below=0.40).
      // Écriture directe sur hp — jamais via le registre de mods (talRecompute ne touche pas hp/maxHp).
      for (const t of tal(u, "regen_below")) {
        if (u.hp / u.maxHp < t.p.below && u.hp > 0) {
          const heal = Math.max(1, Math.round(u.maxHp * tv(t, t.p.frac)));
          u.hp = Math.min(u.maxHp, u.hp + heal);
          events.push({ t: "heal", side: u.side, idx: u.idx, name: u.name, heal, state: snapFn() });
        }
      }
      // Focalisation : mémorise puis reset le flag « touché au round précédent ».
      ts.hitPrevRound = ts.hitThisRound || false;
      ts.hitThisRound = false;
    }
  }

  // ---- Talents par palier : coups fatals (annulation de mort) ----
  // Appelé quand un coup amène les PV de la cible à 0, AVANT que target.alive
  // ne soit posé à false. hpBefore = PV de la cible juste AVANT ce coup (capturé
  // par l'appelant dans actOnce, car target.hp vaut déjà 0 à cet instant).
  // Ordre de priorité : anti_oneshot (permanent, sans flag) → survive_lethal_once
  // (1 PV, une fois) → revive_once (hpFrac%, une fois, event heal `revive:true`).
  // Retourne true si la mort est ANNULÉE.
  function talOnLethal(target, hpBefore, dmg, events, snapFn) {
    const ts = target._ts;
    for (const t of tal(target, "anti_oneshot")) {
      const before = hpBefore / target.maxHp;
      if (before > t.p.above) { target.hp = 1; return true; } // pas de flag : anti one-shot permanent
    }
    for (const t of tal(target, "survive_lethal_once")) {
      if (!ts.lethalUsed) { ts.lethalUsed = true; target.hp = 1; return true; }
    }
    for (const t of tal(target, "revive_once")) {
      if (!ts.reviveUsed) {
        ts.reviveUsed = true;
        target.hp = Math.max(1, Math.round(target.maxHp * tv(t, t.p.hpFrac)));
        events.push({ t: "heal", side: target.side, idx: target.idx, name: target.name,
          heal: target.hp, revive: true, state: snapFn() });
        return true;
      }
    }
    return false;
  }

  // ---- Talents par palier : modificateurs de dégâts conditionnels (dmgmod) ----
  // Multiplicateurs TRANSITOIRES calculés au moment du coup (lecture seule) :
  // aucune écriture de stat durable ici, aucun mod posé dans u._ts.mods — le
  // seul état runtime touché est u._ts.resonanceUsedRound (Résonance).

  // Multiplicateur de dégâts SORTANTS de l'attaquant (talents dmgmod offensifs).
  function talOutMult(u, target, ctx) {
    if (!u.tl || !u.tl.length) return 1;
    let m = 1;
    for (const t of tal(u, "dmg_vs_low_hp")) {
      if (target.hp / target.maxHp < t.p.below) m *= 1 + tv(t, t.p.mult);
    }
    // Résonance : bonus sur la PREMIÈRE attaque de l'unité à chaque round multiple de n
    // (comparaison directe round courant vs dernier round consommé — pas de reset séparé
    // nécessaire, plus simple que la variante du brief).
    for (const t of tal(u, "every_n_rounds_dmg")) {
      if (ctx.round % t.p.n === 0 && u._ts.resonanceUsedRound !== ctx.round) {
        m *= 1 + tv(t, t.p.mult);
        u._ts.resonanceUsedRound = ctx.round;
      }
    }
    // Attrition : +per%/round écoulé depuis le round 1, cap dur ×2 (facteur additif ≤ 1.0).
    for (const t of tal(u, "dmg_out_per_round")) {
      m *= 1 + Math.min(tv(t, t.p.per) * (ctx.round - 1), 1.0);
    }
    return m;
  }
  // Multiplicateur de dégâts ENTRANTS de la cible (talents dmgmod défensifs).
  function talInMult(target, ctx) {
    if (!target.tl || !target.tl.length) return 1;
    let m = 1;
    for (const t of tal(target, "dmg_in_above_hp")) {
      if (target.hp / target.maxHp > t.p.above) m *= 1 - tv(t, t.p.reduce);
    }
    for (const t of tal(target, "dmg_in_early_rounds")) {
      if (ctx.round <= t.p.rounds) m *= 1 - tv(t, t.p.reduce);
    }
    // Adaptation : réduction si le dernier type qui l'a touchée attaque à nouveau.
    for (const t of tal(target, "def_vs_last_attacker_type")) {
      if (target._ts.lastAttackerType === ctx.attackerType) m *= 1 - tv(t, t.p.mult);
    }
    return Math.max(0.1, m);
  }
  // Multiplicateur de STAT conditionnel (lu à la volée dans la formule, jamais posé en mod).
  function talStatMult(u, stat, ctx) {
    if (!u.tl || !u.tl.length) return 1;
    let m = 1;
    const frac = u.hp / u.maxHp;
    for (const t of tal(u, "stat_when_self_hp")) {
      if (frac < t.p.below && t.p.stats[stat]) m *= 1 + tv(t, t.p.stats[stat]);
    }
    for (const t of tal(u, "mag_if_untouched")) {
      if (stat === "mag" && !u._ts.hitPrevRound) m *= 1 + tv(t, t.p.mult);
    }
    for (const t of tal(u, "atk_per_ally")) {
      if (stat === "atk") {
        const allies = ctx.myTeam.filter((x) => x.alive).length;
        m *= 1 + tv(t, t.p.per) * allies;
      }
    }
    return m;
  }
  // Bonus d'équipe : Point de rupture (un porteur vivant suffit à buffer tout le camp).
  function talTeamAtkMult(myTeam, oppTeam) {
    let m = 1;
    const oppFrac = oppTeam.reduce((s, x) => s + Math.max(0, x.hp) / x.maxHp, 0) / oppTeam.length;
    for (const ally of myTeam) {
      if (!ally.alive) continue;
      for (const t of tal(ally, "team_atk_enemy_low")) {
        if (oppFrac < t.p.below) m *= 1 + tv(t, t.p.mult);
      }
    }
    return m;
  }
  // Fraction de DEF ignorée (Faille : crits seulement, plafonné à 0.9).
  function talDefIgnoreFrac(u, crit) {
    if (!u.tl || !u.tl.length) return 0;
    let f = 0;
    for (const t of tal(u, "crit_ignore_def")) if (crit) f = Math.max(f, tv(t, t.p.frac));
    return Math.min(f, 0.9);
  }
  // Bonus de chance de crit conditionnel : Surchauffe (1er coup porté → +1.0 = crit
  // garanti tant que firstHitDone est faux) et Surcadence (+bonus après N crits infligés).
  function talCritBonus(u) {
    if (!u.tl || !u.tl.length) return 0;
    let b = 0;
    for (const t of tal(u, "first_hit_crit")) if (!u._ts.firstHitDone) b += 1.0;
    for (const t of tal(u, "crit_count_bonus")) if (u._ts.critCount > t.p.after) b += tv(t, t.p.bonus);
    return b;
  }

  // ---- full visual battle ----
  function runBattle(playerBeasts, enemyBeasts, opts) {
    const p1 = playerBeasts.map((b, i) => toUnit(b, "p1", i));
    const p2 = enemyBeasts.map((b, i) => toUnit(b, "p2", i));
    const formationOn = !!(opts && opts.formation);
    // Aura du Totem (PvE/PvP uniquement — l'appelant ne passe opts qu'hors arène de paris)
    if (opts && opts.aura) {
      const sig = opts.aura.signature;
      for (const u of p1) {
        const m = auraUnitMultiplier(u.type, opts.totemType, opts.aura);
        if (m !== 1) {
          u.maxHp = Math.max(1, Math.round(u.maxHp * m));
          u.hp = u.maxHp;
          u.atk = Math.max(1, Math.round(u.atk * m));
          u.def = Math.max(0, Math.round(u.def * m));
          u.spd = Math.max(1, Math.round(u.spd * m));
          u.mag = Math.max(1, Math.round(u.mag * m));
        }
        // Signature T5 : uniquement les unités du même type que le Totem.
        // Volontairement HORS du `if (m !== 1)` : une unité même-type sans
        // amplification d'aura doit quand même recevoir sa signature.
        if (sig && u.type === opts.totemType) {
          u.sig = sig;
          const sm = sigSpdMult(sig);
          if (sm !== 1) u.spd = Math.max(1, Math.round(u.spd * sm));
        }
      }
    }
    if (opts && opts.aura2) {
      const sig2 = opts.aura2.signature;
      for (const u of p2) {
        const m = auraUnitMultiplier(u.type, opts.totemType2, opts.aura2);
        if (m !== 1) {
          u.maxHp = Math.max(1, Math.round(u.maxHp * m));
          u.hp = u.maxHp;
          u.atk = Math.max(1, Math.round(u.atk * m));
          u.def = Math.max(0, Math.round(u.def * m));
          u.spd = Math.max(1, Math.round(u.spd * m));
          u.mag = Math.max(1, Math.round(u.mag * m));
        }
        if (sig2 && u.type === opts.totemType2) {
          u.sig = sig2;
          const sm = sigSpdMult(sig2);
          if (sm !== 1) u.spd = Math.max(1, Math.round(u.spd * sm));
        }
      }
    }
    // Synergies de composition (PvE/PvP uniquement, gated par opts.formation).
    if (formationOn) {
      const applySyn = (units, beasts) => {
        const syn = computeSynergies(beasts);
        for (let i = 0; i < units.length; i++) {
          const m = syn[i];
          if (m === 1) continue;
          const u = units[i];
          u.maxHp = Math.max(1, Math.round(u.maxHp * m));
          u.hp = u.maxHp;
          u.atk = Math.max(1, Math.round(u.atk * m));
          u.def = Math.max(0, Math.round(u.def * m));
          u.spd = Math.max(1, Math.round(u.spd * m));
          u.mag = Math.max(1, Math.round(u.mag * m));
        }
      };
      applySyn(p1, playerBeasts);
      // En PvE, le camp ennemi est généré mono-type (Affinité d'office) → ne pas
      // le buffer pour ne pas durcir silencieusement la courbe. PvP ne passe pas
      // ce flag → synergies symétriques sur les deux camps.
      if (opts.enemySynergies !== false) applySyn(p2, enemyBeasts);
    }
    // Avantage défenseur « terrain » (PvP uniquement, gated par opts.defenderEdge).
    // Le camp défenseur (p2) encaisse mieux le counter-pick : +PV +DEF, appliqué APRÈS
    // l'aura et les synergies. N'augmente PAS son offensive (ATK/SPD/MAG inchangés).
    if (opts && opts.defenderEdge) {
      const m = 1 + DEFENDER_EDGE;
      for (const u of p2) {
        u.maxHp = Math.max(1, Math.round(u.maxHp * m));
        u.hp = u.maxHp;
        u.def = Math.max(0, Math.round(u.def * m));
      }
    }
    // Postures pré-combat (PvE/PvP uniquement, gated opts.posture/posture2 ; jamais la Fosse).
    // Appliquées en DERNIER : multiplicatif sur aura + synergies + defenderEdge.
    if (opts && opts.posture) applyPosture(p1, opts.posture);
    if (opts && opts.posture2) applyPosture(p2, opts.posture2);
    // Reliques (équipement, PvE/PvP uniquement, gated opts.relics/relics2 ; jamais la Fosse).
    if (opts && opts.relics) applyRelics(p1, opts.relics);
    if (opts && opts.relics2) applyRelics(p2, opts.relics2);
    // Mutateurs de la Tour (gated opts.mutators ; jamais la Fosse/PvP/Campagne).
    // SYMÉTRIQUE : même objet d'effets sur les deux camps.
    // POSITION CRITIQUE — ce bloc doit rester ICI :
    //  · APRÈS les reliques : composition multiplicative avec l'équipement ;
    //  · AVANT talAttach : talAttach fige baseAtk/baseDef/baseSpd/baseMag et
    //    talRecompute recalcule tout depuis ces bases — un mutateur appliqué
    //    après serait écrasé au premier recalcul, en silence ;
    //  · AVANT p1StartHpFrac : l'attrition doit porter sur le maxHp final.
    if (opts && opts.mutators) {
      applyMutators(p1, opts.mutators);
      applyMutators(p2, opts.mutators);
    }
    // Cores (slot effet de l'équipement, PvE/PvP uniquement, gated opts.cores/cores2 ;
    // jamais la Fosse). L'attache ne modifie AUCUNE stat de setup (les effets sont
    // déclenchés en combat) — sa position n'interfère donc ni avec les mutateurs ni
    // avec les bases figées par talAttach.
    const coresOn = !!(opts && (opts.cores || opts.cores2));
    if (coresOn) {
      coreAttach(p1, opts.cores);
      coreAttach(p2, opts.cores2);
    }
    // Talents par palier (PvE/PvP uniquement, gated opts.talents/talents2 ;
    // jamais la Fosse). Résolus par talents.js — le moteur ne voit jamais d'IDs bruts.
    if (opts && (opts.talents || opts.talents2)) {
      talAttach(p1, opts.talents);
      talAttach(p2, opts.talents2);
      talSetup(p1, p2);
      talSetup(p2, p1);
    }
    // Tour infinie : PV de départ réduits (attrition entre étages). Gated —
    // absent = byte-identique (la Fosse ne le passe jamais). Plancher 1 PV.
    if (opts && Array.isArray(opts.p1StartHpFrac)) {
      p1.forEach((u, i) => {
        const f = opts.p1StartHpFrac[i];
        if (typeof f === "number" && f >= 0 && f < 1) u.hp = Math.max(1, Math.round(u.maxHp * f));
      });
    }
    // Arène V2 : la défense commence avec ses PV persistants (D5). Comme la
    // Tour, le ratio porte sur les PV APRÈS les bonus, sans réduire maxHp.
    // Option absente = comportement inchangé, notamment pour le ladder agent.
    if (opts && Array.isArray(opts.p2StartHpFrac)) {
      p2.forEach((u, i) => {
        const f = opts.p2StartHpFrac[i];
        if (typeof f === "number" && f >= 0 && f < 1) u.hp = Math.max(1, Math.round(u.maxHp * f));
      });
    }
    const events = [];
    let cumP1 = 0, cumP2 = 0;
    let round = 0;
    let winner = null;

    function teamAlive(t) { return t.some((u) => u.alive); }
    function hpFrac(t) { return t.reduce((s, u) => s + Math.max(0, u.hp) / u.maxHp, 0); }

    while (round < ROUND_CAP) {
      if (!teamAlive(p1)) { winner = "p2"; break; }
      if (!teamAlive(p2)) { winner = "p1"; break; }
      round++;
      const rageMult = 1 + RAGE_PER_ROUND * (round - 1);
      const lifeDecay = Math.max(0.4, 1 - 0.04 * (round - 1));

      events.push({ t: "round", round, state: snapshot(p1, p2) });
      if (opts && (opts.talents || opts.talents2)) talRoundStart(p1, p2, round, events, () => snapshot(p1, p2));
      // Guardian Core : expiration du bouclier (couvre le round du déclenchement + `rounds` rounds).
      if (coresOn) {
        for (const u of p1.concat(p2)) {
          const cs = u.coreState;
          if (cs && cs.shieldUntil && round > cs.shieldUntil) { cs.shield = 0; cs.shieldUntil = 0; }
        }
      }

      // order by SPD desc with random tiebreak
      // Overclock Core : gagne les égalités de SPD (corePriority, posé par coreAttach) —
      // sans core le terme vaut 0-0 et l'ordre historique est inchangé.
      const order = alive(p1).concat(alive(p2));
      order.forEach((u) => (u._roll = D.rng()));
      order.sort((a, b) => (b.spd - a.spd) || ((b.corePriority ? 1 : 0) - (a.corePriority ? 1 : 0)) || (b._roll - a._roll));

      // Corps d'une action extrait en fonction interne (closure sur p1/p2/round/
      // rageMult/lifeDecay/events/…) — permet l'action supplémentaire de Chaîne.
      // Extraction MÉCANIQUE : sans talents, la séquence de tirages aléatoires
      // reste IDENTIQUE à la boucle d'origine (invariant Fosse).
      function actOnce(unit) {
        const myTeam = unit.side === "p1" ? p1 : p2;
        const oppTeam = unit.side === "p1" ? p2 : p1;
        let target = chooseTarget(unit, oppTeam, formationOn);
        if (!target) return;

        // Talents : esquive temporaire de la cible (Insaisissable) — testée après le
        // choix de cible et avant tout calcul ; zéro tirage ajouté sans talents.
        if (target._ts && target._ts.dodgeChance && D.rng() < target._ts.dodgeChance) {
          events.push({ t: "miss", side: unit.side, idx: unit.idx, name: unit.name, state: snapshot(p1, p2) });
          return;
        }

        const special = useSpecial(unit, target);
        // Affinités : ×1.25 si avantage de type, ×0.80 si désavantage
        const typeMult = D.getTypeMultiplier(unit.type, target.type);
        // Berserker : dégâts croissants à mesure que ses propres HP baissent (jusqu'à +60%)
        const berserkMult = unit.preset === "berserker" ? (1 + 0.4 * (1 - unit.hp / unit.maxHp)) : 1;
        // Signature T5 (PvE) : crit (HASH r1), dégâts sortants (MINING/GENESIS), dégâts subis (LEDGER)
        const critBonus = sigCritBonus(unit.sig, round);
        const sigOut = sigOutgoingMult(unit.sig, { hpFrac: unit.hp / unit.maxHp, special });
        const sigIn = sigIncomingMult(target.sig);
        let dmg = 0, kind = "atk", crit = false, missed = false;

        if (special) {
          if (D.rng() < SPECIAL_MISS) {
            missed = true;
            events.push({ t: "miss", side: unit.side, idx: unit.idx, name: unit.name, state: snapshot(p1, p2) });
          } else {
            const base = unit.mag * talStatMult(unit, "mag", { myTeam, oppTeam }) * 1.5 * D.rand(1.0, 1.34);
            crit = D.rng() < CRIT_CHANCE + critBonus + (unit.critBonus || 0) + talCritBonus(unit);
            const defEff = target.def * talStatMult(target, "def", { myTeam: oppTeam, oppTeam: myTeam }) * (1 - talDefIgnoreFrac(unit, crit));
            const talMult = talOutMult(unit, target, { round }) * talInMult(target, { round, attackerType: unit.type }) * talTeamAtkMult(myTeam, oppTeam);
            dmg = Math.max(1, Math.round((base - defEff * 0.5) * rageMult * typeMult * berserkMult * (crit ? CRIT_MULT : 1) * sigOut * sigIn * (target.dmgTakenMult || 1) * talMult));
            kind = "sp";
          }
        } else {
          const base = unit.atk * talStatMult(unit, "atk", { myTeam, oppTeam }) * D.rand(1.0, 1.34);
          crit = D.rng() < CRIT_CHANCE + critBonus + (unit.critBonus || 0) + talCritBonus(unit);
          const defEff = target.def * talStatMult(target, "def", { myTeam: oppTeam, oppTeam: myTeam }) * (1 - talDefIgnoreFrac(unit, crit));
          const talMult = talOutMult(unit, target, { round }) * talInMult(target, { round, attackerType: unit.type }) * talTeamAtkMult(myTeam, oppTeam);
          dmg = Math.max(1, Math.round((base - defEff * 0.5) * rageMult * typeMult * berserkMult * (crit ? CRIT_MULT : 1) * sigOut * sigIn * (target.dmgTakenMult || 1) * talMult));
          kind = "atk";
        }

        if (!missed) {
          // Guardian Core : le bouclier absorbe AVANT les PV (jamais le coup qui l'a déclenché,
          // posé plus bas). Le `dmg` de l'event reflète les PV réellement perdus (0 si tout absorbé).
          if (target.coreState && target.coreState.shield > 0) {
            const absorbed = Math.min(target.coreState.shield, dmg);
            target.coreState.shield -= absorbed;
            dmg -= absorbed;
          }
          const hpBeforeHit = target.hp; // PV AVANT ce coup (nécessaire à Inébranlable une fois hp mis à 0)
          target.hp = Math.max(0, target.hp - dmg);
          if (target._ts) target._ts.hitThisRound = true; // Focalisation : mémorisé/consommé à talRoundStart
          let downed = target.hp <= 0;
          if (downed && target.tl && target.tl.length) {
            // Coup fatal : Renaissance / Dernier rempart / Inébranlable peuvent annuler la mort.
            downed = !talOnLethal(target, hpBeforeHit, dmg, events, () => snapshot(p1, p2));
          }
          if (downed) target.alive = false;
          events.push({
            t: crit ? "crit" : kind, side: unit.side, idx: unit.idx, name: unit.name,
            tside: target.side, tidx: target.idx, tname: target.name, dmg, crit,
            down: downed, state: snapshot(p1, p2),
          });

          // ---- Talents : après-coup de l'attaquant ----
          if (unit.tl && unit.tl.length) {
            unit._ts.firstHitDone = true; // Surchauffe consommée dès le 1er coup porté
            if (crit) {
              unit._ts.critCount++; // Surcadence : comptage des crits infligés
              for (const t of tal(unit, "crit_stack_stat")) {
                // Cadence : +per% SPD cumulable par crit (plafonné), via le registre de mods.
                const key = "cad_" + t.id;
                const next = Math.min((unit._ts.stacks[key] || 0) + tv(t, t.p.per), tv(t, t.p.cap));
                unit._ts.stacks[key] = next;
                unit._ts.mods.cadence = { stats: { spd: 1 + next } };
                talRecompute(unit);
              }
            }
            // Mise à mort : cible laissée VIVANTE sous below% → réinflige frac% des dégâts.
            if (!downed && unit.tl && tal(unit, "execute_rebound").length) {
              for (const t of tal(unit, "execute_rebound")) {
                if (target.hp / target.maxHp < t.p.below) {
                  const extra = Math.max(1, Math.round(dmg * tv(t, t.p.frac)));
                  target.hp = Math.max(0, target.hp - extra);
                  const d2 = target.hp <= 0;
                  if (d2) target.alive = false;
                  events.push({ t: "atk", side: unit.side, idx: unit.idx, name: unit.name,
                    tside: target.side, tidx: target.idx, tname: target.name, dmg: extra, crit: false,
                    down: d2, state: snapshot(p1, p2) });
                }
              }
            }
            // Kill : Momentum / Insaisissable / Chaîne (stats durables via le registre de mods).
            if (!target.alive) {
              for (const t of tal(unit, "on_kill_buff")) {
                // Momentum : +mult% ATK pendant `rounds` rounds ; rafraîchi (pas empilé) si re-kill.
                unit._ts.mods.momentum = { stats: { atk: 1 + tv(t, t.p.mult) }, until: round + t.p.rounds - 1 };
                talRecompute(unit);
              }
              for (const t of tal(unit, "on_kill_dodge")) {
                unit._ts.dodgeChance = tv(t, t.p.chance);
                unit._ts.dodgeUntil = round + t.p.rounds;
              }
              for (const t of tal(unit, "on_kill_extra_action")) {
                if (unit._ts.extraActionRound !== round) {
                  unit._ts.extraActionRound = round; // cap 1/round
                  unit._ts.extraActionPending = true;
                }
              }
            }
          }

          // ---- Talents : réactions de la cible (si toujours vivante) ----
          if (!missed && target.alive && target.tl && target.tl.length) {
            const ts2 = target._ts;
            ts2.lastAttackerType = unit.type; // Adaptation : lu dans talInMult au prochain coup
            // Riposte / Forteresse : renvoi de dégâts vers l'attaquant (ou toute son équipe si
            // team:true, gated sur les PV du porteur pour Forteresse). Mort simple pour la
            // victime du reflect : jamais de talent en chaîne, jamais de talOnLethal ici
            // (pas de riposte de riposte, pas d'on_kill, pas de résurrection).
            for (const t of tal(target, "reflect")) {
              if (t.p.below != null && target.hp / target.maxHp >= t.p.below) continue;
              const victims = t.p.team ? alive(myTeam) : [unit];
              for (const v of victims) {
                const back = Math.max(1, Math.round(dmg * tv(t, t.p.frac)));
                v.hp = Math.max(0, v.hp - back);
                const vd = v.hp <= 0;
                if (vd) v.alive = false;
                events.push({ t: "atk", side: target.side, idx: target.idx, name: target.name,
                  tside: v.side, tidx: v.idx, tname: v.name, dmg: back, crit: false, reflect: true,
                  down: vd, state: snapshot(p1, p2) });
              }
            }
          }
          // Corrosion / Brouillage : debuffs INFLIGÉS par l'attaquant à la cible, persistants
          // via le registre de mods (stack cumulé cappé dans ts2.stacks). Le tirage de chance
          // n'a lieu QUE pour les porteurs du talent (zéro tirage sans talents).
          if (!missed && unit.tl && unit.tl.length && target.alive) {
            for (const t of tal(unit, "debuff_target_stat")) {
              if (D.rng() >= t.p.chance) continue;
              // Une cible sans talents propres doit quand même pouvoir PORTER un mod infligé
              // (même pattern que la Malédiction dans talSetup : _ts minimal créé à la volée).
              if (!target._ts) {
                if (!target.tl) target.tl = [];
                target._ts = {
                  baseAtk: target.atk, baseDef: target.def, baseSpd: target.spd, baseMag: target.mag,
                  mods: {}, stacks: {}, critCount: 0,
                  hitPrevRound: false, hitThisRound: false, killsThisRound: 0,
                  extraActionRound: 0, reviveUsed: false, lethalUsed: false, debuffImmuneUsed: false, debuffImmune: false,
                  firstHitDone: false, lastAttackerType: null,
                };
              }
              const ts2 = target._ts;
              // Roc : immunise contre le PREMIER debuff reçu (une seule fois, tous debuffs confondus).
              if (target.tl && tal(target, "immune_first_debuff").length && !ts2.debuffImmuneUsed) {
                ts2.debuffImmuneUsed = true; continue;
              }
              const key = "dbf_" + t.p.stat;
              const next = Math.min((ts2.stacks[key] || 0) + tv(t, t.p.per), tv(t, t.p.cap));
              ts2.stacks[key] = next;
              ts2.mods[key] = { stats: { [t.p.stat]: 1 - next } };
              talRecompute(target);
            }
          }

          // lifesteal heal
          if (unit.preset === "lifesteal" && dmg > 0) {
            const ally = mostWoundedAlly(unit, myTeam);
            if (ally && ally.alive) {
              const heal = Math.max(1, Math.round(dmg * sigLifestealRate(0.25, unit.sig) * lifeDecay));
              ally.hp = Math.min(ally.maxHp, ally.hp + heal);
              events.push({ t: "heal", side: ally.side, idx: ally.idx, name: ally.name, heal, state: snapshot(p1, p2) });
            }
          }

          // ---- Cores : réactions au coup principal (gated coresOn ; v1 : jamais
          // déclenchées par les renvois/rebonds de talents, qui écrivent les PV en direct) ----
          if (coresOn) {
            // Guardian Core : le PREMIER coup reçu déclenche le bouclier (shieldFrac × PV max).
            // Le coup déclencheur n'est pas absorbé ; le bouclier couvre la fin du round
            // courant + `rounds` round(s), expiré à talRoundStart-équivalent (voir boucle de round).
            if (target.core === "guardian_core" && !target.coreState.firstHitDone) {
              target.coreState.firstHitDone = true;
              if (target.alive) {
                const shield = Math.max(1, Math.round(target.maxHp * target.coreFx.shieldFrac));
                target.coreState.shield = shield;
                target.coreState.shieldUntil = round + target.coreFx.rounds;
                events.push({ t: "corebuff", core: "guardian_core", side: target.side, idx: target.idx,
                  name: target.name, shield, state: snapshot(p1, p2) });
              }
            }
            // Last Stand Core : première chute sous below% PV → +ATK/+DEF pour le reste du combat.
            if (target.alive && target.core === "last_stand_core" && !target.coreState.lastStandOn
                && target.hp / target.maxHp < target.coreFx.below) {
              target.coreState.lastStandOn = true;
              coreStatMult(target, "atk", 1 + target.coreFx.atk);
              coreStatMult(target, "def", 1 + target.coreFx.def);
              events.push({ t: "corebuff", core: "last_stand_core", side: target.side, idx: target.idx,
                name: target.name, atk: target.atk, def: target.def, state: snapshot(p1, p2) });
            }
            // Feedback Core : renvoie reflectFrac des dégâts MAGIQUES subis (PV réellement perdus).
            // Mort simple pour l'attaquant : pas de talent en chaîne, pas de talOnLethal, pas
            // de renvoi de renvoi — même règle que le reflect des talents.
            if (special && target.alive && target.core === "feedback_core" && dmg > 0) {
              const back = Math.max(1, Math.round(dmg * target.coreFx.reflectFrac));
              unit.hp = Math.max(0, unit.hp - back);
              const vd = unit.hp <= 0;
              if (vd) unit.alive = false;
              events.push({ t: "atk", side: target.side, idx: target.idx, name: target.name,
                tside: unit.side, tidx: unit.idx, tname: unit.name, dmg: back, crit: false, reflect: true,
                core: "feedback_core", down: vd, state: snapshot(p1, p2) });
            }
            // Fury Core : chaque kill du coup principal empile +atk% sur les porteurs VIVANTS
            // du camp de l'attaquant (cumulable ; l'état vit dans les unités du combat,
            // donc remis à zéro d'office au combat suivant).
            if (downed) {
              for (const ally of alive(myTeam)) {
                if (ally.core !== "fury_core") continue;
                ally.coreState.stacks = (ally.coreState.stacks || 0) + 1;
                coreStatMult(ally, "atk", 1 + ally.coreFx.atk);
                events.push({ t: "corebuff", core: "fury_core", side: ally.side, idx: ally.idx,
                  name: ally.name, stacks: ally.coreState.stacks, atk: ally.atk, state: snapshot(p1, p2) });
              }
            }
          }
        }
      }

      for (const unit of order) {
        if (!unit.alive) continue;
        const oppTeam = unit.side === "p1" ? p2 : p1;
        if (!teamAlive(oppTeam)) break;
        actOnce(unit);
        // Chaîne : une action supplémentaire immédiate après un kill (cap 1/round).
        if (unit._ts && unit._ts.extraActionPending) {
          unit._ts.extraActionPending = false;
          if (unit.alive && teamAlive(oppTeam)) actOnce(unit);
        }
        if (!teamAlive(oppTeam)) break;
      }

      // Regen Core : soin de fin de round (jamais au-delà de maxHp ; pas d'event à PV pleins).
      if (coresOn) {
        for (const u of p1.concat(p2)) {
          if (!u.alive || u.core !== "regen_core" || u.hp >= u.maxHp) continue;
          const heal = Math.max(1, Math.round(u.maxHp * u.coreFx.healFrac));
          u.hp = Math.min(u.maxHp, u.hp + heal);
          events.push({ t: "heal", side: u.side, idx: u.idx, name: u.name, heal, core: "regen_core", state: snapshot(p1, p2) });
        }
      }

      cumP1 += hpFrac(p1);
      cumP2 += hpFrac(p2);
    }

    if (!winner) {
      // round cap → cumulative HP%
      winner = cumP1 >= cumP2 ? "p1" : "p2";
      events.push({ t: "timeout", winner, state: snapshot(p1, p2) });
    }
    events.push({ t: winner === "p1" ? "win" : "lose", winner, state: snapshot(p1, p2) });
    return { events, winner, rounds: round };
  }

  // ====================================================================
  //  DIFFICULTY CALIBRATOR (compact)
  //  Fast headless sim → binary search a multiplier giving target WR.
  // ====================================================================
  const SIM_N = 46, BIN_IT = 9;
  const RMULT = { Common: 0.925, Rare: 1.3, Epic: 1.775, Legendary: 2.425 };
  // unit array: [mhp,hp,atk,def,spd,mag,preset,type]
  const _MHP = 0, _HP = 1, _ATK = 2, _DEF = 3, _SPD = 4, _MAG = 5, _PRE = 6, _TYP = 7;

  function calibUnitFromBeast(b) {
    return [eff(b, "hp"), eff(b, "hp"), eff(b, "atk"), eff(b, "def"), eff(b, "spd"), eff(b, "mag"), b.preset, b.type];
  }
  function calibMakeUnit(tname, rarity, m, lm) {
    const tpl = D.TEMPLATES[tname];
    // Réplique l'arrondi RÉEL : 3 Math.floor successifs (mintBeast → generateEnemyTeam
    // → toUnit/eff). Un seul floor sur-estimait les stats ennemies (~+2.3%) et rendait
    // le calibrateur pessimiste. RMULT = milieu de rarityVariance (proxy moyen).
    const rv = RMULT[rarity] || 1, lvl = lm || 1;
    const f = (base) => Math.max(1, Math.floor(Math.floor(Math.floor(base * rv) * m) * lvl));
    return [f(tpl.hp), f(tpl.hp), f(tpl.atk), f(tpl.def), f(tpl.spd), f(tpl.mag),
      D.TYPE_TO_PRESET[tpl.type], tpl.type];
  }
  function calibGenEnemy(rarities, dm, lms) {
    const types = ["HASH", "MINING", "LEDGER", "NETWORK", "BLOCK", "GENESIS"];
    for (let i = types.length - 1; i > 0; i--) { const j = (D.rng() * (i + 1)) | 0;[types[i], types[j]] = [types[j], types[i]]; }
    const ct = types.slice(0, 3), en = [];
    for (let i = 0; i < 3; i++) {
      const gn = D.pick(D.TEMPLATES_BY_TYPE[ct[i]]);
      en.push(calibMakeUnit(gn, rarities[i], dm * (0.96 + D.rng() * 0.08), lms[i]));
    }
    return en;
  }
  // ---- Calibrateur fidèle à runBattle (mêmes règles : crits, rage, variance,
  //      tri SPD, achèvement <32% PV, timeout par HP% cumulé). ----
  function cAliveIdx(t) { const r = []; for (let i = 0; i < 3; i++) if (t[i][_HP] > 0) r.push(i); return r; }

  function cChooseTarget(pre, opp) {
    const live = cAliveIdx(opp);
    if (!live.length) return -1;
    // règle d'achèvement : toute cible < 32% PV → la plus basse en PV
    const wounded = live.filter((i) => opp[i][_HP] / Math.max(1, opp[i][_MHP]) < 0.32);
    if (wounded.length) return wounded.reduce((a, b) => (opp[b][_HP] < opp[a][_HP] ? b : a));
    const byMax = (k) => live.reduce((a, b) => (opp[b][k] > opp[a][k] ? b : a));
    const byMinHp = () => live.reduce((a, b) => (opp[b][_HP] < opp[a][_HP] ? b : a));
    switch (pre) {
      case "aggressive": case "berserker": return byMax(_MHP);
      case "controller": return byMax(_SPD);
      case "sniper": return byMax(_MAG);
      case "tactician": case "lifesteal": return byMinHp();
      default:
        return weightedPick(live, (i) => 1 + (1 - opp[i][_HP] / Math.max(1, opp[i][_MHP])) * 2);
    }
  }

  function cUseSpecial(pre, me, tgt) {
    switch (pre) {
      case "aggressive": case "controller": case "sniper": return true;
      case "berserker": case "lifesteal": return false;
      case "tactician": return (me[_MAG] * 1.5 - tgt[_DEF] * 0.5) > (me[_ATK] - tgt[_DEF] * 0.5);
      default: return false;
    }
  }

  function cMostWoundedAlly(my, selfIdx) {
    const live = cAliveIdx(my);
    let best = -1, bestR = 2;
    for (const i of live) { const r = my[i][_HP] / Math.max(1, my[i][_MHP]); if (r < bestR) { bestR = r; best = i; } }
    if (best >= 0 && my[best][_HP] < my[best][_MHP]) return best;
    const other = live.find((i) => i !== selfIdx);
    return other != null ? other : selfIdx;
  }

  function cRound(tp, te, round) {
    const rageMult = 1 + RAGE_PER_ROUND * (round - 1);
    const lifeDecay = Math.max(0.4, 1 - 0.04 * (round - 1));
    // ordre d'action : toutes les unités vivantes, triées par SPD desc (tiebreak aléatoire)
    const order = [];
    for (let i = 0; i < 3; i++) {
      if (tp[i][_HP] > 0) order.push({ my: tp, opp: te, idx: i });
      if (te[i][_HP] > 0) order.push({ my: te, opp: tp, idx: i });
    }
    order.forEach((u) => (u._roll = D.rng()));
    order.sort((a, b) => (b.my[b.idx][_SPD] - a.my[a.idx][_SPD]) || (b._roll - a._roll));

    for (const u of order) {
      const me = u.my[u.idx];
      if (me[_HP] <= 0) continue;
      if (!cAliveIdx(u.opp).length) break;
      const ti = cChooseTarget(me[_PRE], u.opp);
      if (ti < 0) break;
      const tgt = u.opp[ti];
      const special = cUseSpecial(me[_PRE], me, tgt);
      const tm = D.getTypeMultiplier(me[_TYP], tgt[_TYP]);
      const bk = me[_PRE] === "berserker" ? (1 + 0.4 * (1 - me[_HP] / Math.max(1, me[_MHP]))) : 1;
      let dmg;
      if (special) {
        if (D.rng() < SPECIAL_MISS) continue;
        const base = me[_MAG] * 1.5 * D.rand(1.0, 1.34);
        const crit = D.rng() < CRIT_CHANCE;
        dmg = Math.max(1, Math.round((base - tgt[_DEF] * 0.5) * rageMult * tm * bk * (crit ? CRIT_MULT : 1)));
      } else {
        const base = me[_ATK] * D.rand(1.0, 1.34);
        const crit = D.rng() < CRIT_CHANCE;
        dmg = Math.max(1, Math.round((base - tgt[_DEF] * 0.5) * rageMult * tm * bk * (crit ? CRIT_MULT : 1)));
      }
      tgt[_HP] = Math.max(0, tgt[_HP] - dmg);
      if (me[_PRE] === "lifesteal" && dmg > 0) {
        const hi = cMostWoundedAlly(u.my, u.idx);
        if (hi >= 0 && u.my[hi][_HP] > 0) {
          const heal = Math.max(1, Math.round(dmg * 0.25 * lifeDecay));
          u.my[hi][_HP] = Math.min(u.my[hi][_MHP], u.my[hi][_HP] + heal);
        }
      }
    }
  }

  function cSimOne(playerSim, rarities, dm, lms) {
    const tp = playerSim.map((b) => b.slice());
    const te = calibGenEnemy(rarities, dm, lms);
    let cumP = 0, cumE = 0, round = 0;
    const hpFrac = (t) => t.reduce((s, b) => s + Math.max(0, b[_HP]) / Math.max(1, b[_MHP]), 0);
    while (round < ROUND_CAP) {
      if (!tp.some((b) => b[_HP] > 0)) return false;
      if (!te.some((b) => b[_HP] > 0)) return true;
      round++;
      cRound(tp, te, round);
      cumP += hpFrac(tp);
      cumE += hpFrac(te);
    }
    // timeout : exactement comme runBattle → vainqueur = HP% cumulé le plus haut
    return cumP >= cumE;
  }
  function cEstimate(playerSim, rarities, dm, lms) { let w = 0; for (let i = 0; i < SIM_N; i++) if (cSimOne(playerSim, rarities, dm, lms)) w++; return w / SIM_N; }
  function cBinary(playerSim, rarities, target, lo, hi, lms) {
    for (let i = 0; i < BIN_IT; i++) { const mid = (lo + hi) / 2; const wr = cEstimate(playerSim, rarities, mid, lms); if (wr > target) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }
  // Ratio de puissance équipe réelle / miroir attendu à dm=1. Les cycles de rareté
  // COMPOSENT les base stats (upgradeRarity : base = eff(L100) × variance ≈ ×5/cycle)
  // alors que le miroir est re-minté du template : à bornes de recherche fixes, la
  // calibration sature et le winrate réel monte à ~100 % (constaté prod 2026-07-10).
  // Les bornes de cBinary suivent ce ratio ; plancher 1 → équipe standard inchangée.
  function cPowerRatio(playerSim, rarities, lms) {
    const pPow = playerSim.reduce((s, u) => s + u[_MHP] + u[_ATK] + u[_DEF] + u[_SPD] + u[_MAG], 0);
    const avgTpl = D.TEMPLATE_KEYS.reduce((s, k) => {
      const t = D.TEMPLATES[k];
      return s + t.hp + t.atk + t.def + t.spd + t.mag;
    }, 0) / D.TEMPLATE_KEYS.length;
    const ePow = rarities.reduce((s, r, i) => s + avgTpl * (RMULT[r] || 1) * (lms[i] || 1), 0);
    return ePow > 0 ? Math.max(1, pPow / ePow) : 1;
  }
  function buildSequence(team) {
    if (team.length < 3) return [];
    const rarities = team.map((b) => b.rarity); // mirror per-slot rarité (cf. generateEnemyTeam)
    const lms = team.map((b) => D.levelMult(b.level)); // enemies level-matched PER SLOT (cf. generateEnemyTeam)
    const sim = team.map(calibUnitFromBeast);
    // L'arène est un mode de FARM calibré pour un winrate réel de ~60-65% par
    // joueur, quelle que soit la force de l'équipe (l'ennemi est calé sur elle).
    // Le calibrateur est fidèle à runBattle, donc cible ≈ winrate réel.
    const r = cPowerRatio(sim, rarities, lms); // 1 pour une équipe standard
    const med = cBinary(sim, rarities, 0.595, 0.3 * r, 3.5 * r, lms);
    const easy = cBinary(sim, rarities, 0.715, 0.3 * r, med, lms);
    const hard = cBinary(sim, rarities, 0.455, med, 3.5 * r, lms);
    const seq = [];
    for (let i = 0; i < 40; i++) seq.push(easy * (0.95 + D.rng() * 0.1));
    for (let i = 0; i < 45; i++) seq.push(med * (0.97 + D.rng() * 0.06));
    for (let i = 0; i < 15; i++) seq.push(hard * (0.95 + D.rng() * 0.1));
    for (let i = seq.length - 1; i > 0; i--) { const j = (D.rng() * (i + 1)) | 0;[seq[i], seq[j]] = [seq[j], seq[i]]; }
    return seq;
  }

  window.FA_PREVIEW_ENGINE = {
    runBattle, buildSequence, ROUND_CAP, computeSynergies, normalizePosture, postureMultipliers, applyRelics,
    // Cores (slot effet de l'équipement) — exporté pour tests unitaires directs (même précédent qu'applyRelics).
    coreAttach,
    // Mutateurs de la Tour — exporté pour tests unitaires directs (même précédent qu'applyRelics).
    applyMutators,
    // Talents par palier — exportés pour tests unitaires directs (mêmes précédents qu'applyRelics/computeSynergies).
    talAttach, tal, talSetup, talRoundStart, talOnLethal,
    talOutMult, talInMult, talStatMult, talTeamAtkMult, talDefIgnoreFrac, talCritBonus,
  };
})();

})();
