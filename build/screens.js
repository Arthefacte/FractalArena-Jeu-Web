/* Généré par tools/precompile.mjs depuis screens.jsx — NE PAS ÉDITER. */
(function () {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/* ============================================================
   FRACTAL ARENA — Team / Forge / Boosts / Wallet / Perso / Options
   ============================================================ */
const {
  useState,
  useEffect,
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
  StatGrid,
  CreatureCard,
  Modal,
  SectionHead,
  MiniStats,
  RelicIcon,
  TokenIcon,
  FaText,
  UnisatAppBridge,
  LpBadge
} = window;
const API_URL = window.FA_API_URL;

/* ---------------- PRESTIGE DU QUIZ ----------------
   Deux pistes indépendantes, servies par GET /quiz/profile : le savoir (bonnes
   réponses) et la contribution (FA versés aux pools de rachat, quiz et sinks de
   jeu confondus). Le joueur choisit lequel des deux titres il porte ; en v1 ce
   choix est local (localStorage) — aucune route serveur de plus. */
const QUIZ_TITLE_KEY = "fa_quiz_title_choice";
function litChoixTitre() {
  try {
    return localStorage.getItem(QUIZ_TITLE_KEY) || "none";
  } catch (e) {
    return "none";
  }
}

// Le titre à afficher à côté du nom, d'après le choix du joueur. Renvoie "" si
// le titre visé n'est pas encore débloqué : on n'affiche jamais un titre vide.
function titrePrestige(profil, choix) {
  if (!profil || !choix || choix === "none") return "";
  if (choix === "knowledge") return profil.knowledge_title || "";
  if (choix === "contribution") return profil.contribution_title || "";
  return "";
}
function QuizPrestige() {
  const {
    actions
  } = useFA();
  const [profil, setProfil] = useState(null);
  const [quizTitleChoice, setQuizTitleChoice] = useState(litChoixTitre);
  useEffect(() => {
    let vivant = true;
    actions.fetchQuizProfile().then(r => {
      if (vivant && r.ok) setProfil(r.data);
    });
    return () => {
      vivant = false;
    };
  }, [actions]);
  function choisir(v) {
    setQuizTitleChoice(v);
    try {
      localStorage.setItem(QUIZ_TITLE_KEY, v);
    } catch (e) {/* mode privé : le choix ne survit pas, tant pis */}
  }
  if (!profil) return null;
  const options = [["none", I18N.t("QUIZ_NONE"), ""], ["knowledge", I18N.t("QUIZ_TITLE_KNOWLEDGE"), profil.knowledge_title || ""], ["contribution", I18N.t("QUIZ_TITLE_CONTRIB"), profil.contribution_title || ""]];
  return /*#__PURE__*/React.createElement("div", {
    className: "profile-insignia profile-quiz-insignia"
  }, /*#__PURE__*/React.createElement(ProfileInsigniaHead, {
    kind: "title",
    heading: I18N.t("QUIZ_PRESTIGE")
  }), /*#__PURE__*/React.createElement("div", {
    className: "flex between center",
    style: {
      marginBottom: 4
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "mono",
    style: {
      fontSize: 12,
      color: "var(--text-dim)"
    }
  }, I18N.t("QUIZ_TITLE_KNOWLEDGE")), /*#__PURE__*/React.createElement("span", {
    className: "mono",
    style: {
      fontSize: 13,
      fontWeight: 700,
      color: profil.knowledge_title ? "var(--elec)" : "var(--text-faint)"
    }
  }, profil.knowledge_title || "—")), /*#__PURE__*/React.createElement("div", {
    className: "mono muted",
    style: {
      fontSize: 11,
      marginBottom: 12
    }
  }, I18N.t("QUIZ_ANSWERED", profil.knowledge || 0, profil.total_questions || 0)), /*#__PURE__*/React.createElement("div", {
    className: "flex between center",
    style: {
      marginBottom: 4
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "mono",
    style: {
      fontSize: 12,
      color: "var(--text-dim)"
    }
  }, I18N.t("QUIZ_TITLE_CONTRIB")), /*#__PURE__*/React.createElement("span", {
    className: "mono",
    style: {
      fontSize: 13,
      fontWeight: 700,
      color: profil.contribution_title ? "var(--fire)" : "var(--text-faint)"
    }
  }, profil.contribution_title || "—")), /*#__PURE__*/React.createElement("div", {
    className: "mono muted",
    style: {
      fontSize: 11,
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement(FaText, {
    text: I18N.t("QUIZ_CONTRIBUTED", profil.contribution || 0),
    s: 11
  })), /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 12,
      color: "var(--text-dim)",
      marginBottom: 8
    }
  }, I18N.t("QUIZ_SHOWN")), /*#__PURE__*/React.createElement("div", {
    className: "flex gap12 wrap"
  }, options.map(([v, label, titre]) => /*#__PURE__*/React.createElement("button", {
    key: v,
    className: cx("btn sm", quizTitleChoice === v && "on"),
    style: {
      flex: 1,
      minWidth: 96
    }
    // Un titre pas encore débloqué ne se choisit pas : il n'y a rien à porter.
    ,
    disabled: v !== "none" && !titre,
    onClick: () => choisir(v)
  }, label))));
}

/* ---------------- TEAM ---------------- */
function Team() {
  const {
    g,
    actions,
    toast
  } = useFA();
  const sorted = useMemo(() => {
    return g.roster.slice().sort((a, b) => D.RARITY_ORDER[b.rarity] - D.RARITY_ORDER[a.rarity] || b.level - a.level);
  }, [g.roster]);
  const selCount = g.selected.length;

  // Entités parties en expédition : non sélectionnables ici (même garde que le
  // serveur, qui refuse le combat avec bete_en_expedition — miroir d'expeditions.jsx).
  const busyIds = useMemo(() => new Set((g.expeditions || []).flatMap(e => Array.isArray(e.beast_ids) ? e.beast_ids : [])), [g.expeditions]);
  // Une entité déjà sélectionnée qui part en expédition est désélectionnée d'office :
  // sans ça, l'équipe garde un membre injouable et la Fosse échoue au lancement.
  useEffect(() => {
    g.selected.filter(id => busyIds.has(id)).forEach(id => actions.toggleSelect(id));
  }, [busyIds]);

  // Champion de soutien : ma designation courante (badge ★ + bande sous les cartes)
  // + l'historique des locations (panneau en bas d'écran — c'est ICI qu'on désigne
  // son champion, le user ne le trouvait pas dans Perso sous un onglet).
  useEffect(() => {
    if (g.authToken) {
      actions.championGet();
      actions.championUses();
    }
  }, [g.authToken]);
  async function designate(b) {
    if (g.championBeastId === b.id) return;
    const r = await actions.championSet(b.id);
    if (r.ok) toast(I18N.t("CHAMP_DESIGNATED_OK", D.displayName(b)), "good");else toast(I18N.localizeServerError(r.reason), "bad");
  }
  function toggle(b) {
    if (g.selected.includes(b.id)) actions.toggleSelect(b.id);else if (busyIds.has(b.id)) toast(I18N.t("EXP_ERR_bete_en_expedition"), "bad");else if (selCount >= 3) toast(I18N.t("TEAM_FULL"), "bad");else actions.toggleSelect(b.id);
  }
  return /*#__PURE__*/React.createElement(window.DesignTeam, {
    sorted: sorted,
    busyIds: busyIds,
    designate: designate
  }, /*#__PURE__*/React.createElement("section", {
    className: "team-champion-card",
    "aria-labelledby": "team-champion-title"
  }, /*#__PURE__*/React.createElement("header", {
    className: "team-champion-header"
  }, /*#__PURE__*/React.createElement("span", {
    className: "team-extra-icon team-champion-art",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/team-loadout/journal-champion.webp",
    width: "44",
    height: "44",
    alt: "",
    decoding: "async"
  })), /*#__PURE__*/React.createElement("div", {
    className: "team-extra-copy"
  }, /*#__PURE__*/React.createElement("small", null, I18N.t("CHAMP_IS")), /*#__PURE__*/React.createElement("h2", {
    id: "team-champion-title"
  }, I18N.t("TEAM_CHAMPION_JOURNAL")))), g.championUses?.totals?.uses > 0 && /*#__PURE__*/React.createElement("div", {
    className: "team-champion-total"
  }, /*#__PURE__*/React.createElement(FaText, {
    text: I18N.t("CHAMP_TOTAL_LINE", g.championUses.totals.uses, g.championUses.totals.commission)
  })), (() => {
    const agg = window.FA_CHAMPION_UI.mergeDays(g.championUses?.days, g.championUses?.uses);
    if (!agg.length) return /*#__PURE__*/React.createElement("p", {
      className: "team-champion-empty"
    }, I18N.t("CHAMP_USES_EMPTY"));
    return /*#__PURE__*/React.createElement("ul", {
      className: "team-champion-days"
    }, agg.map(a => /*#__PURE__*/React.createElement("li", {
      key: a.day
    }, /*#__PURE__*/React.createElement("time", {
      dateTime: a.day
    }, a.day), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement(FaText, {
      text: I18N.t("CHAMP_USES_LINE", a.fights, a.commission, a.points)
    })), a.names.length > 0 && /*#__PURE__*/React.createElement("small", null, I18N.t("CHAMP_USES_BY", a.names.join(", "))))));
  })()));
}
function EquipmentSlot({
  beast,
  family
}) {
  const {
    g,
    actions
  } = useFA();
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false);
  const [detail, setDetail] = useState(null),
    [error, setError] = useState("");
  const dialog = React.useRef(null),
    trigger = React.useRef(null),
    titleId = React.useId();
  const isCore = family === "core",
    prefix = isCore ? "CORE" : "RELIC";
  const slot = family + "_id";
  const SymbolIcon = isCore ? CoreIcon : RelicIcon;
  const Viewer = isCore ? window.CoreViewer : window.RelicViewer;
  const typeOf = item => isCore ? item.core_id : item.type;
  const label = item => I18N.t(prefix + "_" + typeOf(item).toUpperCase());
  const effect = item => isCore ? window.FA_CORE_UI.coreDesc(item, I18N.t) : D.relicStatDelta(D.relicEffect(item.type, item.rarity));
  const available = (g.equipment || []).filter(isCore ? D.isCoreItem : D.isRelicItem).filter(item => !g.roster.some(other => other.id !== beast.id && other[slot] === item.id)).sort((a, b) => Number(b.id === beast[slot]) - Number(a.id === beast[slot]));
  const equipped = available.find(item => item.id === beast[slot]);
  const brand = I18N.t(isCore ? "TEAM_LOADOUT_CORE" : "TEAM_LOADOUT_RELIC");
  const groupArt = isCore ? "assets/team-loadout/cores.webp?v=556" : "assets/team-loadout/reliques.webp?v=559";
  const color = item => D.RARITY_COLORS[item.rarity || "Common"] || "#a7b5c0";
  React.useEffect(() => {
    if (!open || !dialog.current) return;
    const el = dialog.current;
    el.showModal();
    el.querySelector(".loadout-close").focus();
    return () => {
      if (el.open) el.close();
      trigger.current?.focus({
        preventScroll: true
      });
    };
  }, [open]);
  const close = () => {
    if (!busy) {
      setOpen(false);
      setDetail(null);
      setError("");
    }
  };
  async function change(id) {
    if (busy) return;
    setBusy(true);
    setError("");
    let res;
    try {
      res = await (isCore ? actions.coreEquip : actions.relicEquip)(beast.id, id);
    } catch (_) {
      res = null;
    } finally {
      setBusy(false);
    }
    if (!res?.ok) {
      setError(I18N.localizeServerError(res?.reason || "Erreur réseau"));
      return;
    }
    if (id) window.FA_SFX?.play("equip");
    setOpen(false);
    setDetail(null);
  }
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("button", {
    type: "button",
    ref: trigger,
    className: "relic-slot loadout-slot",
    "data-family": family,
    "aria-haspopup": "dialog",
    "aria-expanded": open,
    onClick: () => setOpen(true)
  }, /*#__PURE__*/React.createElement("span", {
    className: "loadout-slot-mark",
    "aria-hidden": "true"
  }, equipped ? /*#__PURE__*/React.createElement(SymbolIcon, {
    type: typeOf(equipped),
    rarity: equipped.rarity,
    size: 30
  }) : /*#__PURE__*/React.createElement("img", {
    className: "loadout-group-art",
    src: groupArt,
    width: "48",
    height: "48",
    alt: ""
  })), /*#__PURE__*/React.createElement("span", {
    className: "loadout-slot-copy"
  }, /*#__PURE__*/React.createElement("small", null, brand), /*#__PURE__*/React.createElement("strong", null, equipped ? label(equipped) : I18N.t(prefix + "_NONE"))), /*#__PURE__*/React.createElement("span", {
    className: "loadout-arrow",
    "aria-hidden": "true"
  }, "\u203A")), open && ReactDOM.createPortal(/*#__PURE__*/React.createElement("dialog", {
    ref: dialog,
    className: "loadout-picker",
    "data-family": family,
    "aria-labelledby": titleId,
    onCancel: e => {
      e.preventDefault();
      close();
    },
    onKeyDown: e => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
    }
  }, /*#__PURE__*/React.createElement("header", {
    className: "loadout-head"
  }, /*#__PURE__*/React.createElement("span", {
    className: "loadout-sigil",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("img", {
    className: "loadout-group-art",
    src: groupArt,
    width: "48",
    height: "48",
    alt: ""
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
    className: "loadout-overline"
  }, D.displayName(beast)), /*#__PURE__*/React.createElement("h2", {
    id: titleId
  }, I18N.t(isCore ? "CORE_EQUIP" : "TEAM_LOADOUT_SELECT_RELIC"))), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "loadout-close",
    "aria-label": I18N.t("CLOSE"),
    disabled: busy,
    onClick: close
  }, "\xD7")), /*#__PURE__*/React.createElement("section", {
    className: "loadout-body",
    "aria-label": I18N.t("RELIC_INVENTORY"),
    "aria-busy": busy
  }, !available.length && /*#__PURE__*/React.createElement("p", {
    className: "loadout-empty"
  }, I18N.t(isCore ? "TEAM_LOADOUT_EMPTY_CORE" : "TEAM_LOADOUT_EMPTY_RELIC")), available.map(item => {
    const on = equipped?.id === item.id,
      expanded = detail === item.id;
    return /*#__PURE__*/React.createElement("div", {
      className: "loadout-item",
      key: item.id,
      "data-equipped": on,
      style: {
        "--item-accent": color(item)
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "loadout-item-row"
    }, /*#__PURE__*/React.createElement("span", {
      className: "loadout-item-art",
      "aria-hidden": "true"
    }, /*#__PURE__*/React.createElement(SymbolIcon, {
      type: typeOf(item),
      rarity: item.rarity,
      size: 47
    })), /*#__PURE__*/React.createElement("div", {
      className: "loadout-item-copy"
    }, /*#__PURE__*/React.createElement("strong", null, label(item)), /*#__PURE__*/React.createElement("small", null, rarityLabel(item.rarity || "Common")), /*#__PURE__*/React.createElement("p", null, effect(item))), /*#__PURE__*/React.createElement("div", {
      className: "loadout-item-actions"
    }, on ? /*#__PURE__*/React.createElement("span", {
      className: "loadout-active"
    }, I18N.t("TEAM_LOADOUT_EQUIPPED")) : /*#__PURE__*/React.createElement("button", {
      className: "loadout-equip",
      type: "button",
      disabled: busy,
      "aria-label": I18N.t("RELIC_EQUIP") + " : " + label(item),
      onClick: () => change(item.id)
    }, I18N.t("RELIC_EQUIP")), /*#__PURE__*/React.createElement("button", {
      className: "loadout-inspect",
      type: "button",
      title: I18N.t("TEAM_LOADOUT_PREVIEW"),
      "aria-label": I18N.t("TEAM_LOADOUT_PREVIEW") + " : " + label(item),
      "aria-expanded": expanded,
      onClick: () => setDetail(expanded ? null : item.id)
    }, "3D"))), expanded && Viewer && /*#__PURE__*/React.createElement("div", {
      className: "loadout-preview"
    }, /*#__PURE__*/React.createElement(Viewer, {
      type: typeOf(item),
      rarity: item.rarity || "Common",
      size: 180
    })));
  })), /*#__PURE__*/React.createElement("footer", {
    className: "loadout-foot"
  }, error && /*#__PURE__*/React.createElement("p", {
    role: "alert"
  }, error), equipped && /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "loadout-remove",
    disabled: busy,
    onClick: () => change(null)
  }, I18N.t(prefix + "_UNEQUIP")), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "loadout-return",
    disabled: busy,
    onClick: close
  }, I18N.t("CLOSE")))), document.body));
}
function RelicSlot(props) {
  return /*#__PURE__*/React.createElement(EquipmentSlot, _extends({}, props, {
    family: "relic"
  }));
}
function CoreSlot(props) {
  return /*#__PURE__*/React.createElement(EquipmentSlot, _extends({}, props, {
    family: "core"
  }));
}

/* --- Bande talents sous la carte : 3 paliers L25/50/75, 1 choix parmi 2 --- */
function TalentSlot({
  beast
}) {
  const {
    g,
    actions,
    toast
  } = useFA();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dialog = React.useRef(null),
    trigger = React.useRef(null),
    titleId = React.useId();
  const TAL = window.FA_TALENTS,
    TUI = window.FA_TALENTS_UI;
  const progressive = TUI.progressive(g?.rarityXpV2);
  const slots = TUI.slotState(beast, progressive);
  const nUnlocked = slots.filter(sl => sl.unlocked).length;
  const nChosen = slots.filter(sl => sl.unlocked && sl.chosen).length;
  const activeCount = I18N.t("TAL_ACTIVE_COUNT", nChosen, slots.length);
  React.useEffect(() => {
    if (!open || !dialog.current) return;
    const el = dialog.current;
    el.showModal();
    el.querySelector(".loadout-close").focus();
    return () => {
      if (el.open) el.close();
      trigger.current?.focus({
        preventScroll: true
      });
    };
  }, [open]);
  const close = () => {
    if (!busy) {
      setOpen(false);
      setError("");
    }
  };
  const pick = async (tierKey, talentId) => {
    if (busy) return;
    setBusy(true);
    setError("");
    let r;
    try {
      r = await actions.chooseTalent(beast.id, Number(tierKey), talentId);
    } catch (_) {
      r = null;
    } finally {
      setBusy(false);
    }
    if (!r?.ok) {
      setError(I18N.localizeServerError(r?.reason || "Erreur réseau"));
      return;
    }
    toast(I18N.t("TAL_TITLE") + " ✓", "good");
  };
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("button", {
    type: "button",
    ref: trigger,
    className: "loadout-slot talent-entry",
    "data-family": "talent",
    "aria-haspopup": "dialog",
    "aria-expanded": open,
    onClick: () => setOpen(true)
  }, /*#__PURE__*/React.createElement("span", {
    className: "loadout-slot-mark",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("img", {
    className: "loadout-group-art talent-entry-art",
    src: "assets/team-loadout/talents.webp",
    width: "48",
    height: "48",
    alt: "",
    decoding: "async"
  })), /*#__PURE__*/React.createElement("span", {
    className: "loadout-slot-copy"
  }, /*#__PURE__*/React.createElement("small", null, I18N.t("TAL_TITLE")), /*#__PURE__*/React.createElement("strong", null, nUnlocked ? activeCount : progressive ? I18N.t("TAL_TIER_REQUIREMENT", rarityLabel(TUI.minRarity["25"]), 25) : I18N.t("TAL_NONE_UNLOCKED"))), /*#__PURE__*/React.createElement("span", {
    className: "loadout-arrow",
    "aria-hidden": "true"
  }, "\u203A")), open && ReactDOM.createPortal(/*#__PURE__*/React.createElement("dialog", {
    ref: dialog,
    className: "loadout-picker talent-vault",
    "aria-labelledby": titleId,
    onCancel: e => {
      e.preventDefault();
      close();
    },
    onKeyDown: e => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
    }
  }, /*#__PURE__*/React.createElement("header", {
    className: "loadout-head"
  }, /*#__PURE__*/React.createElement("span", {
    className: "loadout-sigil",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("img", {
    className: "loadout-group-art talent-entry-art",
    src: "assets/team-loadout/talents.webp",
    width: "48",
    height: "48",
    alt: "",
    decoding: "async"
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
    className: "loadout-overline"
  }, D.displayName(beast)), /*#__PURE__*/React.createElement("h2", {
    id: titleId
  }, I18N.t("TAL_TITLE"))), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "loadout-close",
    "aria-label": I18N.t("CLOSE"),
    disabled: busy,
    onClick: close
  }, "\xD7")), /*#__PURE__*/React.createElement("div", {
    className: "talent-overview"
  }, /*#__PURE__*/React.createElement("span", null, I18N.t("TAL_TIER_REQUIREMENT", rarityLabel(beast.rarity), beast.level)), /*#__PURE__*/React.createElement("strong", {
    "aria-live": "polite"
  }, activeCount)), /*#__PURE__*/React.createElement("div", {
    className: "loadout-body talent-stages",
    "aria-busy": busy
  }, slots.map(({
    key,
    unlocked,
    chosen
  }, index) => {
    const {
      cost,
      freeRespec
    } = TUI.chooseCost(beast, key);
    const rarity = progressive ? TUI.minRarity[key] : null;
    return /*#__PURE__*/React.createElement("section", {
      key: key,
      className: "talent-stage",
      "data-state": chosen ? "active" : unlocked ? "ready" : "locked",
      style: {
        "--talent-tier": D.RARITY_COLORS[rarity] || "#c1d6db"
      }
    }, /*#__PURE__*/React.createElement("header", {
      className: "talent-stage-head"
    }, /*#__PURE__*/React.createElement("span", {
      className: "talent-seal",
      "aria-hidden": "true"
    }, /*#__PURE__*/React.createElement(TalentMark, {
      locked: !unlocked
    })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", null, I18N.t("TAL_STAGE", index + 1)), /*#__PURE__*/React.createElement("div", {
      className: "talent-conditions"
    }, rarity && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("span", {
      className: "talent-rarity"
    }, rarityLabel(rarity)), /*#__PURE__*/React.createElement("span", null, I18N.t("TAL_AND"))), /*#__PURE__*/React.createElement("span", {
      className: "talent-level"
    }, I18N.t("TAL_TIER", key)))), /*#__PURE__*/React.createElement("span", {
      className: "talent-state"
    }, I18N.t(chosen ? "TAL_ACTIVE" : unlocked ? "TAL_READY" : "TAL_LOCKED"))), unlocked && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
      className: "talent-choices"
    }, TAL.talentsFor(beast.type, Number(key)).map(t => {
      const on = chosen === t.id;
      return /*#__PURE__*/React.createElement("button", {
        key: t.id,
        type: "button",
        disabled: busy || on,
        className: "talent-option",
        "data-selected": on,
        onClick: () => pick(key, t.id)
      }, /*#__PURE__*/React.createElement("strong", null, I18N.t("TAL_" + t.id), on && /*#__PURE__*/React.createElement("small", null, I18N.t("TAL_ACTIVE"))), /*#__PURE__*/React.createElement("span", null, TUI.talentDesc(t, beast.rarity, I18N.t)));
    })), /*#__PURE__*/React.createElement("p", {
      className: "talent-cost"
    }, !chosen ? I18N.t("TAL_PICK_FREE") : freeRespec ? I18N.t("TAL_RESPEC_FREE") : /*#__PURE__*/React.createElement(FaText, {
      text: I18N.t("TAL_RESPEC_COST", cost),
      s: 12
    }))));
  })), error && /*#__PURE__*/React.createElement("div", {
    className: "loadout-foot"
  }, /*#__PURE__*/React.createElement("p", {
    role: "alert"
  }, error))), document.body));
}
function TalentMark({
  locked
}) {
  return /*#__PURE__*/React.createElement("svg", {
    width: "23",
    height: "23",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.4",
    strokeLinejoin: "round",
    "aria-hidden": "true"
  }, locked ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("rect", {
    x: "6",
    y: "10",
    width: "12",
    height: "10",
    rx: "2"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M9 10V7a3 3 0 0 1 6 0v3m-3 4v3"
  })) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("path", {
    d: "M12 2l8 5v10l-8 5-8-5V7l8-5z"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M12 6l2 4 4 2-4 2-2 4-2-4-4-2 4-2 2-4z"
  })));
}

