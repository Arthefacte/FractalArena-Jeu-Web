/* Généré par tools/precompile.mjs depuis fosse.jsx — NE PAS ÉDITER. */
(function () {
/* ============================================================
   FRACTAL ARENA — La Fosse screen (combat solo / paris vs maison)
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
  TokenIcon,
  TicketIcon,
  LpBadge,
  CombatJournal
} = window;
const {
  cosmeticEnemyScale
} = window.FA_COSMETIC;
const {
  loopDecision
} = window.FA_LOOP;

// Mise en page dédiée au poste de combat. PotLigne reste inchangé ailleurs.
function PitPotCard({
  etat
}) {
  const r = etat && window.FA_POT ? window.FA_POT.resume(etat) : null;
  if (!r) return null;
  const e = etat.eligibility;
  const h = React.createElement;
  const validCount = v => (typeof v === "number" || typeof v === "string" && /^[0-9]+$/.test(v)) && Number.isSafeInteger(Number(v)) && Number(v) >= 0;
  const knownDays = validCount(e.days_qualified);
  const closed = e.cycle_closed === true;
  const knownToday = typeof e.task_done_today === "boolean";
  const knownFights = validCount(e.paid_fights_today) && validCount(e.fights_required) && Number(e.fights_required) > 0;
  let detail = null;
  if (!r.verifie) detail = I18N.t("POT_LINE_WALLET");else if (closed) detail = I18N.t("PIT_POT_CLOSED");else if (!r.eligible && knownFights) detail = I18N.t("POT_LINE_COMBATS", r.faits, r.requis);else if (!knownDays || !knownToday) detail = I18N.t("PIT_POT_UNKNOWN");
  return h("div", {
    className: "pit-pot pit-pot-card",
    role: "status"
  }, h("div", {
    className: "pit-pot-head"
  }, h("span", {
    className: "pit-pot-name"
  }, I18N.t("BB_POOL_KIND_POT")), r.verifie && r.eligible && h("span", {
    className: "pit-pot-eligible"
  }, "✓ ", I18N.t("PIT_POT_ELIGIBLE"))), r.verifie && r.eligible && knownDays ? h(React.Fragment, null, h("div", {
    className: "pit-pot-grid"
  }, h("div", {
    className: "pit-pot-days"
  }, h("strong", null, r.jours), h("span", null, I18N.t("PIT_POT_DAYS"))), h("div", {
    className: "pit-pot-today",
    "data-done": !closed && knownToday && r.tache_du_jour
  }, h("span", null, I18N.t(closed ? "PIT_POT_CYCLE" : "PIT_POT_TODAY")), h("b", null, I18N.t(closed ? "PIT_POT_CLOSED_SHORT" : !knownToday ? "PIT_POT_UNKNOWN_SHORT" : r.tache_du_jour ? "PIT_POT_DONE" : "PIT_POT_PENDING")))), h("p", {
    className: "pit-pot-rule"
  }, detail || I18N.t("PIT_POT_SHARE"))) : h("div", {
    className: "pit-pot-detail",
    style: {
      color: r.verifie ? "var(--gold)" : "var(--alert)"
    }
  }, detail || I18N.t("PIT_POT_UNKNOWN")));
}

// Formate une durée en ms vers HH:MM:SS (borné à 0).
// NB : nom unique — le scope global est partagé entre les .jsx et quests.jsx
// définit déjà un fmtCountdown(sec) qui sinon écraserait celui-ci.
function fmtFreeCountdown(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(s / 3600)).padStart(2, "0");
  const m = String(Math.floor(s % 3600 / 60)).padStart(2, "0");
  const sec = String(s % 60).padStart(2, "0");
  return `${h}:${m}:${sec}`;
}

// Avantage de type d'une bête face à l'équipe adverse (cf. spec §1.3).
// Renvoie une flèche verte ↑ si la bête bat un type adverse (×1.25), une
// flèche rouge ↓ si un type adverse la bat (×0.80), ou null si neutre.
// L'avantage prime sur le désavantage quand les deux coexistent.
function typeAdvInfo(myType, oppMeta) {
  if (!myType || !oppMeta) return null;
  let strongVs = null,
    weakVs = null;
  for (const m of oppMeta) {
    if (!m || !m.type) continue;
    const mult = D.getTypeMultiplier(myType, m.type);
    if (mult > 1 && !strongVs) strongVs = m.type;else if (mult < 1 && !weakVs) weakVs = m.type;
  }
  const L = D.TYPE_LABEL;
  if (strongVs) return {
    arrow: "▲",
    color: "var(--success)",
    tip: I18N.t("AR_TYPE_ADV", L[myType] || myType, L[strongVs] || strongVs)
  };
  if (weakVs) return {
    arrow: "▼",
    color: "var(--alert)",
    tip: I18N.t("AR_TYPE_DIS", L[myType] || myType, L[weakVs] || weakVs)
  };
  return null;
}
function CombatCard({
  meta,
  live,
  side,
  cref,
  oppMeta,
  scale = 1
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
  const frac = live ? live.maxHp > 0 ? live.hp / live.maxHp : 0 : 1;
  const dead = live && !live.alive;
  return /*#__PURE__*/React.createElement("div", {
    className: cx("card", "battle-entity-skin", dead && "dead"),
    ref: cref,
    style: {
      "--rc": rc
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
    }
  })), /*#__PURE__*/React.createElement("div", {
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
    const adv = typeAdvInfo(meta.type, oppMeta);
    if (!adv) return null;
    return /*#__PURE__*/React.createElement("span", {
      title: adv.tip,
      style: {
        color: adv.color,
        fontSize: 12,
        lineHeight: 1,
        fontWeight: 700,
        flex: "none"
      }
    }, adv.arrow);
  })()), /*#__PURE__*/React.createElement("div", {
    className: "cpreset",
    style: {
      color: D.PRESET_COLORS[meta.preset]
    }
  }, presetLabel(meta.preset))), /*#__PURE__*/React.createElement("div", {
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
  }, D.fmtStat(Math.round((live ? Math.max(0, live.hp) : meta.maxHp) * scale)), "/", D.fmtStat(Math.round((live ? live.maxHp : meta.maxHp) * scale)))), /*#__PURE__*/React.createElement(Bar, {
    frac: frac,
    kind: "hp"
  })), side === "p1" && meta.xpMax > 0 && /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 6
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "bar-label"
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      color: "var(--elec)"
    }
  }, "XP"), /*#__PURE__*/React.createElement("span", {
    style: {
      color: "var(--text)"
    }
  }, meta.xp, "/", meta.xpMax)), /*#__PURE__*/React.createElement(Bar, {
    frac: Math.min(1, (meta.xp || 0) / meta.xpMax),
    kind: "xp"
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
    title: String(Math.round(v * scale))
  }, D.fmtStat(Math.round(v * scale))))))));
}

