/* Généré par tools/precompile.mjs depuis leaderboard.jsx — NE PAS ÉDITER. */
(function () {
/* ============================================================
   FRACTAL ARENA — Leaderboard (écran classement)
   ============================================================ */
const {
  useState,
  useEffect,
  useRef
} = React;
const {
  useFA,
  cx,
  fmt,
  SectionHead,
  LpBadge,
  MarqueeName
} = window;
const I18N = window.FA_I18N;
const LU = window.FA_LB_LIVE_UI;

// Cadence du classement vivant : re-fetch toutes les 20 s tant que l'ecran est
// ouvert (cache serveur 15 s — on voit les chiffres bouger sans marteler l'API).
const LIVE_POLL_MS = 20_000;
const FLASH_MS = 1600;
const SECTIONS = {
  compet: [["wins", "LB_TAB_WINS"], ["collection", "LB_TAB_POWER"]],
  eco: [["earned", "LB_TAB_EARNED"], ["buyback", "LB_TAB_BUYBACK"]],
  lp: [["lp", "LB_TAB_LP"]]
};

// Classement des fournisseurs de liquidité (GET /lp/leaderboard, public).
// Pas de polling : une position LP bouge à l'échelle de la journée, un fetch à
// l'ouverture suffit. 503 = InSwap injoignable → message dédié plutôt qu'un
// classement faussement vide.
function LpBoard({
  myWallet
}) {
  const {
    actions
  } = useFA();
  const [st, setSt] = useState({
    loading: true,
    holders: [],
    error: false,
    unavailable: false
  });
  useEffect(() => {
    let alive = true;
    actions.fetchLpLeaderboard().then(r => {
      if (!alive) return;
      if (!r.ok) {
        setSt({
          loading: false,
          holders: [],
          error: !r.unavailable,
          unavailable: !!r.unavailable
        });
        return;
      }
      setSt({
        loading: false,
        holders: r.holders,
        error: false,
        unavailable: false
      });
    });
    return () => {
      alive = false;
    };
  }, []);
  const short = a => a && a.length > 12 ? a.slice(0, 6) + "…" + a.slice(-4) : a || "";
  return /*#__PURE__*/React.createElement("div", null, st.loading && /*#__PURE__*/React.createElement("div", {
    className: "muted",
    style: {
      textAlign: "center",
      padding: 24
    }
  }, I18N.t("LB_LOADING")), st.unavailable && /*#__PURE__*/React.createElement("div", {
    className: "muted",
    style: {
      textAlign: "center",
      padding: 24,
      color: "var(--alert)"
    }
  }, I18N.t("LP_LB_UNAVAILABLE")), st.error && /*#__PURE__*/React.createElement("div", {
    className: "muted",
    style: {
      textAlign: "center",
      padding: 24,
      color: "var(--alert)"
    }
  }, I18N.t("LB_ERROR")), !st.loading && !st.error && !st.unavailable && /*#__PURE__*/React.createElement("div", {
    className: "lb-list"
  }, st.holders.length === 0 && /*#__PURE__*/React.createElement("div", {
    className: "muted",
    style: {
      textAlign: "center",
      padding: 24
    }
  }, I18N.t("LB_EMPTY")), st.holders.map((h, i) => /*#__PURE__*/React.createElement("div", {
    key: h.address,
    className: cx("lb-row", h.address === myWallet && "mine", i < 3 && "top" + (i + 1))
  }, /*#__PURE__*/React.createElement("span", {
    className: "lb-rank"
  }, "#", i + 1), /*#__PURE__*/React.createElement("span", {
    className: "lb-name lb-name-flex"
  }, h.tier && /*#__PURE__*/React.createElement(LpBadge, {
    tier: h.tier,
    fa: h.fa,
    size: 16
  }), h.name ? /*#__PURE__*/React.createElement(MarqueeName, null, h.name) : /*#__PURE__*/React.createElement("span", {
    className: "mono"
  }, short(h.address))), /*#__PURE__*/React.createElement("span", {
    className: "lb-val"
  }, fmt(h.fa))))));
}
function Leaderboard() {
  const {
    g,
    actions
  } = useFA();
  const [board, setBoard] = useState("wins");
  const [st, setSt] = useState({
    board: null,
    loading: true,
    top: [],
    you: null,
    error: false
  });
  const [flash, setFlash] = useState(new Set());
  const prevTopRef = useRef(null);
  const flashTimerRef = useRef(null);
  useEffect(() => {
    // L'onglet LP a son propre fetch (LpBoard) : pas de /leaderboard?board=lp,
    // et surtout pas le polling 20 s — la donnée vient d'InSwap, pas du jeu.
    if (board === "lp") return undefined;
    let alive = true;
    prevTopRef.current = null;
    setFlash(new Set());
    setSt(s => ({
      ...s,
      loading: true,
      error: false
    }));

    // silencieux = refresh du polling : pas de spinner, mais un flash sur les
    // lignes dont la valeur ou le rang a bouge — c'est ce qui rend le live visible.
    const load = silencieux => actions.fetchLeaderboard(board).then(r => {
      if (!alive) return;
      if (!r.ok) {
        if (!silencieux) setSt({
          board,
          loading: false,
          top: [],
          you: null,
          error: true
        });
        return;
      }
      if (silencieux) {
        const changed = LU.diffChanges(prevTopRef.current, r.top);
        if (changed.size > 0) {
          setFlash(changed);
          if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
          flashTimerRef.current = setTimeout(() => {
            if (alive) setFlash(new Set());
          }, FLASH_MS);
        }
      }
      prevTopRef.current = r.top;
      setSt({
        board,
        loading: false,
        top: r.top,
        you: r.you,
        error: false
      });
    }).catch(() => {
      if (!alive) return;
      if (!silencieux) setSt({
        board,
        loading: false,
        top: [],
        you: null,
        error: true
      });
    });
    load(false);
    const id = setInterval(() => load(true), LIVE_POLL_MS);
    return () => {
      alive = false;
      clearInterval(id);
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    };
  }, [board]);

  // E3 (D10/M4, emplacement 5) : « c'est toi » se décide sur l'identifiant opaque servi par le
  // classement (`player_id`), avec repli sur l'adresse tronquée tant que le serveur sert les deux
  // (phase 1). Le repli est indispensable : sans lui, un serveur plus ancien afficherait une liste
  // où personne n'est jamais soi.
  const myShort = g.wallet ? g.wallet.slice(0, 6) + "…" + g.wallet.slice(-4) : "";
  const estMoi = row => g.publicId && row.player_id ? row.player_id === g.publicId : row.wallet_short === myShort;

  /* Combien de jetons 3D ANIMÉS (un canvas WebGL chacun) une liste peut porter.
     Les onglets Victoires / Puissance / Gains / Buyback affichaient le jeton en
     image alors que l'onglet LP l'anime : le même palier avait deux aspects selon
     l'onglet. On anime donc partout, mais sous plafond : au-delà, le navigateur
     lâche des contextes WebGL (le plus ancien est perdu, le badge devient noir) —
     les G2 en trop gardent le jeton, en image fixe. */
  const LIVE_3D_MAX = 8;
  const live3d = new Set();
  for (const r of st.top || []) {
    if (r.tier === "G2" && live3d.size < LIVE_3D_MAX) live3d.add(LU.rowKey(r));
  }
  const boards = Object.values(SECTIONS).flat();
  const category = boards.find(([id]) => id === board)?.[1] || "LB_TITLE";
  const isLP = board === "lp";
  const loading = st.loading || st.board !== board;
  const ownTop = !isLP && !loading && !st.error ? st.top.find(estMoi) : null;
  const myRank = !isLP && !loading && !st.error ? ownTop || st.you : null;
  const symbols = {
    wins: "M4 20l6-6 4 4 7-10 M14 8h7v7",
    collection: "M12 2 21 7v10l-9 5-9-5V7z M3 7l9 5 9-5 M12 12v10",
    earned: "M4 20v-5h4v5 M10 20V9h4v11 M16 20V4h4v16",
    buyback: "M20 11a8 8 0 1 0-2 7 M20 4v7h-7",
    lp: "M12 2C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-13z M9 16a3 3 0 0 0 3 3"
  };
  const linkRoot = String(window.FA_API_URL || "");
  return /*#__PURE__*/React.createElement("section", {
    className: "rank-ledger",
    "aria-labelledby": "rank-ledger-title"
  }, /*#__PURE__*/React.createElement("header", {
    className: "rank-banner"
  }, /*#__PURE__*/React.createElement("div", {
    className: "rank-heading"
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/nav-icons/leaderboard.png",
    width: "54",
    height: "54",
    alt: ""
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
    className: "rank-kicker"
  }, I18N.t("LB_TITLE")), /*#__PURE__*/React.createElement("h2", {
    id: "rank-ledger-title"
  }, I18N.t(category)), board === "wins" && /*#__PURE__*/React.createElement("p", null, I18N.t("LB_WINS_PIT")))), !isLP && myRank?.rank != null && /*#__PURE__*/React.createElement("div", {
    className: "rank-self"
  }, /*#__PURE__*/React.createElement("span", null, I18N.t("LB_PREVIEW_PERSONAL_RANK")), /*#__PURE__*/React.createElement("strong", null, "#", myRank.rank))), /*#__PURE__*/React.createElement("div", {
    className: "rank-filters",
    role: "group",
    "aria-label": I18N.t("LB_TITLE")
  }, boards.map(([id, key]) => /*#__PURE__*/React.createElement("button", {
    key: id,
    type: "button",
    "aria-pressed": board === id,
    onClick: () => setBoard(id)
  }, /*#__PURE__*/React.createElement("svg", {
    "aria-hidden": "true",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.5",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }, /*#__PURE__*/React.createElement("path", {
    d: symbols[id]
  })), I18N.t(key)))), /*#__PURE__*/React.createElement("section", {
    className: "rank-data",
    "aria-label": I18N.t(category)
  }, /*#__PURE__*/React.createElement("div", {
    className: "rank-columns"
  }, /*#__PURE__*/React.createElement("span", null, I18N.t("LB_PREVIEW_RANK")), /*#__PURE__*/React.createElement("span", null, I18N.t(isLP ? "LB_WALLET_COL" : "LB_PREVIEW_PLAYER")), /*#__PURE__*/React.createElement("span", null, I18N.t(isLP ? "LB_LP_VALUE_COL" : category))), isLP && /*#__PURE__*/React.createElement(LpBoard, {
    myWallet: g.wallet
  }), !isLP && loading && /*#__PURE__*/React.createElement("p", {
    className: "rank-message",
    role: "status"
  }, I18N.t("LB_LOADING")), !isLP && !loading && st.error && /*#__PURE__*/React.createElement("p", {
    className: "rank-message",
    role: "status"
  }, I18N.t("LB_ERROR")), !isLP && !loading && !st.error && /*#__PURE__*/React.createElement("div", {
    className: "rank-rows"
  }, !st.top.length && /*#__PURE__*/React.createElement("p", {
    className: "rank-message"
  }, I18N.t("LB_EMPTY")), st.top.map(row => {
    const isMine = estMoi(row),
      ago = LU.formatAgo(row.ago_s);
    const trend = row.delta == null ? 'new' : row.delta > 0 ? 'up' : row.delta < 0 ? 'down' : 'stable';
    const trendLabel = I18N.t("LB_DELTA_" + trend.toUpperCase(), Math.abs(row.delta || 0));
    return /*#__PURE__*/React.createElement("div", {
      key: LU.rowKey(row),
      className: cx("lb-row", isMine && "mine", row.rank <= 3 && "top" + row.rank),
      "data-flash": flash.has(LU.rowKey(row))
    }, /*#__PURE__*/React.createElement("div", {
      className: "rank-position"
    }, /*#__PURE__*/React.createElement("span", {
      className: "lb-rank"
    }, "#", row.rank), /*#__PURE__*/React.createElement("span", {
      className: "rank-delta " + trend,
      title: trendLabel,
      "aria-label": trendLabel
    }, trend === 'new' ? '•' : trend === 'stable' ? '–' : (trend === 'up' ? '↑' : '↓') + Math.abs(row.delta))), /*#__PURE__*/React.createElement("div", {
      className: "rank-identity"
    }, /*#__PURE__*/React.createElement("div", {
      className: "lb-name lb-name-flex"
    }, row.tier && /*#__PURE__*/React.createElement(LpBadge, {
      tier: row.tier,
      size: 16,
      flat: !live3d.has(LU.rowKey(row))
    }), /*#__PURE__*/React.createElement(MarqueeName, null, row.name)), (row.live || ago || isMine) && /*#__PURE__*/React.createElement("div", {
      className: "rank-presence"
    }, isMine && /*#__PURE__*/React.createElement("b", null, I18N.t("LB_YOU")), row.live ? /*#__PURE__*/React.createElement("span", {
      className: "rank-online"
    }, I18N.t("LB_CURRENTLY_PLAYING")) : ago && /*#__PURE__*/React.createElement("span", null, ago.n === null ? I18N.t(ago.key) : I18N.t(ago.key, ago.n)))), /*#__PURE__*/React.createElement("span", {
      className: "lb-val"
    }, row.value));
  }), st.you && !ownTop && /*#__PURE__*/React.createElement("div", {
    className: "lb-row mine rank-outside"
  }, /*#__PURE__*/React.createElement("div", {
    className: "rank-position"
  }, /*#__PURE__*/React.createElement("span", {
    className: "lb-rank"
  }, "#", st.you.rank)), /*#__PURE__*/React.createElement("div", {
    className: "lb-name lb-name-flex"
  }, /*#__PURE__*/React.createElement(LpBadge, {
    tier: g.lpTier,
    size: 16
  }), /*#__PURE__*/React.createElement("b", null, I18N.t("LB_YOU"))), /*#__PURE__*/React.createElement("span", {
    className: "lb-val"
  }, st.you.value)))), /*#__PURE__*/React.createElement("footer", {
    className: "rank-links"
  }, /*#__PURE__*/React.createElement("a", {
    href: linkRoot + "/elo",
    target: "_blank",
    rel: "noreferrer"
  }, I18N.t("LB_ELO_LINK"), " ", /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }, "\u2197")), /*#__PURE__*/React.createElement("a", {
    href: linkRoot + "/live",
    target: "_blank",
    rel: "noreferrer"
  }, I18N.t("LB_LIVE_LINK"), " ", /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }, "\u2197"))));
}
Object.assign(window, {
  Leaderboard
});
})();