/* ---------------- FORGE ---------------- */
function Forge() {
  const {
    citadelle,
    g
  } = useFA();
  const [station, setStation] = useState("entity"),
    [operation, setOperation] = useState(citadelle ? "rangs" : "summon");
  const local = !!window.FA_PREVIEW_FORGE;
  const rarityXp = local || D.rarityXpActive(g?.rarityXpV2);
  const forgeV2 = local || g?.forgeRulesV2 === true || window.FA_LOCAL_CONNECTED === true;
  const relicUpgrade = forgeV2;
  const operations = station === "entity" ? ["summon", "fusion", "rangs", forgeV2 ? "specialize" : "reroll", ...(local ? ["hybrid"] : [])] : ["summon", "fragments", "fusion", "disenchant"];
  const current = operations.includes(operation) ? operation : "summon";
  const keys = {
    summon: "PLAY_INVOKE",
    fusion: station !== "entity" && relicUpgrade ? "FG_RELIC_UPGRADE_TAB" : station === "entity" && rarityXp ? "FG_FUSION" : "PLAY_FUSION",
    hybrid: "PLAY_FUSION",
    rangs: "FG_RANGS",
    reroll: "PLAY_REROLL",
    specialize: "NI_SPEC_TITLE",
    fragments: station === "core" ? "EXP_FORGE_CORE_TITLE" : "EXP_FORGE_TITLE",
    disenchant: "PLAY_DISENCHANT"
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "design-forge-workspace"
  }, window.FA_LOCAL_PREVIEW && !(local && station === "entity" && ["fusion", "rangs", "specialize", "hybrid"].includes(current)) && /*#__PURE__*/React.createElement(window.DesignForgeDemo, {
    kind: station,
    operation: current === "summon" ? "invoke" : current === "rangs" || current === "fragments" ? "fusion" : current
  }), /*#__PURE__*/React.createElement("div", {
    className: "play-forge-stations"
  }, [["entity", "PLAY_ENTITY_STATION"], ["relic", "PLAY_RELIC_STATION"], ["core", "PLAY_CORE_STATION"]].map(([v, key]) => /*#__PURE__*/React.createElement("button", {
    key: v,
    className: "play-station " + (station === v ? "is-active" : ""),
    "aria-pressed": station === v,
    onClick: () => {
      setStation(v);
      setOperation("summon");
    }
  }, /*#__PURE__*/React.createElement("strong", null, I18N.t(key)), /*#__PURE__*/React.createElement(window.DesignIcon, null)))), /*#__PURE__*/React.createElement("section", {
    className: "design-forge-operation",
    "data-station": station,
    "data-operation": current
  }, /*#__PURE__*/React.createElement("div", {
    className: "tabs"
  }, operations.map(op => /*#__PURE__*/React.createElement("button", {
    key: op,
    className: "tab " + (current === op ? "is-active" : ""),
    "aria-pressed": current === op,
    onClick: () => setOperation(op)
  }, I18N.t(keys[op])))), /*#__PURE__*/React.createElement("div", {
    className: "design-forge-content"
  }, station === "entity" && current === "fusion" && (rarityXp ? /*#__PURE__*/React.createElement(ForgeRarity, null) : /*#__PURE__*/React.createElement(ForgeFusion, null)), local && station === "entity" && current === "hybrid" && /*#__PURE__*/React.createElement(ForgeHybridPreview, null), station === "entity" && current === "rangs" && (forgeV2 ? /*#__PURE__*/React.createElement(ForgeRankPreview, null) : /*#__PURE__*/React.createElement(ForgeRangs, null)), forgeV2 && station === "entity" && current === "specialize" && /*#__PURE__*/React.createElement(ForgeSpecializePreview, null), station === "entity" && current === "reroll" && /*#__PURE__*/React.createElement(ForgeReroll, null), station === "entity" && current === "summon" && /*#__PURE__*/React.createElement(ForgeSummon, null), station === "relic" && (current === "fusion" ? relicUpgrade ? /*#__PURE__*/React.createElement(RelicUpgradeBench, null) : /*#__PURE__*/React.createElement(RelicFusionBench, null) : current === "disenchant" ? /*#__PURE__*/React.createElement(ForgeEquipement, null) : /*#__PURE__*/React.createElement(ForgeReliques, {
    operation: current
  })), station === "core" && (current === "fusion" && relicUpgrade ? /*#__PURE__*/React.createElement(RelicUpgradeBench, {
    key: "core-upgrade",
    family: "core"
  }) : /*#__PURE__*/React.createElement(ForgeCores, {
    operation: current
  })))));
}
function ForgeHybridPreview() {
  const {
    g,
    actions,
    toast
  } = useFA();
  const [ids, setIds] = useState([]),
    [busy, setBusy] = useState(false),
    [result, setResult] = useState(null);
  const eligible = g.roster.filter(b => Object.hasOwn(D.FUSION_ART_TYPES, b.type));
  const first = eligible.find(b => b.id === ids[0]),
    second = eligible.find(b => b.id === ids[1]);
  const allowed = b => !first || b.id === first.id || b.type !== first.type;
  function toggle(b) {
    if (busy || !allowed(b)) return;
    setResult(null);
    setIds(ids.includes(b.id) ? ids.filter(id => id !== b.id) : ids.length < 2 ? [...ids, b.id] : ids);
  }
  async function makeHybrid() {
    if (busy || !first || !second || first.type === second.type) return;
    setBusy(true);
    const r = await actions.hybridize(first.id, second.id);
    if (!r.ok) {
      setBusy(false);
      toast(I18N.t("NI_HYBRID_ERROR"), "bad");
      return;
    }
    const done = () => {
      setBusy(false);
      setIds([]);
      setResult(r.beast);
    };
    if (window.FA_FORGE_CINE) window.FA_FORGE_CINE.play({
      mode: "fuse",
      kind: "entity",
      success: true,
      result: r.beast,
      color: D.RANK_COLORS[r.beast.rank],
      onDone: done
    });else done();
  }
  return /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    className: "mono muted"
  }, I18N.t("NI_HYBRID_HINT")), /*#__PURE__*/React.createElement("button", {
    className: "btn btn-forge",
    type: "button",
    onClick: makeHybrid,
    disabled: busy || !first || !second
  }, I18N.t("NI_HYBRID_GO")), result && /*#__PURE__*/React.createElement("div", {
    className: "forge-entity-result",
    "data-forged": "true",
    "data-hybrid-result": true
  }, /*#__PURE__*/React.createElement("div", {
    className: "eyebrow forge-result-stamp"
  }, I18N.t("NI_HYBRID_DONE")), /*#__PURE__*/React.createElement(CreatureCard, {
    beast: result,
    result: true
  })), /*#__PURE__*/React.createElement("div", {
    className: "grid-cards"
  }, eligible.map(b => {
    const role = ids.indexOf(b.id);
    return /*#__PURE__*/React.createElement("div", {
      key: b.id,
      style: {
        opacity: allowed(b) ? 1 : .35
      }
    }, /*#__PURE__*/React.createElement(CreatureCard, {
      beast: b,
      selectable: allowed(b),
      selected: role >= 0,
      onClick: allowed(b) ? () => toggle(b) : undefined,
      badge: role >= 0 ? /*#__PURE__*/React.createElement("span", {
        className: "pill forge-hybrid-mark"
      }, I18N.t(role === 0 ? "NI_HYBRID_PRIMARY" : "NI_HYBRID_SECONDARY")) : null
    }));
  })));
}
function ForgeRarity() {
  const {
    g,
    actions,
    toast
  } = useFA();
  const [id, setId] = useState(null),
    [busy, setBusy] = useState(false),
    [result, setResult] = useState(null);
  const rarityGrid = React.useRef(null);
  const beast = g.roster.find(b => b.id === id),
    quote = D.rarityXpQuote;
  const q = quote(beast, g.rarityXpV2);
  const atCap = beast?.rarity === "Legendary" && beast.level >= D.ECON.MAX_LEVEL_CAP;
  const balance = (g.liquid ?? 0) + (g.locked ?? 0);
  const locale = {
    FR: "fr-FR",
    EN: "en",
    ZH: "zh-CN"
  }[I18N.getLang()] || "fr-FR";
  const amount = n => new Intl.NumberFormat(locale).format(n);
  async function accelerate() {
    if (!q || busy || balance < q.cost) return;
    setBusy(true);
    const inputCard = rarityGrid.current?.querySelector(".entity-skin.sel")?.cloneNode(true);
    let r;
    try {
      r = await actions.rarityXp(id, q.cost, q.stamp);
    } catch (_) {
      r = {
        ok: false,
        reason: "rarity_xp_error"
      };
    }
    if (!r.ok) {
      setBusy(false);
      toast(I18N.localizeServerError(r.reason), "bad");
      return;
    }
    const done = () => {
      setResult(r.beast);
      setBusy(false);
    };
    if (window.FA_FORGE_CINE) window.FA_FORGE_CINE.play({
      mode: "rarity",
      kind: "entity",
      success: true,
      inputCard,
      result: r.beast,
      color: D.RARITY_COLORS[r.beast.rarity],
      onDone: done
    });else done();
  }
  return /*#__PURE__*/React.createElement("div", {
    className: "forge-rarity-workshop"
  }, /*#__PURE__*/React.createElement("div", {
    className: "forge-summon-bay forge-rarity-bay"
  }, /*#__PURE__*/React.createElement("section", {
    className: "forge-summon-console",
    "aria-labelledby": "forge-rarity-title"
  }, /*#__PURE__*/React.createElement("header", null, /*#__PURE__*/React.createElement("span", {
    className: "forge-summon-kicker"
  }, I18N.t("PLAY_ENTITY_STATION"), " / ", I18N.t("FG_FUSION")), /*#__PURE__*/React.createElement("h2", {
    id: "forge-rarity-title"
  }, I18N.t("FG_RARITY_TITLE")), /*#__PURE__*/React.createElement("p", null, I18N.t("FG_RARITY_DESC", D.ECON.MAX_LEVEL_UPGRADE, D.ECON.MAX_LEVEL_CAP))), /*#__PURE__*/React.createElement("div", {
    className: "forge-rarity-path",
    "aria-label": I18N.t("FG_FUSION")
  }, D.RARITY_LIST.map(r => /*#__PURE__*/React.createElement("span", {
    key: r,
    "data-next": q?.rarityUpgrade && q.next === r,
    "data-current": beast?.rarity === r,
    "aria-current": beast?.rarity === r ? "step" : undefined,
    style: {
      "--rarity-ink": D.RARITY_COLORS[r]
    }
  }, rarityLabel(r)))), /*#__PURE__*/React.createElement("div", {
    className: "forge-summon-controls",
    "data-rarity-quote": q ? "true" : undefined
  }, q ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("strong", {
    className: "forge-rarity-entity"
  }, D.displayName(beast)), /*#__PURE__*/React.createElement("dl", {
    className: "forge-rarity-details"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("dt", null, I18N.t("FG_RARITY_XP")), /*#__PURE__*/React.createElement("dd", null, "+", amount(q.xp), " XP")), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("dt", null, I18N.t("FG_RARITY_TARGET")), /*#__PURE__*/React.createElement("dd", null, I18N.t("FG_RARITY_LEVEL", beast.level, q.threshold)))), /*#__PURE__*/React.createElement("p", null, I18N.t(q.rarityUpgrade ? "NI_RARITY_XP_RESET" : "NI_RARITY_XP_CAP"))) : atCap ? /*#__PURE__*/React.createElement("p", {
    className: "forge-rarity-complete"
  }, I18N.t("NI_RARITY_XP_CAP_DONE", beast.level), " \xB7 ", I18N.t("FG_RARITY_PICK")) : /*#__PURE__*/React.createElement("p", null, I18N.t("FG_RARITY_PICK")), /*#__PURE__*/React.createElement("p", {
    className: "forge-summon-balance"
  }, /*#__PURE__*/React.createElement("span", null, I18N.t("FG_ENTITY_SUMMON_BALANCE")), /*#__PURE__*/React.createElement("strong", null, /*#__PURE__*/React.createElement(TokenIcon, null), " ", amount(balance))), (q || busy) && /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn forge-summon-trigger",
    disabled: !q || busy || balance < q.cost,
    onClick: accelerate
  }, busy ? I18N.t("FG_RARITY_BUSY") : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("span", null, I18N.t("FG_RARITY_BUY")), q && /*#__PURE__*/React.createElement("strong", null, /*#__PURE__*/React.createElement(TokenIcon, null), " ", amount(q.cost)))), q && balance < q.cost && /*#__PURE__*/React.createElement("p", {
    className: "forge-summon-short",
    role: "status"
  }, I18N.t("FG_RARITY_SHORT", amount(q.cost - balance))))), /*#__PURE__*/React.createElement("div", {
    className: "forge-entity-result forge-summon-stage",
    "data-forged": !!result,
    "aria-busy": busy
  }, result ? /*#__PURE__*/React.createElement("div", {
    "data-rarity-result": true
  }, /*#__PURE__*/React.createElement("div", {
    className: "eyebrow forge-result-stamp",
    role: "status"
  }, result.level === D.ECON.MAX_LEVEL_CAP ? I18N.t("NI_RARITY_XP_CAP_DONE", result.level) : I18N.t("NI_RARITY_XP_DONE", rarityLabel(result.rarity))), /*#__PURE__*/React.createElement(CreatureCard, {
    beast: result,
    result: true
  })) : /*#__PURE__*/React.createElement("div", {
    className: "forge-summon-plate"
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/nav-icons/forge.png",
    alt: "",
    width: "42",
    height: "42"
  }), /*#__PURE__*/React.createElement("strong", null, I18N.t(busy ? "FG_RARITY_BUSY" : "FG_RARITY_CHAMBER")), /*#__PURE__*/React.createElement("span", null, q?.rarityUpgrade ? /*#__PURE__*/React.createElement(React.Fragment, null, rarityLabel(beast.rarity), " \u2192 ", rarityLabel(q.next)) : I18N.t(q ? "NI_RARITY_XP_CAP" : "FG_RARITY_NO_SACRIFICE"))))), /*#__PURE__*/React.createElement("h3", {
    className: "forge-rarity-roster-title"
  }, I18N.t("FG_RARITY_PICK")), /*#__PURE__*/React.createElement("div", {
    className: "grid-cards",
    ref: rarityGrid
  }, g.roster.map(b => /*#__PURE__*/React.createElement("div", {
    key: b.id,
    style: {
      opacity: quote(b) ? 1 : .5
    }
  }, /*#__PURE__*/React.createElement(CreatureCard, {
    beast: b,
    selectable: !busy && !!quote(b),
    selected: id === b.id,
    onClick: !busy && quote(b) ? () => {
      setResult(null);
      setId(id === b.id ? null : b.id);
    } : undefined
  })))));
}
function ForgeFusion() {
  const {
    g,
    actions,
    toast
  } = useFA();
  const [sel, setSel] = useState([]);
  const [fuseBusy, setFuseBusy] = useState(false);
  // Vitesse de paiement : « fa » (75 % de réussite), « or » (1 ticket Or gratuit, 100 %) ou
  // « argent » (tickets Argent, prix progressif, 100 % aussi). Une seule à la fois : le
  // serveur refuse deux prix pour un même acte.
  const [pay, setPay] = useState("fa");
  // La qualité d'une fusion vient de la PLUS FORTE des deux entités, jamais de l'ordre de
  // sélection (serveur, 19/11/2026). Il n'y a donc plus rien à confirmer avant de fusionner :
  // garder la carte la plus faible ne détruit plus la meilleure. La ligne FG_FUSE_WARN reste
  // affichée, mais elle INFORME (qui donne ses stats) au lieu d'annoncer une perte.
  const elig = g.roster.filter(b => b.rarity !== "Legendary");
  const sorted = elig.slice().sort((a, b) => D.RARITY_ORDER[b.rarity] - D.RARITY_ORDER[a.rarity]);
  const first = sel[0] ? g.roster.find(b => b.id === sel[0]) : null;
  const second = sel[1] ? g.roster.find(b => b.id === sel[1]) : null;
  function clickable(b) {
    if (!first) return true;
    if (b.id === first.id) return true;
    return b.rarity === first.rarity;
  }
  function toggle(b) {
    if (sel.includes(b.id)) setSel(sel.filter(x => x !== b.id));else if (sel.length < 2 && clickable(b)) setSel([...sel, b.id]);
  }
  async function doFuse(mode) {
    if (fuseBusy) return;
    setFuseBusy(true);
    const r = await actions.fuse(sel[0], sel[1], mode);
    setFuseBusy(false);
    // bete_en_expedition : garde serveur des Expéditions — code traduit, pas brut.
    if (!r.ok) {
      toast(I18N.localizeServerError(r.reason), "bad");
      return;
    }
    const showFuseResult = () => {
      if (r.success) {
        // La vitesse payée vient de la RÉPONSE serveur (payment) : un succès garanti par un
        // ticket ne se raconte pas comme un succès au hasard.
        if (r.result?.payment === "gold") toast(I18N.t("FG_FUSE_PREMIUM", rarityLabel(r.result?.rarity)), "good");else if (r.result?.payment === "silver") toast(I18N.t("FG_FUSE_SILVER_OK", rarityLabel(r.result?.rarity)), "good");else toast(I18N.t("FG_FUSE_OK", rarityLabel(r.result?.rarity)), "good");
      } else toast(I18N.t("FG_FUSE_FAIL"), "bad");
    };
    if (window.FA_FORGE_CINE) {
      window.FA_FORGE_CINE.play({
        mode: "fuse",
        success: r.success,
        tier: r.result?.rarity,
        result: r.beast,
        kind: "entity",
        color: D.RARITY_COLORS[r.result?.rarity] || "#46e6ff",
        premium: r.result?.premium,
        onDone: showFuseResult
      });
    } else showFuseResult();
    setSel([]);
    setPay("fa");
  }
  const F = window.FA_FORGE_UI;
  const cost = first ? D.FORGE.FUSION_COST[first.rarity] : 0;
  const rate = first ? D.FORGE.FUSION_RATE[first.rarity] : 0;
  // Prix de la seconde vitesse du 100 % (tickets Argent) pour CE palier : lu dans le
  // miroir D.FORGE, jamais recopié dans le composant.
  const silverCost = first ? D.FORGE.FUSION_SILVER_TICKETS[first.rarity] || 0 : 0;
  const canFuse = sel.length === 2;
  const btn = F.fusionButtonState({
    gold: pay === "or",
    silver: pay === "argent",
    cost,
    balance: g.liquid + g.locked,
    ticketsGold: g.ticketsGold,
    ticketsSilver: g.ticketsSilver,
    silverCost,
    busy: fuseBusy
  });
  // Comparaison des deux candidates : rien à signaler → null (cas normal).
  const keepWarn = F.fusionKeepWarning(first, second);
  return /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "flex between center wrap",
    style: {
      marginBottom: 16,
      gap: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "mono muted",
    style: {
      fontSize: 13
    }
  }, first ? I18N.t("FG_PICK_SAME", rarityLabel(first.rarity)) : I18N.t("FG_FUSION_HINT")), canFuse && /*#__PURE__*/React.createElement("div", {
    className: "flex gap12 center"
  }, /*#__PURE__*/React.createElement("span", {
    className: "pill",
    style: {
      color: "var(--elec)"
    }
  }, I18N.t("FG_SUCCESS_RATE"), " ", pay === "fa" ? Math.round(rate * 100) : 100, "%"), /*#__PURE__*/React.createElement("span", {
    className: "pill",
    style: {
      cursor: "pointer"
    },
    onClick: () => setSel(F.fusionSwap(sel))
  }, "\u21C4 ", I18N.t("FG_SWAP")), /*#__PURE__*/React.createElement("span", {
    className: "pill",
    style: {
      color: "var(--gold)",
      cursor: "pointer",
      opacity: g.ticketsGold >= 1 ? 1 : 0.4,
      border: pay === "or" ? "1px solid var(--gold)" : undefined
    },
    onClick: () => g.ticketsGold >= 1 && setPay(pay === "or" ? "fa" : "or")
  }, /*#__PURE__*/React.createElement(TicketIcon, {
    kind: "gold",
    s: 30
  }), " ", I18N.t("FG_GOLD"), " ", pay === "or" ? "✓" : ""), /*#__PURE__*/React.createElement("span", {
    className: "pill",
    style: {
      color: "var(--elec)",
      cursor: "pointer",
      opacity: (g.ticketsSilver || 0) >= silverCost ? 1 : 0.6,
      border: pay === "argent" ? "1px solid var(--elec)" : undefined
    },
    onClick: () => setPay(pay === "argent" ? "fa" : "argent")
  }, /*#__PURE__*/React.createElement(TicketIcon, {
    s: 30
  }), " ", I18N.t("FG_SILVER_PRICE", silverCost), " ", pay === "argent" ? "✓" : ""), /*#__PURE__*/React.createElement("button", {
    className: cx("btn", pay === "or" ? "btn-gold" : "btn-forge"),
    disabled: btn.disabled,
    onClick: () => doFuse(pay)
  }, fuseBusy ? "…" : pay === "or" ? I18N.t("FG_FUSE_BTN_GOLD") : pay === "argent" ? /*#__PURE__*/React.createElement(FaText, {
    text: I18N.t("FG_FUSE_BTN_SILVER", silverCost)
  }) : /*#__PURE__*/React.createElement(FaText, {
    text: I18N.t("FG_FUSE_BTN", cost)
  })))), btn.showInsufficient && canFuse && /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      color: "var(--alert)",
      fontSize: 12,
      marginBottom: 10
    }
  }, I18N.t("INSUFFICIENT", g.liquid + g.locked, cost)), btn.showSilverMissing && canFuse && /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      color: "var(--alert)",
      fontSize: 12,
      marginBottom: 10
    }
  }, I18N.t("FG_SILVER_SHORT", silverCost, g.ticketsSilver || 0)), keepWarn && /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      color: "var(--elec)",
      fontSize: 12,
      marginBottom: 10
    }
  }, I18N.t("FG_FUSE_WARN", keepWarn.gapPct == null ? "" : "+" + keepWarn.gapPct + " %")), /*#__PURE__*/React.createElement("div", {
    className: "grid-cards"
  }, sorted.map(b => {
    const role = sel[0] === b.id ? "kept" : sel[1] === b.id ? "sacrificed" : null;
    const roleStrong = role === "sacrificed" && !!keepWarn;
    const roleColor = role === "kept" ? "var(--success)" : roleStrong ? "var(--gold)" : "var(--alert)";
    const roleBadge = role && /*#__PURE__*/React.createElement("div", {
      className: "pill",
      style: {
        position: "absolute",
        bottom: 8,
        left: "50%",
        transform: "translateX(-50%)",
        whiteSpace: "nowrap",
        background: "var(--bg)",
        color: roleColor,
        border: `1px solid ${roleColor}`
      }
    }, role === "kept" ? I18N.t("FG_KEPT") : roleStrong ? I18N.t("FG_SACRIFICED_STRONG") : I18N.t("FG_SACRIFICED"));
    return /*#__PURE__*/React.createElement("div", {
      key: b.id,
      style: {
        opacity: clickable(b) ? 1 : 0.32,
        pointerEvents: clickable(b) ? "auto" : "none",
        transition: "opacity .2s"
      }
    }, /*#__PURE__*/React.createElement(CreatureCard, {
      beast: b,
      selectable: true,
      selected: sel.includes(b.id),
      onClick: () => toggle(b),
      badge: roleBadge
    }));
  })));
}

/* ---------------- FUSION DE RANG (3 → 1) ----------------
   Axe DISTINCT de la fusion de rareté : ici la rareté NE BOUGE PAS, le RANG monte d'un cran
   (C→B→A→S), la réussite est garantie à 100 %, et les TROIS entités partent — niveau, XP et
   talents compris (décision fondateur 13/10/2026). Onglet séparé, jamais empilé sous la
   fusion de rareté : mêmes cartes, mêmes coûts à trois zéros, même bouton « Fusionner » ;
   dans un écran unique le joueur déclenche la mauvaise opération (vécu sur les forges de
   fragments les 20 et 25/09). */

// AVERTISSEMENT OBLIGATOIRE avant validation (exigence explicite du fondateur) : la modale
// nomme ce qui SURVIT (la carte gardée, qui monte d'un rang SUR PLACE avec son niveau, son XP,
// sa rareté et son art) et ce qui PART (les deux autres, avec niveau, XP, talents et
// équipement). Le bouton de l'onglet ne fusionne jamais : il ouvre cette modale, et seul le
// bouton de confirmation qu'elle porte déclenche l'opération.
function RankFuseWarningModal({
  warn,
  state,
  busy,
  onBack,
  onConfirm
}) {
  const {
    Modal
  } = window;
  const nextRank = state && state.nextRank || "";
  return /*#__PURE__*/React.createElement(Modal, {
    onClose: onBack,
    accent: "var(--alert)",
    wide: true
  }, /*#__PURE__*/React.createElement("div", {
    className: "h1",
    style: {
      fontSize: 22,
      color: "var(--alert)",
      marginBottom: 8
    }
  }, I18N.t("FG_RANK_ALERT_TITLE")), /*#__PURE__*/React.createElement("div", {
    className: "mono muted",
    style: {
      fontSize: 12,
      marginBottom: 12
    }
  }, I18N.t("FG_RANK_ALERT_BODY")), /*#__PURE__*/React.createElement("div", {
    className: "panel oct",
    style: {
      border: "1px solid var(--line)",
      padding: 14,
      marginBottom: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 12,
      color: "var(--success)",
      marginBottom: 6
    }
  }, I18N.t("FG_RANK_ALERT_NEW")), warn && /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 12,
      color: "var(--success)"
    }
  }, I18N.t("FG_RANK_KEPT_LINE", warn.kept.name, warn.kept.rank, nextRank, warn.kept.level, warn.kept.xp, rarityLabel(warn.kept.rarity))), /*#__PURE__*/React.createElement("div", {
    className: "mono muted",
    style: {
      fontSize: 12,
      marginTop: 6
    }
  }, I18N.t("FG_RANK_ALERT_EQUIP"))), /*#__PURE__*/React.createElement("div", {
    className: "panel oct",
    style: {
      border: "1px solid var(--line)",
      padding: 14,
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 12,
      color: "var(--alert)",
      marginBottom: 6
    }
  }, I18N.t("FG_RANK_ALERT_LINE")), (warn ? warn.sacrificed : []).map(l => /*#__PURE__*/React.createElement("div", {
    key: l.id,
    className: "mono",
    style: {
      fontSize: 12,
      color: "var(--alert)",
      marginBottom: 4
    }
  }, I18N.t("FG_RANK_LOST_LINE", l.name, l.rank, l.level, l.xp, l.talents, l.equipment))), warn && /*#__PURE__*/React.createElement("div", {
    className: "mono muted",
    style: {
      fontSize: 12,
      marginTop: 6
    }
  }, I18N.t("FG_RANK_ALERT_TOTALS", warn.lostXp, warn.lostTalents)), /*#__PURE__*/React.createElement("div", {
    className: "mono muted",
    style: {
      fontSize: 12,
      marginTop: 6
    }
  }, I18N.t("FG_RANK_ALERT_COST", fmt(state.cost || 0)))), /*#__PURE__*/React.createElement("div", {
    className: "flex gap8 wrap"
  }, /*#__PURE__*/React.createElement("button", {
    className: "btn",
    disabled: busy,
    onClick: onBack
  }, I18N.t("FG_RANK_ALERT_BACK")), /*#__PURE__*/React.createElement("button", {
    className: "btn",
    disabled: busy,
    style: {
      background: "var(--alert)",
      borderColor: "#ff8ba4",
      color: "#14030a",
      fontWeight: 700
    },
    onClick: onConfirm
  }, busy ? "…" : I18N.t("FG_RANK_ALERT_CONFIRM"))));
}

