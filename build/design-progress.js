/* Généré par tools/precompile.mjs depuis design-progress.jsx — NE PAS ÉDITER. */
(function () {
/* Mise en page du prototype Design, données et commandes du client courant. */
const {
  useState
} = React;
const I = window.FA_I18N,
  D = window.FA_DATA;
const num = n => Number.isFinite(n) ? window.fmt(n) : '—';
function Fact({
  label,
  value
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "stat"
  }, /*#__PURE__*/React.createElement("span", null, I.t(label)), /*#__PURE__*/React.createElement("strong", null, value ?? '—'));
}
const questRoutes = {
  wins: ['fosse', 'Q_WINS'],
  paid: ['fosse', 'Q_PAID'],
  chat: ['chat', 'Q_CHAT'],
  w_pvp: ['arene', 'QW_PVP'],
  w_tower: ['tour', 'QW_TOWER'],
  w_fosse: ['fosse', 'QW_FOSSE'],
  d_win: ['fosse', 'DISC_D_WIN'],
  d_paid: ['fosse', 'DISC_D_PAID'],
  d_level: ['team', 'DISC_D_LEVEL'],
  d_camp: ['campaign', 'DISC_D_CAMP'],
  d_tower: ['tour', 'DISC_D_TOWER'],
  d_pvp: ['arene', 'DISC_D_PVP'],
  r_free: ['fosse', 'Q_ROT_FREE'],
  r_free_win: ['fosse', 'Q_ROT_FREE_WIN'],
  r_launch: ['expeditions', 'Q_ROT_LAUNCH'],
  r_return: ['expeditions', 'Q_ROT_RETURN'],
  r_quiz: ['academie', 'Q_ROT_QUIZ'],
  r_attack: ['arene', 'Q_ROT_ATTACK'],
  rw_tower: ['tour', 'QW_TOWER']
};
for (const id of ['free', 'free_win', 'launch', 'return', 'quiz', 'attack']) questRoutes['rw_' + id] = questRoutes['r_' + id];
const questActivities = {
  fosse: ['NAV_FOSSE', 'M4 3h16l-2 7-6 7-6-7-2-7Zm5 13-3 5m9-5 3 5'],
  expeditions: ['NAV_EXPEDITIONS', 'M12 2 21 12l-9 10L3 12 12 2Zm0 5v10m-4-5h8'],
  academie: ['NAV_ACADEMIE', 'M3 6l9-3 9 3-9 5-9-5Zm3 3v6l6 4 6-4V9m-6 2v8'],
  arene: ['NAV_ARENE', 'M3 4l4 1 12 12-2 2L5 7 3 4Zm18 0-4 1-4 4m-4 4-4 4 2 2 4-4'],
  tour: ['NAV_TOUR', 'M5 21h14M7 21V8l-2-1V3h4v3h6V3h4v4l-2 1v13m-5-8v8'],
  campaign: ['NAV_CAMPAIGN', 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15'],
  chat: ['ROOM_FAB_LABEL', 'M3 4h18v12H9l-6 4V4Zm4 5h10m-10 3h7'],
  team: ['NAV_TEAM', 'M12 3l8 4v10l-8 4-8-4V7l8-4Zm0 5 4 2v4l-4 2-4-2v-4l4-2Z']
};
const illustratedQuestActivities = new Set(['fosse', 'expeditions', 'academie', 'arene', 'tour', 'campaign']);
function QuestGlyph({
  activity
}) {
  if (illustratedQuestActivities.has(activity)) return /*#__PURE__*/React.createElement(window.IllustratedMark, {
    name: activity,
    size: 44
  });
  return /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.4",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("path", {
    d: (questActivities[activity] || questActivities.team)[1]
  }));
}
function DesignQuests({
  st,
  disc,
  showDisc,
  etapeCrypto,
  finish,
  setFinish,
  loadDisc,
  claiming,
  claimingDisc,
  onClaim,
  onClaimDisc,
  reset,
  resetW,
  retry
}) {
  const {
    actions
  } = window.useFA();
  const [category, setCategory] = useState(null);
  const preview = !!window.FA_LOCAL_PREVIEW;
  const categories = [...(showDisc ? ['discovery'] : []), 'daily', 'weekly', ...(!showDisc && preview ? ['discovery'] : [])];
  const active = categories.includes(category) ? category : showDisc ? 'discovery' : 'daily';
  const catKey = {
    daily: 'Q_PREVIEW_DAILY',
    weekly: 'Q_PREVIEW_WEEKLY',
    discovery: 'Q_PREVIEW_DISCOVERY'
  };
  const description = {
    daily: 'Q_BOARD_DAY_DESC',
    weekly: 'Q_BOARD_WEEK_DESC',
    discovery: 'DISC_SUB'
  };
  const list = c => preview ? D.QUEST_PREVIEW[c] : c === 'discovery' ? disc?.steps || [] : c === 'weekly' ? st.data?.weekly?.quests || [] : st.data?.quests || [];
  const quests = list(active) || [],
    discovery = active === 'discovery',
    weekly = active === 'weekly';
  const seconds = Math.max(0, weekly ? resetW : reset);
  const resolved = q => q.claimed || q.skipped || q.done;
  const received = quests.filter(q => q.claimed || q.skipped).length;
  const claimable = quests.filter(q => q.done && !q.claimed && !q.skipped).length;
  const days = Math.floor(seconds / 86400),
    hours = Math.floor(seconds / 3600) % 24,
    minutes = Math.floor(seconds / 60) % 60;
  const countdown = days ? I.t('Q_BOARD_TIME_DAYS', days, hours) : I.t('Q_BOARD_TIME_HOURS', hours, String(minutes).padStart(2, '0'));
  const go = activity => activity === 'chat' ? window.dispatchEvent(new Event('fa:open-room')) : actions.setView(activity);
  return /*#__PURE__*/React.createElement("div", {
    className: "progress-quest-layout quest-command",
    "data-board": active
  }, /*#__PURE__*/React.createElement("aside", {
    className: "progress-quest-index"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "section-label"
  }, I.t('PG_OBJECTIVES')), /*#__PURE__*/React.createElement("div", {
    className: "quest-board-navigation"
  }, categories.map((c, i) => /*#__PURE__*/React.createElement("button", {
    type: "button",
    key: c,
    className: 'progress-quest-category ' + (active === c ? 'active' : ''),
    "aria-pressed": active === c,
    onClick: () => setCategory(c)
  }, /*#__PURE__*/React.createElement("span", {
    className: "quest-tab-glyph"
  }, /*#__PURE__*/React.createElement(window.IllustratedMark, {
    name: c,
    size: 26
  })), /*#__PURE__*/React.createElement("span", null, I.t(catKey[c])), list(c)?.length > 0 && /*#__PURE__*/React.createElement("small", null, list(c).filter(resolved).length, "/", list(c).length)))), !preview && st.data && /*#__PURE__*/React.createElement("div", {
    className: "quest-streak"
  }, /*#__PURE__*/React.createElement("span", null, I.t('Q_STREAK', st.data.streak)), /*#__PURE__*/React.createElement("small", null, I.t('Q_BOARD_STREAK_HELP', st.data.streak_period)))), /*#__PURE__*/React.createElement("section", {
    className: "progress-quest-main",
    "aria-labelledby": "quest-board-title"
  }, /*#__PURE__*/React.createElement("header", {
    className: "quest-board-mast"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
    className: "section-label"
  }, I.t(discovery ? 'Q_BOARD_PATH' : st.data?.rotation?.[active] ? 'Q_BOARD_ROTATION' : 'Q_BOARD_CONTRACTS')), /*#__PURE__*/React.createElement("h2", {
    id: "quest-board-title"
  }, I.t(catKey[active])), /*#__PURE__*/React.createElement("p", null, I.t(description[active]))), !discovery && st.data && /*#__PURE__*/React.createElement("div", {
    className: "quest-deadline"
  }, /*#__PURE__*/React.createElement("small", null, I.t('Q_BOARD_NEXT')), /*#__PURE__*/React.createElement("strong", null, countdown))), !preview && !discovery && st.loading && /*#__PURE__*/React.createElement("p", {
    role: "status",
    className: "quest-board-message"
  }, I.t('Q_LOADING')), !preview && !discovery && st.error && /*#__PURE__*/React.createElement("div", {
    className: "quest-board-message"
  }, /*#__PURE__*/React.createElement("p", {
    role: "status"
  }, I.t('Q_ERROR')), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "button button-quiet",
    onClick: retry
  }, I.t('ACADEMY_RETRY'))), quests.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "quest-board-totals"
  }, /*#__PURE__*/React.createElement("span", null, I.t('Q_BOARD_COLLECTED', received, quests.length)), claimable > 0 && /*#__PURE__*/React.createElement("strong", null, I.t('Q_BOARD_CLAIMABLE', claimable))), /*#__PURE__*/React.createElement("div", {
    className: "progress-quest-list"
  }, quests.map((q, i) => {
    const [activity, label] = questRoutes[q.id] || ['team', 'PG_OBJECTIVES'];
    const n = Number.isFinite(q.progress) ? Math.max(0, Math.min(q.target, q.progress)) : 0;
    const state = q.skipped ? 'skipped' : q.claimed ? 'claimed' : q.done ? 'ready' : 'open';
    const busy = (discovery ? claimingDisc : claiming) === q.id;
    return /*#__PURE__*/React.createElement("article", {
      key: q.id,
      className: "progress-quest-item",
      "data-state": state,
      "data-activity": activity
    }, /*#__PURE__*/React.createElement("div", {
      className: "progress-quest-summary"
    }, /*#__PURE__*/React.createElement("span", {
      className: "quest-card-glyph"
    }, /*#__PURE__*/React.createElement(QuestGlyph, {
      activity: activity
    })), /*#__PURE__*/React.createElement("div", {
      className: "progress-quest-title"
    }, /*#__PURE__*/React.createElement("div", {
      className: "quest-activity"
    }, /*#__PURE__*/React.createElement("span", null, I.t(questActivities[activity][0])), discovery && /*#__PURE__*/React.createElement("small", null, String(i + 1).padStart(2, '0'))), /*#__PURE__*/React.createElement("h3", null, I.t(q.target === 1 && I.T[label + '_ONE'] ? label + '_ONE' : label, q.target))), /*#__PURE__*/React.createElement("div", {
      className: "progress-quest-reward"
    }, /*#__PURE__*/React.createElement("b", null, "+", num(q.reward)), /*#__PURE__*/React.createElement("small", null, I.t('PG_LOCKED_FA')))), /*#__PURE__*/React.createElement("div", {
      className: "progress-quest-detail"
    }, /*#__PURE__*/React.createElement("div", {
      className: "quest-card-progress"
    }, /*#__PURE__*/React.createElement("span", null, I.t('PG_PROGRESS'), " ", /*#__PURE__*/React.createElement("b", null, num(n), " / ", num(q.target))), /*#__PURE__*/React.createElement("progress", {
      "aria-label": I.t('PG_PROGRESS'),
      value: n,
      max: q.target
    })), q.id === 'chat' && state === 'open' && /*#__PURE__*/React.createElement("p", {
      className: "quest-card-hint"
    }, I.t('Q_PREVIEW_CHAT_CONDITION')), /*#__PURE__*/React.createElement("div", {
      className: "quest-card-controls"
    }, q.claimed || q.skipped ? /*#__PURE__*/React.createElement("span", {
      className: "quest-card-seal"
    }, I.t(q.skipped ? 'DISC_SKIPPED' : discovery ? 'DISC_CLAIMED' : 'Q_CLAIMED')) : q.done ? /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "button button-primary",
      "data-guide": discovery ? 'quest-claim-' + q.id : undefined,
      disabled: preview || busy,
      onClick: () => discovery ? onClaimDisc(q.id) : onClaim(q.id)
    }, I.t(discovery ? 'DISC_CLAIM' : 'Q_CLAIM')) : /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "button button-quiet",
      onClick: () => go(activity)
    }, I.t('PG_TO_ACTIVITY'), " ", /*#__PURE__*/React.createElement("span", {
      "aria-hidden": "true"
    }, "\u2197")))));
  })), discovery && etapeCrypto && /*#__PURE__*/React.createElement("div", {
    className: "quest-discovery-finish"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "button button-primary",
    onClick: () => setFinish(true)
  }, I.t('DISC_FINISH_OPEN'))), preview && /*#__PURE__*/React.createElement("p", {
    className: "account-note"
  }, I.t('PG_QUEST_CLAIM_NOTE'))), disc?.txid_verified && /*#__PURE__*/React.createElement("section", {
    className: "card"
  }, /*#__PURE__*/React.createElement("button", {
    className: "btn block",
    onClick: () => setFinish(true)
  }, I.t("TR_TITLE"), " \u2197")), finish && /*#__PURE__*/React.createElement(window.DiscoveryFinish, {
    disc: disc,
    reload: loadDisc,
    onClose: () => setFinish(false)
  }));
}
function BoostModule({
  type,
  hero = false
}) {
  return /*#__PURE__*/React.createElement(window.IllustratedMark, {
    name: type,
    className: hero ? 'boost-module-art' : 'boost-module-icon',
    size: hero ? 148 : 36
  });
}
function DesignBoosts({
  items,
  buy,
  arm,
  buyingKey,
  togglingKey
}) {
  const {
      g
    } = window.useFA(),
    [key, setKey] = useState(items[0].key);
  const it = items.find(i => i.key === key),
    def = D.BOOSTS[key],
    remaining = g.boosts[key] || 0,
    armed = g.boostsArmed[key] === true;
  const needsProof = key === 'catalyst' && !g.onchainVerified,
    disabled = togglingKey !== null || remaining <= 0 && !armed || needsProof && !armed;
  return /*#__PURE__*/React.createElement("div", {
    className: "boost-console"
  }, /*#__PURE__*/React.createElement("aside", {
    className: "boost-catalog",
    "aria-label": I.t('PG_CATALOG')
  }, /*#__PURE__*/React.createElement("h2", {
    className: "section-label"
  }, I.t('PG_CATALOG')), /*#__PURE__*/React.createElement("div", {
    className: "boost-catalog-grid"
  }, items.map(b => /*#__PURE__*/React.createElement("button", {
    type: "button",
    key: b.key,
    "data-boost": b.key,
    className: "boost-choice",
    "aria-pressed": b.key === key,
    onClick: () => setKey(b.key)
  }, /*#__PURE__*/React.createElement(BoostModule, {
    type: b.key
  }), /*#__PURE__*/React.createElement("span", null, b.name))))), /*#__PURE__*/React.createElement("section", {
    className: "boost-workbench",
    "data-boost": key,
    "aria-labelledby": "boost-selected-title"
  }, /*#__PURE__*/React.createElement("header", {
    className: "boost-workbench-head"
  }, /*#__PURE__*/React.createElement("div", {
    className: "boost-module-stage"
  }, /*#__PURE__*/React.createElement(BoostModule, {
    type: key,
    hero: true
  })), /*#__PURE__*/React.createElement("div", {
    className: "boost-workbench-intro"
  }, /*#__PURE__*/React.createElement("span", {
    className: "section-label"
  }, I.t('PG_PACK')), /*#__PURE__*/React.createElement("h2", {
    id: "boost-selected-title"
  }, it.name), /*#__PURE__*/React.createElement("p", null, it.desc))), /*#__PURE__*/React.createElement("dl", {
    className: "boost-metrics"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("dt", null, I.t('PG_COST')), /*#__PURE__*/React.createElement("dd", null, /*#__PURE__*/React.createElement("img", {
    src: "assets/fa-badge.webp",
    alt: ""
  }), num(def.cost), " FA")), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("dt", null, I.t('BO_PACK_CHARGES')), /*#__PURE__*/React.createElement("dd", null, num(def.charges))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("dt", null, I.t('PG_AVAILABLE_CHARGES')), /*#__PURE__*/React.createElement("dd", null, window.FA_LOCAL_PREVIEW ? '—' : num(remaining)))), /*#__PURE__*/React.createElement("div", {
    className: "boost-actions"
  }, /*#__PURE__*/React.createElement(window.DesignDemoButton, {
    kind: "boost",
    item: key,
    operation: "purchase"
  }), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "button button-primary boost-buy",
    disabled: !!buyingKey,
    onClick: () => buy(key)
  }, buyingKey === key ? '…' : I.t('BO_BUY', def.cost))), /*#__PURE__*/React.createElement("div", {
    className: "boost-control"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", {
    id: "boost-activation-title"
  }, I.t('PG_ACTIVATION')), /*#__PURE__*/React.createElement("p", {
    id: "boost-activation-hint"
  }, I.t(needsProof ? 'BO_NEED_VERIFIED' : remaining <= 0 && !armed ? 'BO_EMPTY_HINT' : 'BO_ARM_HINT'))), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "boost-switch",
    role: "switch",
    "aria-labelledby": "boost-activation-title",
    "aria-describedby": "boost-activation-hint",
    "aria-checked": armed,
    disabled: disabled,
    onClick: () => arm(key)
  }, /*#__PURE__*/React.createElement("span", {
    className: "boost-switch-track",
    "aria-hidden": "true"
  }), /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }, I.t(armed ? 'BO_STATE_ARMED' : 'BO_STATE_OFF'))))));
}
function DesignIdentity() {
  const {
    g,
    actions
  } = window.useFA();
  const links = [["lien", "LINK_TITLE"], ["parrainage", "OP_REFERRAL_BTN"], ["options", "DA_SECURITY"]];
  const lpTier = g.lpTier === "G1" || g.lpTier === "G2" ? g.lpTier : null;
  const reduced = !!g.options?.reducedMotion || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const facts = [["PE_TITLE_TAB", g.playerTitle], ["OP_ORDINAL", g.ordinalName]];
  return /*#__PURE__*/React.createElement("section", {
    className: "card account-identity profile-dossier",
    "aria-labelledby": "profile-identity-title"
  }, /*#__PURE__*/React.createElement("header", {
    className: "profile-id-hero"
  }, /*#__PURE__*/React.createElement("div", {
    className: "profile-id-emblem account-identity-model",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("img", {
    className: "profile-emblem-fallback",
    src: "assets/lp-logo3d-badge.webp",
    alt: "",
    draggable: "false"
  }), !reduced && /*#__PURE__*/React.createElement(window.Emblem3D, null)), /*#__PURE__*/React.createElement("div", {
    className: "profile-id-heading"
  }, /*#__PURE__*/React.createElement("span", {
    className: "section-label"
  }, I.t("DA_IDENTITY")), /*#__PURE__*/React.createElement("h2", {
    id: "profile-identity-title"
  }, g.playerName || g.ordinalName || "—"), lpTier && /*#__PURE__*/React.createElement("div", {
    className: "profile-lp-chip",
    "data-tier": lpTier
  }, lpTier === "G1" && /*#__PURE__*/React.createElement(window.LpBadge, {
    tier: lpTier,
    fa: g.lpFa,
    size: 20,
    flat: true
  }), /*#__PURE__*/React.createElement("span", null, I.t(lpTier === "G2" ? "LP_TIER_G2" : "LP_TIER_G1")), Number(g.lpFa) > 0 && /*#__PURE__*/React.createElement("small", null, window.fmt(Number(g.lpFa)), " FA")))), /*#__PURE__*/React.createElement("dl", {
    className: "account-identity-stats profile-id-facts"
  }, facts.map(([key, value]) => /*#__PURE__*/React.createElement("div", {
    key: key,
    className: "profile-id-fact",
    "data-empty": !value
  }, /*#__PURE__*/React.createElement("dt", null, I.t(key)), /*#__PURE__*/React.createElement("dd", null, value || I.t("DA_PROFILE_UNSET"))))), /*#__PURE__*/React.createElement("nav", {
    className: "design-identity-links",
    "aria-label": I.t("DA_PROFILE_LINKS")
  }, links.map(([v, k]) => /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "button button-quiet",
    key: v,
    onClick: () => actions.setView(v)
  }, /*#__PURE__*/React.createElement("span", {
    className: "profile-link-icon",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/nav-icons/citadel/" + v + ".webp",
    alt: "",
    draggable: "false"
  })), /*#__PURE__*/React.createElement("span", {
    className: "profile-link-name"
  }, I.t(k)), /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.8",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("path", {
    d: "m9 6 6 6-6 6"
  }))))));
}
const marketItemTones = {
  ruby_shard: '#ef8588',
  sapphire_plate: '#88aeff',
  quartz_lens: '#dfdcce',
  amber_cell: '#ffcb78',
  cobalt_spring: '#79c2ff',
  onyx_membrane: '#9ac6c6',
  jade_circuit: '#89d9a4',
  prism_matrix: '#bf9bf8',
  fury_core: '#ff976e',
  guardian_core: '#ffd588',
  overclock_core: '#71cde4',
  regen_core: '#87d5a1',
  feedback_core: '#b4a0fb',
  last_stand_core: '#ee939d'
};
function DesignModels({
  kind = 'relic',
  pilot = false,
  collection = false
}) {
  const {
    actions
  } = window.useFA();
  const [selected, setSelected] = useState({});
  const core = kind === 'core';
  const original = core ? 'guardian_core' : 'ruby_shard';
  const baseKeys = core ? D.CORE_KEYS : D.RELIC_KEYS;
  const keys = pilot && !collection ? [original] : baseKeys;
  const key = keys.includes(selected[kind]) ? selected[kind] : keys[0];
  const dataKey = key;
  const tone = k => marketItemTones[k];
  const prefix = core ? 'CORE_' : 'RELIC_';
  const Viewer = core ? window.CoreViewer : window.RelicViewer;
  const Icon = core ? window.CoreIcon : window.RelicIcon;
  const name = k => I.t(prefix + k.toUpperCase());
  const cat = I.t(core ? 'MKT_TAB_CORES' : 'MKT_TAB_RELICS');
  const index = k => String(keys.indexOf(k) + 1).padStart(2, '0');
  const effect = core ? window.FA_CORE_UI.coreDesc({
    core_id: dataKey,
    rarity: 'Common'
  }, I.t) : I.t(prefix + dataKey.toUpperCase() + '_D');
  // React Bits is an optional presentation layer for the selected Prism Matrix only.
  const bits = !core && key === 'prism_matrix' ? window.FA_REACT_BITS : null;
  const ArtifactCopy = bits?.MarketDetail || 'div';
  const ArtifactTitle = bits?.MarketTitle || React.Fragment;
  return /*#__PURE__*/React.createElement("section", {
    className: 'market-archive' + (collection ? ' market-collection' : ''),
    "aria-labelledby": "market-catalogue",
    style: {
      '--specimen': tone(key)
    }
  }, /*#__PURE__*/React.createElement("header", {
    className: "market-archive-head"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h2", {
    id: "market-catalogue",
    tabIndex: -1
  }, I.t('DA_CATALOGUE')), /*#__PURE__*/React.createElement("p", null, I.t('DA_CATALOGUE_HINT'))), /*#__PURE__*/React.createElement("span", {
    className: "market-inventory-count"
  }, cat, " ", /*#__PURE__*/React.createElement("b", null, I.t('MKT_ARCHIVE_COUNT', keys.length)))), /*#__PURE__*/React.createElement("div", {
    className: "market-archive-body"
  }, (!pilot || collection) && /*#__PURE__*/React.createElement("div", {
    className: "market-specimen-tray",
    role: "group",
    "aria-label": cat
  }, keys.map(k => /*#__PURE__*/React.createElement("button", {
    key: k,
    type: "button",
    className: "market-specimen",
    style: {
      '--sample': tone(k)
    },
    "aria-pressed": k === key,
    "aria-controls": "market-specimen-sheet",
    onClick: () => setSelected(old => ({
      ...old,
      [kind]: k
    }))
  }, /*#__PURE__*/React.createElement("span", {
    className: "market-specimen-id",
    "aria-hidden": "true"
  }, index(k)), /*#__PURE__*/React.createElement("span", {
    className: "market-specimen-thumb",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement(Icon, {
    type: k,
    rarity: "Common",
    size: 58
  })), /*#__PURE__*/React.createElement("strong", null, name(k))))), /*#__PURE__*/React.createElement("div", {
    className: "market-artifact",
    id: "market-specimen-sheet"
  }, /*#__PURE__*/React.createElement("div", {
    className: "market-display",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("span", {
    className: "market-display-id"
  }, index(key), " / ", String(keys.length).padStart(2, '0')), /*#__PURE__*/React.createElement("span", {
    className: "market-display-cross"
  }, "+"), /*#__PURE__*/React.createElement("div", {
    className: "market-display-reticle"
  }), /*#__PURE__*/React.createElement("div", {
    className: "market-display-plinth"
  }), /*#__PURE__*/React.createElement("div", {
    className: "market-display-model"
  }, /*#__PURE__*/React.createElement(Viewer, {
    key: kind + key,
    type: key,
    rarity: "Common",
    size: 260
  }))), /*#__PURE__*/React.createElement(ArtifactCopy, {
    className: "market-artifact-copy"
  }, /*#__PURE__*/React.createElement("div", {
    className: "market-artifact-caption"
  }, /*#__PURE__*/React.createElement("span", null, I.t('DA_OBJECT_SHEET')), /*#__PURE__*/React.createElement("span", {
    className: "market-rarity-chip"
  }, window.rarityLabel('Common'))), /*#__PURE__*/React.createElement("div", {
    "aria-live": "polite",
    "aria-atomic": "true"
  }, /*#__PURE__*/React.createElement("h3", null, /*#__PURE__*/React.createElement(ArtifactTitle, null, name(key))), /*#__PURE__*/React.createElement("div", {
    className: "market-artifact-effect"
  }, /*#__PURE__*/React.createElement("span", null, I.t('MKT_ARCHIVE_EFFECT')), /*#__PURE__*/React.createElement("p", null, effect))), /*#__PURE__*/React.createElement("div", {
    className: "market-artifact-foot"
  }, /*#__PURE__*/React.createElement("small", null, I.t(pilot ? 'MKT_PILOT_ROTATE' : 'DA_OBJECT_HINT')), !pilot && /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "market-forge-link",
    onClick: () => actions.setView('forge')
  }, I.t('NAV_FORGE'), " ", /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }, "\u2192")))))));
}
Object.assign(window, {
  DesignQuests,
  DesignBoosts,
  DesignIdentity,
  DesignModels
});
function DesignTower({
  score,
  run,
  children
}) {
  const {
      g
    } = window.useFA(),
    [picked, setPicked] = useState(null);
  const TU = window.FA_TOUR_UI;
  const tiers = TU.tiersView(score?.best_floor, score?.claimed_tiers);
  const next = score ? TU.nextTier(score.best_floor) : null;
  const tier = tiers.find(t => t.floor === picked) || tiers.find(t => t.floor === next?.floor) || tiers.findLast(t => t.claimed) || tiers[0];
  const squad = (g.selected || []).map(id => (g.roster || []).find(b => b.id === id)).filter(Boolean);
  const claimed = tiers.filter(t => t.claimed).length;
  function status(t) {
    return !score ? 'TWR_REWARD_PREVIEW' : t.claimed ? 'TWR_REWARD_CLAIMED' : t.reached ? 'TWR_REWARD_REACHED' : 'TWR_REWARD_LOCKED';
  }
  return /*#__PURE__*/React.createElement("div", {
    className: "play-tower-layout tower-station"
  }, /*#__PURE__*/React.createElement("section", {
    className: "tower-ascent",
    "aria-labelledby": "tower-ascent-title"
  }, /*#__PURE__*/React.createElement("div", {
    className: "tower-ascent-head"
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/nav-icons/tour.png",
    alt: "",
    width: "52",
    height: "52"
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
    className: "tower-kicker"
  }, I.t('TOUR_TITLE')), /*#__PURE__*/React.createElement("h2", {
    id: "tower-ascent-title"
  }, I.t('TWR_ASCENT')))), /*#__PURE__*/React.createElement("div", {
    className: "play-tower-status tower-gauges"
  }, /*#__PURE__*/React.createElement(Fact, {
    label: "PLAY_CURRENT_FLOOR",
    value: run?.floor ?? '—'
  }), /*#__PURE__*/React.createElement(Fact, {
    label: "PLAY_BEST",
    value: score?.best_floor ?? '—'
  }), score && /*#__PURE__*/React.createElement(Fact, {
    label: "TWR_NEXT_TIER",
    value: next?.floor ?? '—'
  })), !run && (score || squad.length > 0) && /*#__PURE__*/React.createElement("div", {
    className: "play-tower-team"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "tower-kicker"
  }, I.t('PLAY_TOUR_TEAM')), /*#__PURE__*/React.createElement("div", {
    className: "play-tower-portraits"
  }, [0, 1, 2].map(j => {
    const b = squad[j];
    return /*#__PURE__*/React.createElement("div", {
      key: j,
      "data-empty": !b
    }, /*#__PURE__*/React.createElement("span", {
      "aria-hidden": "true"
    }, "0", j + 1), b ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("img", {
      src: window.NewInterface.entityArt(b),
      alt: ""
    }), /*#__PURE__*/React.createElement("strong", null, D.displayName(b))) : /*#__PURE__*/React.createElement("strong", null, I.t('TWR_SLOT_EMPTY')));
  }))), children || /*#__PURE__*/React.createElement("p", {
    className: "tower-unavailable"
  }, I.t('TOUR_LOGIN'))), /*#__PURE__*/React.createElement("section", {
    className: "tower-ladder",
    "aria-labelledby": "tower-ladder-title"
  }, /*#__PURE__*/React.createElement("header", {
    className: "tower-ladder-head"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
    className: "tower-kicker"
  }, I.t('TOUR_REWARDS')), /*#__PURE__*/React.createElement("h2", {
    id: "tower-ladder-title"
  }, I.t('TOUR_TIERS_TITLE'))), score && /*#__PURE__*/React.createElement("span", {
    className: "tower-count"
  }, I.t('TWR_CLAIM_COUNT', claimed, tiers.length))), /*#__PURE__*/React.createElement("div", {
    className: "play-tier-grid",
    role: "group",
    "aria-labelledby": "tower-ladder-title"
  }, tiers.map(t => /*#__PURE__*/React.createElement("button", {
    key: t.floor,
    type: "button",
    className: "play-tier",
    "aria-pressed": t.floor === tier.floor,
    "aria-label": I.t('TOUR_FLOOR', t.floor) + ' · ' + I.t(status(t)),
    "data-claimed": t.claimed,
    onClick: () => setPicked(t.floor)
  }, /*#__PURE__*/React.createElement("span", null, I.t('PLAY_FLOOR')), /*#__PURE__*/React.createElement("strong", null, t.floor), t.claimed && /*#__PURE__*/React.createElement("small", {
    "aria-hidden": "true"
  }, "\u2713")))), /*#__PURE__*/React.createElement("div", {
    className: "play-tier-detail",
    "aria-live": "polite"
  }, /*#__PURE__*/React.createElement("div", {
    className: "tower-reward-head"
  }, /*#__PURE__*/React.createElement("h3", null, I.t('TOUR_FLOOR', tier.floor)), /*#__PURE__*/React.createElement("span", {
    "data-claimed": tier.claimed
  }, I.t(status(tier)))), /*#__PURE__*/React.createElement("div", {
    className: "tower-reward-list"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", null, "FA"), /*#__PURE__*/React.createElement("strong", null, /*#__PURE__*/React.createElement(window.TokenIcon, {
    s: 18
  }), " ", num(tier.fa))), tier.silver > 0 && /*#__PURE__*/React.createElement(Fact, {
    label: "PLAY_TICKETS_SILVER",
    value: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(TicketIcon, {
      s: 23
    }), " ", tier.silver)
  }), tier.gold > 0 && /*#__PURE__*/React.createElement(Fact, {
    label: "PLAY_TICKETS_GOLD",
    value: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(TicketIcon, {
      kind: "gold",
      s: 23
    }), " ", tier.gold)
  }))), score && !g.onchainVerified && /*#__PURE__*/React.createElement("p", {
    className: "tower-wallet-note"
  }, I.t('TOUR_TIERS_LOCKED'))));
}
window.DesignTower = DesignTower;
})();