// Pastilles d'armement des boosts — directement dans la Fosse : un tap arme ou
// désarme (persisté serveur) ; le compteur affiche les charges restantes. Un boost
// désarmé ne se consomme JAMAIS, même avec des charges en stock.
function BoostPills() {
  const {
    g,
    actions,
    toast
  } = useFA();
  const [busy, setBusy] = useState(null);
  const defs = [{
    key: "xp_boost",
    label: I18N.t("BO_XP_NAME"),
    color: "var(--gold)"
  }, {
    key: "lucky_strike",
    label: I18N.t("BO_LUCKY_NAME"),
    color: "var(--fire)"
  }, {
    key: "momentum",
    label: I18N.t("BO_MOM_NAME"),
    color: "#9B5CFF"
  }, {
    key: "catalyst",
    label: I18N.t("BO_CAT_NAME"),
    color: "var(--success)"
  }];
  async function tap(key) {
    if (busy) return;
    // Sans charge, rien à activer — même garde que le serveur (no_charges).
    if (!g.boostsArmed[key] && (g.boosts[key] || 0) <= 0) {
      toast(I18N.t("BO_NO_CHARGES"), "bad");
      return;
    }
    setBusy(key);
    const r = await actions.toggleBoost(key, !g.boostsArmed[key]);
    setBusy(null);
    if (!r.ok) {
      toast(I18N.localizeServerError(r.reason), "bad");
      return;
    }
    toast(I18N.t(r.armed ? "BO_ARMED_ON" : "BO_ARMED_OFF"), r.armed ? "good" : "info");
  }
  return /*#__PURE__*/React.createElement("section", {
    className: "pit-supplies",
    "aria-labelledby": "pit-boost-title"
  }, /*#__PURE__*/React.createElement("h3", {
    id: "pit-boost-title"
  }, I18N.t("PIT_BOOSTS")), /*#__PURE__*/React.createElement("div", {
    className: "pit-boost-grid"
  }, defs.map(d => {
    const n = g.boosts[d.key] || 0,
      armed = g.boostsArmed[d.key] === true;
    return /*#__PURE__*/React.createElement("button", {
      type: "button",
      key: d.key,
      style: {
        "--boost-ink": d.color
      },
      onClick: () => tap(d.key),
      disabled: busy !== null || !armed && n <= 0,
      "aria-pressed": armed,
      title: I18N.t("PIT_BOOST_HINT")
    }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("i", {
      "aria-hidden": "true"
    }), d.label), /*#__PURE__*/React.createElement("b", null, n));
  })));
}
function PitReport({
  g
}) {
  const t = I18N.t,
    eco = D.ECON;
  const locale = {
    FR: "fr-FR",
    EN: "en-US",
    ZH: "zh-CN"
  }[g.lang] || "fr-FR";
  const number = new Intl.NumberFormat(locale);
  const fmtValue = n => number.format(n);
  const [reportOpen, setReportOpen] = React.useState(false);
  const Flow = window.FA_UI_NUMBERFLOW?.Counter;
  const recordCount = n => reportOpen && Flow && Number.isSafeInteger(n) && n >= 0 ? /*#__PURE__*/React.createElement(Flow, {
    value: n,
    locale: locale
  }) : fmtValue(n);
  const {
    wins,
    losses
  } = g.session;
  const total = wins + losses;
  const winRate = new Intl.NumberFormat(locale, {
    style: "percent"
  }).format(total ? wins / total : 0);
  const completed = g.totalFights % eco.MILESTONE_EVERY;
  const next = eco.MILESTONE_EVERY - completed;
  const track = (label, value, max) => /*#__PURE__*/React.createElement("div", {
    className: "pit-report-track",
    role: "meter",
    "aria-label": label,
    "aria-valuemin": 0,
    "aria-valuemax": max,
    "aria-valuenow": value,
    style: {
      "--report-fill": 100 * value / max + "%"
    }
  }, /*#__PURE__*/React.createElement("i", {
    "aria-hidden": "true"
  }));
  const tiers = [{
    key: "silver",
    label: t("AR_SILVER"),
    max: eco.LOOP_SILVER_MAX,
    used: g.loopSilverToday,
    tickets: g.ticketsSilver
  }, {
    key: "gold",
    label: t("AR_GOLD"),
    max: eco.LOOP_GOLD_MAX,
    used: g.loopGoldToday,
    tickets: g.ticketsGold
  }];
  return /*#__PURE__*/React.createElement("details", {
    className: "pit-report",
    onToggle: e => setReportOpen(e.currentTarget.open)
  }, /*#__PURE__*/React.createElement("summary", {
    className: "pit-report-summary"
  }, /*#__PURE__*/React.createElement("img", {
    className: "pit-report-mark",
    src: "assets/nav-icons/citadel/pit-report.webp",
    width: "32",
    height: "32",
    alt: "",
    decoding: "async"
  }), /*#__PURE__*/React.createElement("span", {
    className: "pit-report-title"
  }, t("PIT_REPORT")), /*#__PURE__*/React.createElement("span", {
    className: "pit-report-rate"
  }, /*#__PURE__*/React.createElement("b", null, winRate), /*#__PURE__*/React.createElement("span", null, t("PIT_REPORT_RATE"))), /*#__PURE__*/React.createElement("svg", {
    className: "pit-report-caret",
    viewBox: "0 0 12 12",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.5",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("path", {
    d: "m3 4.5 3 3 3-3"
  }))), /*#__PURE__*/React.createElement("div", {
    className: "pit-report-body"
  }, /*#__PURE__*/React.createElement("dl", {
    className: "pit-report-pair pit-report-record"
  }, /*#__PURE__*/React.createElement("div", {
    "data-tone": "win"
  }, /*#__PURE__*/React.createElement("dt", null, t("PIT_REPORT_WINS")), /*#__PURE__*/React.createElement("dd", null, recordCount(wins))), /*#__PURE__*/React.createElement("div", {
    "data-tone": "loss"
  }, /*#__PURE__*/React.createElement("dt", null, t("PIT_REPORT_LOSSES")), /*#__PURE__*/React.createElement("dd", null, recordCount(losses)))), /*#__PURE__*/React.createElement("section", {
    className: "pit-report-milestone"
  }, /*#__PURE__*/React.createElement("div", {
    className: "pit-report-line"
  }, /*#__PURE__*/React.createElement("h3", null, t("PIT_REPORT_MILESTONE")), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", null, fmtValue(next)), " ", t(next === 1 ? "PIT_REPORT_LEFT_ONE" : "PIT_REPORT_LEFT"))), track(t("PIT_REPORT_MILESTONE"), completed, eco.MILESTONE_EVERY)), /*#__PURE__*/React.createElement("section", {
    className: "pit-report-section"
  }, /*#__PURE__*/React.createElement("h3", null, t("PIT_REPORT_LOOPS")), /*#__PURE__*/React.createElement("div", {
    className: "pit-report-pair"
  }, tiers.map(({
    key,
    label,
    max,
    used
  }) => {
    const left = Math.max(0, Math.min(max, max - (used || 0)));
    return /*#__PURE__*/React.createElement("div", {
      key: key,
      className: "pit-report-quota",
      "data-tier": key
    }, /*#__PURE__*/React.createElement("div", {
      className: "pit-report-line"
    }, /*#__PURE__*/React.createElement("span", null, label), /*#__PURE__*/React.createElement("b", null, fmtValue(left), /*#__PURE__*/React.createElement("small", null, " / ", fmtValue(max)))), track(t(key === "silver" ? "PIT_REPORT_SILVER_LOOP" : "PIT_REPORT_GOLD_LOOP"), left, max));
  }))), /*#__PURE__*/React.createElement("section", {
    className: "pit-report-section"
  }, /*#__PURE__*/React.createElement("h3", null, t("PIT_REPORT_TICKETS")), /*#__PURE__*/React.createElement("dl", {
    className: "pit-report-pair pit-report-tickets"
  }, tiers.map(({
    key,
    label,
    tickets
  }) => /*#__PURE__*/React.createElement("div", {
    key: key,
    "data-tier": key
  }, /*#__PURE__*/React.createElement("dt", null, /*#__PURE__*/React.createElement(TicketIcon, {
    kind: key,
    s: 21
  }), label), /*#__PURE__*/React.createElement("dd", null, fmtValue(tickets ?? 0))))))));
}
function Fosse() {
  const {
    g,
    actions,
    toast,
    loopPass
  } = useFA();
  const [tutorialFirstWin, setTutorialFirstWin] = useState(() => window.FA_GUIDE_LOCK?.step === "d_win");
  useEffect(() => {
    const read = () => setTutorialFirstWin(window.FA_GUIDE_LOCK?.step === "d_win");
    window.addEventListener("fa-guide-lock", read);
    read();
    return () => window.removeEventListener("fa-guide-lock", read);
  }, []);
  // Référence vivante vers l'état : la chaîne de la boucle (settleBattle → playFight)
  // réutilise sa closure de départ ; sans ce ref, le roster (niveau/stats) reste figé
  // au lancement du Loop et l'affichage "recule" après une montée de niveau.
  const gRef = useRef(g);
  gRef.current = g;
  // Cagnotte : le compteur du jour (150 combats de Fosse payants, wallet vérifié on-chain).
  // Affiché dans le panneau d'action parce que c'est le seul endroit où le joueur peut
  // encore changer son sort le jour du tirage — une règle qu'on ne peut pas lire est une
  // règle qui n'existe pas.
  const pot = usePotEligibility(g.wallet, g.authToken);
  const selectedBeasts = g.selected.map(id => g.roster.find(b => b.id === id)).filter(Boolean);
  const ready = selectedBeasts.length === 3;
  const [betTier, setBetTier] = useState("");
  const [playing, setPlaying] = useState(false);
  const [loop, setLoop] = useState(false);
  const [pcBudget, setPcBudget] = useState("");
  const [pcMinutes, setPcMinutes] = useState("");
  const [pcStopReason, setPcStopReason] = useState("");
  const [mobileBudget, setMobileBudget] = useState("");
  const mobilePlan = window.FA_LOOP.mobileLoopLimit(Number(mobileBudget));
  const [mobileFunding, setMobileFunding] = useState("liquid");
  const [mobileConsent, setMobileConsent] = useState(false);
  const mobile = loopPass?.mobile;
  // New sessions have an independent, non-persisted funding choice.
  useEffect(() => {
    setMobileFunding("liquid");
    setMobileConsent(false);
  }, [g.wallet, g.authToken, mobile?.run?.run_id]);
  useEffect(() => setMobileConsent(false), [g.selected.join(","), betTier]);
  const pendingMobilePlan = mobile?.pendingConfig ? window.FA_LOOP.mobileLoopLimit(mobile.pendingConfig.budget) : null;
  const mobileBlocking = !!(mobile?.live || mobile?.pending);
  const desktop = window.FA_LOOP.desktopBackgroundAllowed(navigator, window.matchMedia("(hover:hover) and (pointer:fine)"));
  const nextLoopTimer = useRef(null);
  const pcEligible = !!(loopPass?.active && desktop);
  const [p1Live, setP1Live] = useState(null);
  const [p2Live, setP2Live] = useState(null);
  const [p1Meta, setP1Meta] = useState(() => selectedBeasts.map(b => beastMeta(b, g.rarityXpV2)));
  const [p2Meta, setP2Meta] = useState([null, null, null]);
  const [p2Scale, setP2Scale] = useState([1, 1, 1]);
  const [logLines, setLogLines] = useState([]);
  const [result, setResult] = useState(null);
  const [round, setRound] = useState(0);
  const loopRef = useRef(false);
  const loopOwner = useRef({});
  const loopConfig = useRef(null);
  const surfaces = window.FA_LOOP.backgroundSurfaces({
    desktop,
    passActive: !!loopPass?.active,
    serverEntitled: !!mobile?.entitled,
    live: mobile?.live,
    pending: mobile?.pending,
    tier: betTier,
    legacyRunning: !!(loop && loopConfig.current?.limit)
  });
  const showMobile = surfaces.durable;
  const livePass = useRef(loopPass);
  livePass.current = loopPass;
  function stopLoop(reason) {
    if (nextLoopTimer.current !== null) {
      clearTimeout(nextLoopTimer.current);
      nextLoopTimer.current = null;
    }
    if (loopConfig.current?.limit) setPcStopReason(typeof reason === "string" ? reason : I18N.t("LP_PC_STOPPED"));
    loopRef.current = false;
    setLoop(false);
    loopConfig.current = null;
    livePass.current?.unregister(loopOwner.current);
  }
  const runIdRef = useRef(0);
  const stepRef = useRef(null);
  const replay = useRef(null);
  if (!replay.current) replay.current = window.FA_REPLAY.createReplayClock();
  useEffect(() => () => replay.current.dispose(), []);
  const battleRef = useRef(null);
  const requestPendingRef = useRef(false);
  const p1Refs = useRef([]);
  const p2Refs = useRef([]);
  const boardRef = useRef(null);
  function scheduleLoop(ms) {
    if (loopConfig.current?.limit) {
      if (nextLoopTimer.current !== null) clearTimeout(nextLoopTimer.current);
      nextLoopTimer.current = setTimeout(() => {
        nextLoopTimer.current = null;
        if (loopRef.current) playFight(true);
      }, ms);
    } else stepRef.current = replay.current.schedule(() => {
      if (loopRef.current) playFight(true);
    }, ms);
  }
  // An already-settled server result needs no animation in a hidden PC window.
  const visibilitySettleRef = useRef(null);
  visibilitySettleRef.current = () => {
    if (document.hidden && loopConfig.current?.limit && battleRef.current) {
      stopBattle();
      settleBattle();
    }
  };
  useEffect(() => {
    const onVisibility = () => visibilitySettleRef.current?.();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);
  function beastMeta(b, rarityXpV2) {
    // xp/xpMax : la jauge d'XP des cartes joueur — resynchronisée à chaque combat
    // (playFight relit le roster vivant), donc elle avance au fil de la loop.
    return b ? {
      name: D.displayName(b),
      type: b.type,
      rarity: b.rarity,
      image_key: b.image_key,
      rank: b.rank,
      fusion_art: b.fusion_art,
      preset: b.preset,
      level: b.level,
      xp: b.xp || 0,
      xpMax: D.xpToNext(b, rarityXpV2),
      maxHp: D.eff(b, "hp"),
      atk: D.eff(b, "atk"),
      def: D.eff(b, "def"),
      spd: D.eff(b, "spd"),
      mag: D.eff(b, "mag")
    } : null;
  }

  // keep idle preview synced with selection
  useEffect(() => {
    if (!playing) {
      setP1Meta(selectedBeasts.map(b => beastMeta(b, g.rarityXpV2)));
      setP1Live(selectedBeasts.map(b => ({
        hp: D.eff(b, "hp"),
        maxHp: D.eff(b, "hp"),
        alive: true
      })));
    }
  }, [g.selected.join(","), g.roster, playing]);

  // Un combat en cours de résolution ne se fait pas interrompre par une bulle de
  // quiz : on marque l'application occupée le temps du déroulé (quiz.jsx lit le
  // drapeau `fa-busy` sur <body>), et on le retire aussi au démontage.
  useEffect(() => {
    const set = window.FA_SET_BUSY;
    if (set) set("fosse", playing && g.view === "fosse");
    return () => {
      if (set) set("fosse", false);
    };
  }, [playing, g.view]);

  // cleanup on unmount
  useEffect(() => () => {
    loopRef.current = false;
    if (nextLoopTimer.current !== null) clearTimeout(nextLoopTimer.current);
    livePass.current?.unregister(loopOwner.current);
    runIdRef.current++;
    if (stepRef.current) replay.current.cancel();
    // Quitter l'écran pendant un replay : le serveur a DÉJÀ réglé le combat (mise
    // prélevée, solde final dans serverFight) mais seul settleBattle applique ce
    // solde et libère serverFight. Sans ce règlement, le solde affiché reste faux
    // (mise partie, gain jamais crédité) et reveillePools (app.jsx) court-circuite
    // le ticker de rachat tant que serverFight n'est pas null. On règle donc ici
    // le strict nécessaire — pas de log ni de pop d'XP (composant démonté), et
    // surtout pas de suite de boucle.
    const ctx = battleRef.current;
    if (ctx) {
      battleRef.current = null;
      const {
        battle,
        isLoopRun,
        free,
        effTier,
        bet
      } = ctx;
      actions.resolveFight({
        win: battle.winner === "p1",
        free,
        betTier: effTier,
        betAmount: bet.betAmount,
        fromLocked: bet.fromLocked,
        isLoop: isLoopRun,
        fightRequest: bet.fightRequest
      });
      // Le joueur quitte l'écran en plein rejeu : le guide rattrape son retard
      // tout de suite (sinon il attendrait le filet de sécurité de 90 s).
      if (window.FA_COMBAT_VU) window.FA_COMBAT_VU();
    }
  }, []);
  function log(text, cls, kind, amount) {
    setLogLines(L => [...L.slice(-120), {
      text,
      cls,
      kind,
      amount
    }]);
  }
  function stopBattle() {
    if (stepRef.current) {
      replay.current.cancel();
      stepRef.current = null;
    }
  }

  // Begin one fight. Uses a setTimeout-driven stepper (robust under Babel transform).
  async function playFight(isLoopRun) {
    if (requestPendingRef.current || battleRef.current) return;
    const fresh = gRef.current;
    const opted = !!(isLoopRun && loopConfig.current?.limit);
    const background = !!fresh.view && fresh.view !== "fosse" || typeof document !== "undefined" && document.hidden && opted;
    if (opted) {
      const c = loopConfig.current,
        stake = D.ECON.BET[betTier] || 0;
      const limit = window.FA_LOOP.limitDecision(c.limit, stake);
      if (limit !== "go") {
        stopLoop(I18N.t(limit === "duration" ? "LP_PC_STOP_TIME" : "LP_PC_STOP_LIMIT"));
        return;
      }
      if (!livePass.current?.entitled() || c.wallet !== fresh.wallet || c.token !== fresh.authToken || c.team !== fresh.selected.join(",") || c.tier !== betTier || c.locked !== fresh.useLocked) {
        stopLoop(I18N.t("LP_PC_STOP_CHANGED"));
        return;
      }
    }
    if (!background && livePass.current?.entitled() && livePass.current?.busy()) {
      if (isLoopRun && loopRef.current) scheduleLoop(500);else toast(I18N.t("LP_LOOP_BUSY"), "info");
      return;
    }
    if (background) {
      const c = loopConfig.current,
        pass = livePass.current;
      const decision = window.FA_LOOP.backgroundDecision({
        running: !!(isLoopRun && loopRef.current && c),
        entitled: !!pass?.entitled(),
        sameSession: c?.wallet === fresh.wallet && c?.token === fresh.authToken,
        visible: !document.hidden,
        allowHidden: opted && window.FA_LOOP.desktopBackgroundAllowed(navigator, window.matchMedia("(hover:hover) and (pointer:fine)")),
        sameTeam: c?.team === fresh.selected.join(",") && fresh.selected.length === 3 && fresh.selected.every(id => fresh.roster.some(b => b.id === id)),
        sameBet: c?.tier === betTier && c?.locked === fresh.useLocked,
        foregroundBusy: !!pass?.busy(),
        view: fresh.view
      });
      if (decision === "stop") {
        stopLoop();
        return;
      }
      if (decision === "pause") {
        scheduleLoop(500);
        return;
      }
    }
    if (fresh.selected.length !== 3) {
      stopLoop();
      toast(I18N.t("AR_NEED3"), "bad");
      return;
    }
    if (!fresh.wallet) {
      stopLoop();
      toast(I18N.t("OB_WALLET_REQUIRED"), "bad");
      return;
    }
    if (isLoopRun && !loopRef.current) return;
    if ((background || opted) && !loopDecision(fresh, betTier, D.ECON).go) {
      stopLoop(I18N.t("AR_INSUFF"));
      return;
    }
    const free = betTier === "" && (fresh.freeFights > 0 || tutorialFirstWin && !isLoopRun);
    if (betTier === "" && !free) {
      toast(I18N.t("AR_PICK_BET"), "bad");
      return;
    }
    requestPendingRef.current = true;
    setPlaying(true); // disable the wager button before the network request
    const requestRunId = runIdRef.current;
    let bet;
    try {
      bet = await actions.callFight({
        free,
        betTier,
        isLoop: isLoopRun,
        background
      });
    } catch (e) {
      bet = {
        ok: false,
        reason: "Erreur réseau"
      };
    } finally {
      requestPendingRef.current = false;
    }
    if (requestRunId !== runIdRef.current) {
      // Server may have settled while this screen was unmounted. Apply its
      // authoritative response once; do not start a replay or a new loop.
      if (bet.ok) {
        const settled = actions.resolveFight({
          win: bet.won,
          free,
          betTier: bet.betTier,
          betAmount: bet.betAmount,
          fromLocked: bet.fromLocked,
          isLoop: isLoopRun,
          fightRequest: bet.fightRequest
        });
        if (settled && window.FA_COMBAT_VU) window.FA_COMBAT_VU();
      }
      return;
    }
    if (!bet.ok) {
      setPlaying(false);
      // bete_en_expedition : garde serveur des Expéditions — code traduit, pas brut.
      const msg = bet.reason ? I18N.localizeServerError(bet.reason) : I18N.t("AR_INSUFF");
      toast(msg, "bad");
      if (isLoopRun) {
        stopLoop(msg);
      }
      return;
    }
    if (bet.note) toast(bet.note, "info");
    const effTier = bet.betTier;
    setResult(null);
    if (!isLoopRun) setLogLines([]);

    // Le serveur a joué le combat : on rejoue sa séquence d'events et son équipe adverse
    const enemies = bet.enemy || [];
    const events = bet.events || [];
    // Roster VIVANT (via gRef) — sinon la closure du Loop fige niveau/stats au démarrage
    // de la boucle, et l'affichage du joueur "recule" d'un niveau après une montée serveur.
    const liveSelected = gRef.current.selected.map(id => gRef.current.roster.find(b => b.id === id)).filter(Boolean);
    const playerBeasts = liveSelected.length === 3 ? liveSelected : selectedBeasts;
    const xpRules = gRef.current.rarityXpV2;
    setP1Meta(playerBeasts.map(b => beastMeta(b, xpRules)));
    setP2Meta(enemies.map(b => beastMeta(b, xpRules)));
    setP2Scale(cosmeticEnemyScale(enemies, playerBeasts));
    const battle = {
      events,
      winner: bet.won ? "p1" : "p2"
    };
    if (events.length) {
      setP1Live(events[0]?.state?.p1);
      setP2Live(events[0]?.state?.p2);
    }
    if (free) log(I18N.t("L_FREE"), "lc-green");else log(I18N.t("L_BET", I18N.t("AR_" + effTier.toUpperCase()), bet.betAmount), "lc-gold");
    log(I18N.t("L_START"), "lc-elec");
    const spd = gRef.current.options.speed || 1;
    const baseDelay = 165; // animations toujours actives : cadence plancher du déroulé de combat
    battleRef.current = {
      battle,
      i: 0,
      isLoopRun,
      free,
      effTier,
      bet,
      spd,
      baseDelay
    };
    stopBattle();
    if (opted && document.hidden) {
      settleBattle();
      return;
    }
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
      settleBattle();
      return;
    }
    const ev = battle.events[ctx.i++];
    const hidden = gRef.current.view !== "fosse" || document.hidden;
    let delay = baseDelay / spd;
    if (window.FA_SIGNATURES?.isSignature(ev)) {
      if (ev.state) {
        setP1Live(ev.state.p1);
        setP2Live(ev.state.p2);
      }
      log(window.FA_SIGNATURES.name(ev), "lc-purple", "special");
      // Keep signature names readable even when ordinary attacks are sped up.
      const duration = hidden ? Math.max(1800, 1280 / Math.min(spd, 1.5)) : window.FA_SIGNATURES.start(boardRef.current, ev, {
        p1: p1Refs.current,
        p2: p2Refs.current
      }, Math.min(spd, 1.5), replay.current);
      stepRef.current = replay.current.schedule(stepBattle, Math.max(delay, duration));
      return;
    }
    switch (ev.t) {
      case "round":
        setRound(ev.round);
        log(I18N.t("AR_ROUND", ev.round), "lc-yellow", "round");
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
          if (J && !hidden) {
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
          const critical = ev.crit || ev.t === "crit";
          log(ev.name + " → " + ev.tname, critical ? "lc-gold" : ev.t === "sp" ? "lc-purple" : "lc-red", critical ? "crit" : ev.t === "sp" ? "special" : "hit", -ev.dmg);
          if (ev.down) {
            if (J && !hidden) J.ko(tEl);
            log(I18N.t("L_DOWN", ev.tname), "lc-yellow", "ko");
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
          if (!hidden && ev.core === "guardian_core") window.FA_SFX?.play("shield");
          break;
        }
      case "miss":
        log(I18N.t("L_MISS", ev.name), "lc-dim", "miss");
        delay = baseDelay * 0.6 / spd;
        break;
      case "heal":
        {
          const hEl = (ev.side === "p1" ? p1Refs : p2Refs).current[ev.idx];
          if (!hidden && window.FA_JUICE) window.FA_JUICE.heal(hEl, {
            amount: ev.heal
          });
          setP1Live(ev.state.p1);
          setP2Live(ev.state.p2);
          log(ev.name, "lc-green", "heal", ev.heal);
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
  function settleBattle() {
    const ctx = battleRef.current;
    if (!ctx) return;
    const {
      battle,
      isLoopRun,
      free,
      effTier,
      bet,
      spd
    } = ctx;
    const win = battle.winner === "p1";
    log(win ? I18N.t("L_WIN") : I18N.t("L_LOSE"), win ? "lc-green" : "lc-red", win ? "victory" : "defeat");
    const summary = actions.resolveFight({
      win,
      free,
      betTier: effTier,
      betAmount: bet.betAmount,
      fromLocked: bet.fromLocked,
      isLoop: isLoopRun,
      fightRequest: bet.fightRequest
    });
    if (!summary) {
      battleRef.current = null;
      setPlaying(false);
      stopLoop();
      return;
    }
    // Fin du rejeu : c'est maintenant que le guide peut lire le parcours (et
    // encaisser une étape validée) — pas deux secondes après le lancement.
    if (window.FA_COMBAT_VU) window.FA_COMBAT_VU();
    summary.levelUps.forEach(e => log(I18N.t("L_LEVELUP", D.displayName(e.beast), e.beast.level), "lc-elec"));
    summary.rarityUps.forEach(e => log(I18N.t("L_RARITYUP", D.displayName(e.beast), rarityLabel(e.beast.rarity)), "lc-purple"));

    // L'XP gagnée "pope" sur chaque carte de l'équipe — même langage visuel que
    // les dégâts, en boucle comprise (léger décalage carte par carte). Gardé
    // comme FA_FINISHER : juice.js absent ne doit rien casser.
    if (gRef.current.view === "fosse" && !document.hidden && win && summary.xp > 0 && window.FA_JUICE && window.FA_JUICE.xp) {
      log(I18N.t("L_XP_GAIN", summary.xp), "lc-elec");
      p1Refs.current.forEach((el, i) => {
        if (el) setTimeout(() => window.FA_JUICE.xp(el, {
          amount: summary.xp
        }), (160 + i * 150) / spd);
      });
    }
    setPlaying(false);
    battleRef.current = null;
    if (loopRef.current) {
      // Décision pure sur l'état FRAIS (gRef.current) — la closure de la boucle fige
      // `g`, donc lire `g` ici raterait la montée des compteurs de loop et du solde.
      // After a hidden result the React balance patch may not yet be rendered.
      // Let the next tick evaluate the freshly applied balance before its request.
      const limited = loopConfig.current?.limit;
      if (limited) {
        const reason = window.FA_LOOP.limitDecision(limited, D.ECON.BET[betTier] || 0);
        if (reason !== "go") {
          stopLoop(I18N.t(reason === "duration" ? "LP_PC_STOP_TIME" : "LP_PC_STOP_LIMIT"));
          return;
        }
      }
      // For opted sessions, wait for the authoritative balance to be rendered, then preflight.
      const dec = limited || gRef.current.view !== "fosse" ? {
        go: true
      } : loopDecision(gRef.current, betTier, D.ECON);
      if (dec.go) {
        scheduleLoop(limited && document.hidden ? 20_000 : 640 / spd);
        return;
      }
      // Boucle terminée. On prévient quand c'est le plafond quotidien du tier qui
      // l'arrête (plus de repli auto sur Bronze) ; arrêt silencieux sinon (solde / gratuits).
      stopLoop();
      if (dec.reason === "cap") {
        toast(I18N.t(dec.tier === "gold" ? "AR_LOOP_END_GOLD" : "AR_LOOP_END_SILVER"), "info");
      }
      return;
    }
    stopLoop();
    if (!isLoopRun) {
      // Le finisher précède la modale ; le garde !isLoopRun le rend inatteignable
      // depuis la boucle (invariant verrouillé par test/finisher-hooks.test.js).
      const showResult = () => setResult({
        win,
        free,
        ...summary
      });
      if (window.FA_FINISHER) window.FA_FINISHER.play({
        win,
        onDone: showResult
      });else showResult();
    }
  }
  async function onMobileStart() {
    if (!mobile || loopRef.current || playing || requestPendingRef.current || battleRef.current) return;
    if (mobile.pending) {
      await mobile.start(null);
      return;
    }
    if (!ready || betTier !== "bronze" || !mobilePlan || !mobileConsent) return;
    const result = await mobile.start({
      confirm: mobileConsent,
      selected: gRef.current.selected.slice(),
      bet_tier: "bronze",
      budget: mobilePlan.budget,
      duration_seconds: mobilePlan.durationSeconds,
      funding: mobileFunding,
      origin: desktop ? "pc" : "mobile"
    });
    if (result.ok) {
      setMobileFunding("liquid");
      setMobileConsent(false);
    } else if (result.definite) setMobileConsent(false);
  }
  function onFight() {
    if (mobileBlocking || playing || requestPendingRef.current || battleRef.current || loopRef.current && loopConfig.current?.limit) return;
    setResult(null);
    playFight(false);
  }
  function onLoop(pcMode = false) {
    if (mobileBlocking) return;
    if (loop || loopRef.current) {
      stopLoop();
      return;
    }
    if (pcMode && betTier !== "silver" && betTier !== "gold") return;
    if (!ready) {
      toast(I18N.t("AR_NEED3"), "bad");
      return;
    }
    const now = gRef.current;
    const limit = pcMode && pcEligible && !playing && !requestPendingRef.current && !battleRef.current && window.FA_LOOP.createBackgroundLimit(Number(pcBudget), Number(pcMinutes), D.ECON.BET[betTier] || 0);
    if (pcMode && !limit) {
      setPcStopReason(I18N.t("LP_PC_INVALID"));
      return;
    }
    setPcStopReason("");
    // Même garde-fou qu'entre deux combats (settleBattle) : si le plafond du tier est
    // atteint (ou plus de gratuits / solde insuffisant), la boucle NE DÉMARRE PAS.
    // Sans ça, le 1er combat partait quand même (rabattu sur Bronze, ponctionnant la
    // mise) avant de s'arrêter au tour suivant.
    const dec = loopDecision(gRef.current, betTier, D.ECON);
    if (!dec.go) {
      if (dec.reason === "cap") toast(I18N.t(dec.tier === "gold" ? "AR_LOOP_END_GOLD" : "AR_LOOP_END_SILVER"), "info");else if (dec.reason === "free") toast(I18N.t("AR_FREE_EMPTY"), "bad");else toast(I18N.t("AR_INSUFF"), "bad");
      return;
    }
    loopRef.current = true;
    setLoop(true);
    loopConfig.current = {
      limit: limit || null,
      owner: loopOwner.current,
      wallet: now.wallet,
      token: now.authToken,
      team: now.selected.join(","),
      tier: betTier,
      locked: now.useLocked,
      startNet: Number(now.session?.net) || 0,
      stop: stopLoop
    };
    if (livePass.current?.entitled()) livePass.current.register(loopConfig.current);
    if (!playing) playFight(true);
  }
  const betTiers = [{
    k: "bronze",
    c: "#CD7F32"
  }, {
    k: "silver",
    c: "#C0C0C0"
  }, {
    k: "gold",
    c: "var(--gold)"
  }];

  // Multiplicateur de gain tenant compte du tier LP (bonus liquidité) :
  // G1 → 1.9, G2 → 2.1, sinon base 1.7 — miroir du serveur (fight.js payoutMultForTier).
  // Aperçu calculé avec la formule EXACTE du serveur (payout = round(mise × mult), net =
  // payout − mise) pour TOUS les cas : l'ancienne table statique BET_GAIN était fausse
  // dès la mise silver (17 annoncé contre 18 crédité, audit 21/09/2026).
  const payoutMult = g.lpTier ? D.ECON.LP_PAYOUT_MULT[g.lpTier] || D.ECON.PAYOUT_MULT : D.ECON.PAYOUT_MULT;
  const netGain = Math.round(D.ECON.BET[betTier] * payoutMult) - D.ECON.BET[betTier];
  return /*#__PURE__*/React.createElement("div", {
    className: "design-fosse-content"
  }, /*#__PURE__*/React.createElement("div", {
    className: "play-battle-layout"
  }, /*#__PURE__*/React.createElement("section", {
    className: "play-battle-main"
  }, /*#__PURE__*/React.createElement(window.CombatStage, {
    mode: "fosse",
    metaStats: true,
    scales2: p2Scale,
    p1: p1Meta,
    p2: p2Meta,
    live1: p1Live,
    live2: p2Live,
    refs1: p1Refs,
    refs2: p2Refs,
    boardRef: boardRef,
    cards1: [0, 1, 2].map(i => /*#__PURE__*/React.createElement(CombatCard, {
      key: i,
      side: "p1",
      meta: p1Meta[i],
      live: p1Live && p1Live[i],
      oppMeta: p2Meta
    })),
    cards2: [0, 1, 2].map(i => /*#__PURE__*/React.createElement(CombatCard, {
      key: i,
      side: "p2",
      meta: p2Meta[i],
      live: p2Live && p2Live[i],
      oppMeta: p1Meta,
      scale: p2Scale[i] || 1
    }))
  })), /*#__PURE__*/React.createElement("aside", {
    className: "play-command-column pit-console",
    "aria-label": I18N.t("PIT_CONSOLE")
  }, /*#__PURE__*/React.createElement("section", {
    className: "pit-deck"
  }, /*#__PURE__*/React.createElement("header", {
    className: "pit-deck-head"
  }, /*#__PURE__*/React.createElement("img", {
    className: "pit-crest",
    src: "assets/nav-icons/citadel/combat-post.webp",
    width: "36",
    height: "36",
    alt: "",
    decoding: "async"
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h2", null, I18N.t("PIT_CONSOLE")), /*#__PURE__*/React.createElement("span", {
    className: "pit-quota",
    "data-available": g.freeFights > 0 || tutorialFirstWin
  }, g.freeFights > 0 ? I18N.t(g.freeFights === 1 ? "PIT_FREE_ONE" : "PIT_FREE_MANY", g.freeFights) : tutorialFirstWin ? I18N.t("GUIDE_FREE_RETRY") : I18N.t("AR_FREE_NEXT", fmtFreeCountdown(86400000 - Date.now() % 86400000))))), /*#__PURE__*/React.createElement("div", {
    className: "pit-stake-label",
    id: "pit-stake-title"
  }, I18N.t("AR_BET")), /*#__PURE__*/React.createElement("div", {
    className: "pit-stake-grid",
    role: "group",
    "aria-labelledby": "pit-stake-title"
  }, [{
    k: "",
    c: "#88ddd2"
  }, ...betTiers].map(t => /*#__PURE__*/React.createElement("button", {
    type: "button",
    key: t.k,
    className: "pit-stake",
    "data-guide": t.k === "" ? "fosse-bet-free" : t.k === "bronze" ? "fosse-bet-bronze" : undefined,
    "aria-pressed": betTier === t.k,
    style: {
      "--stake-ink": t.c
    },
    disabled: mobileBlocking || playing || !!(loop && loopConfig.current?.limit),
    onClick: () => setBetTier(t.k)
  }, /*#__PURE__*/React.createElement("span", {
    className: "pit-stake-mark",
    "aria-hidden": "true"
  }), /*#__PURE__*/React.createElement("span", null, I18N.t(t.k ? "AR_" + t.k.toUpperCase() : "AR_FREE")), /*#__PURE__*/React.createElement("b", null, t.k ? /*#__PURE__*/React.createElement(React.Fragment, null, D.ECON.BET[t.k], " ", /*#__PURE__*/React.createElement(TokenIcon, {
    s: 12
  })) : "0", /*#__PURE__*/React.createElement("span", null, "FA"))))), betTier && /*#__PURE__*/React.createElement("div", {
    className: "pit-win-quote",
    role: "status"
  }, /*#__PURE__*/React.createElement("span", null, I18N.t("PIT_WIN_NET")), /*#__PURE__*/React.createElement("b", null, "+", netGain, " FA"), /*#__PURE__*/React.createElement("small", null, "\xD7", payoutMult)), pot && /*#__PURE__*/React.createElement(PitPotCard, {
    etat: pot
  }), /*#__PURE__*/React.createElement("button", {
    type: "button",
    role: "switch",
    "aria-checked": !!g.useLocked,
    className: "pit-locked",
    disabled: mobileBlocking || !!(loop && loopConfig.current?.limit),
    onClick: () => actions.setUseLocked(!g.useLocked)
  }, /*#__PURE__*/React.createElement("span", null, I18N.t("PIT_LOCKED"), betTier && /*#__PURE__*/React.createElement("small", null, I18N.t(g.useLocked ? "PIT_LOCKED_ONLY" : "PIT_LIQUID_FIRST"))), /*#__PURE__*/React.createElement("i", {
    "aria-hidden": "true"
  })), /*#__PURE__*/React.createElement("div", {
    className: "pit-start"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn btn-success pit-fight",
    "data-guide": "fosse-fight",
    disabled: mobileBlocking || playing || !ready || !!(loop && loopConfig.current?.limit),
    onClick: onFight
  }, I18N.t(playing ? "PIT_IN_FIGHT" : "PIT_START")), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn pit-loop",
    "data-guide": "fosse-loop",
    "aria-pressed": loop,
    disabled: mobileBlocking || !ready && !loop,
    onClick: () => onLoop(false)
  }, /*#__PURE__*/React.createElement("img", {
    className: "pit-loop-icon",
    src: "assets/nav-icons/citadel/loop-auto.webp",
    width: "26",
    height: "26",
    alt: "",
    "aria-hidden": "true"
  }), /*#__PURE__*/React.createElement("span", {
    className: "pit-loop-label"
  }, I18N.t(loop ? "PIT_LOOP_ACTIVE" : "PIT_LOOP")))), !ready && /*#__PURE__*/React.createElement("p", {
    className: "pit-warning"
  }, I18N.t("AR_NEED3")), (loopPass?.status || mobile?.entitled || mobile?.live || mobile?.pending) && !tutorialFirstWin && /*#__PURE__*/React.createElement("section", {
    className: "pit-pass-card",
    "data-active": !!(loopPass?.active || mobile?.entitled),
    "aria-label": I18N.t("LP_LOOP_TITLE")
  }, /*#__PURE__*/React.createElement("header", {
    className: "pit-pass-head"
  }, /*#__PURE__*/React.createElement("img", {
    className: "pit-pass-emblem",
    src: "assets/nav-icons/citadel/loop-pass.webp",
    width: "52",
    height: "52",
    alt: "",
    "aria-hidden": "true"
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", null, I18N.t("LP_LOOP_TITLE")), /*#__PURE__*/React.createElement("span", {
    className: "pit-pass-state"
  }, /*#__PURE__*/React.createElement("i", {
    "aria-hidden": "true"
  }), loopPass?.active && loopPass.status?.expires_at ? I18N.t("LP_LOOP_ACTIVE", new Date(loopPass.status.expires_at).toLocaleDateString()) : mobile?.entitled ? I18N.t("LP_MOBILE_TITLE") : I18N.t("LP_LOOP_PRICE")))), !surfaces.legacy && !showMobile && /*#__PURE__*/React.createElement("p", {
    className: "pit-pass-desc"
  }, I18N.t("LP_LOOP_DESC")), surfaces.legacy && !mobileBlocking && !tutorialFirstWin && /*#__PURE__*/React.createElement("div", {
    className: "pit-pc-limits",
    "data-running": !!(loop && loopConfig.current?.limit)
  }, /*#__PURE__*/React.createElement("div", {
    className: "pit-pc-head"
  }, /*#__PURE__*/React.createElement("svg", {
    "aria-hidden": "true",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.5",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }, /*#__PURE__*/React.createElement("rect", {
    x: "3",
    y: "3",
    width: "18",
    height: "13",
    rx: "1"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M8 21h8m-4-5v5M7 9h3l2 3 2-6 2 3h1"
  })), /*#__PURE__*/React.createElement("strong", null, I18N.t("LP_PC_TITLE"))), /*#__PURE__*/React.createElement("p", {
    className: "pit-pc-help"
  }, I18N.t("LP_PC_HELP")), /*#__PURE__*/React.createElement("div", {
    className: "pit-pc-fields"
  }, /*#__PURE__*/React.createElement("label", null, /*#__PURE__*/React.createElement("span", null, I18N.t("LP_PC_BUDGET")), /*#__PURE__*/React.createElement("input", {
    type: "number",
    min: D.ECON.BET[betTier] || 1,
    step: "1",
    value: pcBudget,
    disabled: loop || playing,
    onChange: e => setPcBudget(e.target.value)
  })), /*#__PURE__*/React.createElement("label", null, /*#__PURE__*/React.createElement("span", null, I18N.t("LP_PC_TIME")), /*#__PURE__*/React.createElement("input", {
    type: "number",
    min: "1",
    max: "120",
    step: "1",
    value: pcMinutes,
    disabled: loop || playing,
    onChange: e => setPcMinutes(e.target.value)
  }))), loop && loopConfig.current?.limit ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "pit-pc-reserve"
  }, /*#__PURE__*/React.createElement("p", {
    role: "status"
  }, I18N.t("LP_PC_REMAINING", Math.max(0, loopConfig.current.limit.budget - loopConfig.current.limit.spent), new Date(loopConfig.current.limit.deadline).toLocaleTimeString())), /*#__PURE__*/React.createElement("progress", {
    "aria-label": I18N.t("LP_PC_BUDGET"),
    max: loopConfig.current.limit.budget,
    value: Math.max(0, loopConfig.current.limit.budget - loopConfig.current.limit.spent)
  })), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn fa-loop-stop",
    onClick: () => stopLoop()
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }), I18N.t("LP_LOOP_STOP"))) : /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn pit-pc-start",
    disabled: loop || playing || !ready || !betTier || !pcBudget || !pcMinutes,
    onClick: () => onLoop(true)
  }, /*#__PURE__*/React.createElement("svg", {
    "aria-hidden": "true",
    viewBox: "0 0 18 18",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.6",
    strokeLinejoin: "round"
  }, /*#__PURE__*/React.createElement("path", {
    d: "m6 3 9 6-9 6Z"
  })), I18N.t("LP_PC_START"))), showMobile && !tutorialFirstWin && /*#__PURE__*/React.createElement("div", {
    className: "pit-pc-limits pit-mobile-limits",
    "data-running": mobile.live
  }, /*#__PURE__*/React.createElement("div", {
    className: "pit-pc-head"
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/nav-icons/citadel/loop-pass.webp",
    width: "32",
    height: "32",
    alt: ""
  }), /*#__PURE__*/React.createElement("strong", null, I18N.t("LP_MOBILE_TITLE"))), /*#__PURE__*/React.createElement("p", {
    className: "pit-pc-help"
  }, I18N.t("LP_MOBILE_HELP")), mobile.live && mobile.run ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "pit-pc-reserve"
  }, /*#__PURE__*/React.createElement("strong", {
    role: "status"
  }, I18N.t(mobile.run.state === "paused" ? "LP_MOBILE_PAUSED" : "LP_MOBILE_RUNNING")), /*#__PURE__*/React.createElement("p", null, I18N.t("LP_MOBILE_METRICS", mobile.run.fights, fmt(mobile.run.remaining), new Date(mobile.run.deadline).toLocaleTimeString())), /*#__PURE__*/React.createElement("p", null, I18N.t("LP_LOOP_STAKE", mobile.run.stake, fmt(mobile.run.net))), /*#__PURE__*/React.createElement("p", {
    className: "pit-mobile-fund-summary",
    "data-funding": mobile.run.funding
  }, I18N.t(mobile.run.funding === "liquid" ? "LP_MOBILE_FUND_LIQUID" : "LP_MOBILE_FUND_LOCKED")), /*#__PURE__*/React.createElement("progress", {
    "aria-label": I18N.t("LP_PC_BUDGET"),
    max: mobile.run.budget,
    value: mobile.run.remaining
  })), mobile.run.state === "paused" && /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn pit-pc-start",
    disabled: mobile.busy,
    onClick: () => mobile.control("resume")
  }, I18N.t("LP_MOBILE_RESUME")), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn fa-loop-stop",
    disabled: mobile.busy,
    onClick: () => mobile.control("stop")
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }), I18N.t("LP_LOOP_STOP"))) : mobile.entitled && /*#__PURE__*/React.createElement(React.Fragment, null, mobile.run?.state === "stopped" && /*#__PURE__*/React.createElement("div", {
    className: "pit-pc-notice"
  }, /*#__PURE__*/React.createElement("strong", null, I18N.t("LP_MOBILE_STOPPED", mobile.run.fights, fmt(mobile.run.spent))), /*#__PURE__*/React.createElement("p", null, I18N.t({
    user: "LP_MOBILE_STOP_USER",
    budget: "LP_MOBILE_STOP_BUDGET",
    duration: "LP_MOBILE_STOP_DURATION",
    funds: "LP_MOBILE_STOP_FUNDS",
    quota: "LP_MOBILE_STOP_QUOTA",
    pass_expired: "LP_MOBILE_STOP_PASS"
  }[mobile.run.reason] || "LP_MOBILE_STOP_OTHER"))), /*#__PURE__*/React.createElement("div", {
    className: "pit-pc-fields"
  }, /*#__PURE__*/React.createElement("label", null, /*#__PURE__*/React.createElement("span", null, I18N.t("LP_MOBILE_BUDGET")), /*#__PURE__*/React.createElement("input", {
    type: "number",
    min: "10",
    max: "3600",
    step: "10",
    value: mobile.pending ? pendingMobilePlan?.budget ?? "" : mobileBudget,
    disabled: mobile.pending || mobile.busy || loop || playing,
    onChange: e => {
      setMobileBudget(e.target.value);
      setMobileConsent(false);
    }
  })), /*#__PURE__*/React.createElement("label", null, /*#__PURE__*/React.createElement("span", null, I18N.t("LP_MOBILE_DURATION")), /*#__PURE__*/React.createElement("output", {
    className: "pit-mobile-duration",
    "aria-live": "polite"
  }, (mobile.pending ? pendingMobilePlan : mobilePlan)?.display || "—"))), /*#__PURE__*/React.createElement("div", {
    className: "pit-mobile-presets",
    role: "group",
    "aria-label": I18N.t("LP_MOBILE_DURATION")
  }, [15, 30, 60, 120].map(min => /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn",
    key: min,
    disabled: mobile.pending || mobile.busy || loop || playing,
    "aria-pressed": Number(mobile.pending ? pendingMobilePlan?.budget : mobileBudget) === min * 30,
    onClick: () => {
      setMobileBudget(String(min * 30));
      setMobileConsent(false);
    }
  }, min === 60 ? "1 h" : min === 120 ? "2 h" : min + " min"))), /*#__PURE__*/React.createElement("p", {
    className: "pit-pc-help"
  }, I18N.t("LP_MOBILE_EQUIVALENCE")), betTier !== "bronze" && /*#__PURE__*/React.createElement("p", {
    className: "pit-pc-notice"
  }, I18N.t("LP_MOBILE_BRONZE")), mobile.pending ? /*#__PURE__*/React.createElement("p", {
    className: "pit-mobile-fund-summary",
    "data-funding": mobile.pendingConfig?.funding
  }, I18N.t("LP_MOBILE_FUND_PENDING"), " \xB7 ", mobile.pendingConfig ? I18N.t(mobile.pendingConfig.funding === "locked" ? "LP_MOBILE_FUND_LOCKED" : "LP_MOBILE_FUND_LIQUID") : "") : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("fieldset", {
    className: "pit-mobile-funding",
    disabled: mobile.busy || loop || playing
  }, /*#__PURE__*/React.createElement("legend", null, I18N.t("LP_MOBILE_FUND_TITLE")), /*#__PURE__*/React.createElement("div", {
    className: "pit-mobile-fund-options"
  }, ["liquid", "locked"].map(funding => /*#__PURE__*/React.createElement("label", {
    key: funding,
    className: "pit-mobile-fund-option",
    "data-funding": funding,
    "data-selected": mobileFunding === funding
  }, /*#__PURE__*/React.createElement("input", {
    type: "radio",
    name: "pit-mobile-funding",
    value: funding,
    checked: mobileFunding === funding,
    onChange: () => {
      setMobileFunding(funding);
      setMobileConsent(false);
    }
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, I18N.t(funding === "liquid" ? "LP_MOBILE_FUND_LIQUID_SHORT" : "LP_MOBILE_FUND_LOCKED_SHORT")), /*#__PURE__*/React.createElement("small", null, I18N.t("LP_MOBILE_FUND_BALANCE", fmt(funding === "liquid" ? g.liquid : g.locked))))))), /*#__PURE__*/React.createElement("p", {
    className: "pit-pc-help"
  }, I18N.t("LP_MOBILE_FUND_RULE"))), /*#__PURE__*/React.createElement("label", {
    className: "pit-mobile-consent"
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: mobileConsent,
    disabled: mobile.busy,
    onChange: e => setMobileConsent(e.target.checked)
  }), /*#__PURE__*/React.createElement("span", null, I18N.t("LP_MOBILE_CONFIRM"), " ", /*#__PURE__*/React.createElement("strong", null, I18N.t(mobileFunding === "liquid" ? "LP_MOBILE_FUND_LIQUID" : "LP_MOBILE_FUND_LOCKED"), ".")))), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn pit-pc-start",
    disabled: mobile.busy || loop || playing || !mobile.pending && (!mobile.ready || !ready || betTier !== "bronze" || !mobilePlan || !mobileConsent),
    onClick: onMobileStart
  }, I18N.t(mobile.pending ? "LP_MOBILE_RETRY" : "LP_MOBILE_START"))), /*#__PURE__*/React.createElement("p", {
    className: "pit-pc-help"
  }, I18N.t("LP_MOBILE_VIEW_PAUSE")), mobile.error && /*#__PURE__*/React.createElement("p", {
    className: "pit-pc-notice",
    role: "alert"
  }, I18N.t(mobile.pending || mobile.live ? "LP_MOBILE_CHECK" : {
    mobile_loop_funds: "LP_MOBILE_STOP_FUNDS",
    loop_cap_reached: "LP_MOBILE_STOP_QUOTA",
    loop_pass_expired: "LP_MOBILE_STOP_PASS"
  }[mobile.error] || "LP_MOBILE_UNAVAILABLE"))), pcStopReason && /*#__PURE__*/React.createElement("p", {
    className: "pit-pc-notice",
    role: "status"
  }, pcStopReason), !loopPass?.active && !mobile?.entitled && /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn btn-gold pit-pass-shop",
    disabled: playing || loop,
    onClick: () => {
      window.FA_OPEN_PREMIUM = true;
      actions.setView("boosts");
    }
  }, I18N.t("PREMIUM_OPEN")))), /*#__PURE__*/React.createElement(BoostPills, null), /*#__PURE__*/React.createElement(PitReport, {
    g: g
  }))), /*#__PURE__*/React.createElement(FosseTeam2Panel, null), /*#__PURE__*/React.createElement(CombatJournal, {
    entries: logLines
  }), result && /*#__PURE__*/React.createElement(ResultModal, {
    data: result,
    onClose: () => setResult(null)
  }));
}