// Snapshot the actual selection before rankFuse can refresh the roster and remove its donors.
function rankSceneCards(kept, donors) {
  const snapshot = b => b && {
    art: D.artFor(b),
    name: D.displayName(b),
    rank: b.rank
  };
  return {
    kept: snapshot(kept),
    sacrificed: donors.map(snapshot)
  };
}
function ForgeRankPreview() {
  const {
      g,
      actions,
      toast,
      citadelle
    } = useFA(),
    F = window.FA_FORGE_UI;
  const [keptId, setKeptId] = useState(() => citadelle ? (g.roster.find(b => b.type === "LEDGER" && F.rankRecipe(b)) || g.roster.find(b => F.rankRecipe(b)))?.id : null),
    [donorIds, setDonorIds] = useState([]),
    [confirm, setConfirm] = useState(false),
    [busy, setBusy] = useState(false),
    [result, setResult] = useState(null),
    [pay, setPay] = useState(null);
  const kept = g.roster.find(b => b.id === keptId),
    recipe = F.rankRecipe(kept);
  const donors = g.roster.filter(b => donorIds.includes(b.id) && F.rankCompatible(recipe, b, keptId));
  const payment = F.rankPayment(g, recipe, pay);
  const ready = !!recipe && donors.length === recipe.donors && !!payment?.affordable;
  const currency = method => I18N.t("NI_RANK_PAY_" + method.toUpperCase());
  const select = b => {
    setKeptId(b.id);
    setDonorIds([]);
    setResult(null);
    setPay(null);
  };
  const toggle = b => {
    setResult(null);
    setDonorIds(ids => ids.includes(b.id) ? ids.filter(id => id !== b.id) : ids.length < recipe.donors ? [...ids, b.id] : ids);
  };
  async function advance() {
    if (!ready || busy) return;
    setBusy(true);
    let r;
    const rankCards = rankSceneCards(kept, donors);
    const rankPayment = {
      method: pay,
      cost: payment.cost
    };
    try {
      r = await actions.rankFuse([keptId, ...donors.map(b => b.id)], keptId, pay, payment.cost);
    } catch (_) {
      r = {
        ok: false,
        reason: "rarity_xp_error"
      };
    }
    if (!r.ok) {
      setBusy(false);
      toast(I18N.localizeServerError(r.reason), "bad");
      return;
    }
    setConfirm(false);
    setKeptId(null);
    setDonorIds([]);
    setPay(null);
    const done = () => {
      setResult(r.beast);
      setBusy(false);
      if (r.equipmentDetached.length) toast(I18N.t("FG_RANK_EQUIP_BACK", r.equipmentDetached.length), "good");
    };
    if (window.FA_FORGE_CINE) window.FA_FORGE_CINE.play({
      mode: "rank",
      kind: "entity",
      success: true,
      rankCards,
      rankPayment,
      result: r.beast,
      color: D.RANK_COLORS[r.newRank],
      onDone: done
    });else done();
  }
  const same = recipe ? g.roster.filter(b => F.rankCompatible(recipe, b, keptId)).length : 0;
  const routeTiles = Object.entries(D.PREVIEW_RANK_DONORS);
  function rankSeal(rank) {
    return /*#__PURE__*/React.createElement("span", {
      className: "rank-workshop-seal",
      style: {
        "--rank-tone": D.RANK_COLORS[rank]
      }
    }, rank);
  }
  function slot(card, label, kind) {
    return /*#__PURE__*/React.createElement("div", {
      className: "rank-workshop-slot",
      "data-slot": kind,
      "data-filled": !!card
    }, /*#__PURE__*/React.createElement("span", {
      className: "rank-workshop-slot-label"
    }, label), card ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("img", {
      src: window.NewInterface?.entityCardArt(card) || D.artFor(card),
      alt: ""
    }), /*#__PURE__*/React.createElement("strong", {
      title: D.displayName(card)
    }, D.displayName(card)), /*#__PURE__*/React.createElement("small", null, rarityLabel(card.rarity))) : /*#__PURE__*/React.createElement("strong", null, I18N.t("FG_RANK_SLOT_EMPTY")));
  }
  return /*#__PURE__*/React.createElement("div", {
    "data-rank-preview": true,
    className: "rank-workshop"
  }, /*#__PURE__*/React.createElement("header", {
    className: "rank-workshop-banner"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
    className: "forge-summon-kicker"
  }, I18N.t("PLAY_ENTITY_STATION"), " / ", I18N.t("FG_RANGS")), /*#__PURE__*/React.createElement("h2", null, I18N.t("FG_RANK_WORKSHOP")), /*#__PURE__*/React.createElement("p", null, I18N.t("NI_RANK_RULE"))), /*#__PURE__*/React.createElement("div", {
    className: "rank-workshop-route"
  }, routeTiles.map(([rank, count]) => /*#__PURE__*/React.createElement("div", {
    key: rank,
    "data-active": recipe?.rank === rank
  }, /*#__PURE__*/React.createElement("div", null, rankSeal(rank), /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }, "\u2192"), rankSeal(F.rankNext(rank))), /*#__PURE__*/React.createElement("small", null, I18N.t(count === 1 ? "FG_RANK_DONOR_ONE" : "FG_RANK_DONOR_MANY", count)))))), /*#__PURE__*/React.createElement("div", {
    className: "rank-workshop-deck"
  }, /*#__PURE__*/React.createElement("section", {
    className: "rank-workshop-dock",
    "aria-label": I18N.t("NI_CITADEL_FORGE")
  }, /*#__PURE__*/React.createElement("h3", null, I18N.t("FG_RANK_WORKBENCH")), /*#__PURE__*/React.createElement("div", {
    className: "rank-workshop-slots"
  }, slot(kept, I18N.t("FG_RANK_SLOT_KEEP"), "keep"), Array.from({
    length: recipe?.donors ?? 1
  }, (_, i) => /*#__PURE__*/React.createElement(React.Fragment, {
    key: i
  }, slot(donors[i], I18N.t("FG_RANK_SLOT_DONOR"), "donor")))), recipe && /*#__PURE__*/React.createElement("p", {
    className: "rank-workshop-count"
  }, I18N.t("NI_RANK_PROGRESS", donors.length, recipe.donors))), /*#__PURE__*/React.createElement("section", {
    className: "rank-workshop-console",
    "data-rank-recipe": recipe ? true : undefined
  }, /*#__PURE__*/React.createElement("h3", null, I18N.t("FG_RANK_ON_PROMOTION")), recipe ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "rank-workshop-command"
  }, /*#__PURE__*/React.createElement("strong", null, D.displayName(kept)), /*#__PURE__*/React.createElement("span", null, rankSeal(recipe.rank), /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }, "\u2192"), rankSeal(recipe.next))), /*#__PURE__*/React.createElement("p", null, I18N.t("FG_RANK_SUCCESS"), " ", /*#__PURE__*/React.createElement("strong", null, "100 %")), same < recipe.donors && /*#__PURE__*/React.createElement("p", {
    className: "rank-workshop-short",
    role: "status"
  }, I18N.t("FG_RANK_DONORS_MISSING", recipe.donors - same)), /*#__PURE__*/React.createElement("fieldset", null, /*#__PURE__*/React.createElement("legend", null, I18N.t("NI_RANK_PAY_PICK")), /*#__PURE__*/React.createElement("div", {
    className: "rank-workshop-pay"
  }, Object.keys(recipe.prices).map(method => {
    const offer = F.rankPayment(g, recipe, method);
    return /*#__PURE__*/React.createElement("label", {
      key: method,
      "data-selected": method === pay,
      "data-available": offer.affordable
    }, /*#__PURE__*/React.createElement("input", {
      type: "radio",
      name: "preview-rank-pay",
      "data-rank-pay": method,
      checked: pay === method,
      disabled: busy || !offer.affordable,
      onChange: () => setPay(method)
    }), method === "fa" ? /*#__PURE__*/React.createElement(TokenIcon, {
      s: 21
    }) : /*#__PURE__*/React.createElement(TicketIcon, {
      kind: method,
      s: 30
    }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, fmt(offer.cost), " ", currency(method)), /*#__PURE__*/React.createElement("small", null, I18N.t("NI_RANK_PAY_BALANCE", fmt(offer.balance)))));
  })))) : /*#__PURE__*/React.createElement("p", null, I18N.t("NI_CITADEL_PICK")), /*#__PURE__*/React.createElement("button", {
    className: "btn rank-workshop-submit",
    type: "button",
    disabled: !ready || busy,
    onClick: () => setConfirm(true)
  }, I18N.t("FG_RANK_BTN")))), result && /*#__PURE__*/React.createElement("div", {
    className: "forge-entity-result",
    "data-forged": "true",
    "data-rank-result": true
  }, /*#__PURE__*/React.createElement("div", {
    className: "eyebrow forge-result-stamp"
  }, I18N.t("FG_RANK_OK", result.rank, D.displayName(result))), /*#__PURE__*/React.createElement(CreatureCard, {
    beast: result,
    result: true,
    showXp: true
  })), /*#__PURE__*/React.createElement("header", {
    className: "rank-workshop-stock-head"
  }, /*#__PURE__*/React.createElement("h3", null, I18N.t("NI_CITADEL_COLLECTION")), window.FA_LOCAL_PREVIEW && /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn ghost",
    "data-rank-stock": true,
    disabled: busy,
    onClick: () => actions.rankTestStock(kept?.rarity || D.RARITY_LIST[0])
  }, I18N.t("NI_RANK_STOCK"))), /*#__PURE__*/React.createElement("div", {
    className: "grid-cards rank-workshop-stock"
  }, g.roster.map(b => {
    const isKept = b.id === keptId,
      isDonor = donorIds.includes(b.id),
      eligible = F.rankCompatible(recipe, b, keptId);
    return /*#__PURE__*/React.createElement("div", {
      key: b.id,
      className: "rank-stock-card",
      "data-rank-card": b.id,
      "data-rank-tier": b.rank,
      "data-rank-role": isKept ? "kept" : isDonor ? "donor" : undefined
    }, /*#__PURE__*/React.createElement(CreatureCard, {
      beast: b,
      selected: isKept || isDonor
    }), /*#__PURE__*/React.createElement("div", {
      className: "rank-workshop-card-actions",
      role: "group",
      "aria-label": D.displayName(b)
    }, isKept ? /*#__PURE__*/React.createElement("span", {
      className: "rank-stock-status",
      "data-status": "kept"
    }, I18N.t("FG_KEPT")) : F.rankRecipe(b) && /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "rank-stock-action",
      "data-rank-keep": true,
      disabled: busy,
      "aria-label": I18N.t("FG_RANK_KEEP") + " : " + D.displayName(b),
      onClick: () => select(b)
    }, I18N.t("FG_RANK_KEEP_SHORT")), eligible && /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "rank-stock-action",
      "data-rank-donor": true,
      "aria-pressed": isDonor,
      "aria-label": I18N.t(isDonor ? "NI_RANK_REMOVE" : "NI_RANK_ADD") + " : " + D.displayName(b),
      disabled: busy || !isDonor && donors.length >= recipe.donors,
      onClick: () => toggle(b)
    }, I18N.t(isDonor ? "FG_RANK_REMOVE_SHORT" : "FG_RANK_SACRIFICE_SHORT")), b.rank === "S" && /*#__PURE__*/React.createElement("span", {
      className: "rank-stock-status",
      "data-status": "max"
    }, I18N.t("NI_RANK_CAP"))));
  })), confirm && ready && ReactDOM.createPortal(/*#__PURE__*/React.createElement(Modal, {
    onClose: () => {
      if (!busy) setConfirm(false);
    },
    className: "rank-confirm-modal",
    titleId: "forge-rank-confirm-title",
    closeLabel: I18N.t("CLOSE")
  }, /*#__PURE__*/React.createElement("header", {
    className: "rank-confirm-head"
  }, /*#__PURE__*/React.createElement("span", {
    className: "rank-confirm-kicker"
  }, I18N.t("NI_CITADEL_FORGE"), " / ", I18N.t("FG_RANGS")), /*#__PURE__*/React.createElement("h2", {
    id: "forge-rank-confirm-title"
  }, I18N.t("FG_RANK_CONFIRM_TITLE"))), /*#__PURE__*/React.createElement("div", {
    className: "rank-confirm-body"
  }, /*#__PURE__*/React.createElement("section", {
    className: "rank-confirm-kept",
    "aria-labelledby": "forge-rank-confirm-kept"
  }, /*#__PURE__*/React.createElement("img", {
    className: "rank-confirm-portrait",
    src: window.NewInterface?.entityCardArt(kept) || D.artFor(kept),
    alt: ""
  }), /*#__PURE__*/React.createElement("div", {
    className: "rank-confirm-card-copy"
  }, /*#__PURE__*/React.createElement("h3", {
    id: "forge-rank-confirm-kept"
  }, I18N.t("FG_RANK_SLOT_KEEP")), /*#__PURE__*/React.createElement("strong", null, D.displayName(kept)), /*#__PURE__*/React.createElement("span", null, I18N.t("FG_RANK_CONFIRM_META", rarityLabel(kept.rarity), kept.level, fmt(kept.xp || 0)))), /*#__PURE__*/React.createElement("div", {
    className: "rank-confirm-route",
    "aria-label": I18N.t("FG_RANK_CONFIRM_ROUTE", kept.rank, recipe.next)
  }, rankSeal(kept.rank), /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }, "\u2192"), rankSeal(recipe.next))), /*#__PURE__*/React.createElement("p", {
    className: "rank-confirm-preserved"
  }, I18N.t("FG_RANK_CONFIRM_KEEP_NOTE")), /*#__PURE__*/React.createElement("section", {
    className: "rank-confirm-sacrifice",
    "aria-labelledby": "forge-rank-confirm-donors"
  }, /*#__PURE__*/React.createElement("h3", {
    id: "forge-rank-confirm-donors"
  }, I18N.t("NI_RANK_CONSUME", donors.length)), /*#__PURE__*/React.createElement("ul", null, donors.map(b => /*#__PURE__*/React.createElement("li", {
    key: b.id
  }, /*#__PURE__*/React.createElement("img", {
    className: "rank-confirm-portrait",
    src: window.NewInterface?.entityCardArt(b) || D.artFor(b),
    alt: ""
  }), /*#__PURE__*/React.createElement("strong", null, D.displayName(b)), /*#__PURE__*/React.createElement("span", null, I18N.t("FG_RANK"), " ", b.rank)))), /*#__PURE__*/React.createElement("p", null, I18N.t("NI_RANK_EQUIP")))), /*#__PURE__*/React.createElement("footer", {
    className: "rank-confirm-footer"
  }, /*#__PURE__*/React.createElement("div", {
    className: "rank-confirm-cost",
    "data-rank-confirm-cost": true
  }, pay === "fa" ? /*#__PURE__*/React.createElement(TokenIcon, {
    s: 19
  }) : /*#__PURE__*/React.createElement(TicketIcon, {
    kind: pay,
    s: 23
  }), /*#__PURE__*/React.createElement("strong", null, I18N.t("NI_RANK_PAY_TOTAL", fmt(payment.cost) + " " + currency(pay)))), /*#__PURE__*/React.createElement("div", {
    className: "rank-confirm-actions"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn rank-confirm-back",
    autoFocus: true,
    disabled: busy,
    onClick: () => setConfirm(false)
  }, I18N.t("FG_RANK_ALERT_BACK")), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn rank-confirm-go",
    "data-rank-confirm": true,
    disabled: busy,
    onClick: advance
  }, I18N.t("FG_RANK_ALERT_CONFIRM"))))), document.body));
}
function ForgeRangs() {
  const {
    g,
    actions,
    toast
  } = useFA();
  // La sélection garde les ENTITÉS (pas les ids) : la modale doit pouvoir nommer leur niveau,
  // leur XP, leurs talents et leur équipement.
  const [sel, setSel] = useState([]);
  // La carte GARDÉE (décision fondateur 21/11/2026) : elle survit et monte d'un rang EN PLACE,
  // avec son niveau, son XP, sa rareté, son art et ses talents. `null` = la première
  // sélectionnée. L'id est revalidé à chaque rendu : une carte décochée ne peut pas rester
  // « gardée » et la modale annonce toujours la même carte que l'écran.
  const [keptSel, setKeptSel] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const F = window.FA_FORGE_UI;
  const st = F.rankFuseState({
    sel,
    balance: g.liquid + g.locked,
    busy
  });
  const choices = F.rankFuseKeptChoices(sel);
  const keptId = choices.some(c => c.id === keptSel) ? keptSel : choices[0] ? choices[0].id : null;
  const warn = F.rankFuseWarning(sel, keptId);
  const sorted = g.roster.slice().sort((a, b) => D.RARITY_ORDER[b.rarity] - D.RARITY_ORDER[a.rarity] || D.RANK_LIST.indexOf(b.rank) - D.RANK_LIST.indexOf(a.rank));

  // Une carte grisée ne réagit pas : elle se lirait comme un bug. On ne grise que ce que le
  // clic refusera, pour la MÊME raison (autre rang ou autre rareté que la première choisie).
  function clickable(b) {
    if (!sel.length) return true;
    if (sel.some(x => x.id === b.id)) return true;
    return F.rankKey(b) === F.rankKey(sel[0]) && F.rarityKey(b) === F.rarityKey(sel[0]);
  }
  function toggle(b) {
    const next = F.rankSelToggle(sel, b);
    if (next === null) {
      // Un clic refusé doit se DIRE, et dire POURQUOI : plafond, rang ou rareté.
      const why = sel.length >= 3 ? "FG_RANK_SEL_MAX" : sel.length && F.rarityKey(b) !== F.rarityKey(sel[0]) ? "FG_RANK_RARITY_MISMATCH" : "FG_RANK_MISMATCH";
      toast(I18N.t(why), "bad");
      return;
    }
    setSel(next);
    if (!next.some(x => x.id === keptSel)) setKeptSel(next.length ? next[0].id : null);
  }
  async function doRankFuse() {
    if (busy) return;
    setBusy(true);
    const rankCards = rankSceneCards(sel.find(b => b.id === keptId), sel.filter(b => b.id !== keptId));
    const r = await actions.rankFuse(sel.map(b => b.id), keptId);
    setBusy(false);
    if (!r.ok) {
      toast(I18N.localizeServerError(r.reason), "bad");
      return;
    }
    setConfirm(false);
    setSel([]);
    setKeptSel(null);
    // Le résultat (toast) passe par onDone : il est donc rendu dans TOUS les cas — fin,
    // saut d'un clic, mouvement réduit, module absent. Jamais un silence après 50 000 FA.
    const showResult = () => {
      toast(I18N.t("FG_RANK_OK", r.newRank || "?", r.beast ? D.displayName(r.beast) : ""), "good");
      // Les items portés par les trois sortantes sont rendus : le joueur doit le LIRE, pas
      // le découvrir en fouillant son inventaire. Le serveur envoie la liste exacte.
      if (r.equipmentDetached && r.equipmentDetached.length) {
        toast(I18N.t("FG_RANK_EQUIP_BACK", r.equipmentDetached.length), "good");
      }
    };
    if (window.FA_FORGE_CINE) {
      window.FA_FORGE_CINE.play({
        mode: "rank",
        success: true,
        rankCards,
        tier: r.newRank || "C",
        result: r.beast,
        kind: "entity",
        color: D.RANK_COLORS[r.newRank] || "#FACC15",
        onDone: showResult
      });
    } else showResult();
  }
  return /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "flex between center wrap",
    style: {
      marginBottom: 16,
      gap: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "mono muted",
    style: {
      fontSize: 13
    }
  }, I18N.t("FG_RANK_HINT")), st.rank && /*#__PURE__*/React.createElement("div", {
    className: "flex gap12 center"
  }, /*#__PURE__*/React.createElement("span", {
    className: "pill",
    style: {
      color: "var(--success)"
    }
  }, I18N.t("FG_RANK_SUCCESS"), " 100%"), /*#__PURE__*/React.createElement("span", {
    className: "pill",
    style: {
      color: D.RANK_COLORS[st.rank] || "var(--text)"
    }
  }, I18N.t("FG_RANK"), " ", st.rank), st.nextRank && /*#__PURE__*/React.createElement("span", {
    className: "pill",
    style: {
      color: D.RANK_COLORS[st.nextRank] || "var(--text)"
    }
  }, I18N.t("FG_RANK_TARGET", st.nextRank)), st.cost != null && /*#__PURE__*/React.createElement("span", {
    className: "pill",
    style: {
      color: st.showInsufficient ? "var(--alert)" : "var(--text)"
    }
  }, /*#__PURE__*/React.createElement(FaText, {
    text: I18N.t("FG_RANK_COST_PILL", fmt(st.cost))
  })), /*#__PURE__*/React.createElement("button", {
    className: "btn btn-forge",
    disabled: st.disabled,
    onClick: () => setConfirm(true),
    style: {
      flexShrink: 0,
      whiteSpace: "nowrap"
    }
  }, busy ? "…" : I18N.t("FG_RANK_BTN")))), st.maxRank && /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      color: "var(--alert)",
      fontSize: 12,
      marginBottom: 10
    }
  }, I18N.t("FG_RANK_MAX")), !st.maxRank && sel.length === 0 && /*#__PURE__*/React.createElement("div", {
    className: "mono muted",
    style: {
      fontSize: 12,
      marginBottom: 10
    }
  }, I18N.t("FG_RANK_NONE")), !st.rank && (() => {
    const T = D.FORGE && D.FORGE.RANK_FUSE_COST || {};
    const ordre = ["C", "B", "A"].filter(r => T[r] != null);
    if (!ordre.length) return null;
    return /*#__PURE__*/React.createElement("div", {
      className: "mono muted",
      style: {
        fontSize: 12,
        marginBottom: 10
      }
    }, /*#__PURE__*/React.createElement(FaText, {
      text: I18N.t("FG_RANK_PRICES", ordre.map(r => `${r} ${fmt(T[r])} FA`).join(" · "))
    }));
  })(), !st.maxRank && sel.length > 0 && sel.length < 3 && /*#__PURE__*/React.createElement("div", {
    className: "mono muted",
    style: {
      fontSize: 12,
      marginBottom: 10
    }
  }, I18N.t("FG_RANK_MISSING", 3 - sel.length, st.rank)), st.showInsufficient && /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      color: "var(--alert)",
      fontSize: 12,
      marginBottom: 10
    }
  }, I18N.t("INSUFFICIENT", g.liquid + g.locked, st.cost || 0)), /*#__PURE__*/React.createElement("div", {
    className: "grid-cards"
  }, sorted.map(b => {
    const role = sel.some(x => x.id === b.id);
    const isKept = role && b.id === keptId;
    // DEUX rôles, deux mots (patte des pastilles de la fusion de rareté 2 → 1) : la carte
    // gardée est « Conservée », les deux autres « Sacrifiée » — et chaque sacrifiée porte
    // un bouton « Garder cette carte » qui DÉSIGNE la gardée. Un second clic sur une carte
    // déjà sélectionnée la retirerait : le choix de la gardée a donc sa propre cible, et
    // son clic ne doit pas remonter jusqu'à la carte.
    // Pas de pastille de rang : le rang est DÉJÀ écrit sur l'art de la carte (data.js artFor
    // sert <type>_<rang>.webp, le visuel porte son rang). Décision fondateur du 03/11/2026.
    const roleColor = isKept ? "var(--success)" : "var(--alert)";
    const badge = role ? /*#__PURE__*/React.createElement("div", {
      style: {
        position: "absolute",
        bottom: 8,
        left: "50%",
        transform: "translateX(-50%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 4,
        whiteSpace: "nowrap"
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "pill",
      style: {
        background: "var(--bg)",
        color: roleColor,
        border: `1px solid ${roleColor}`
      }
    }, isKept ? I18N.t("FG_KEPT") : I18N.t("FG_SACRIFICED")), !isKept && /*#__PURE__*/React.createElement("div", {
      className: "pill",
      role: "button",
      tabIndex: 0,
      title: I18N.t("FG_RANK_KEEP"),
      style: {
        background: "var(--bg)",
        color: "var(--success)",
        border: "1px solid var(--success)",
        cursor: "pointer"
      },
      onClick: e => {
        e.stopPropagation();
        setKeptSel(b.id);
      }
    }, "\u21C4 ", I18N.t("FG_RANK_KEEP"))) : null;
    return /*#__PURE__*/React.createElement("div", {
      key: b.id,
      style: {
        opacity: clickable(b) ? 1 : 0.32,
        pointerEvents: clickable(b) ? "auto" : "none",
        transition: "opacity .2s"
      }
    }, /*#__PURE__*/React.createElement(CreatureCard, {
      beast: b,
      selectable: true,
      selected: role,
      onClick: () => toggle(b),
      badge: badge
    }));
  })), confirm && warn && /*#__PURE__*/React.createElement(RankFuseWarningModal, {
    warn: warn,
    state: st,
    busy: busy,
    onBack: () => setConfirm(false),
    onConfirm: doRankFuse
  }));
}
function RerollPreviewModal({
  preview,
  busy,
  onValidate,
  onAgain,
  onKeep,
  onClose = onKeep
}) {
  const {
    Modal
  } = window;
  const F = window.FA_FORGE_UI;
  const rows = F.rerollDiff(preview.old_stats, preview.new_stats, preview.locks);
  const color = dir => dir === "up" ? "var(--success)" : dir === "down" ? "var(--alert)" : "var(--text-dim)";
  const arrow = dir => dir === "up" ? "▲" : dir === "down" ? "▼" : "=";
  return /*#__PURE__*/React.createElement(Modal, {
    onClose: onClose,
    accent: "var(--elec)"
  }, /*#__PURE__*/React.createElement("div", {
    className: "h1",
    style: {
      fontSize: 24,
      color: "var(--elec)",
      textAlign: "center",
      marginBottom: 14
    }
  }, I18N.t("REROLL_PREVIEW_TITLE")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "1fr auto auto",
      gap: "6px 14px",
      alignItems: "center",
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "mono muted",
    style: {
      fontSize: 11
    }
  }), /*#__PURE__*/React.createElement("span", {
    className: "mono muted",
    style: {
      fontSize: 11,
      textAlign: "right"
    }
  }, I18N.t("REROLL_CURRENT")), /*#__PURE__*/React.createElement("span", {
    className: "mono muted",
    style: {
      fontSize: 11,
      textAlign: "right"
    }
  }, I18N.t("REROLL_PROPOSED")), rows.map(r => [/*#__PURE__*/React.createElement("span", {
    key: r.key + "l",
    className: "mono",
    style: {
      fontSize: 13,
      opacity: r.locked ? 0.6 : 1
    }
  }, r.locked ? "🔒 " : "", r.label), /*#__PURE__*/React.createElement("span", {
    key: r.key + "f",
    className: "mono",
    style: {
      fontSize: 13,
      textAlign: "right",
      color: "var(--text-dim)"
    }
  }, r.from), /*#__PURE__*/React.createElement("span", {
    key: r.key + "t",
    className: "mono",
    style: {
      fontSize: 13,
      textAlign: "right",
      color: r.locked ? "var(--text-dim)" : color(r.dir),
      opacity: r.locked ? 0.6 : 1
    }
  }, r.to, " ", r.locked ? "=" : arrow(r.dir))])), /*#__PURE__*/React.createElement("div", {
    className: "mono muted",
    style: {
      fontSize: 11,
      marginBottom: 14
    }
  }, I18N.t("REROLL_REFUND_HINT")), /*#__PURE__*/React.createElement("div", {
    className: "flex gap8",
    style: {
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("button", {
    className: "btn btn-success",
    disabled: busy,
    onClick: onValidate
  }, I18N.t("REROLL_VALIDATE")), onAgain && /*#__PURE__*/React.createElement("button", {
    className: "btn btn-elec",
    disabled: busy,
    onClick: onAgain
  }, /*#__PURE__*/React.createElement(FaText, {
    text: I18N.t("REROLL_AGAIN", F.withLockCost(preview.next_reroll_cost || 0, (preview.locks || []).length))
  })), /*#__PURE__*/React.createElement("button", {
    className: "btn",
    disabled: busy,
    onClick: onKeep
  }, I18N.t("REROLL_KEEP_OLD"))));
}
function PendingForgeReroll({
  card
}) {
  const {
      actions,
      toast
    } = useFA(),
    [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false);
  const pending = card.pending_reroll;
  const t = key => I18N.t(key);
  async function resolve(accept) {
    if (busy) return;
    setBusy(true);
    try {
      const r = await (accept ? actions.rerollConfirm(card.id) : actions.rerollDiscard(card.id));
      if (r.ok) {
        setOpen(false);
        toast(accept ? t("FG_REROLL_OK") : I18N.t("REROLL_KEPT_OLD", r.refunded || 0), "good");
      } else toast(I18N.localizeServerError(r.reason), "bad");
    } finally {
      setBusy(false);
    }
  }
  return /*#__PURE__*/React.createElement("section", {
    className: "spec-comparison",
    "data-spec-pending": true
  }, /*#__PURE__*/React.createElement("h4", null, t("FG_PENDING_TITLE")), /*#__PURE__*/React.createElement("p", null, t("FG_PENDING_HINT")), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn btn-elec",
    onClick: () => setOpen(true)
  }, t("FG_PENDING_REVIEW")), open && /*#__PURE__*/React.createElement(RerollPreviewModal, {
    preview: {
      old_stats: card,
      new_stats: pending.stats,
      locks: pending.locks
    },
    busy: busy,
    onClose: () => {
      if (!busy) setOpen(false);
    },
    onValidate: () => resolve(true),
    onKeep: () => resolve(false)
  }));
}
function ForgeSpecializePreview() {
  const {
      g,
      actions,
      toast
    } = useFA(),
    F = D;
  const [id, setId] = useState(null),
    [from, setFrom] = useState("def"),
    [to, setTo] = useState("spd"),
    [points, setPoints] = useState(1);
  const [review, setReview] = useState(null),
    [busy, setBusy] = useState(false),
    editor = React.useRef(null);
  const card = g.roster.find(b => b.id === id),
    bounds = F.specializeQuote(card, from, to, 1);
  const amount = Math.max(1, Math.min(points, bounds?.available || 1));
  const balance = (g.liquid ?? 0) + (window.FA_LOCAL_CONNECTED ? g.locked ?? 0 : 0);
  const quote = F.specializeQuote(card, from, to, amount),
    canPay = !!quote?.next && balance >= quote.cost;
  const t = (...args) => I18N.t(...args),
    stat = k => t("MUT_STAT_" + k.toUpperCase());
  const marks = {
    hp: "♥",
    atk: "↗",
    def: "⬡",
    spd: "»",
    mag: "✧"
  };
  const art = b => window.NewInterface?.entityCardArt(b) || D.artFor(b);
  const compare = (before, after, effective = false) => /*#__PURE__*/React.createElement("div", {
    className: "spec-deltas",
    "data-spec-deltas": effective ? "effective" : "base"
  }, F.specializeStats.map(k => {
    const value = beast => effective ? F.eff(beast, k) : beast["base_" + k];
    const a = value(before),
      b = value(after),
      d = b - a;
    return /*#__PURE__*/React.createElement("div", {
      key: k,
      "data-spec-stat": k,
      "data-change": d > 0 ? "gain" : d < 0 ? "loss" : "same"
    }, /*#__PURE__*/React.createElement("small", null, /*#__PURE__*/React.createElement("span", {
      "aria-hidden": "true"
    }, marks[k]), " ", stat(k)), /*#__PURE__*/React.createElement("span", {
      className: "spec-stat-values"
    }, d !== 0 && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("span", null, fmt(a)), /*#__PURE__*/React.createElement("span", {
      "aria-hidden": "true"
    }, "\u2192")), /*#__PURE__*/React.createElement("strong", null, fmt(b))), d !== 0 && /*#__PURE__*/React.createElement("b", {
      className: "spec-delta"
    }, d > 0 ? "+" : "−", fmt(Math.abs(d))));
  }));
  const comparison = (before, after) => /*#__PURE__*/React.createElement("div", {
    className: "spec-comparisons"
  }, /*#__PURE__*/React.createElement("section", {
    className: "spec-comparison",
    "data-stat-view": "effective"
  }, /*#__PURE__*/React.createElement("h4", null, t("NI_SPEC_EFFECTIVE", fmt(before.level))), compare(before, after, true)), /*#__PURE__*/React.createElement("section", {
    className: "spec-comparison",
    "data-stat-view": "base"
  }, /*#__PURE__*/React.createElement("h4", null, t("NI_SPEC_COMPARE")), compare(before, after)));
  function pick(b) {
    setId(b.id);
    setPoints(1);
    if (!F.specializeQuote(b, from, to, 1)?.next) {
      const viable = F.specializeStats.flatMap(dst => F.specializeStats.map(src => [src, dst])).find(([src, dst]) => F.specializeQuote(b, src, dst, 1)?.next);
      if (viable) {
        setFrom(viable[0]);
        setTo(viable[1]);
      }
    }
    editor.current?.focus({
      preventScroll: true
    });
    editor.current?.scrollIntoView({
      block: "nearest"
    });
  }
  async function apply() {
    if (busy || !review) return;
    setBusy(true);
    try {
      const r = await actions.specialize(review.card.id, review.from, review.to, review.amount, review.quote.token);
      setReview(null);
      toast(r.ok ? t("NI_SPEC_DONE") : I18N.localizeServerError(r.reason), r.ok ? "good" : "bad");
      if (r.ok) setPoints(1);
    } finally {
      setBusy(false);
    }
  }
  return /*#__PURE__*/React.createElement("div", {
    "data-spec-preview": true,
    className: "spec-workshop"
  }, /*#__PURE__*/React.createElement("header", {
    className: "spec-banner"
  }, /*#__PURE__*/React.createElement("div", {
    className: "spec-emblem",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/nav-icons/citadel/forge.webp?v=503",
    alt: "",
    width: "72",
    height: "72"
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
    className: "forge-summon-kicker"
  }, t("PLAY_ENTITY_STATION"), " / ", t("NI_SPEC_TITLE")), /*#__PURE__*/React.createElement("h2", null, t("NI_SPEC_WORKSHOP")), /*#__PURE__*/React.createElement("p", null, t("NI_SPEC_HINT", D.PREVIEW_SPECIALIZE_LIMIT)))), /*#__PURE__*/React.createElement("div", {
    className: "spec-deck"
  }, /*#__PURE__*/React.createElement("section", {
    className: "spec-roster",
    "aria-label": t("NI_CITADEL_COLLECTION")
  }, /*#__PURE__*/React.createElement("header", null, /*#__PURE__*/React.createElement("h3", null, t("NI_CITADEL_COLLECTION")), /*#__PURE__*/React.createElement("span", {
    className: "spec-count"
  }, fmt(g.roster.length))), /*#__PURE__*/React.createElement("div", {
    className: "spec-roster-list"
  }, g.roster.map(b => /*#__PURE__*/React.createElement("button", {
    key: b.id,
    type: "button",
    "data-spec-card": b.id,
    "data-spec-pick": true,
    "aria-pressed": id === b.id,
    disabled: busy,
    onClick: () => pick(b)
  }, /*#__PURE__*/React.createElement("img", {
    src: art(b),
    alt: "",
    width: "52",
    height: "62",
    loading: "lazy"
  }), /*#__PURE__*/React.createElement("span", {
    className: "spec-entity-label"
  }, /*#__PURE__*/React.createElement("strong", null, D.displayName(b)), /*#__PURE__*/React.createElement("small", null, rarityLabel(b.rarity), " \xB7 ", t("NI_SPEC_LEVEL", fmt(b.level)))), /*#__PURE__*/React.createElement("span", {
    className: "rank-workshop-seal",
    style: {
      "--rank-tone": D.RANK_COLORS[b.rank]
    }
  }, b.rank), /*#__PURE__*/React.createElement("span", {
    className: "spec-roster-check",
    "aria-hidden": "true"
  }, id === b.id ? "✓" : "›")))), !g.roster.length && /*#__PURE__*/React.createElement("p", null, t("NI_SPEC_EMPTY"))), /*#__PURE__*/React.createElement("section", {
    ref: editor,
    tabIndex: -1,
    className: "spec-console",
    "aria-label": t("NI_SPEC_TITLE"),
    "data-filled": !!card
  }, !card ? /*#__PURE__*/React.createElement("div", {
    className: "spec-idle"
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }, "\u2212 \u21E2 +"), /*#__PURE__*/React.createElement("h3", null, t("NI_SPEC_SELECT")), /*#__PURE__*/React.createElement("p", null, t("NI_SPEC_PICK"))) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("header", {
    className: "spec-active"
  }, /*#__PURE__*/React.createElement("img", {
    src: art(card),
    alt: "",
    width: "60",
    height: "72"
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
    className: "forge-summon-kicker"
  }, t("NI_SPEC_TITLE")), /*#__PURE__*/React.createElement("h3", null, D.displayName(card)), /*#__PURE__*/React.createElement("small", null, rarityLabel(card.rarity), " \xB7 ", t("NI_SPEC_LEVEL", fmt(card.level))))), card.pending_reroll?.stats ? /*#__PURE__*/React.createElement(PendingForgeReroll, {
    key: card.id,
    card: card
  }) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "spec-transfer"
  }, /*#__PURE__*/React.createElement("label", {
    "data-side": "from"
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("i", {
    "aria-hidden": "true"
  }, "\u2212"), " ", t("NI_SPEC_FROM")), /*#__PURE__*/React.createElement("select", {
    "data-spec-from": true,
    value: from,
    onChange: e => {
      setFrom(e.target.value);
      if (e.target.value === to) setTo(from);
      setPoints(1);
    }
  }, F.specializeStats.map(k => /*#__PURE__*/React.createElement("option", {
    key: k,
    value: k
  }, stat(k))))), /*#__PURE__*/React.createElement("span", {
    className: "spec-flow",
    "aria-hidden": "true"
  }, "\u27F6"), /*#__PURE__*/React.createElement("label", {
    "data-side": "to"
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("i", {
    "aria-hidden": "true"
  }, "+"), " ", t("NI_SPEC_TO")), /*#__PURE__*/React.createElement("select", {
    "data-spec-to": true,
    value: to,
    onChange: e => {
      setTo(e.target.value);
      if (e.target.value === from) setFrom(to);
      setPoints(1);
    }
  }, F.specializeStats.map(k => /*#__PURE__*/React.createElement("option", {
    key: k,
    value: k
  }, stat(k)))))), /*#__PURE__*/React.createElement("div", {
    className: "spec-amount"
  }, bounds?.available > 0 ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("label", {
    htmlFor: "preview-spec-amount"
  }, t("NI_SPEC_AMOUNT")), /*#__PURE__*/React.createElement("output", {
    htmlFor: "preview-spec-amount"
  }, fmt(amount), " / ", fmt(bounds.available)), /*#__PURE__*/React.createElement("input", {
    id: "preview-spec-amount",
    "data-spec-points": true,
    type: "range",
    min: "1",
    max: bounds.available,
    value: amount,
    onChange: e => setPoints(Number(e.target.value))
  })) : /*#__PURE__*/React.createElement("span", {
    role: "status"
  }, t("NI_SPEC_LIMIT"))), comparison(card, quote?.next || card), quote?.next && /*#__PURE__*/React.createElement("div", {
    className: "spec-payment"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
    "data-spec-cost": true
  }, /*#__PURE__*/React.createElement(TokenIcon, {
    s: 21
  }), " ", t("NI_RANK_PAY_TOTAL", fmt(quote.cost) + " FA")), !canPay && /*#__PURE__*/React.createElement("small", {
    role: "status"
  }, t("INSUFFICIENT", fmt(balance), fmt(quote.cost)))), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn rank-workshop-submit",
    "data-spec-review": true,
    disabled: !canPay || busy,
    onClick: () => setReview({
      card,
      from,
      to,
      amount,
      quote
    })
  }, t("NI_SPEC_REVIEW"))))))), review && /*#__PURE__*/React.createElement(Modal, {
    onClose: () => {
      if (!busy) setReview(null);
    },
    accent: "var(--gold)"
  }, /*#__PURE__*/React.createElement("div", {
    className: "spec-workshop spec-confirm"
  }, /*#__PURE__*/React.createElement("h2", null, t("NI_SPEC_TITLE"), " \xB7 ", D.displayName(review.card)), comparison(review.card, review.quote.next), /*#__PURE__*/React.createElement("div", {
    className: "spec-payment"
  }, /*#__PURE__*/React.createElement("span", {
    "data-spec-confirm-cost": true
  }, /*#__PURE__*/React.createElement(TokenIcon, {
    s: 21
  }), " ", t("NI_RANK_PAY_TOTAL", fmt(review.quote.cost) + " FA")), /*#__PURE__*/React.createElement("div", {
    className: "flex wrap gap8"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn ghost",
    "data-spec-cancel": true,
    disabled: busy,
    onClick: () => setReview(null)
  }, t("NI_SPEC_CANCEL")), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn rank-workshop-submit",
    "data-spec-confirm": true,
    disabled: busy,
    onClick: apply
  }, t("NI_SPEC_APPLY")))))));
}
function ForgeReroll() {
  const {
    g,
    actions,
    toast
  } = useFA();
  const [sel, setSel] = useState(null);
  const [rerollBusy, setRerollBusy] = useState(false);
  const [preview, setPreview] = useState(null);
  const [locks, setLocks] = useState([]);
  const beast = sel ? g.roster.find(b => b.id === sel) : null;
  const F = window.FA_FORGE_UI;
  const baseCost = beast ? Math.round(D.FORGE.REROLL_BASE[beast.rarity] * (1 + 0.5 * beast.reroll_count)) : 0;
  const cost = F.withLockCost(baseCost, locks.length);
  const balOk = g.liquid + g.locked >= cost;
  async function doReroll() {
    if (rerollBusy) return;
    setRerollBusy(true);
    const r = await actions.reroll(sel, locks);
    setRerollBusy(false);
    if (!r.ok) {
      toast(I18N.localizeServerError(r.reason), "bad");
      return;
    }
    window.FA_FORGE_PRESENTATION.play({
      mode: "reroll",
      result: beast,
      kind: "entity",
      onDone: () => setPreview(r.preview)
    });
  }
  async function onValidate() {
    setRerollBusy(true);
    const r = await actions.rerollConfirm(sel);
    setRerollBusy(false);
    if (r.ok) {
      setPreview(null);
      toast(I18N.t("FG_REROLL_OK"), "good");
    } else toast(I18N.localizeServerError(r.reason), "bad");
  }
  async function onAgain() {
    setRerollBusy(true);
    const r = await actions.reroll(sel, locks);
    setRerollBusy(false);
    if (!r.ok) {
      toast(I18N.localizeServerError(r.reason), "bad");
      return;
    }
    window.FA_FORGE_PRESENTATION.play({
      mode: "reroll",
      result: beast,
      kind: "entity",
      onDone: () => setPreview(r.preview)
    });
  }
  async function onKeep() {
    setRerollBusy(true);
    const r = await actions.rerollDiscard(sel);
    setRerollBusy(false);
    if (r.ok) {
      setPreview(null);
      toast(I18N.t("REROLL_KEPT_OLD", r.refunded || 0), "good");
    } else toast(I18N.localizeServerError(r.reason), "bad");
  }
  return /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "flex between center wrap",
    style: {
      marginBottom: 16,
      gap: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "mono muted",
    style: {
      fontSize: 13
    }
  }, I18N.t("FG_REROLL_HINT")), beast && /*#__PURE__*/React.createElement("div", {
    className: "flex gap12 center"
  }, /*#__PURE__*/React.createElement("span", {
    className: "pill"
  }, "reroll #", beast.reroll_count + 1), /*#__PURE__*/React.createElement("button", {
    className: "btn btn-elec",
    disabled: !balOk || rerollBusy,
    onClick: doReroll
  }, rerollBusy ? "…" : /*#__PURE__*/React.createElement(FaText, {
    text: I18N.t("FG_REROLL_BTN", cost)
  })))), beast && /*#__PURE__*/React.createElement("div", {
    className: "flex wrap center",
    style: {
      gap: 6,
      marginBottom: 10
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "mono muted",
    style: {
      fontSize: 11
    }
  }, I18N.t("FG_LOCK_HINT")), F.LOCKABLE.map(({
    stat,
    key,
    label
  }) => {
    const on = locks.includes(stat);
    return /*#__PURE__*/React.createElement("span", {
      key: stat,
      className: "pill",
      onClick: () => {
        const next = F.toggleLock(locks, stat);
        if (next === null) {
          toast(I18N.t("FG_LOCK_MAX"), "bad");
          return;
        }
        setLocks(next);
      },
      style: {
        cursor: "pointer",
        userSelect: "none",
        border: on ? "1px solid var(--gold)" : undefined,
        color: on ? "var(--gold)" : undefined
      }
    }, on ? "🔒" : "🔓", " ", label, " ", beast[key]);
  })), !balOk && beast && /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      color: "var(--alert)",
      fontSize: 12,
      marginBottom: 10
    }
  }, I18N.t("INSUFFICIENT", g.liquid + g.locked, cost)), /*#__PURE__*/React.createElement("div", {
    className: "grid-cards"
  }, g.roster.slice().sort((a, b) => D.RARITY_ORDER[b.rarity] - D.RARITY_ORDER[a.rarity]).map(b => /*#__PURE__*/React.createElement(CreatureCard, {
    key: b.id,
    beast: b,
    selectable: true,
    selected: sel === b.id,
    onClick: () => {
      setSel(sel === b.id ? null : b.id);
      setLocks([]);
    }
  }))), preview && /*#__PURE__*/React.createElement(RerollPreviewModal, {
    preview: preview,
    busy: rerollBusy,
    onValidate: onValidate,
    onAgain: onAgain,
    onKeep: onKeep
  }));
}
function ForgeSummon() {
  const {
    g,
    actions,
    toast
  } = useFA();
  const [last, setLast] = useState(null);
  const [rolling, setRolling] = useState(false);
  const specialResult = !rolling && last?.rank === "S";
  const RevealBorder = window.FA_MAGIC_UI?.RevealBorder;
  const cost = D.ECON.MINT_COST;
  const balance = (g.liquid ?? 0) + (g.locked ?? 0);
  const balOk = balance >= cost;
  const locale = {
    FR: "fr-FR",
    EN: "en",
    ZH: "zh-CN"
  }[I18N.getLang()] || "fr-FR";
  const amount = n => new Intl.NumberFormat(locale).format(n);
  const percent = p => new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 2
  }).format(p);
  async function doSummon() {
    if (!balOk || rolling) return;
    setRolling(true);
    setLast(null);
    let r;
    try {
      r = await actions.summon();
    } catch {
      setRolling(false);
      toast(I18N.t("FG_ENTITY_SUMMON_ERROR"), "bad");
      return;
    }
    if (!r.ok) {
      setRolling(false);
      toast(I18N.localizeServerError(r.reason), "bad");
      return;
    }
    const reveal = () => {
      setLast(r.beast);
      setRolling(false);
      toast(I18N.t(r.beast.summon_roll_max ? "FG_SUMMON_OK_MAX" : "FG_SUMMON_OK", D.displayName(r.beast), I18N.t("FG_RANK") + " " + (r.beast.rank || "C")), "good");
    };
    if (window.FA_FORGE_CINE) {
      window.FA_FORGE_CINE.play({
        mode: "summon",
        success: true,
        tier: r.beast.rank || "C",
        result: r.beast,
        kind: "entity",
        color: D.RANK_COLORS[r.beast.rank || "C"] || "#46e6ff",
        onDone: reveal
      });
    } else reveal();
  }
  return /*#__PURE__*/React.createElement("div", {
    className: "forge-summon-bay"
  }, /*#__PURE__*/React.createElement("section", {
    className: "forge-summon-console",
    "aria-labelledby": "forge-summon-title"
  }, /*#__PURE__*/React.createElement("header", null, /*#__PURE__*/React.createElement("span", {
    className: "forge-summon-kicker"
  }, I18N.t("PLAY_ENTITY_STATION"), " / ", I18N.t("PLAY_INVOKE")), /*#__PURE__*/React.createElement("h2", {
    id: "forge-summon-title"
  }, I18N.t("FG_ENTITY_SUMMON_TITLE")), /*#__PURE__*/React.createElement("p", null, I18N.t("FG_ENTITY_SUMMON_DESC", rarityLabel("Common")))), /*#__PURE__*/React.createElement("div", {
    className: "forge-summon-ranks"
  }, /*#__PURE__*/React.createElement("h3", null, I18N.t("FG_ENTITY_SUMMON_ODDS")), /*#__PURE__*/React.createElement("ul", null, D.RANK_ODDS.map(([r, p]) => /*#__PURE__*/React.createElement("li", {
    key: r,
    style: {
      "--rank-ink": D.RANK_COLORS[r]
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "forge-summon-rank-seal",
    "aria-hidden": "true"
  }, r), /*#__PURE__*/React.createElement("span", null, I18N.t("FG_RANK"), " ", r), /*#__PURE__*/React.createElement("strong", null, percent(p)), /*#__PURE__*/React.createElement("i", {
    "aria-hidden": "true",
    style: {
      "--rank-fill": `${p * 100}%`
    }
  }))))), /*#__PURE__*/React.createElement("div", {
    className: "forge-summon-controls"
  }, /*#__PURE__*/React.createElement("p", {
    className: "forge-summon-balance"
  }, /*#__PURE__*/React.createElement("span", null, I18N.t("FG_ENTITY_SUMMON_BALANCE")), /*#__PURE__*/React.createElement("strong", null, /*#__PURE__*/React.createElement(TokenIcon, null), " ", amount(balance))), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn forge-summon-trigger",
    disabled: !balOk || rolling,
    onClick: doSummon
  }, rolling ? I18N.t("FG_ENTITY_SUMMON_BUSY") : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("span", null, I18N.t("FG_SUMMON")), /*#__PURE__*/React.createElement("strong", null, /*#__PURE__*/React.createElement(TokenIcon, null), " ", amount(cost)))), !balOk && !rolling && /*#__PURE__*/React.createElement("p", {
    className: "forge-summon-short",
    role: "status"
  }, I18N.t("FG_ENTITY_SUMMON_SHORT", amount(cost - balance))))), /*#__PURE__*/React.createElement("div", {
    className: "forge-entity-result forge-summon-stage",
    "data-forged": !!last,
    "data-magic-reveal": specialResult ? "true" : undefined,
    "aria-busy": rolling
  }, rolling ? /*#__PURE__*/React.createElement("div", {
    className: "forge-summon-plate",
    role: "status"
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/nav-icons/forge.png",
    alt: "",
    width: "40",
    height: "40"
  }), /*#__PURE__*/React.createElement("strong", null, I18N.t("FG_ENTITY_SUMMON_BUSY"))) : last ? /*#__PURE__*/React.createElement("div", {
    style: {
      width: "100%"
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "eyebrow forge-result-stamp"
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/LOGO_cut.webp",
    alt: ""
  }), I18N.t("MINT_TITLE")), /*#__PURE__*/React.createElement(CreatureCard, {
    beast: last,
    result: true
  })) : /*#__PURE__*/React.createElement("div", {
    className: "forge-summon-plate"
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/nav-icons/forge.png",
    alt: "",
    width: "42",
    height: "42"
  }), /*#__PURE__*/React.createElement("strong", null, I18N.t("FG_ENTITY_SUMMON_CHAMBER")), /*#__PURE__*/React.createElement("span", null, I18N.t("FG_ENTITY_SUMMON_EMPTY"))), specialResult && (RevealBorder ? /*#__PURE__*/React.createElement(RevealBorder, {
    key: last.id,
    reducedMotion: !!g.options?.reducedMotion
  }) : /*#__PURE__*/React.createElement("div", {
    className: "fa-magic-beam-static",
    "aria-hidden": "true"
  }))));
}

// Fragments d'expédition → relique (rang du fragment = rareté de la relique).
// Compteurs dans g.expFragments (GET /expeditions/state), coût 0 FA.
function ForgeFragments({
  onForged
}) {
  const {
    g,
    actions,
    toast
  } = useFA();
  const XU = window.FA_EXPEDITIONS_UI;
  const [crafting, setCrafting] = useState(null);
  const frags = g.expFragments || {};
  const amount = new Intl.NumberFormat({
    FR: "fr-FR",
    EN: "en",
    ZH: "zh-CN"
  }[I18N.getLang()] || "fr-FR");
  const rarities = Object.keys(window.FA_FORGE_UI.RANK_OF_RARITY);
  async function doCraft(rank) {
    if (crafting || (frags[rank] || 0) < XU.FRAGMENT_COSTS[rank]) return;
    setCrafting(rank);
    let revealing = false;
    try {
      let r = await actions.expeditionsCraftRelic(rank);
      if (!r.ok && r.reason === "retry") r = await actions.expeditionsCraftRelic(rank);
      if (!r.ok || !r.relic) {
        if (r.reason !== "auth") toast(XU.errText(r.reason || "generic"), "bad");
        return;
      }
      if (onForged) {
        onForged(r.relic, () => setCrafting(null));
        revealing = true;
      }
    } catch (_) {
      toast(XU.errText("generic"), "bad");
    } finally {
      if (!revealing) setCrafting(null);
    }
  }
  return /*#__PURE__*/React.createElement("section", {
    className: "relic-fragment-workshop",
    "aria-labelledby": "relic-fragment-title"
  }, /*#__PURE__*/React.createElement("header", {
    className: "relic-fragment-banner"
  }, /*#__PURE__*/React.createElement("span", {
    className: "relic-fragment-badge",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/expedition-loot-thumb-relics.webp",
    alt: "",
    width: "52",
    height: "52"
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "forge-summon-kicker"
  }, I18N.t("PLAY_RELIC_STATION")), /*#__PURE__*/React.createElement("h2", {
    id: "relic-fragment-title"
  }, I18N.t("EXP_FORGE_TITLE")), /*#__PURE__*/React.createElement("p", null, I18N.t("FG_RELIC_FRAG_INTRO")))), /*#__PURE__*/React.createElement("div", {
    className: "relic-fragment-racks"
  }, rarities.map((rarity, index) => {
    const rank = window.FA_FORGE_UI.RANK_OF_RARITY[rarity];
    const have = frags[rank] || 0,
      need = XU.FRAGMENT_COSTS[rank];
    const ready = have >= need;
    const name = rarityLabel(rarity);
    return /*#__PURE__*/React.createElement("article", {
      key: rank,
      className: "relic-fragment-rack",
      "data-rank": rank,
      "data-ready": ready,
      style: {
        "--fragment-tone": D.RARITY_COLORS[rarity]
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "relic-fragment-identity"
    }, /*#__PURE__*/React.createElement("span", {
      className: "relic-fragment-rankmark"
    }, /*#__PURE__*/React.createElement("img", {
      src: "assets/expedition-loot-thumb-relics.webp",
      width: "36",
      height: "36",
      alt: ""
    }), /*#__PURE__*/React.createElement("b", {
      className: "relic-fragment-rank"
    }, rank)), /*#__PURE__*/React.createElement("span", {
      className: "relic-fragment-diamonds",
      "aria-hidden": "true"
    }, "◆".repeat(index + 1))), /*#__PURE__*/React.createElement("h3", null, name), /*#__PURE__*/React.createElement("div", {
      className: "relic-fragment-amount"
    }, /*#__PURE__*/React.createElement("strong", null, amount.format(have)), /*#__PURE__*/React.createElement("span", null, "/ ", amount.format(need))), /*#__PURE__*/React.createElement("div", {
      className: "relic-fragment-meter",
      role: "progressbar",
      "aria-label": name,
      "aria-valuemin": 0,
      "aria-valuemax": need,
      "aria-valuenow": Math.min(have, need)
    }, /*#__PURE__*/React.createElement("i", {
      style: {
        width: Math.min(100, have / need * 100) + "%"
      }
    })), ready || crafting === rank ? /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "btn relic-fragment-action",
      disabled: !!crafting,
      onClick: () => doCraft(rank)
    }, I18N.t(crafting === rank ? "FG_RELIC_FRAG_WORKING" : "FG_FRAG_BTN_RELIC")) : /*#__PURE__*/React.createElement("p", {
      className: "relic-fragment-short"
    }, I18N.t("FG_RELIC_FRAG_MISSING", amount.format(need - have))));
  })));
}

