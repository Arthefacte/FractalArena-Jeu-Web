/* Généré par tools/precompile.mjs depuis quests.jsx — NE PAS ÉDITER. */
(function () {
/* ============================================================
   FRACTAL ARENA — Écran Quêtes quotidiennes
   ============================================================ */
const {
  useState,
  useEffect
} = React;
const {
  useFA,
  cx,
  SectionHead,
  TokenIcon,
  DiscoveryFinish
} = window;
const I18N = window.FA_I18N;
const ACC = window.FA_ACCOUNT;
const Q_LABEL = {
  wins: "Q_WINS",
  paid: "Q_PAID",
  chat: "Q_CHAT"
};
const QW_LABEL = {
  w_pvp: "QW_PVP",
  w_tower: "QW_TOWER",
  w_fosse: "QW_FOSSE"
};

// Parcours de découverte. Même forme que ci-dessus : les six identifiants
// viennent du serveur (discovery.js), les libellés sont résolus ici.
const D_LABEL = {
  d_win: "DISC_D_WIN",
  d_paid: "DISC_D_PAID",
  d_level: "DISC_D_LEVEL",
  d_camp: "DISC_D_CAMP",
  d_tower: "DISC_D_TOWER",
  d_pvp: "DISC_D_PVP"
};
function fmtCountdown(sec) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor(sec % 3600 / 60);
  return h + "h " + String(m).padStart(2, "0") + "m";
}
function fmtCountdownWeek(sec) {
  const d = Math.floor(sec / 86400);
  const h = Math.floor(sec % 86400 / 3600);
  return d + "j " + String(h).padStart(2, "0") + "h";
}
function Quests() {
  const {
    g,
    actions
  } = useFA();
  const [st, setSt] = useState({
    loading: true,
    error: false,
    data: null
  });
  const [claiming, setClaiming] = useState(null);
  const [reset, setReset] = useState(0);
  const [resetW, setResetW] = useState(0);
  const load = () => {
    setSt(s => ({
      ...s,
      loading: true,
      error: false
    }));
    actions.fetchQuests().then(r => {
      if (r.ok) {
        setSt({
          loading: false,
          error: false,
          data: r.data
        });
        setReset(r.data.reset_in_seconds);
        setResetW(r.data.weekly ? r.data.weekly.week_ends_in : 0);
      } else setSt({
        loading: false,
        error: true,
        data: null
      });
    }).catch(() => {
      setSt({
        loading: false,
        error: true,
        data: null
      });
    });
  };
  useEffect(() => {
    load();
  }, []);
  useEffect(() => {
    if (!st.data) return;
    // Décompte arrondi côté serveur : relire après la vraie relève UTC.
    const delays = [st.data.reset_in_seconds, st.data.weekly?.week_ends_in].filter(n => Number.isFinite(n) && n >= 0);
    if (!delays.length) return;
    const timer = setTimeout(load, (Math.min(...delays) + 2) * 1000);
    return () => clearTimeout(timer);
  }, [st.data]);
  useEffect(() => {
    const id = setInterval(() => {
      setReset(s => s > 0 ? s - 1 : 0);
      setResetW(s => s > 0 ? s - 1 : 0);
    }, 1000);
    return () => clearInterval(id);
  }, []);
  const onClaim = async id => {
    setClaiming(id);
    let r;
    try {
      const period = id.startsWith("rw_") ? st.data?.weekly?.week_key : id.startsWith("r_") ? st.data?.date : undefined;
      r = await actions.claimQuest(id, period);
      if (r.reason === "retry") r = await actions.claimQuest(id, period);
    } finally {
      setClaiming(null);
    }
    if (r.ok || r.reason === "quest_period_changed" || r.reason === "quest_not_active") load();
  };

  // --- Parcours de découverte ---
  // L'état vient entièrement du serveur, y compris l'éligibilité : le parcours
  // n'est proposé qu'aux comptes créés sans wallet, et c'est le serveur qui en
  // décide (discovery.js). On ne le déduit jamais de l'état client.
  const [disc, setDisc] = useState(null);
  const [claimingDisc, setClaimingDisc] = useState(null);
  const [finish, setFinish] = useState(false);
  const loadDisc = () => actions.discoveryState().then(r => {
    if (r.ok) setDisc(r.data);
    return r.ok ? r.data : null;
  }).catch(() => null);
  useEffect(() => {
    loadDisc();
  }, []);
  const onClaimDisc = async id => {
    setClaimingDisc(id);
    let r;
    try {
      r = await actions.claimDiscovery(id);
    } finally {
      setClaimingDisc(null);
    }
    if (!r.ok) return;
    // Recharger depuis le serveur plutôt que de patcher localement : une seule
    // source de vérité, et la progression des autres étapes a pu bouger.
    const apres = await loadDisc();
    // La sixième étape vient d'être réclamée : le volet crypto s'ouvre de
    // lui-même. C'est le seul moment où le joueur est là, et jusqu'ici la seule
    // porte était un bandeau qu'il pouvait avoir fermé pour 24 h.
    if (ACC.discoveryNextAction(apres, g.linkedWallet, g.accountKind === ACC.KIND_UNISAT)) setFinish(true);
  };

  // Ce qu'il reste à faire du volet crypto, décidé par le serveur (null = rien).
  const etapeCrypto = ACC.discoveryNextAction(disc, g.linkedWallet, g.accountKind === ACC.KIND_UNISAT);

  // Visible tant qu'il reste une étape à réclamer, OU une étape crypto à faire :
  // un tutoriel terminé ne doit plus occuper l'écran, mais un parcours fini dont
  // le portefeuille n'est pas lié doit garder sa porte — sans elle, le joueur
  // n'avait plus que le bandeau fermable pour y accéder.
  // Une étape PASSÉE d'office (rail de la première session : trois échecs) ferme sa
  // ligne comme une étape réclamée — sans quoi le panneau resterait affiché à vie,
  // avec une étape que le joueur ne pourrait jamais valider.
  const showDisc = !!(disc && disc.eligible && disc.steps.length > 0 && (!disc.steps.every(s => s.claimed || s.skipped) || etapeCrypto));
  const d = st.data;
  return /*#__PURE__*/React.createElement(window.DesignQuests, {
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
    retry: load
  });
}
Object.assign(window, {
  Quests
});
})();
