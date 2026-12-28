/* Généré par tools/precompile.mjs depuis campaign.jsx — NE PAS ÉDITER. */
(function () {
/* ============================================================
   FRACTAL ARENA — Campagne PvE
   6 mondes × 10 étages. Le combat est résolu CÔTÉ SERVEUR (le moteur client
   FA_ENGINE/engine.js est obsolète et retiré) ; l'UI rejoue les events renvoyés.
   La progression est reflétée dans g.campaignProgress / g.campaignTitles.
   ============================================================ */
const {
  useState,
  useEffect,
  useRef,
  useMemo
} = React;
const D = window.FA_DATA,
  I18N = window.FA_I18N;
const {
  useFA,
  cx,
  fmt,
  presetLabel,
  rarityLabel,
  Bar,
  Modal,
  SectionHead,
  PostureSelect,
  TokenIcon,
  TicketInventory,
  LpBadge
} = window;

// ---- helpers progression ----
function worldStarsArr(g, i) {
  const w = g.campaignProgress[i];
  return w ? w.stars : new Array(D.FLOORS_PER_WORLD).fill(0);
}
function worldStarTotal(g, i) {
  return worldStarsArr(g, i).reduce((a, b) => a + b, 0);
}
function totalStarsAll(g) {
  let t = 0;
  for (let i = 0; i < D.WORLDS.length; i++) t += worldStarTotal(g, i);
  return t;
}
// Un étage est jouable si c'est le 1er ou si le précédent a ≥ 1 étoile.
function floorUnlocked(stars, floorIndex) {
  return floorIndex === 0 || (stars[floorIndex - 1] || 0) >= 1;
}

// Durée ms → compte à rebours complet « 7h32m15s » / « 42m15s » / « 15s »
// (borné à 0). Nom unique : le scope global est partagé entre les .jsx,
// on n'écrase pas fmtFreeCountdown.
function campFreeCompact(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor(s % 3600 / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h${String(m).padStart(2, "0")}m${String(sec).padStart(2, "0")}s`;
  if (m > 0) return `${m}m${String(sec).padStart(2, "0")}s`;
  return `${sec}s`;
}

// Cooldown hebdo → durée grossière lisible « 2j » / « 12h » (arrondi au
// supérieur : on n'annonce jamais « dispo » avant le serveur). Plancher 1h.
function campWeeklyDur(ms) {
  const h = Math.max(1, Math.ceil(ms / 3600000));
  if (h >= 24) return I18N.t("CAMP_WEEKLY_DAYS", Math.ceil(h / 24));
  return I18N.t("CAMP_WEEKLY_HOURS", h);
}

// Badge « défi hebdo » d'une tuile d'étage déjà clear (boss OU non-boss) —
// MIROIR d'affichage de D.floorWeeklyState (le serveur tranche). `preview`
// = D.weeklyRewardPreview(w, f) : boss → « 50 % FA + 1 Argent » + mention
// « proportionnel à ton équipe » ; non-boss → miette « +X FA », sans mention.
// Aucune logique de combat ici.
function WeeklyBadge({
  state,
  preview
}) {
  const ready = state.available;
  const label = ready ? I18N.t("CAMP_WEEKLY_READY") : I18N.t("CAMP_WEEKLY_COOLDOWN", campWeeklyDur(state.remainingMs));
  const reward = preview.hint ? I18N.t("CAMP_WEEKLY_REWARD") : I18N.t("CAMP_WEEKLY_CRUMB", preview.fa);
  const title = preview.hint ? reward + " · " + I18N.t("CAMP_WEEKLY_HINT") : reward;
  return /*#__PURE__*/React.createElement("span", {
    className: "camp-week-card",
    title: title,
    "data-available": ready
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", null, I18N.t("CAMP_WEEKLY_BADGE")), /*#__PURE__*/React.createElement("span", null, label)), /*#__PURE__*/React.createElement("small", null, reward));
}

// ---- petits visuels ----
// Les six mondes partagent une source d'art sur la carte, le parcours et le débrief.
function campaignWorldArt(type) {
  return type === "MIX" ? window.FA_ASSET_URL("assets/expedition-sas/coeur.webp") : window.NewInterface.entityArt({
    type
  });
}
function Stars({
  n,
  max,
  size
}) {
  max = max || 3;
  const fs = size || 14;
  const out = [];
  for (let i = 0; i < max; i++) {
    out.push(/*#__PURE__*/React.createElement("span", {
      key: i,
      style: {
        color: i < n ? "var(--gold)" : "var(--text-faint)",
        fontSize: fs,
        lineHeight: 1
      }
    }, i < n ? "★" : "☆"));
  }
  return /*#__PURE__*/React.createElement("span", {
    style: {
      letterSpacing: 1
    }
  }, out);
}

// Chip de contrainte d'étage — miroir de campaign-mods.js (serveur) : le
// serveur APPLIQUE, le client ne fait qu'afficher. Deux couleurs : stat-shift
// (elec, symétrique aux deux camps) vs restriction d'équipement (alert).
function ConstraintChip({
  c,
  size
}) {
  if (!c) return null;
  const color = c.kind === "restrict" ? "var(--alert)" : "var(--elec)";
  return /*#__PURE__*/React.createElement("span", {
    className: "mono",
    style: {
      display: "inline-block",
      fontSize: size || 9,
      fontWeight: 700,
      color,
      border: "1px solid " + color,
      borderRadius: 4,
      padding: "2px 6px",
      background: "rgba(0,0,0,0.35)",
      lineHeight: 1.35
    }
  }, I18N.t("CAMP_MOD_" + c.id));
}
function campMeta(b) {
  return b ? {
    name: D.displayName(b),
    rarity: b.rarity,
    image_key: b.image_key,
    rank: b.rank,
    preset: b.preset,
    fusion_art: b.fusion_art,
    type: b.type,
    level: b.level,
    maxHp: D.eff(b, "hp"),
    atk: D.eff(b, "atk"),
    def: D.eff(b, "def"),
    spd: D.eff(b, "spd"),
    mag: D.eff(b, "mag"),
    boss: !!b.is_boss
  } : null;
}

// Aperçu du champion avant le combat : la projection serveur (championEntry)
// expose les stats EFFECTIVES dans `stats` (jamais les brutes) — repli « ? »
// si le champ manque (liste servie par un serveur antérieur).
function champIdleMeta(champ) {
  const b = champ.beast,
    s = b.stats || {};
  return {
    name: D.displayName(b),
    rarity: b.rarity,
    image_key: b.image_key,
    rank: b.rank,
    preset: b.preset,
    fusion_art: b.fusion_art,
    type: b.type,
    level: b.level,
    maxHp: s.hp ?? null,
    atk: s.atk ?? null,
    def: s.def ?? null,
    spd: s.spd ?? null,
    mag: s.mag ?? null,
    boss: false
  };
}
function CampCombatCard({
  meta,
  live,
  side,
  cref,
  borrowTag,
  oppTypes
}) {
  if (!meta) {
    return /*#__PURE__*/React.createElement("div", {
      className: "card",
      ref: cref,
      style: {
        "--rc": "var(--line)",
        opacity: 0.5
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "art",
      style: {
        display: "grid",
        placeItems: "center"
      }
    }, /*#__PURE__*/React.createElement("span", {
      className: "mono",
      style: {
        color: "var(--text-faint)",
        fontSize: 30
      }
    }, "?")), /*#__PURE__*/React.createElement("div", {
      className: "body"
    }, /*#__PURE__*/React.createElement("div", {
      className: "cname muted"
    }, "\u2014")));
  }
  const rc = D.RARITY_COLORS[meta.rarity];
  const maxRarity = meta.rarity === "Legendary"; // hors du cycle des raretés
  const frac = live ? live.hp / live.maxHp : 1;
  const dead = live && !live.alive;
  return /*#__PURE__*/React.createElement("div", {
    className: cx("card", "battle-entity-skin", dead && "dead", meta.boss && "camp-boss-card"),
    ref: cref,
    style: {
      "--rc": meta.boss ? "var(--gold)" : borrowTag ? "var(--elec)" : rc,
      boxShadow: meta.boss ? "0 0 22px rgba(247,147,26,0.5)" : borrowTag ? "0 0 14px rgba(0,240,255,0.35)" : undefined
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "art"
  }, /*#__PURE__*/React.createElement("img", {
    src: D.artFor(meta),
    alt: meta.name,
    draggable: "false",
    onError: e => {
      const fb = D.ART[meta.image_key];
      if (fb && !e.currentTarget.dataset.fb) {
        e.currentTarget.dataset.fb = "1";
        e.currentTarget.src = fb;
      }
    },
    style: meta.boss ? {
      transform: "scale(1.08)",
      filter: "drop-shadow(0 0 10px rgba(247,147,26,0.7))"
    } : undefined
  }), meta.boss && /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      top: 6,
      left: 6,
      fontSize: 9,
      fontWeight: 700,
      color: "var(--gold)",
      background: "rgba(0,0,0,0.6)",
      padding: "2px 5px",
      borderRadius: 4,
      letterSpacing: 1
    }
  }, I18N.t("CAMP_BOSS"))), /*#__PURE__*/React.createElement("div", {
    className: "body"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex between center",
    style: {
      gap: 6
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex center",
    style: {
      gap: 4,
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "cname"
  }, meta.name), (() => {
    // Affinité de type face à l'équipe adverse — cosmétique, le
    // serveur applique déjà le ×1.25 / ×0.80 (arene-ui.js).
    const aff = window.FA_ARENE_UI.affinityIndicator(meta.type, oppTypes);
    if (!aff) return null;
    return /*#__PURE__*/React.createElement("span", {
      title: I18N.t(aff.tipKey, meta.type, aff.vsType, aff.pct),
      "aria-label": I18N.t(aff.ariaKey),
      style: {
        color: aff.color,
        fontSize: 12,
        lineHeight: 1,
        fontWeight: 700,
        flex: "none"
      }
    }, aff.arrow);
  })()), /*#__PURE__*/React.createElement("div", {
    className: "cpreset",
    style: {
      color: D.PRESET_COLORS[meta.preset]
    }
  }, presetLabel(meta.preset))), borrowTag && /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 9,
      color: "var(--elec)",
      marginTop: 3,
      overflow: "hidden",
      textOverflow: "ellipsis",
      whiteSpace: "nowrap"
    }
  }, borrowTag), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 8
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "bar-label"
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      color: side === "p1" ? "var(--elec)" : "var(--alert)"
    }
  }, "HP"), /*#__PURE__*/React.createElement("span", {
    style: {
      color: "var(--text)"
    }
  }, live ? D.fmtStat(Math.max(0, Math.ceil(live.hp))) + "/" + D.fmtStat(live.maxHp) : meta.maxHp == null ? "?/?" : D.fmtStat(meta.maxHp) + "/" + D.fmtStat(meta.maxHp))), /*#__PURE__*/React.createElement(Bar, {
    frac: frac,
    kind: "hp"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 6
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "bar-label rar-line"
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      color: rc
    }
  }, rarityLabel(meta.rarity)), /*#__PURE__*/React.createElement("span", {
    style: {
      color: "var(--text)"
    }
  }, maxRarity ? "LV " + meta.level + "/" + D.ECON.MAX_LEVEL_CAP : meta.level + "/" + D.ECON.MAX_LEVEL_UPGRADE)), side === "p1" && /*#__PURE__*/React.createElement(Bar, {
    frac: maxRarity ? Math.min(1, meta.level / D.ECON.MAX_LEVEL_CAP) : meta.level / D.ECON.MAX_LEVEL_UPGRADE,
    kind: "rar"
  })), /*#__PURE__*/React.createElement("div", {
    className: "stat-row"
  }, [["ATK", meta.atk], ["DEF", meta.def], ["SPD", meta.spd], ["MAG", meta.mag]].map(([k, v]) => /*#__PURE__*/React.createElement("div", {
    className: "stat",
    key: k
  }, /*#__PURE__*/React.createElement("div", {
    className: "k"
  }, k), /*#__PURE__*/React.createElement("div", {
    className: "v",
    title: String(v)
  }, v == null ? "?" : D.fmtStat(v)))))));
}

/* ---------------- ÉCRAN COMBAT PvE ---------------- */
function BlockEncounterBrief({
  floorIndex,
  formation,
  mirror,
  bossName
}) {
  const notes = ["OPEN", "OPEN", "MINER_REAR", "MINER_FRONT", "LEDGER"];
  const note = mirror ? "MIRROR" : floorIndex === D.BOSS_FLOOR ? "BOSS" : notes[floorIndex] || "MIX";
  return /*#__PURE__*/React.createElement("section", {
    className: "camp-brief",
    "aria-labelledby": "camp-brief-title"
  }, /*#__PURE__*/React.createElement("div", {
    className: "camp-brief-copy"
  }, /*#__PURE__*/React.createElement("h2", {
    id: "camp-brief-title"
  }, I18N.t("CAMP_ENCOUNTER_TITLE")), /*#__PURE__*/React.createElement("p", null, I18N.t("CAMP_ENCOUNTER_" + note))), /*#__PURE__*/React.createElement("ol", {
    className: "camp-brief-formation"
  }, formation.map((type, slot) => {
    const boss = floorIndex === D.BOSS_FLOOR && slot === 1;
    const art = D.TEMPLATES[D.TYPE_LABEL[type] + "-1"].img;
    return /*#__PURE__*/React.createElement("li", {
      key: slot,
      "data-type": type,
      "data-boss": boss
    }, /*#__PURE__*/React.createElement("img", {
      src: D.ART[art],
      alt: ""
    }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", null, I18N.t("CAMP_ENCOUNTER_SLOT", slot + 1)), /*#__PURE__*/React.createElement("strong", null, boss ? bossName : D.TYPE_LABEL[type]), /*#__PURE__*/React.createElement("small", null, I18N.t("CAMP_ENCOUNTER_WEAK", D.TYPE_LABEL[D.TYPE_ADVANTAGE[type].weak]))));
  })));
}
function CampaignCombat({
  worldIndex,
  floorIndex,
  onBack,
  onCleared
}) {
  const {
    g,
    actions,
    toast
  } = useFA();
  // Champion de soutien : avec un champion loué, 2 entités propres suffisent —
  // le serveur insère le snapshot du prêteur au slot 2 (champion-ui.js).
  const CU = window.FA_CHAMPION_UI;
  const champ = g.championBorrow;
  const ownNeeded = CU.requiredOwnCount(!!champ);
  const blockFormation = D.blockEncounter(worldIndex, floorIndex);
  const [fightOrder, setFightOrder] = useState(null);
  const ownIds = g.selected.slice(0, ownNeeded);
  const selectedIds = blockFormation && fightOrder && fightOrder.length === ownIds.length && fightOrder.every(id => ownIds.includes(id)) ? fightOrder : ownIds;
  const selectedBeasts = selectedIds.map(id => g.roster.find(b => b.id === id)).filter(Boolean);
  function swapPositions(index) {
    const next = selectedIds.slice();
    [next[index], next[index + 1]] = [next[index + 1], next[index]];
    setFightOrder(next);
  }
  const ready = selectedBeasts.length === ownNeeded;
  const isBoss = floorIndex === D.BOSS_FLOOR;
  const bossName = I18N.t("CAMP_W" + (worldIndex + 1) + "_BOSS");
  const [playing, setPlaying] = useState(false);
  const [p1Live, setP1Live] = useState(null);
  const [p2Live, setP2Live] = useState(null);
  const [p1Meta, setP1Meta] = useState(selectedBeasts.map(campMeta));
  const [p2Meta, setP2Meta] = useState([null, null, null]);
  const [logLines, setLogLines] = useState([]);
  const [round, setRound] = useState(0);
  const [result, setResult] = useState(null);
  const [posture, setPosture] = useState(g.options?.posture || "equilibre");
  const runIdRef = useRef(0);
  const stepRef = useRef(null);
  const replay = useRef(null);
  if (!replay.current) replay.current = window.FA_REPLAY.createReplayClock();
  useEffect(() => () => replay.current.dispose(), []);
  const battleRef = useRef(null);
  const logRef = useRef(null);
  const p1Refs = useRef([]);
  const p2Refs = useRef([]);
  const boardRef = useRef(null);

  // La liste d'emprunt se charge en entrant dans l'écran de combat (cache serveur 60 s).
  useEffect(() => {
    actions.championsList();
  }, []);

  // aperçu idle synchronisé avec la sélection — le slot champion montre image
  // et nom tout de suite, stats « ? » (la projection serveur n'expose pas les
  // stats brutes ; les vraies valeurs arrivent avec les events du combat).
  useEffect(() => {
    if (!playing) {
      const metas = selectedBeasts.map(campMeta);
      const lives = selectedBeasts.map(b => ({
        hp: D.eff(b, "hp"),
        maxHp: D.eff(b, "hp"),
        alive: true
      }));
      // Le champion occupe TOUJOURS son slot (2, arrière) : avec 0 ou 1 entité
      // sélectionnée, un simple push le faisait glisser tout à gauche.
      if (champ) {
        while (metas.length < CU.CHAMPION_SLOT) {
          metas.push(null);
          lives.push(null);
        }
        metas[CU.CHAMPION_SLOT] = champIdleMeta(champ);
        lives[CU.CHAMPION_SLOT] = null;
      }
      setP1Meta(metas);
      setP1Live(lives);
    }
  }, [selectedIds.join(","), playing, champ && champ.owner_wallet]);

  // Même règle que la Fosse : pas de bulle de quiz pendant la résolution d'un
  // combat (quiz.jsx lit le drapeau `fa-busy` sur <body>).
  useEffect(() => {
    const set = window.FA_SET_BUSY;
    if (set) set("campagne", playing);
    return () => {
      if (set) set("campagne", false);
    };
  }, [playing]);
  useEffect(() => () => {
    runIdRef.current++;
    if (stepRef.current) replay.current.cancel();
  }, []);
  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [logLines]);
  // rafraîchit le compte à rebours « prochaine entrée gratuite » sans recharger
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(id);
  }, []);
  function log(text, cls) {
    setLogLines(L => [...L.slice(-120), {
      text,
      cls
    }]);
  }
  async function startFight() {
    if (playing) return;
    if (!ready) {
      toast(I18N.t(champ ? "CHAMP_NEED2" : "CAMP_NEED3"), "bad");
      return;
    }
    setPlaying(true); // verrou anti double-clic pendant l'appel serveur

    // Combat SERVEUR-AUTORITATIF : entrée, combat et récompenses gérés côté serveur.
    const resp = await actions.campaignFight(worldIndex, floorIndex, selectedIds, posture, champ);
    if (!resp.ok) {
      setPlaying(false);
      // Champion disparu OU plafond de location atteint entre l'affichage et le
      // combat : on retire l'emprunt et on re-liste.
      if (resp.reason === "champion_indisponible" || resp.reason === "champion_epuise") {
        toast(I18N.t("CHAMP_ERR_" + resp.reason), "bad");
        actions.championClearBorrow(champ, undefined, resp.reason === "champion_epuise");
        actions.championsList();
        return;
      }
      // bete_en_expedition : garde serveur des Expéditions — code traduit, pas brut.
      toast(I18N.localizeServerError(resp.reason), "bad");
      return;
    }
    const enemies = resp.enemy;
    enemies.forEach(e => {
      if (e.is_boss) e.custom_name = bossName;
    });
    const events = resp.events || [];
    setResult(null);
    setLogLines([]);
    setRound(0);
    // Le meta du slot champion se construit depuis l'unité serveur du 1er event
    // (toUnit : name/maxHp/atk/def/spd/mag réels du snapshot du prêteur).
    const metas = selectedBeasts.map(campMeta);
    if (champ) {
      const u = events.length ? events[0].state.p1[CU.CHAMPION_SLOT] : null;
      metas.push(u ? {
        name: D.displayName(champ.beast),
        rarity: champ.beast.rarity,
        image_key: champ.beast.image_key,
        fusion_art: champ.beast.fusion_art,
        rank: champ.beast.rank,
        preset: champ.beast.preset,
        type: champ.beast.type,
        level: champ.beast.level,
        maxHp: u.maxHp,
        atk: u.atk,
        def: u.def,
        spd: u.spd,
        mag: u.mag,
        boss: false
      } : null);
    }
    setP1Meta(metas);
    setP2Meta(enemies.map(campMeta));
    if (events.length) {
      setP1Live(events[0].state.p1);
      setP2Live(events[0].state.p2);
    }
    log(resp.free ? I18N.t("CAMP_FREE_TODAY") : I18N.t("CAMP_TICKET_COST"), "lc-gold");
    log(I18N.t("L_START"), "lc-elec");
    const spd = g.options.speed || 1;
    const baseDelay = 165; // animations toujours actives : cadence plancher du déroulé de combat
    battleRef.current = {
      battle: {
        events,
        winner: resp.won ? "p1" : "p2"
      },
      i: 0,
      spd,
      baseDelay,
      serverResult: resp,
      champName: champ?.name || ""
    };
    if (champ && resp.champion?.epuise === true) {
      actions.championClearBorrow(champ, undefined, true);
      actions.championsList();
    }
    if (stepRef.current) replay.current.cancel();
    stepRef.current = replay.current.schedule(stepBattle, 220 / spd);
  }
  function stepBattle() {
    const ctx = battleRef.current;
    if (!ctx) return;
    const {
      battle,
      spd,
      baseDelay
    } = ctx;
    if (ctx.i >= battle.events.length) {
      settle();
      return;
    }
    const ev = battle.events[ctx.i++];
    let delay = baseDelay / spd;
    if (window.FA_SIGNATURES?.isSignature(ev)) {
      if (ev.state) {
        setP1Live(ev.state.p1);
        setP2Live(ev.state.p2);
      }
      log(window.FA_SIGNATURES.name(ev), "lc-purple");
      const signatureDelay = window.FA_SIGNATURES.start(boardRef.current, ev, {
        p1: p1Refs.current,
        p2: p2Refs.current
      }, spd, replay.current);
      stepRef.current = replay.current.schedule(stepBattle, Math.max(delay, signatureDelay));
      return;
    }
    switch (ev.t) {
      case "round":
        setRound(ev.round);
        log("── " + I18N.t("AR_ROUND", ev.round) + " ──", "lc-yellow");
        delay = baseDelay * 0.6 / spd;
        break;
      case "atk":
      case "sp":
      case "crit":
        {
          const J = window.FA_JUICE;
          const aEl = (ev.side === "p1" ? p1Refs : p2Refs).current[ev.idx];
          const tEl = (ev.tside === "p1" ? p1Refs : p2Refs).current[ev.tidx];
          const tLive = (ev.tside === "p1" ? ev.state.p1 : ev.state.p2)[ev.tidx];
          if (J) {
            if (!window.FA_COMBAT_VISUALS?.attack(boardRef.current, ev, aEl, tEl, spd, replay.current)) J.lunge(aEl, ev.side);
            J.hit(tEl, {
              dmg: ev.dmg,
              maxHp: tLive ? tLive.maxHp : 0,
              kind: ev.t === "sp" ? "sp" : "atk",
              crit: ev.crit || ev.t === "crit",
              entity: aEl?.closest("[data-entity]")?.dataset.entity || ev.name,
              boardEl: boardRef.current
            });
          }
          setP1Live(ev.state.p1);
          setP2Live(ev.state.p2);
          const key = ev.crit ? "L_CRIT" : ev.t === "sp" ? "L_SP" : "L_ATK";
          log(I18N.t(key, ev.name, ev.tname, ev.dmg), ev.crit ? "lc-gold" : ev.t === "sp" ? "lc-purple" : "lc-red");
          if (ev.down) {
            if (J) J.ko(tEl);
            log(I18N.t("L_DOWN", ev.tname), "lc-yellow");
          }
          // Cadence de combat (01/12/2026) : le plancher de 550 ms par attaque, posé avec le
          // design du 29/11, allongeait un combat de Fosse à 12-18 s (contre ~3 s avant).
          // 300 ms rend le déroulé lisible sans l'étirer : ~7 s par combat, et la vitesse ×2
          // reste disponible pour qui veut plus court.
          delay = Math.max(delay, 300 / spd);
          if (J) delay += J.hitStopMs(ev.crit) / spd;
          break;
        }
      case "corebuff":
        {
          if (ev.core === "guardian_core") window.FA_SFX?.play("shield");
          break;
        }
      case "miss":
        log(I18N.t("L_MISS", ev.name), "lc-dim");
        delay = baseDelay * 0.6 / spd;
        break;
      case "heal":
        {
          const hEl = (ev.side === "p1" ? p1Refs : p2Refs).current[ev.idx];
          if (window.FA_JUICE) window.FA_JUICE.heal(hEl, {
            amount: ev.heal
          });
          setP1Live(ev.state.p1);
          setP2Live(ev.state.p2);
          log(I18N.t("L_HEAL", ev.name, ev.heal), "lc-green");
          delay = baseDelay * 0.5 / spd;
          break;
        }
      case "timeout":
        log(I18N.t("L_TIMEOUT"), "lc-dim");
        delay = 80 / spd;
        break;
      case "win":
      case "lose":
        setP1Live(ev.state.p1);
        setP2Live(ev.state.p2);
        delay = 40 / spd;
        break;
    }
    stepRef.current = replay.current.schedule(stepBattle, delay);
  }
  function settle() {
    const ctx = battleRef.current;
    if (!ctx) return;
    const r = ctx.serverResult || {};
    const win = !!r.won;
    const survivors = r.survivors || 0;
    log(win ? I18N.t("L_WIN") : I18N.t("L_LOSE"), win ? "lc-green" : "lc-red");

    // État (locked/tickets/progression) déjà appliqué par actions.campaignFight.
    setPlaying(false);
    battleRef.current = null;
    const summary = {
      win,
      survivors,
      stars: r.stars || 0,
      lockedGain: r.reward && r.reward.lockedGain || 0,
      silver: r.reward && r.reward.silver || 0,
      gold: r.reward && r.reward.gold || 0,
      // Commission du champion : le pseudo vient de l'entrée de liste (jamais le wallet).
      commission: r.champion && r.champion.commission || 0,
      champName: ctx.champName || "",
      titleUnlocked: r.titleUnlocked || null,
      legend: !!r.legend
    };
    // Le finisher précède la modale, et joue le victory/defeat que la Campagne
    // n'avait jamais eu (elle tombait sur le son 'open' générique).
    // C'est ICI que le guide apprend le résultat : le rejeu est fini, le joueur a
    // vu le combat. Apprendre le verdict à la requête (2 s après le lancement)
    // annonçait « étape réussie, +125 verrouillés » en plein rejeu.
    const showResult = () => {
      if (window.FA_COMBAT_VU) window.FA_COMBAT_VU();
      setResult(summary);
    };
    if (window.FA_FINISHER) window.FA_FINISHER.play({
      win,
      onDone: showResult
    });else showResult();
  }
  const worldName = I18N.t("CAMP_W" + (worldIndex + 1) + "_NAME");
  const stars = worldStarsArr(g, worldIndex);
  const curStars = stars[floorIndex] || 0;
  const mirror = !!(blockFormation && isBoss && curStars > 0);
  // Contrainte de l'étage — visible AVANT de lancer startFight (le serveur l'applique).
  const constraint = D.floorConstraint(worldIndex, floorIndex);
  const freeReady = Date.now() - (g.campaignFreeTs || 0) >= 86400000;
  return /*#__PURE__*/React.createElement("div", {
    className: "container wide"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex between center wrap",
    style: {
      marginBottom: 14,
      gap: 12
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("button", {
    className: "btn ghost sm",
    onClick: onBack,
    disabled: playing
  }, I18N.t("CAMP_BACK_FLOORS")), /*#__PURE__*/React.createElement("div", {
    className: "h1",
    style: {
      marginBottom: 0,
      marginTop: 8
    }
  }, worldName, " \xB7 ", I18N.t("CAMP_FLOOR", floorIndex + 1, D.FLOORS_PER_WORLD), isBoss && /*#__PURE__*/React.createElement("span", {
    style: {
      color: "var(--gold)",
      marginLeft: 10,
      fontSize: 16
    }
  }, I18N.t("CAMP_BOSS"))), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 6
    }
  }, /*#__PURE__*/React.createElement(Stars, {
    n: curStars
  })), constraint && /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 8
    }
  }, /*#__PURE__*/React.createElement(ConstraintChip, {
    c: constraint,
    size: 12
  }))), /*#__PURE__*/React.createElement("div", {
    className: "flex gap8 wrap"
  }, /*#__PURE__*/React.createElement("span", {
    className: "pill",
    style: {
      color: "var(--elec)"
    }
  }, /*#__PURE__*/React.createElement(TicketInventory, {
    silver: g.ticketsSilver,
    gold: g.ticketsGold
  })))), blockFormation && !playing && !result && /*#__PURE__*/React.createElement(BlockEncounterBrief, {
    floorIndex: floorIndex,
    formation: mirror ? Array(3).fill(D.WORLDS[worldIndex].type) : blockFormation,
    mirror: mirror,
    bossName: bossName
  }), /*#__PURE__*/React.createElement("div", {
    className: "play-battle-layout camp-battle-layout"
  }, /*#__PURE__*/React.createElement("section", {
    className: "play-battle-main"
  }, /*#__PURE__*/React.createElement(window.CombatStage, {
    mode: "campaign",
    metaStats: true,
    p1: p1Meta,
    p2: p2Meta,
    live1: p1Live,
    live2: p2Live,
    refs1: p1Refs,
    refs2: p2Refs,
    boardRef: boardRef,
    cards1: [0, 1, 2].map(i => /*#__PURE__*/React.createElement(CampCombatCard, {
      key: i,
      side: "p1",
      meta: p1Meta[i],
      live: p1Live && p1Live[i],
      oppTypes: p2Meta.map(m => m && m.type),
      borrowTag: champ && i === CU.CHAMPION_SLOT ? I18N.t("CHAMP_BORROWED_TAG", champ.name) : null
    })),
    cards2: [0, 1, 2].map(i => /*#__PURE__*/React.createElement(CampCombatCard, {
      key: i,
      side: "p2",
      meta: p2Meta[i],
      live: p2Live && p2Live[i],
      oppTypes: p1Meta.map(m => m && m.type)
    }))
  })), /*#__PURE__*/React.createElement("aside", {
    className: "play-command-column camp-combat-controls",
    "aria-label": I18N.t("PIT_CONSOLE")
  }, !ready ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 12,
      color: "var(--alert)",
      textAlign: "center"
    }
  }, I18N.t(champ ? "CHAMP_NEED2" : "CAMP_NEED3")), /*#__PURE__*/React.createElement("button", {
    className: "btn btn-elec block lg",
    onClick: () => actions.setView("team")
  }, I18N.t("CAMP_GOTO_TEAM"))) : /*#__PURE__*/React.createElement(React.Fragment, null, blockFormation && /*#__PURE__*/React.createElement("fieldset", {
    className: "camp-own-order",
    disabled: playing
  }, /*#__PURE__*/React.createElement("legend", null, I18N.t("CAMP_ENCOUNTER_OWN")), /*#__PURE__*/React.createElement("p", {
    className: "camp-own-order-hint"
  }, I18N.t("CAMP_ENCOUNTER_OWN_HINT")), /*#__PURE__*/React.createElement("ol", {
    "aria-live": "polite"
  }, [...selectedBeasts, ...(champ ? [champ.beast] : [])].map((beast, i) => {
    const borrowed = Boolean(champ && i === CU.CHAMPION_SLOT);
    const name = D.displayName(beast);
    return /*#__PURE__*/React.createElement("li", {
      key: i,
      "data-front": i === 0 || undefined,
      "data-support": borrowed || undefined
    }, /*#__PURE__*/React.createElement("span", {
      className: "camp-own-slot"
    }, I18N.t("CAMP_ENCOUNTER_SLOT", i + 1)), /*#__PURE__*/React.createElement("img", {
      src: D.artFor(beast),
      alt: "",
      width: "44",
      height: "44",
      draggable: "false",
      onError: e => {
        const fallback = D.ART[beast.image_key];
        if (fallback && !e.currentTarget.dataset.fb) {
          e.currentTarget.dataset.fb = "1";
          e.currentTarget.src = fallback;
        }
      }
    }), /*#__PURE__*/React.createElement("strong", {
      title: name
    }, name), borrowed && /*#__PURE__*/React.createElement("small", null, I18N.t("CAMP_ENCOUNTER_OWN_SUPPORT")));
  })), /*#__PURE__*/React.createElement("div", {
    className: "camp-own-order-actions"
  }, [0, 1].slice(0, ownNeeded - 1).map(i => /*#__PURE__*/React.createElement("button", {
    key: i,
    type: "button",
    className: "btn ghost sm",
    onClick: () => swapPositions(i)
  }, I18N.t("CAMP_ENCOUNTER_SWAP", i + 1, i + 2))))), /*#__PURE__*/React.createElement(PostureSelect, {
    value: posture,
    onChange: setPosture,
    disabled: playing
  }), /*#__PURE__*/React.createElement("div", {
    className: "camp-entry-summary",
    "data-free": freeReady
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", null, I18N.t("CAMP_ENTRY_LABEL")), /*#__PURE__*/React.createElement("strong", null, !freeReady && /*#__PURE__*/React.createElement(TicketIcon, {
    s: 19
  }), I18N.t(freeReady ? "CAMP_ENTRY_FREE" : "CAMP_ENTRY_SILVER"))), !freeReady && /*#__PURE__*/React.createElement("small", null, I18N.t("CAMP_ENTRY_RESET", campFreeCompact((g.campaignFreeTs || 0) + 86400000 - Date.now())))), /*#__PURE__*/React.createElement("button", {
    className: "btn btn-fire block lg",
    "data-guide": "camp-fight",
    disabled: playing,
    onClick: startFight
  }, isBoss ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(window.IllustratedMark, {
    name: "campaign-boss",
    size: 25
  }), " ", bossName) : I18N.t("CAMP_FIGHT"))), !playing && /*#__PURE__*/React.createElement(window.ChampionRow, {
    champions: g.championsList,
    activeOwner: champ ? champ.owner_id || champ.owner_wallet : null,
    myWallet: g.wallet,
    myId: g.publicId,
    onPick: e => actions.championPickBorrow(e),
    onClear: () => actions.championClearBorrow()
  }))), /*#__PURE__*/React.createElement("div", {
    className: "camp-combat-log"
  }, /*#__PURE__*/React.createElement("div", {
    className: "panel oct",
    style: {
      border: "1px solid var(--line)",
      display: "flex",
      flexDirection: "column",
      minHeight: 240
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex between center arena-log-head",
    style: {
      padding: "12px 16px",
      borderBottom: "1px solid var(--line)"
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "h2",
    style: {
      fontSize: 14,
      color: "var(--fire)"
    }
  }, I18N.t("AR_LOG")), /*#__PURE__*/React.createElement("span", {
    className: "mono",
    style: {
      fontSize: 11,
      color: "var(--text-dim)"
    }
  }, "campaign://pve")), /*#__PURE__*/React.createElement("div", {
    className: "log",
    ref: logRef,
    style: {
      flex: 1,
      maxHeight: 300
    }
  }, logLines.length === 0 && /*#__PURE__*/React.createElement("div", {
    className: "lc-dim"
  }, "> ", I18N.t("CAMP_FIGHT"), "\u2026"), logLines.map((l, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    className: cx("log-line", l.cls)
  }, l.text))))), result && /*#__PURE__*/React.createElement(CampResultModal, {
    data: result,
    worldName: worldName,
    worldType: D.WORLDS[worldIndex].type,
    floorIndex: floorIndex,
    isBoss: isBoss,
    onClose: () => setResult(null),
    onNext: result.win && floorIndex < D.FLOORS_PER_WORLD - 1 ? () => {
      setResult(null);
      onCleared(floorIndex + 1);
    } : null,
    onRetry: () => {
      setResult(null);
    }
  }));
}
function CampResultModal({
  data,
  worldName,
  worldType,
  floorIndex,
  isBoss,
  onClose,
  onNext,
  onRetry
}) {
  const {
    win
  } = data;
  const starMax = D.STARS_PER_WORLD / D.FLOORS_PER_WORLD;
  const stars = Math.max(0, Math.min(starMax, data.stars || 0));
  const hasRewards = data.lockedGain > 0 || data.silver > 0 || data.gold > 0 || data.commission > 0;
  return /*#__PURE__*/React.createElement(Modal, {
    onClose: onClose,
    className: cx("camp-debrief", win ? "camp-debrief-win" : "camp-debrief-loss"),
    titleId: "camp-debrief-title",
    closeLabel: I18N.t("CLOSE"),
    openSound: null
  }, /*#__PURE__*/React.createElement("header", {
    className: "camp-debrief-hero"
  }, !win && worldType && /*#__PURE__*/React.createElement("img", {
    className: "camp-debrief-world-art",
    "data-world": worldType,
    src: campaignWorldArt(worldType),
    alt: ""
  }), !win && /*#__PURE__*/React.createElement("div", {
    className: "camp-debrief-signal",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("i", null), /*#__PURE__*/React.createElement("i", null), /*#__PURE__*/React.createElement("i", null)), /*#__PURE__*/React.createElement("div", {
    className: "camp-debrief-context"
  }, /*#__PURE__*/React.createElement("span", null, worldName), /*#__PURE__*/React.createElement("span", null, I18N.t("CAMP_FLOOR_N", floorIndex + 1)), isBoss && /*#__PURE__*/React.createElement("span", null, I18N.t("CAMP_ROUTE_BOSS"))), /*#__PURE__*/React.createElement("h1", {
    className: "h1",
    id: "camp-debrief-title"
  }, I18N.t(win ? "CAMP_VICTORY" : "CAMP_DEFEAT")), win && /*#__PURE__*/React.createElement("div", {
    className: "camp-debrief-stars",
    role: "img",
    "aria-label": I18N.t("CAMP_STARS_EARNED", stars)
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement(Stars, {
    n: stars,
    max: starMax,
    size: 25
  })))), /*#__PURE__*/React.createElement("div", {
    className: "camp-debrief-body"
  }, win && hasRewards && /*#__PURE__*/React.createElement("dl", {
    className: "camp-debrief-rewards"
  }, data.lockedGain > 0 && /*#__PURE__*/React.createElement(CampResRow, {
    fa: true,
    tone: "mint",
    label: I18N.t("PIT_RESULT_LOCKED"),
    value: "+" + fmt(data.lockedGain)
  }), data.silver > 0 && /*#__PURE__*/React.createElement(CampResRow, {
    tone: "silver",
    label: I18N.t("AR_SILVER"),
    value: "+" + fmt(data.silver),
    ticket: true
  }), data.gold > 0 && /*#__PURE__*/React.createElement(CampResRow, {
    tone: "gold",
    label: I18N.t("AR_GOLD"),
    value: "+" + fmt(data.gold),
    ticket: true
  }), data.commission > 0 && /*#__PURE__*/React.createElement(CampResRow, {
    fa: true,
    tone: "silver",
    label: I18N.t("CHAMP_COMMISSION_ROW", data.champName),
    value: fmt(data.commission)
  })), win && !hasRewards && /*#__PURE__*/React.createElement("p", {
    className: "camp-debrief-note"
  }, I18N.t("CAMP_RESULT_NO_REWARD")), !win && /*#__PURE__*/React.createElement("p", {
    className: "camp-debrief-note camp-debrief-recon"
  }, /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 24 24",
    width: "24",
    height: "24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.5",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M12 2.5 21 7.5v9l-9 5-9-5v-9zM7 11h10m-10 4h6m1-7h3"
  })), /*#__PURE__*/React.createElement("span", null, I18N.t("CAMP_RESULT_PREP_HINT"))), win && data.titleUnlocked && /*#__PURE__*/React.createElement("p", {
    className: "camp-debrief-award"
  }, I18N.t("CAMP_WORLD_CLEAR", I18N.t(data.titleUnlocked))), win && data.legend && /*#__PURE__*/React.createElement("p", {
    className: "camp-debrief-award"
  }, I18N.t("CAMP_ALL_CLEAR", I18N.t("CAMP_LEGEND_TITLE"))), /*#__PURE__*/React.createElement("div", {
    className: "camp-debrief-actions"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    autoFocus: true,
    className: "btn lg camp-debrief-primary",
    onClick: win ? onNext || onClose : onRetry
  }, !win && /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 20 20",
    width: "18",
    height: "18",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.6",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("path", {
    d: "m9 4-6 6 6 6M3 10h14"
  })), I18N.t(win ? onNext ? "CAMP_NEXT_FLOOR" : "CAMP_CONTINUE" : "CAMP_RESULT_BACK")))));
}
function CampResRow({
  label,
  value,
  tone,
  fa,
  ticket
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "camp-debrief-stat",
    "data-tone": tone
  }, /*#__PURE__*/React.createElement("dt", null, label), /*#__PURE__*/React.createElement("dd", null, fa && /*#__PURE__*/React.createElement(TokenIcon, {
    s: 16
  }), ticket && /*#__PURE__*/React.createElement(TicketIcon, {
    kind: tone,
    s: 30
  }), value, fa && " FA"));
}

/* ---------------- SÉLECTEUR D'ÉTAGE ---------------- */
function FloorSelect({
  worldIndex,
  onBack,
  onPickFloor
}) {
  const {
    g
  } = useFA();
  const stars = worldStarsArr(g, worldIndex);
  const worldName = I18N.t("CAMP_W" + (worldIndex + 1) + "_NAME");
  const total = stars.reduce((a, b) => a + b, 0);
  const world = D.WORLDS[worldIndex];
  // Défi hebdo de TOUS les étages clear : état SERVI par le serveur
  // (g.campaignWeekly, forme plate { "w-f": lastClearMs }). `now` lu une
  // fois par rendu — pas de ticker, le re-render au rechargement suffit.
  const now = Date.now();
  const progressFlat = {};
  stars.forEach((s, f) => {
    progressFlat[worldIndex + "-" + f] = s || 0;
  });
  const campaignWeekly = g.campaignWeekly || {};
  const nextFloor = stars.findIndex(n => !(n > 0));
  const cleared = stars.filter(n => n > 0).length;
  const worldArt = campaignWorldArt(world.type);
  return /*#__PURE__*/React.createElement("section", {
    className: "camp-route",
    "data-world": world.type,
    "aria-labelledby": "camp-route-title"
  }, /*#__PURE__*/React.createElement("header", {
    className: "camp-route-hero"
  }, /*#__PURE__*/React.createElement("div", {
    className: "camp-route-heading"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "camp-route-back",
    onClick: onBack
  }, I18N.t("CAMP_BACK_WORLDS")), /*#__PURE__*/React.createElement("span", {
    className: "camp-route-kicker"
  }, I18N.t("CAMP_ROUTE_WORLD", worldIndex + 1)), /*#__PURE__*/React.createElement("h2", {
    id: "camp-route-title"
  }, worldName), /*#__PURE__*/React.createElement("div", {
    className: "camp-route-status"
  }, /*#__PURE__*/React.createElement("span", null, I18N.t("CAMP_STARS", total, D.STARS_PER_WORLD)), /*#__PURE__*/React.createElement("span", null, I18N.t("CAMP_ROUTE_COUNT", cleared, D.FLOORS_PER_WORLD))), /*#__PURE__*/React.createElement("span", {
    className: "camp-route-meter",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("i", {
    style: {
      width: 100 * total / D.STARS_PER_WORLD + "%"
    }
  }))), /*#__PURE__*/React.createElement("img", {
    className: "camp-route-art",
    src: worldArt,
    alt: ""
  })), world.type === "MIX" && /*#__PURE__*/React.createElement("p", {
    className: "camp-route-mix"
  }, I18N.t("CAMP_ROUTE_MIX")), /*#__PURE__*/React.createElement("div", {
    className: "camp-floor-grid",
    role: "group",
    "aria-label": worldName
  }, Array.from({
    length: D.FLOORS_PER_WORLD
  }).map((_, i) => {
    const unlocked = floorUnlocked(stars, i),
      isBoss = i === D.BOSS_FLOOR,
      fs = stars[i] || 0;
    const next = unlocked && i === nextFloor;
    const label = I18N.t("CAMP_FLOOR_N", i + 1);
    const constraint = unlocked ? D.floorConstraint(worldIndex, i) : null;
    const weekly = D.floorWeeklyState(progressFlat, campaignWeekly, worldIndex, i, now);
    const status = !unlocked ? I18N.t("CAMP_ROUTE_AFTER", i) : I18N.t(next ? "CAMP_ROUTE_NEXT" : fs > 0 ? "CAMP_ROUTE_CLEAR" : "CAMP_MAP_OPEN");
    return /*#__PURE__*/React.createElement("button", {
      type: "button",
      key: i,
      disabled: !unlocked,
      "data-boss": isBoss,
      "data-next": next,
      "data-cleared": fs > 0,
      onClick: () => unlocked && onPickFloor(i),
      className: "camp-floor-card"
    }, /*#__PURE__*/React.createElement("span", {
      className: "camp-floor-head"
    }, /*#__PURE__*/React.createElement("strong", null, label), isBoss && /*#__PURE__*/React.createElement("b", null, I18N.t("CAMP_ROUTE_BOSS"))), /*#__PURE__*/React.createElement("span", {
      className: "camp-floor-state"
    }, status), unlocked && /*#__PURE__*/React.createElement("span", {
      className: "camp-floor-stars",
      "aria-label": I18N.t("CAMP_STARS", fs, D.STARS_PER_WORLD / D.FLOORS_PER_WORLD)
    }, /*#__PURE__*/React.createElement("span", {
      "aria-hidden": "true"
    }, /*#__PURE__*/React.createElement(Stars, {
      n: fs,
      size: 15
    }))), constraint && /*#__PURE__*/React.createElement("span", {
      className: "camp-floor-mod"
    }, /*#__PURE__*/React.createElement(ConstraintChip, {
      c: constraint,
      size: 10
    })), weekly.cleared && /*#__PURE__*/React.createElement(WeeklyBadge, {
      state: weekly,
      preview: D.weeklyRewardPreview(worldIndex, i)
    }));
  })), /*#__PURE__*/React.createElement("details", {
    className: "camp-route-help"
  }, /*#__PURE__*/React.createElement("summary", null, I18N.t("CAMP_ROUTE_TICKETS")), /*#__PURE__*/React.createElement("p", null, I18N.t("CAMP_ROUTE_TICKET_HINT", D.ECON.MILESTONE_EVERY, D.ECON.TICKET_SILVER_PER_MS))));
}

/* ---------------- SÉLECTEUR DE MONDE ---------------- */
function WorldSelect({
  onPickWorld
}) {
  const {
    g
  } = useFA();
  const allStars = totalStarsAll(g);
  return /*#__PURE__*/React.createElement("section", {
    className: "world-section chronicle-map",
    "aria-labelledby": "chronicle-title"
  }, /*#__PURE__*/React.createElement("header", {
    className: "chronicle-header"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
    className: "chronicle-kicker"
  }, I18N.t('DS_WORLDS')), /*#__PURE__*/React.createElement("h2", {
    id: "chronicle-title"
  }, I18N.t('DS_CHAPTERS'))), /*#__PURE__*/React.createElement("div", {
    className: "chronicle-total"
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }, "\u2605"), /*#__PURE__*/React.createElement("strong", null, fmt(allStars)), /*#__PURE__*/React.createElement("small", null, I18N.t('CAMP_MAP_TOTAL')))), /*#__PURE__*/React.createElement("div", {
    className: "world-track"
  }, D.WORLDS.map((w, i) => {
    const total = worldStarTotal(g, w.id),
      unlocked = allStars >= w.starsReq;
    const name = I18N.t('CAMP_W' + (w.id + 1) + '_NAME');
    const complete = total >= D.STARS_PER_WORLD;
    const mark = unlocked ? complete ? 'CAMP_MAP_COMPLETE' : 'CAMP_MAP_OPEN' : 'CAMP_MAP_LOCKED';
    const starLine = unlocked ? I18N.t('CAMP_STARS', total, D.STARS_PER_WORLD) : I18N.t('CAMP_MAP_REQUIREMENT', w.starsReq);
    return /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "world-item chronicle-world",
      key: w.id,
      "data-world": w.type,
      disabled: !unlocked,
      "aria-label": name + ' · ' + I18N.t(mark) + ' · ' + starLine,
      onClick: () => onPickWorld(w.id)
    }, /*#__PURE__*/React.createElement("span", {
      className: "chronicle-world-top"
    }, /*#__PURE__*/React.createElement("b", null, String(i + 1).padStart(2, '0')), /*#__PURE__*/React.createElement("small", null, I18N.t(mark))), /*#__PURE__*/React.createElement("span", {
      className: "chronicle-art"
    }, /*#__PURE__*/React.createElement("img", {
      src: campaignWorldArt(w.type),
      alt: ""
    })), /*#__PURE__*/React.createElement("span", {
      className: "chronicle-caption"
    }, /*#__PURE__*/React.createElement("strong", null, name), /*#__PURE__*/React.createElement("span", {
      className: "world-state"
    }, starLine), /*#__PURE__*/React.createElement("span", {
      className: "chronicle-meter",
      "aria-hidden": "true"
    }, /*#__PURE__*/React.createElement("i", {
      style: {
        width: Math.min(100, 100 * (unlocked ? total / D.STARS_PER_WORLD : allStars / w.starsReq)) + '%'
      }
    }))));
  })), /*#__PURE__*/React.createElement(CampaignTitles, null));
}
function CampaignTitles() {
  const {
    g
  } = useFA();
  const titles = g.campaignTitles || [];
  return /*#__PURE__*/React.createElement("div", {
    className: "chronicle-titles"
  }, /*#__PURE__*/React.createElement("h3", null, I18N.t("CAMP_TITLES")), titles.length === 0 ? /*#__PURE__*/React.createElement("div", {
    className: "chronicle-titles-empty",
    style: {
      fontSize: 12
    }
  }, I18N.t("CAMP_NO_TITLES")) : /*#__PURE__*/React.createElement("div", {
    className: "flex gap8 wrap"
  }, titles.map(tk => /*#__PURE__*/React.createElement("span", {
    key: tk,
    className: "pill",
    style: {
      color: tk === "CAMP_LEGEND_TITLE" ? "var(--fire)" : "var(--gold)"
    }
  }, tk === "CAMP_LEGEND_TITLE" ? "👑 " : "★ ", I18N.t(tk)))));
}

/* ---------------- RACINE CAMPAGNE ---------------- */
function Campaign() {
  // nav interne : { screen: "worlds" | "floors" | "combat", world, floor }
  const [nav, setNav] = useState({
    screen: "worlds",
    world: 0,
    floor: 0
  });
  if (nav.screen === "combat") {
    return /*#__PURE__*/React.createElement(CampaignCombat, {
      key: nav.world + "-" + nav.floor,
      worldIndex: nav.world,
      floorIndex: nav.floor,
      onBack: () => setNav({
        screen: "floors",
        world: nav.world,
        floor: 0
      }),
      onCleared: nextFloor => setNav({
        screen: "combat",
        world: nav.world,
        floor: nextFloor
      })
    });
  }
  return /*#__PURE__*/React.createElement(React.Fragment, null, window.FA_LOCAL_PREVIEW && /*#__PURE__*/React.createElement(window.PreviewTools, null), nav.screen === "floors" ? /*#__PURE__*/React.createElement(FloorSelect, {
    worldIndex: nav.world,
    onBack: () => setNav({
      screen: "worlds",
      world: 0,
      floor: 0
    }),
    onPickFloor: f => setNav({
      screen: "combat",
      world: nav.world,
      floor: f
    })
  }) : /*#__PURE__*/React.createElement(WorldSelect, {
    onPickWorld: w => setNav({
      screen: "floors",
      world: w,
      floor: 0
    })
  }));
}
Object.assign(window, {
  Campaign
});
})();