// Fragments de core d'expédition → core (rang du fragment = rareté du core).
// Compteurs dans g.expCoreFragments (GET /expeditions/state), coût 0 FA.
// Reuse the forge animation for the core returned by the craft request.
function ForgeCoreFragments({
  onForged
}) {
  const {
      g,
      actions,
      toast
    } = useFA(),
    XU = window.FA_EXPEDITIONS_UI;
  const [crafting, setCrafting] = useState(null);
  const frags = g.expCoreFragments || {};
  const art = name => "assets/core-fragments/" + name + ".webp?v=565";
  async function doCraft(rank) {
    if (crafting) return;
    setCrafting(rank);
    let r;
    try {
      r = await actions.expeditionsCraftCore(rank);
      if (!r.ok && r.reason === "retry") r = await actions.expeditionsCraftCore(rank);
    } catch (_) {
      r = {
        ok: false,
        reason: "network"
      };
    }
    if (!r.ok) {
      setCrafting(null);
      if (r.reason !== "auth") toast(XU.errText(r.reason), "bad");
      return;
    }
    const core = r.core;
    if (!core?.core_id) {
      setCrafting(null);
      return;
    }
    let revealed = false;
    const reveal = () => {
      if (revealed) return;
      revealed = true;
      setCrafting(null);
      toast(I18N.t("EXP_FORGE_CORE_OK", I18N.t("CORE_" + core.core_id.toUpperCase()), rarityLabel(core.rarity || "Common")), "good");
      onForged?.(core);
    };
    try {
      if (window.FA_FORGE_PRESENTATION?.play) {
        window.FA_FORGE_PRESENTATION.play({
          mode: "craft-core",
          success: true,
          tier: core.rarity,
          result: core,
          kind: "core",
          onDone: reveal
        });
      } else reveal();
    } catch (_) {
      reveal();
    }
  }
  return /*#__PURE__*/React.createElement("section", {
    className: "core-fragment-lab",
    "aria-label": I18N.t("EXP_FORGE_CORE_TITLE"),
    "aria-busy": !!crafting
  }, /*#__PURE__*/React.createElement("header", {
    className: "core-fragment-lab-head"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
    className: "section-label"
  }, I18N.t("PLAY_CORE_STATION")), /*#__PURE__*/React.createElement("h2", null, I18N.t("EXP_FORGE_CORE_TITLE")), /*#__PURE__*/React.createElement("p", null, I18N.t("CORE_FRAGMENT_RULE"))), /*#__PURE__*/React.createElement("ul", {
    className: "core-fragment-specimens",
    "aria-label": I18N.t("CORE_FRAGMENT_SAMPLES")
  }, D.CORE_KEYS.map(id => /*#__PURE__*/React.createElement("li", {
    key: id,
    title: I18N.t("CORE_" + id.toUpperCase())
  }, /*#__PURE__*/React.createElement("img", {
    src: art(id),
    width: "38",
    height: "38",
    alt: I18N.t("CORE_" + id.toUpperCase())
  }))))), /*#__PURE__*/React.createElement("div", {
    className: "core-fragment-ranks"
  }, D.RANK_LIST.map((rank, i) => {
    const have = frags[rank] || 0,
      need = XU.CORE_FRAGMENT_COSTS[rank];
    const rarity = D.RARITY_LIST[i],
      ready = have >= need;
    return /*#__PURE__*/React.createElement("article", {
      key: rank,
      className: "core-fragment-rank",
      "data-ready": ready,
      style: {
        "--fragment-accent": D.RARITY_COLORS[rarity]
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "core-fragment-tier"
    }, /*#__PURE__*/React.createElement("span", {
      className: "core-fragment-art"
    }, /*#__PURE__*/React.createElement("img", {
      src: "assets/expedition-loot-thumb-cores.webp",
      width: "48",
      height: "48",
      alt: ""
    })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", null, I18N.t("FG_RANK"), " ", rank), /*#__PURE__*/React.createElement("span", null, rarityLabel(rarity))), /*#__PURE__*/React.createElement("b", {
      className: "core-fragment-count"
    }, fmt(have), " ", /*#__PURE__*/React.createElement("span", null, "/ ", fmt(need)))), /*#__PURE__*/React.createElement("div", {
      className: "core-fragment-meter",
      role: "progressbar",
      "aria-label": I18N.t("FG_RANK") + " " + rank,
      "aria-valuenow": Math.min(have, need),
      "aria-valuemin": 0,
      "aria-valuemax": need,
      "aria-valuetext": fmt(have) + " / " + fmt(need)
    }, /*#__PURE__*/React.createElement("i", {
      style: {
        width: Math.min(100, have / need * 100) + "%"
      }
    })), /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "btn",
      disabled: !ready || !!crafting,
      onClick: () => doCraft(rank),
      "aria-label": I18N.t("FG_FRAG_BTN_CORE") + " · " + I18N.t("FG_RANK") + " " + rank
    }, I18N.t(crafting === rank ? "CORE_FRAGMENT_CRAFTING" : ready ? "FG_FRAG_BTN_CORE" : "CORE_FRAGMENT_MISSING", fmt(need - have))));
  })));
}

/* ---------------- FORGE D'ÉQUIPEMENT ----------------
   Fusion 3 reliques de même rareté → rareté supérieure, ou recyclage
   (détruit la relique contre des fragments, sans frais). Sélection et états
   des boutons délégués aux helpers purs de forge-ui.js (miroir serveur). */
function RelicUpgradeBench({
  family = "relic"
}) {
  const core = family === "core";
  const GearIcon = core ? CoreIcon : RelicIcon;
  const gearType = item => core ? item.core_id : item.type;
  const {
    g,
    actions,
    toast,
    equipSummonPhase
  } = useFA();
  const [id, setId] = useState(null),
    [donorId, setDonorId] = useState(null),
    [busy, setBusy] = useState(false),
    [result, setResult] = useState(null);
  const relics = (g.equipment || []).filter(core ? D.isCoreItem : D.isRelicItem);
  const relic = relics.find(item => item.id === id);
  const price = relic && D.RELIC_UPGRADE_COSTS[relic.rarity];
  const next = price ? D.RARITY_UPGRADE[relic.rarity] : null;
  const donors = relic ? relics.filter(item => item.id !== id && item.rarity === relic.rarity) : [];
  const donor = donors.find(item => item.id === donorId);
  const balance = (g.liquid || 0) + (g.locked || 0);
  const locked = busy || !!equipSummonPhase;
  const title = item => I18N.t((core ? "CORE_" : "RELIC_") + gearType(item).toUpperCase());
  const summary = rarity => core ? window.FA_CORE_UI.coreDesc({
    ...relic,
    rarity
  }, I18N.t) : D.relicStatDelta(D.relicEffect(relic.type, rarity));
  const holder = item => item && g.roster.find(beast => beast[core ? "core_id" : "relic_id"] === item.id);
  const chooseBase = item => {
    setId(item.id);
    setDonorId(null);
    setResult(null);
  };
  const donorHolder = holder(donor);
  async function upgrade() {
    if (!price || !donor || price > balance || locked) return;
    setBusy(true);
    setResult(null);
    let presenting = false;
    try {
      const answer = await (core ? actions.coreUpgrade : actions.relicUpgrade)(relic.id, relic.rarity, price, donor.id);
      if (!answer.ok || !answer[family]) {
        if (!answer.cancelled) toast(I18N.localizeServerError(answer.reason || "Erreur serveur"), "bad");
        return;
      }
      const reveal = () => {
        setResult(answer[family]);
        setDonorId(null);
        setBusy(false);
      };
      if (window.FA_FORGE_PRESENTATION) {
        window.FA_FORGE_PRESENTATION.play({
          mode: "equipment-upgrade",
          success: true,
          kind: family,
          inputItem: relic,
          result: answer[family],
          onDone: reveal
        });
        presenting = true;
      } else reveal();
    } catch (_) {
      toast(I18N.localizeServerError("Erreur réseau"), "bad");
    } finally {
      if (!presenting) setBusy(false);
    }
  }
  return /*#__PURE__*/React.createElement("section", {
    className: "relic-fragment-workshop relic-upgrade-bench",
    "data-upgrade-family": family,
    "aria-labelledby": "relic-upgrade-title"
  }, /*#__PURE__*/React.createElement("header", {
    className: "relic-fragment-banner"
  }, /*#__PURE__*/React.createElement("span", {
    className: "relic-fragment-badge",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/nav-icons/citadel/forge.webp?v=503",
    alt: "",
    width: "46",
    height: "46"
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "forge-summon-kicker"
  }, I18N.t(core ? "PLAY_CORE_STATION" : "PLAY_RELIC_STATION")), /*#__PURE__*/React.createElement("h2", {
    id: "relic-upgrade-title"
  }, I18N.t(core ? "FG_CORE_UPGRADE_TITLE" : "FG_RELIC_UPGRADE_TITLE")), /*#__PURE__*/React.createElement("p", null, I18N.t(core ? "FG_CORE_UPGRADE_RULE" : "FG_RELIC_UPGRADE_RULE")))), /*#__PURE__*/React.createElement("div", {
    className: "relic-fusion-body"
  }, result && /*#__PURE__*/React.createElement("div", {
    className: "relic-fragment-result",
    "data-relic-upgraded": family,
    role: "status",
    style: {
      "--fragment-tone": D.RARITY_COLORS[result.rarity]
    }
  }, /*#__PURE__*/React.createElement(GearIcon, {
    type: gearType(result),
    rarity: result.rarity,
    size: 38
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "forge-summon-kicker"
  }, I18N.t(core ? "FG_CORE_UPGRADE_DONE" : "FG_RELIC_UPGRADE_DONE")), /*#__PURE__*/React.createElement("strong", null, title(result)), " ", /*#__PURE__*/React.createElement("span", null, rarityLabel(result.rarity)))), !relic && /*#__PURE__*/React.createElement("p", {
    className: "upgrade-station-empty"
  }, I18N.t("FG_UPGRADE_PICK_BASE")), relic && /*#__PURE__*/React.createElement("div", {
    className: "relic-upgrade-preview"
  }, /*#__PURE__*/React.createElement("div", {
    className: "relic-upgrade-comparison"
  }, [relic.rarity, ...(next ? [next] : [])].map((r, i) => /*#__PURE__*/React.createElement("div", {
    className: "relic-upgrade-stat",
    "data-output": i === 1,
    key: r,
    style: {
      "--socket-tone": D.RARITY_COLORS[r]
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "upgrade-station-art"
  }, /*#__PURE__*/React.createElement(GearIcon, {
    type: gearType(relic),
    rarity: r,
    size: 56
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("small", null, I18N.t(i ? "FG_RELIC_UPGRADE_NEXT" : "FG_RELIC_UPGRADE_NOW")), /*#__PURE__*/React.createElement("strong", null, title(relic)), /*#__PURE__*/React.createElement("span", {
    className: "upgrade-station-tier"
  }, rarityLabel(r)), /*#__PURE__*/React.createElement("div", {
    className: "mono upgrade-station-effect"
  }, summary(r)))))), core && next && summary(relic.rarity) === summary(next) && /*#__PURE__*/React.createElement("p", {
    className: "relic-upgrade-max"
  }, I18N.t("FG_CORE_UPGRADE_FIXED")), next ? /*#__PURE__*/React.createElement("div", {
    className: "upgrade-station-sacrifice"
  }, /*#__PURE__*/React.createElement("div", {
    className: "upgrade-station-sacrifice-head"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", null, I18N.t("FG_UPGRADE_DONOR")), donor ? /*#__PURE__*/React.createElement("p", null, title(donor) + " · " + rarityLabel(donor.rarity)) : !donors.length && /*#__PURE__*/React.createElement("p", null, I18N.t("FG_UPGRADE_DONOR_EMPTY")), donorHolder && /*#__PURE__*/React.createElement("p", {
    className: "upgrade-station-warning"
  }, I18N.t("FG_UPGRADE_DONOR_EQUIPPED", D.displayName(donorHolder)))), donor && /*#__PURE__*/React.createElement("span", {
    className: "upgrade-station-art",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement(GearIcon, {
    type: gearType(donor),
    rarity: donor.rarity,
    size: 46
  }))), donors.length > 0 && /*#__PURE__*/React.createElement("details", {
    className: "upgrade-station-picker",
    key: relic.id
  }, /*#__PURE__*/React.createElement("summary", null, I18N.t(donor ? "FG_UPGRADE_DONOR_CHANGE" : "FG_UPGRADE_DONOR_CHOOSE"), " ", /*#__PURE__*/React.createElement("span", null, donors.length)), /*#__PURE__*/React.createElement("div", {
    className: "upgrade-station-donors",
    role: "group",
    "aria-label": I18N.t("FG_UPGRADE_DONOR")
  }, donors.map(item => {
    const carrier = holder(item);
    const duplicate = donors.some(other => other.id !== item.id && gearType(other) === gearType(item));
    return /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "relic-fusion-material upgrade-donor-card",
      key: item.id,
      "aria-pressed": donor?.id === item.id,
      style: {
        "--socket-tone": D.RARITY_COLORS[item.rarity]
      },
      disabled: locked,
      onClick: () => setDonorId(donor?.id === item.id ? null : item.id)
    }, /*#__PURE__*/React.createElement(GearIcon, {
      type: gearType(item),
      rarity: item.rarity,
      size: 38
    }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", null, title(item)), /*#__PURE__*/React.createElement("span", null, rarityLabel(item.rarity), duplicate ? " · #" + item.id.slice(-6) : ""), carrier && /*#__PURE__*/React.createElement("small", null, D.displayName(carrier))));
  }))), /*#__PURE__*/React.createElement("div", {
    className: "relic-fusion-submit"
  }, balance < price && /*#__PURE__*/React.createElement("span", null, I18N.t("INSUFFICIENT", fmt(balance), fmt(price))), /*#__PURE__*/React.createElement("button", {
    className: "btn btn-gold",
    type: "button",
    "data-relic-upgrade": family,
    disabled: locked || !donor || balance < price,
    onClick: upgrade
  }, busy ? I18N.t("FG_RELIC_FRAG_WORKING") : /*#__PURE__*/React.createElement(FaText, {
    text: I18N.t("FG_RELIC_UPGRADE_BUY", fmt(price))
  })))) : /*#__PURE__*/React.createElement("div", {
    className: "relic-upgrade-max"
  }, I18N.t("FG_RELIC_FUSE_MAX"))), /*#__PURE__*/React.createElement(EquipmentSummonSync, {
    phase: equipSummonPhase,
    retry: actions.retryEquipmentSummonSync
  }), /*#__PURE__*/React.createElement("h3", {
    className: "forge-summon-kicker"
  }, I18N.t(core ? "FG_CORE_INVENTORY" : "RELIC_INVENTORY"), " (", relics.length, ")"), !relics.length ? /*#__PURE__*/React.createElement("p", {
    className: "relic-fusion-empty"
  }, I18N.t(core ? "FG_CORE_UPGRADE_EMPTY" : "FG_RELIC_FUSE_EMPTY")) : /*#__PURE__*/React.createElement("div", {
    className: "relic-fusion-inventory upgrade-station-inventory"
  }, relics.map(item => {
    const carrier = holder(item);
    return /*#__PURE__*/React.createElement("button", {
      className: "relic-fusion-material",
      type: "button",
      key: item.id,
      "data-rarity": item.rarity,
      "aria-pressed": id === item.id,
      disabled: locked,
      style: {
        "--socket-tone": D.RARITY_COLORS[item.rarity]
      },
      onClick: () => chooseBase(item)
    }, /*#__PURE__*/React.createElement(GearIcon, {
      type: gearType(item),
      rarity: item.rarity,
      size: 42
    }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", null, title(item)), /*#__PURE__*/React.createElement("span", null, rarityLabel(item.rarity)), carrier && /*#__PURE__*/React.createElement("small", null, D.displayName(carrier))));
  }))));
}
function RelicFusionBench() {
  const {
    g,
    actions,
    toast,
    equipSummonPhase
  } = useFA();
  const [ids, setIds] = useState([]),
    [busy, setBusy] = useState(false),
    [result, setResult] = useState(null);
  const relics = (g.equipment || []).filter(D.isRelicItem);
  const eligible = relics.filter(item => D.RARITY_UPGRADE[item.rarity] && D.RELIC_FUSE_COSTS[item.rarity]);
  const sel = ids.map(id => eligible.find(item => item.id === id)).filter(Boolean);
  const balance = (g.liquid || 0) + (g.locked || 0);
  const fuse = window.FA_FORGE_UI.relicFuseState({
    sel,
    balance,
    busy: busy || !!equipSummonPhase
  });
  const holder = item => item && g.roster.find(b => b.relic_id === item.id);
  const name = item => I18N.t("RELIC_" + item.type.toUpperCase());
  const capacity = sel.length;
  const choose = item => {
    const next = window.FA_FORGE_UI.equipSelToggle(sel, item);
    if (next) setIds(next.map(entry => entry.id));
  };
  const rarity = sel[0]?.rarity;
  async function submit() {
    if (fuse.disabled) return;
    setBusy(true);
    let presenting = false;
    try {
      const r = await actions.relicFuse(sel.map(item => item.id));
      if (!r.ok || !r.relic) {
        if (!r.cancelled) toast(I18N.localizeServerError(r.reason || "Erreur serveur"), "bad");
        return;
      }
      setIds([]);
      setResult(null);
      const reveal = () => {
        setResult(r.relic);
        setBusy(false);
      };
      if (window.FA_FORGE_PRESENTATION) {
        window.FA_FORGE_PRESENTATION.play({
          mode: "fuse",
          success: true,
          kind: "relic",
          result: r.relic,
          onDone: reveal
        });
        presenting = true;
      } else reveal();
    } catch (_) {
      toast(I18N.localizeServerError("Erreur réseau"), "bad");
    } finally {
      if (!presenting) setBusy(false);
    }
  }
  return /*#__PURE__*/React.createElement("section", {
    className: "relic-fragment-workshop relic-fusion-bench",
    "aria-labelledby": "relic-fuse-title"
  }, /*#__PURE__*/React.createElement("header", {
    className: "relic-fragment-banner"
  }, /*#__PURE__*/React.createElement("span", {
    className: "relic-fragment-badge",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/nav-icons/citadel/forge.webp?v=503",
    alt: "",
    width: "46",
    height: "46"
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "forge-summon-kicker"
  }, I18N.t("PLAY_RELIC_STATION")), /*#__PURE__*/React.createElement("h2", {
    id: "relic-fuse-title"
  }, I18N.t("FG_RELIC_FUSE_TITLE")), /*#__PURE__*/React.createElement("p", null, I18N.t("FG_RELIC_FUSE_RULE")))), /*#__PURE__*/React.createElement("div", {
    className: "relic-fusion-body"
  }, /*#__PURE__*/React.createElement("div", {
    className: "relic-fusion-schematic"
  }, /*#__PURE__*/React.createElement("div", {
    className: "relic-fusion-inputs",
    "aria-label": I18N.t("FG_RELIC_FUSE_INPUTS")
  }, [0, 1, 2].map(i => {
    const item = sel[i];
    return item ? /*#__PURE__*/React.createElement("button", {
      type: "button",
      key: i,
      className: "relic-fusion-socket",
      disabled: busy || !!equipSummonPhase,
      onClick: () => choose(item),
      "aria-label": I18N.t("FG_RELIC_FUSE_REMOVE", name(item)),
      style: {
        "--socket-tone": D.RARITY_COLORS[item.rarity]
      }
    }, /*#__PURE__*/React.createElement(RelicIcon, {
      type: item.type,
      rarity: item.rarity,
      size: 30
    })) : /*#__PURE__*/React.createElement("span", {
      key: i,
      className: "relic-fusion-socket",
      "aria-hidden": "true"
    }, i + 1);
  })), /*#__PURE__*/React.createElement("span", {
    className: "relic-fusion-arrow",
    "aria-hidden": "true"
  }, "\u2192"), /*#__PURE__*/React.createElement("div", {
    className: "relic-fusion-output",
    style: {
      "--socket-tone": D.RARITY_COLORS[fuse.nextRarity]
    }
  }, /*#__PURE__*/React.createElement("span", null, I18N.t("FG_RELIC_FUSE_OUTPUT")), /*#__PURE__*/React.createElement("strong", null, fuse.nextRarity ? rarityLabel(fuse.nextRarity) : I18N.t("FG_RELIC_FUSE_HIGHER")))), /*#__PURE__*/React.createElement("div", {
    className: "relic-fusion-status",
    "aria-live": "polite"
  }, /*#__PURE__*/React.createElement("b", null, I18N.t("FG_RELIC_FUSE_SELECTED", capacity)), sel.some(holder) && /*#__PURE__*/React.createElement("small", null, I18N.t("FG_RELIC_FUSE_EQUIPPED"))), capacity > 0 && /*#__PURE__*/React.createElement("div", {
    className: "relic-fusion-submit"
  }, !fuse.showInsufficient && capacity < 3 && /*#__PURE__*/React.createElement("span", null, I18N.t("FG_RELIC_FUSE_MORE", 3 - capacity)), fuse.showInsufficient && /*#__PURE__*/React.createElement("span", null, I18N.t("INSUFFICIENT", balance, fuse.cost)), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn btn-gold",
    disabled: fuse.disabled,
    onClick: submit
  }, busy ? I18N.t("FG_RELIC_FRAG_WORKING") : /*#__PURE__*/React.createElement(FaText, {
    text: I18N.t("FG_EQ_FUSE_BTN", fmt(fuse.cost))
  }))), /*#__PURE__*/React.createElement(EquipmentSummonSync, {
    phase: equipSummonPhase,
    retry: actions.retryEquipmentSummonSync
  }), /*#__PURE__*/React.createElement("h3", {
    className: "forge-summon-kicker"
  }, I18N.t("RELIC_INVENTORY"), " ", /*#__PURE__*/React.createElement("span", null, "(", relics.length, ")")), !relics.length ? /*#__PURE__*/React.createElement("p", {
    className: "relic-fusion-empty"
  }, I18N.t("FG_RELIC_FUSE_EMPTY")) : /*#__PURE__*/React.createElement("div", {
    className: "relic-fusion-inventory"
  }, relics.map(item => {
    const selected = ids.includes(item.id),
      canFuse = eligible.includes(item),
      assigned = holder(item);
    const compatible = canFuse && (!rarity || item.rarity === rarity);
    return /*#__PURE__*/React.createElement("button", {
      type: "button",
      key: item.id,
      className: "relic-fusion-material",
      "aria-pressed": selected,
      "data-rarity": item.rarity,
      disabled: busy || !!equipSummonPhase || !compatible || capacity === 3 && !selected,
      style: {
        "--socket-tone": D.RARITY_COLORS[item.rarity]
      },
      onClick: () => choose(item)
    }, /*#__PURE__*/React.createElement(RelicIcon, {
      type: item.type,
      rarity: item.rarity,
      size: 32
    }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", null, name(item)), /*#__PURE__*/React.createElement("span", null, rarityLabel(item.rarity)), assigned && /*#__PURE__*/React.createElement("small", null, D.displayName(assigned)), !canFuse && /*#__PURE__*/React.createElement("small", null, I18N.t("FG_RELIC_FUSE_MAX"))));
  })), result && /*#__PURE__*/React.createElement("div", {
    className: "relic-fragment-result",
    role: "status",
    style: {
      "--fragment-tone": D.RARITY_COLORS[result.rarity]
    }
  }, /*#__PURE__*/React.createElement(RelicIcon, {
    type: result.type,
    rarity: result.rarity,
    size: 42
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "forge-summon-kicker"
  }, I18N.t("RELIC_FORGED")), /*#__PURE__*/React.createElement("strong", null, name(result)), " ", /*#__PURE__*/React.createElement("span", null, rarityLabel(result.rarity)), /*#__PURE__*/React.createElement("div", {
    className: "mono"
  }, D.relicStatDelta(D.relicEffect(result.type, result.rarity)))))));
}
function ForgeEquipement() {
  const {
    g,
    actions,
    toast,
    equipSummonPhase
  } = useFA();
  const [selectedId, setSelectedId] = useState(null),
    [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false),
    [result, setResult] = useState(null);
  const relics = (g.equipment || []).filter(D.isRelicItem);
  const item = relics.find(x => x.id === selectedId);
  const locked = busy || !!equipSummonPhase;
  const quote = window.FA_FORGE_UI.disenchantState({
    sel: item ? [item] : [],
    busy: locked
  });
  const holder = relic => g.roster.find(b => b.relic_id === relic.id);
  const name = relic => I18N.t("RELIC_" + relic.type.toUpperCase());
  const gain = (qty, rank) => I18N.t("FG_RECYCLE_RELIC_GAIN", fmt(qty), rank);
  async function recycle() {
    if (!armed || quote.disabled) return;
    setBusy(true);
    let presenting = false;
    try {
      const r = await actions.equipDisenchant(item.id);
      if (!r.ok) {
        if (!r.cancelled) toast(I18N.localizeServerError(r.reason || "Erreur serveur"), "bad");
        return;
      }
      setSelectedId(null);
      setArmed(false);
      setResult(null);
      const reveal = () => {
        setResult({
          qty: r.fragments,
          rank: r.rank || quote.rank,
          rarity: item.rarity
        });
        setBusy(false);
      };
      if (window.FA_FORGE_PRESENTATION) {
        window.FA_FORGE_PRESENTATION.play({
          mode: "disenchant",
          kind: "relic",
          inputItem: item,
          recycleResult: r,
          onDone: reveal
        });
        presenting = true;
      } else reveal();
    } catch (_) {
      toast(I18N.localizeServerError("Erreur réseau"), "bad");
    } finally {
      if (!presenting) setBusy(false);
    }
  }
  return /*#__PURE__*/React.createElement("section", {
    className: "relic-fragment-workshop relic-recycle-bench",
    "aria-labelledby": "relic-recycle-title"
  }, /*#__PURE__*/React.createElement("header", {
    className: "relic-fragment-banner"
  }, /*#__PURE__*/React.createElement("span", {
    className: "relic-fragment-badge",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/expedition-loot-thumb-relics.webp",
    alt: "",
    width: "48",
    height: "48"
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "forge-summon-kicker"
  }, I18N.t("PLAY_RELIC_STATION")), /*#__PURE__*/React.createElement("h2", {
    id: "relic-recycle-title"
  }, I18N.t("PLAY_DISENCHANT")), /*#__PURE__*/React.createElement("p", null, I18N.t("FG_RECYCLE_RELIC_RULE")))), /*#__PURE__*/React.createElement("div", {
    className: "relic-fusion-body"
  }, item && quote.rank && /*#__PURE__*/React.createElement("div", {
    className: "relic-recycle-console",
    style: {
      "--socket-tone": D.RARITY_COLORS[item.rarity]
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "relic-recycle-recipe"
  }, /*#__PURE__*/React.createElement(RelicIcon, {
    type: item.type,
    rarity: item.rarity,
    size: 36
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", null, name(item)), /*#__PURE__*/React.createElement("small", null, rarityLabel(item.rarity))), /*#__PURE__*/React.createElement("span", {
    className: "relic-fusion-arrow",
    "aria-hidden": "true"
  }, "\u2192"), /*#__PURE__*/React.createElement("span", {
    className: "relic-recycle-fragment-yield"
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/expedition-loot-thumb-relics.webp",
    width: "32",
    height: "32",
    alt: ""
  }), /*#__PURE__*/React.createElement("strong", null, gain(quote.fragments, quote.rank)))), holder(item) && /*#__PURE__*/React.createElement("p", {
    className: "relic-recycle-warning"
  }, I18N.t("FG_RECYCLE_RELIC_EQUIPPED", D.displayName(holder(item)))), armed && /*#__PURE__*/React.createElement("p", {
    className: "relic-recycle-warning",
    role: "status"
  }, I18N.t("FG_RECYCLE_RELIC_CONFIRM", name(item))), /*#__PURE__*/React.createElement("div", {
    className: "relic-recycle-controls"
  }, armed && /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn",
    disabled: locked,
    onClick: () => setArmed(false)
  }, I18N.t("CANCEL")), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn relic-recycle-action",
    disabled: quote.disabled,
    onClick: armed ? recycle : () => setArmed(true)
  }, busy ? I18N.t("FG_RELIC_FRAG_WORKING") : I18N.t(armed ? "FG_RECYCLE_RELIC_APPLY" : "FG_RECYCLE_RELIC_REVIEW")))), /*#__PURE__*/React.createElement(EquipmentSummonSync, {
    phase: equipSummonPhase,
    retry: actions.retryEquipmentSummonSync
  }), result && /*#__PURE__*/React.createElement("div", {
    className: "relic-fragment-result",
    role: "status",
    "data-relic-recycled": true,
    style: {
      "--fragment-tone": D.RARITY_COLORS[result.rarity]
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/expedition-loot-thumb-relics.webp",
    alt: "",
    width: "40",
    height: "40"
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "forge-summon-kicker"
  }, I18N.t("FG_RECYCLE_RELIC_DONE")), /*#__PURE__*/React.createElement("strong", null, gain(result.qty, result.rank)))), /*#__PURE__*/React.createElement("h3", {
    className: "forge-summon-kicker"
  }, I18N.t("RELIC_INVENTORY"), " (", relics.length, ")"), !relics.length ? /*#__PURE__*/React.createElement("p", {
    className: "relic-fusion-empty"
  }, I18N.t("FG_RELIC_FUSE_EMPTY")) : /*#__PURE__*/React.createElement("div", {
    className: "relic-fusion-inventory"
  }, relics.map(relic => /*#__PURE__*/React.createElement("button", {
    type: "button",
    key: relic.id,
    className: "relic-fusion-material",
    "aria-pressed": item?.id === relic.id,
    style: {
      "--socket-tone": D.RARITY_COLORS[relic.rarity]
    },
    disabled: locked,
    onClick: () => {
      setSelectedId(item?.id === relic.id ? null : relic.id);
      setArmed(false);
      setResult(null);
    }
  }, /*#__PURE__*/React.createElement(RelicIcon, {
    type: relic.type,
    rarity: relic.rarity,
    size: 32
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", null, name(relic)), /*#__PURE__*/React.createElement("span", null, rarityLabel(relic.rarity)), holder(relic) && /*#__PURE__*/React.createElement("small", null, D.displayName(holder(relic)))))))));
}

/* ---------------- ONGLET CORES ----------------
   Les cores ont leur PROPRE onglet (invocation, forge par fragments ⬡, inventaire).
   Avant, la forge de fragments de core était collée sous celle des reliques : mêmes
   rangs C/B/A/S, mêmes coûts, mêmes barres, même bouton « Forger » — et le core
   forgé n'apparaissait nulle part (l'inventaire sous la modale ne listait que les
   reliques). Un clic sur la mauvaise ligne forgeait un core au lieu d'une relique
   (vécu les 20/09 et 25/09). */

// Case de RÉSULTAT d'un core — miroir EXACT de la case de résultat des reliques
// (même panneau, même 320 px, même placeItems center). Une invocation de core
// s'affichait dans une modale plein écran alors qu'une invocation de relique
// s'affiche dans cette petite case : les deux chemins se ressemblent maintenant.
function CoreResultBox({
  core
}) {
  const CV = window.CoreViewer;
  return /*#__PURE__*/React.createElement("div", {
    className: "panel oct",
    style: {
      border: "1px solid var(--line)",
      padding: 18,
      minHeight: 300,
      display: "grid",
      placeItems: "center"
    }
  }, core ? /*#__PURE__*/React.createElement("div", {
    style: {
      width: "100%",
      textAlign: "center"
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "eyebrow",
    style: {
      marginBottom: 10,
      color: D.RARITY_COLORS[core.rarity] || "var(--text)"
    }
  }, "\u2B21 ", I18N.t("FG_CORE_DONE")), /*#__PURE__*/React.createElement("div", {
    style: {
      margin: "0 auto 12px",
      display: "flex",
      justifyContent: "center"
    }
  }, CV ? /*#__PURE__*/React.createElement(CV, {
    type: core.core_id,
    rarity: core.rarity || "Common",
    size: 200
  }) : /*#__PURE__*/React.createElement(CoreIcon, {
    type: core.core_id,
    rarity: core.rarity || "Common",
    size: 48
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 700,
      fontSize: 16
    }
  }, I18N.t("CORE_" + String(core.core_id || "").toUpperCase())), /*#__PURE__*/React.createElement("div", {
    style: {
      color: D.RARITY_COLORS[core.rarity] || "var(--text)",
      fontWeight: 600,
      marginTop: 4
    }
  }, rarityLabel(core.rarity || "Common")), /*#__PURE__*/React.createElement("div", {
    className: "mono muted",
    style: {
      fontSize: 13,
      marginTop: 8
    }
  }, window.FA_CORE_UI.coreDesc(core, I18N.t))) : /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      color: "var(--text-faint)",
      fontSize: 12,
      textAlign: "center"
    }
  }, "\u2B21", /*#__PURE__*/React.createElement("br", null), I18N.t("CORE_SUMMON_TITLE")));
}

// Invocation d'un core (8000 FA), extraite de la Forge d'équipement où elle était
// enterrée sous la fusion de reliques. Miroir de CORE_SUMMON_ODDS côté serveur.
// Même disposition que l'invocation de relique : odds à gauche, résultat dans la
// petite case de droite — jamais de modale plein écran.
function EquipmentSummonSync({
  phase,
  retry
}) {
  if (phase !== "sync" && phase !== "retry") return null;
  return /*#__PURE__*/React.createElement("div", {
    className: "mono muted",
    style: {
      marginTop: 8,
      fontSize: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    role: "status"
  }, I18N.t(phase === "sync" ? "FG_EQUIP_SYNC_BUSY" : "FG_EQUIP_SYNC_WAIT")), phase === "retry" && /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn sm",
    onClick: retry,
    style: {
      marginTop: 8,
      whiteSpace: "normal"
    }
  }, I18N.t("FG_EQUIP_SYNC_RETRY")));
}
function ForgeEquipmentInventory({
  equipment,
  roster,
  family,
  onInspect
}) {
  const titleId = React.useId();
  const isCore = family === "core";
  const familyKey = isCore ? "PLAY_CORE_STATION" : "PLAY_RELIC_STATION";
  const slot = family + "_id";
  const holderById = new Map();
  for (const beast of roster || []) {
    if (beast[slot] && !holderById.has(beast[slot])) holderById.set(beast[slot], beast);
  }
  const items = (equipment || []).filter(isCore ? D.isCoreItem : D.isRelicItem);
  const equipped = items.filter(item => holderById.has(item.id)).length;
  const Icon = isCore ? CoreIcon : RelicIcon;
  const Card = onInspect ? "button" : "div";
  return /*#__PURE__*/React.createElement("section", {
    className: "forge-gear-vault",
    "aria-labelledby": titleId
  }, /*#__PURE__*/React.createElement("header", {
    className: "forge-gear-vault-head"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
    className: "forge-gear-vault-kicker"
  }, I18N.t(familyKey)), /*#__PURE__*/React.createElement("h3", {
    id: titleId
  }, I18N.t("RELIC_INVENTORY"), " ", /*#__PURE__*/React.createElement("span", null, fmt(items.length)))), items.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "forge-gear-vault-counts"
  }, /*#__PURE__*/React.createElement("span", {
    "data-assigned": "true"
  }, I18N.t("FG_VAULT_ASSIGNED", fmt(equipped))), /*#__PURE__*/React.createElement("span", null, I18N.t("FG_VAULT_AVAILABLE_COUNT", fmt(items.length - equipped))))), items.length ? /*#__PURE__*/React.createElement("ul", {
    className: "forge-gear-vault-grid"
  }, items.map(item => {
    const owner = holderById.get(item.id);
    const type = isCore ? item.core_id : item.type;
    const name = I18N.t((isCore ? "CORE_" : "RELIC_") + type.toUpperCase());
    const effect = isCore ? window.FA_CORE_UI.coreDesc(item, I18N.t) : D.relicStatDelta(D.relicEffect(type, item.rarity));
    return /*#__PURE__*/React.createElement("li", {
      key: item.id
    }, /*#__PURE__*/React.createElement(Card, _extends({
      className: "forge-gear-vault-card",
      "data-rarity": item.rarity,
      style: {
        "--gear-rarity": D.RARITY_COLORS[item.rarity] || "#a6bbc4"
      }
    }, onInspect ? {
      type: "button",
      onClick: () => onInspect(item)
    } : {}), /*#__PURE__*/React.createElement("span", {
      className: "forge-gear-vault-plinth",
      "aria-hidden": "true"
    }, /*#__PURE__*/React.createElement(Icon, {
      type: type,
      rarity: item.rarity,
      size: 62
    })), /*#__PURE__*/React.createElement("span", {
      className: "forge-gear-vault-copy"
    }, /*#__PURE__*/React.createElement("span", {
      className: "forge-gear-vault-rarity"
    }, rarityLabel(item.rarity)), /*#__PURE__*/React.createElement("strong", null, name), /*#__PURE__*/React.createElement("span", {
      className: "forge-gear-vault-effect"
    }, effect)), /*#__PURE__*/React.createElement("span", {
      className: "forge-gear-vault-status",
      "data-assigned": Boolean(owner)
    }, /*#__PURE__*/React.createElement("span", {
      className: "forge-gear-vault-status-label"
    }, I18N.t(owner ? "TEAM_LOADOUT_EQUIPPED" : "FG_VAULT_AVAILABLE")), owner && /*#__PURE__*/React.createElement("span", {
      className: "forge-gear-vault-owner"
    }, D.displayName(owner)), onInspect && /*#__PURE__*/React.createElement("span", {
      className: "forge-gear-vault-more",
      "aria-hidden": "true"
    }))));
  })) : /*#__PURE__*/React.createElement("p", {
    className: "forge-gear-vault-empty"
  }, I18N.t(isCore ? "FG_CORE_NONE" : "RELIC_NONE")));
}
function ForgeCoreSummon({
  last,
  onSummoned
}) {
  const {
    g,
    actions,
    toast,
    equipSummonPhase
  } = useFA();
  const [coreBusy, setCoreBusy] = useState(false);
  const balance = g.liquid + g.locked;
  const coreCost = D.ECON.CORE_SUMMON_COST;
  const coreBalOk = balance >= coreCost;
  async function doCoreSummon() {
    if (!coreBalOk || coreBusy || equipSummonPhase) return;
    setCoreBusy(true);
    let r;
    try {
      r = await actions.coreSummon();
    } catch (_) {
      r = {
        ok: false,
        reason: "Erreur réseau"
      };
    }
    if (!r.ok || !r.core) {
      setCoreBusy(false);
      if (!r.cancelled) toast(I18N.localizeServerError(r.reason || "Erreur serveur"), "bad");
      return;
    }
    const name = r.core && r.core.core_id ? I18N.t("CORE_" + r.core.core_id.toUpperCase()) : I18N.t("CORE_SUMMON_TITLE");
    const reveal = () => {
      setCoreBusy(false);
      toast(I18N.t("CORE_SUMMON_OK", name), "good");
      if (r.core && r.core.core_id && onSummoned) onSummoned(r.core);
    };
    if (window.FA_FORGE_PRESENTATION) window.FA_FORGE_PRESENTATION.play({
      mode: "summon",
      kind: "core",
      result: r.core,
      onDone: reveal
    });else reveal();
  }
  const amount = new Intl.NumberFormat({
    FR: "fr-FR",
    EN: "en",
    ZH: "zh-CN"
  }[I18N.getLang()] || "fr-FR");
  const pct = new Intl.NumberFormat(amount.resolvedOptions().locale, {
    style: "percent"
  });
  const coreName = inst => I18N.t("CORE_" + inst.core_id.toUpperCase());
  const coreEffect = inst => window.FA_CORE_UI.coreDesc(inst, I18N.t);
  const CV = window.CoreViewer;
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "forge-summon-bay forge-relic-bay forge-core-bay"
  }, /*#__PURE__*/React.createElement("section", {
    className: "forge-summon-console",
    "aria-labelledby": "core-summon-title"
  }, /*#__PURE__*/React.createElement("header", null, /*#__PURE__*/React.createElement("span", {
    className: "forge-summon-kicker"
  }, I18N.t("PLAY_CORE_STATION"), " / ", I18N.t("PLAY_INVOKE")), /*#__PURE__*/React.createElement("h2", {
    id: "core-summon-title"
  }, I18N.t("CORE_SUMMON_TITLE"))), /*#__PURE__*/React.createElement("p", {
    className: "forge-core-note"
  }, I18N.t("CORE_SUMMON_HINT")), /*#__PURE__*/React.createElement("div", {
    className: "forge-summon-ranks"
  }, /*#__PURE__*/React.createElement("h3", null, I18N.t("RELIC_SUMMON_ODDS")), /*#__PURE__*/React.createElement("ul", null, D.MINT_ODDS.map(([rarity, p]) => /*#__PURE__*/React.createElement("li", {
    key: rarity,
    "data-core-odds": rarity,
    style: {
      "--rank-ink": D.RARITY_COLORS[rarity],
      "--rank-fill": p * 100 + "%"
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "forge-relic-gem",
    "aria-hidden": "true"
  }), /*#__PURE__*/React.createElement("span", null, rarityLabel(rarity)), /*#__PURE__*/React.createElement("strong", null, pct.format(p)), /*#__PURE__*/React.createElement("i", {
    "aria-hidden": "true"
  }))))), /*#__PURE__*/React.createElement("div", {
    className: "forge-summon-controls"
  }, /*#__PURE__*/React.createElement("p", {
    className: "forge-summon-balance"
  }, /*#__PURE__*/React.createElement("span", null, I18N.t("FG_ENTITY_SUMMON_BALANCE")), /*#__PURE__*/React.createElement("strong", null, /*#__PURE__*/React.createElement(TokenIcon, null), " ", amount.format(balance), " FA")), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn forge-summon-trigger",
    "data-core-summon": true,
    disabled: !coreBalOk || coreBusy || !!equipSummonPhase,
    onClick: doCoreSummon
  }, /*#__PURE__*/React.createElement("span", null, I18N.t(coreBusy ? "FG_ENTITY_SUMMON_BUSY" : "FG_SUMMON")), !coreBusy && /*#__PURE__*/React.createElement("strong", null, /*#__PURE__*/React.createElement(TokenIcon, null), " ", amount.format(coreCost), " FA")), /*#__PURE__*/React.createElement(EquipmentSummonSync, {
    phase: equipSummonPhase,
    retry: actions.retryEquipmentSummonSync
  }), !equipSummonPhase && !coreBalOk && /*#__PURE__*/React.createElement("p", {
    className: "forge-summon-short",
    role: "status"
  }, I18N.t("FG_RARITY_SHORT", amount.format(coreCost - balance))))), /*#__PURE__*/React.createElement("div", {
    className: "forge-entity-result forge-summon-stage",
    "data-forged": !!last,
    "aria-busy": coreBusy
  }, last ? /*#__PURE__*/React.createElement("div", {
    className: "forge-relic-reveal",
    "data-core-result": true,
    style: {
      "--relic-tone": D.RARITY_COLORS[last.rarity]
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "forge-summon-kicker",
    role: "status"
  }, I18N.t("FG_CORE_DONE")), /*#__PURE__*/React.createElement("div", {
    className: "forge-relic-preview"
  }, CV ? /*#__PURE__*/React.createElement(CV, {
    type: last.core_id,
    rarity: last.rarity,
    size: 160
  }) : /*#__PURE__*/React.createElement(CoreIcon, {
    type: last.core_id,
    rarity: last.rarity,
    size: 64
  })), /*#__PURE__*/React.createElement("h3", null, coreName(last)), /*#__PURE__*/React.createElement("p", null, rarityLabel(last.rarity)), /*#__PURE__*/React.createElement("div", {
    className: "forge-relic-effect"
  }, coreEffect(last))) : /*#__PURE__*/React.createElement("div", {
    className: "forge-summon-plate"
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/nav-icons/citadel/forge.webp?v=503",
    alt: "",
    width: "52",
    height: "52"
  }), /*#__PURE__*/React.createElement("strong", null, I18N.t(coreBusy ? "FG_ENTITY_SUMMON_BUSY" : "FG_CORE_CHAMBER"))))), /*#__PURE__*/React.createElement(ForgeEquipmentInventory, {
    equipment: g.equipment,
    roster: g.roster,
    family: "core"
  }));
}

