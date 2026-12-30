/* Généré par tools/precompile.mjs depuis design-layout.jsx — NE PAS ÉDITER. */
(function () {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/* Compositions reprises de project/interface-originale-20261026.
   État et opérations : client actuel, via useFA. */
const {
  useState,
  useEffect,
  useRef
} = React;
const I = window.FA_I18N,
  D = window.FA_DATA;
const {
  TicketIcon
} = window;
const GROUPS = [['team', 'NAV_TEAM', ['team', 'perso', 'lien']], ['fosse', 'DS_PLAY', ['fosse', 'arene', 'tour', 'leaderboard']], ['campaign', 'DS_ADVENTURE', ['campaign', 'histoire', 'expeditions', 'quests', 'academie', 'minage']], ['forge', 'NAV_FORGE', ['forge', 'boosts']], ['market', 'NAV_MARKET', ['market']], ['wallet', 'DS_ACCOUNT', ['wallet', 'parrainage', 'options']]];
const names = {
  perso: 'DS_PERSONAL',
  wallet: 'DS_FINANCE',
  lien: 'LINK_TITLE',
  parrainage: 'OP_REFERRAL_BTN',
  boosts: 'NAV_BOOSTS'
};
const label = k => I.t(names[k] || 'NAV_' + k.toUpperCase());
const titles = {
  team: ['PLAY_TEAM_EYEBROW', 'PLAY_TEAM_TITLE', 'PLAY_TEAM_SUB'],
  fosse: ['PLAY_FOSSE_EYEBROW', 'PLAY_FOSSE_TITLE', 'PLAY_FOSSE_SUB'],
  arene: ['PLAY_ARENE_EYEBROW', 'PLAY_ARENE_TITLE', 'PLAY_ARENE_SUB'],
  tour: ['PLAY_TOUR_EYEBROW', 'PLAY_TOUR_TITLE', 'PLAY_TOUR_SUB'],
  campaign: ['DS_ADVENTURE', 'NI_PVE_TITLE', 'CAMP_SUB'],
  histoire: ['DS_ADVENTURE', 'NAV_HISTOIRE', 'DS_HISTOIRE_SUB'],
  academie: ['DS_ADVENTURE', 'NAV_ACADEMIE', 'ACADEMY_SUBTITLE'],
  forge: ['PLAY_FORGE_EYEBROW', 'PLAY_FORGE_TITLE', 'PLAY_FORGE_SUB'],
  expeditions: ['PG_EXP_EYEBROW', 'EXP_TITLE', 'PG_EXP_SUB'],
  quests: ['PG_QUEST_EYEBROW', 'NAV_QUESTS', 'PG_QUEST_SUB'],
  boosts: ['PG_BOOST_EYEBROW', 'BO_TITLE', 'PG_BOOST_SUB'],
  wallet: ['DA_FINANCE_EYEBROW', 'DA_WALLET_TITLE', 'DA_WALLET_SUB'],
  market: ['DA_MARKET_EYEBROW', 'MKT_TITLE', 'DA_MARKET_SUB'],
  leaderboard: ['DA_RANK_EYEBROW', 'LB_TITLE', 'DA_RANK_SUB'],
  perso: ['DA_PROFILE_EYEBROW', 'DA_PROFILE_TITLE', 'DA_PROFILE_SUB'],
  options: ['DA_OPTIONS_EYEBROW', 'OP_TITLE', 'DA_OPTIONS_SUB']
};
function Icon({
  name = 'arrow'
}) {
  const p = {
    arrow: 'M5 12h14M13 6l6 6-6 6',
    plus: 'M12 4v16M4 12h16',
    menu: 'M4 6h16M4 12h16M4 18h16',
    close: 'm6 6 12 12M6 18 18 6',
    help: 'M9 8a3 3 0 1 1 4 3c-1 1-1 1-1 3m0 3v1M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
    chat: 'M3 4h18v12H9l-6 4V4Z'
  };
  return /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.4",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("path", {
    d: p[name] || p.arrow
  }));
}
function Backdrop({
  view,
  className = ''
}) {
  const key = ['perso', 'lien', 'parrainage'].includes(view) ? 'team' : view === 'academie' ? 'quests' : view === 'minage' ? 'expeditions' : view === 'histoire' ? 'campaign' : view;
  return /*#__PURE__*/React.createElement("picture", {
    className: 'decor-backdrop ' + className,
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("source", {
    media: "(max-width:600px)",
    type: "image/avif",
    srcSet: `assets/backgrounds/${key}-mobile.avif 1x, assets/backgrounds/${key}-mobile@2x.avif 2x`
  }), key === 'team' && /*#__PURE__*/React.createElement("source", {
    media: "(max-width:600px)",
    type: "image/webp",
    srcSet: "assets/backgrounds/team-mobile.webp 1x, assets/backgrounds/team-mobile@2x.webp 2x"
  }), /*#__PURE__*/React.createElement("source", {
    type: "image/avif",
    srcSet: `assets/backgrounds/${key}-desktop.avif`
  }), /*#__PURE__*/React.createElement("img", {
    src: `assets/backgrounds/${key}-desktop.webp`,
    alt: ""
  }));
}
/* Readable silhouettes drawn for the route map: frame, alloy structure, energy. */
const directoryGlyphs = {
  'group-team': ['M8 5l8-4 8 4v9l-8 5-8-5zM2 17l6-3 6 3v8l-6 4-6-4zM18 17l6-3 6 3v8l-6 4-6-4z', 'M16 5v8m-4-4h8M8 19v5m16-5v5'],
  'group-fosse': ['M3 27h26M5 25V12l11-8 11 8v13M9 25V14l7-5 7 5v11', 'M16 11l4 7-4 5-4-5zM16 22v4'],
  'group-campaign': ['M16 2l12 14-12 14L4 16zM16 6l8 10-8 10-8-10z', 'M16 8l3 9-7 5 2-8zM4 16h3m18 0h3'],
  'group-forge': ['M4 27h24M7 26V9l9-5 9 5v17M11 25v-8l5-4 5 4v8', 'M16 16l3 5-3 4-3-4zM16 5v5M4 12h3m18 0h3'],
  'group-market': ['M3 12l13-7 13 7-13 7zM6 16v8l10 5 10-5v-8M16 19v10', 'M9 13h13m-10-3-3 3 3 3m7-6 3 3-3 3'],
  'group-wallet': ['M16 2l12 5v10c0 6-6 10-12 13C10 27 4 23 4 17V7zM16 6l8 3v7c0 4-4 7-8 10-4-3-8-6-8-10V9z', 'M16 11l4 4-4 5-4-5z'],
  team: ['M4 21l4-2 4 2v6l-4 2-4-2zM12 7l4-3 4 3v9l-4 3-4-3zM20 21l4-2 4 2v6l-4 2-4-2z', 'M16 9v5m-2-2h4M8 22v4m16-4v4'],
  perso: ['M5 9l7-5 4 4 4-4 7 5-2 13-9 6-9-6zM9 14l6 3h2l6-3M16 18v6', 'M9 13l4 2m6 0 4-2'],
  lien: ['M4 16l6-6 5 5-6 6zM17 17l6-6 5 5-6 6zM8 8l8-5 8 5m-16 16 8 5 8-5', 'M11 21l10-10M16 6v4m0 12v4'],
  fosse: ['M3 10l13-5 13 5-3 12-10 6-10-6zM3 10l13 6 13-6M16 16v12', 'M14 9l4-1-1 4h4l-6 7 1-5h-4z'],
  arene: ['M16 3l12 5v14l-12 7-12-7V8zM16 7l8 4v8l-8 5-8-5v-8z', 'M12 12l8 8m0-8-8 8M16 7v4m0 10v3'],
  tour: ['M7 28h18M9 24h14l-2-6H11zM12 16h8l-1-6h-6zM14 8h4l-2-6z', 'M16 10v6m0 2v6M7 25v3m18-3v3'],
  leaderboard: ['M3 27h26M5 23h6v4H5zM13 17h6v10h-6zM21 21h6v6h-6z', 'M16 3l5 5-5 6-5-6zM16 6v4'],
  campaign: ['M4 8l8-4 8 4 8-4v20l-8 4-8-4-8 4zM12 4v20m8-16v20', 'M7 18l7-5 5 3 6-5m-3 0h3v3'],
  histoire: ['M4 7l12 3 12-3v18l-12 3-12-3zM16 10v18', 'M8 12l4 1m-4 4 4 1m8-5 4-1m-4 6 4-1'],
  expeditions: ['M4 19l7-3 6-10 3 7 8 5-11 1-4 7-2-5zM7 13l2-3m12 14 4-2', 'M15 18l4-5-2 5 3-1M4 25h5'],
  quests: ['M9 4h12l5 5v18H7V4zM20 4v6h6M11 18h11M11 22h8', 'M11 12l2 2 4-5'],
  academie: ['M4 9l12-5 12 5-12 6zM7 13v10l9 4 9-4V13M16 16v10', 'M9 17l4 2m6 0 4-2M16 6l3 3-3 3-3-3z'],
  minage: ['M6 7h20v18H6zM11 11h10v10H11zM11 3v4m5-4v4m5-4v4M11 25v4m5-4v4m5-4v4M2 12h4m-4 8h4m20-8h4m-4 8h4', 'M16 12l3 4-3 4-3-4z'],
  forge: ['M3 14h26l-5 5h-5v5h5v4H8v-4h5v-5H8z', 'M16 3l3 4-3 5-3-5zM8 8l2 2m14-2-2 2'],
  boosts: ['M10 5h12v5l5 5v11H5V15l5-5zM10 9h12', 'M17 11l-6 8h5l-1 5 7-8h-6z'],
  market: ['M4 10h24l-3-6H7zM5 13v13h22V13M10 18h5v8', 'M16 17h8m-2-2 2 2-2 2m2 3h-8m2-2-2 2 2 2'],
  wallet: ['M4 10l12-6 12 6v13l-12 5-12-5zM4 10l12 6 12-6M16 16v12', 'M21 17l4-2v5l-4 2zM10 10l6-3 5 3'],
  parrainage: ['M5 14h5l3-6 6 6h8M5 24h5l3-6 6 6h8', 'M3 11l4 3-4 3zm26 10-4 3 4 3zM16 11l3-3 3 3'],
  options: ['M16 3l11 6v14l-11 6-11-6V9zM10 11h12M10 16h12M10 21h12', 'M14 9v4m5 1v4m-6 1v4'],
  games: ['M6 10l10-6 10 6v12l-10 6-10-6zM6 10l10 6 10-6M16 16v12', 'M11 10l5 3 5-3-5-3z']
};
const illustratedRubrics = new Set(GROUPS.flatMap(([,, views]) => views).concat('games'));
function DirectoryGlyph({
  name
}) {
  const asset = name.replace(/^group-/, '');
  const [failed, setFailed] = useState(false);
  if (illustratedRubrics.has(asset) && !failed) return /*#__PURE__*/React.createElement("span", {
    className: "fa-directory-sigil fa-directory-illustrated",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("img", {
    src: asset === 'team' ? 'assets/team-loadout/entites.webp?v=556' : 'assets/nav-icons/citadel/' + asset + '.webp?v=' + (asset === 'perso' ? '505' : asset === 'minage' ? '504' : '503'),
    alt: "",
    width: "96",
    height: "96",
    draggable: false,
    onError: () => setFailed(true)
  }));
  const [metal, light] = directoryGlyphs[name] || directoryGlyphs.games;
  return /*#__PURE__*/React.createElement("span", {
    className: "fa-directory-sigil",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 32 32",
    fill: "none",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }, /*#__PURE__*/React.createElement("path", {
    className: "sigil-metal",
    d: metal
  }), /*#__PURE__*/React.createElement("path", {
    className: "sigil-light",
    d: light
  })));
}
function NavButton({
  view,
  go,
  current,
  badge,
  locked,
  groupActive = false,
  groupLabel,
  sigil
}) {
  const location = current === view ? 'page' : groupActive ? 'location' : undefined;
  const construction = view === 'histoire';
  const isExpedition = view === 'expeditions';
  const hasReturns = isExpedition && badge > 0;
  const name = groupLabel ? I.t(groupLabel) : label(view);
  return /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: location ? 'active' : '',
    "aria-current": location,
    "aria-disabled": locked || construction || undefined,
    disabled: construction,
    "data-construction": construction || undefined,
    onClick: construction ? undefined : () => go(view),
    "data-guide": 'nav-' + view,
    "aria-label": hasReturns ? name + ' : ' + expeditionAlertText(badge) : undefined,
    "data-return-signal": hasReturns || undefined
  }, isExpedition ? /*#__PURE__*/React.createElement("span", {
    className: "nav-expedition-sigil"
  }, /*#__PURE__*/React.createElement(DirectoryGlyph, {
    name: sigil || view
  }), hasReturns && /*#__PURE__*/React.createElement("b", {
    className: "nav-expedition-count",
    "aria-hidden": "true"
  }, badge)) : /*#__PURE__*/React.createElement(DirectoryGlyph, {
    name: sigil || view
  }), /*#__PURE__*/React.createElement("span", {
    className: isExpedition ? "nav-expedition-label" : undefined
  }, name, construction && /*#__PURE__*/React.createElement("small", {
    className: "nav-construction-label"
  }, I.t('DS_STORY_CONSTRUCTION'))), !isExpedition && badge > 0 && /*#__PURE__*/React.createElement("span", {
    className: "design-count"
  }, badge));
}
const HBIT_TITLE = 'Hbit — La trace';
const HBIT_PATH = 'mini-jeux/hbit-la-trace/index.html';
let hbitPopup = null;
function HbitLauncher({
  lang
}) {
  const locale = lang === 'EN' ? 'en' : lang === 'ZH' ? 'zh' : 'fr';
  const gameUrl = HBIT_PATH + '?lang=' + locale;
  const [embedded, setEmbedded] = useState(false);
  const dialog = useRef(null);
  useEffect(() => {
    if (embedded && !dialog.current.open) dialog.current.showModal();
  }, [embedded]);
  function launch(event) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    // Le client PC transmet les popups au navigateur système. Y garder le jeu dans la fenêtre intégrée.
    if (!window.__FA_APP_PC) {
      try {
        if (hbitPopup && !hbitPopup.closed) {
          hbitPopup.focus();
          return;
        }
        const width = Math.min(1120, screen.availWidth);
        const height = Math.min(820, screen.availHeight);
        const left = Math.round(window.screenX + (window.outerWidth - width) / 2);
        const top = Math.round(window.screenY + (window.outerHeight - height) / 2);
        hbitPopup = window.open(gameUrl, 'fractalArenaHbitTrace', `popup=yes,width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`);
        if (hbitPopup && !hbitPopup.closed) {
          hbitPopup.opener = null;
          hbitPopup.focus();
          return;
        }
      } catch {
        hbitPopup = null;
      }
    }
    setEmbedded(true);
  }
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("a", {
    href: gameUrl,
    target: "_blank",
    rel: "noopener",
    onClick: launch,
    className: "hbit-launch-card",
    "aria-label": I.t('HBIT_OPEN'),
    title: I.t('HBIT_OPEN')
  }, /*#__PURE__*/React.createElement("span", {
    className: "hbit-card-name"
  }, /*#__PURE__*/React.createElement("strong", null, HBIT_TITLE), /*#__PURE__*/React.createElement("small", null, I.t('HBIT_CIRCUIT'))), /*#__PURE__*/React.createElement("span", {
    className: "hbit-play"
  }, I.t('HBIT_PLAY'), " ", /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }, "\u2197"))), embedded && ReactDOM.createPortal(/*#__PURE__*/React.createElement("dialog", {
    ref: dialog,
    className: "hbit-game-dialog",
    "aria-label": HBIT_TITLE,
    onClose: () => setEmbedded(false),
    onKeyDown: event => {
      if (event.key === 'Escape') event.stopPropagation();
    }
  }, /*#__PURE__*/React.createElement("header", null, /*#__PURE__*/React.createElement("strong", null, HBIT_TITLE), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "button button-quiet",
    onClick: () => dialog.current.close()
  }, I.t('HBIT_RETURN'))), /*#__PURE__*/React.createElement("iframe", {
    src: gameUrl,
    title: HBIT_TITLE
  })), document.body));
}
function useExpeditionReturns(g) {
  const [clock, refreshClock] = useState(0);
  const current = g.wallet && g.authToken ? g.expeditions : null;
  const now = Date.now() + (g.expNowOffset || 0);
  const {
    ready,
    nextIn
  } = window.FA_EXPEDITIONS_UI.expeditionReturnState(current, now);
  useEffect(() => {
    if (!Number.isFinite(nextIn)) return;
    const refresh = () => {
      if (!document.hidden) refreshClock(x => x + 1);
    };
    // Une seule échéance, sans scruter le serveur. Le retour au premier plan
    // rattrape un minuteur suspendu par le téléphone.
    const timer = setTimeout(() => refreshClock(x => x + 1), Math.min(2147483647, nextIn + 12));
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [current, g.expNowOffset, clock]);
  return ready;
}
function dispatchQuiz() {
  window.dispatchEvent(new Event('fa:open-quiz'));
}
function expeditionAlertText(count) {
  return I.t(count === 1 ? 'ALERT_EXP_ONE' : 'ALERT_EXP_MANY', count);
}
function QuizSignalArt({
  className
}) {
  return /*#__PURE__*/React.createElement("img", {
    className: className,
    src: 'assets/nav-icons/citadel/quiz-terminal.webp?v=' + window.FA_ASSET_V,
    alt: "",
    draggable: false
  });
}
function DesignMenu({
  onClose,
  quizReady: initialQuiz = false
}) {
  const {
    g,
    actions,
    citadelle
  } = window.useFA();
  const refine = (window.FA_LOCAL_PREVIEW || window.FA_LOCAL_CONNECTED) && !citadelle;
  const go = v => {
    actions.setView(v);
    onClose();
  };
  const [quizReady, setQuizReady] = useState(initialQuiz);
  const expCount = useExpeditionReturns(g).length;
  useEffect(() => {
    const onReady = e => setQuizReady(e.detail === true);
    window.addEventListener('fa:quiz-ready', onReady);
    window.dispatchEvent(new Event('fa:quiz-ready-ask'));
    return () => window.removeEventListener('fa:quiz-ready', onReady);
  }, []);
  return /*#__PURE__*/React.createElement(window.Modal, {
    onClose: onClose,
    className: refine ? "navigation-menu-modal citadel-menu-modal" : "navigation-menu-modal",
    titleId: "design-menu-title",
    closeLabel: I.t('DS_MENU_CLOSE')
  }, /*#__PURE__*/React.createElement("header", {
    className: refine ? "citadel-menu-head" : undefined
  }, /*#__PURE__*/React.createElement("div", {
    className: "eyebrow"
  }, "FRACTAL ARENA"), /*#__PURE__*/React.createElement("h2", {
    id: "design-menu-title"
  }, I.t('DS_MENU'))), /*#__PURE__*/React.createElement("div", {
    className: refine ? "directory fa-directory" : "directory"
  }, refine ? /*#__PURE__*/React.createElement("div", {
    className: "citadel-menu-sectors"
  }, GROUPS.map(([target, key, views]) => /*#__PURE__*/React.createElement("section", {
    key: target,
    "data-sector": refine ? target : undefined,
    "data-current": refine && views.includes(g.view) || undefined
  }, /*#__PURE__*/React.createElement("h3", null, refine && /*#__PURE__*/React.createElement(DirectoryGlyph, {
    name: "group-" + target
  }), /*#__PURE__*/React.createElement("span", null, I.t(key))), views.map(v => /*#__PURE__*/React.createElement(NavButton, {
    key: v,
    view: v,
    current: g.view,
    go: go,
    badge: v === 'expeditions' ? expCount : 0,
    sigil: refine ? v : undefined
  }))))) : GROUPS.map(([target, key, views]) => /*#__PURE__*/React.createElement("section", {
    key: target,
    "data-sector": refine ? target : undefined,
    "data-current": refine && views.includes(g.view) || undefined
  }, /*#__PURE__*/React.createElement("h3", null, refine && /*#__PURE__*/React.createElement(DirectoryGlyph, {
    name: "group-" + target
  }), /*#__PURE__*/React.createElement("span", null, I.t(key))), views.map(v => /*#__PURE__*/React.createElement(NavButton, {
    key: v,
    view: v,
    current: g.view,
    go: go,
    badge: v === 'expeditions' ? expCount : 0,
    sigil: refine ? v : undefined
  })))), /*#__PURE__*/React.createElement("section", {
    className: "entity-minigames",
    "aria-labelledby": "entity-games-heading"
  }, /*#__PURE__*/React.createElement("h3", {
    id: "entity-games-heading"
  }, refine && /*#__PURE__*/React.createElement(DirectoryGlyph, {
    name: "games"
  }), /*#__PURE__*/React.createElement("span", null, I.t('DS_ENTITY_GAMES'))), /*#__PURE__*/React.createElement(HbitLauncher, {
    lang: g.lang
  }))), /*#__PURE__*/React.createElement("div", {
    className: "design-utilities"
  }, refine && /*#__PURE__*/React.createElement("h3", null, I.t('DS_MENU_RESOURCES')), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "button button-quiet",
    "data-menu-quiz": quizReady ? 'ready' : 'idle',
    disabled: !quizReady,
    onClick: () => {
      onClose();
      dispatchQuiz();
    }
  }, /*#__PURE__*/React.createElement(QuizSignalArt, {
    className: "menu-quiz-art"
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, I.t('QUIZ_FAB_LABEL')), /*#__PURE__*/React.createElement("small", null, I.t(quizReady ? 'ALERT_QUIZ_READY' : 'ALERT_QUIZ_IDLE'))), /*#__PURE__*/React.createElement(Icon, null)), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "button button-quiet",
    onClick: () => {
      onClose();
      window.dispatchEvent(new Event('fa:toggle-pools'));
    }
  }, /*#__PURE__*/React.createElement("span", null, I.t('DS_MENU_POOLS')), /*#__PURE__*/React.createElement(Icon, null))));
}
function formatBalanceMotion(pop, lang, currency) {
  if (!pop?.delta) return '';
  const locale = lang === 'FR' ? 'fr-FR' : lang === 'ZH' ? 'zh-CN' : 'en-US';
  const isFB = currency === 'FB';
  const delta = Math.abs(pop.delta) / (isFB ? 1e8 : 1);
  return (pop.delta > 0 ? '+' : '−') + delta.toLocaleString(locale, {
    maximumFractionDigits: isFB ? 8 : 0
  }) + ' ' + currency;
}
function BalanceMotion({
  pop,
  lang,
  currency
}) {
  if (!pop?.delta) return null;
  return /*#__PURE__*/React.createElement("span", {
    key: pop.n,
    className: "fa-balance-motion",
    "data-direction": pop.delta > 0 ? 'in' : 'out',
    "aria-hidden": "true"
  }, formatBalanceMotion(pop, lang, currency));
}
function DesignHeader({
  fbLiq,
  fbPending,
  roomUnread,
  quizReady,
  liquidPop,
  lockedPop,
  fbPop
}) {
  const {
    g,
    actions
  } = window.useFA();
  const [menu, setMenu] = useState(false),
    [lang, setLang] = useState(false);
  const group = GROUPS.find(x => x[2].includes(g.view)) || GROUPS[0];
  const languageTrigger = useRef(null);
  const expCount = useExpeditionReturns(g).length;
  const chatLabel = roomUnread > 0 ? I.t("ROOM_TITLE") + " : " + window.roomUnreadLabel(roomUnread) : I.t("ROOM_FAB_LABEL");
  const closeLanguage = () => {
    setLang(false);
    languageTrigger.current?.focus();
  };
  const money = window.fmt(g.liquid),
    locked = window.FA_LOCAL_PREVIEW ? '—' : window.fmt(g.locked);
  const fb = fbLiq ? ((Number(fbLiq.fb_sats) || 0) / 1e8).toLocaleString(g.lang === 'FR' ? 'fr-FR' : 'en-US', {
    maximumFractionDigits: 8
  }) : '—';
  return /*#__PURE__*/React.createElement(React.Fragment, null, window.FA_LOCAL_PREVIEW && /*#__PURE__*/React.createElement("div", {
    className: "review-bar"
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("i", null), I.t('NI_PREVIEW')), /*#__PURE__*/React.createElement("span", null, g.playerName || g.ordinalName || ''), /*#__PURE__*/React.createElement("button", {
    onClick: () => window.DesignOpening.start({
      lang: g.lang,
      reducedMotion: g.options.reducedMotion,
      onDone: () => {}
    })
  }, I.t('DS_BEGIN'), " ", /*#__PURE__*/React.createElement(Icon, null))), /*#__PURE__*/React.createElement("header", {
    className: "masthead"
  }, /*#__PURE__*/React.createElement("button", {
    className: "brand",
    onClick: () => actions.setView('team'),
    "aria-label": "Fractal Arena"
  }, /*#__PURE__*/React.createElement("span", {
    className: "design-brand-model"
  }, window.Emblem3D ? /*#__PURE__*/React.createElement(window.Emblem3D, null) : /*#__PURE__*/React.createElement("img", {
    src: "assets/LOGO_cut.webp",
    alt: ""
  })), /*#__PURE__*/React.createElement("span", null, "FRACTAL ", /*#__PURE__*/React.createElement("b", null, "ARENA"))), /*#__PURE__*/React.createElement("nav", {
    className: "primary-nav",
    "aria-label": I.t('DS_MENU')
  }, GROUPS.map(x => /*#__PURE__*/React.createElement("button", {
    key: x[0],
    className: x === group ? 'active' : '',
    "aria-current": x === group ? 'location' : undefined,
    onClick: () => actions.setView(x[0])
  }, /*#__PURE__*/React.createElement(DirectoryGlyph, {
    name: 'group-' + x[0]
  }), /*#__PURE__*/React.createElement("span", null, I.t(x[1]))))), /*#__PURE__*/React.createElement("div", {
    className: "header-tools"
  }, /*#__PURE__*/React.createElement("button", {
    className: "icon-button header-utility-button",
    title: I.t('CHAT_FAB_LABEL'),
    "aria-label": I.t('CHAT_FAB_LABEL'),
    onClick: () => window.dispatchEvent(new Event('fa:open-chat'))
  }, /*#__PURE__*/React.createElement("span", {
    className: "header-utility-glyph header-utility-glyph--help",
    "aria-hidden": "true"
  })), /*#__PURE__*/React.createElement("button", {
    className: "icon-button header-utility-button community-utility-button",
    "data-unread": roomUnread > 0 || undefined,
    title: chatLabel,
    "aria-label": chatLabel,
    onClick: () => window.dispatchEvent(new Event('fa:open-room'))
  }, /*#__PURE__*/React.createElement("span", {
    className: "header-utility-glyph header-utility-glyph--chat",
    "aria-hidden": "true"
  }), roomUnread > 0 && /*#__PURE__*/React.createElement("span", {
    className: "room-header-unread",
    "aria-hidden": "true"
  }, roomUnread > 9 ? "9+" : roomUnread)), /*#__PURE__*/React.createElement("button", {
    ref: languageTrigger,
    type: "button",
    className: "language-button masthead-language",
    onClick: () => setLang(true),
    "aria-label": I.t('ENTRY_LANGUAGE') + ': ' + g.lang,
    "aria-haspopup": "dialog",
    "aria-expanded": lang
  }, /*#__PURE__*/React.createElement("svg", {
    className: "language-globe",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.5",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("circle", {
    cx: "12",
    cy: "12",
    r: "9"
  }), /*#__PURE__*/React.createElement("ellipse", {
    cx: "12",
    cy: "12",
    rx: "4",
    ry: "9"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M3 12h18"
  })), /*#__PURE__*/React.createElement("span", {
    className: "language-current"
  }, g.lang), /*#__PURE__*/React.createElement("svg", {
    className: "language-chevron",
    viewBox: "0 0 12 12",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.5",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("path", {
    d: "m3 4.5 3 3 3-3"
  }))), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "icon-button menu-button",
    onClick: () => setMenu(true),
    title: [I.t('DS_MENU'), quizReady ? I.t('ALERT_QUIZ_READY') : null, expCount > 0 ? expeditionAlertText(expCount) : null].filter(Boolean).join(' · '),
    "aria-label": [I.t('DS_MENU'), quizReady ? I.t('ALERT_QUIZ_READY') : null, expCount > 0 ? expeditionAlertText(expCount) : null].filter(Boolean).join(' · '),
    "aria-haspopup": "dialog",
    "aria-expanded": menu
  }, /*#__PURE__*/React.createElement("svg", {
    className: "masthead-menu-mark",
    viewBox: "0 0 24 24",
    fill: "none",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("path", {
    className: "masthead-menu-rail",
    d: "M4.5 6.5h15m-15 5.5h12m-12 5.5h15"
  }), /*#__PURE__*/React.createElement("path", {
    className: "masthead-menu-terminal",
    d: "M20 12h.25"
  })), quizReady && /*#__PURE__*/React.createElement("span", {
    className: "masthead-quiz-dot",
    "aria-hidden": "true"
  }), expCount > 0 && /*#__PURE__*/React.createElement("span", {
    className: "masthead-return-count",
    "aria-hidden": "true"
  }, expCount)))), /*#__PURE__*/React.createElement("div", {
    className: "context-bar"
  }, /*#__PURE__*/React.createElement("nav", {
    className: "context-nav",
    "aria-label": I.t(group[1])
  }, group[2].map(v => /*#__PURE__*/React.createElement(NavButton, {
    key: v,
    view: v,
    current: g.view,
    go: actions.setView,
    badge: v === 'expeditions' ? expCount : 0,
    sigil: window.FA_LOCAL_PREVIEW || window.FA_LOCAL_CONNECTED ? v : undefined
  }))), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "balance-summary fa-balance-deck",
    onClick: () => actions.setView('wallet')
  }, /*#__PURE__*/React.createElement("span", {
    className: "fa-balance-purpose"
  }, I.t('DS_FINANCE'), " : "), /*#__PURE__*/React.createElement("span", {
    className: "fa-balance-cell",
    "data-balance": "available"
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/TOKEN.png",
    alt: "",
    width: "26",
    height: "26"
  }), /*#__PURE__*/React.createElement("span", {
    className: "fa-balance-label"
  }, I.t('DS_BALANCE_AVAILABLE')), /*#__PURE__*/React.createElement("b", null, money), /*#__PURE__*/React.createElement(BalanceMotion, {
    pop: liquidPop,
    lang: g.lang,
    currency: "FA"
  })), /*#__PURE__*/React.createElement("span", {
    className: "fa-balance-cell",
    "data-balance": "fb",
    title: I.t('FB_CHIP_TITLE')
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/fb-badge.webp",
    alt: "",
    width: "26",
    height: "26"
  }), /*#__PURE__*/React.createElement("span", {
    className: "fa-balance-label"
  }, "FB"), /*#__PURE__*/React.createElement("b", null, fb), /*#__PURE__*/React.createElement(BalanceMotion, {
    pop: fbPop,
    lang: g.lang,
    currency: "FB"
  }), fbPending > 0 && /*#__PURE__*/React.createElement("small", {
    title: I.t('FB_POT_PEND_TITLE'),
    "aria-label": I.t('FB_POT_PEND_TITLE')
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }, "\u2197"), " +", (fbPending / 1e8).toLocaleString(g.lang === 'FR' ? 'fr-FR' : g.lang === 'ZH' ? 'zh-CN' : 'en-US', {
    maximumFractionDigits: 8
  }))), /*#__PURE__*/React.createElement("span", {
    className: "fa-balance-cell",
    "data-balance": "locked"
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/fa-padlock.webp",
    alt: "",
    width: "26",
    height: "26"
  }), /*#__PURE__*/React.createElement("span", {
    className: "fa-balance-label"
  }, I.t('DS_LOCKED')), /*#__PURE__*/React.createElement("b", null, locked), /*#__PURE__*/React.createElement(BalanceMotion, {
    pop: lockedPop,
    lang: g.lang,
    currency: "FA"
  }))), /*#__PURE__*/React.createElement("span", {
    className: "fa-balance-live",
    role: "status",
    "aria-atomic": "true"
  }, [liquidPop?.delta && I.t('DS_BALANCE_AVAILABLE') + ' ' + formatBalanceMotion(liquidPop, g.lang, 'FA'), fbPop?.delta && formatBalanceMotion(fbPop, g.lang, 'FB'), lockedPop?.delta && I.t('DS_LOCKED') + ' ' + formatBalanceMotion(lockedPop, g.lang, 'FA')].filter(Boolean).join(' · '))), /*#__PURE__*/React.createElement("div", {
    role: "status",
    "aria-atomic": "true",
    className: "nav-alert-a11y"
  }, [quizReady ? I.t('ALERT_QUIZ_READY') : null, expCount > 0 ? expeditionAlertText(expCount) : null].filter(Boolean).join('. ')), menu && /*#__PURE__*/React.createElement(DesignMenu, {
    onClose: () => setMenu(false),
    quizReady: quizReady
  }), lang && /*#__PURE__*/React.createElement(window.Modal, {
    className: "masthead-language-dialog",
    onClose: closeLanguage,
    titleId: "masthead-language-title",
    closeLabel: I.t('CLOSE')
  }, /*#__PURE__*/React.createElement("h2", {
    id: "masthead-language-title"
  }, I.t('ENTRY_LANGUAGE')), /*#__PURE__*/React.createElement("div", {
    className: "language-options masthead-language-list"
  }, [['FR', 'Français', 'fr'], ['EN', 'English', 'en'], ['ZH', '中文', 'zh-CN']].map(([code, name, local]) => {
    const selected = g.lang === code;
    return /*#__PURE__*/React.createElement("button", {
      type: "button",
      key: code,
      className: selected ? 'active' : '',
      "aria-pressed": selected,
      autoFocus: selected,
      onClick: () => {
        actions.setLang(code);
        closeLanguage();
      }
    }, /*#__PURE__*/React.createElement("span", {
      className: "language-code",
      "aria-hidden": "true"
    }, code), /*#__PURE__*/React.createElement("span", {
      className: "language-name",
      lang: local
    }, name), selected && /*#__PURE__*/React.createElement("svg", {
      className: "language-check",
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true"
    }, /*#__PURE__*/React.createElement("path", {
      d: "m5 12 4 4L19 6"
    })));
  }))));
}
function DesignNav({
  go,
  blocked,
  areneBadge,
  expReady
}) {
  const {
    g
  } = window.useFA();
  const [menu, setMenu] = useState(false);
  const shortcuts = GROUPS.filter(([view]) => ['team', 'fosse', 'campaign', 'forge'].includes(view));
  const moreActive = !shortcuts.some(([,, views]) => views.includes(g.view));
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("nav", {
    className: "mobile-nav",
    "aria-label": I.t('DS_MENU')
  }, shortcuts.map(([view, key, views]) => /*#__PURE__*/React.createElement(NavButton, {
    key: view,
    view: view,
    current: g.view,
    groupActive: views.includes(g.view),
    groupLabel: key,
    go: go,
    locked: blocked(view),
    sigil: window.FA_LOCAL_PREVIEW || window.FA_LOCAL_CONNECTED ? "group-" + view : undefined
  })), /*#__PURE__*/React.createElement("button", {
    className: moreActive ? 'active' : '',
    "aria-current": moreActive ? 'location' : undefined,
    onClick: () => setMenu(true)
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "menu"
  }), /*#__PURE__*/React.createElement("span", null, I.t('NAV_MORE'), areneBadge > 0 && !expReady ? ' •' : '', expReady > 0 && /*#__PURE__*/React.createElement("small", {
    className: "nav-return-count",
    "aria-label": expeditionAlertText(expReady)
  }, expReady)))), menu && /*#__PURE__*/React.createElement(DesignMenu, {
    onClose: () => setMenu(false)
  }));
}
function CitadelleShell() {
  const {
    g,
    actions
  } = window.useFA();
  const [menu, setMenu] = useState(false);
  const rooms = [['team', 'NI_CITADEL_COLLECTION'], ['forge', 'NAV_FORGE'], ['fosse', 'DS_PLAY'], ['expeditions', 'NAV_EXPEDITIONS'], ['market', 'NAV_MARKET']];
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("header", {
    className: "citadelle-mast"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "citadelle-brand",
    onClick: () => actions.setView('team')
  }, /*#__PURE__*/React.createElement("span", {
    className: "citadelle-sigil",
    "aria-hidden": "true"
  }, "\u25C8"), " FRACTAL ", /*#__PURE__*/React.createElement("b", null, "ARENA")), /*#__PURE__*/React.createElement("div", {
    className: "citadelle-ledger"
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("img", {
    src: "assets/fa-badge.webp",
    alt: "FA"
  }), window.fmt(g.liquid)), /*#__PURE__*/React.createElement("span", {
    "aria-label": I.t('NI_RANK_PAY_SILVER')
  }, /*#__PURE__*/React.createElement(TicketIcon, {
    s: 21
  }), " ", g.ticketsSilver), /*#__PURE__*/React.createElement("span", {
    "aria-label": I.t('NI_RANK_PAY_GOLD')
  }, /*#__PURE__*/React.createElement(TicketIcon, {
    kind: "gold",
    s: 21
  }), " ", g.ticketsGold))), /*#__PURE__*/React.createElement("nav", {
    className: "citadelle-rail",
    "aria-label": I.t('DS_MENU')
  }, /*#__PURE__*/React.createElement("div", {
    className: "citadelle-rail-title"
  }, /*#__PURE__*/React.createElement("i", null), " ", I.t('NI_CITADEL_TITLE')), rooms.map(([view, key]) => /*#__PURE__*/React.createElement(NavButton, {
    view: view,
    current: g.view,
    go: actions.setView,
    groupActive: view === 'fosse' && ['arene', 'tour', 'leaderboard'].includes(g.view),
    groupLabel: key,
    key: view
  })), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "citadelle-more",
    onClick: () => setMenu(true)
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "menu"
  }), /*#__PURE__*/React.createElement("span", null, I.t('NAV_MORE')))), menu && /*#__PURE__*/React.createElement(DesignMenu, {
    onClose: () => setMenu(false)
  }));
}
window.CitadelleShell = CitadelleShell;
function DesignFrame({
  children
}) {
  const {
    g,
    citadelle
  } = window.useFA();
  const meta = titles[g.view] || ['DS_ACCOUNT', names[g.view] || 'NAV_' + g.view.toUpperCase(), ''];
  const sector = GROUPS.find(group => group[2].includes(g.view));
  // The wallet already has its own vault finish; Citadelle and live retain their theme.
  const room = (window.FA_LOCAL_PREVIEW || window.FA_LOCAL_CONNECTED) && !citadelle && sector && g.view !== 'wallet' ? g.view : undefined;
  useEffect(() => {
    document.body.classList.add('design-client');
    document.body.dataset.view = g.view;
    document.title = label(g.view) + ' · Fractal Arena';
    document.documentElement.dataset.reducedMotion = String(!!g.options.reducedMotion);
  }, [g.view, g.lang, g.options.reducedMotion]);
  return /*#__PURE__*/React.createElement("main", {
    id: "main",
    className: "design-main",
    tabIndex: "-1",
    "data-forged-room": room,
    "data-forged-sector": room ? sector[0] : undefined
  }, citadelle && /*#__PURE__*/React.createElement(Backdrop, {
    view: g.view,
    className: "citadelle-scene"
  }), /*#__PURE__*/React.createElement("div", {
    className: "page-heading"
  }, /*#__PURE__*/React.createElement(Backdrop, {
    view: g.view,
    className: "decor-heading"
  }), /*#__PURE__*/React.createElement("div", {
    className: room ? "forged-room-heading" : undefined
  }, room && /*#__PURE__*/React.createElement("span", {
    className: "forged-room-emblem"
  }, /*#__PURE__*/React.createElement(DirectoryGlyph, {
    name: room
  })), /*#__PURE__*/React.createElement("div", {
    className: "eyebrow"
  }, /*#__PURE__*/React.createElement("span", null), I.t(meta[0])), /*#__PURE__*/React.createElement("h1", null, I.t(citadelle && g.view === 'forge' ? 'NI_CITADEL_FORGE' : meta[1])), meta[2] && !(window.FA_LOCAL_PREVIEW && g.view === 'fosse') && /*#__PURE__*/React.createElement("p", null, I.t(meta[2]))), /*#__PURE__*/React.createElement("button", {
    className: "help-control",
    "aria-label": I.t('DS_HELP'),
    onClick: () => window.dispatchEvent(new Event('fa-open-tutorial'))
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "help"
  }))), /*#__PURE__*/React.createElement("div", {
    className: 'view-content design-view design-' + g.view
  }, children));
}
function EntityImage({
  entity,
  className = '',
  sprite = false
}) {
  return /*#__PURE__*/React.createElement("img", {
    className: className + (!sprite ? ' rank-card-image' : '') + (D.fusionArtKey(entity) ? sprite ? ' fusion-sprite' : ' fusion-card-image' : ''),
    src: window.NewInterface[sprite ? 'entityArt' : 'entityCardArt'](entity),
    alt: D.displayName(entity),
    draggable: "false",
    loading: "lazy",
    decoding: "async"
  });
}
// Récits des six originaux repris du Design ; aucune histoire de fusion n'est inventée.
const ENTITY_LORE_TYPES = {
  HASH: 'HASHBYTE',
  MINING: 'MINER',
  BLOCK: 'BLOCK',
  LEDGER: 'LEDGER',
  NETWORK: 'NETWORK',
  GENESIS: 'GENESIS'
};
function EntityLore({
  entity
}) {
  const {
    g
  } = window.useFA();
  const [open, setOpen] = useState(false);
  const toggle = useRef(null);
  const key = entity && !D.fusionArtKey(entity) && Object.hasOwn(ENTITY_LORE_TYPES, entity.type) ? ENTITY_LORE_TYPES[entity.type] : null;
  if (!key) return null;
  const prefix = 'ENTITY_LORE_' + key + '_',
    id = 'entity-history-' + key.toLowerCase();
  return /*#__PURE__*/React.createElement("section", {
    className: "entity-lore",
    lang: {
      FR: 'fr',
      EN: 'en',
      ZH: 'zh'
    }[g.lang] || 'fr',
    "data-entity-lore": key,
    onKeyDownCapture: e => {
      if (open && e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        toggle.current?.focus();
      }
    }
  }, /*#__PURE__*/React.createElement("h3", {
    className: "entity-lore-title",
    id: id + '-title'
  }, I.t(prefix + 'TITLE')), /*#__PURE__*/React.createElement("blockquote", {
    className: "entity-lore-quote"
  }, I.t(prefix + 'QUOTE')), /*#__PURE__*/React.createElement("button", {
    ref: toggle,
    type: "button",
    className: "button button-quiet entity-lore-toggle",
    "aria-expanded": open,
    "aria-controls": id,
    onClick: () => setOpen(value => !value)
  }, I.t('ENTITY_LORE_OPEN'), /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }, open ? '−' : '+')), /*#__PURE__*/React.createElement("div", {
    id: id,
    className: "entity-lore-body",
    role: "region",
    "aria-labelledby": id + '-title',
    hidden: !open
  }, /*#__PURE__*/React.createElement("p", {
    className: "section-label"
  }, I.t('ENTITY_LORE_EYEBROW')), /*#__PURE__*/React.createElement("p", {
    className: "entity-lore-story"
  }, I.t(prefix + 'STORY')), /*#__PURE__*/React.createElement("section", {
    className: "entity-lore-anchor"
  }, /*#__PURE__*/React.createElement("h4", null, I.t('ENTITY_LORE_ANCHOR')), /*#__PURE__*/React.createElement("p", null, I.t(prefix + 'ANCHOR')), /*#__PURE__*/React.createElement("small", null, I.t('ENTITY_LORE_NOTE')))));
}
function FusionPreviewControls() {
  const {
    g,
    actions
  } = window.useFA();
  const active = !!D.fusionArtKey(g.roster[0]),
    rank = g.roster[0]?.rank || 'C';
  const labels = {
    FR: ['Cartes des entités', 'Entités', 'Fusions'],
    EN: ['Entity cards', 'Entities', 'Fusions'],
    ZH: ['实体卡牌', '实体', '融合']
  }[g.lang] || ['Cartes des entités', 'Entités', 'Fusions'];
  return /*#__PURE__*/React.createElement("section", {
    className: "fusion-preview-controls",
    "aria-label": labels[0]
  }, /*#__PURE__*/React.createElement("strong", null, labels[0]), /*#__PURE__*/React.createElement("div", {
    className: "tabs"
  }, [false, true].map(value => /*#__PURE__*/React.createElement("button", {
    type: "button",
    key: String(value),
    className: 'tab ' + (active === value ? 'is-active' : ''),
    "aria-pressed": active === value,
    onClick: () => actions.setPreviewFusions(value, rank)
  }, labels[value ? 2 : 1]))), /*#__PURE__*/React.createElement("div", {
    className: "tabs",
    "aria-label": I.t('FG_RANK')
  }, D.RANK_LIST.map(r => /*#__PURE__*/React.createElement("button", {
    type: "button",
    key: r,
    className: 'tab ' + (r === rank ? 'is-active' : ''),
    "aria-pressed": r === rank,
    onClick: () => actions.setPreviewFusions(active, r)
  }, r))), /*#__PURE__*/React.createElement("span", {
    className: "muted"
  }, active ? '30 × 4 = 120' : '6 × 4 = 24'));
}
const teamPositionKeys = ['AR2_FORMATION_FRONT', 'AR2_FORMATION_MIDDLE', 'AR2_FORMATION_BACK'];
const ENTITY_SIGNATURE_TYPES = new Set(['HASH', 'MINING', 'LEDGER', 'BLOCK', 'NETWORK', 'GENESIS']);
function EntitySignature({
  entity
}) {
  const titleId = React.useId();
  if (D.fusionArtKey(entity) || !ENTITY_SIGNATURE_TYPES.has(entity.type)) return null;
  const id = 'ENTITY_SIGNATURE_' + entity.type;
  return /*#__PURE__*/React.createElement("section", {
    className: "entity-signature",
    "aria-labelledby": titleId
  }, /*#__PURE__*/React.createElement("header", {
    className: "entity-signature-head"
  }, /*#__PURE__*/React.createElement("span", {
    className: "entity-signature-mark",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 32 32",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.25",
    strokeLinejoin: "round"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M16 3 28 10v12l-12 7-12-7V10zM4 10l12 7 12-7M16 17v12M10 6.5l12 7v5l-6 3.5-6-3.5v-5l12-7"
  }))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
    className: "entity-signature-label"
  }, I.t('ENTITY_SIGNATURE_LABEL')), /*#__PURE__*/React.createElement("h3", {
    id: titleId
  }, I.t(id + '_NAME')))), /*#__PURE__*/React.createElement("p", null, I.t(id + '_BODY')), /*#__PURE__*/React.createElement("footer", {
    className: "entity-signature-footer"
  }, /*#__PURE__*/React.createElement("span", null, I.t('ENTITY_SIGNATURE_ONCE')), /*#__PURE__*/React.createElement("span", null, I.t('ENTITY_SIGNATURE_MODES'))));
}
function entityPalette(entity) {
  const fusion = D.fusionArtKey(entity);
  return {
    'data-fusion': fusion || undefined,
    style: {
      '--entity-accent': D.PRESET_COLORS[D.TYPE_TO_PRESET[entity?.type]],
      '--entity-secondary': fusion ? D.PRESET_COLORS[D.TYPE_TO_PRESET[entity.fusion_art.secondary]] : undefined
    }
  };
}
function EntityLabel({
  entity,
  codes = false
}) {
  if (!D.fusionArtKey(entity)) return codes ? entity.type : D.displayName(entity);
  if (!codes && entity.custom_name) return /*#__PURE__*/React.createElement("span", {
    className: "fusion-alias"
  }, D.displayName(entity));
  const {
    primary,
    secondary
  } = entity.fusion_art;
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("span", {
    className: "fusion-parent-first"
  }, codes ? primary : D.fusionParentName(primary)), /*#__PURE__*/React.createElement("span", {
    className: "fusion-join"
  }, codes ? ' / ' : ' – '), /*#__PURE__*/React.createElement("span", {
    className: "fusion-parent-second"
  }, codes ? secondary : D.fusionParentName(secondary)));
}
// BEGIN TEAM PEDESTAL ANCHORS (node tools/calibrate-team-socles.cjs)
const teamPedestalAnchors = {
  "Block.webp": [47.29, 99.92],
  "Genesis.webp": [51.79, 99.92],
  "HashByte.webp": [50, 94.23, 1],
  "LEDGER.webp": [50, 96.08, 1],
  "Miner.webp": [49.2, 98.38],
  "Network.webp": [51.37, 99.92],
  "fusions/block-genesis-A.webp": [50.04, 96.69],
  "fusions/block-genesis-B.webp": [49.52, 96.69],
  "fusions/block-genesis-C.webp": [48.28, 96.85],
  "fusions/block-genesis-S.webp": [50.33, 96.69],
  "fusions/block-hbit-A.webp": [48.83, 96.69],
  "fusions/block-hbit-B.webp": [49.79, 96.69],
  "fusions/block-hbit-C.webp": [48.83, 96.69],
  "fusions/block-hbit-S.webp": [47.5, 96.85],
  "fusions/block-ledger-A.webp": [48.69, 96.69],
  "fusions/block-ledger-B.webp": [49.34, 96.85],
  "fusions/block-ledger-C.webp": [49.73, 96.69],
  "fusions/block-ledger-S.webp": [49.68, 96.69],
  "fusions/block-miner-A.webp": [48.19, 96.85],
  "fusions/block-miner-B.webp": [47.98, 96.85],
  "fusions/block-miner-C.webp": [48.07, 96.85],
  "fusions/block-miner-S.webp": [49.48, 96.85],
  "fusions/block-network-A.webp": [49.91, 96.69],
  "fusions/block-network-B.webp": [49.61, 96.69],
  "fusions/block-network-C.webp": [50.77, 96.85],
  "fusions/block-network-S.webp": [50.04, 96.85],
  "fusions/genesis-block-A.webp": [49.63, 96.85],
  "fusions/genesis-block-B.webp": [50.7, 96.69],
  "fusions/genesis-block-C.webp": [49.91, 96.85],
  "fusions/genesis-block-S.webp": [50.16, 96.69],
  "fusions/genesis-hbit-A.webp": [49.87, 96.85],
  "fusions/genesis-hbit-B.webp": [51.14, 96.85],
  "fusions/genesis-hbit-C.webp": [49.38, 96.69],
  "fusions/genesis-hbit-S.webp": [49.44, 96.69],
  "fusions/genesis-ledger-A.webp": [49.67, 96.85],
  "fusions/genesis-ledger-B.webp": [50.29, 96.85],
  "fusions/genesis-ledger-C.webp": [49.37, 96.85],
  "fusions/genesis-ledger-S.webp": [51.48, 96.69],
  "fusions/genesis-miner-A.webp": [52.3, 96.85],
  "fusions/genesis-miner-B.webp": [51.59, 96.69],
  "fusions/genesis-miner-C.webp": [50.32, 96.85],
  "fusions/genesis-miner-S.webp": [52.5, 96.69],
  "fusions/genesis-network-A.webp": [49.56, 96.69],
  "fusions/genesis-network-B.webp": [51.65, 96.85],
  "fusions/genesis-network-C.webp": [50.53, 96.85],
  "fusions/genesis-network-S.webp": [50.98, 96.69],
  "fusions/hbit-block-A.webp": [44, 96.69],
  "fusions/hbit-block-B.webp": [44, 96.69],
  "fusions/hbit-block-C.webp": [44, 96.69],
  "fusions/hbit-block-S.webp": [44, 96.38],
  "fusions/hbit-genesis-A.webp": [48.76, 96.85],
  "fusions/hbit-genesis-B.webp": [50.69, 96.85],
  "fusions/hbit-genesis-C.webp": [47.33, 96.69],
  "fusions/hbit-genesis-S.webp": [49.17, 96.69],
  "fusions/hbit-ledger-A.webp": [44, 96.69],
  "fusions/hbit-ledger-B.webp": [44, 96.69],
  "fusions/hbit-ledger-C.webp": [44, 96.69],
  "fusions/hbit-ledger-S.webp": [44, 96.69],
  "fusions/hbit-miner-A.webp": [50.32, 96.69],
  "fusions/hbit-miner-B.webp": [49.64, 96.69],
  "fusions/hbit-miner-C.webp": [49.96, 96.69],
  "fusions/hbit-miner-S.webp": [51.8, 96.69],
  "fusions/hbit-network-A.webp": [54.38, 96.69],
  "fusions/hbit-network-B.webp": [56, 96.69],
  "fusions/hbit-network-C.webp": [56, 96.85],
  "fusions/hbit-network-S.webp": [54.99, 96.85],
  "fusions/ledger-block-A.webp": [50.57, 95.77],
  "fusions/ledger-block-B.webp": [49.8, 95.31],
  "fusions/ledger-block-C.webp": [50.16, 93.62],
  "fusions/ledger-block-S.webp": [50.2, 95.92],
  "fusions/ledger-genesis-A.webp": [53.21, 95.46],
  "fusions/ledger-genesis-B.webp": [52.67, 95.31],
  "fusions/ledger-genesis-C.webp": [51.53, 95],
  "fusions/ledger-genesis-S.webp": [51.93, 94.69],
  "fusions/ledger-hbit-A.webp": [49.77, 94.23],
  "fusions/ledger-hbit-B.webp": [50.75, 95.62],
  "fusions/ledger-hbit-C.webp": [50.12, 94.38],
  "fusions/ledger-hbit-S.webp": [49.52, 95],
  "fusions/ledger-miner-A.webp": [48.44, 93.92],
  "fusions/ledger-miner-B.webp": [49.68, 93.62],
  "fusions/ledger-miner-C.webp": [49.08, 94.54],
  "fusions/ledger-miner-S.webp": [48.95, 94.85],
  "fusions/ledger-network-A.webp": [49.14, 94.38],
  "fusions/ledger-network-B.webp": [50.34, 93.62],
  "fusions/ledger-network-C.webp": [50.53, 95.77],
  "fusions/ledger-network-S.webp": [49.49, 95.62],
  "fusions/miner-block-A.webp": [48.71, 96.69],
  "fusions/miner-block-B.webp": [48.98, 96.69],
  "fusions/miner-block-C.webp": [50.83, 96.69],
  "fusions/miner-block-S.webp": [48, 96.69],
  "fusions/miner-genesis-A.webp": [48.39, 96.85],
  "fusions/miner-genesis-B.webp": [47.2, 96.85],
  "fusions/miner-genesis-C.webp": [47.46, 96.69],
  "fusions/miner-genesis-S.webp": [47.32, 96.85],
  "fusions/miner-hbit-A.webp": [50, 96.85],
  "fusions/miner-hbit-B.webp": [48.97, 96.69],
  "fusions/miner-hbit-C.webp": [51.26, 96.69],
  "fusions/miner-hbit-S.webp": [48.17, 96.69],
  "fusions/miner-ledger-A.webp": [50.03, 96.69],
  "fusions/miner-ledger-B.webp": [51.06, 96.85],
  "fusions/miner-ledger-C.webp": [51.59, 96.69],
  "fusions/miner-ledger-S.webp": [49, 96.69],
  "fusions/miner-network-A.webp": [49.09, 96.69],
  "fusions/miner-network-B.webp": [47.86, 96.85],
  "fusions/miner-network-C.webp": [49.54, 96.69],
  "fusions/miner-network-S.webp": [47.95, 96.69],
  "fusions/network-block-A.webp": [50.89, 96.69],
  "fusions/network-block-B.webp": [50.45, 96.69],
  "fusions/network-block-C.webp": [50.62, 96.69],
  "fusions/network-block-S.webp": [51.07, 96.69],
  "fusions/network-genesis-A.webp": [51.46, 96.69],
  "fusions/network-genesis-B.webp": [51.56, 96.69],
  "fusions/network-genesis-C.webp": [50.56, 96.85],
  "fusions/network-genesis-S.webp": [51.87, 96.85],
  "fusions/network-hbit-A.webp": [51.33, 96.69],
  "fusions/network-hbit-B.webp": [50.49, 96.69],
  "fusions/network-hbit-C.webp": [51.21, 96.69],
  "fusions/network-hbit-S.webp": [49.4, 96.69],
  "fusions/network-ledger-A.webp": [50.4, 96.69],
  "fusions/network-ledger-B.webp": [51.01, 96.69],
  "fusions/network-ledger-C.webp": [49.99, 96.69],
  "fusions/network-ledger-S.webp": [50, 96.69],
  "fusions/network-miner-A.webp": [48.69, 96.69],
  "fusions/network-miner-B.webp": [49.63, 96.85],
  "fusions/network-miner-C.webp": [48.79, 96.69],
  "fusions/network-miner-S.webp": [48.66, 96.85],
  "miner-articulated/Miner.webp": [49.59, 97.46],
  "original-ranks/block-A.webp": [49.27, 96.69],
  "original-ranks/block-B.webp": [48.46, 96.85],
  "original-ranks/block-C.webp": [49.95, 96.69],
  "original-ranks/block-S.webp": [49.19, 96.85],
  "original-ranks/genesis-A.webp": [49.86, 96.85],
  "original-ranks/genesis-B.webp": [48.69, 96.69],
  "original-ranks/genesis-C.webp": [48.17, 96.69],
  "original-ranks/genesis-S.webp": [50.81, 96.69],
  "original-ranks/hashbyte-A.webp": [50, 96.69, 1],
  "original-ranks/hashbyte-B.webp": [50, 96.69, 1],
  "original-ranks/hashbyte-C.webp": [50, 96.85, 1],
  "original-ranks/hashbyte-S.webp": [50, 96.69, 1],
  "original-ranks/ledger-A.webp": [50, 95, 1],
  "original-ranks/ledger-B.webp": [50, 94.85, 1],
  "original-ranks/ledger-C.webp": [50, 94.23, 1],
  "original-ranks/ledger-S.webp": [50, 95.31, 1],
  "original-ranks/miner-A.webp": [48.35, 96.85],
  "original-ranks/miner-B.webp": [50.12, 96.85],
  "original-ranks/miner-C.webp": [49.32, 96.69],
  "original-ranks/miner-S.webp": [50.09, 96.69],
  "original-ranks/network-A.webp": [51.55, 96.69],
  "original-ranks/network-B.webp": [50.9, 96.69],
  "original-ranks/network-C.webp": [51.51, 96.69],
  "original-ranks/network-S.webp": [50.76, 96.69]
};
// END TEAM PEDESTAL ANCHORS
function teamPedestalAnchor(entity) {
  const sprite = window.NewInterface?.entityArt?.(entity) || '';
  // Only measure the exact cutout on the stage, not its inventory illustration.
  return teamPedestalAnchors[sprite.replace(/^assets\/entities\//, '')] || [50, 97];
}
function TeamReplacementDialog({
  slot,
  current,
  roster,
  selected,
  busyIds,
  onChoose,
  onClose
}) {
  const dialogRef = useRef(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);
  const candidates = roster.filter(beast => current ? beast.id !== current.id : !selected.includes(beast.id));
  const title = current ? I.t('TEAM_SLOT_REPLACE_ENTITY', D.displayName(current)) : I.t('AR2_SLOT_EMPTY');
  const groups = [{
    key: 'TEAM_PICK_SWAP',
    entries: candidates.filter(b => selected.includes(b.id)).sort((a, b) => selected.indexOf(a.id) - selected.indexOf(b.id))
  }, {
    key: 'TEAM_PICK_RESERVE',
    entries: candidates.filter(b => !selected.includes(b.id))
  }];
  return /*#__PURE__*/React.createElement("dialog", {
    className: "team-replacement-dialog",
    ref: dialogRef,
    "aria-labelledby": "team-replacement-title",
    "aria-describedby": "team-replacement-role team-replacement-note",
    onClose: onClose,
    onClick: event => {
      if (event.target === event.currentTarget) {
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) {
          event.currentTarget.close();
        }
      }
    }
  }, /*#__PURE__*/React.createElement("header", {
    className: "team-replacement-heading"
  }, current && /*#__PURE__*/React.createElement(EntityImage, {
    entity: current,
    className: "team-replacement-current"
  }), /*#__PURE__*/React.createElement("div", {
    className: "team-replacement-heading-copy"
  }, /*#__PURE__*/React.createElement("span", {
    id: "team-replacement-role",
    className: "team-position-tag",
    "data-position": slot
  }, String(slot + 1).padStart(2, '0'), " \xB7 ", I.t(teamPositionKeys[slot])), /*#__PURE__*/React.createElement("h2", {
    id: "team-replacement-title"
  }, title)), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "button button-quiet team-picker-close",
    "aria-label": I.t('AR2_REPLACEMENT_CANCEL'),
    title: I.t('AR2_REPLACEMENT_CANCEL'),
    onClick: () => dialogRef.current.close()
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }, "\xD7"))), /*#__PURE__*/React.createElement("p", {
    id: "team-replacement-note",
    className: "team-replacement-note"
  }, I.t('TEAM_SLOT_TARGETING')), /*#__PURE__*/React.createElement("div", {
    className: "team-replacement-scroll"
  }, groups.filter(group => group.entries.length > 0).map(group => /*#__PURE__*/React.createElement("section", {
    className: "team-picker-group",
    key: group.key
  }, /*#__PURE__*/React.createElement("h3", null, I.t(group.key), " ", /*#__PURE__*/React.createElement("span", null, group.entries.length)), /*#__PURE__*/React.createElement("div", {
    className: "team-replacement-list"
  }, group.entries.map(beast => {
    const position = selected.indexOf(beast.id);
    const busy = busyIds.has(beast.id);
    const rank = beast.rank || 'C',
      rarity = beast.rarity || 'Common';
    const palette = entityPalette(beast);
    return /*#__PURE__*/React.createElement("button", _extends({
      key: beast.id,
      type: "button",
      className: "team-replacement-option",
      "data-entity-id": beast.id,
      "data-swap": position >= 0
    }, palette, {
      style: {
        ...palette.style,
        '--pick-rank': D.RANK_COLORS[rank] || '#b9c9d0',
        '--pick-rarity': D.RARITY_COLORS[rarity] || '#b9c9d0'
      },
      disabled: busy,
      onClick: () => {
        onChoose(beast);
        dialogRef.current.close();
      }
    }), /*#__PURE__*/React.createElement(EntityImage, {
      entity: beast,
      className: "team-replacement-art"
    }), /*#__PURE__*/React.createElement("span", {
      className: "team-replacement-copy"
    }, /*#__PURE__*/React.createElement("strong", null, /*#__PURE__*/React.createElement(EntityLabel, {
      entity: beast
    })), /*#__PURE__*/React.createElement("span", {
      className: "team-picker-meta"
    }, /*#__PURE__*/React.createElement("span", {
      className: "team-picker-rank"
    }, I.t('FG_RANK'), " ", /*#__PURE__*/React.createElement("b", null, rank)), /*#__PURE__*/React.createElement("small", null, I.t('TAL_TIER', beast.level))), /*#__PURE__*/React.createElement("span", {
      className: "team-picker-rarity"
    }, /*#__PURE__*/React.createElement("span", {
      "aria-hidden": "true"
    }, '◆'.repeat((D.RARITY_ORDER[rarity] ?? 0) + 1)), " ", I.t(rarity)), /*#__PURE__*/React.createElement("span", {
      className: "team-picker-action"
    }, busy ? I.t('TEAM_BUSY_EXP') : position >= 0 ? I.t('TEAM_SLOT_SWAP', I.t(teamPositionKeys[position])) : I.t(current ? 'TEAM_SLOT_REPLACE' : 'TEAM_SLOT_ADD'))), /*#__PURE__*/React.createElement("span", {
      className: "team-picker-arrow",
      "aria-hidden": "true"
    }, busy ? '–' : position >= 0 ? '⇄' : '›'));
  })))), !candidates.some(beast => !busyIds.has(beast.id)) && /*#__PURE__*/React.createElement("p", {
    className: "team-picker-empty"
  }, I.t('AR2_REPLACEMENT_NONE'))));
}
function DesignTeam({
  sorted,
  busyIds,
  designate,
  children
}) {
  const {
    g,
    actions,
    toast
  } = window.useFA();
  const [replacement, setReplacement] = useState(null),
    [focus, setFocus] = useState(null);
  const [paused, setPaused] = useState(false),
    [flat, setFlat] = useState(false);
  const stage = useRef(null),
    actionButtons = useRef([]);
  const selected = g.selected.map(id => g.roster.find(b => b.id === id));
  const entity = g.roster.find(b => b.id === focus);
  const hasExpedition = sorted.some(b => busyIds.has(b.id));
  const dnd = window.FA_ARENA_DND?.PortraitGrip ? window.FA_ARENA_DND : null;
  const canMove = g.selected.length === 3 && new Set(g.selected).size === 3 && selected.every(b => b && !busyIds.has(b.id));
  const direct = canMove && dnd;
  const Lineup = direct ? dnd.Lineup : 'div';
  const Station = direct ? dnd.Station : 'article';
  const PortraitButton = direct ? dnd.PortraitGrip : 'button';
  function reorder(from, to) {
    const ids = g.selected;
    if (!canMove || !ids.every(id => g.roster.some(b => b.id === id) && !busyIds.has(id)) || from < 0 || from > 2 || to < 0 || to > 2 || from === to) return;
    actions.pvpReorderDefense(from, to);
    window.FA_SFX?.play("equip");
  }
  useEffect(() => {
    import(new URL('assets/25d/equipe-relief.js?v=' + window.FA_ASSET_V, document.baseURI).href).catch(() => {});
  }, []);
  function openReplacement(slot) {
    setReplacement({
      slot,
      occupantId: g.selected[slot]
    });
  }
  function closeReplacement() {
    setReplacement(null);
    actionButtons.current[replacement.slot]?.focus({
      preventScroll: true
    });
  }
  function place(beast) {
    const {
      slot,
      occupantId
    } = replacement;
    if (slot > g.selected.length || g.selected[slot] !== occupantId) return;
    if (busyIds.has(beast.id)) {
      toast(I.t('EXP_ERR_bete_en_expedition'), 'bad');
      return;
    }
    const from = g.selected.indexOf(beast.id);
    if (from >= 0) {
      if (slot < g.selected.length) actions.pvpReorderDefense(from, slot);
    } else if (slot === g.selected.length) actions.toggleSelect(beast.id);else actions.replaceSelected(slot, beast.id);
    if (from !== slot) window.FA_SFX?.play("equip");
  }
  return /*#__PURE__*/React.createElement(React.Fragment, null, window.FA_LOCAL_PREVIEW && /*#__PURE__*/React.createElement(FusionPreviewControls, null), /*#__PURE__*/React.createElement("section", {
    className: "play-team-stage team25 design-team-stage",
    ref: stage,
    "data-paused": paused || g.options.reducedMotion ? 'true' : 'false',
    "data-flat": flat ? 'true' : 'false',
    "data-amount": "0.72",
    "data-guide": "team-stage"
  }, /*#__PURE__*/React.createElement("div", {
    className: "play-stage-heading"
  }, /*#__PURE__*/React.createElement("span", {
    className: "section-label"
  }, I.t('NI_TRIO')), /*#__PURE__*/React.createElement("span", {
    className: "play-stage-rule"
  }, I.t('PLAY_COLLECTION'), " ", /*#__PURE__*/React.createElement("b", null, window.FA_LOCAL_PREVIEW ? '—' : g.roster.length))), canMove && /*#__PURE__*/React.createElement("div", {
    className: "team-direct-hint"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("strong", null, I.t('TEAM_MOVE_TITLE')), /*#__PURE__*/React.createElement("p", null, I.t(direct ? 'TEAM_MOVE_DIRECT_HINT' : 'TEAM_MOVE_PICKER')))), /*#__PURE__*/React.createElement(Lineup, _extends({
    className: "play-trio",
    "data-guide": "team-grid"
  }, direct ? {
    as: 'div',
    direct: true,
    selected: g.selected,
    canDrag: true,
    labels: teamPositionKeys.map(key => I.t(key)),
    names: selected.map(D.displayName),
    lang: g.lang,
    onReorder: reorder
  } : {}), /*#__PURE__*/React.createElement(Backdrop, {
    view: "team",
    className: "decor-team-backdrop"
  }), teamPositionKeys.map((key, i) => {
    const member = selected[i],
      role = I.t(key),
      nextEmpty = i === g.selected.length;
    const name = member ? D.displayName(member) : I.t('TEAM_SLOT_FREE');
    const action = I.t(member ? 'TEAM_SLOT_REPLACE' : 'TEAM_SLOT_ADD');
    const actionLabel = [action, role, member && name].filter(Boolean).join(' · ');
    const anchor = member ? teamPedestalAnchor(member) : null;
    return /*#__PURE__*/React.createElement(Station, _extends({
      className: "play-trio-member",
      key: key,
      "data-slot": i,
      "data-occupied": !!member
    }, entityPalette(member), direct ? {
      as: "article",
      slot: i,
      disabled: false,
      lang: g.lang,
      visualOnly: true
    } : {}), /*#__PURE__*/React.createElement(PortraitButton, _extends({
      type: "button",
      className: "play-entity-art stage-slot",
      disabled: !member && !nextEmpty
    }, direct ? {
      unitName: name
    } : {}, {
      "data-hovering": anchor?.[2] === 1 || undefined,
      style: anchor && {
        '--team-anchor-x': anchor[0] + '%',
        '--team-anchor-y': anchor[1] + '%'
      },
      onClick: () => member ? setFocus(member.id) : openReplacement(i),
      "aria-label": member ? I.t('PLAY_INSPECT') + ' ' + name : actionLabel,
      "aria-haspopup": "dialog"
    }), member ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("span", {
      "aria-hidden": "true",
      className: "team-ground-shadow"
    }), /*#__PURE__*/React.createElement(EntityImage, {
      entity: member,
      className: "play-entity-image stage-entity",
      sprite: true
    })) : /*#__PURE__*/React.createElement("span", {
      className: "team-empty-marker",
      "aria-hidden": "true"
    }, "+")), /*#__PURE__*/React.createElement("div", {
      className: "play-member-caption"
    }, /*#__PURE__*/React.createElement("span", null, role), /*#__PURE__*/React.createElement("strong", null, member ? /*#__PURE__*/React.createElement(EntityLabel, {
      entity: member
    }) : name)), (member || nextEmpty) && /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "button button-quiet team-slot-action",
      ref: node => {
        actionButtons.current[i] = node;
      },
      "data-next-empty": nextEmpty || undefined,
      "aria-label": actionLabel,
      "aria-haspopup": "dialog",
      onClick: () => openReplacement(i)
    }, action));
  })), /*#__PURE__*/React.createElement("div", {
    className: "play-stage-footer" + (window.FA_LOCAL_PREVIEW ? "" : " play-stage-footer-player")
  }, window.FA_LOCAL_PREVIEW && /*#__PURE__*/React.createElement("div", {
    className: "design-stage-controls"
  }, /*#__PURE__*/React.createElement("button", {
    "aria-pressed": paused,
    onClick: () => setPaused(!paused)
  }, I.t(paused ? 'NI_RESUME' : 'NI_PAUSE')), /*#__PURE__*/React.createElement("button", {
    "aria-pressed": flat,
    onClick: () => setFlat(!flat)
  }, I.t(flat ? 'NI_MOTION' : 'NI_FIXED')), /*#__PURE__*/React.createElement("span", null, I.t('TEAM_SELECTED', g.selected.length))), !window.FA_LOCAL_PREVIEW && /*#__PURE__*/React.createElement("div", {
    className: "team-command-state",
    "data-ready": g.selected.length === 3
  }, /*#__PURE__*/React.createElement("span", {
    className: "team-command-nodes",
    "aria-hidden": "true"
  }, [0, 1, 2].map(i => /*#__PURE__*/React.createElement("i", {
    key: i,
    className: i < g.selected.length ? 'is-filled' : ''
  }))), /*#__PURE__*/React.createElement("span", null, I.t(g.selected.length === 3 ? 'TEAM_FORMATION_READY' : 'TEAM_FORMATION_PENDING'))), /*#__PURE__*/React.createElement("button", {
    className: "button button-primary",
    disabled: g.selected.length !== 3,
    "data-guide": "team-enter",
    onClick: () => actions.setView('fosse')
  }, I.t('PLAY_READY'), " ", /*#__PURE__*/React.createElement(Icon, null)))), replacement && /*#__PURE__*/React.createElement(TeamReplacementDialog, {
    slot: replacement.slot,
    current: selected[replacement.slot],
    selected: g.selected,
    roster: sorted,
    busyIds: busyIds,
    onChoose: place,
    onClose: closeReplacement
  }), /*#__PURE__*/React.createElement("section", {
    className: "play-collection"
  }, /*#__PURE__*/React.createElement("div", {
    className: "play-section-head"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
    className: "section-label"
  }, I.t('PLAY_CATALOGUE')), /*#__PURE__*/React.createElement("h2", null, g.roster.some(b => D.fusionArtKey(b)) ? {
    FR: 'Les entités et leurs fusions',
    EN: 'Entities and their fusions',
    ZH: '实体与融合'
  }[g.lang] || I.t('PLAY_CATALOGUE_SUB') : I.t('PLAY_CATALOGUE_SUB'))), window.FA_LOCAL_PREVIEW && /*#__PURE__*/React.createElement("span", {
    className: "play-note"
  }, I.t('TEAM_COUNT', g.roster.length))), /*#__PURE__*/React.createElement("div", {
    className: "play-catalogue"
  }, sorted.map(b => {
    const busy = busyIds.has(b.id);
    return /*#__PURE__*/React.createElement("article", _extends({
      key: b.id
    }, entityPalette(b), {
      className: 'play-catalogue-item has-rank-card ' + (D.fusionArtKey(b) ? 'has-fusion-card ' : '') + (g.selected.includes(b.id) ? 'is-selected' : ''),
      "data-expedition": busy || undefined
    }), (hasExpedition || busy) && /*#__PURE__*/React.createElement("div", {
      className: "team-expedition-slot",
      "aria-hidden": busy ? undefined : true
    }, busy && /*#__PURE__*/React.createElement("div", {
      className: "team-expedition-status"
    }, /*#__PURE__*/React.createElement(DirectoryGlyph, {
      name: "expeditions"
    }), /*#__PURE__*/React.createElement("span", null, I.t('TEAM_BUSY_EXP')))), /*#__PURE__*/React.createElement(window.CreatureCard, {
      beast: b,
      nameContent: /*#__PURE__*/React.createElement(EntityLabel, {
        entity: b
      }),
      inspect: () => setFocus(b.id),
      inspectLabel: I.t("PLAY_INSPECT") + " " + D.displayName(b)
    }), g.championBeastId === b.id && /*#__PURE__*/React.createElement("small", null, I.t("CHAMP_IS")));
  }))), /*#__PURE__*/React.createElement("section", {
    className: "design-team-extras"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "design-totem-link",
    onClick: () => actions.setView('lien')
  }, /*#__PURE__*/React.createElement("span", {
    className: "team-extra-icon team-captain-portrait"
  }, /*#__PURE__*/React.createElement("img", {
    src: window.FA_TOTEM_UI?.totemArt(g.totem) || 'assets/totem-sealed.webp',
    alt: ""
  })), /*#__PURE__*/React.createElement("span", {
    className: "team-extra-copy"
  }, /*#__PURE__*/React.createElement("small", null, I.t('LINK_CAPTAIN')), /*#__PURE__*/React.createElement("strong", null, g.totem ? window.FA_TOTEM_UI.tierName(g.totem.tier) : '–')), /*#__PURE__*/React.createElement("span", {
    className: "team-captain-chevron"
  }, /*#__PURE__*/React.createElement(Icon, null))), children), entity && /*#__PURE__*/React.createElement(window.Modal, {
    onClose: () => setFocus(null)
  }, /*#__PURE__*/React.createElement("div", _extends({
    className: "entity-detail"
  }, entityPalette(entity)), /*#__PURE__*/React.createElement("div", {
    className: "entity-detail-art"
  }, entity.type === 'NETWORK' && !D.fusionArtKey(entity) ? /*#__PURE__*/React.createElement("img", {
    className: "entity-original-portrait",
    src: "assets/original-evolutions/network-full-body-original.webp",
    alt: D.displayName(entity),
    width: 960,
    height: 1280,
    draggable: false
  }) : /*#__PURE__*/React.createElement(EntityImage, {
    entity: entity
  })), /*#__PURE__*/React.createElement("div", {
    className: "entity-detail-content"
  }, /*#__PURE__*/React.createElement("span", {
    className: "section-label"
  }, /*#__PURE__*/React.createElement(EntityLabel, {
    entity: entity,
    codes: true
  }), " \xB7 ", I.t(entity.rarity)), /*#__PURE__*/React.createElement("h2", null, /*#__PURE__*/React.createElement(EntityLabel, {
    entity: entity
  })), /*#__PURE__*/React.createElement(EntityLore, {
    key: entity.id,
    entity: entity
  }), /*#__PURE__*/React.createElement(EntitySignature, {
    entity: entity
  }), /*#__PURE__*/React.createElement(window.CreatureCard, {
    beast: entity,
    showXp: true,
    compact: true
  }), /*#__PURE__*/React.createElement("div", {
    className: "detail-links"
  }, /*#__PURE__*/React.createElement(window.DesignRelicSlot, {
    beast: entity
  }), /*#__PURE__*/React.createElement(window.DesignCoreSlot, {
    beast: entity
  }), /*#__PURE__*/React.createElement(window.DesignTalentSlot, {
    beast: entity
  }), /*#__PURE__*/React.createElement("button", {
    className: "button button-quiet",
    disabled: g.championBeastId === entity.id,
    onClick: () => designate(entity)
  }, I.t(g.championBeastId === entity.id ? 'CHAMP_IS' : 'CHAMP_DESIGNATE'), " ", /*#__PURE__*/React.createElement(Icon, null)))), window.FA_LOCAL_PREVIEW === true && /*#__PURE__*/React.createElement("section", {
    className: "decor-rank-gallery"
  }, /*#__PURE__*/React.createElement("h3", null, I.t('DS_RANK_ART')), /*#__PURE__*/React.createElement("div", {
    className: "decor-rank-cards"
  }, D.RANK_LIST.map(rank => /*#__PURE__*/React.createElement("figure", {
    key: rank,
    style: {
      '--rank-accent': D.RANK_COLORS[rank]
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: D.artFor({
      ...entity,
      rank
    }),
    alt: D.displayName(entity) + ' · ' + rank,
    loading: "lazy",
    decoding: "async"
  }), /*#__PURE__*/React.createElement("figcaption", null, I.t('FG_RANK'), " ", rank))))))));
}
function DesignForgeDemo({
  kind,
  operation
}) {
  const {
    g
  } = window.useFA();
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[c]);
  const UI = {
    t: (...a) => I.t(...a),
    esc,
    asset: p => window.FA_ASSET_URL(p),
    icon: () => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>',
    entityImage: (type, cls = '') => `<img class="${esc(cls)}" src="${window.NewInterface.entityArt({
      type
    })}" alt="${esc(D.TYPE_LABEL[type])}">`
  };
  return /*#__PURE__*/React.createElement("section", {
    className: "forge-demo-banner"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
    className: "section-label"
  }, I.t('DEMO_LABEL')), /*#__PURE__*/React.createElement("h2", null, I.t('DEMO_HUB')), /*#__PURE__*/React.createElement("p", null, I.t('DEMO_HUB_BODY'))), /*#__PURE__*/React.createElement("button", {
    className: "button button-primary",
    onClick: () => window.DesignDemo.open({
      kind,
      operation: operation === "summon" ? "invoke" : operation === "rangs" ? "fusion" : operation === "fragments" ? "invoke" : operation
    }, {
      lang: g.lang,
      reducedMotion: g.options.reducedMotion
    }, UI)
  }, I.t('DEMO_OPEN'), " ", /*#__PURE__*/React.createElement(Icon, null)));
}
Object.assign(window, {
  DesignHeader,
  DesignNav,
  DesignTeam,
  DesignForgeDemo,
  DesignBackdrop: Backdrop,
  DesignIcon: Icon
});
window.NewFrame = DesignFrame;
function DesignDemoButton({
  kind,
  operation,
  item
}) {
  const {
    g
  } = window.useFA();
  if (!window.FA_LOCAL_PREVIEW) return null;
  function open() {
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[c]);
    const UI = {
      t: (...a) => I.t(...a),
      esc,
      asset: p => window.FA_ASSET_URL(p),
      icon: () => '<svg viewBox="0 0 24 24"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>',
      entityImage: (type, cls = '') => `<img class="${esc(cls)}" src="${window.NewInterface.entityArt({
        type
      })}" alt="${esc(D.TYPE_LABEL[type])}">`
    };
    window.DesignDemo.open({
      kind,
      operation,
      item
    }, {
      lang: g.lang,
      reducedMotion: g.options.reducedMotion
    }, UI);
  }
  return /*#__PURE__*/React.createElement("button", {
    className: "button button-quiet",
    onClick: open
  }, I.t(operation === 'purchase' ? 'DA_PURCHASE_DEMO_BUTTON' : 'DEMO_OPEN'), " ", /*#__PURE__*/React.createElement(Icon, null));
}
window.DesignDemoButton = DesignDemoButton;
})();