/* ============================================================
   2e ÉQUIPE DE FOSSE — la boucle de fond (10 FB / 30 jours)
   ------------------------------------------------------------
   Elle tourne CÔTÉ SERVEUR : 1 combat / 10 min, 30 par jour, XP seule,
   aucune mise, aucun FA. Cet écran ne fait que choisir les 3 entités,
   démarrer, arrêter, et dire quand tombe le prochain combat.
   Tant qu'elle tourne, ses entités sont verrouillées partout ailleurs
   (le serveur refuse) — l'écran le dit avant que le joueur le découvre.
   ============================================================ */
function FosseTeam2Panel() {
  const {
    g,
    toast
  } = useFA();
  const [etat, setEtat] = useState(null);
  const [choix, setChoix] = useState([]);
  const [busy, setBusy] = useState(false);
  const [maintenant, setMaintenant] = useState(Date.now());
  const entetes = {
    "Content-Type": "application/json",
    ...(g.authToken ? {
      Authorization: `Bearer ${g.authToken}`
    } : {})
  };
  const lire = React.useCallback(async () => {
    if (!g.wallet || !g.authToken) return;
    try {
      const r = await fetch(`${window.FA_API_URL}/fosse/team2/state`, {
        headers: entetes
      });
      if (!r.ok) return;
      const d = await r.json();
      setEtat(d);
      if (d.running) setChoix(d.beast_ids || []);else setChoix(c => c.length ? c : []);
    } catch (e) {/* réseau : on garde le dernier état connu */}
  }, [g.wallet, g.authToken]);

  // État à l'ouverture, horloge locale pour le compte à rebours, et relecture
  // périodique tant que la boucle tourne (un combat tombe toutes les 10 min).
  useEffect(() => {
    lire();
    const t = setInterval(() => setMaintenant(Date.now()), 1000);
    return () => clearInterval(t);
  }, [lire]);
  useEffect(() => {
    if (!etat || !etat.running) return;
    const t = setInterval(lire, 60000);
    return () => clearInterval(t);
  }, [etat && etat.running, lire]);
  if (!etat || !etat.subscribed) return null; // la porte d'entrée, c'est la Boutique

  const prisAilleurs = new Set(g.selected || []);
  const roster = (g.roster || []).filter(b => b && !prisAilleurs.has(b.id));
  const tourne = !!etat.running;
  function basculer(id) {
    if (tourne || busy) return;
    setChoix(c => c.includes(id) ? c.filter(x => x !== id) : c.length >= 3 ? c : [...c, id]);
  }
  async function demarrer() {
    if (busy || choix.length !== 3) return;
    setBusy(true);
    try {
      const r = await fetch(`${window.FA_API_URL}/fosse/team2/start`, {
        method: "POST",
        headers: entetes,
        body: JSON.stringify({
          beast_ids: choix
        })
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok) {
        toast(I18N.t("FT2_RUNNING"), "good");
        await lire();
      } else toast(d.error || I18N.t("WL_NET_ERROR"), "bad");
    } catch (e) {
      toast(I18N.t("WL_NET_ERROR"), "bad");
    } finally {
      setBusy(false);
    }
  }
  async function arreter() {
    if (busy) return;
    setBusy(true);
    try {
      const r = await fetch(`${window.FA_API_URL}/fosse/team2/stop`, {
        method: "POST",
        headers: entetes
      });
      if (r.ok) {
        await lire();
        setChoix([]);
      }
    } catch (e) {
      toast(I18N.t("WL_NET_ERROR"), "bad");
    } finally {
      setBusy(false);
    }
  }
  const restantMs = etat.next_fight_at ? Math.max(0, new Date(etat.next_fight_at).getTime() - maintenant) : 0;
  const jusquau = etat.expires_at ? new Date(etat.expires_at).toLocaleDateString("fr-FR") : null;
  return /*#__PURE__*/React.createElement("div", {
    className: "panel oct",
    style: {
      border: "1px solid var(--line)",
      padding: 16,
      marginTop: 16
    },
    "data-guide": "fosse-team2"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex between center",
    style: {
      gap: 10,
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "h2",
    style: {
      fontSize: 14,
      color: "var(--fire)"
    }
  }, I18N.t("FT2_TITLE")), /*#__PURE__*/React.createElement("span", {
    className: "mono",
    style: {
      fontSize: 11,
      color: tourne ? "var(--success)" : "var(--text-dim)"
    }
  }, tourne ? I18N.t("FT2_RUNNING") : "", jusquau ? ` · ${I18N.t("FT2_UNTIL")} ${jusquau}` : "")), /*#__PURE__*/React.createElement("div", {
    className: "muted",
    style: {
      fontSize: 11,
      lineHeight: 1.5,
      margin: "6px 0 12px"
    }
  }, I18N.t("FT2_HINT")), tourne ? /*#__PURE__*/React.createElement("div", {
    className: "flex gap8",
    style: {
      flexWrap: "wrap",
      marginBottom: 12
    }
  }, (etat.entities || []).map(e => /*#__PURE__*/React.createElement("span", {
    key: e.id,
    className: "pill mono",
    style: {
      fontSize: 11
    }
  }, e.name || "—", e.level != null ? ` · Nv ${e.level}` : ""))) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 11,
      color: "var(--text-dim)",
      marginBottom: 8
    }
  }, I18N.t("FT2_PICK"), " \u2014 ", choix.length, "/3"), /*#__PURE__*/React.createElement("div", {
    className: "flex gap8",
    style: {
      flexWrap: "wrap",
      marginBottom: 12
    }
  }, roster.map(b => {
    const on = choix.includes(b.id);
    return /*#__PURE__*/React.createElement("button", {
      key: b.id,
      className: cx("btn sm", on && "on"),
      style: {
        "--c": D.RARITY_COLORS[b.rarity]
      },
      disabled: busy || !on && choix.length >= 3,
      onClick: () => basculer(b.id)
    }, D.displayName(b), " ", /*#__PURE__*/React.createElement("span", {
      className: "mono",
      style: {
        fontSize: 10,
        opacity: 0.8
      }
    }, "Nv ", b.level));
  }))), /*#__PURE__*/React.createElement("div", {
    className: "flex between center",
    style: {
      gap: 10,
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 11,
      color: "var(--text-dim)"
    }
  }, I18N.t("FT2_TODAY"), " : ", etat.fights_today, "/", etat.daily_max, tourne && restantMs > 0 && !etat.cap_reached ? ` · ${I18N.t("FT2_NEXT")} ${fmtFreeCountdown(restantMs)}` : ""), tourne ? /*#__PURE__*/React.createElement("button", {
    className: "btn sm",
    style: {
      "--c": "var(--alert)"
    },
    disabled: busy,
    onClick: arreter
  }, I18N.t("FT2_STOP")) : /*#__PURE__*/React.createElement("button", {
    className: "btn sm btn-success",
    disabled: busy || choix.length !== 3,
    onClick: demarrer
  }, choix.length === 3 ? I18N.t("FT2_START") : I18N.t("FT2_NEED3"))), tourne && etat.cap_reached && /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 11,
      color: "var(--gold)",
      marginTop: 8
    }
  }, I18N.t("FT2_CAP")));
}
function ResultModal({
  data,
  onClose
}) {
  const {
    win,
    free
  } = data;
  const lossWithStake = !win && !free && data.betAmount > 0;
  const fmtSigned = n => (n < 0 ? "−" : "+") + fmt(Math.abs(n));
  const xp = data.xp || 0;
  const milestoneFa = data.milestoneLocked || 0;
  const silver = data.milestoneSilver || 0;
  return /*#__PURE__*/React.createElement(Modal, {
    onClose: onClose,
    className: cx("pit-debrief", win && "pit-debrief-win"),
    titleId: "pit-debrief-verdict",
    closeLabel: I18N.t("CLOSE"),
    openSound: null
  }, /*#__PURE__*/React.createElement("header", {
    className: "pit-debrief-hero"
  }, /*#__PURE__*/React.createElement("div", {
    className: "pit-debrief-context"
  }, /*#__PURE__*/React.createElement("span", null, I18N.t("NAV_FOSSE"))), /*#__PURE__*/React.createElement("h1", {
    id: "pit-debrief-verdict",
    className: "h1"
  }, I18N.t(win ? "RES_WIN" : "RES_LOSE"))), /*#__PURE__*/React.createElement("div", {
    className: "pit-debrief-body"
  }, !win && free && /*#__PURE__*/React.createElement("p", {
    className: "pit-debrief-empty"
  }, I18N.t("PIT_RESULT_NO_STAKE")), (win || lossWithStake || xp > 0) && /*#__PURE__*/React.createElement("dl", {
    className: "pit-debrief-metrics"
  }, win ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(ResRow, {
    fa: true,
    label: I18N.t(free ? "PIT_RESULT_LOCKED" : "RES_GAIN"),
    value: fmtSigned(data.payout),
    tone: "gold"
  }), !free && /*#__PURE__*/React.createElement(ResRow, {
    fa: true,
    label: I18N.t("RES_NET"),
    value: fmtSigned(data.net),
    tone: data.net < 0 ? "down" : "up"
  })) : lossWithStake && /*#__PURE__*/React.createElement(ResRow, {
    fa: true,
    label: I18N.t("PIT_RESULT_STAKE_LOST"),
    value: fmtSigned(-data.betAmount),
    tone: "down"
  }), xp > 0 && /*#__PURE__*/React.createElement(ResRow, {
    label: I18N.t("PIT_RESULT_XP_ELIGIBLE"),
    value: fmtSigned(xp),
    tone: "xp"
  })), win && (data.luckyBonus > 0 || data.momentumBonus > 0 || data.catalystUnlocked > 0) && /*#__PURE__*/React.createElement("dl", {
    className: "pit-debrief-metrics pit-debrief-bonuses"
  }, data.luckyBonus > 0 && /*#__PURE__*/React.createElement(ResRow, {
    fa: true,
    label: "Lucky Strike",
    value: fmtSigned(data.luckyBonus),
    tone: "gold"
  }), data.momentumBonus > 0 && /*#__PURE__*/React.createElement(ResRow, {
    fa: true,
    label: I18N.t("BO_MOM_NAME") + " ×" + data.winStreak,
    value: fmtSigned(data.momentumBonus),
    tone: "xp"
  }), data.catalystUnlocked > 0 && /*#__PURE__*/React.createElement(ResRow, {
    fa: true,
    label: I18N.t("RES_CATALYST"),
    value: fmtSigned(data.catalystUnlocked),
    tone: "up"
  })), data.milestone && /*#__PURE__*/React.createElement("div", {
    className: "pit-debrief-milestone"
  }, /*#__PURE__*/React.createElement("strong", null, I18N.t("RES_MILESTONE", milestoneFa)), silver > 0 && /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement(TicketIcon, {
    s: 26
  }), " +", silver, " ", I18N.t("AR_SILVER")))), /*#__PURE__*/React.createElement("div", {
    className: "pit-debrief-actions"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    autoFocus: true,
    className: "btn lg pit-debrief-continue",
    onClick: onClose
  }, I18N.t("RES_CONTINUE"), " ", /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }, "\u2192")))));
}
function ResRow({
  label,
  value,
  tone,
  fa
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "pit-debrief-stat",
    "data-tone": tone
  }, /*#__PURE__*/React.createElement("dt", null, label), /*#__PURE__*/React.createElement("dd", null, fa && /*#__PURE__*/React.createElement(TokenIcon, {
    s: 16
  }), value, fa && " FA"));
}
Object.assign(window, {
  Fosse
});
})();