/* Forge d'équipement des CORES — miroir de ForgeEquipement (reliques) : fusion de
   3 cores de même rareté → 1 core de la rareté supérieure, ou recyclage
   (détruit le core contre des fragments, sans frais). Mêmes barèmes que les
   reliques ; la fusion garde sa table CORE_FUSE_COSTS (famille "core").

   La grille sert À LA FOIS d'inventaire et de sélection — comme celle des reliques.
   C'est indispensable : `equipment` mêle reliques et cores, donc sans cette grille
   le core forgé reste invisible (il ne s'affiche que sur l'entité qui le porte).
   Sélection/états des boutons délégués aux helpers purs (testables Node). */
function ForgeCoreEquipement({
  onForged,
  operation
}) {
  const {
    g,
    actions,
    toast,
    equipSummonPhase
  } = useFA();
  const FUI = window.FA_FORGE_UI;
  const [sel, setSel] = useState([]);
  const [busy, setBusy] = useState(false);
  const [confirmDis, setConfirmDis] = useState(false);
  const balance = g.liquid + g.locked;
  // `equipment` mêle reliques et cores : cette forge ne montre QUE les cores.
  const cores = (g.equipment || []).filter(D.isCoreItem);
  const fuse = FUI.coreFuseState({
    sel,
    balance,
    busy
  });
  const dis = FUI.disenchantState({
    sel,
    balance,
    busy: busy || !!equipSummonPhase
  });
  const selRarity = sel.length ? sel[0].rarity : null;
  const coreName = c => I18N.t("CORE_" + String(c.core_id || "").toUpperCase());
  const coreDesc = c => window.FA_CORE_UI.coreDesc(c, I18N.t);
  function clic(inst) {
    if (busy) return;
    // null = refusé : une relique (autre famille) ou 3 cores déjà sélectionnés.
    const next = FUI.equipSelToggle(sel, inst, "core");
    if (next === null) {
      toast(I18N.t("FG_CORE_EQ_SEL_MAX"), "bad");
      return;
    }
    setSel(next);
    setConfirmDis(false);
  }
  async function doFuse() {
    if (fuse.disabled) return;
    setBusy(true);
    const r = await actions.coreFuse(sel.map(x => x.id));
    setBusy(false);
    if (!r.ok) {
      toast(I18N.localizeServerError(r.reason), "bad");
      return;
    }
    setSel([]);
    setConfirmDis(false);
    window.FA_FORGE_PRESENTATION.play({
      mode: "fuse",
      success: true,
      kind: "core",
      result: r.core,
      onDone: () => {
        toast(I18N.t("FG_CORE_EQ_FUSE_OK", coreName(r.core), rarityLabel(r.core.rarity)), "good");
        if (onForged) onForged(r.core);
      }
    });
  }
  async function doDisenchant() {
    if (dis.disabled) return;
    setBusy(true);
    const r = await actions.equipDisenchant(sel[0].id);
    setBusy(false);
    setConfirmDis(false);
    if (!r.ok) {
      toast(I18N.localizeServerError(r.reason), "bad");
      return;
    }
    setSel([]);
    window.FA_FORGE_PRESENTATION.play({
      mode: "disenchant",
      kind: "core",
      inputItem: sel[0],
      recycleResult: r,
      onDone: () => {
        toast(I18N.t("FG_CORE_EQ_DIS_OK", fmt(r.fragments || 0)), "good");
      }
    });
  }
  return /*#__PURE__*/React.createElement("div", {
    className: "panel oct",
    style: {
      border: "1px solid var(--line)",
      padding: 22,
      marginTop: 26
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "eyebrow",
    style: {
      marginBottom: 4
    }
  }, "\u2B21 ", I18N.t("FG_CORE_EQ_TITLE")), /*#__PURE__*/React.createElement("div", {
    className: "mono muted",
    style: {
      fontSize: 12,
      marginBottom: 14
    }
  }, I18N.t("FG_CORE_EQ_SUB")), operation === "disenchant" && /*#__PURE__*/React.createElement(EquipmentSummonSync, {
    phase: equipSummonPhase,
    retry: actions.retryEquipmentSummonSync
  }), cores.length === 0 ? /*#__PURE__*/React.createElement("div", {
    className: "mono muted",
    style: {
      fontSize: 13
    }
  }, I18N.t("FG_CORE_NONE")) : /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "mono muted",
    style: {
      fontSize: 12,
      marginBottom: 8
    }
  }, I18N.t("FG_CORE_INVENTORY")), /*#__PURE__*/React.createElement("div", {
    className: "grid-cards"
  }, cores.map(inst => {
    const selected = sel.some(x => x.id === inst.id);
    const holder = g.roster.find(b => b.core_id === inst.id);
    return /*#__PURE__*/React.createElement("div", {
      key: inst.id,
      className: "panel oct",
      onClick: () => clic(inst),
      style: {
        border: `1px solid ${selected ? "var(--gold)" : D.RARITY_COLORS[inst.rarity]}`,
        padding: 14,
        display: "flex",
        flexDirection: "column",
        gap: 6,
        cursor: "pointer",
        boxShadow: selected ? "0 0 14px rgba(247,147,26,.35)" : "none",
        opacity: selRarity && inst.rarity !== selRarity ? 0.55 : 1
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex center gap8"
    }, /*#__PURE__*/React.createElement(CoreIcon, {
      type: inst.core_id,
      rarity: inst.rarity,
      size: 28
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 700
      }
    }, coreName(inst))), /*#__PURE__*/React.createElement("span", {
      style: {
        color: D.RARITY_COLORS[inst.rarity],
        fontWeight: 600,
        fontSize: 12
      }
    }, rarityLabel(inst.rarity)), /*#__PURE__*/React.createElement("span", {
      className: "mono muted",
      style: {
        fontSize: 12
      }
    }, coreDesc(inst)), holder && /*#__PURE__*/React.createElement("span", {
      className: "pill",
      style: {
        color: "var(--gold)",
        fontSize: 11
      }
    }, "\u2694 ", D.displayName(holder)));
  }))), /*#__PURE__*/React.createElement("div", {
    className: "divider"
  }), operation === "fusion" && fuse.maxRarity && /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 12,
      color: "var(--alert)",
      marginBottom: 8
    }
  }, I18N.t("FG_CORE_EQ_MAX_RARITY")), operation === "fusion" && fuse.cost != null && !fuse.maxRarity && /*#__PURE__*/React.createElement("div", {
    className: "mono muted",
    style: {
      fontSize: 12,
      marginBottom: 8
    }
  }, I18N.t("FG_CORE_EQ_FUSE_HINT", rarityLabel(selRarity), rarityLabel(fuse.nextRarity))), operation === "disenchant" && dis.fragments != null && /*#__PURE__*/React.createElement("div", {
    className: "mono muted",
    style: {
      fontSize: 12,
      marginBottom: 8
    }
  }, I18N.t("FG_EQ_DIS_BREAKDOWN", fmt(dis.fragments || 0))), operation === "fusion" && fuse.showInsufficient && /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 12,
      color: "var(--alert)",
      marginBottom: 8
    }
  }, I18N.t("INSUFFICIENT", fmt(balance), fmt(fuse.cost))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)",
      gap: 10
    },
    className: "summon-grid"
  }, operation === "fusion" && /*#__PURE__*/React.createElement("button", {
    className: "btn btn-gold",
    disabled: fuse.disabled,
    onClick: doFuse
  }, busy ? "…" : /*#__PURE__*/React.createElement(FaText, {
    text: I18N.t("FG_CORE_EQ_FUSE_BTN", fmt(fuse.cost || 0))
  })), operation === "disenchant" && (!confirmDis ? /*#__PURE__*/React.createElement("button", {
    className: "btn",
    disabled: dis.disabled,
    onClick: () => setConfirmDis(true)
  }, busy ? "…" : /*#__PURE__*/React.createElement(FaText, {
    text: I18N.t("FG_CORE_EQ_DIS_BTN", fmt(dis.fragments || 0))
  })) :
  /*#__PURE__*/
  // Le désenchantement DÉTRUIT le core : confirmation obligatoire.
  React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 6
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "mono",
    style: {
      fontSize: 12,
      color: "var(--alert)"
    }
  }, I18N.t("FG_CORE_EQ_DIS_CONFIRM")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)",
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("button", {
    className: "btn",
    onClick: () => setConfirmDis(false)
  }, I18N.t("CANCEL")), /*#__PURE__*/React.createElement("button", {
    className: "btn",
    disabled: dis.disabled,
    style: {
      background: "var(--alert)",
      borderColor: "#ff8ba4",
      color: "#14030a",
      fontWeight: 700
    },
    onClick: doDisenchant
  }, busy ? "…" : /*#__PURE__*/React.createElement(FaText, {
    text: I18N.t("FG_CORE_EQ_DIS_BTN", fmt(dis.fragments || 0))
  })))))));
}

// Écran de l'onglet Cores, calqué sur l'onglet Reliques : invocation, forge par
// fragments (⬡), puis forge d'équipement (fusion/désenchantement + inventaire).
// Les TROIS chemins qui produisent un core écrivent dans la MÊME case de résultat.
function CoreRecycleBay() {
  const {
    g,
    actions,
    toast,
    equipSummonPhase
  } = useFA();
  const [id, setId] = useState(null),
    [confirm, setConfirm] = useState(false),
    [busy, setBusy] = useState(false);
  const receipt = React.useRef(null);
  React.useEffect(() => {
    if (id && window.matchMedia("(max-width: 670px)").matches) receipt.current?.scrollIntoView({
      block: "nearest"
    });
  }, [id]);
  const cores = (g.equipment || []).filter(D.isCoreItem);
  const selected = cores.find(core => core.id === id);
  const dis = window.FA_FORGE_UI.disenchantState({
    sel: selected ? [selected] : [],
    busy: busy || !!equipSummonPhase
  });
  const coreName = core => I18N.t("CORE_" + core.core_id.toUpperCase());
  const holder = core => g.roster.find(beast => beast.core_id === core.id);
  const accent = core => D.RARITY_COLORS[core?.rarity] || "#9ca3af";
  const reward = (fragments, rank) => I18N.t("CORE_RECYCLE_YIELD", fmt(fragments), rank);
  async function recycle() {
    if (!confirm || dis.disabled) return;
    setBusy(true);
    try {
      const result = await actions.equipDisenchant(selected.id);
      setConfirm(false);
      if (!result.ok) {
        if (!result.cancelled) toast(I18N.localizeServerError(result.reason), "bad");
        return;
      }
      setId(null);
      const done = () => toast(I18N.t("FG_CORE_EQ_DIS_OK", fmt(result.fragments || 0)), "good");
      if (window.FA_FORGE_PRESENTATION) window.FA_FORGE_PRESENTATION.play({
        mode: "disenchant",
        kind: "core",
        inputItem: selected,
        recycleResult: result,
        onDone: done
      });else done();
    } catch (_) {
      toast(I18N.localizeServerError("generic"), "bad");
    } finally {
      setBusy(false);
    }
  }
  return /*#__PURE__*/React.createElement("section", {
    className: "core-fragment-lab core-recycle-bay",
    "aria-label": I18N.t("PLAY_DISENCHANT")
  }, /*#__PURE__*/React.createElement("header", {
    className: "core-fragment-lab-head"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
    className: "section-label"
  }, I18N.t("PLAY_CORE_STATION")), /*#__PURE__*/React.createElement("h2", null, I18N.t("PLAY_DISENCHANT")), /*#__PURE__*/React.createElement("p", null, I18N.t("CORE_RECYCLE_RULE")))), /*#__PURE__*/React.createElement(EquipmentSummonSync, {
    phase: equipSummonPhase,
    retry: actions.retryEquipmentSummonSync
  }), /*#__PURE__*/React.createElement("div", {
    className: "core-recycle-layout"
  }, /*#__PURE__*/React.createElement("div", {
    className: "core-recycle-inventory"
  }, /*#__PURE__*/React.createElement("h3", null, I18N.t("FG_CORE_INVENTORY"), " ", /*#__PURE__*/React.createElement("small", null, fmt(cores.length))), !cores.length && /*#__PURE__*/React.createElement("p", null, I18N.t("FG_CORE_NONE")), /*#__PURE__*/React.createElement("div", {
    className: "core-recycle-items"
  }, cores.map(core => {
    const owned = holder(core),
      active = core.id === id;
    return /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "core-recycle-item",
      key: core.id,
      disabled: busy,
      "aria-pressed": active,
      style: {
        "--fragment-accent": accent(core)
      },
      onClick: () => {
        setId(active ? null : core.id);
        setConfirm(false);
      }
    }, /*#__PURE__*/React.createElement("span", {
      className: "core-recycle-portrait"
    }, /*#__PURE__*/React.createElement(CoreIcon, {
      type: core.core_id,
      rarity: core.rarity,
      size: 48
    })), /*#__PURE__*/React.createElement("span", {
      className: "core-recycle-copy"
    }, /*#__PURE__*/React.createElement("strong", null, coreName(core)), /*#__PURE__*/React.createElement("small", null, rarityLabel(core.rarity)), /*#__PURE__*/React.createElement("span", null, window.FA_CORE_UI.coreDesc(core, I18N.t)), owned && /*#__PURE__*/React.createElement("em", null, I18N.t("CORE_RECYCLE_EQUIPPED", D.displayName(owned)))));
  }))), /*#__PURE__*/React.createElement("aside", {
    ref: receipt,
    className: "core-recycle-receipt",
    "aria-label": I18N.t("CORE_RECYCLE_RETURN"),
    "aria-busy": busy,
    style: {
      "--fragment-accent": accent(selected)
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "section-label"
  }, I18N.t("CORE_RECYCLE_RETURN")), selected && dis.fragments != null ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "core-recycle-yield",
    "aria-live": "polite"
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/expedition-loot-thumb-cores.webp",
    width: "50",
    height: "50",
    alt: ""
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("strong", null, reward(dis.fragments, dis.rank)), /*#__PURE__*/React.createElement("small", null, coreName(selected), " \xB7 ", rarityLabel(selected.rarity)))), holder(selected) && /*#__PURE__*/React.createElement("p", {
    className: "core-recycle-warning"
  }, I18N.t("CORE_RECYCLE_EQUIPPED", D.displayName(holder(selected)))), confirm ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("p", {
    className: "core-recycle-warning",
    role: "status"
  }, I18N.t("FG_CORE_EQ_DIS_CONFIRM")), /*#__PURE__*/React.createElement("div", {
    className: "core-recycle-actions"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn",
    disabled: busy,
    onClick: () => setConfirm(false)
  }, I18N.t("CANCEL")), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn core-recycle-danger",
    disabled: dis.disabled,
    onClick: recycle
  }, I18N.t("CORE_RECYCLE_CONFIRM")))) : /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn core-recycle-primary",
    disabled: dis.disabled,
    onClick: () => setConfirm(true)
  }, I18N.t("CORE_RECYCLE_ACTION"))) : /*#__PURE__*/React.createElement("p", null, I18N.t("CORE_RECYCLE_SELECT")))));
}
function ForgeCores({
  operation = "summon"
}) {
  const [last, setLast] = useState(null);
  return /*#__PURE__*/React.createElement("div", null, operation === "summon" && /*#__PURE__*/React.createElement(ForgeCoreSummon, {
    last: last,
    onSummoned: setLast
  }), operation === "fragments" && /*#__PURE__*/React.createElement(ForgeCoreFragments, {
    onForged: setLast
  }), ["fragments", "fusion"].includes(operation) && last && /*#__PURE__*/React.createElement(CoreResultBox, {
    core: last
  }), operation === "fusion" && /*#__PURE__*/React.createElement(ForgeCoreEquipement, {
    operation: operation,
    key: operation,
    onForged: setLast
  }), operation === "disenchant" && /*#__PURE__*/React.createElement(CoreRecycleBay, null));
}
function ForgeReliques({
  operation = "summon"
}) {
  const {
    g,
    actions,
    toast,
    equipSummonPhase
  } = useFA();
  const [last, setLast] = useState(null);
  const [rolling, setRolling] = useState(false);
  const [detail, setDetail] = useState(null);
  const [crafted, setCrafted] = useState(null);
  const RV = window.RelicViewer;
  const cost = D.ECON.RELIC_SUMMON_COST;
  const balance = (g.liquid ?? 0) + (g.locked ?? 0);
  const balOk = balance >= cost;
  const locale = {
    FR: "fr-FR",
    EN: "en",
    ZH: "zh-CN"
  }[I18N.getLang()] || "fr-FR";
  const amount = new Intl.NumberFormat(locale);
  const pct = new Intl.NumberFormat(locale, {
    style: "percent"
  });
  async function doSummon() {
    if (!balOk || rolling || equipSummonPhase) return;
    setRolling(true);
    let r;
    try {
      r = await actions.relicSummon();
    } catch (_) {
      r = {
        ok: false,
        reason: "Erreur réseau"
      };
    }
    if (!r.ok || !r.relic) {
      setRolling(false);
      if (!r.cancelled) toast(I18N.localizeServerError(r.reason || "Erreur serveur"), "bad");
      return;
    }
    setLast(null);
    const revealRelic = () => {
      setLast(r.relic);
      setRolling(false);
      toast(I18N.t("FG_SUMMON_OK", I18N.t("RELIC_" + r.relic.type.toUpperCase()), rarityLabel(r.relic.rarity)), "good");
    };
    if (window.FA_FORGE_CINE) {
      window.FA_FORGE_CINE.play({
        mode: "summon",
        success: true,
        tier: r.relic.rarity,
        result: r.relic,
        kind: "relic",
        color: D.RARITY_COLORS[r.relic.rarity] || "#46e6ff",
        onDone: revealRelic
      });
    } else revealRelic();
  }
  return /*#__PURE__*/React.createElement("div", null, operation === "summon" && /*#__PURE__*/React.createElement("div", {
    className: "forge-summon-bay forge-relic-bay"
  }, /*#__PURE__*/React.createElement("section", {
    className: "forge-summon-console",
    "aria-labelledby": "forge-relic-title"
  }, /*#__PURE__*/React.createElement("header", null, /*#__PURE__*/React.createElement("span", {
    className: "forge-summon-kicker"
  }, I18N.t("PLAY_RELIC_STATION"), " / ", I18N.t("PLAY_INVOKE")), /*#__PURE__*/React.createElement("h2", {
    id: "forge-relic-title"
  }, I18N.t("RELIC_SUMMON"))), /*#__PURE__*/React.createElement("div", {
    className: "forge-summon-ranks"
  }, /*#__PURE__*/React.createElement("h3", null, I18N.t("RELIC_SUMMON_ODDS")), /*#__PURE__*/React.createElement("ul", null, D.MINT_ODDS.map(([rarity, chance]) => /*#__PURE__*/React.createElement("li", {
    key: rarity,
    "data-relic-odds": rarity,
    style: {
      "--rank-ink": D.RARITY_COLORS[rarity],
      "--rank-fill": chance * 100 + "%"
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "forge-relic-gem",
    "aria-hidden": "true"
  }), /*#__PURE__*/React.createElement("span", null, rarityLabel(rarity)), /*#__PURE__*/React.createElement("strong", null, pct.format(chance)), /*#__PURE__*/React.createElement("i", {
    "aria-hidden": "true"
  }))))), /*#__PURE__*/React.createElement("div", {
    className: "forge-summon-controls"
  }, /*#__PURE__*/React.createElement("p", {
    className: "forge-summon-balance"
  }, /*#__PURE__*/React.createElement("span", null, I18N.t("FG_ENTITY_SUMMON_BALANCE")), /*#__PURE__*/React.createElement("strong", null, /*#__PURE__*/React.createElement(TokenIcon, null), " ", amount.format(balance), " FA")), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn forge-summon-trigger",
    "data-relic-summon": true,
    disabled: !balOk || rolling || !!equipSummonPhase,
    onClick: doSummon
  }, /*#__PURE__*/React.createElement("span", null, I18N.t(rolling ? "FG_ENTITY_SUMMON_BUSY" : "FG_SUMMON")), !rolling && /*#__PURE__*/React.createElement("strong", null, /*#__PURE__*/React.createElement(TokenIcon, null), " ", amount.format(cost), " FA")), /*#__PURE__*/React.createElement(EquipmentSummonSync, {
    phase: equipSummonPhase,
    retry: actions.retryEquipmentSummonSync
  }), !equipSummonPhase && !balOk && /*#__PURE__*/React.createElement("p", {
    className: "forge-summon-short",
    role: "status"
  }, I18N.t("FG_RARITY_SHORT", amount.format(cost - balance))))), /*#__PURE__*/React.createElement("div", {
    className: "forge-entity-result forge-summon-stage",
    "data-forged": !!last,
    "aria-busy": rolling
  }, last ? /*#__PURE__*/React.createElement("div", {
    className: "forge-relic-reveal",
    "data-relic-result": true,
    style: {
      "--relic-tone": D.RARITY_COLORS[last.rarity]
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "forge-summon-kicker",
    role: "status"
  }, I18N.t("RELIC_FORGED")), /*#__PURE__*/React.createElement("div", {
    className: "forge-relic-preview"
  }, RV ? /*#__PURE__*/React.createElement(RV, {
    type: last.type,
    rarity: last.rarity,
    size: 160
  }) : /*#__PURE__*/React.createElement(RelicIcon, {
    type: last.type,
    rarity: last.rarity,
    size: 68
  })), /*#__PURE__*/React.createElement("h3", null, I18N.t("RELIC_" + last.type.toUpperCase())), /*#__PURE__*/React.createElement("p", null, rarityLabel(last.rarity)), /*#__PURE__*/React.createElement("div", {
    className: "forge-relic-effect"
  }, D.relicStatDelta(D.relicEffect(last.type, last.rarity)))) : /*#__PURE__*/React.createElement("div", {
    className: "forge-summon-plate"
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/nav-icons/citadel/forge.webp?v=503",
    alt: "",
    width: "52",
    height: "52"
  }), /*#__PURE__*/React.createElement("strong", null, I18N.t(rolling ? "FG_ENTITY_SUMMON_BUSY" : "RELIC_SUMMON_CHAMBER"))))), operation === "fragments" && /*#__PURE__*/React.createElement(ForgeFragments, {
    onForged: (relic, done) => {
      // Reveal APRÈS la cinématique (même séquencement que doSummon) : le
      // panneau et le toast n'apparaissent pas sous l'animation.
      const reveal = () => {
        setCrafted(relic);
        done();
        toast(I18N.t("FG_SUMMON_OK", I18N.t("RELIC_" + relic.type.toUpperCase()), rarityLabel(relic.rarity)), "good");
      };
      if (window.FA_FORGE_CINE) {
        window.FA_FORGE_CINE.play({
          mode: "craft-relic",
          success: true,
          tier: relic.rarity,
          result: relic,
          kind: "relic",
          color: D.RARITY_COLORS[relic.rarity] || "#46e6ff",
          onDone: reveal
        });
      } else reveal();
    }
  }), operation === "fragments" && crafted && /*#__PURE__*/React.createElement("div", {
    className: "relic-fragment-result",
    role: "status",
    style: {
      "--fragment-tone": D.RARITY_COLORS[crafted.rarity]
    }
  }, /*#__PURE__*/React.createElement(RelicIcon, {
    type: crafted.type,
    rarity: crafted.rarity,
    size: 42
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "forge-summon-kicker"
  }, I18N.t("RELIC_FORGED")), /*#__PURE__*/React.createElement("strong", null, I18N.t("RELIC_" + crafted.type.toUpperCase())), " ", /*#__PURE__*/React.createElement("span", null, rarityLabel(crafted.rarity)), /*#__PURE__*/React.createElement("div", {
    className: "mono"
  }, D.relicStatDelta(D.relicEffect(crafted.type, crafted.rarity))))), /*#__PURE__*/React.createElement(ForgeEquipmentInventory, {
    equipment: g.equipment,
    roster: g.roster,
    family: "relic",
    onInspect: setDetail
  }), detail && /*#__PURE__*/React.createElement(Modal, {
    onClose: () => setDetail(null),
    accent: D.RARITY_COLORS[detail.rarity]
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: "center",
      padding: 8
    }
  }, RV && /*#__PURE__*/React.createElement(RV, {
    type: detail.type,
    rarity: detail.rarity,
    size: 240
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 700,
      fontSize: 16,
      marginTop: 10
    }
  }, I18N.t("RELIC_" + detail.type.toUpperCase())), /*#__PURE__*/React.createElement("div", {
    style: {
      color: D.RARITY_COLORS[detail.rarity],
      fontWeight: 600,
      marginTop: 4
    }
  }, rarityLabel(detail.rarity)), /*#__PURE__*/React.createElement("div", {
    className: "mono muted",
    style: {
      fontSize: 13,
      marginTop: 8
    }
  }, D.relicStatDelta(D.relicEffect(detail.type, detail.rarity))))));
}

