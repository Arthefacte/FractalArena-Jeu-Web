/* Généré par tools/precompile.mjs depuis interface.jsx — NE PAS ÉDITER. */
(function () {
/* Présentation commune : les données et les actions restent celles de useFA. */
const {
  useEffect,
  useRef,
  useState
} = React;
const D = window.FA_DATA,
  I = window.FA_I18N;
const GROUPS = [['team', 'NAV_TEAM', ['team', 'perso', 'lien']], ['fosse', 'NI_PLAY', ['fosse', 'arene', 'tour', 'leaderboard']], ['campaign', 'NI_ADVENTURE', ['campaign', 'expeditions', 'quests']], ['forge', 'NAV_FORGE', ['forge', 'boosts']], ['market', 'NAV_MARKET', ['market']], ['wallet', 'NI_ACCOUNT', ['wallet', 'parrainage', 'options']]];
const titleKey = k => ({
  lien: 'LINK_TITLE',
  parrainage: 'OP_REFERRAL_BTN'
})[k] || 'NAV_' + k.toUpperCase();
function NewGroups() {
  const {
    g,
    actions
  } = window.useFA();
  return /*#__PURE__*/React.createElement("nav", {
    className: "ni-groups",
    "aria-label": I.t('NAV_MORE')
  }, GROUPS.map(([target, label, views]) => /*#__PURE__*/React.createElement("button", {
    type: "button",
    key: target,
    "aria-current": views.includes(g.view) ? 'page' : undefined,
    onClick: () => actions.setView(target)
  }, I.t(label))));
}
function NewFrame({
  children
}) {
  const {
    g
  } = window.useFA();
  const bg = ['perso', 'lien', 'parrainage'].includes(g.view) ? 'team' : g.view;
  useEffect(() => {
    document.body.dataset.view = g.view;
    document.title = I.t(titleKey(g.view)) + ' · Fractal Arena';
  }, [g.view, g.lang]);
  useEffect(() => {
    document.documentElement.dataset.reducedMotion = String(!!g.options.reducedMotion);
  }, [g.options.reducedMotion]);
  return /*#__PURE__*/React.createElement("main", {
    className: "ni-main",
    id: "main",
    tabIndex: "-1"
  }, /*#__PURE__*/React.createElement("div", {
    className: "ni-heading"
  }, /*#__PURE__*/React.createElement("picture", {
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("source", {
    media: "(max-width:600px)",
    srcSet: `assets/backgrounds/${bg}-mobile.webp`
  }), /*#__PURE__*/React.createElement("img", {
    src: `assets/backgrounds/${bg}-desktop.webp`,
    alt: ""
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "eyebrow"
  }, "FRACTAL ARENA"), /*#__PURE__*/React.createElement("h1", null, I.t(titleKey(g.view))))), children, g.view === 'forge' && /*#__PURE__*/React.createElement(ForgePreview, null), /*#__PURE__*/React.createElement("footer", {
    className: "ni-footer"
  }, /*#__PURE__*/React.createElement("span", null, "FRACTAL ARENA"), /*#__PURE__*/React.createElement("button", {
    className: "btn ghost sm",
    onClick: () => window.DesignOpening.start({
      lang: g.lang,
      reducedMotion: g.options.reducedMotion,
      onDone: () => {}
    })
  }, I.t('NI_OPENING'))));
}
const CUTOUT = {
  HASH: 'HashByte',
  MINING: 'Miner',
  BLOCK: 'Block',
  LEDGER: 'LEDGER',
  NETWORK: 'Network',
  GENESIS: 'Genesis'
};
const ORIGINAL_RANK_CUTOUTS = new Set(['hashbyte', 'miner', 'block', 'ledger', 'network', 'genesis'].flatMap(key => D.RANK_LIST.map(rank => `${key}-${rank}`)));
function entityName(b) {
  if (D.fusionArtKey(b)) return 'Fusion';
  if (CUTOUT[b?.type]) return CUTOUT[b.type];
  if (/^miner$/i.test(b?.image_key) || /miner/i.test(b?.name)) return 'Miner';
  return /hash/i.test(b?.name) ? 'HashByte' : null;
}
// Silhouettes pour les scènes ; les cartes conservent leur illustration complète.
function entityArt(b, hasOriginalRankCutout = key => ORIGINAL_RANK_CUTOUTS.has(key)) {
  const fusion = D.fusionArtKey(b);
  if (fusion) return `assets/entities/fusions/${fusion}-${D.RANK_LIST.includes(b.rank) ? b.rank : 'C'}.webp`;
  const name = entityName(b);
  const cutout = name === 'HashByte' ? 'hashbyte' : name === 'Miner' ? 'miner' : name?.toLowerCase();
  if (cutout) {
    const rank = D.RANK_LIST.includes(b?.rank) ? b.rank : 'C',
      key = `${cutout}-${rank}`;
    if (hasOriginalRankCutout(key)) return `assets/entities/original-ranks/${key}.webp`;
  }
  if (name === 'Miner') return 'assets/entities/miner-articulated/Miner.webp';
  return name ? `assets/entities/${name}.webp` : b ? D.artFor(b) : '';
}
function entityCardArt(b) {
  return D.artFor(b) || entityArt(b);
}
// BEGIN COMBAT SOLES (node tools/calibrate-combat-ground.cjs)
const COMBAT_SOLES = {
  "assets/entities/Block.webp": 99.92,
  "assets/entities/Genesis.webp": 99.92,
  "assets/entities/HashByte.webp": 94.23,
  "assets/entities/LEDGER.webp": 96.08,
  "assets/entities/Miner.webp": 98.38,
  "assets/entities/Network.webp": 99.92,
  "assets/entities/fusions/block-genesis-A.webp": 96.69,
  "assets/entities/fusions/block-genesis-B.webp": 96.69,
  "assets/entities/fusions/block-genesis-C.webp": 96.85,
  "assets/entities/fusions/block-genesis-S.webp": 96.69,
  "assets/entities/fusions/block-hbit-A.webp": 96.69,
  "assets/entities/fusions/block-hbit-B.webp": 96.69,
  "assets/entities/fusions/block-hbit-C.webp": 96.69,
  "assets/entities/fusions/block-hbit-S.webp": 96.85,
  "assets/entities/fusions/block-ledger-A.webp": 96.69,
  "assets/entities/fusions/block-ledger-B.webp": 96.85,
  "assets/entities/fusions/block-ledger-C.webp": 96.69,
  "assets/entities/fusions/block-ledger-S.webp": 96.69,
  "assets/entities/fusions/block-miner-A.webp": 96.85,
  "assets/entities/fusions/block-miner-B.webp": 96.85,
  "assets/entities/fusions/block-miner-C.webp": 96.85,
  "assets/entities/fusions/block-miner-S.webp": 96.85,
  "assets/entities/fusions/block-network-A.webp": 96.69,
  "assets/entities/fusions/block-network-B.webp": 96.69,
  "assets/entities/fusions/block-network-C.webp": 96.85,
  "assets/entities/fusions/block-network-S.webp": 96.85,
  "assets/entities/fusions/genesis-block-A.webp": 96.85,
  "assets/entities/fusions/genesis-block-B.webp": 96.69,
  "assets/entities/fusions/genesis-block-C.webp": 96.85,
  "assets/entities/fusions/genesis-block-S.webp": 96.69,
  "assets/entities/fusions/genesis-hbit-A.webp": 96.85,
  "assets/entities/fusions/genesis-hbit-B.webp": 96.85,
  "assets/entities/fusions/genesis-hbit-C.webp": 96.69,
  "assets/entities/fusions/genesis-hbit-S.webp": 96.69,
  "assets/entities/fusions/genesis-ledger-A.webp": 96.85,
  "assets/entities/fusions/genesis-ledger-B.webp": 96.85,
  "assets/entities/fusions/genesis-ledger-C.webp": 96.85,
  "assets/entities/fusions/genesis-ledger-S.webp": 96.69,
  "assets/entities/fusions/genesis-miner-A.webp": 96.85,
  "assets/entities/fusions/genesis-miner-B.webp": 96.69,
  "assets/entities/fusions/genesis-miner-C.webp": 96.85,
  "assets/entities/fusions/genesis-miner-S.webp": 96.69,
  "assets/entities/fusions/genesis-network-A.webp": 96.69,
  "assets/entities/fusions/genesis-network-B.webp": 96.85,
  "assets/entities/fusions/genesis-network-C.webp": 96.85,
  "assets/entities/fusions/genesis-network-S.webp": 96.69,
  "assets/entities/fusions/hbit-block-A.webp": 96.69,
  "assets/entities/fusions/hbit-block-B.webp": 96.69,
  "assets/entities/fusions/hbit-block-C.webp": 96.69,
  "assets/entities/fusions/hbit-block-S.webp": 96.38,
  "assets/entities/fusions/hbit-genesis-A.webp": 96.85,
  "assets/entities/fusions/hbit-genesis-B.webp": 96.85,
  "assets/entities/fusions/hbit-genesis-C.webp": 96.69,
  "assets/entities/fusions/hbit-genesis-S.webp": 96.69,
  "assets/entities/fusions/hbit-ledger-A.webp": 96.69,
  "assets/entities/fusions/hbit-ledger-B.webp": 96.69,
  "assets/entities/fusions/hbit-ledger-C.webp": 96.69,
  "assets/entities/fusions/hbit-ledger-S.webp": 96.69,
  "assets/entities/fusions/hbit-miner-A.webp": 96.69,
  "assets/entities/fusions/hbit-miner-B.webp": 96.69,
  "assets/entities/fusions/hbit-miner-C.webp": 96.69,
  "assets/entities/fusions/hbit-miner-S.webp": 96.69,
  "assets/entities/fusions/hbit-network-A.webp": 96.69,
  "assets/entities/fusions/hbit-network-B.webp": 96.69,
  "assets/entities/fusions/hbit-network-C.webp": 96.85,
  "assets/entities/fusions/hbit-network-S.webp": 96.85,
  "assets/entities/fusions/ledger-block-A.webp": 95.77,
  "assets/entities/fusions/ledger-block-B.webp": 95.31,
  "assets/entities/fusions/ledger-block-C.webp": 93.62,
  "assets/entities/fusions/ledger-block-S.webp": 95.92,
  "assets/entities/fusions/ledger-genesis-A.webp": 95.46,
  "assets/entities/fusions/ledger-genesis-B.webp": 95.31,
  "assets/entities/fusions/ledger-genesis-C.webp": 95,
  "assets/entities/fusions/ledger-genesis-S.webp": 94.69,
  "assets/entities/fusions/ledger-hbit-A.webp": 94.23,
  "assets/entities/fusions/ledger-hbit-B.webp": 95.62,
  "assets/entities/fusions/ledger-hbit-C.webp": 94.38,
  "assets/entities/fusions/ledger-hbit-S.webp": 95,
  "assets/entities/fusions/ledger-miner-A.webp": 93.92,
  "assets/entities/fusions/ledger-miner-B.webp": 93.62,
  "assets/entities/fusions/ledger-miner-C.webp": 94.54,
  "assets/entities/fusions/ledger-miner-S.webp": 94.85,
  "assets/entities/fusions/ledger-network-A.webp": 94.38,
  "assets/entities/fusions/ledger-network-B.webp": 93.62,
  "assets/entities/fusions/ledger-network-C.webp": 95.77,
  "assets/entities/fusions/ledger-network-S.webp": 95.62,
  "assets/entities/fusions/miner-block-A.webp": 96.69,
  "assets/entities/fusions/miner-block-B.webp": 96.69,
  "assets/entities/fusions/miner-block-C.webp": 96.69,
  "assets/entities/fusions/miner-block-S.webp": 96.69,
  "assets/entities/fusions/miner-genesis-A.webp": 96.85,
  "assets/entities/fusions/miner-genesis-B.webp": 96.85,
  "assets/entities/fusions/miner-genesis-C.webp": 96.69,
  "assets/entities/fusions/miner-genesis-S.webp": 96.85,
  "assets/entities/fusions/miner-hbit-A.webp": 96.85,
  "assets/entities/fusions/miner-hbit-B.webp": 96.69,
  "assets/entities/fusions/miner-hbit-C.webp": 96.69,
  "assets/entities/fusions/miner-hbit-S.webp": 96.69,
  "assets/entities/fusions/miner-ledger-A.webp": 96.69,
  "assets/entities/fusions/miner-ledger-B.webp": 96.85,
  "assets/entities/fusions/miner-ledger-C.webp": 96.69,
  "assets/entities/fusions/miner-ledger-S.webp": 96.69,
  "assets/entities/fusions/miner-network-A.webp": 96.69,
  "assets/entities/fusions/miner-network-B.webp": 96.85,
  "assets/entities/fusions/miner-network-C.webp": 96.69,
  "assets/entities/fusions/miner-network-S.webp": 96.69,
  "assets/entities/fusions/network-block-A.webp": 96.69,
  "assets/entities/fusions/network-block-B.webp": 96.69,
  "assets/entities/fusions/network-block-C.webp": 96.69,
  "assets/entities/fusions/network-block-S.webp": 96.69,
  "assets/entities/fusions/network-genesis-A.webp": 96.69,
  "assets/entities/fusions/network-genesis-B.webp": 96.69,
  "assets/entities/fusions/network-genesis-C.webp": 96.85,
  "assets/entities/fusions/network-genesis-S.webp": 96.85,
  "assets/entities/fusions/network-hbit-A.webp": 96.69,
  "assets/entities/fusions/network-hbit-B.webp": 96.69,
  "assets/entities/fusions/network-hbit-C.webp": 96.69,
  "assets/entities/fusions/network-hbit-S.webp": 96.69,
  "assets/entities/fusions/network-ledger-A.webp": 96.69,
  "assets/entities/fusions/network-ledger-B.webp": 96.69,
  "assets/entities/fusions/network-ledger-C.webp": 96.69,
  "assets/entities/fusions/network-ledger-S.webp": 96.69,
  "assets/entities/fusions/network-miner-A.webp": 96.69,
  "assets/entities/fusions/network-miner-B.webp": 96.85,
  "assets/entities/fusions/network-miner-C.webp": 96.69,
  "assets/entities/fusions/network-miner-S.webp": 96.85,
  "assets/entities/miner-articulated/Miner.webp": 97.46,
  "assets/entities/original-ranks/block-A.webp": 96.69,
  "assets/entities/original-ranks/block-B.webp": 96.85,
  "assets/entities/original-ranks/block-C.webp": 96.69,
  "assets/entities/original-ranks/block-S.webp": 96.85,
  "assets/entities/original-ranks/genesis-A.webp": 96.85,
  "assets/entities/original-ranks/genesis-B.webp": 96.69,
  "assets/entities/original-ranks/genesis-C.webp": 96.69,
  "assets/entities/original-ranks/genesis-S.webp": 96.69,
  "assets/entities/original-ranks/hashbyte-A.webp": 96.69,
  "assets/entities/original-ranks/hashbyte-B.webp": 96.69,
  "assets/entities/original-ranks/hashbyte-C.webp": 96.85,
  "assets/entities/original-ranks/hashbyte-S.webp": 96.69,
  "assets/entities/original-ranks/ledger-A.webp": 95,
  "assets/entities/original-ranks/ledger-B.webp": 94.85,
  "assets/entities/original-ranks/ledger-C.webp": 94.23,
  "assets/entities/original-ranks/ledger-S.webp": 95.31,
  "assets/entities/original-ranks/miner-A.webp": 96.85,
  "assets/entities/original-ranks/miner-B.webp": 96.85,
  "assets/entities/original-ranks/miner-C.webp": 96.69,
  "assets/entities/original-ranks/miner-S.webp": 96.69,
  "assets/entities/original-ranks/network-A.webp": 96.69,
  "assets/entities/original-ranks/network-B.webp": 96.69,
  "assets/entities/original-ranks/network-C.webp": 96.69,
  "assets/entities/original-ranks/network-S.webp": 96.69
};
// END COMBAT SOLES
function TeamStage() {
  const {
    g
  } = window.useFA();
  const [paused, setPaused] = useState(false),
    [flat, setFlat] = useState(false);
  useEffect(() => {
    import(new URL('assets/25d/equipe-relief.js?v=' + window.FA_ASSET_V, document.baseURI).href).catch(() => {});
  }, []);
  return /*#__PURE__*/React.createElement("section", {
    className: "ni-team team25",
    "data-paused": paused || g.options.reducedMotion ? 'true' : 'false',
    "data-flat": flat ? 'true' : 'false',
    "data-amount": "0.72"
  }, /*#__PURE__*/React.createElement("div", {
    className: "ni-stage-head"
  }, /*#__PURE__*/React.createElement("span", {
    className: "eyebrow"
  }, I.t('NI_TRIO')), /*#__PURE__*/React.createElement("div", {
    className: "flex gap8"
  }, /*#__PURE__*/React.createElement("button", {
    className: "btn ghost sm",
    "aria-pressed": paused,
    onClick: () => setPaused(!paused)
  }, I.t(paused ? 'NI_RESUME' : 'NI_PAUSE')), /*#__PURE__*/React.createElement("button", {
    className: "btn ghost sm",
    "aria-pressed": flat,
    onClick: () => setFlat(!flat)
  }, I.t(flat ? 'NI_MOTION' : 'NI_FIXED')))), /*#__PURE__*/React.createElement("div", {
    className: "team-stage ni-trio"
  }, [0, 1, 2].map(i => {
    const b = g.roster.find(b => b.id === g.selected[i]);
    return /*#__PURE__*/React.createElement("div", {
      className: "ni-stage-member",
      key: b?.id || i
    }, /*#__PURE__*/React.createElement("div", {
      className: "stage-slot"
    }, /*#__PURE__*/React.createElement("span", {
      className: "ni-plinth"
    }), b ? /*#__PURE__*/React.createElement("img", {
      className: "stage-entity",
      src: entityArt(b),
      alt: D.displayName(b),
      draggable: "false"
    }) : /*#__PURE__*/React.createElement("span", {
      className: "ni-empty-slot"
    }, "+")), /*#__PURE__*/React.createElement("div", {
      className: "ni-stage-name"
    }, b ? D.displayName(b) : '—'), /*#__PURE__*/React.createElement("small", {
      className: "muted"
    }, b ? I.t(b.rarity) + ' · ' + b.level : ''));
  })));
}
// Un seul placement pour la Fosse, l'Arène, la Tour et les défis PvE.
// Les cartes sous le plateau gardent les statistiques et les affinités du mode.
function CombatTelemetry({
  side,
  team,
  cards,
  live,
  label
}) {
  return /*#__PURE__*/React.createElement("section", {
    className: 'cit-faction ' + side,
    "aria-label": label
  }, /*#__PURE__*/React.createElement("div", {
    className: "cit-faction-heading"
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    className: "cit-side-glyph"
  }, side === 'p1' ? '◆' : '◇'), label), /*#__PURE__*/React.createElement("div", {
    className: 'ni-roster ' + side
  }, React.Children.map(cards, (card, i) => {
    const unit = team[i],
      isDown = live?.[i]?.alive === false;
    return /*#__PURE__*/React.createElement("div", {
      className: "cit-unit-plate",
      "data-ko": isDown,
      "data-empty": !unit
    }, /*#__PURE__*/React.createElement("div", {
      className: "cit-unit-sigil",
      "aria-hidden": "true"
    }, unit && /*#__PURE__*/React.createElement("img", {
      src: entityArt(unit),
      alt: "",
      draggable: "false"
    }), /*#__PURE__*/React.createElement("b", null, '0' + (i + 1)), isDown && /*#__PURE__*/React.createElement("span", null, "K.O.")), card);
  })));
}
const TELEMETRY_STATS = [['atk', 'MUT_STAT_ATK', 'M17 3h4v4L10 18l-4-4L17 3ZM4 16l4 4m-2-2-3 3'], ['def', 'MUT_STAT_DEF', 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3Z'], ['spd', 'MUT_STAT_SPD', 'm13 2-8 12h6l-1 8 9-12h-6l1-8Z'], ['mag', 'MUT_STAT_MAG', 'M12 2l2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8L12 2Z']];
function TelemetryReadout({
  side,
  label,
  team,
  metaStats,
  scales
}) {
  return /*#__PURE__*/React.createElement("section", {
    className: 'cit-faction cit-readout ' + side,
    "aria-label": label
  }, /*#__PURE__*/React.createElement("table", {
    "aria-label": I.t('NI_DETAILS') + ' · ' + label
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("td", null, label), [0, 1, 2].map(i => /*#__PURE__*/React.createElement("th", {
    scope: "col",
    key: i,
    title: team[i] && (metaStats ? team[i].name : D.displayName(team[i]))
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }, '0' + (i + 1)), /*#__PURE__*/React.createElement("span", {
    className: "cit-stat-sr"
  }, team[i] ? metaStats ? team[i].name : D.displayName(team[i]) : '0' + (i + 1)))))), /*#__PURE__*/React.createElement("tbody", null, TELEMETRY_STATS.map(([key, labelKey, icon]) => /*#__PURE__*/React.createElement("tr", {
    key: key
  }, /*#__PURE__*/React.createElement("th", {
    scope: "row"
  }, /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.6",
    strokeLinejoin: "round",
    strokeLinecap: "round",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("path", {
    d: icon
  })), I.t(labelKey)), [0, 1, 2].map(i => {
    const unit = team[i],
      raw = unit && (metaStats ? unit[key] : D.eff(unit, key));
    const value = raw != null && scales ? Math.round(raw * (scales[i] || 1)) : raw;
    return /*#__PURE__*/React.createElement("td", {
      key: i,
      title: value == null ? undefined : String(value)
    }, value == null ? '—' : D.fmtStat(value));
  }))))));
}
function CombatStage({
  mode = 'fosse',
  p1 = [],
  p2 = [],
  live1,
  live2,
  refs1,
  refs2,
  boardRef,
  cards1,
  cards2,
  playerName,
  opponentName,
  metaStats = false,
  scales2
}) {
  const {
    g,
    citadelle
  } = window.useFA();
  const [details, setDetails] = useState(false);
  const ownLabel = playerName || g.playerName || I.t('NI_TRIO'),
    enemyLabel = opponentName || I.t(mode === 'fosse' ? 'AR_VERSUS' : 'CAMP_VS');
  const hasEnemy = !window.FA_LOCAL_CONNECTED && mode !== 'campaign' || p2.some(Boolean);
  const platformMode = {
    arene: 'arene',
    tour: 'tour',
    campaign: 'tour'
  }[mode];
  const platform = platformMode ? `assets/combat-platforms/${platformMode}-platform-v1.webp` : null;
  useEffect(() => {
    import(new URL('assets/25d/equipe-relief.js?v=' + window.FA_ASSET_V, document.baseURI).href).catch(() => {});
  }, []);
  useEffect(() => {
    window.FA_COMBAT_VISUALS?.prepare();
    return () => window.FA_COMBAT_VISUALS?.stop(boardRef?.current);
  }, []);
  return /*#__PURE__*/React.createElement("section", {
    className: "ni-combat",
    "data-mode": mode,
    "data-amount": mode === "fosse" ? "0.9" : undefined,
    "data-paused": g.options.reducedMotion ? 'true' : 'false'
  }, /*#__PURE__*/React.createElement("div", {
    className: "ni-battlefield",
    ref: boardRef,
    style: {
      '--arena': `url('assets/backgrounds/${mode === 'fosse' ? 'training-room-v1' : mode + '-desktop'}.webp')`
    }
  }, platform && /*#__PURE__*/React.createElement("img", {
    className: "ni-combat-platform",
    src: platform,
    alt: "",
    "aria-hidden": "true",
    draggable: "false"
  }), /*#__PURE__*/React.createElement("div", {
    className: "ni-battle-labels"
  }, /*#__PURE__*/React.createElement("span", null, playerName || g.playerName || I.t('AR_YOU')), /*#__PURE__*/React.createElement("span", null, playerName && opponentName ? opponentName : I.t(mode === 'campaign' ? 'CAMP_VS' : 'AR_VERSUS'))), [['p1', p1, live1, refs1], ['p2', p2, live2, refs2]].map(([side, team, live, refs]) => [0, 1, 2].map(i => {
    const b = team[i],
      name = entityName(b),
      art = b ? entityArt(b) : '',
      sole = COMBAT_SOLES[art];
    return /*#__PURE__*/React.createElement("div", {
      key: side + i,
      className: 'ni-fighter ni-pos-' + i + ' ' + side + (live?.[i]?.alive === false ? ' ni-ko' : ''),
      "data-entity": name,
      style: sole != null ? {
        '--ni-sprite-sole': sole + '%'
      } : undefined
    }, b && /*#__PURE__*/React.createElement("div", {
      className: "ni-contact",
      "aria-hidden": "true"
    }), /*#__PURE__*/React.createElement("div", {
      className: "duel-motion",
      ref: el => {
        if (refs) refs.current[i] = el;
      }
    }, b && /*#__PURE__*/React.createElement("img", {
      className: "ni-fighter-art",
      src: art,
      alt: b.name || D.displayName(b),
      draggable: "false"
    })));
  }))), citadelle || window.FA_LOCAL_CONNECTED ? /*#__PURE__*/React.createElement("div", {
    className: "ni-combat-rosters cit-combat-hud"
  }, /*#__PURE__*/React.createElement("div", {
    className: "cit-hud-tools"
  }, /*#__PURE__*/React.createElement("div", {
    className: "cit-hud-label"
  }, /*#__PURE__*/React.createElement("i", {
    "aria-hidden": "true"
  }), I.t('NI_CIT_TELEMETRY')), /*#__PURE__*/React.createElement("div", {
    className: "ni-stat-toggle flex gap8"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn ghost sm",
    "aria-expanded": details,
    onClick: () => setDetails(!details)
  }, I.t('NI_DETAILS'), " ", /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }, details ? '−' : '+')))), /*#__PURE__*/React.createElement("div", {
    className: "cit-matchup"
  }, /*#__PURE__*/React.createElement(CombatTelemetry, {
    side: "p1",
    team: p1,
    live: live1,
    cards: cards1,
    label: ownLabel
  }), /*#__PURE__*/React.createElement("span", {
    className: "cit-versus",
    "aria-hidden": "true"
  }, "VS"), !hasEnemy ? /*#__PURE__*/React.createElement("p", {
    className: "camp-enemy-pending"
  }, I.t('CAMP_ENEMY_PENDING')) : /*#__PURE__*/React.createElement(CombatTelemetry, {
    side: "p2",
    team: p2,
    live: live2,
    cards: cards2,
    label: enemyLabel
  })), details && /*#__PURE__*/React.createElement("div", {
    className: "cit-matchup cit-stat-drawer"
  }, /*#__PURE__*/React.createElement(TelemetryReadout, {
    side: "p1",
    label: ownLabel,
    team: p1,
    metaStats: metaStats
  }), hasEnemy && /*#__PURE__*/React.createElement(TelemetryReadout, {
    side: "p2",
    label: enemyLabel,
    team: p2,
    metaStats: metaStats,
    scales: scales2
  }))) : /*#__PURE__*/React.createElement("div", {
    className: 'ni-combat-rosters ni-roster-panel' + (details ? ' ni-details' : '')
  }, /*#__PURE__*/React.createElement("div", {
    className: "ni-roster-toolbar"
  }, /*#__PURE__*/React.createElement("strong", null, I.t('NI_CIT_TELEMETRY')), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn ghost sm ni-roster-toggle",
    "aria-expanded": details,
    onClick: () => setDetails(!details)
  }, I.t('NI_DETAILS'), " ", /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }, details ? '−' : '+'))), /*#__PURE__*/React.createElement("section", {
    className: "ni-roster-side p1",
    "aria-label": ownLabel
  }, /*#__PURE__*/React.createElement("h3", {
    title: ownLabel
  }, ownLabel), /*#__PURE__*/React.createElement("div", {
    className: "ni-roster p1"
  }, cards1)), /*#__PURE__*/React.createElement("section", {
    className: "ni-roster-side p2",
    "aria-label": enemyLabel
  }, /*#__PURE__*/React.createElement("h3", {
    title: enemyLabel
  }, enemyLabel), mode === 'campaign' && !p2.some(Boolean) ? /*#__PURE__*/React.createElement("p", {
    className: "camp-enemy-pending"
  }, I.t('CAMP_ENEMY_PENDING')) : /*#__PURE__*/React.createElement("div", {
    className: "ni-roster p2"
  }, cards2))));
}
function ForgePreview() {
  const {
    g
  } = window.useFA();
  const [kind, setKind] = useState('entity');
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[c]);
  function open(operation) {
    const UI = {
      t: (...args) => I.t(...args),
      esc: escape,
      asset: p => window.FA_ASSET_URL(p),
      icon: n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path d="${n === 'close' ? 'm6 6 12 12M6 18 18 6' : 'M4 12h16m-6-6 6 6-6 6'}"/></svg>`,
      entityImage: (type, cls = '') => `<img class="${escape(cls)}" src="${entityArt({
        type
      })}" alt="${escape(D.TYPE_LABEL[type])}" loading="lazy">`
    };
    window.DesignDemo.open({
      kind,
      operation
    }, {
      lang: g.lang,
      reducedMotion: g.options.reducedMotion
    }, UI);
  }
  return /*#__PURE__*/React.createElement("section", {
    className: "ni-preview-tools"
  }, /*#__PURE__*/React.createElement("h2", null, I.t('DEMO_HUB')), /*#__PURE__*/React.createElement("p", null, I.t('DEMO_HUB_BODY')), /*#__PURE__*/React.createElement("div", {
    className: "flex gap8 wrap",
    style: {
      marginBottom: 12
    }
  }, ['entity', 'relic', 'core', 'boost'].map(k => /*#__PURE__*/React.createElement("button", {
    className: 'btn' + (k === kind ? ' btn-elec' : ''),
    key: k,
    "aria-pressed": k === kind,
    onClick: () => setKind(k)
  }, I.t('DEMO_' + k.toUpperCase())))), /*#__PURE__*/React.createElement("div", {
    className: "flex gap8 wrap"
  }, (kind === 'boost' ? ['purchase'] : kind === 'entity' ? ['invoke', 'fusion', 'reroll'] : ['invoke', 'fusion', 'disenchant', 'purchase']).map(op => /*#__PURE__*/React.createElement("button", {
    className: "btn",
    key: op,
    onClick: () => open(op)
  }, I.t('DEMO_' + op.toUpperCase())))));
}
function PreviewTools() {
  const {
    g,
    actions
  } = window.useFA();
  const [duel] = useState(() => {
    if (!window.FA_LOCAL_PREVIEW || g.view !== 'arene' || new URLSearchParams(location.search).get('duel') !== '1') return null;
    const profile = (id, name, entities) => ({
      id,
      name,
      team: entities.map((entity, i) => ({
        ...D.mintBeast(entity + '-1', 'Common', i + 1, 'C'),
        id: 'local-duel-' + id + '-' + i
      }))
    });
    return {
      player: profile('kobalt', 'Kobalt', ['HashByte', 'Block', 'Ledger']),
      rival: profile('vanta', 'Vanta', ['Miner', 'Network', 'Genesis'])
    };
  });
  const playerName = duel?.player.name;
  const opponentName = duel?.rival.name || I.t('NI_TRIAL_OPPONENT_NAME');
  const duelTitle = duel ? I.t('NI_DUEL_MATCH', playerName, opponentName) : null;
  const enemyPosture = duel ? 'rempart' : 'equilibre';
  const [battle, setBattle] = useState(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [opponent, setOpponent] = useState(0);
  const [posture, setPosture] = useState(duel ? 'assaut' : g.options?.posture || 'equilibre');
  const alive = useRef(true),
    board = useRef(null);
  useEffect(() => () => {
    alive.current = false;
  }, []);
  const mode = ['arene', 'tour', 'campaign'].includes(g.view) ? g.view : 'fosse';
  const left = duel?.player.team || g.selected.map(id => g.roster.find(b => b.id === id)).filter(Boolean).slice(0, 3);
  const pool = g.roster.filter(b => !g.selected.includes(b.id));
  const stride = Math.max(1, Math.floor(pool.length / 3));
  const right = duel?.rival.team || (pool.length >= 3 ? [0, 1, 2].map(i => pool[(opponent + i * stride) % pool.length]) : []);
  async function start() {
    if (busy || left.length !== 3 || right.length !== 3) return;
    setBusy(true);
    setError('');
    try {
      await Promise.all([import(new URL('preview-combat-engine.js?v=' + window.FA_ASSET_V, document.baseURI).href), window.FA_COMBAT_VISUALS.prepare()]);
      if (!alive.current) return;
      const opts = mode === 'fosse' ? undefined : {
        formation: true,
        posture,
        posture2: enemyPosture,
        defenderEdge: mode === 'arene',
        enemySynergies: mode === 'arene'
      };
      const result = window.FA_PREVIEW_ENGINE.runBattle(left, right, opts);
      setBattle({
        ...result,
        p1Team: left,
        p2Team: right,
        posture: opts?.posture
      });
    } catch (e) {
      if (alive.current) setError(I.t('NI_TRIAL_ERROR'));
    } finally {
      if (alive.current) setBusy(false);
    }
  }
  return /*#__PURE__*/React.createElement("section", {
    className: "ni-preview-tools ni-combat-trial",
    "aria-label": duelTitle || I.t('NI_TRIAL_TITLE')
  }, /*#__PURE__*/React.createElement("h2", null, duelTitle || I.t('NI_TRIAL_TITLE')), /*#__PURE__*/React.createElement("p", null, I.t(duel ? 'NI_DUEL_BODY' : 'NI_TRIAL_BODY')), !battle && mode !== 'fosse' && /*#__PURE__*/React.createElement(window.PostureSelect, {
    value: posture,
    onChange: setPosture,
    disabled: busy
  }), /*#__PURE__*/React.createElement("div", {
    className: "flex gap8 wrap",
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement("button", {
    className: "button button-primary",
    "data-fa": "preview-combat-start",
    disabled: busy || left.length !== 3 || right.length !== 3,
    onClick: start
  }, I.t(busy ? 'NI_TRIAL_LOADING' : 'NI_TRIAL_START')), !duel && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("button", {
    className: "button button-quiet",
    disabled: busy,
    onClick: () => actions.setView('team')
  }, I.t('NI_TRIAL_TEAM')), /*#__PURE__*/React.createElement("button", {
    className: "button button-quiet",
    disabled: busy || pool.length <= 3,
    onClick: () => setOpponent(n => n + 1)
  }, I.t('NI_TRIAL_OPPONENT')))), left.length !== 3 && /*#__PURE__*/React.createElement("p", {
    role: "status"
  }, I.t('NI_TRIAL_NEED_TEAM')), error && /*#__PURE__*/React.createElement("p", {
    role: "alert"
  }, error), battle ? /*#__PURE__*/React.createElement(window.AreneBattle, {
    preview: true,
    mode: mode,
    events: battle.events,
    p1Team: battle.p1Team,
    p2Team: battle.p2Team,
    won: battle.winner === 'p1',
    p1Posture: battle.posture,
    p2Posture: mode === 'fosse' ? null : enemyPosture,
    playerName: playerName,
    duelTitle: duelTitle,
    opponentName: opponentName,
    onClose: () => setBattle(null)
  }) : /*#__PURE__*/React.createElement(CombatStage, {
    mode: mode,
    playerName: playerName,
    opponentName: opponentName,
    p1: left,
    p2: right,
    boardRef: board,
    cards1: left.map(b => /*#__PURE__*/React.createElement(window.AB_Unit, {
      key: b.id,
      beast: b,
      oppTypes: right.map(x => x.type)
    })),
    cards2: right.map(b => /*#__PURE__*/React.createElement(window.AB_Unit, {
      key: b.id,
      beast: b,
      oppTypes: left.map(x => x.type)
    }))
  }));
}
function NewOpening({
  onEnter
}) {
  const {
    g
  } = window.useFA();
  useEffect(() => window.DesignOpening.start({
    lang: g.lang,
    reducedMotion: g.options.reducedMotion,
    onDone: onEnter
  }), []);
  return /*#__PURE__*/React.createElement("div", {
    "data-fa-opening-pending": "true"
  });
}
window.NewInterface = {
  GROUPS,
  titleKey,
  entityArt,
  entityCardArt,
  entityName
};
Object.assign(window, {
  NewGroups,
  NewFrame,
  TeamStage,
  CombatStage,
  NewOpening,
  PreviewTools
});
})();