/* ---------------- BOOSTS ---------------- */
// v2 : 4 boosts en packs de 100 charges. Les charges achetées restent INERTES tant
// que le joueur n'a pas armé le boost (interrupteur ici et dans la Fosse).
function BoostArmSwitch({
  armed,
  color,
  disabled,
  onToggle
}) {
  return /*#__PURE__*/React.createElement("span", {
    onClick: disabled ? undefined : onToggle,
    className: "oct-sm",
    style: {
      width: 42,
      height: 22,
      flex: "none",
      background: armed ? color : "#1a2238",
      position: "relative",
      transition: "background .2s",
      borderRadius: 11,
      cursor: disabled ? "not-allowed" : "pointer",
      opacity: disabled ? 0.45 : 1
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      position: "absolute",
      top: 3,
      left: armed ? 22 : 3,
      width: 16,
      height: 16,
      borderRadius: "50%",
      background: "#fff",
      transition: "left .2s"
    }
  }));
}
/* ---------------- BOUTIQUE ---------------- */
// UNE pastille de nav, DEUX monnaies : « Achat en FA » (les packs de charges, inchangés) et
// « Achat en FB » (les objets permanents, débités de la cagnotte FB). Avant, les boosts vivaient
// dans un onglet « Boosts » et la boutique FB dans une modale du Wallet : le joueur devait savoir
// de lui-même laquelle de ses deux monnaies se dépense où.
// La CLÉ de vue reste `boosts` (routes, hint de nav dynamique `HINT_TAB_ <clé>` et tests
// inchangés) — seul le libellé devient « Boutique ».
function Boutique() {
  const [tab, setTab] = useState(() => {
    const premium = window.FA_OPEN_PREMIUM === true;
    window.FA_OPEN_PREMIUM = false;
    return premium ? "fb" : "fa";
  });
  return /*#__PURE__*/React.createElement("div", {
    className: "container boost-shop"
  }, /*#__PURE__*/React.createElement("div", {
    className: "subtabs boost-currencies"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    "aria-pressed": tab === "fa",
    className: cx("subtab boost-currency", tab === "fa" && "on"),
    style: {
      "--c": "var(--gold)"
    },
    onClick: () => setTab("fa")
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/fa-badge.webp",
    alt: ""
  }), I18N.t("SH_TAB_FA")), /*#__PURE__*/React.createElement("button", {
    type: "button",
    "aria-pressed": tab === "fb",
    className: cx("subtab boost-currency", tab === "fb" && "on"),
    style: {
      "--c": "var(--elec)"
    },
    onClick: () => setTab("fb")
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/fb-badge.webp",
    alt: ""
  }), I18N.t("SH_TAB_FB"))), tab === "fa" ? /*#__PURE__*/React.createElement(BoostsPane, null) : /*#__PURE__*/React.createElement(FbShopPanel, null));
}

// Onglet « Achat en FA » : les quatre packs de charges, tels quels — aucun prix, aucune règle
// d'armement ne bouge ici, c'est le même code qu'avant sous un autre nom d'écran.
function BoostsPane() {
  const {
    g,
    actions,
    toast
  } = useFA();
  const items = [{
    key: "xp_boost",
    name: I18N.t("BO_XP_NAME"),
    desc: I18N.t("BO_XP_DESC"),
    color: "var(--gold)"
  }, {
    key: "lucky_strike",
    name: I18N.t("BO_LUCKY_NAME"),
    desc: I18N.t("BO_LUCKY_DESC"),
    color: "var(--fire)"
  }, {
    key: "momentum",
    name: I18N.t("BO_MOM_NAME"),
    desc: I18N.t("BO_MOM_DESC"),
    color: "#9B5CFF"
  }, {
    key: "catalyst",
    name: I18N.t("BO_CAT_NAME"),
    desc: I18N.t("BO_CAT_DESC"),
    color: "var(--success)"
  }];
  const [buyingKey, setBuyingKey] = useState(null);
  const [togglingKey, setTogglingKey] = useState(null);
  async function buy(key) {
    if (buyingKey) return;
    setBuyingKey(key);
    const r = await actions.buyBoost(key);
    setBuyingKey(null);
    if (!r.ok) {
      toast(I18N.localizeServerError(r.reason), "bad");
      return;
    }
    window.FA_FORGE_PRESENTATION.play({
      mode: "purchase",
      kind: "boost",
      boostKey: key,
      onDone: () => toast(I18N.t("BO_BOUGHT"), "good")
    });
  }
  async function arm(key) {
    if (togglingKey) return;
    setTogglingKey(key);
    const r = await actions.toggleBoost(key, !g.boostsArmed[key]);
    setTogglingKey(null);
    if (!r.ok) {
      toast(I18N.localizeServerError(r.reason), "bad");
      return;
    }
    toast(I18N.t(r.armed ? "BO_ARMED_ON" : "BO_ARMED_OFF"), r.armed ? "good" : "info");
  }
  return /*#__PURE__*/React.createElement(window.DesignBoosts, {
    items,
    buy,
    arm,
    buyingKey,
    togglingKey
  });
}

/* ---------------- WALLET ---------------- */
const walletSigils = {
  deposit: "M12 3v11m-4-4 4 4 4-4M4 14v5l2 2h12l2-2v-5m-13 3h10",
  withdraw: "M12 15V4m-4 4 4-4 4 4M4 14v5l2 2h12l2-2v-5m-13 3h10",
  history: "M5 4h12l2 2v14H5zM8 8h7m-7 4h7m-7 4h4m-9-9h2m-2 6h2",
  link: "M9 16l7-7m-7 3-2 2v3l2 2h3l2-2m-4-9 2-2h3l3 3v3l-2 2",
  limits: "M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-5 2v4",
  economy: "M3 19h18M5 16v-3h3v3m2 0v-6h3v6m2 0V6h3v10"
};
function WalletSigil({
  type
}) {
  return /*#__PURE__*/React.createElement("svg", {
    className: "wallet-sigil",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.5",
    strokeLinecap: "square",
    strokeLinejoin: "round",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("path", {
    d: walletSigils[type]
  }));
}
function formatFbBalance(sats) {
  const fb = Number(sats || 0) / 1e8;
  return fb.toFixed(fb > 0 && fb < 0.0001 ? 8 : 4);
}

// Decimal FA values from the server are exact strings, never JS Numbers.
function exactFaDecimal(value, remainder = false) {
  if (typeof value !== "string" || !/^(?:0|[1-9][0-9]*)(?:\.[0-9]{1,18})?$/.test(value)) return null;
  if (remainder && !/^0(?:\.[0-9]{1,18})?$/.test(value)) return null;
  return value;
}
function faDecimalDisplay(value) {
  return I18N.getLang() === "FR" ? value.replace(".", ",") : value;
}
function useFaRemainder(wallet, token, enabled = true) {
  const identity = React.useMemo(() => ({}), [wallet, token, enabled]);
  const [snapshot, setSnapshot] = useState(null);
  useEffect(() => {
    if (!enabled || !wallet || !token) return;
    let active = true;
    let request = 0;
    async function read() {
      const current = ++request;
      setSnapshot({
        identity,
        value: null,
        loading: true
      });
      let value = null;
      try {
        const response = await fetch(`${API_URL}/wallet/fa-remainder`, {
          headers: {
            Authorization: `Bearer ${token}`
          },
          cache: "no-store"
        });
        if (response.ok) {
          const data = await response.json();
          if (data.status === "ok") value = exactFaDecimal(data.remainder_fa, true);
        }
      } catch {}
      if (active && current === request) setSnapshot({
        identity,
        value,
        loading: false
      });
    }
    read();
    window.addEventListener("fa:fa-remainder", read);
    return () => {
      active = false;
      window.removeEventListener("fa:fa-remainder", read);
    };
  }, [identity, wallet, token, enabled]);
  return snapshot?.identity === identity ? snapshot : {
    value: null,
    loading: Boolean(enabled && wallet && token)
  };
}
function FaRemainderPanel({
  remainder
}) {
  const visible = window.FA_LOCAL_PREVIEW ? null : remainder.value;
  return /*#__PURE__*/React.createElement("section", {
    className: "card wallet-fa-remainder",
    "aria-label": I18N.t("WL_FA_REMAINDER_TITLE")
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", null, I18N.t("WL_FA_REMAINDER_TITLE")), /*#__PURE__*/React.createElement("span", null, I18N.t("WL_FA_REMAINDER_NOT_SPENDABLE"))), /*#__PURE__*/React.createElement("div", {
    className: "wallet-fa-remainder-value",
    role: "status"
  }, /*#__PURE__*/React.createElement("strong", null, visible == null ? "—" : faDecimalDisplay(visible)), visible != null && /*#__PURE__*/React.createElement("span", null, " FA"), visible == null && /*#__PURE__*/React.createElement("small", null, I18N.t(remainder.loading ? "WL_FA_REMAINDER_LOADING" : "WL_FA_REMAINDER_UNAVAILABLE"))), /*#__PURE__*/React.createElement("p", null, I18N.t("WL_FA_REMAINDER_RULE")));
}
function Wallet() {
  const [ledgerTab, setLedgerTab] = useState("movements");
  const {
    g,
    actions,
    toast
  } = useFA();
  const [modal, setModal] = useState(null);
  const vault = true;
  const faRemainder = useFaRemainder(g.wallet, g.authToken, !window.FA_LOCAL_PREVIEW);
  // Où partiront réellement les jetons. Un compte créé sans wallet retire vers le
  // portefeuille qu'il a lié, jamais vers son adresse de compte (le serveur en détient
  // la seed). Cette adresse n'était affichée nulle part : le joueur devait faire
  // confiance sans pouvoir vérifier.
  const dest = window.FA_ACCOUNT.withdrawDestination(g);
  const peutRetirer = !!window.FA_ACCOUNT.withdrawSigner(g);
  // Liquidité FB (demande fondateur 16/10/2026, variante C) : le FB est une monnaie SÉPARÉE du FA
  // (dépôt en sats, jamais converti, dépensé en boutique) — elle a donc son propre encart, avec le
  // badge réel du jeu et son solde. Même source que le chip du header : GET /fb par le serveur,
  // rien d'écrit à la main. Le solde n'apparaît que si le serveur répond.
  const [fbInfo, setFbInfo] = useState(null);
  useEffect(() => {
    if (!g.wallet || !g.authToken) {
      setFbInfo(null);
      return undefined;
    }
    let vivant = true;
    const lire = async () => {
      try {
        const r = await fetch(`${API_URL}/fb?wallet=${encodeURIComponent(g.wallet)}`, {
          headers: {
            Authorization: `Bearer ${g.authToken}`
          }
        });
        const d = await r.json();
        if (vivant && r.ok) setFbInfo(d);
      } catch (e) {/* encart masqué : jamais un solde FB inventé */}
    };
    lire();
    // Un dépôt ou un achat qui vient d'aboutir (« fa:fb-liquidity ») : sans
    // cette relecture, l'encart afficherait le solde d'AVANT l'opération jusqu'au prochain
    // chargement de l'écran.
    window.addEventListener("fa:fb-liquidity", lire);
    return () => {
      vivant = false;
      window.removeEventListener("fa:fb-liquidity", lire);
    };
  }, [g.wallet, g.authToken]);

  // Cagnotte : où en est le joueur (jours de tâche validés sur la fenêtre du pool, wallet
  // vérifié on-chain) et la règle exacte de répartition. Même état que la Fosse et le
  // bandeau — une seule requête.
  const pot = usePotEligibility(g.wallet, g.authToken);
  const potR = pot && window.FA_POT ? window.FA_POT.resume(pot) : null;
  const potArme = potR && potR.pot ? window.FA_POT.dureeTexte(window.FA_POT.restantMs(potR.pot)) : null;
  // Part du dernier tirage : une valeur unique, ou une fourchette dès que les jours validés
  // diffèrent (c'est le cas normal depuis la pondération). null = rien à afficher, jamais un
  // « 0 FB » inventé.
  const potPart = potR && potR.pot ? window.FA_POT.partAffichage(potR.pot.dernier) : null;
  // Le serveur fige la part à la clôture. Sans ces champs (ancien serveur), on garde
  // la fenêtre historique ; surtout, un nombre de jours absent ne devient pas zéro.
  const potElig = pot && pot.eligibility;
  const potPaye = potElig && potElig.paid_out === true;
  const potClos = potElig && potElig.cycle_closed === true && potElig.paid_out === false && typeof potElig.cycle_closed_at === "string" && Number.isFinite(Date.parse(potElig.cycle_closed_at)) && Number.isInteger(potElig.days_qualified) && potElig.days_qualified >= 0;
  // Fenêtre de comptage des jours de tâche. `fin` est EXCLUSIVE (minuit UTC du lendemain du
  // jour du seuil) : on affiche le dernier jour compté, pas le lendemain.
  const potFenetre = potPaye ? null : potClos ? I18N.t("POT_CYCLE_CLOSED", new Date(potElig.cycle_closed_at).toLocaleDateString(), potElig.days_qualified) : potR && potR.pot && potR.pot.debut ? potR.pot.fin ? I18N.t("POT_WINDOW", new Date(potR.pot.debut).toLocaleDateString(), new Date(Date.parse(potR.pot.fin) - 86400000).toLocaleDateString()) : I18N.t("POT_WINDOW_OPEN", new Date(potR.pot.debut).toLocaleDateString()) : null;
  return /*#__PURE__*/React.createElement("div", {
    className: "account-wallet" + (vault ? " wallet-vault" : "")
  }, /*#__PURE__*/React.createElement("div", {
    className: "account-toolrow"
  }, vault && /*#__PURE__*/React.createElement("h2", {
    className: "wallet-vault-heading"
  }, /*#__PURE__*/React.createElement("span", {
    className: "wallet-emblem",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/nav-icons/citadel/wallet.webp?v=503",
    alt: "",
    width: "40",
    height: "40",
    draggable: false
  })), /*#__PURE__*/React.createElement("strong", null, I18N.t("DA_VAULT"))), /*#__PURE__*/React.createElement("span", {
    className: "account-status"
  }, /*#__PURE__*/React.createElement("i", null), I18N.t(window.FA_LOCAL_PREVIEW ? 'DA_ACCOUNT_UNLOADED' : 'DA_FINANCE_EYEBROW')), /*#__PURE__*/React.createElement("div", {
    className: "flex gap16",
    style: {
      marginTop: 18
    }
  }, /*#__PURE__*/React.createElement("button", {
    className: "btn btn-elec lg",
    style: {
      flex: 1
    },
    onClick: () => setModal("deposit")
  }, vault ? /*#__PURE__*/React.createElement(WalletSigil, {
    type: "deposit"
  }) : "↓", " ", I18N.t("WL_DEPOSIT")), /*#__PURE__*/React.createElement("button", {
    className: "btn btn-gold lg",
    style: {
      flex: 1
    },
    onClick: () => setModal("withdraw")
  }, vault ? /*#__PURE__*/React.createElement(WalletSigil, {
    type: "withdraw"
  }) : "↑", " ", I18N.t("WL_WITHDRAW")))), /*#__PURE__*/React.createElement("div", {
    className: "account-balances"
  }, [['liquid', 'WL_LIQUID', 'DA_LIQUID_DESC', g.liquid], ['locked', 'WL_LOCKED', 'DA_LOCKED_DESC', g.locked], ['bitcoin', 'FB_CASE', 'DA_FB_DESC', fbInfo?.fb_sats != null ? formatFbBalance(fbInfo.fb_sats) : null]].map(([tone, label, desc, value]) => /*#__PURE__*/React.createElement("article", {
    className: 'card account-balance account-balance-' + tone,
    key: tone
  }, /*#__PURE__*/React.createElement("div", {
    className: "section-label"
  }, /*#__PURE__*/React.createElement("img", {
    className: "account-balance-coin",
    src: window.FA_ASSET_URL('assets/' + (tone === 'bitcoin' ? 'fb-badge' : tone === 'locked' ? 'fa-padlock' : 'fa-badge') + '.webp'),
    alt: ""
  }), I18N.t(label)), /*#__PURE__*/React.createElement("div", {
    className: "account-amount",
    "data-unavailable": window.FA_LOCAL_PREVIEW || value == null ? "" : undefined
  }, /*#__PURE__*/React.createElement("strong", null, window.FA_LOCAL_PREVIEW || value == null ? '—' : tone === 'bitcoin' ? value : fmt(value)), ' ', /*#__PURE__*/React.createElement("span", null, tone === 'bitcoin' ? 'FB' : 'FA')), /*#__PURE__*/React.createElement("p", null, I18N.t(desc)), tone === 'bitcoin' && /*#__PURE__*/React.createElement("button", {
    className: "button button-quiet",
    onClick: () => setModal('fb')
  }, I18N.t('FB_CASE_OPEN'), " \u2197"))), /*#__PURE__*/React.createElement(FaRemainderPanel, {
    remainder: faRemainder
  })), /*#__PURE__*/React.createElement(window.TransactionTraining, {
    onDeposit: () => setModal("deposit-fa")
  }), /*#__PURE__*/React.createElement("div", {
    className: "account-ledger-layout"
  }, /*#__PURE__*/React.createElement("section", {
    className: "card account-ledger"
  }, /*#__PURE__*/React.createElement("div", {
    className: "tabs"
  }, [['movements', 'DA_MOVEMENTS'], ['economy', 'DA_ECONOMY']].map(([key, label]) => /*#__PURE__*/React.createElement("button", {
    key: key,
    className: 'tab ' + (ledgerTab === key ? 'active' : ''),
    "aria-pressed": ledgerTab === key,
    onClick: () => setLedgerTab(key)
  }, vault && /*#__PURE__*/React.createElement(WalletSigil, {
    type: key === "movements" ? "history" : "economy"
  }), " ", I18N.t(label)))), ledgerTab === 'movements' ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(HistoryModal, {
    key: g.wallet || "no-wallet",
    inline: true,
    vault: vault
  }), /*#__PURE__*/React.createElement("button", {
    className: "btn block",
    style: {
      marginTop: 10
    },
    onClick: () => setModal("history")
  }, vault ? /*#__PURE__*/React.createElement(WalletSigil, {
    type: "history"
  }) : "🧾", " ", I18N.t(vault ? "DA_VIEW_HISTORY" : "WL_HISTORY"))) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("h2", null, I18N.t('DA_ECONOMY')), /*#__PURE__*/React.createElement("p", null, I18N.t('DA_ECONOMY_BODY')), potR && /*#__PURE__*/React.createElement("div", {
    className: "panel oct",
    style: {
      border: "1px solid var(--line)",
      padding: "14px 16px",
      marginTop: 16
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "eyebrow",
    style: {
      color: "var(--elec)"
    }
  }, I18N.t("BB_POOL_KIND_POT")), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 6
    }
  }, /*#__PURE__*/React.createElement(PotLigne, {
    etat: pot,
    s: 14
  })), /*#__PURE__*/React.createElement("div", {
    className: "muted mono",
    style: {
      fontSize: 11,
      marginTop: 8,
      lineHeight: 1.5
    }
  }, I18N.t("POT_RULE")), potFenetre && /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 11,
      marginTop: 8,
      color: "var(--text-dim)"
    }
  }, potFenetre), potPaye && /*#__PURE__*/React.createElement("div", {
    className: "mono muted",
    style: {
      fontSize: 11,
      marginTop: 8
    }
  }, I18N.t("POT_CYCLE_PAID_OUT")), potR.pot && /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 12,
      marginTop: 10,
      color: "var(--text-dim)"
    }
  }, /*#__PURE__*/React.createElement(FaText, {
    text: I18N.t("POT_PROGRESS", fmt(potR.pot.total), fmt(potR.pot.seuil)),
    s: 12
  }), potR.pot.arme && /*#__PURE__*/React.createElement("span", {
    style: {
      color: potArme ? "var(--gold)" : "var(--success)"
    }
  }, " · ", potArme ? I18N.t("POT_ARMED", potArme) : I18N.t("POT_ARMED_NOW"))), potR.pot && (potR.pot.dernier ? potPart ? /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 12,
      marginTop: 6,
      color: "var(--text-dim)"
    }
  }, I18N.t(potPart.cle, ...potPart.args, new Date(potR.pot.dernier.at).toLocaleDateString())) : null : /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 12,
      marginTop: 6,
      color: "var(--text-dim)"
    }
  }, I18N.t("POT_NONE_YET", fmt(potR.pot.seuil)))), potR.destination && /*#__PURE__*/React.createElement("div", {
    className: "flex center gap8",
    style: {
      marginTop: 8
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "mono muted",
    style: {
      fontSize: 11
    }
  }, I18N.t("POT_WL_DEST")), /*#__PURE__*/React.createElement(CopyAddr, {
    addr: potR.destination
  }))))), /*#__PURE__*/React.createElement("aside", {
    className: "account-aside"
  }, /*#__PURE__*/React.createElement("section", {
    className: "card wallet-destination"
  }, /*#__PURE__*/React.createElement("h2", null, vault && /*#__PURE__*/React.createElement(WalletSigil, {
    type: "link"
  }), I18N.t('DA_WITHDRAW_DEST')), /*#__PURE__*/React.createElement("div", {
    className: "panel oct",
    style: {
      border: "1px solid var(--line)",
      padding: "12px 14px",
      marginTop: 16
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex between center",
    style: {
      gap: 10,
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "mono muted",
    style: {
      fontSize: 12
    }
  }, "\u2191 ", I18N.t("WL_WD_DEST")), peutRetirer ? /*#__PURE__*/React.createElement(CopyAddr, {
    addr: dest
  }) : /*#__PURE__*/React.createElement("span", {
    className: "mono",
    style: {
      fontSize: 12,
      color: "var(--fire)"
    }
  }, I18N.t("WL_WD_DEST_NONE"))))), /*#__PURE__*/React.createElement("section", {
    className: "card account-rules"
  }, vault && /*#__PURE__*/React.createElement("h2", null, /*#__PURE__*/React.createElement(WalletSigil, {
    type: "limits"
  }), I18N.t("DA_TRANSFER_LIMITS")), [['DA_MIN_WITHDRAW', D.ECON.WITHDRAW_MIN], ['DA_MAX_WITHDRAW', D.ECON.WITHDRAW_MAX]].map(([key, value]) => /*#__PURE__*/React.createElement("div", {
    className: "stat",
    key: key
  }, /*#__PURE__*/React.createElement("span", null, I18N.t(key)), /*#__PURE__*/React.createElement("strong", null, fmt(value), " FA")))))), modal === "fb" && /*#__PURE__*/React.createElement(FbCaseModal, {
    onClose: () => setModal(null)
  }), modal === "deposit" && /*#__PURE__*/React.createElement(DepositModal, {
    onClose: () => setModal(null)
  }), modal === "deposit-fa" && /*#__PURE__*/React.createElement(DepositModal, {
    initialAsset: "fa",
    onClose: () => setModal(null)
  }), modal === "withdraw" && /*#__PURE__*/React.createElement(WithdrawModal, {
    onClose: () => setModal(null)
  }), modal === "history" && /*#__PURE__*/React.createElement(HistoryModal, {
    vault: vault,
    onClose: () => setModal(null)
  }));
}

/* L'historique des mouvements on-chain — pour que le joueur VÉRIFIE lui-même :
   montant, date/heure locale, statut du retrait, et le txid qui mène à
   l'explorateur. Chargé à l'ouverture seulement : la liste ne concerne que qui
   la demande. */
const UNISCAN_TX = "https://uniscan.cc/fractal/tx/"; // le réseau Fractal, PAS /tx/ (qui cherche sur Bitcoin)
const WL_H_STATUS = {
  pending: "WL_H_PENDING",
  pending_send: "WL_H_PENDING",
  completed: "WL_H_SENT",
  failed: "WL_H_FAILED"
};

// Les parts de cagnotte sont stockées en SATS (partage_sats) : les afficher avec `fmt`, qui
// rend un entier brut, donnerait « 2 777 777 » pour 0,0278 FB. Les montants FA du ledger
// (dépôts/retraits) restent en unités entières, inchangés.
const fbFB = sats => (Number(sats || 0) / 1e8).toFixed(4) + " FB";
function HistoryModal({
  onClose,
  inline = false,
  vault = false
}) {
  const Frame = inline ? ({
    children
  }) => /*#__PURE__*/React.createElement("div", {
    className: "design-history"
  }, children) : Modal;
  const {
    actions,
    g
  } = useFA();
  const [st, setSt] = useState({
    loading: true,
    entries: null,
    pot: null
  });
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let vivant = true;
    setSt({
      loading: true,
      entries: null,
      pot: null
    });
    actions.fetchWalletHistory().then(r => {
      if (vivant) setSt({
        loading: false,
        entries: r.ok ? r.entries : null,
        pot: r && r.pot || null
      });
    }).catch(() => {
      if (vivant) setSt({
        loading: false,
        entries: null,
        pot: null
      });
    });
    return () => {
      vivant = false;
    };
  }, [retry]);
  useEffect(() => {
    const refresh = () => setRetry(n => n + 1);
    window.addEventListener("fa:fa-remainder", refresh);
    return () => window.removeEventListener("fa:fa-remainder", refresh);
  }, []);
  return /*#__PURE__*/React.createElement(Frame, {
    onClose: onClose,
    accent: "var(--elec)"
  }, (!vault || !inline) && /*#__PURE__*/React.createElement(SectionHead, {
    eyebrow: "\uD83E\uDDFE LEDGER",
    title: I18N.t("WL_HISTORY")
  }), st.pot && (st.pot.paid_count > 0 || st.pot.pending_count > 0) && /*#__PURE__*/React.createElement("div", {
    className: "mono",
    "data-fa": "wl-pot-sum",
    style: {
      fontSize: 11,
      lineHeight: 1.5,
      textAlign: "center",
      margin: "0 0 10px",
      padding: "7px 8px",
      border: "1px solid var(--line)",
      borderRadius: 6
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      color: "var(--success)"
    }
  }, I18N.t("WL_POT_SUM", fbFB(st.pot.paid_sats), st.pot.paid_count)), st.pot.pending_count > 0 && /*#__PURE__*/React.createElement("div", {
    className: "muted",
    style: {
      marginTop: 2
    }
  }, I18N.t("WL_POT_PENDING", fbFB(st.pot.pending_sats), st.pot.pending_count))), st.loading && /*#__PURE__*/React.createElement("div", {
    className: "wallet-history-state",
    role: "status"
  }, /*#__PURE__*/React.createElement(WalletSigil, {
    type: "history"
  }), /*#__PURE__*/React.createElement("span", null, I18N.t("WL_H_LOADING"))), !st.loading && !st.entries && (vault ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "wallet-history-state",
    role: "status"
  }, /*#__PURE__*/React.createElement(WalletSigil, {
    type: "history"
  }), /*#__PURE__*/React.createElement("span", null, I18N.t(!g.authToken ? "DA_HISTORY_CONNECT" : "WL_H_ERROR"))), g.authToken && /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn wallet-history-retry",
    onClick: () => setRetry(n => n + 1)
  }, I18N.t("WL_H_RETRY"))) : /*#__PURE__*/React.createElement("div", {
    className: "muted",
    style: {
      fontSize: 12,
      textAlign: "center",
      padding: 18
    }
  }, I18N.t("WL_H_ERROR"))), !st.loading && st.entries && st.entries.length === 0 && /*#__PURE__*/React.createElement("div", {
    className: "wallet-history-state",
    role: "status"
  }, /*#__PURE__*/React.createElement(WalletSigil, {
    type: "history"
  }), /*#__PURE__*/React.createElement("span", null, I18N.t("WL_H_EMPTY"))), !st.loading && st.entries && st.entries.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "account-history-rows",
    style: {
      maxHeight: "55vh",
      overflowY: "auto"
    }
  }, st.entries.map((e, i) => {
    const retrait = e.type === "withdraw";
    const gain = e.type === "pot"; // part de cagnotte versée : entrant, comme un dépôt
    const echoue = e.status === "failed";
    const sent = e.type === "deposit" ? exactFaDecimal(e.deposit_amount_fa) : null;
    const after = e.type === "deposit" ? exactFaDecimal(e.remainder_after_fa, true) : null;
    const detail = sent != null;
    const knownAfter = after != null && Number.isSafeInteger(e.released_fa) && e.released_fa >= 0;
    return /*#__PURE__*/React.createElement("div", {
      key: i,
      className: "account-history-row",
      style: {
        borderBottom: "1px solid var(--line)",
        padding: "9px 2px"
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex between center",
      style: {
        gap: 8
      }
    }, /*#__PURE__*/React.createElement("span", {
      className: "mono",
      style: {
        fontSize: 13,
        fontWeight: 700,
        color: retrait ? "var(--gold)" : gain ? "var(--success)" : "var(--elec)",
        textDecoration: echoue ? "line-through" : "none"
      }
    }, detail ? I18N.t("WL_FA_HISTORY_SENT", faDecimalDisplay(sent)) : /*#__PURE__*/React.createElement(React.Fragment, null, retrait ? "↑ −" : "↓ +", gain ? fbFB(e.amount) : fmt(e.amount), !gain && /*#__PURE__*/React.createElement(React.Fragment, null, " ", /*#__PURE__*/React.createElement(TokenIcon, {
      s: 11
    }))), gain && /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 10,
        marginLeft: 6,
        opacity: .8,
        fontWeight: 400
      }
    }, I18N.t("WL_POT_ROW"))), retrait && /*#__PURE__*/React.createElement("span", {
      className: "mono",
      style: {
        fontSize: 11,
        color: echoue ? "var(--alert)" : e.status === "completed" ? "var(--success)" : "var(--text-dim)"
      }
    }, I18N.t(WL_H_STATUS[e.status] || "WL_H_PENDING"))), detail && /*#__PURE__*/React.createElement("div", {
      className: "wallet-fa-history-detail"
    }, /*#__PURE__*/React.createElement("span", null, I18N.t("WL_FA_HISTORY_RELEASED", fmt(e.amount))), knownAfter && /*#__PURE__*/React.createElement("span", null, I18N.t("WL_FA_HISTORY_REMAINDER", faDecimalDisplay(after)))), /*#__PURE__*/React.createElement("div", {
      className: "flex between center",
      style: {
        gap: 8,
        marginTop: 3
      }
    }, /*#__PURE__*/React.createElement("span", {
      className: "mono muted",
      style: {
        fontSize: 11
      }
    }, new Date(e.at).toLocaleString()), e.txid ? /*#__PURE__*/React.createElement("a", {
      className: "mono",
      style: {
        fontSize: 11,
        color: "var(--elec)"
      },
      href: UNISCAN_TX + e.txid,
      target: "_blank",
      rel: "noopener"
    }, e.txid.slice(0, 8), "\u2026", e.txid.slice(-6), " \u2197") : retrait && !echoue && /*#__PURE__*/React.createElement("span", {
      className: "mono muted",
      style: {
        fontSize: 11
      }
    }, I18N.t("WL_H_NO_TXID"))));
  })));
}
function CopyAddr({
  addr,
  scope = ""
}) {
  // Remonter le contrôle change immédiatement l'état, même si deux actifs
  // utilisent la même adresse. Ni une ancienne promesse ni son timer ne survivent.
  return /*#__PURE__*/React.createElement(CopyAddrControl, {
    key: scope + ":" + addr,
    addr: addr
  });
}
function CopyAddrControl({
  addr
}) {
  const {
    toast
  } = useFA();
  const [status, setStatus] = useState("");
  const request = React.useRef(0);
  const timer = React.useRef(null);
  React.useLayoutEffect(() => () => {
    request.current += 1;
    clearTimeout(timer.current);
  }, []);
  async function copy() {
    // Une ancienne écriture ne doit pas pouvoir écraser une adresse plus récente.
    // Le verrou reste actif même si le contrôle change d'actif ou se démonte.
    if (CopyAddrControl.pending) {
      clearTimeout(timer.current);
      setStatus("waiting");
      return;
    }
    const id = ++request.current;
    CopyAddrControl.pending = true;
    clearTimeout(timer.current);
    setStatus("");
    try {
      await navigator.clipboard.writeText(addr);
      if (id !== request.current) return;
      setStatus("copied");
      toast(I18N.t("WL_COPIED"), "good");
      timer.current = setTimeout(() => {
        if (id === request.current) setStatus("");
      }, 1500);
    } catch {
      if (id === request.current) setStatus("manual");
    } finally {
      CopyAddrControl.pending = false;
    }
  }
  return /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      maxWidth: "100%",
      minWidth: 0,
      flexDirection: "column",
      gap: 4
    }
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn ghost sm",
    onClick: copy
  }, /*#__PURE__*/React.createElement("span", {
    className: "mono",
    style: {
      fontSize: 11
    }
  }, addr.slice(0, 8), "\u2026", addr.slice(-6)), " \xB7 ", I18N.t("WL_COPY")), /*#__PURE__*/React.createElement("span", {
    role: "status"
  }, status === "copied" ? I18N.t("WL_COPIED") : status === "manual" ? I18N.t("WL_COPY_MANUAL") : status === "waiting" ? I18N.t("WL_COPY_WAIT") : ""), status === "manual" && /*#__PURE__*/React.createElement("input", {
    className: "field mono",
    style: {
      width: "100%",
      minWidth: 0
    },
    "aria-label": I18N.t("WL_COPY_MANUAL_VALUE"),
    readOnly: true,
    value: addr,
    onFocus: event => event.currentTarget.select(),
    onClick: event => event.currentTarget.select(),
    spellCheck: false
  }));
}
function FbCaseModal({
  onClose
}) {
  return /*#__PURE__*/React.createElement(DepositModal, {
    onClose: onClose,
    initialAsset: "fb"
  });
}

// Corps de l'onglet « Achat en FB » de la Boutique : les dépôts passent par DepositModal.
function FbShopPanel() {
  const {
    g,
    actions,
    toast
  } = useFA();
  const [info, setInfo] = useState(null),
    [loadState, setLoadState] = useState("loading"),
    [request, retry] = useState(0);
  const [confirm, setConfirm] = useState(null),
    [busy, setPurchaseBusy] = useState(false);
  const purchaseLock = React.useRef(false),
    session = React.useRef(null);
  session.current = {
    wallet: g.wallet,
    token: g.authToken
  };
  const localCatalog = window.FA_LOCAL_CONNECTED === true || window.FA_LOCAL_PREVIEW === true;
  useEffect(() => {
    const ctrl = new AbortController();
    let inFlight = false;
    setInfo(null);
    setLoadState("loading");
    setConfirm(null);
    async function read() {
      if (inFlight || ctrl.signal.aborted) return;
      inFlight = true;
      try {
        const r = localCatalog ? await fetch("fb-catalog-local.json", {
          signal: ctrl.signal
        }) : await fetch(`${API_URL}/fb?wallet=${encodeURIComponent(g.wallet)}&premium=1`, {
          headers: {
            Authorization: `Bearer ${g.authToken}`
          },
          signal: ctrl.signal,
          cache: "no-store"
        });
        const d = await r.json();
        if (!r.ok || !Array.isArray(d?.items) || !localCatalog && d.premium_catalog_version !== 1) throw Error("shop_unavailable");
        if (!ctrl.signal.aborted) {
          setInfo(d);
          setLoadState("ready");
        }
      } catch (_) {
        if (!ctrl.signal.aborted) {
          setInfo(null);
          setConfirm(null);
          setLoadState("error");
        }
      } finally {
        inFlight = false;
      }
    }
    read();
    const t = localCatalog ? null : setInterval(read, 15000);
    return () => {
      ctrl.abort();
      clearInterval(t);
    };
  }, [g.wallet, g.authToken, localCatalog, request]);
  const fb = sats => sats == null ? "—" : (Number(sats) / 1e8).toFixed(8).replace(/(\.\d{4,}?)0+$/, "$1") + " FB";
  const valid = n => Number.isSafeInteger(n) && n > 0;
  const format = (currency, n) => currency === "fa" ? fmt(n) + " FA" : fb(n);
  function select(it, currency) {
    const n = currency === "fa" ? it.price_fa : it.price_sats;
    if (localCatalog || busy || it.owned || !valid(n)) return;
    const purchase_id = globalThis.crypto?.randomUUID?.() || Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join("");
    setConfirm({
      item: it.id,
      currency,
      expected_amount: n,
      purchase_id
    });
  }
  async function acheter() {
    if (localCatalog || !confirm || purchaseLock.current) return;
    const order = confirm;
    const origin = session.current;
    purchaseLock.current = true;
    setPurchaseBusy(true);
    try {
      const data = await actions.buyPremium(order);
      if (session.current.wallet !== origin.wallet || session.current.token !== origin.token) return;
      if (data.ok) {
        setConfirm(null);
        toast(I18N.t("FB_BUY_OK"), "good");
        retry(v => v + 1);
      } else if (data.status === "premium_price_changed" || data.status === "premium_rate_unavailable") {
        setConfirm(null);
        toast(I18N.t(data.status === "premium_price_changed" ? "PREMIUM_PRICE_CHANGED" : "PREMIUM_RATE_UNAVAILABLE"), "bad");
        retry(v => v + 1);
      } else {
        toast(I18N.localizeServerError(data.status || data.error), "bad");
      }
    } catch (_) {
      toast(I18N.t("WL_NET_ERROR"), "bad");
    } finally {
      purchaseLock.current = false;
      setPurchaseBusy(false);
    }
  }
  return /*#__PURE__*/React.createElement("div", {
    className: "fb-shop-panel"
  }, /*#__PURE__*/React.createElement("div", {
    className: "eyebrow",
    style: {
      color: "var(--gold)"
    }
  }, I18N.t("FB_CASE")), localCatalog ? /*#__PURE__*/React.createElement("p", {
    className: "fb-shop-notice"
  }, I18N.t("FB_SHOP_LOCAL_VIEW")) : /*#__PURE__*/React.createElement(React.Fragment, null, info && /*#__PURE__*/React.createElement("div", {
    className: "h2",
    style: {
      margin: "4px 0 10px"
    }
  }, I18N.t("FB_CASE_TITLE", formatFbBalance(info.fb_sats) + " FB")), /*#__PURE__*/React.createElement("div", {
    className: "panel oct",
    style: {
      border: "1px solid var(--line)",
      padding: "12px 14px",
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement("p", {
    className: "muted mono",
    style: {
      fontSize: 12,
      lineHeight: 1.5
    }
  }, I18N.t("SH_FB_INFO")), /*#__PURE__*/React.createElement("p", {
    className: "muted",
    style: {
      fontSize: 12
    }
  }, I18N.t("PREMIUM_RATE_INFO")), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 12
    }
  }, info?.rate ? I18N.t("PREMIUM_RATE", fb(info.rate.sats_per_fa), new Date(info.rate.updated_at).toLocaleTimeString()) : I18N.t("PREMIUM_RATE_UNAVAILABLE")), /*#__PURE__*/React.createElement("button", {
    className: "btn btn-elec block lg",
    onClick: () => actions.setView("wallet")
  }, I18N.t("SH_FB_WALLET")))), /*#__PURE__*/React.createElement("h2", {
    className: "eyebrow",
    style: {
      color: "var(--gold)",
      margin: "20px 0 8px"
    }
  }, I18N.t("FB_SHOP")), loadState === "loading" && /*#__PURE__*/React.createElement("p", {
    role: "status"
  }, I18N.t("Q_LOADING")), loadState === "error" && /*#__PURE__*/React.createElement("div", {
    className: "fb-shop-notice"
  }, /*#__PURE__*/React.createElement("p", null, I18N.t("FB_SHOP_UNAVAILABLE")), /*#__PURE__*/React.createElement("button", {
    className: "btn",
    onClick: () => retry(v => v + 1)
  }, I18N.t("ACADEMY_RETRY"))), loadState === "ready" && !info?.items.length && /*#__PURE__*/React.createElement("p", null, I18N.t("FB_SHOP_EMPTY")), /*#__PURE__*/React.createElement("div", {
    className: "fb-shop-items"
  }, (info?.items || []).map(it => {
    const T = {
      xp2_30d: {
        name: I18N.t("FB_ITEM_XP2_30D"),
        desc: I18N.t("FB_ITEM_XP2_30D_DESC")
      },
      fosse_team2_30d: {
        name: I18N.t("FB_ITEM_TEAM2"),
        desc: I18N.t("FB_ITEM_TEAM2_DESC")
      },
      loop_pass_30d: {
        name: I18N.t("LP_LOOP_TITLE"),
        desc: I18N.t("LP_LOOP_DESC")
      }
    }[it.id] || {
      name: it.label || it.id,
      desc: I18N.t("FB_ITEM_GENERIC_DESC")
    };
    const selected = confirm?.item === it.id;
    return /*#__PURE__*/React.createElement("article", {
      key: it.id,
      className: "fb-shop-item",
      style: {
        gridTemplateColumns: "minmax(0,1fr)"
      }
    }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", {
      className: it.id === "loop_pass_30d" ? "fb-shop-pass-title" : undefined
    }, it.id === "loop_pass_30d" && /*#__PURE__*/React.createElement("img", {
      src: "assets/nav-icons/citadel/loop-pass.webp",
      width: "45",
      height: "45",
      alt: "",
      "aria-hidden": "true"
    }), /*#__PURE__*/React.createElement("span", null, T.name)), /*#__PURE__*/React.createElement("div", {
      className: "muted",
      style: {
        fontSize: 12,
        lineHeight: 1.5
      }
    }, T.desc), !localCatalog && it.owned && it.expires_at && /*#__PURE__*/React.createElement("p", {
      className: "mono",
      style: {
        color: "var(--success)"
      }
    }, I18N.t("FB_UNTIL", new Date(it.expires_at).toLocaleDateString()))), it.owned && !localCatalog ? /*#__PURE__*/React.createElement("span", null, I18N.t("FB_OWNED")) : /*#__PURE__*/React.createElement("div", {
      style: {
        display: "grid",
        gridTemplateColumns: "repeat(2,minmax(0,1fr))",
        gap: 8
      }
    }, ["fa", "fb"].map(currency => {
      const n = currency === "fa" ? it.price_fa : it.price_sats;
      const balance = currency === "fa" ? Number(g.liquid) + Number(g.locked) : Number(info.fb_sats);
      return /*#__PURE__*/React.createElement("button", {
        key: currency,
        type: "button",
        className: "btn " + (currency === "fa" ? "btn-gold" : "btn-elec"),
        style: {
          minHeight: 48,
          whiteSpace: "normal",
          overflowWrap: "anywhere"
        },
        disabled: localCatalog || busy || !valid(n) || balance < n,
        onClick: () => select(it, currency)
      }, /*#__PURE__*/React.createElement("img", {
        src: `assets/${currency}-badge.webp`,
        width: "20",
        height: "20",
        alt: ""
      }), " ", valid(n) ? I18N.t("FB_BUY", format(currency, n)) : I18N.t("PREMIUM_RATE_UNAVAILABLE"));
    })), selected && !it.owned && /*#__PURE__*/React.createElement("div", {
      className: "panel",
      style: {
        padding: 10
      }
    }, /*#__PURE__*/React.createElement("p", null, I18N.t("PREMIUM_CONFIRM", format(confirm.currency, confirm.expected_amount))), confirm.currency === "fa" && /*#__PURE__*/React.createElement("p", null, I18N.t("LP_LOOP_SPLIT", Math.min(g.liquid, confirm.expected_amount), Math.max(0, confirm.expected_amount - g.liquid))), /*#__PURE__*/React.createElement("div", {
      style: {
        display: "flex",
        flexWrap: "wrap",
        gap: 8
      }
    }, /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "btn btn-success",
      disabled: busy,
      onClick: acheter
    }, I18N.t("PREMIUM_CONFIRM_BUTTON")), /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "btn",
      disabled: busy,
      onClick: () => setConfirm(null)
    }, I18N.t("LP_LOOP_CANCEL")))));
  })));
}
function DepositModal({
  onClose,
  initialAsset = null
}) {
  const {
    g,
    actions,
    toast
  } = useFA();
  const [asset, setAsset] = useState(initialAsset);
  const [txid, setTxid] = useState("");
  const [busy, setBusy] = useState(false);
  const [belowMinimum, setBelowMinimum] = useState(null);
  const isFB = asset === "fb";
  const faRemainder = useFaRemainder(g.wallet, g.authToken, asset === "fa" && !window.FA_LOCAL_PREVIEW);
  const faSession = React.useRef(0);
  React.useLayoutEffect(() => {
    if (!isFB) {
      setBusy(false);
      setTxid("");
      setBelowMinimum(null);
    }
    return () => {
      faSession.current += 1;
    };
  }, [g.wallet, g.authToken]);
  // Adresse de dépôt FA : wallet en réception seule, reversé à la main (inchangé).
  const FA_DEPOSIT_ADDRESS = "bc1qhgnfujw5f6r0hct45vmrrwuyrkh4u8npjn0p4s";
  const [fbState, setFbState] = useState(undefined);
  useEffect(() => {
    if (!isFB) return;
    if (!g.wallet || !g.authToken) {
      setFbState(null);
      return;
    }
    let active = true;
    setFbState(undefined);
    async function loadFbState() {
      try {
        const r = await fetch(`${API_URL}/fb?wallet=${encodeURIComponent(g.wallet)}`, {
          headers: {
            Authorization: `Bearer ${g.authToken}`
          }
        });
        const data = r.ok ? await r.json() : null;
        if (active) setFbState(data);
      } catch (e) {
        if (active) setFbState(null);
      }
    }
    loadFbState();
    return () => {
      active = false;
    };
  }, [isFB, g.wallet, g.authToken]);
  function readMinimum(value) {
    if (typeof value !== "number" && (typeof value !== "string" || !/^[0-9]+$/.test(value))) return null;
    const sats = Number(value);
    return Number.isSafeInteger(sats) && sats > 0 ? sats : null;
  }
  function formatMinimum(key, sats) {
    const locale = {
      FR: "fr-FR",
      EN: "en",
      ZH: "zh-CN"
    }[I18N.getLang()];
    const fb = (sats / 1e8).toLocaleString(locale, {
      maximumFractionDigits: 8
    });
    return I18N.t(key, fb, sats.toLocaleString(locale));
  }
  const minimum = readMinimum(fbState?.deposit_min_sats);
  const pool = isFB ? fbState?.deposit_address : FA_DEPOSIT_ADDRESS;
  // Le minimum est nécessaire avant de proposer un envoi manuel. Un TXID
  // existant peut toujours être vérifié si le serveur a fourni l'adresse.
  const address = isFB && !minimum ? null : pool;
  const tx = txid.trim().toLowerCase();
  const validTxid = /^[0-9a-f]{64}$/.test(tx);
  function chooseAsset(next) {
    if (busy || asset === next) return;
    setAsset(next);
    setTxid("");
    setBelowMinimum(null);
  }
  async function go() {
    if (busy || !asset || !pool) return;
    if (!validTxid) {
      toast(I18N.t("WL_DEP_TXID_INVALID"), "bad");
      return;
    }
    const session = faSession.current;
    setBusy(true);
    setBelowMinimum(null);
    try {
      const endpoint = isFB ? "/verify-deposit/fb" : "/verify-deposit";
      const resp = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${g.authToken}`
        },
        body: JSON.stringify({
          wallet: g.wallet,
          txid: tx
        })
      });
      const data = await resp.json();
      if (isFB) {
        if (resp.ok && data.status === "ok") {
          // Montants exclusivement servis par le serveur ; aucun crédit FA ni calcul local.
          toast(I18N.t("FB_DEP_OK", data.credited_sats, data.fb_sats), "good");
          window.dispatchEvent(new Event("fa:fb-liquidity"));
          onClose();
        } else if (data.status === "below_minimum") {
          const sats = readMinimum(data.minimum_sats);
          setFbState(current => current && {
            ...current,
            deposit_min_sats: sats
          });
          setBelowMinimum({
            txid: tx,
            sats
          });
        } else {
          const messages = {
            already_used: "WL_DEP_ALREADY_USED",
            wrong_recipient: "FB_DEP_WRONG_DESTINATION",
            audit_unavailable: "WL_DEP_AUDIT_UNAVAILABLE",
            sender_unverified: "WL_DEP_SENDER_UNVERIFIED",
            sender_mismatch: "FB_DEP_SENDER_MISMATCH",
            tx_pending: "FB_DEP_TX_PENDING",
            tx_unconfirmed: "FB_DEP_TX_UNCONFIRMED",
            invalid_amount: "FB_DEP_INVALID_AMOUNT",
            no_account: "FB_DEP_NO_ACCOUNT",
            onchain_unavailable: "FB_DEP_ONCHAIN_UNAVAILABLE",
            deposits_disabled: "FB_DEP_DISABLED"
          };
          const key = Object.prototype.hasOwnProperty.call(messages, data.status) ? messages[data.status] : "FB_DEP_ERROR";
          toast(I18N.t(key), "bad");
        }
        return;
      }
      if (resp.ok && data.status === "ok") {
        // Even a zero-credit deposit changed the remainder. Re-read the authenticated
        // server balance, not an optimistic addition which could double-count a sync.
        window.dispatchEvent(new Event("fa:fa-remainder"));
        if (session !== faSession.current) return;
        const amount = exactFaDecimal(data.deposit_amount_fa);
        const remainder = exactFaDecimal(data.remainder_fa, true);
        if (amount != null && remainder != null && Number.isSafeInteger(data.credited) && data.credited >= 0) {
          toast(data.credited > 0 ? I18N.t("WL_FA_DEPOSIT_RELEASED", faDecimalDisplay(amount), data.credited, faDecimalDisplay(remainder)) : I18N.t("WL_FA_DEPOSIT_SAVED", faDecimalDisplay(amount), faDecimalDisplay(remainder)), "good");
        } else {
          toast(I18N.t("WL_FA_DEPOSIT_SYNC"), "good");
        }
        // resyncSave has its own identity checks (account may change in flight).
        void Promise.resolve(actions.resyncSave()).catch(() => {});
        onClose();
      } else if (session !== faSession.current) {
        return;
      } else if (data.status === "already_used") {
        toast(I18N.t("WL_DEP_ALREADY_USED"), "bad");
      } else if (data.status === "wrong_recipient") {
        toast(I18N.t("WL_DEP_FA_ADDRESS_OR_SENDER"), "bad");
      } else if (data.status === "invalid_amount") {
        toast(I18N.t("WL_DEP_FA_INVALID_AMOUNT"), "bad");
      } else if (data.status === "link_required" || data.status === "link_changed") {
        toast(I18N.t("TR_LINK_CHANGED"), "bad");
      } else if (data.status === "sender_ambiguous") {
        toast(I18N.t("WL_DEP_FA_AMBIGUOUS"), "bad");
      } else if (data.status === "audit_unavailable") {
        toast(I18N.t("WL_DEP_AUDIT_UNAVAILABLE"), "bad");
      } else if (data.status === "sender_unverified") {
        toast(I18N.t("WL_DEP_SENDER_UNVERIFIED"), "bad");
      } else {
        toast(I18N.t("WL_DEP_NOT_FOUND"), "bad");
      }
    } catch (e) {
      if (isFB || session === faSession.current) toast(I18N.t("WL_NET_ERROR"), "bad");
    } finally {
      if (isFB || session === faSession.current) setBusy(false);
    }
  }
  return /*#__PURE__*/React.createElement(Modal, {
    onClose: onClose,
    accent: "var(--elec)",
    className: "wallet-transfer wallet-transfer-deposit",
    titleId: "wallet-deposit-title",
    closeLabel: I18N.t("CLOSE")
  }, /*#__PURE__*/React.createElement("header", {
    className: "wallet-transfer-heading"
  }, /*#__PURE__*/React.createElement("span", {
    className: "wallet-transfer-kicker"
  }, I18N.t("WL_DEPOSIT")), /*#__PURE__*/React.createElement("h2", {
    id: "wallet-deposit-title"
  }, I18N.t("WL_DEP_CHOOSE"))), /*#__PURE__*/React.createElement("div", {
    className: "wallet-transfer-choices",
    role: "group",
    "aria-label": I18N.t("WL_DEP_CHOOSE")
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "wallet-transfer-choice",
    "data-asset": "fa",
    "aria-pressed": asset === "fa",
    disabled: busy,
    onClick: () => chooseAsset("fa")
  }, /*#__PURE__*/React.createElement("img", {
    src: window.FA_ASSET_URL("assets/fa-badge.webp"),
    alt: ""
  }), I18N.t("WL_DEP_FA")), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "wallet-transfer-choice",
    "data-asset": "fb",
    "aria-pressed": isFB,
    disabled: busy,
    onClick: () => chooseAsset("fb")
  }, /*#__PURE__*/React.createElement("img", {
    src: window.FA_ASSET_URL("assets/fb-badge.webp"),
    alt: ""
  }), I18N.t("WL_DEP_FB"))), asset && /*#__PURE__*/React.createElement("section", {
    className: "wallet-transfer-body",
    "data-asset": asset
  }, /*#__PURE__*/React.createElement("p", {
    className: "wallet-transfer-copy"
  }, isFB ? I18N.t("FB_DEP_INFO") : I18N.t("WL_DEP_INFO")), isFB && minimum && /*#__PURE__*/React.createElement("p", {
    className: "wallet-transfer-note"
  }, formatMinimum("FB_DEP_LIMIT", minimum)), /*#__PURE__*/React.createElement("p", {
    className: "wallet-transfer-note"
  }, isFB ? I18N.t("FB_DEP_CONFIRMS") : I18N.t("WL_DEP_CONFIRMS")), !isFB && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("p", {
    className: "wallet-transfer-note"
  }, I18N.t(faRemainder.value == null ? "WL_FA_DEPOSIT_UNKNOWN" : "WL_FA_DEPOSIT_DECIMALS")), /*#__PURE__*/React.createElement(FaRemainderPanel, {
    remainder: faRemainder
  })), /*#__PURE__*/React.createElement("div", {
    className: "wallet-transfer-receipt"
  }, /*#__PURE__*/React.createElement("div", {
    className: "wallet-transfer-receipt-head"
  }, /*#__PURE__*/React.createElement("strong", null, isFB ? I18N.t("FB_DEP_ADDRESS") : I18N.t("WL_REWARD_POOL")), address && /*#__PURE__*/React.createElement(CopyAddr, {
    addr: address,
    scope: asset
  })), address ? /*#__PURE__*/React.createElement("code", null, address) : /*#__PURE__*/React.createElement("p", {
    role: "status"
  }, I18N.t(fbState === undefined ? "WL_FB_ADDRESS_LOADING" : pool ? "FB_DEP_MIN_UNAVAILABLE" : "WL_FB_ADDRESS_UNAVAILABLE"))), /*#__PURE__*/React.createElement("div", {
    className: "wallet-transfer-input"
  }, /*#__PURE__*/React.createElement("label", {
    htmlFor: "wallet-deposit-txid"
  }, I18N.t("WL_DEP_TXID")), /*#__PURE__*/React.createElement("input", {
    id: "wallet-deposit-txid",
    className: "field",
    disabled: busy || !pool,
    "aria-label": I18N.t("WL_DEP_TXID"),
    value: txid,
    onChange: e => {
      setTxid(e.target.value);
      setBelowMinimum(null);
    },
    placeholder: I18N.t("WL_DEP_TXID_PH"),
    spellCheck: false,
    autoComplete: "off"
  })), isFB && belowMinimum && /*#__PURE__*/React.createElement("div", {
    className: "wallet-transfer-receipt",
    role: "alert"
  }, belowMinimum.sats && /*#__PURE__*/React.createElement("strong", null, formatMinimum("FB_DEP_MIN", belowMinimum.sats)), /*#__PURE__*/React.createElement("p", null, I18N.t("FB_DEP_BELOW_MINIMUM")), /*#__PURE__*/React.createElement(CopyAddr, {
    addr: belowMinimum.txid
  })), /*#__PURE__*/React.createElement("button", {
    className: "btn wallet-transfer-submit",
    disabled: busy || !pool || !validTxid,
    onClick: go
  }, busy ? I18N.t("WL_DEP_DETECT") : I18N.t("WL_DEP_SEND"))));
}
function WithdrawModal({
  onClose
}) {
  const {
    g,
    actions,
    toast,
    loopPass
  } = useFA();
  const loopBlocking = !!(loopPass?.mobile?.live || loopPass?.mobile?.pending || loopPass?.legacySelected?.length);
  const [amt, setAmt] = useState(String(D.ECON.WITHDRAW_MIN));
  const [busy, setBusy] = useState(false);
  const [cdMsg, setCdMsg] = useState(""); // message cooldown persistant (1 retrait / 24h)
  const [proofRefusal, setProofRefusal] = useState(null);
  const numberLocale = {
    FR: "fr-FR",
    EN: "en-US",
    ZH: "zh-CN"
  }[I18N.getLang()];
  const formatSats = sats => sats.toLocaleString(numberLocale);
  async function go() {
    if (loopBlocking) {
      toast(I18N.t("LP_LOOP_STOP_WITHDRAW"), "info");
      return;
    }
    setProofRefusal(null);
    setCdMsg("");
    const n = parseInt(amt, 10) || 0;
    const r = actions.withdraw(n); // validation min/max + débit optimiste client
    if (!r.ok) {
      toast(I18N.localizeServerError(r.reason), "bad");
      return;
    }
    setBusy(true);
    try {
      // Step-up : signature UniSat fraîche → token retrait
      toast(I18N.t("WL_WD_SIGN"), "info");
      const a = await actions.authForWithdraw();
      if (!a.ok) {
        actions.deposit(n);
        // Un compte créé sans wallet qui n'a rien lié n'a AUCUNE signature à produire :
        // lui réclamer une signature ne lui dit pas quoi faire. Il doit lier son
        // portefeuille — c'est là que partiraient ses jetons.
        toast(I18N.t(a.reason === "not-linked" ? "WL_WD_NOT_LINKED" : "WL_WD_SIGN_NEEDED"), "bad");
        return;
      }
      const resp = await fetch(`${API_URL}/withdraw`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${a.token}`
        },
        body: JSON.stringify({
          wallet: g.wallet,
          amount: n
        })
      });
      const data = await resp.json();
      if (resp.status === 401) {
        actions.deposit(n);
        toast(I18N.t("WL_WD_SIGN_NEEDED"), "bad");
        return;
      }
      if (data.status === "ok") {
        toast(I18N.t("WL_WD_OK", n), "good");
        // Resync du solde avec le serveur (qui a déjà déduit) : l'affichage reflète
        // immédiatement le vrai solde au lieu de rester sur le débit optimiste.
        // Avec le jeton de SESSION (resyncSave → svOpts + applySave), jamais avec
        // `a.token` : ce jeton step-up a la portée `withdraw`, /save peut le refuser
        // (401) et connectWallet déconnectait alors le compte (audit 2026-09-08, P2#6).
        try {
          await actions.resyncSave();
        } catch (e) {/* best-effort */}
        onClose();
      } else if (data.status === "cooldown" || data.code === "cooldown") {
        actions.deposit(n);
        setCdMsg(I18N.t("WL_WD_COOLDOWN", data.hours_left));
      } else if (resp.status === 403 && (data.code || data.error) === "preuve_onchain_requise") {
        actions.deposit(n);
        const sats = data.min_sats;
        setProofRefusal({
          sats: Number.isSafeInteger(sats) && sats > 0 ? sats : null
        });
      } else if (data.status === "plafond_liquidite") {
        // Plafond lié à la liquidité du pool (règle du 01/12/2026) : le serveur renvoie le
        // plafond réel du joueur et la liquidité qui ouvre le plafond normal. On les affiche
        // dans la bannière de la modale — un refus doit dire quoi faire, pas « erreur serveur ».
        actions.deposit(n);
        setCdMsg(I18N.t("WL_WD_LP", data.maximum, data.lp_required));
      } else {
        actions.deposit(n);
        // Message SPÉCIFIQUE selon le code renvoyé par le serveur (audit 21/09/2026) :
        // tout tombait avant sur « Erreur retrait serveur », y compris solde insuffisant,
        // compte non vérifié, retraits suspendus (sanction) et réseau Fractal momentanément
        // indisponible. Un code inconnu garde le générique localisé.
        toast(I18N.t(I18N.localizeServerError(data.code || data.status || data.error)), "bad");
      }
    } catch (e) {
      actions.deposit(n);
      toast(I18N.t("WL_NET_ERROR"), "bad");
    } finally {
      setBusy(false);
    }
  }
  // Sur un appareil sans extension (téléphone, y compris session rejointe par
  // QR), la signature step-up ne peut PAS aboutir : le joueur remplissait le
  // montant pour voir authForWithdraw échouer après coup. On lui montre le vrai
  // chemin AVANT la saisie : le pont vers l'app UniSat, où le jeu reste
  // connecté et où le retrait se signe (cf. UnisatAppBridge, account.jsx).
  const pont = window.FA_ACCOUNT.cheminLiaison(window.FA_ACCOUNT.hasProvider(), window.FA_ACCOUNT.estNavigateurMobile()) === "unisat-app";
  const dest = window.FA_ACCOUNT.withdrawDestination(g);
  const linked = !!window.FA_ACCOUNT.withdrawSigner(g) && !!dest;
  const liquid = Number(g.liquid);
  const amount = Number(amt);
  const min = D.ECON.WITHDRAW_MIN,
    max = D.ECON.WITHDRAW_MAX;
  const insufficient = Number.isFinite(liquid) && liquid < min;
  const available = linked && g.liquid != null && Number.isFinite(liquid) && !insufficient;
  return /*#__PURE__*/React.createElement(Modal, {
    onClose: onClose,
    accent: "var(--gold)",
    className: "wallet-transfer wallet-transfer-withdraw",
    titleId: "wallet-withdraw-title",
    closeLabel: I18N.t("CLOSE")
  }, /*#__PURE__*/React.createElement("header", {
    className: "wallet-transfer-heading"
  }, /*#__PURE__*/React.createElement("span", {
    className: "wallet-transfer-kicker"
  }, I18N.t("DA_VAULT")), /*#__PURE__*/React.createElement("h2", {
    id: "wallet-withdraw-title"
  }, I18N.t("WL_WITHDRAW"))), /*#__PURE__*/React.createElement("div", {
    className: "wallet-transfer-liquid"
  }, /*#__PURE__*/React.createElement("span", null, I18N.t("WL_LIQUID")), /*#__PURE__*/React.createElement("strong", null, /*#__PURE__*/React.createElement(TokenIcon, {
    s: 21
  }), " ", g.liquid != null && Number.isFinite(liquid) ? fmt(liquid) : "—", " ", /*#__PURE__*/React.createElement("small", null, "FA"))), loopBlocking && /*#__PURE__*/React.createElement("div", {
    className: "wallet-transfer-receipt",
    role: "status"
  }, /*#__PURE__*/React.createElement("p", {
    className: "wallet-transfer-note"
  }, I18N.t("LP_LOOP_STOP_WITHDRAW")), (loopPass?.mobile?.live || loopPass?.legacySelected?.length > 0) && /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn fa-loop-stop",
    disabled: !!loopPass?.mobile?.busy,
    onClick: () => loopPass?.mobile?.live ? loopPass.mobile.control("stop") : loopPass?.stopLegacy?.()
  }, I18N.t("LP_LOOP_STOP"))), linked && /*#__PURE__*/React.createElement("div", {
    className: "wallet-transfer-body"
  }, /*#__PURE__*/React.createElement("div", {
    className: "wallet-transfer-receipt",
    role: proofRefusal ? "alert" : undefined
  }, /*#__PURE__*/React.createElement("strong", null, I18N.t(proofRefusal ? "WL_WD_PROOF_REFUSED" : "WL_WD_PROOF_TITLE")), /*#__PURE__*/React.createElement("p", {
    className: "wallet-transfer-note"
  }, proofRefusal && proofRefusal.sats === null ? I18N.t("WL_WD_PROOF_CHECK") : I18N.t("WL_WD_PROOF_BODY", formatSats(proofRefusal?.sats ?? D.ECON.FIRST_PROOF_MIN_FB_SATS))), /*#__PURE__*/React.createElement("p", {
    className: "wallet-transfer-note"
  }, I18N.t(proofRefusal ? "WL_WD_PROOF_NO_DEBIT" : "WL_WD_PROOF_EXCEPTION")))), pont && available && !loopBlocking ? /*#__PURE__*/React.createElement(UnisatAppBridge, {
    mode: "withdraw"
  }) : /*#__PURE__*/React.createElement("div", {
    className: "wallet-transfer-body"
  }, /*#__PURE__*/React.createElement("p", {
    className: "wallet-transfer-copy"
  }, I18N.t("WL_WD_INFO")), /*#__PURE__*/React.createElement("div", {
    className: "wallet-transfer-receipt"
  }, /*#__PURE__*/React.createElement("div", {
    className: "wallet-transfer-receipt-head"
  }, /*#__PURE__*/React.createElement("strong", null, I18N.t("WL_WD_DEST")), linked && /*#__PURE__*/React.createElement(CopyAddr, {
    addr: dest
  })), linked ? /*#__PURE__*/React.createElement("code", null, dest) : /*#__PURE__*/React.createElement("p", null, I18N.t("WL_WD_DEST_NONE"))), linked && insufficient && /*#__PURE__*/React.createElement("p", {
    className: "wallet-transfer-note",
    role: "status"
  }, I18N.t("WL_WD_MIN_LIQUID", fmt(min))), cdMsg && /*#__PURE__*/React.createElement("p", {
    className: "wallet-transfer-note wallet-transfer-error",
    role: "status"
  }, cdMsg), /*#__PURE__*/React.createElement("div", {
    className: "wallet-transfer-input"
  }, /*#__PURE__*/React.createElement("label", {
    htmlFor: "wallet-withdraw-amount"
  }, I18N.t("WL_WD_AMOUNT_FA")), /*#__PURE__*/React.createElement("input", {
    id: "wallet-withdraw-amount",
    className: "field",
    inputMode: "numeric",
    value: amt,
    disabled: !available || busy,
    onChange: e => setAmt(e.target.value.replace(/[^0-9]/g, "")),
    placeholder: String(min)
  })), /*#__PURE__*/React.createElement("button", {
    className: "btn wallet-transfer-submit",
    disabled: loopBlocking || busy || !available || !Number.isFinite(amount) || amount < min || amount > max || amount > liquid,
    onClick: go
  }, busy ? I18N.t("WL_WD_PROC") : I18N.t("WL_WD_SEND"))));
}

/* ---------------- PERSO / VANITY ---------------- */
function ProfileInsigniaHead({
  kind,
  heading,
  children
}) {
  const paths = {
    title: "M12 2 21 7v10l-9 5-9-5V7Z M8 8h8m-4 0v8m-3 0h6",
    loyalty: "m12 2 8 4v8l-8 8-8-8V6Z M12 6l1.4 3.6L17 11l-3.6 1.4L12 16l-1.4-3.6L7 11l3.6-1.4Z",
    liquidity: "M12 2 4 7v10l8 5 8-5V7Z M12 6c2 3 4 5 4 7a4 4 0 0 1-8 0c0-2 2-4 4-7Z",
    link: "m9 11 4-4a4 4 0 0 1 6 6l-2 2m-2-2-4 4a4 4 0 0 1-6-6l2-2m2 6 6-6"
  };
  return /*#__PURE__*/React.createElement("header", {
    className: "profile-insignia-head"
  }, /*#__PURE__*/React.createElement("span", {
    className: "profile-insignia-sigil",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.45",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }, /*#__PURE__*/React.createElement("path", {
    d: paths[kind]
  }))), /*#__PURE__*/React.createElement("h2", null, heading), children);
}
function Perso() {
  const {
    g,
    actions,
    toast
  } = useFA();
  const [tab, setTab] = useState("rename");
  const [sel, setSel] = useState(null);
  const selectedEntity = g.roster.find(b => b.id === sel);
  const [name, setName] = useState("");
  const [renameStatus, setRenameStatus] = useState(null);
  const [title, setTitle] = useState(g.playerTitle || "");
  const [busy, setBusy] = useState(false);
  const [lpBusy, setLpBusy] = useState(false);
  const loyaltyDays = Math.max(0, Math.min(360, Number(g.holderDays) || 0));
  // Payer un titre alors qu'un nom ordinal .fb est affiché : confirmation avant le débit
  // (un seul nom s'affiche — le nom ordinal est retiré par le serveur).
  const [confirmTitre, setConfirmTitre] = useState(false);

  // Lecture du dossier LP : le serveur seul décide du palier (il monte ET descend) —
  // ici on ne fait que déclencher et raconter le résultat.
  // Referme le trou constaté le 31/10/2026 : le montant n'arrivait QUE par ce POST, donc un
  // joueur qui n'appuyait jamais restait devant un « — » alors qu'il tenait de la LP, et son
  // solde figé d'il y a deux mois continuait de s'afficher. On interroge le serveur à
  // l'ouverture du panneau et on rafraîchit la ligne de temps.
  async function doLpRefresh(silencieux) {
    if (lpBusy) return;
    setLpBusy(true);
    const r = await actions.refreshLp();
    setLpBusy(false);
    if (!r.ok) {
      if (!silencieux) toast(I18N.t("LP_REFRESH_ERR"), "bad");
      return;
    }
    if (!silencieux) toast(I18N.t("LP_REFRESH_OK"), "good");
  }
  useEffect(() => {
    doLpRefresh(true);
  }, []);
  async function doRename() {
    if (!selectedEntity || !name.trim() || busy) return;
    setBusy(true);
    setRenameStatus(null);
    const r = await actions.rename(sel, name.trim().slice(0, 24));
    setBusy(false);
    if (!r.ok) {
      setRenameStatus({
        error: true,
        text: I18N.localizeServerError(r.reason)
      });
      return;
    }
    setRenameStatus({
      error: false,
      text: I18N.t("PE_RENAMED")
    });
    setName("");
  }
  async function doTitle(sansAvertissement) {
    if (!title.trim() || busy) return;
    // Le titre payant REMPLACE le nom ordinal (un seul nom affiché) : on le dit AVANT de
    // débiter 1 000 FA. Rien n'est perdu dans ce sens-là (le .fb est gratuit et
    // re-sélectionnable), mais le joueur doit savoir que son nom quitte les classements.
    if (g.ordinalName && !sansAvertissement) {
      setConfirmTitre(true);
      return;
    }
    setBusy(true);
    const r = await actions.setTitle(title.trim().slice(0, 32));
    setBusy(false);
    if (!r.ok) {
      toast(I18N.localizeServerError(r.reason), "bad");
      return;
    }
    if (r.ordinalReplaced) return toast(I18N.t("PE_TITLE_ORDINAL_REMOVED", r.ordinalReplaced), "info");
    toast(I18N.t("PE_TITLE_SET"), "good");
  }
  return /*#__PURE__*/React.createElement("div", {
    className: "account-profile-layout profile-workspace"
  }, /*#__PURE__*/React.createElement(window.DesignIdentity, null), /*#__PURE__*/React.createElement("section", {
    className: "card account-personalize"
  }, /*#__PURE__*/React.createElement("div", {
    className: "subtabs profile-switch"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: cx("subtab", tab === "rename" && "on"),
    "aria-pressed": tab === "rename",
    onClick: () => setTab("rename")
  }, I18N.t("PE_RENAME")), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: cx("subtab", tab === "title" && "on"),
    "aria-pressed": tab === "title",
    onClick: () => setTab("title")
  }, I18N.t("PE_TITLE_TAB"))), tab === "rename" ? /*#__PURE__*/React.createElement("div", {
    className: "profile-rename"
  }, /*#__PURE__*/React.createElement("div", {
    className: "profile-picker-head"
  }, /*#__PURE__*/React.createElement("h2", null, I18N.t("PE_PICK")), /*#__PURE__*/React.createElement("span", null, g.roster.length)), /*#__PURE__*/React.createElement("div", {
    className: "profile-roster",
    role: "group",
    "aria-label": I18N.t("PE_PICK")
  }, g.roster.map(b => {
    const chosen = sel === b.id;
    const art = window.NewInterface?.entityCardArt(b) || D.artFor(b);
    return /*#__PURE__*/React.createElement("button", {
      key: b.id,
      type: "button",
      className: "profile-entity",
      "aria-pressed": chosen,
      disabled: busy,
      onClick: () => {
        setSel(chosen ? null : b.id);
        setRenameStatus(null);
      },
      style: {
        "--profile-entity-accent": D.RARITY_COLORS[b.rarity]
      }
    }, /*#__PURE__*/React.createElement("span", {
      className: "profile-entity-art"
    }, /*#__PURE__*/React.createElement("img", {
      src: art,
      alt: "",
      loading: "lazy",
      decoding: "async",
      draggable: "false",
      onError: e => {
        const fallback = D.ART[b.image_key];
        if (fallback && !e.currentTarget.dataset.fb) {
          e.currentTarget.dataset.fb = "1";
          e.currentTarget.src = fallback;
        }
      }
    })), /*#__PURE__*/React.createElement("span", {
      className: "profile-entity-info"
    }, /*#__PURE__*/React.createElement("strong", null, D.displayName(b)), /*#__PURE__*/React.createElement("small", null, I18N.t(b.rarity), b.rank && /*#__PURE__*/React.createElement(React.Fragment, null, " \xB7 ", I18N.t("FG_RANK"), " ", b.rank))), /*#__PURE__*/React.createElement("span", {
      className: "profile-entity-mark",
      "aria-hidden": "true"
    }, chosen ? "✓" : "+"));
  })), /*#__PURE__*/React.createElement("form", {
    className: "profile-name-form",
    onSubmit: e => {
      e.preventDefault();
      doRename();
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "profile-name-selection",
    "aria-live": "polite"
  }, selectedEntity && /*#__PURE__*/React.createElement("p", {
    className: "profile-name-chosen"
  }, D.displayName(selectedEntity))), /*#__PURE__*/React.createElement("label", {
    htmlFor: "profile-new-entity-name"
  }, I18N.t("PE_NEW_NAME")), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("input", {
    id: "profile-new-entity-name",
    className: "field",
    maxLength: 24,
    value: name,
    "aria-invalid": renameStatus?.error || undefined,
    "aria-describedby": renameStatus ? "profile-rename-status" : undefined,
    onChange: e => {
      setName(e.target.value);
      setRenameStatus(null);
    },
    disabled: busy
  }), /*#__PURE__*/React.createElement("button", {
    type: "submit",
    className: "btn btn-elec",
    disabled: !selectedEntity || !name.trim() || busy
  }, busy ? "…" : /*#__PURE__*/React.createElement(FaText, {
    text: I18N.t("PE_RENAME_BTN", D.ECON.VANITY_RENAME)
  }))), renameStatus && /*#__PURE__*/React.createElement("p", {
    id: "profile-rename-status",
    className: "profile-rename-status",
    role: renameStatus.error ? "alert" : "status",
    "data-error": renameStatus.error
  }, renameStatus.text))) : /*#__PURE__*/React.createElement("div", {
    className: "profile-title-grid"
  }, /*#__PURE__*/React.createElement("form", {
    className: "profile-insignia profile-title-form",
    onSubmit: e => {
      e.preventDefault();
      doTitle();
    }
  }, /*#__PURE__*/React.createElement(ProfileInsigniaHead, {
    kind: "title",
    heading: I18N.t("PE_TITLE_TAB")
  }), /*#__PURE__*/React.createElement("div", {
    className: "profile-title-fields"
  }, /*#__PURE__*/React.createElement("div", {
    className: "profile-title-input"
  }, /*#__PURE__*/React.createElement("div", {
    className: "profile-title-label"
  }, /*#__PURE__*/React.createElement("label", {
    htmlFor: "profile-new-title"
  }, I18N.t("PE_NEW_TITLE")), /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }, title.length, "/32")), /*#__PURE__*/React.createElement("input", {
    id: "profile-new-title",
    className: "field",
    maxLength: 32,
    value: title,
    onChange: e => setTitle(e.target.value),
    disabled: busy
  })), /*#__PURE__*/React.createElement("button", {
    type: "submit",
    className: "btn profile-title-confirm",
    disabled: !title.trim() || busy
  }, busy ? "…" : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(TokenIcon, {
    s: 16
  }), " ", I18N.t("PE_TITLE_BTN", fmt(D.ECON.VANITY_TITLE)))))), /*#__PURE__*/React.createElement("section", {
    className: "profile-insignia profile-loyalty"
  }, /*#__PURE__*/React.createElement(ProfileInsigniaHead, {
    kind: "loyalty",
    heading: I18N.t("PE_BADGE")
  }, /*#__PURE__*/React.createElement("span", {
    className: "profile-insignia-value"
  }, loyaltyDays, /*#__PURE__*/React.createElement("small", null, "/360"))), /*#__PURE__*/React.createElement("p", {
    className: "profile-insignia-detail"
  }, I18N.t("PE_BADGE_THRESHOLD")), /*#__PURE__*/React.createElement("div", {
    className: "profile-loyalty-meter",
    role: "progressbar",
    "aria-label": I18N.t("PE_BADGE"),
    "aria-valuemin": 0,
    "aria-valuemax": 360,
    "aria-valuenow": loyaltyDays
  }, /*#__PURE__*/React.createElement(Bar, {
    frac: loyaltyDays / 360,
    kind: "xp"
  })), /*#__PURE__*/React.createElement("p", {
    className: "profile-insignia-copy"
  }, I18N.t("PE_BADGE_HINT"))), /*#__PURE__*/React.createElement("section", {
    className: "profile-insignia profile-liquidity",
    "aria-busy": lpBusy
  }, /*#__PURE__*/React.createElement(ProfileInsigniaHead, {
    kind: "liquidity",
    heading: I18N.t("LP_PANEL_TITLE")
  }), g.lpTier && /*#__PURE__*/React.createElement("div", {
    className: "profile-lp-tier"
  }, /*#__PURE__*/React.createElement(LpBadge, {
    tier: g.lpTier,
    fa: g.lpFa,
    size: 22
  }), I18N.t(g.lpTier === "G2" ? "LP_TIER_G2" : "LP_TIER_G1")), g.lpFa != null && /*#__PURE__*/React.createElement("p", {
    className: "profile-lp-amount"
  }, /*#__PURE__*/React.createElement(TokenIcon, {
    s: 16
  }), " ", fmt(g.lpFa), " ", /*#__PURE__*/React.createElement("small", null, "FA")), !g.lpTier && /*#__PURE__*/React.createElement("p", {
    className: "profile-insignia-detail"
  }, I18N.t("LP_STATUS_NONE")), /*#__PURE__*/React.createElement("details", {
    className: "profile-lp-guide"
  }, /*#__PURE__*/React.createElement("summary", null, I18N.t("PE_LP_REQUIREMENTS")), /*#__PURE__*/React.createElement("p", {
    className: "profile-insignia-copy"
  }, I18N.t("LP_PANEL_HINT"))), /*#__PURE__*/React.createElement("div", {
    className: "profile-lp-actions"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn profile-lp-refresh",
    disabled: lpBusy,
    onClick: () => doLpRefresh(false)
  }, /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 24 24",
    "aria-hidden": "true",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.8"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M20 7v5h-5M4 17v-5h5m11 0a8 8 0 0 0-14-5M4 12a8 8 0 0 0 14 5"
  })), I18N.t("LP_REFRESH_BTN")), /*#__PURE__*/React.createElement("p", {
    className: "profile-insignia-copy"
  }, I18N.t("LP_SWEEP_HINT")))), /*#__PURE__*/React.createElement("section", {
    className: "profile-insignia profile-link-points"
  }, /*#__PURE__*/React.createElement(ProfileInsigniaHead, {
    kind: "link",
    heading: I18N.t("CHAMP_POINTS")
  }, /*#__PURE__*/React.createElement("span", {
    className: "profile-insignia-value"
  }, fmt(g.championPoints || 0))), /*#__PURE__*/React.createElement("p", {
    className: "profile-insignia-copy"
  }, I18N.t("CHAMP_POINTS_DESC"))), /*#__PURE__*/React.createElement(QuizPrestige, null)), confirmTitre && /*#__PURE__*/React.createElement(Modal, {
    onClose: () => setConfirmTitre(false),
    accent: "var(--fire)"
  }, /*#__PURE__*/React.createElement("div", {
    className: "h1",
    style: {
      fontSize: 20,
      color: "var(--fire)",
      marginBottom: 12
    }
  }, I18N.t("PE_TITLE_REPLACE_ORDINAL_TITLE")), /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 13,
      lineHeight: 1.6,
      color: "var(--text-dim)",
      marginBottom: 20
    }
  }, I18N.t("PE_TITLE_REPLACE_ORDINAL_BODY", g.ordinalName)), /*#__PURE__*/React.createElement("div", {
    className: "flex gap8",
    style: {
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("button", {
    className: "btn btn-fire",
    onClick: () => {
      setConfirmTitre(false);
      doTitle(true);
    }
  }, I18N.t("PE_TITLE_REPLACE_ORDINAL_BTN", D.ECON.VANITY_TITLE)), /*#__PURE__*/React.createElement("button", {
    className: "btn ghost",
    onClick: () => setConfirmTitre(false)
  }, I18N.t("OP_ORDINAL_REPLACE_CANCEL"))))));
}

/* ---------------- OPTIONS ---------------- */
/* « Connecter un téléphone » : émet un code de liaison bref (serveur) et le
   montre en QR + en clair. Le téléphone qui scanne devient une session du même
   compte — c'est le SEUL chemin mobile pour un compte au wallet lié, UniSat ne
   sachant pas signer pour une web app mobile (voir device-link-ui.js). */
function DeviceLinkPanel() {
  const {
    g,
    actions,
    toast
  } = useFA();
  const [link, setLink] = useState(null); // { code, expiresAt }
  const [restant, setRestant] = useState(0);
  const [busy, setBusy] = useState(false);

  // Le décompte affiché est ce qui retire le QR de l'écran : un code mort ne
  // doit pas rester scannable en silence.
  useEffect(() => {
    if (!link) return undefined;
    const id = setInterval(() => {
      const r = Math.max(0, Math.ceil((link.expiresAt - Date.now()) / 1000));
      setRestant(r);
      if (r <= 0) setLink(null);
    }, 500);
    return () => clearInterval(id);
  }, [link]);
  const generer = async () => {
    setBusy(true);
    const r = await actions.createDeviceLink();
    setBusy(false);
    if (!r.ok) {
      toast(I18N.t("OP_DEVLINK_ERROR"), "bad");
      return;
    }
    setLink({
      code: r.code,
      expiresAt: Date.now() + r.expires_in * 1000
    });
    setRestant(r.expires_in);
  };

  // Deux choses à copier, deux usages distincts :
  //   - le CODE, pour le coller dans « J'ai déjà un compte » sur l'autre
  //     appareil. C'est le cas courant depuis qu'on peut prendre un code sur
  //     son propre téléphone (jeu ouvert dans l'app UniSat) pour ouvrir sa
  //     session dans le navigateur : on ne scanne pas son propre écran ;
  //   - le LIEN, à s'envoyer par message : l'ouvrir connecte sans rien saisir.
  // Le champ de saisie accepte les deux (codeFromInput extrait le code d'une
  // URL), mais le joueur qui voit « https://… » là où on lui demande un code
  // croit s'être trompé de bouton.
  const copierTexte = async (texte, cle) => {
    try {
      await navigator.clipboard.writeText(texte);
      toast(I18N.t(cle), "good");
    } catch (e) {/* presse-papier refusé : le code reste lisible à l'écran */}
  };
  const copierCode = () => copierTexte(link.code, "OP_DEVLINK_CODE_COPIED");
  const copierLien = () => copierTexte(window.FA_DEVICE_LINK.linkUrl(window.location.origin, link.code), "OP_DEVLINK_COPIED");
  if (!g.authToken) return null;
  const svg = link && window.FA_DEVICE_LINK ? window.FA_DEVICE_LINK.svgQr(window.FA_DEVICE_LINK.linkUrl(window.location.origin, link.code)) : null;
  return /*#__PURE__*/React.createElement("div", {
    className: "options-module options-device"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "options-module-title"
  }, I18N.t("OP_DEVLINK_TITLE")), /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 11,
      color: "var(--text-dim)",
      marginBottom: 12
    }
  }, I18N.t("OP_DEVLINK_HINT")), !link && /*#__PURE__*/React.createElement("button", {
    className: "btn btn-elec block",
    disabled: busy,
    onClick: generer
  }, I18N.t("OP_DEVLINK_BTN")), link && /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: "center"
    }
  }, svg && /*#__PURE__*/React.createElement("div", {
    className: "options-device-qr",
    dangerouslySetInnerHTML: {
      __html: svg
    }
  }), /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 15,
      fontWeight: 700,
      letterSpacing: 1,
      margin: "10px 0 2px",
      userSelect: "all"
    }
  }, link.code), /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 10.5,
      color: "var(--text-dim)",
      marginBottom: 10
    }
  }, I18N.t("OP_DEVLINK_TTL", restant)), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      justifyContent: "center",
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("button", {
    className: "btn ghost sm",
    onClick: copierCode
  }, "\u29C9 ", I18N.t("OP_DEVLINK_COPY_CODE")), /*#__PURE__*/React.createElement("button", {
    className: "btn ghost sm",
    onClick: copierLien
  }, "\u29C9 ", I18N.t("OP_DEVLINK_COPY")))));
}
function PushNotificationsPanel() {
  const {
    g
  } = useFA();
  const api = window.FA_PUSH,
    t = key => I18N.t(key);
  const identity = React.useRef({
    wallet: g.wallet,
    token: g.authToken
  });
  identity.current = {
    wallet: g.wallet,
    token: g.authToken
  };
  const [state, setState] = useState(null);
  const [choice, setChoice] = useState({
    loop: true,
    expedition: true
  });
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let live = true;
    const token = g.authToken,
      wallet = g.wallet,
      current = () => live && identity.current.wallet === wallet && identity.current.token === token;
    setError("");
    setState(null);
    setBusy(false);
    if (!api || !token) {
      setState({
        supported: false
      });
      return;
    }
    api.load(window, token, wallet, current).then(data => {
      if (!current()) return;
      setState(data);
      setChoice(data.registered ? data.preferences : {
        loop: true,
        expedition: true
      });
    }).catch(() => {
      if (current()) {
        setError("OP_PUSH_ERROR");
        setState({
          supported: api.supported(window),
          available: false
        });
      }
    });
    return () => {
      live = false;
    };
  }, [g.wallet, g.authToken, refresh]);
  async function save() {
    const {
        wallet,
        token
      } = identity.current,
      current = () => identity.current.wallet === wallet && identity.current.token === token;
    setBusy(true);
    setError("");
    try {
      const data = await api.save(window, state, token, wallet, g.lang, choice, current);
      if (current()) setState(data);
    } catch (e) {
      if (current()) setError(e.message === "notification_permission" ? "OP_PUSH_BLOCKED" : "OP_PUSH_ERROR");
    } finally {
      if (current()) setBusy(false);
    }
  }
  async function disable() {
    const {
        wallet,
        token
      } = identity.current,
      current = () => identity.current.wallet === wallet && identity.current.token === token;
    setBusy(true);
    setError("");
    try {
      await api.disable(window, token);
      if (current()) {
        setState(s => ({
          ...s,
          registered: false,
          subscription: null,
          preferences: {
            loop: false,
            expedition: false
          }
        }));
        setChoice({
          loop: true,
          expedition: true
        });
      }
    } catch {
      if (current()) setError("OP_PUSH_ERROR");
    } finally {
      if (current()) setBusy(false);
    }
  }
  const enabled = state?.registered;
  const rows = [["loop", "OP_PUSH_LOOP", "OP_PUSH_LOOP_DESC", "loop-auto"], ["expedition", "OP_PUSH_EXP", "OP_PUSH_EXP_DESC", "expeditions"]];
  return /*#__PURE__*/React.createElement("section", {
    className: "options-module options-push",
    "aria-label": t("OP_PUSH_TITLE")
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("h2", {
    className: "options-module-title",
    style: {
      margin: 0
    }
  }, t("OP_PUSH_TITLE")), /*#__PURE__*/React.createElement("span", {
    className: "mono",
    style: {
      fontSize: 12,
      color: enabled ? "var(--elec)" : "var(--text-dim)",
      border: "1px solid var(--line)",
      padding: "5px 9px",
      borderRadius: 6
    }
  }, t(!state ? "OP_PUSH_WORK" : enabled ? "OP_PUSH_ACTIVE" : "OP_PUSH_INACTIVE"))), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 13,
      color: "var(--text-dim)",
      lineHeight: 1.55,
      margin: "12px 0"
    }
  }, t("OP_PUSH_DESC")), state?.supported && /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gap: 8
    }
  }, rows.map(([key, label, desc, icon]) => /*#__PURE__*/React.createElement("label", {
    key: key,
    style: {
      display: "grid",
      gridTemplateColumns: "38px minmax(0,1fr) 24px",
      alignItems: "center",
      gap: 10,
      minHeight: 66,
      padding: 10,
      border: "1px solid var(--line)",
      borderRadius: 8,
      background: choice[key] ? "color-mix(in srgb, var(--elec) 8%, var(--bg-panel))" : "var(--bg-panel)",
      cursor: busy ? "default" : "pointer"
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: window.FA_ASSET_URL("assets/nav-icons/citadel/" + icon + ".webp"),
    alt: "",
    width: "34",
    height: "34",
    style: {
      objectFit: "contain"
    }
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", {
    style: {
      display: "block",
      fontSize: 14,
      color: "var(--text)"
    }
  }, t(label)), /*#__PURE__*/React.createElement("small", {
    style: {
      display: "block",
      fontSize: 12,
      lineHeight: 1.45,
      color: "var(--text-dim)"
    }
  }, t(desc))), /*#__PURE__*/React.createElement("input", {
    "aria-label": t(label),
    type: "checkbox",
    checked: choice[key],
    disabled: busy || !state.available,
    onChange: e => setChoice(c => ({
      ...c,
      [key]: e.target.checked
    })),
    style: {
      width: 22,
      height: 22,
      accentColor: "var(--elec)"
    }
  }))), /*#__PURE__*/React.createElement("small", {
    style: {
      color: "var(--text-dim)",
      lineHeight: 1.5
    }
  }, t("OP_PUSH_PRIVACY")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      flexWrap: "wrap"
    }
  }, state.available && /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn btn-elec",
    style: {
      flex: "1 1 165px",
      minHeight: 44
    },
    disabled: busy || !choice.loop && !choice.expedition,
    onClick: save
  }, t(busy ? "OP_PUSH_WORK" : enabled ? "OP_PUSH_SAVE" : "OP_PUSH_ENABLE")), (enabled || state.subscription || !state.available) && /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn ghost",
    style: {
      flex: "1 1 140px",
      minHeight: 44
    },
    disabled: busy,
    onClick: disable
  }, t("OP_PUSH_DISABLE")), !state.available && /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn ghost",
    style: {
      minHeight: 44
    },
    onClick: () => setRefresh(n => n + 1)
  }, t("OP_PUSH_RETRY")))), state && !state.supported && /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      color: "var(--text-dim)",
      fontSize: 12
    }
  }, t("OP_PUSH_UNSUPPORTED")), state?.supported && !state.available && !error && /*#__PURE__*/React.createElement("div", {
    role: "status",
    style: {
      color: "var(--text-dim)",
      fontSize: 12,
      marginTop: 8
    }
  }, t("OP_PUSH_UNAVAILABLE")), state?.permission === "denied" && !error && /*#__PURE__*/React.createElement("div", {
    role: "status",
    style: {
      fontSize: 12,
      color: "var(--alert)",
      marginTop: 8
    }
  }, t("OP_PUSH_BLOCKED")), error && /*#__PURE__*/React.createElement("div", {
    role: "status",
    style: {
      fontSize: 12,
      color: "var(--alert)",
      marginTop: 8
    }
  }, t(error)));
}
function Options() {
  const {
    g,
    actions,
    toast
  } = useFA();
  const [scanState, setScanState] = useState("idle"); // idle | scanning | done
  const [found, setFound] = useState([]);
  const [query, setQuery] = useState("");
  // Un compte genere n'a AUCUN wallet a re-signer : se deconnecter sans avoir note son
  // code de recuperation est une perte de compte definitive. Un compte UniSat, lui, peut
  // re-signer a tout moment -> aucune confirmation necessaire (comportement inchange).
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  // Nom ordinal choisi alors qu'un titre PAYANT est en place : on demande confirmation avant
  // de l'effacer (règle « un seul nom », sans remboursement).
  const [confirmNom, setConfirmNom] = useState(null);
  const isGenerated = g.accountKind === window.FA_ACCOUNT.KIND_GENERATED;
  const langs = [["FR", "Français"], ["EN", "English"], ["ZH", "中文"]];
  // Titre de prestige que le joueur a choisi de porter (choix local, cf. QuizPrestige).
  // Sans cet affichage le sélecteur ne changerait rien à l'écran.
  const [prestigeAffiche, setPrestigeAffiche] = useState("");
  useEffect(() => {
    let vivant = true;
    actions.fetchQuizProfile().then(r => {
      if (vivant && r.ok) setPrestigeAffiche(titrePrestige(r.data, litChoixTitre()));
    });
    return () => {
      vivant = false;
    };
  }, [actions]);
  function onDisconnectClick() {
    if (isGenerated) setConfirmDisconnect(true);else actions.disconnect();
  }
  function scan() {
    setScanState("scanning");
    setFound([]);
    setQuery("");
    fetch(`${API_URL}/vanity/ordinal-names/${g.wallet}`).then(r => r.json()).then(data => {
      setFound(data.names || []);
      setScanState("done");
    }).catch(() => {
      setFound([]);
      setScanState("done");
    });
  }
  // Choix du nom ordinal : écrit en base TOUT DE SUITE (l'écriture attendue par
  // l'autosave ne part qu'à +1,5 s). Sans elle, le joueur voyait son nom dans cet
  // écran mais restait son adresse tronquée ailleurs (chat, classements, logs PvP) —
  // ces surfaces composent le nom côté serveur depuis ordinal_name — jusqu'au
  // rechargement de la page.
  //
  // UN SEUL NOM S'AFFICHE (règle du 01/10/2026) : poser un nom ordinal EFFACE le titre
  // payant, sans remboursement. Le serveur applique la règle (vanity.js) ; ici on la dit
  // AVANT le clic — un joueur ne doit jamais découvrir après coup qu'il a perdu 1 000 FA.
  function choisirNom(name, sansAvertissement) {
    if (name && g.playerTitle && !sansAvertissement) {
      setConfirmNom(name);
      return;
    }
    const titreAvant = g.playerTitle || "";
    actions.saveOrdinalName(name).then(r => {
      if (!r || !r.ok) return toast(I18N.t("OP_ORDINAL_SAVE_FAIL"), "bad");
      if (r.titleCleared) return toast(I18N.t("OP_ORDINAL_TITLE_REPLACED", titreAvant), "info");
      toast(I18N.t(name ? "OP_ORDINAL_SELECTED" : "OP_ORDINAL_CLEARED"), name ? "good" : "info");
    });
  }
  const q = query.trim().toLowerCase();
  const filtered = q ? found.filter(ins => ins.name.toLowerCase().includes(q)) : found;
  return /*#__PURE__*/React.createElement("div", {
    className: "container options-console"
  }, /*#__PURE__*/React.createElement("div", {
    className: "options-module options-identity"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "options-module-title"
  }, I18N.t("OP_PROFILE")), /*#__PURE__*/React.createElement("div", {
    className: "flex between center",
    style: {
      marginBottom: 6
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "mono",
    style: {
      fontSize: 12,
      color: "var(--text-dim)"
    }
  }, I18N.t("OP_ORDINAL")), /*#__PURE__*/React.createElement("span", {
    className: "mono",
    style: {
      fontSize: 13,
      fontWeight: 700,
      color: g.ordinalName ? "var(--elec)" : "var(--text-faint)"
    }
  }, /*#__PURE__*/React.createElement(LpBadge, {
    tier: g.lpTier,
    fa: g.lpFa,
    size: 18
  }), g.lpTier ? " " : "", prestigeAffiche ? prestigeAffiche + " " : "", (() => {
    const nom = g.playerName || g.ordinalName || "—";
    const prefixe = prestigeAffiche && !nom.toLowerCase().startsWith(prestigeAffiche.trim().toLowerCase()) ? prestigeAffiche + " " : "";
    return prefixe + nom;
  })())), /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 10.5,
      color: "var(--text-faint)",
      marginBottom: 14
    }
  }, I18N.t("OP_ORDINAL_HINT")), scanState === "idle" && /*#__PURE__*/React.createElement("button", {
    className: "btn btn-elec block",
    onClick: scan
  }, "\u2315 ", I18N.t("OP_ORDINAL_SCAN")), scanState === "scanning" && /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 12,
      color: "var(--elec)",
      textAlign: "center",
      padding: "14px 0",
      letterSpacing: 1
    }
  }, "\u2315 ", I18N.t("OP_ORDINAL_SCANNING")), scanState === "done" && /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "flex between center",
    style: {
      marginBottom: 10
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "mono",
    style: {
      fontSize: 11,
      color: "var(--text-dim)"
    }
  }, found.length ? I18N.t("OP_ORDINAL_FOUND", found.length) : I18N.t("OP_ORDINAL_NONE")), /*#__PURE__*/React.createElement("button", {
    className: "btn ghost sm",
    style: {
      padding: "3px 9px"
    },
    onClick: scan
  }, "\u21BB ", I18N.t("OP_ORDINAL_RESCAN"))), found.length > 8 && /*#__PURE__*/React.createElement("div", {
    className: "flex between center",
    style: {
      gap: 10,
      marginBottom: 10
    }
  }, /*#__PURE__*/React.createElement("input", {
    className: "field",
    style: {
      flex: 1,
      fontSize: 12,
      padding: "9px 12px"
    },
    value: query,
    onChange: e => setQuery(e.target.value),
    placeholder: I18N.t("OP_ORDINAL_SEARCH")
  }), /*#__PURE__*/React.createElement("span", {
    className: "mono",
    style: {
      fontSize: 10.5,
      color: "var(--text-faint)",
      whiteSpace: "nowrap"
    }
  }, I18N.t("OP_ORDINAL_SHOWING", filtered.length, found.length))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 8,
      maxHeight: found.length > 6 ? 290 : "none",
      overflowY: found.length > 6 ? "auto" : "visible",
      paddingRight: found.length > 6 ? 4 : 0,
      scrollbarWidth: "thin",
      scrollbarColor: "var(--line) transparent"
    }
  }, filtered.length === 0 && /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 12,
      color: "var(--text-faint)",
      textAlign: "center",
      padding: "12px 0"
    }
  }, I18N.t("OP_ORDINAL_NOMATCH")), filtered.map(ins => {
    const sel = g.ordinalName === ins.name;
    return /*#__PURE__*/React.createElement("button", {
      key: ins.name,
      onClick: () => choisirNom(ins.name),
      className: "oct-sm",
      style: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        textAlign: "left",
        padding: "11px 14px",
        cursor: "pointer",
        flex: "none",
        background: sel ? "color-mix(in srgb, var(--elec) 14%, var(--bg-panel))" : "rgba(255,255,255,0.022)",
        border: `1px solid ${sel ? "var(--elec)" : "var(--line)"}`,
        boxShadow: sel ? "0 0 18px color-mix(in srgb, var(--elec) 25%, transparent)" : "none"
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        display: "block",
        fontFamily: "var(--font-mono)",
        fontSize: 15,
        fontWeight: 700,
        color: sel ? "var(--elec)" : "var(--text)",
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis"
      }
    }, ins.name), /*#__PURE__*/React.createElement("span", {
      className: "mono",
      style: {
        fontSize: 10,
        color: "var(--text-dim)"
      }
    }, I18N.t("OP_ORDINAL_INSCR"), " #", ins.number, " \xB7 ", ins.sats, " sats")), /*#__PURE__*/React.createElement("span", {
      style: {
        flex: "none",
        width: 20,
        height: 20,
        borderRadius: "50%",
        border: `1px solid ${sel ? "var(--elec)" : "var(--line)"}`,
        background: sel ? "var(--elec)" : "transparent",
        color: "#06101a",
        display: "grid",
        placeItems: "center",
        fontSize: 12,
        fontWeight: 700
      }
    }, sel ? "✓" : ""));
  })), /*#__PURE__*/React.createElement("button", {
    onClick: () => choisirNom(""),
    className: "oct-sm",
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
      width: "100%",
      textAlign: "left",
      padding: "11px 14px",
      cursor: "pointer",
      marginTop: 8,
      background: !g.ordinalName ? "color-mix(in srgb, var(--text-dim) 14%, var(--bg-panel))" : "rgba(255,255,255,0.022)",
      border: `1px solid ${!g.ordinalName ? "var(--text-dim)" : "var(--line)"}`
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "mono",
    style: {
      fontSize: 12,
      color: "var(--text-dim)"
    }
  }, I18N.t("OP_ORDINAL_USE_ADDR")), /*#__PURE__*/React.createElement("span", {
    style: {
      flex: "none",
      width: 20,
      height: 20,
      borderRadius: "50%",
      border: `1px solid ${!g.ordinalName ? "var(--text-dim)" : "var(--line)"}`,
      background: !g.ordinalName ? "var(--text-dim)" : "transparent",
      color: "#06101a",
      display: "grid",
      placeItems: "center",
      fontSize: 12,
      fontWeight: 700
    }
  }, !g.ordinalName ? "✓" : ""))), /*#__PURE__*/React.createElement("div", {
    className: "flex between center",
    style: {
      gap: 14,
      borderTop: "1px solid var(--line-soft)",
      paddingTop: 12,
      marginTop: 14
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "mono",
    style: {
      fontSize: 12,
      color: "var(--text-dim)"
    }
  }, I18N.t("OP_WALLET_ADDR")), g.wallet ? /*#__PURE__*/React.createElement(CopyAddr, {
    addr: g.wallet
  }) : /*#__PURE__*/React.createElement("span", {
    className: "mono muted",
    style: {
      fontSize: 12
    }
  }, "\u2014")), /*#__PURE__*/React.createElement("div", {
    className: "flex between center",
    style: {
      gap: 14
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "mono",
    style: {
      fontSize: 12,
      color: "var(--text-dim)"
    }
  }, I18N.t("OP_VERSION")), /*#__PURE__*/React.createElement("span", {
    className: "mono",
    style: {
      fontSize: 12,
      color: "var(--text-dim)"
    }
  }, "v", window.FA_ASSET_V || "?"))), /*#__PURE__*/React.createElement(DeviceLinkPanel, null), g.wallet && /*#__PURE__*/React.createElement("div", {
    className: "options-module options-invite"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "options-module-title"
  }, I18N.t("OP_REFERRAL_BTN")), /*#__PURE__*/React.createElement("div", {
    className: "flex between center",
    style: {
      gap: 14
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "mono",
    style: {
      fontSize: 13,
      color: "var(--text-dim)"
    }
  }, I18N.t("REF_HINT")), /*#__PURE__*/React.createElement("button", {
    className: "btn btn-elec sm",
    style: {
      flex: "none"
    },
    onClick: () => actions.setView("parrainage")
  }, "\u25C8 ", I18N.t("OP_REFERRAL_BTN")))), /*#__PURE__*/React.createElement("div", {
    className: "options-module options-preferences"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "options-module-title"
  }, I18N.t("OP_PREFERENCES")), /*#__PURE__*/React.createElement(Row, {
    label: I18N.t("OP_LANG")
  }, /*#__PURE__*/React.createElement("div", {
    className: "lang-switch"
  }, langs.map(([code, lbl]) => /*#__PURE__*/React.createElement("button", {
    key: code,
    className: g.lang === code ? "on" : "",
    "aria-pressed": g.lang === code,
    onClick: () => actions.setLang(code)
  }, lbl)))), /*#__PURE__*/React.createElement(Row, {
    label: I18N.t("OP_SOUND")
  }, /*#__PURE__*/React.createElement(Toggle, {
    label: I18N.t("OP_SOUND"),
    on: g.options.sound,
    onClick: () => actions.setOption("sound", !g.options.sound)
  })), /*#__PURE__*/React.createElement(Row, {
    label: I18N.t("NI_FIXED")
  }, /*#__PURE__*/React.createElement(Toggle, {
    label: I18N.t("NI_FIXED"),
    on: !!g.options.reducedMotion,
    onClick: () => actions.setOption("reducedMotion", !g.options.reducedMotion)
  }))), /*#__PURE__*/React.createElement(PushNotificationsPanel, null), /*#__PURE__*/React.createElement("div", {
    className: "options-module options-tutorial"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn ghost",
    style: {
      minHeight: 44,
      width: "100%"
    },
    onClick: () => window.dispatchEvent(new Event("fa-open-tutorial"))
  }, I18N.t("TUT_HELP"))), /*#__PURE__*/React.createElement("div", {
    className: "options-exit"
  }, /*#__PURE__*/React.createElement("button", {
    className: "btn ghost",
    style: {
      flex: 1
    },
    onClick: onDisconnectClick
  }, I18N.t("OP_DISCONNECT"))), /*#__PURE__*/React.createElement("a", {
    className: "legal-hub",
    href: "juridique.html"
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }, "\u2696"), " ", I18N.t("LEGAL_HUB")), confirmDisconnect && /*#__PURE__*/React.createElement(Modal, {
    onClose: () => setConfirmDisconnect(false),
    accent: "var(--alert)"
  }, /*#__PURE__*/React.createElement("div", {
    className: "h1",
    style: {
      fontSize: 20,
      color: "var(--alert)",
      marginBottom: 12
    }
  }, I18N.t("ACC_DISCONNECT_CONFIRM_TITLE")), /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 13,
      lineHeight: 1.6,
      color: "var(--text-dim)",
      marginBottom: 20
    }
  }, I18N.t(g.linkedWallet ? "ACC_DISCONNECT_CONFIRM_BODY_LINKED" : "ACC_DISCONNECT_CONFIRM_BODY")), /*#__PURE__*/React.createElement("div", {
    className: "flex gap8",
    style: {
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("button", {
    className: "btn btn-alert",
    onClick: () => {
      setConfirmDisconnect(false);
      actions.disconnect();
    }
  }, I18N.t("ACC_DISCONNECT_CONFIRM_BTN")), /*#__PURE__*/React.createElement("button", {
    className: "btn ghost",
    onClick: () => setConfirmDisconnect(false)
  }, I18N.t("ACC_DISCONNECT_CANCEL")))), confirmNom && /*#__PURE__*/React.createElement(Modal, {
    onClose: () => setConfirmNom(null),
    accent: "var(--fire)"
  }, /*#__PURE__*/React.createElement("div", {
    className: "h1",
    style: {
      fontSize: 20,
      color: "var(--fire)",
      marginBottom: 12
    }
  }, I18N.t("OP_ORDINAL_REPLACE_TITLE")), /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 13,
      lineHeight: 1.6,
      color: "var(--text-dim)",
      marginBottom: 20
    }
  }, I18N.t("OP_ORDINAL_REPLACE_BODY", g.playerTitle, confirmNom)), /*#__PURE__*/React.createElement("div", {
    className: "flex gap8",
    style: {
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("button", {
    className: "btn btn-fire",
    onClick: () => {
      const n = confirmNom;
      setConfirmNom(null);
      choisirNom(n, true);
    }
  }, I18N.t("OP_ORDINAL_REPLACE_BTN")), /*#__PURE__*/React.createElement("button", {
    className: "btn ghost",
    onClick: () => setConfirmNom(null)
  }, I18N.t("OP_ORDINAL_REPLACE_CANCEL")))));
}
function Row({
  label,
  children
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "options-pref-row"
  }, /*#__PURE__*/React.createElement("span", {
    className: "mono",
    style: {
      fontSize: 13,
      color: "var(--text-dim)"
    }
  }, label), children);
}
function Toggle({
  label,
  on,
  onClick
}) {
  return /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "options-toggle",
    role: "switch",
    "aria-label": label,
    "aria-checked": !!on,
    onClick: onClick
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }));
}
Object.assign(window, {
  Team,
  Forge,
  Boutique,
  Boosts: Boutique,
  Wallet,
  Perso,
  Options
});
Object.assign(window, {
  DesignRelicSlot: RelicSlot,
  DesignCoreSlot: CoreSlot,
  DesignTalentSlot: TalentSlot
});
})();
