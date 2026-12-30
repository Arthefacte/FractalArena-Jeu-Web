/* Généré par tools/precompile.mjs depuis arene.jsx — NE PAS ÉDITER. */
(function () {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/* ============================================================
   FRACTAL ARENA — Écran Arène (PvP classé)
   ============================================================ */
const {
  useState,
  useEffect,
  useRef
} = React;
const D = window.FA_DATA,
  I18N = window.FA_I18N;
const {
  useFA,
  cx,
  fmt,
  presetLabel,
  rarityLabel,
  AreneBattle,
  PostureSelect,
  FaText
} = window;
const AU = window.FA_ARENE_UI;

/* ---- Aide de l'Arène : le bandeau de règles -------------------------------
   Pourquoi (27/10/2026). L'Arène a été livrée sans mode d'emploi. Un joueur
   arrivé à 14 victoires / 3 défaites demandait pourquoi il n'était que 6e avec
   1 029 d'ELO : rien à l'écran ne dit que l'ELO paie selon l'adversaire et non
   selon le nombre de victoires, ni qu'il repart à 1 000 chaque semaine. Le
   bandeau dit ces règles une fois, puis se ferme pour de bon.
   Fermeture retenue sur le COMPTE (ui_state.arene_help_seen, OR côté serveur) :
   lire les règles sur son ordinateur ne doit pas les faire réapparaître sur le
   téléphone. Repli localStorage uniquement pour la seconde où l'état du compte
   n'est pas encore arrivé — même schéma que guide.jsx.
   Les NOMBRES cités viennent tous du serveur (jamais en dur ici) : un prix
   recopié dans le client ment dès qu'on le règle côté serveur. */
const HELP_SEEN_KEY = "fractal_arena_arene_help_v1";
function helpLsGet(k, dflt) {
  try {
    const v = localStorage.getItem(k);
    return v == null ? dflt : JSON.parse(v);
  } catch (e) {
    return dflt;
  }
}
function helpLsSet(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch (e) {}
}
function AreneHelp({
  pvp,
  onClose,
  initiallyOpen
}) {
  const s = pvp.season || {};
  // Un serveur d'avant cette livraison ne connaît pas encore ces champs : mieux vaut
  // un tiret qu'un « undefined » ou un chiffre inventé par le client.
  const num = v => v == null || !Number.isFinite(Number(v)) ? "—" : Number(v);
  const lines = [I18N.t("AR2_HELP_DEFENSE", num(pvp.heal_cost)), s.paid_repeat_human === true ? I18N.t("AR2_HELP_PAID_REPEAT", num(s.free_per_day), num(pvp.fa_cost)) : I18N.t("AR2_HELP_ATTACKS", num(s.free_per_day), num(pvp.fa_cost)), I18N.t("AR2_HELP_POOL", num(pvp.refresh_cost)), I18N.t("AR2_HELP_ELO", num(s.elo_daily_limit)), I18N.t("AR2_HELP_LADDER", num(s.elo_start))];
  return /*#__PURE__*/React.createElement("details", {
    className: "arene-field-rules",
    "data-fa": "arene-aide",
    open: initiallyOpen || undefined
  }, /*#__PURE__*/React.createElement("summary", null, /*#__PURE__*/React.createElement("span", {
    className: "arene-field-rule-icon",
    "aria-hidden": "true"
  }, "?"), /*#__PURE__*/React.createElement("span", null, I18N.t("AR2_HELP_TITLE")), /*#__PURE__*/React.createElement("span", {
    className: "arene-field-rule-arrow",
    "aria-hidden": "true"
  }, "\u2304")), /*#__PURE__*/React.createElement("div", {
    className: "arene-field-rule-body"
  }, /*#__PURE__*/React.createElement("ul", null, lines.map((line, i) => /*#__PURE__*/React.createElement("li", {
    key: i
  }, line))), /*#__PURE__*/React.createElement("button", {
    className: "btn sm",
    "data-fa": "arene-aide-close",
    onClick: onClose
  }, I18N.t("AR2_HELP_CLOSE"))));
}

// E3 (clôture de l'audit complet 2026-09, D10/M4, emplacement 5) : « c'est toi » se décide sur
// l'identifiant OPAQUE, avec repli sur l'adresse tant que le serveur sert les deux (phase 1). Une
// seule fonction, pour que l'arène et son classement répondent la même chose.
function estMoi(row, g) {
  if (!row) return false;
  if (g.publicId && row.player_id) return row.player_id === g.publicId;
  return !!row.wallet && row.wallet === g.wallet;
}
function TeamPreview({
  team
}) {
  const list = Array.isArray(team) ? team.slice(0, 3) : [];
  return /*#__PURE__*/React.createElement("div", {
    className: "flex gap8",
    style: {
      flexWrap: "nowrap"
    }
  }, list.map((b, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    className: "oct-sm",
    style: {
      width: 40,
      height: 40,
      overflow: "hidden",
      border: "1px solid var(--line)"
    }
  }, D.ART[b.image_key] ? /*#__PURE__*/React.createElement("img", {
    src: D.artFor(b),
    alt: "",
    style: {
      width: "100%",
      height: "100%",
      objectFit: "contain"
    },
    draggable: "false",
    onError: e => {
      const fb = D.ART[b.image_key];
      if (fb && !e.currentTarget.dataset.fb) {
        e.currentTarget.dataset.fb = "1";
        e.currentTarget.src = fb;
      }
    }
  }) : null)));
}
function UnifiedArenaRanking({
  ranking,
  opponents,
  realRankAttacks,
  canAttack,
  busy,
  onChallenge
}) {
  const available = new Map((opponents || []).filter(o => o.opponent_id && Array.isArray(o.team) && o.team.length === 3).map(o => [o.opponent_id, o]));
  const rows = ranking?.ranking || [];
  const me = ranking?.me;
  return /*#__PURE__*/React.createElement("section", {
    className: "arene-field-panel arene-field-ladder arene-unified-ranking",
    "data-fa": "arene-unified-ranking"
  }, /*#__PURE__*/React.createElement("h2", null, I18N.t("AR2_UNIFIED_TITLE")), /*#__PURE__*/React.createElement("p", {
    className: "arene-unified-sub"
  }, I18N.t(realRankAttacks ? "AR2_REAL_RANK_SUB" : ranking?.rank_duels ? ranking.rank_by_elo ? "AR2_RANK_ELO_SUB" : "AR2_RANK_DUEL_SUB" : "AR2_UNIFIED_SUB")), me && /*#__PURE__*/React.createElement("p", {
    className: "arene-unified-me"
  }, I18N.t("AR2_UNIFIED_POSITION", me.rank, me.rating)), !ranking ? /*#__PURE__*/React.createElement("p", {
    role: "status"
  }, I18N.t("AR2_UNIFIED_UNAVAILABLE")) : rows.length === 0 ? /*#__PURE__*/React.createElement("p", {
    role: "status"
  }, I18N.t("AR2_UNIFIED_EMPTY")) : /*#__PURE__*/React.createElement("ol", {
    className: "arene-field-ranks",
    "aria-label": I18N.t("AR2_UNIFIED_TITLE")
  }, rows.map(row => {
    const self = row.opponent_kind === "human" && row.player_id === me?.player_id;
    const agent = row.opponent_kind === "agent";
    const opponent = available.get(row.player_id);
    // La ligne publique n'autorise jamais un combat. Seule la carte délivrée
    // dans /pvp/opponents fait foi (l'équipe et le jeton serveur restent requis).
    const matched = opponent && (agent ? opponent.opponent_kind === "agent" || opponent.agent === true : opponent.opponent_kind !== "agent" && opponent.agent !== true);
    return /*#__PURE__*/React.createElement("li", {
      key: row.opponent_kind + ":" + row.player_id,
      className: "arene-field-rank arene-unified-row",
      "aria-current": self ? "true" : undefined,
      "data-opponent-kind": row.opponent_kind
    }, /*#__PURE__*/React.createElement("span", {
      className: "arene-unified-place"
    }, "#", row.rank), /*#__PURE__*/React.createElement("span", {
      className: "arene-unified-name"
    }, /*#__PURE__*/React.createElement("b", null, row.name), /*#__PURE__*/React.createElement("span", {
      className: "arene-unified-kind"
    }, I18N.t(agent ? "AR2_AGENT_TAG" : "AR2_UNIFIED_HUMAN"))), /*#__PURE__*/React.createElement("span", {
      className: "arene-unified-elo"
    }, /*#__PURE__*/React.createElement("b", null, row.rating), /*#__PURE__*/React.createElement("span", null, "Elo \xB7 ", row.wins, "\u2013", row.losses)), !self && matched && /*#__PURE__*/React.createElement("button", {
      className: "btn arene-ladder-attack",
      disabled: busy || !canAttack,
      onClick: () => onChallenge(opponent),
      title: opponent.rank_duel ? I18N.t(ranking?.rank_by_elo ? "AR2_RANK_ELO_INFO" : "AR2_RANK_DUEL_INFO") : opponent.friendly ? I18N.t("AR2_FRIENDLY_INFO") : undefined
    }, /*#__PURE__*/React.createElement(window.IllustratedMark, {
      name: "arena-attack",
      size: 18
    }), I18N.t(opponent.rank_duel ? "AR2_RANK_DUEL" : opponent.friendly ? "AR2_FRIENDLY" : "AR2_ATTACK")), !self && !matched && (ranking?.rank_duels ? row.rank < me?.rank : agent || row.rank === me?.rank - 1) && /*#__PURE__*/React.createElement("span", {
      className: "arene-unified-unavailable"
    }, I18N.t(realRankAttacks ? "AR2_REAL_RANK_UNAVAILABLE" : "AR2_UNIFIED_NO_MATCH")));
  })), /*#__PURE__*/React.createElement("p", {
    className: "arene-unified-sub"
  }, I18N.t(realRankAttacks ? "AR2_REAL_RANK_REWARDS" : ranking?.rank_duels ? ranking.rank_by_elo ? "AR2_RANK_ELO_REWARDS" : "AR2_RANK_DUEL_REWARDS" : "AR2_UNIFIED_REWARDS")));
}
function Arene() {
  const {
    g,
    actions,
    toast
  } = useFA();
  const pvp = g.pvp || {};
  const [entry, setEntry] = useState("free");
  const [busy, setBusy] = useState(false);
  const attackLock = useRef(false); // verrou synchrone anti double-clic (le state `busy` ne se met à jour qu'au re-render)
  const [result, setResult] = useState(null);
  const [pick, setPick] = useState(null); // { target, revanche, ids:[id,id,id], oppTeam, posture, oppPosture } ou null
  const [nowTs, setNowTs] = useState(Date.now());
  const [defPosture, setDefPosture] = useState("equilibre");
  // Arène V2 : seule une défense confirmée par le serveur ouvre les adversaires.
  // undefined = lecture en cours ; null = absence explicite (404), jamais une panne réseau.
  const [myDefense, setMyDefense] = useState(undefined);
  const [defenseError, setDefenseError] = useState(null);
  // Fenêtre de l'historique des paiements (25/10/2026). La liste était étalée sous les
  // saisons : le fondateur a tranché — « pas très joli, étalé là comme ça, ça serait mieux
  // que ce soit un truc que tu cliques et qu'après tu scroll pour regarder ».
  const [histOpen, setHistOpen] = useState(false);
  // Combats subis (25/10/2026) : même traitement que l'historique des paiements —
  // la liste étalée repoussait le classement hors de l'écran.
  const [combatsOpen, setCombatsOpen] = useState(false);
  const [replacementIndex, setReplacementIndex] = useState(null);
  // Aide de l'Arène : ouverte tant que le compte ne l'a pas fermée (cf. AreneHelp).
  // Déclarée EN DERNIER, après tous les états existants : le harnais des tests Arène
  // (test/arene-provenance.test.js) injecte la défense par POSITION dans la liste des
  // useState — glisser un état au milieu décale l'injection et casse des tests qui n'ont
  // rien à voir. Ajouter ici, jamais avant.
  const [helpSeen, setHelpSeen] = useState(() => helpLsGet(HELP_SEEN_KEY, false) === true);
  const [ticketPaid, setTicketPaid] = useState(false);
  const [rankNeedsRefresh, setRankNeedsRefresh] = useState(false);
  const helpFromAccount = useRef(false);
  const helpOpenedByPlayer = useRef(false);
  // L'état du COMPTE ne s'applique qu'une fois — sinon « Règles » se refermerait tout
  // seul au prochain re-render de g.uiState.
  useEffect(() => {
    if (helpFromAccount.current) return;
    if (g.uiState && g.uiState.arene_help_seen === true) {
      helpFromAccount.current = true;
      setHelpSeen(true);
    }
  }, [g.uiState]);
  function closeHelp() {
    setHelpSeen(true);
    helpLsSet(HELP_SEEN_KEY, true);
    actions.pushUiState({
      arene_help_seen: true
    });
  }
  const defenseRequest = useRef(0);
  const defenseLock = useRef(false);
  const recoveryChecked = useRef(null);
  const seasonFlipTried = useRef(false); // anti-rafale : une seule tentative + backoff

  // An expired rank offer may require a new board, but never refresh a fight
  // that already has a replay open. The ordinary replay-close path is unchanged.
  useEffect(() => {
    if (!rankNeedsRefresh || result) return;
    setRankNeedsRefresh(false);
    actions.pvpRefresh();
  }, [rankNeedsRefresh, result]);
  const paidRepeatHuman = pvp.season?.paid_repeat_human === true;
  const entryFaLabel = Number.isSafeInteger(pvp.fa_cost) && pvp.fa_cost > 0 ? I18N.t("AR2_FA", pvp.fa_cost) : null;
  const serverError = code => (code === "plafond_couple" && paidRepeatHuman || code === "cooldown_couple" && pvp.rankAttacks) && entryFaLabel ? I18N.t("AR2_ERR_PAIR_LIMIT_PAID", entryFaLabel) : I18N.localizeServerError(code, {
    pair_limit: pvp.pair_limit
  });
  async function loadMyDefense() {
    const request = ++defenseRequest.current;
    try {
      const r = await actions.pvpDefenseOf(g.publicId || g.wallet);
      if (request !== defenseRequest.current) return;
      if (r && r.status === 404 && r.error === "pas_de_fantome") {
        setMyDefense(null);
        setDefenseError(null);
        setPick(null);
      } else if (r && r.ok && Array.isArray(r.team) && r.team.length === 3) {
        setMyDefense(r);
        setDefenseError(null);
        setDefPosture(r.posture || "equilibre");
      } else {
        setDefenseError(r && r.error || "network");
      }
    } catch (e) {
      if (request === defenseRequest.current) setDefenseError("network");
    }
  }

  // E4 : mon propre identifiant opaque quand il est là — la route accepte les deux formes
  // (adresse ou identifiant), et l'identifiant n'apprend rien sur moi si la requête traînait.
  useEffect(() => {
    setMyDefense(undefined);
    setDefenseError(null);
    setTicketPaid(false);
    setReplacementIndex(null);
    recoveryChecked.current = null;
    if (g.wallet) {
      loadMyDefense();
      actions.pvpRefresh().then(() => actions.pvpAttacksSeen());
    }
    return () => {
      ++defenseRequest.current;
    };
  }, [g.wallet, g.publicId]);
  // Historique des paiements de saison : la donnée vit dans pvp_season_archive, elle
  // n'était visible nulle part. Lue avec l'écran, indépendamment du popup.
  useEffect(() => {
    if (g.wallet) actions.pvpPrizesHistory();
  }, [g.wallet]);
  // Historique de la Tour : même logique, lu à l'ouverture de l'écran pour que le bouton
  // affiche son compteur sans attendre un clic.
  useEffect(() => {
    if (g.authToken) actions.towerPrizesHistory();
  }, [g.authToken]);
  useEffect(() => {
    const id = setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  // Bascule auto en mode jouable quand l'heure d'ouverture est atteinte.
  // Sans garde, chaque client martelait pvpRefresh() (5 fetchs) à CHAQUE seconde
  // tant que le serveur n'avait pas basculé `live` (audit web 2026-09-08, P2#10).
  // Une seule tentative, puis on n'insiste que toutes les ~30 s.
  useEffect(() => {
    const open = pvp.season && pvp.season.live === false && Date.now() >= Number(pvp.season.starts_at);
    if (!open) return;
    if (seasonFlipTried.current && Date.now() - seasonFlipTried.current < 30000) return;
    seasonFlipTried.current = Date.now();
    actions.pvpRefresh();
  }, [nowTs]);
  const defenseReady = g.selected.length === 3;
  // Comme l'onglet Équipe, partir uniquement du roster actif renvoyé par le serveur.
  const rankedRoster = AU.rankedRoster(g.roster);
  const replacements = rankedRoster.filter(b => !g.selected.includes(b.id));
  const formationPositions = ["AR2_FORMATION_FRONT", "AR2_FORMATION_MIDDLE", "AR2_FORMATION_BACK"];
  // Optional dnd-kit: the original list, replacement buttons and arrows remain usable without it.
  const arenaDnd = window.FA_ARENA_DND;
  const DndLineup = arenaDnd?.Lineup || "ol";
  const DndStation = arenaDnd?.Station || "li";
  const DndGrip = arenaDnd?.Grip;
  const canDragDefense = !!DndGrip && !busy && defenseReady && new Set(g.selected).size === 3 && g.selected.every(id => g.roster.some(b => b && b.id === id));
  function onDragDefenseSwap(from, to) {
    if (!canDragDefense || !Number.isInteger(from) || !Number.isInteger(to) || from < 0 || from > 2 || to < 0 || to > 2 || from === to) return;
    actions.pvpReorderDefense(from, to);
    setReplacementIndex(null);
  }
  const currentReplacement = replacementIndex === null ? null : g.roster.find(b => b.id === g.selected[replacementIndex]);
  const myDefensePosted = !!myDefense;
  const defense = AU.defenseStatus(myDefense, nowTs);
  const defensePostedDate = AU.defensePostedDate(myDefense && myDefense.posted_at, I18N.getLang());
  const canAttack = myDefensePosted && defense.hpKnown && !defense.down && !defenseError && !pvp.me_defense_down;
  const healCostKnown = pvp.heal_cost != null && Number.isFinite(Number(pvp.heal_cost));
  const refreshCostKnown = pvp.refresh_cost != null && Number.isFinite(Number(pvp.refresh_cost));
  const sc = AU.seasonCountdown(pvp.season, nowTs);
  // L'échéance invite à RELIRE la défense : elle ne rend jamais des PV côté client.
  useEffect(() => {
    const deadline = myDefense && myDefense.down_until;
    if (!deadline || defense.remainingMs > 0 || recoveryChecked.current === deadline) return;
    recoveryChecked.current = deadline;
    loadMyDefense();
  }, [nowTs, myDefense && myDefense.down_until]);
  // La lecture de défense peut confirmer une relève après celle du classement.
  // Relire alors son blocage global pour ne pas garder les attaques verrouillées.
  useEffect(() => {
    if (pvp.me_defense_down && defense.hpKnown && !defense.down) actions.pvpRefresh();
  }, [pvp.me_defense_down, myDefense]);
  function onChooseReplacement(id) {
    if (busy || replacementIndex === null || g.selected.includes(id) || !g.roster.some(b => b.id === id)) return;
    if (defenseReady) actions.replaceSelected(replacementIndex, id);else actions.toggleSelect(id);
    setReplacementIndex(null);
  }
  function onTakeTopThree() {
    setDesignTab("defense");
    if (busy || rankedRoster.length < 3) return;
    actions.selectTopThree();
    setReplacementIndex(null);
  }

  // Rafraîchit la liste d'adversaires : le serveur fait tourner le vivier (un tour gratuit par
  // fenêtre de 24 h, puis payant) et on relit la tranche suivante.
  async function onRefreshList() {
    if (busy || defenseLock.current || attackLock.current || !myDefensePosted || defenseError || !(pvp.refresh_free > 0) && !refreshCostKnown) return;
    defenseLock.current = true;
    setBusy(true);
    try {
      const r = await actions.pvpRefreshList();
      if (!r || !r.ok) {
        toast(serverError(r && r.error || null), "bad");
        return;
      }
      await actions.pvpRefresh();
      await loadMyDefense();
      toast(r.charged > 0 ? I18N.t("AR2_REFRESH_PAID", r.charged) : I18N.t("AR2_REFRESH_OK"), "good");
    } catch (e) {
      toast(serverError("network"), "bad");
    } finally {
      defenseLock.current = false;
      setBusy(false);
    }
  }
  async function onSetDefense() {
    if (busy || defenseLock.current || attackLock.current) return;
    if (!defenseReady) {
      toast(I18N.t("AR2_NO_DEFENSE"), "bad");
      return;
    }
    defenseLock.current = true;
    setBusy(true);
    try {
      const r = await actions.pvpSetDefense(defPosture);
      if (r && r.ok) {
        await loadMyDefense();
        await actions.pvpRefresh();
        toast(I18N.t("AR2_SET_DEFENSE"), "good");
      } else {
        toast(serverError(r && r.error), "bad");
        if (r && (r.error === "pas_de_defense" || r.error === "defense_tombee")) await loadMyDefense();
      }
    } catch (e) {
      toast(serverError("network"), "bad");
    } finally {
      defenseLock.current = false;
      setBusy(false);
    }
  }
  async function onHeal() {
    if (busy || defenseLock.current || attackLock.current || !canAttack || defense.full || !healCostKnown) return;
    defenseLock.current = true;
    setBusy(true);
    const request = ++defenseRequest.current;
    try {
      const r = await actions.pvpHeal();
      if (request !== defenseRequest.current) return;
      if (r && r.ok) {
        setMyDefense(d => d && {
          ...d,
          hp_left: r.hp_left,
          hp_max: r.hp_max
        });
        toast(I18N.t("AR2_HEAL_OK"), "good");
      } else {
        toast(serverError(r && r.error), "bad");
        await loadMyDefense();
      }
    } catch (e) {
      toast(serverError("network"), "bad");
    } finally {
      defenseLock.current = false;
      setBusy(false);
    }
  }

  // Une carte d'AGENT (ladder unifié, 27/10/2026) se reconnaît à `opponent_kind`
  // (`attack_path` est le miroir résolu par le serveur, `agent` reste là pour un serveur
  // qui ne publierait que l'ancien marqueur). Une seule fonction : la carte et le clic
  // doivent répondre la même chose.
  function estAgent(o) {
    return !!o && (o.opponent_kind === "agent" || o.attack_path === "agent" || o.agent === true);
  }
  async function onPickOpponent(o, revanche) {
    if (busy || attackLock.current || defenseLock.current || !canAttack) return;
    attackLock.current = true;
    setBusy(true);
    const request = defenseRequest.current;
    try {
      const ref = o.opponent_id || o.player_id || o.wallet;
      const agent = estAgent(o);
      // Carte d'agent : l'équipe de la carte est DÉJÀ résolue par le serveur, et
      // `/pvp/defense/:ref` ne connaît que les humains (`resoudreRef` rend null sur un
      // uuid → 400 wallet_invalide). Sans ce raccourci, une carte d'agent affichait
      // « Adversaire invalide. » et le combat était impossible. La posture d'un agent
      // reste inconnue : le serveur ne l'expose jamais (c'est son pari caché).
      if (agent || o.friendly || o.rank_duel || o.rank_attack) {
        setPick({
          target: ref,
          revanche: false,
          agent,
          friendly: o.friendly === true,
          rankDuel: o.rank_duel === true,
          rankAttack: o.rank_attack === true,
          opponentName: o.name,
          ids: [...g.selected],
          oppTeam: o.team || [],
          posture: g.options?.posture || "equilibre",
          oppPosture: null
        });
        return;
      }
      const r = await actions.pvpDefenseOf(ref);
      if (request !== defenseRequest.current) return;
      if (!r || !r.ok) {
        toast(serverError(r && r.error === "pas_de_fantome" ? "cible_sans_fantome" : r && r.error), "bad");
        return;
      }
      setPick({
        target: ref,
        revanche,
        ids: [...g.selected],
        oppTeam: r.team || o.team,
        posture: g.options?.posture || "equilibre",
        oppPosture: r.posture || null
      });
    } catch (e) {
      toast(serverError("network"), "bad");
    } finally {
      attackLock.current = false;
      setBusy(false);
    }
  }
  async function onAttack(target, useRevanche, attackers, myPosture, enemyPosture, friendly = false, friendlyOpponentName, rankDuel = false) {
    if (attackLock.current || defenseLock.current || busy || !canAttack) return; // bloque aussi une défense tombée pendant la sélection
    if (!friendly && !rankDuel && !useRevanche && entry === "ticket" && !ticketMode.available) return;
    attackLock.current = true;
    setBusy(true);
    setTicketPaid(false);
    try {
      const prev = g.pvp && typeof g.pvp.rating === "number" ? g.pvp.rating : null;
      const r = await actions.pvpAttack(target, rankDuel ? "rank" : friendly ? "friendly" : useRevanche ? "revanche" : entry, attackers, myPosture);
      if (!r || !r.ok) {
        toast(serverError(r && (r.error || r.reason) || null), "bad");
        if (r && (r.error === "pas_de_defense" || r.error === "defense_tombee")) await loadMyDefense();
        if (r?.error === "rank_duel_position_changed") setRankNeedsRefresh(true);
        return;
      }
      const delta = Number.isSafeInteger(r.elo_delta) ? r.elo_delta : prev != null && typeof r.rating === "number" ? r.rating - prev : null;
      const myTeam = (attackers || g.selected).map(id => g.roster.find(b => b.id === id)).filter(Boolean);
      setResult({
        ...r,
        opponent_name: r.opponent_name || (friendly || rankDuel ? friendlyOpponentName : undefined),
        delta,
        p1Team: myTeam,
        p2Team: r.enemy || [],
        p1Posture: myPosture || "equilibre",
        p2Posture: enemyPosture || null
      });
      // Pas de refresh PvP ici (différé au onClose du rejeu) : rafraîchir maintenant
      // mettrait à jour le pill ELO du header et le ladder pendant le combat → résultat spoilé.
    } catch (e) {
      toast(serverError("network"), "bad");
    } finally {
      attackLock.current = false;
      setBusy(false);
    }
  }
  const arenaOpponents = pvp.unified?.rank_duels ? pvp.rankOpponents || [] : [...(pvp.opponents || []).slice(0, 6), ...(pvp.friendlyOpponents || []).slice(0, 2)];
  const higherOpponents = (pvp.rankOpponents || []).filter(o => o.rank_attack === true);
  const rankById = new Map((pvp.unified?.ranking || []).map(o => [o.player_id, o.rank]));
  const listOpponents = [...new Map([...higherOpponents.sort((a, b) => (rankById.get(a.opponent_id) ?? Infinity) - (rankById.get(b.opponent_id) ?? Infinity)), ...(pvp.opponents || []).filter(o => !higherOpponents.some(h => h.opponent_id === o.opponent_id))].map(o => [o.opponent_id || o.wallet, o])).values()].slice(0, 6);
  const seasonMs = pvp.season ? Number(pvp.season.ends_at) - Date.now() : 0;
  const modes = AU.entryModes(pvp, g);
  const ticketMode = modes.find(m => m.key === "ticket");
  const [designTab, setDesignTab] = useState("opponents");
  return /*#__PURE__*/React.createElement("div", {
    className: "design-arena-content"
  }, /*#__PURE__*/React.createElement("div", {
    className: "play-arena-top"
  }, /*#__PURE__*/React.createElement("div", {
    className: "tabs"
  }, [['opponents', 'PLAY_OPPONENTS'], ['ranking', 'AR2_LADDER'], ['defense', 'PLAY_DEFENSE'], ['history', 'PLAY_HISTORY']].map(([key, label]) => /*#__PURE__*/React.createElement("button", {
    key: key,
    className: 'tab ' + (designTab === key ? 'is-active' : ''),
    "aria-pressed": designTab === key,
    onClick: () => setDesignTab(key)
  }, I18N.t(label)))), /*#__PURE__*/React.createElement("div", {
    className: "play-arena-metrics"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex gap8 wrap"
  }, myDefensePosted && /*#__PURE__*/React.createElement("span", {
    className: "pill",
    style: {
      color: AU.leagueColor(pvp.league)
    }
  }, AU.leagueLabel(pvp.league)), myDefensePosted && /*#__PURE__*/React.createElement("span", {
    className: "pill",
    style: {
      color: "var(--elec)"
    }
  }, "ELO ", pvp.rating != null ? pvp.rating : "—"), /*#__PURE__*/React.createElement("span", {
    className: "pill arene-field-quota"
  }, I18N.t("AR2_QUOTA_LABEL", pvp.free_remaining ?? "—")), pvp.season && /*#__PURE__*/React.createElement("span", {
    className: "pill",
    style: {
      color: "var(--gold)"
    }
  }, I18N.t("AR2_SEASON", pvp.season.season), " \xB7 ", I18N.t("AR2_ENDS_IN", AU.fmtCountdown(seasonMs))), myDefensePosted && /*#__PURE__*/React.createElement("button", {
    className: "btn sm",
    "data-guide": "arene-refresh",
    disabled: busy || !!defenseError || !(pvp.refresh_free > 0) && !refreshCostKnown,
    onClick: onRefreshList
  }, I18N.t("AR2_REFRESH"), " \xB7 ", (pvp.refresh_free || 0) > 0 ? I18N.t("AR2_REFRESH_FREE") : refreshCostKnown ? `${pvp.refresh_cost} FA` : "—"), helpSeen && /*#__PURE__*/React.createElement("button", {
    className: "btn sm",
    "data-fa": "arene-aide-open",
    onClick: () => {
      helpOpenedByPlayer.current = true;
      setHelpSeen(false);
    }
  }, I18N.t("AR2_HELP_SHOW"))))), !helpSeen && /*#__PURE__*/React.createElement(AreneHelp, {
    pvp: pvp,
    onClose: closeHelp,
    initiallyOpen: helpOpenedByPlayer.current
  }), ticketPaid && /*#__PURE__*/React.createElement("div", {
    className: "panel oct mono",
    "data-fa": "arene-entry-paid",
    role: "status",
    style: {
      border: "1px solid var(--success)",
      color: "var(--success)",
      padding: 14,
      marginBottom: 14,
      fontSize: 12
    }
  }, I18N.t("AR2_TICKET_PAID", ticketMode.count)), defenseError ? /*#__PURE__*/React.createElement("div", {
    className: "panel oct",
    role: "alert",
    style: {
      border: "1px solid var(--alert)",
      padding: 20,
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement("p", null, I18N.t("AR2_DEFENSE_ERROR")), /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      marginBottom: 12
    }
  }, serverError(defenseError)), /*#__PURE__*/React.createElement("button", {
    className: "btn btn-elec",
    disabled: busy,
    onClick: loadMyDefense
  }, I18N.t("AR2_DEFENSE_RETRY"))) : myDefense === undefined ? /*#__PURE__*/React.createElement("div", {
    className: "panel oct",
    role: "status",
    style: {
      padding: 20,
      marginBottom: 14
    }
  }, I18N.t("AR2_DEFENSE_LOADING")) : myDefense === null ? /*#__PURE__*/React.createElement("div", {
    className: "panel oct",
    "data-fa": "arene-entry",
    style: {
      border: "1px solid var(--elec)",
      padding: 24,
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement("h2", {
    className: "h2",
    style: {
      color: "var(--elec)",
      marginBottom: 12
    }
  }, I18N.t("AR2_ENTRY_TITLE")), /*#__PURE__*/React.createElement("p", {
    style: {
      color: "var(--text-dim)",
      lineHeight: 1.6
    }
  }, I18N.t("AR2_ENTRY_HINT")), /*#__PURE__*/React.createElement("div", {
    className: "flex gap12 wrap",
    style: {
      marginTop: 16
    }
  }, /*#__PURE__*/React.createElement("button", {
    className: "btn btn-elec",
    onClick: () => actions.setView("team")
  }, I18N.t("AR2_OPEN_TEAM")), /*#__PURE__*/React.createElement("button", {
    className: "btn",
    disabled: busy,
    onClick: () => {
      setDesignTab("defense");
      setReplacementIndex(0);
    }
  }, I18N.t("AR2_CHOOSE_THREE")))) : null, myDefensePosted && !defenseError && AU.defenseOutdated(myDefense) && /*#__PURE__*/React.createElement("div", {
    className: "panel oct",
    "data-fa": "arene-defense-outdated",
    role: "status",
    style: {
      border: "1px solid var(--gold)",
      padding: 14,
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      color: "var(--gold)",
      fontSize: 12,
      lineHeight: 1.6
    }
  }, I18N.t("AR2_DEFENSE_OUTDATED")), /*#__PURE__*/React.createElement("div", {
    className: "flex gap8 wrap",
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement("button", {
    className: "btn btn-elec sm",
    disabled: busy,
    onClick: () => actions.setView("team")
  }, I18N.t("AR2_OPEN_TEAM")), /*#__PURE__*/React.createElement("button", {
    className: "btn sm",
    disabled: busy || rankedRoster.length < 3,
    onClick: onTakeTopThree
  }, I18N.t("AR2_TAKE_TOP_THREE")))), designTab === 'defense' && /*#__PURE__*/React.createElement("section", {
    className: "play-defense-stage",
    "aria-labelledby": "arene-defense-title"
  }, /*#__PURE__*/React.createElement("div", {
    className: "arene-defense-console"
  }, /*#__PURE__*/React.createElement("header", {
    className: "arene-defense-command"
  }, /*#__PURE__*/React.createElement("div", {
    className: "arene-defense-heading"
  }, /*#__PURE__*/React.createElement("h2", {
    id: "arene-defense-title"
  }, I18N.t("AR2_MY_DEFENSE")), myDefensePosted && /*#__PURE__*/React.createElement("div", {
    className: "arene-defense-posted",
    "data-fa": "arene-defense-provenance"
  }, defensePostedDate && /*#__PURE__*/React.createElement("span", null, I18N.t("AR2_DEFENSE_POSTED_AT", defensePostedDate)), /*#__PURE__*/React.createElement("strong", null, myDefense.team.map(b => D.displayName(b)).join(" · ")), myDefense.stale && /*#__PURE__*/React.createElement("span", {
    className: "arene-defense-warning",
    role: "status"
  }, I18N.t("AR2_DEFENSE_STALE")))), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn btn-forge arene-defense-submit",
    disabled: busy || !defenseReady,
    onClick: onSetDefense
  }, I18N.t("AR2_SET_DEFENSE"))), myDefensePosted && /*#__PURE__*/React.createElement("div", {
    "data-fa": "arene-defense-hp",
    className: "arene-defense-integrity",
    "data-state": defense.down ? "down" : defense.full ? "full" : "partial"
  }, /*#__PURE__*/React.createElement("div", {
    className: "arene-defense-integrity-top"
  }, /*#__PURE__*/React.createElement("strong", {
    className: "mono"
  }, I18N.t("AR2_DEFENSE_HP", defense.hpKnown ? defense.hpLeft : "—", defense.hpKnown ? defense.hpMax : "—")), defense.full ? /*#__PURE__*/React.createElement("span", {
    className: "arene-defense-full"
  }, I18N.t("AR2_DEFENSE_FULL")) : /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn btn-success arene-defense-heal",
    disabled: busy || !canAttack || defense.full || !healCostKnown,
    onClick: onHeal
  }, I18N.t("AR2_HEAL", healCostKnown ? pvp.heal_cost : "—"))), /*#__PURE__*/React.createElement("div", {
    className: "arene-defense-meter",
    role: "progressbar",
    "aria-label": I18N.t("AR2_MY_DEFENSE"),
    "aria-valuemin": 0,
    "aria-valuemax": defense.hpKnown ? defense.hpMax : undefined,
    "aria-valuenow": defense.hpKnown ? defense.hpLeft : undefined
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      width: `${defense.hpPct}%`
    }
  })), defense.down && /*#__PURE__*/React.createElement("div", {
    className: "arene-defense-warning",
    "data-fa": "arene-defense-down"
  }, defense.remainingMs > 0 ? I18N.t("AR2_DEFENSE_DOWN", `${Math.floor(Math.ceil(defense.remainingMs / 1000) / 60)}:${String(Math.ceil(defense.remainingMs / 1000) % 60).padStart(2, "0")}`) : I18N.t("AR2_DEFENSE_RAISE"))), /*#__PURE__*/React.createElement("div", {
    className: "arene-defense-postures"
  }, /*#__PURE__*/React.createElement(PostureSelect, {
    value: defPosture,
    onChange: setDefPosture,
    disabled: busy,
    defense: true
  })), !myDefensePosted && /*#__PURE__*/React.createElement("p", {
    className: "arene-defense-warning"
  }, I18N.t("AR2_DEFENSE_HINT")), (() => {
    const selTeam = g.selected.map(id => g.roster.find(b => b.id === id)).filter(Boolean);
    const syns = AU.computeSynergiesLabels(selTeam);
    return /*#__PURE__*/React.createElement("section", {
      className: "arene-defense-formation",
      "aria-labelledby": "arene-defense-formation-title"
    }, /*#__PURE__*/React.createElement("div", {
      className: "arene-defense-formation-top"
    }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", {
      id: "arene-defense-formation-title"
    }, I18N.t("AR2_PLAN_FORMATION")), /*#__PURE__*/React.createElement("p", null, I18N.t("AR2_FORMATION_HINT"))), /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "btn sm arene-defense-auto",
      disabled: busy || rankedRoster.length < 3,
      onClick: onTakeTopThree
    }, I18N.t("AR2_TAKE_TOP_THREE"))), /*#__PURE__*/React.createElement(DndLineup, _extends({
      className: "arene-defense-lineup"
    }, arenaDnd ? {
      selected: g.selected,
      canDrag: canDragDefense,
      lang: I18N.getLang(),
      labels: formationPositions.map(pos => I18N.t(pos)),
      names: formationPositions.map((_, i) => {
        const b = g.roster.find(x => x.id === g.selected[i]);
        return b ? D.displayName(b) : "";
      }),
      onReorder: onDragDefenseSwap
    } : {}), formationPositions.map((pos, i) => {
      const b = g.selected[i] && g.roster.find(x => x.id === g.selected[i]);
      return /*#__PURE__*/React.createElement(DndStation, _extends({
        key: pos,
        className: "arene-defense-station",
        "data-slot-active": replacementIndex === i
      }, arenaDnd ? {
        slot: i,
        disabled: !canDragDefense,
        lang: I18N.getLang()
      } : {}), /*#__PURE__*/React.createElement("button", {
        type: "button",
        className: "arene-defense-slot",
        "data-fa": "arene-defense-slot",
        "data-slot": i,
        disabled: busy,
        "aria-expanded": replacementIndex === i,
        "aria-controls": replacementIndex !== null ? "arene-defense-replacements" : undefined,
        onClick: () => setReplacementIndex(i)
      }, /*#__PURE__*/React.createElement("span", {
        className: "arene-defense-portrait",
        "aria-hidden": "true"
      }, b && D.ART?.[b.image_key] ? /*#__PURE__*/React.createElement("img", {
        src: D.artFor(b),
        alt: "",
        draggable: "false",
        decoding: "async",
        onError: e => {
          const fb = D.ART[b.image_key];
          if (fb && !e.currentTarget.dataset.fb) {
            e.currentTarget.dataset.fb = "1";
            e.currentTarget.src = fb;
          }
        }
      }) : /*#__PURE__*/React.createElement("span", null, b ? "" : "+")), /*#__PURE__*/React.createElement("span", {
        className: "arene-defense-unit"
      }, /*#__PURE__*/React.createElement("span", {
        className: "arene-defense-position"
      }, I18N.t(pos)), /*#__PURE__*/React.createElement("strong", null, b ? D.displayName(b) : I18N.t("AR2_SLOT_EMPTY")), b && /*#__PURE__*/React.createElement("small", null, I18N.t("AR2_POWER", Math.round(AU.entityPower(b)))))), /*#__PURE__*/React.createElement("div", {
        className: "arene-defense-moves"
      }, DndGrip && canDragDefense && b && /*#__PURE__*/React.createElement(DndGrip, {
        unitName: D.displayName(b)
      }), /*#__PURE__*/React.createElement("button", {
        type: "button",
        "aria-label": I18N.t("AR2_MOVE_UP", I18N.t(pos)),
        disabled: busy || !defenseReady || i === 0,
        onClick: () => {
          actions.pvpReorderDefense(i, i - 1);
          setReplacementIndex(null);
        }
      }, "\u2191"), /*#__PURE__*/React.createElement("button", {
        type: "button",
        "aria-label": I18N.t("AR2_MOVE_DOWN", I18N.t(pos)),
        disabled: busy || !defenseReady || i === 2,
        onClick: () => {
          actions.pvpReorderDefense(i, i + 1);
          setReplacementIndex(null);
        }
      }, "\u2193")));
    })), replacementIndex !== null && /*#__PURE__*/React.createElement("section", {
      id: "arene-defense-replacements",
      "data-fa": "arene-defense-replacements",
      "aria-labelledby": "arene-replacement-title",
      className: "arene-defense-replacements"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex between center wrap",
      style: {
        gap: 8
      }
    }, /*#__PURE__*/React.createElement("h3", {
      id: "arene-replacement-title",
      style: {
        fontSize: 13,
        margin: 0
      }
    }, defenseReady ? I18N.t("AR2_REPLACEMENT_TITLE", I18N.t(formationPositions[replacementIndex])) : I18N.t("AR2_SELECTION_ADD")), /*#__PURE__*/React.createElement("button", {
      className: "btn sm",
      onClick: () => setReplacementIndex(null)
    }, I18N.t("AR2_REPLACEMENT_CANCEL"))), /*#__PURE__*/React.createElement("p", null, I18N.t("AR2_SLOT_POWER", currentReplacement ? Math.round(AU.entityPower(currentReplacement)) : "—")), /*#__PURE__*/React.createElement("div", {
      className: "arene-defense-candidates"
    }, replacements.map(b => {
      const art = window.NewInterface?.entityCardArt(b) || D.artFor(b);
      const fallback = D.ART[b.image_key];
      const rankColor = D.RANK_LIST.includes(b.rank) ? D.RANK_COLORS[b.rank] : null;
      return /*#__PURE__*/React.createElement("button", {
        key: b.id,
        type: "button",
        className: "arene-defense-candidate",
        "data-fa": "arene-defense-candidate",
        "data-id": b.id,
        disabled: busy,
        style: {
          "--candidate-accent": rankColor || "#649ba8"
        },
        onClick: () => onChooseReplacement(b.id)
      }, /*#__PURE__*/React.createElement("span", {
        className: "arene-defense-candidate-art"
      }, art && /*#__PURE__*/React.createElement("img", {
        src: art,
        alt: "",
        draggable: "false",
        loading: "lazy",
        decoding: "async",
        onError: e => {
          const image = e.currentTarget;
          if (fallback && fallback !== art && !image.dataset.fallback) {
            image.dataset.fallback = "1";
            image.src = fallback;
          } else image.hidden = true;
        }
      }), rankColor && /*#__PURE__*/React.createElement("span", {
        className: "arene-defense-candidate-rank"
      }, b.rank)), /*#__PURE__*/React.createElement("span", {
        className: "arene-defense-candidate-info"
      }, /*#__PURE__*/React.createElement("strong", null, D.displayName(b)), /*#__PURE__*/React.createElement("span", {
        className: "arene-defense-candidate-power"
      }, I18N.t("AR2_POWER", Math.round(AU.entityPower(b)))), /*#__PURE__*/React.createElement("small", null, I18N.t("AR2_ENTITY_STATS", b.level, rarityLabel(b.rarity), D.maxHp(b)))));
    }), replacements.length === 0 && /*#__PURE__*/React.createElement("p", {
      role: "status"
    }, I18N.t("AR2_REPLACEMENT_NONE")))), syns.length > 0 && /*#__PURE__*/React.createElement("div", {
      className: "arene-defense-synergies"
    }, syns.map(s => /*#__PURE__*/React.createElement("span", {
      key: s.key,
      className: "pill"
    }, s.label, " \xB7 ", s.effect))));
  })())), designTab === 'opponents' && /*#__PURE__*/React.createElement("section", {
    className: "play-arena-match"
  }, pvp.me_defense_down && /*#__PURE__*/React.createElement("div", {
    className: "panel oct mono",
    "data-fa": "arene-ladder-defense-down",
    role: "status",
    style: {
      border: "1px solid var(--alert)",
      color: "var(--alert)",
      padding: 14,
      marginBottom: 14,
      fontSize: 12
    }
  }, I18N.t("AR2_ERR_DEFENSE_DOWN")), myDefensePosted && !defenseError && (sc.prelaunch ? /*#__PURE__*/React.createElement("div", {
    className: "panel oct",
    style: {
      border: "1px solid var(--line)",
      padding: 24,
      textAlign: "center"
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "h1",
    style: {
      color: "var(--elec)",
      marginBottom: 8
    }
  }, I18N.t("AR2_PRELAUNCH_TITLE")), /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 28,
      color: "var(--gold)",
      margin: "12px 0"
    }
  }, I18N.t("AR2_STARTS_IN", AU.fmtCountdownSec(sc.ms))), /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 13,
      color: "var(--text-dim)"
    }
  }, I18N.t("AR2_PRELAUNCH_HINT"))) : /*#__PURE__*/React.createElement("div", {
    className: "arena-lower arene-field-grid"
  }, /*#__PURE__*/React.createElement("div", {
    className: "arene-field-panel arene-field-scout"
  }, /*#__PURE__*/React.createElement("div", {
    className: "arene-field-heading"
  }, /*#__PURE__*/React.createElement("h2", null, I18N.t("AR2_OPPONENTS")), /*#__PURE__*/React.createElement("div", {
    className: "arene-field-entries"
  }, /*#__PURE__*/React.createElement("span", {
    className: "mono",
    style: {
      fontSize: 11,
      color: "var(--text-dim)",
      alignSelf: "center"
    }
  }, I18N.t("AR2_ENTRY"), " :"), modes.map(m => /*#__PURE__*/React.createElement("button", {
    key: m.key,
    className: cx("btn sm arene-entry-mode", m.available && entry === m.key && "on"),
    "data-fa": `arene-entry-${m.key}`,
    title: m.key === "ticket" ? `${I18N.t("AR2_TICKET")} ×${m.count}` : undefined,
    "aria-label": m.key === "ticket" ? `${I18N.t("AR2_TICKET")} ×${m.count}` : undefined,
    "aria-pressed": entry === m.key && m.available,
    disabled: !m.available,
    onClick: () => setEntry(m.key)
  }, m.key === "free" ? I18N.t("AR2_FREE") : m.key === "fa" ? /*#__PURE__*/React.createElement(FaText, {
    text: I18N.t("AR2_FA", pvp.fa_cost ?? "—"),
    s: 12
  }) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(TicketIcon, {
    s: 26
  }), " \xD7", m.count))))), listOpponents.length === 0 && /*#__PURE__*/React.createElement("div", {
    "data-fa": "arene-no-opponents",
    className: "arene-field-empty"
  }, I18N.t("AR2_NO_OPPONENTS")), pvp.rankAttacks ? higherOpponents.length > 0 && /*#__PURE__*/React.createElement("button", {
    className: "btn sm",
    onClick: () => setDesignTab("ranking")
  }, I18N.t("AR2_REAL_RANK_MORE")) : (pvp.unified?.rank_duels ? pvp.rankOpponents || [] : pvp.friendlyOpponents || []).length > 0 && /*#__PURE__*/React.createElement("button", {
    className: "btn sm",
    onClick: () => setDesignTab("ranking")
  }, I18N.t(pvp.unified?.rank_duels ? "AR2_RANK_DUEL" : "AR2_FRIENDLY"), " \xB7 ", I18N.t("AR2_LADDER")), !myDefensePosted && listOpponents.length > 0 && /*#__PURE__*/React.createElement("div", {
    "data-fa": "arene-need-defense",
    className: "mono",
    style: {
      fontSize: 12,
      color: "var(--alert)",
      marginBottom: 10,
      lineHeight: 1.5
    }
  }, I18N.t("AR2_NEED_DEFENSE")), (() => {
    // Arène V2 : un seul vivier de défenses posées, six cartes au maximum.
    const carte = o => {
      // E3 (D10/M4, emplacements 2 et 3) : l'identifiant opaque de l'adversaire devient la
      // CLÉ de cette liste. La liste de revanches de l'appareil contient encore des adresses
      // (elles y étaient écrites avant cette phase) : on accepte donc les deux formes, pour
      // qu'aucune revanche déjà gagnée ne disparaisse du jour au lendemain.
      // C'est AUSSI la cible envoyée à l'attaque : `/pvp/opponents` publie `opponent_id`,
      // jamais `player_id` (ce nom-là est celui du CLASSEMENT, /pvp/ladder). Lire
      // `player_id` ici envoyait `target: undefined` ; le serveur répondait alors
      // `cible_invalide` (« 对手无效 ») à CHAQUE attaque d'Arène (panne du 01/10/2026).
      const oId = o.opponent_id || o.wallet;
      // LADDER UNIFIÉ (27/10/2026) : le vivier mêle des défenses d'AGENT aux défenses
      // humaines — parité complète (un agent est un joueur, mêmes règles). Deux
      // différences que le joueur doit voir : la carte est ÉTIQUETÉE (« Agent IA »),
      // et un agent n'a PAS de revanche — il ne choisit pas ses adversaires, donc
      // aucune liste locale (même avec une vieille adresse qui traîne) ne peut lui
      // en accorder une. `target` reste `opponent_id` : /pvp/attack délègue tout seul
      // au chemin croisé, on n'appelle jamais /pvp/attack-agent depuis le client.
      const agent = estAgent(o);
      const canRevanche = !agent && Array.isArray(pvp.revanches) && !o.rank_attack && (pvp.revanches.includes(oId) || o.opponent_id && pvp.revanches.includes(o.wallet));
      // L'appariement se fait sur la puissance : c'est l'écart qui dit si le
      // combat est jouable, pas l'ELO (tout le monde y démarre à 1000).
      // Le contrat V2 ne garantit pas `power` sur une carte : son absence ne vaut pas zéro.
      const powerKnown = Number.isFinite(o.power);
      const gap = powerKnown && pvp.power > 0 ? AU.powerGapPct(pvp.power, o.power) : null;
      const tone = AU.powerGapTone(gap);
      const gapColor = gap === null ? "var(--text-dim)" : tone === "even" ? "var(--success)" : tone === "edge" ? "var(--gold)" : "var(--alert)";
      // Au-delà de ±50 %, le pourcentage sature (« −100 % » sur toutes les cartes) : on
      // nomme l'écart au lieu de le chiffrer.
      const ecart = gap === null ? null : AU.powerGapLabel(gap);
      return /*#__PURE__*/React.createElement("div", {
        key: oId,
        className: "arene-field-opponent",
        "data-tone": tone,
        "data-opponent-kind": agent ? "agent" : "human"
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          minWidth: 0
        }
      }, /*#__PURE__*/React.createElement("div", {
        className: "arene-field-name"
      }, o.rank_attack && rankById.has(oId) ? "#" + rankById.get(oId) + " · " : "", o.name || oId), /*#__PURE__*/React.createElement("div", {
        className: "arene-field-tags"
      }, agent && /*#__PURE__*/React.createElement("span", {
        className: "pill mono",
        "data-fa": "arene-card-agent",
        style: {
          fontSize: 10,
          padding: "1px 6px",
          color: "var(--elec)"
        }
      }, I18N.t("AR2_AGENT_TAG")), !agent && /*#__PURE__*/React.createElement("span", {
        className: "mono",
        style: {
          fontSize: 12,
          color: AU.leagueColor(o.league)
        }
      }, AU.leagueLabel(o.league)), /*#__PURE__*/React.createElement("span", {
        className: "mono",
        style: {
          fontSize: 12,
          color: "var(--elec)"
        }
      }, "ELO ", o.rating), /*#__PURE__*/React.createElement("span", {
        className: "mono",
        style: {
          fontSize: 12,
          color: gapColor
        }
      }, I18N.t("AR2_POWER", powerKnown ? o.power : "—"), ecart ? ` · ${I18N.t(ecart)}` : gap !== null && gap !== 0 && ` (${gap > 0 ? "+" : "−"}${Math.abs(gap)} %)`), o.out_of_band && /*#__PURE__*/React.createElement("span", {
        className: "mono",
        style: {
          fontSize: 11,
          color: "var(--gold)"
        }
      }, I18N.t("AR2_OUT_OF_BAND")), canRevanche && /*#__PURE__*/React.createElement("span", {
        className: "mono",
        style: {
          fontSize: 11,
          color: "var(--success)"
        }
      }, /*#__PURE__*/React.createElement(window.IllustratedMark, {
        name: "arena-revenge",
        size: 18
      }), " ", I18N.t("AR2_REVANCHE"))), /*#__PURE__*/React.createElement("div", {
        className: "arene-field-team"
      }, /*#__PURE__*/React.createElement(TeamPreview, {
        team: o.team
      }))), canRevanche ? /*#__PURE__*/React.createElement("button", {
        className: "btn btn-success sm",
        disabled: busy || !canAttack,
        title: canAttack ? undefined : I18N.t("AR2_NEED_DEFENSE_TIP"),
        onClick: () => onPickOpponent(o, true)
      }, /*#__PURE__*/React.createElement(window.IllustratedMark, {
        name: "arena-revenge",
        size: 20
      }), I18N.t("AR2_REVANCHE")) : /*#__PURE__*/React.createElement("button", {
        className: "btn btn-elec sm",
        "data-guide": "arene-attack",
        disabled: busy || !canAttack,
        title: canAttack ? undefined : I18N.t("AR2_NEED_DEFENSE_TIP"),
        onClick: () => onPickOpponent(o, false)
      }, /*#__PURE__*/React.createElement(window.IllustratedMark, {
        name: "arena-attack",
        size: 20
      }), I18N.t("AR2_ATTACK")));
    };
    return /*#__PURE__*/React.createElement("div", {
      className: "arene-field-opponents"
    }, listOpponents.map(carte));
  })()))), !myDefensePosted && /*#__PURE__*/React.createElement("button", {
    className: "button button-primary",
    onClick: () => setDesignTab('defense')
  }, I18N.t('PLAY_SAVE_DEFENSE'), " \u2197")), designTab === 'ranking' && /*#__PURE__*/React.createElement("section", {
    className: "play-arena-ranking"
  }, /*#__PURE__*/React.createElement(UnifiedArenaRanking, {
    ranking: pvp.unified,
    opponents: arenaOpponents,
    realRankAttacks: pvp.rankAttacks,
    canAttack: canAttack,
    busy: busy || attackLock.current || defenseLock.current,
    onChallenge: opponent => onPickOpponent(opponent, false)
  }), pvp.season && /*#__PURE__*/React.createElement("div", {
    className: "arene-field-prizes"
  }, /*#__PURE__*/React.createElement(FaText, {
    text: I18N.t("AR2_PRIZE", pvp.season.dotation || 0),
    s: 11
  })), pvp.season && /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 11,
      color: "var(--text-dim)",
      marginTop: 2
    }
  }, /*#__PURE__*/React.createElement(FaText, {
    text: I18N.t("AR2_PRIZE_FLAT"),
    s: 11
  }))), designTab === 'history' && /*#__PURE__*/React.createElement("section", {
    className: "card"
  }, /*#__PURE__*/React.createElement("button", {
    className: "btn block",
    style: {
      marginTop: 14
    },
    "data-fa": "combats-open",
    onClick: () => setCombatsOpen(true)
  }, I18N.t("AR2_ATTACKS_TITLE"), pvp.attacks && pvp.attacks.length > 0 && /*#__PURE__*/React.createElement("span", {
    className: "mono",
    style: {
      opacity: .7
    }
  }, " \xB7 ", pvp.attacks.length)), /*#__PURE__*/React.createElement("button", {
    className: "btn block",
    style: {
      marginTop: 14
    },
    "data-fa": "hist-prix-open",
    onClick: () => setHistOpen(true)
  }, I18N.t("AR2_HIST_TITLE"), (Array.isArray(g.pvpPrizesHistory) ? g.pvpPrizesHistory.length : 0) > 0 && /*#__PURE__*/React.createElement("span", {
    className: "mono",
    style: {
      opacity: .7
    }
  }, " \xB7 ", g.pvpPrizesHistory.length))), combatsOpen && /*#__PURE__*/React.createElement(ArenaAttacksHistory, {
    attacks: pvp.attacks,
    onClose: () => setCombatsOpen(false)
  }), histOpen && /*#__PURE__*/React.createElement(ArenaPaymentsHistory, {
    history: g.pvpPrizesHistory,
    onClose: () => setHistOpen(false)
  }), pick && (() => {
    const byId = id => g.roster.find(b => b.id === id);
    // Affinités face à l'équipe adverse affichée — cosmétique (arene-ui.js).
    const oppTypes = (pick.oppTeam || []).map(b => b && b.type);
    const affArrow = b => {
      const aff = b && AU.affinityIndicator(b.type, oppTypes);
      if (!aff) return null;
      return /*#__PURE__*/React.createElement("span", {
        title: I18N.t(aff.tipKey, b.type, aff.vsType, aff.pct),
        "aria-label": I18N.t(aff.ariaKey),
        style: {
          color: aff.color,
          fontWeight: 700,
          marginLeft: 3
        }
      }, aff.arrow);
    };
    const toggle = id => setPick(p => {
      if (!p) return p;
      const has = p.ids.includes(id);
      const ids = has ? p.ids.filter(x => x !== id) : p.ids.length < 3 ? [...p.ids, id] : p.ids;
      return {
        ...p,
        ids
      };
    });
    const move = (i, j) => setPick(p => {
      if (!p || j < 0 || j >= p.ids.length || i < 0 || i >= p.ids.length) return p;
      const ids = [...p.ids];
      [ids[i], ids[j]] = [ids[j], ids[i]];
      return {
        ...p,
        ids
      };
    });
    const ready = pick.ids.length === 3;
    const formation = ["AR2_FORMATION_FRONT", "AR2_FORMATION_MIDDLE", "AR2_FORMATION_BACK"];
    return /*#__PURE__*/React.createElement("div", {
      className: "modal-backdrop",
      "data-fa": "arene-plan-overlay",
      onClick: () => setPick(null),
      onKeyDown: e => {
        if (e.key === "Escape") {
          e.stopPropagation();
          setPick(null);
        }
        if (e.key !== "Tab") return;
        const buttons = Array.from(e.currentTarget.querySelectorAll("button:not(:disabled)"));
        const first = buttons[0],
          last = buttons[buttons.length - 1];
        if (e.shiftKey ? document.activeElement === first : document.activeElement === last) {
          e.preventDefault();
          (e.shiftKey ? last : first)?.focus();
        }
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "arene-plan",
      role: "dialog",
      "aria-modal": "true",
      "aria-labelledby": "arene-plan-title",
      onClick: e => e.stopPropagation()
    }, /*#__PURE__*/React.createElement("header", {
      className: "arene-plan-header"
    }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
      className: "arene-plan-kicker"
    }, I18N.t("AR2_PLAN_LABEL")), /*#__PURE__*/React.createElement("h2", {
      id: "arene-plan-title"
    }, I18N.t(pick.rankDuel ? "AR2_RANK_DUEL" : pick.friendly ? "AR2_FRIENDLY" : "AR2_PLAN_TITLE")), (pick.friendly || pick.rankDuel) && /*#__PURE__*/React.createElement("p", null, I18N.t(pick.rankDuel ? pvp.unified?.rank_by_elo ? "AR2_RANK_ELO_INFO" : "AR2_RANK_DUEL_INFO" : "AR2_FRIENDLY_INFO"))), /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "arene-plan-close",
      onClick: () => setPick(null),
      "aria-label": I18N.t("CLOSE"),
      autoFocus: true
    }, "\xD7")), /*#__PURE__*/React.createElement("div", {
      className: "arene-plan-body"
    }, /*#__PURE__*/React.createElement("section", {
      className: "arene-plan-scout",
      "aria-label": I18N.t("AR2_PLAN_SCOUT")
    }, /*#__PURE__*/React.createElement("div", {
      className: "arene-plan-scout-top"
    }, /*#__PURE__*/React.createElement("strong", null, I18N.t("AR2_PLAN_SCOUT")), pick.agent && /*#__PURE__*/React.createElement("span", {
      "data-fa": "arene-pick-agent"
    }, I18N.t("AR2_AGENT_TAG"))), /*#__PURE__*/React.createElement("div", {
      className: "arene-plan-enemies"
    }, (pick.oppTeam || []).slice(0, 3).map((b, i) => /*#__PURE__*/React.createElement("span", {
      key: i
    }, /*#__PURE__*/React.createElement("b", {
      "aria-hidden": "true"
    }, String(i + 1).padStart(2, "0")), D.TYPE_LABEL?.[b.type] || b.type))), /*#__PURE__*/React.createElement("div", {
      className: "arene-plan-intel"
    }, /*#__PURE__*/React.createElement("span", null, I18N.t("POSTURE_ENEMY"), " \xB7 ", pick.oppPosture ? I18N.t("POSTURE_" + pick.oppPosture.toUpperCase()) : I18N.t("AR2_PLAN_POSTURE_HIDDEN")), /*#__PURE__*/React.createElement("span", null, I18N.t("AR2_DEFENDER_EDGE_HINT")))), /*#__PURE__*/React.createElement(PostureSelect, {
      value: pick.posture || "equilibre",
      onChange: k => setPick(p => ({
        ...p,
        posture: k
      })),
      disabled: busy
    }), /*#__PURE__*/React.createElement("section", {
      className: "arene-plan-formation",
      "aria-labelledby": "arene-plan-formation-title"
    }, /*#__PURE__*/React.createElement("div", {
      className: "arene-plan-formation-top"
    }, /*#__PURE__*/React.createElement("h3", {
      id: "arene-plan-formation-title"
    }, I18N.t("AR2_PLAN_FORMATION")), /*#__PURE__*/React.createElement("span", null, pick.ids.length, "/3")), /*#__PURE__*/React.createElement("ol", {
      className: "arene-plan-slots"
    }, formation.map((position, i) => {
      const b = byId(pick.ids[i]);
      const name = b?.custom_name || b?.name;
      return /*#__PURE__*/React.createElement("li", {
        key: position
      }, /*#__PURE__*/React.createElement("span", {
        className: "arene-plan-position"
      }, I18N.t(position)), /*#__PURE__*/React.createElement("span", {
        className: "arene-plan-unit"
      }, /*#__PURE__*/React.createElement("strong", null, name || I18N.t("AR2_PLAN_EMPTY")), b && /*#__PURE__*/React.createElement("small", null, D.TYPE_LABEL?.[b.type] || b.type, affArrow(b))), /*#__PURE__*/React.createElement("span", {
        className: "arene-plan-moves"
      }, /*#__PURE__*/React.createElement("button", {
        type: "button",
        disabled: busy || !b || i === 0,
        onClick: () => move(i, i - 1),
        "aria-label": I18N.t("AR2_MOVE_UP", name || "")
      }, "\u2191"), /*#__PURE__*/React.createElement("button", {
        type: "button",
        disabled: busy || !b || i + 1 >= pick.ids.length,
        onClick: () => move(i, i + 1),
        "aria-label": I18N.t("AR2_MOVE_DOWN", name || "")
      }, "\u2193")));
    })), /*#__PURE__*/React.createElement("p", {
      className: "arene-plan-roster-label"
    }, I18N.t("AR2_PLAN_ROSTER")), /*#__PURE__*/React.createElement("div", {
      className: "arene-plan-roster"
    }, (g.roster || []).map(b => {
      const on = pick.ids.includes(b.id);
      return /*#__PURE__*/React.createElement("button", {
        type: "button",
        key: b.id,
        "aria-pressed": on,
        disabled: busy || !on && ready,
        onClick: () => toggle(b.id)
      }, on && /*#__PURE__*/React.createElement("span", {
        "aria-hidden": "true"
      }, "\u2713"), b.custom_name || b.name, affArrow(b));
    })))), (paidRepeatHuman || pick.rankAttack) && !pick.revanche && !pick.friendly && !pick.rankDuel && /*#__PURE__*/React.createElement("div", {
      className: "arene-field-entries",
      role: "group",
      "aria-label": I18N.t("AR2_ENTRY")
    }, modes.map(m => {
      const active = m.available && (m.key !== "fa" || Boolean(entryFaLabel));
      return /*#__PURE__*/React.createElement("button", {
        type: "button",
        className: cx("btn sm arene-entry-mode", active && entry === m.key && "on"),
        "data-fa": `arene-plan-entry-${m.key}`,
        key: m.key,
        disabled: !active,
        "aria-pressed": active && entry === m.key,
        onClick: () => setEntry(m.key)
      }, m.key === "free" ? I18N.t("AR2_FREE") : m.key === "fa" ? entryFaLabel || "—" : `${I18N.t("AR2_TICKET")} ×${m.count}`);
    })), /*#__PURE__*/React.createElement("footer", {
      className: "arene-plan-footer"
    }, /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "arene-plan-cancel",
      onClick: () => setPick(null)
    }, I18N.t("CANCEL")), /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "arene-plan-launch",
      disabled: !ready || busy || !canAttack || !pick.friendly && !pick.rankDuel && !pick.revanche && (entry === "ticket" && !ticketMode.available || entry === "fa" && !entryFaLabel),
      onClick: () => {
        const ids = [...pick.ids];
        const t = pick.target,
          rv = pick.revanche,
          myPosture = pick.posture || "equilibre",
          oppPosture = pick.oppPosture || null;
        setPick(null);
        onAttack(t, rv, ids, myPosture, oppPosture, pick.friendly, pick.opponentName, pick.rankDuel);
      }
    }, I18N.t(pick.rankDuel ? "AR2_RANK_DUEL" : pick.friendly ? "AR2_FRIENDLY" : "AR2_ATTACK"), !pick.friendly && !pick.rankDuel && !pick.revanche && entry === "fa" && entryFaLabel && ` · ${entryFaLabel}`))));
  })(), result && /*#__PURE__*/React.createElement(AreneBattle, {
    events: result.events,
    p1Team: result.p1Team || [],
    p2Team: result.p2Team || [],
    won: result.won,
    delta: result.delta,
    elo: result.elo,
    rankChange: result.rank_change,
    opponentName: result.opponent_name,
    p1Posture: result.p1Posture,
    p2Posture: result.p2Posture,
    onClose: () => {
      // Le serveur confirme le moyen réellement débité ; app.jsx a déjà mis à jour g.
      // Attendre la fermeture du rejeu pour que le paiement soit visible au retour.
      setTicketPaid(result.entry === "ticket");
      setResult(null);
      actions.pvpRefresh();
      loadMyDefense();
    }
  }));
}
function arenaHistoryLocale() {
  return {
    FR: "fr-FR",
    EN: "en-GB",
    ZH: "zh-CN"
  }[I18N.getLang()] || "fr-FR";
}
function arenaHistoryNumber(value) {
  const num = Number(value);
  return value == null || !Number.isFinite(num) ? "—" : new Intl.NumberFormat(arenaHistoryLocale()).format(num);
}
function ArenaHistoryMark({
  kind
}) {
  const paths = {
    defense: "M12 3 19 6v5c0 4-2.7 7.1-7 9-4.3-1.9-7-5-7-9V6l7-3Z M9 12l2 2 4-4",
    payout: "M5 8h14v11H5z M3 5h18v3H3z M9 12h6 M9 15h4",
    breached: "m12 4 9 15H3l9-15Z M12 9v4m0 3h.01"
  };
  return /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.6",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("path", {
    d: paths[kind]
  }));
}
function ArenaHistoryDialog({
  kind,
  titleKey,
  summary,
  children,
  onClose
}) {
  const listFocus = useRef(null);
  const titleId = "arena-history-" + kind + "-title";
  useEffect(() => {
    const previous = document.activeElement;
    // Focus the scroll surface so arrow keys and PageDown work on open.
    listFocus.current?.focus({
      preventScroll: true
    });
    return () => {
      if (previous?.isConnected) previous.focus({
        preventScroll: true
      });
    };
  }, []);
  return /*#__PURE__*/React.createElement(window.Modal, {
    className: "arena-history-dialog",
    titleId: titleId,
    closeLabel: I18N.t("CLOSE"),
    onClose: onClose
  }, /*#__PURE__*/React.createElement("header", {
    className: "arena-history-head",
    "data-kind": kind
  }, /*#__PURE__*/React.createElement("span", {
    className: "arena-history-mark"
  }, /*#__PURE__*/React.createElement(ArenaHistoryMark, {
    kind: kind
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
    className: "arena-history-kicker"
  }, I18N.t("NAV_ARENE")), /*#__PURE__*/React.createElement("h2", {
    id: titleId
  }, I18N.t(titleKey)))), summary, /*#__PURE__*/React.createElement("div", {
    className: "arena-history-scroll",
    ref: listFocus,
    tabIndex: 0,
    role: "region",
    "aria-labelledby": titleId
  }, children), /*#__PURE__*/React.createElement("footer", {
    className: "arena-history-footer"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "button button-quiet",
    onClick: onClose
  }, I18N.t("CLOSE"))));
}
function arenaAttackDate(value) {
  if (value == null || value === "" || value === 0) return null;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  return {
    iso: date.toISOString(),
    label: new Intl.DateTimeFormat(arenaHistoryLocale(), {
      dateStyle: "medium",
      timeStyle: "short"
    }).format(date)
  };
}
function ArenaAttacksHistory({
  attacks,
  onClose
}) {
  const rows = Array.isArray(attacks) ? attacks : [];
  const held = rows.filter(a => a.attacker_won === false).length;
  const breached = rows.filter(a => a.attacker_won === true).length;
  const summary = rows.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "arena-history-summary"
  }, /*#__PURE__*/React.createElement("div", {
    "data-result": "held"
  }, /*#__PURE__*/React.createElement("span", null, I18N.t("ARH_HELD")), /*#__PURE__*/React.createElement("strong", null, arenaHistoryNumber(held))), /*#__PURE__*/React.createElement("div", {
    "data-result": "breached"
  }, /*#__PURE__*/React.createElement("span", null, I18N.t("ARH_BREACHED")), /*#__PURE__*/React.createElement("strong", null, arenaHistoryNumber(breached))));
  return /*#__PURE__*/React.createElement(ArenaHistoryDialog, {
    kind: "defense",
    titleKey: "AR2_ATTACKS_TITLE",
    summary: summary,
    onClose: onClose
  }, !rows.length ? /*#__PURE__*/React.createElement("p", {
    className: "arena-history-empty"
  }, I18N.t("AR2_ATTACKS_NONE")) : /*#__PURE__*/React.createElement("ol", {
    className: "arena-history-list",
    "data-fa": "combats"
  }, rows.map((a, i) => {
    const outcome = a.attacker_won === true ? "breached" : a.attacker_won === false ? "held" : null;
    const time = arenaAttackDate(a.created_at);
    return /*#__PURE__*/React.createElement("li", {
      key: (a.attacker_id || "attack") + "-" + (a.created_at || "") + "-" + i,
      className: "arena-attack-record"
    }, /*#__PURE__*/React.createElement("div", {
      className: "arena-attack-heading"
    }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("strong", null, a.attacker_name || a.attacker_id || "—"), time && /*#__PURE__*/React.createElement("time", {
      dateTime: time.iso
    }, time.label)), outcome && /*#__PURE__*/React.createElement("span", {
      className: "arena-history-chip",
      "data-result": outcome
    }, /*#__PURE__*/React.createElement(ArenaHistoryMark, {
      kind: outcome === "held" ? "defense" : "breached"
    }), I18N.t(outcome === "held" ? "ARH_HELD" : "ARH_BREACHED"))), Array.isArray(a.team) && a.team.length > 0 && /*#__PURE__*/React.createElement("ul", {
      className: "arena-attack-team"
    }, a.team.map((b, j) => b && /*#__PURE__*/React.createElement("li", {
      key: j,
      className: "arena-history-unit"
    }, /*#__PURE__*/React.createElement("div", {
      className: "arena-history-portrait"
    }, D.ART[b.image_key] && /*#__PURE__*/React.createElement("img", {
      loading: "lazy",
      src: D.artFor(b),
      alt: "",
      onError: e => {
        const fb = D.ART[b.image_key];
        if (fb && !e.currentTarget.dataset.fb) {
          e.currentTarget.dataset.fb = "1";
          e.currentTarget.src = fb;
        }
      }
    })), /*#__PURE__*/React.createElement("div", {
      className: "arena-history-unit-info"
    }, /*#__PURE__*/React.createElement("strong", null, D.displayName(b)), b.level != null && /*#__PURE__*/React.createElement("span", null, I18N.t("LINK_TIER"), " ", b.level), /*#__PURE__*/React.createElement("span", {
      className: "arena-history-unit-stats"
    }, /*#__PURE__*/React.createElement("span", null, I18N.t("MUT_STAT_ATK"), " ", /*#__PURE__*/React.createElement("b", null, D.fmtStat(D.eff(b, "atk")))), /*#__PURE__*/React.createElement("span", null, I18N.t("MUT_STAT_DEF"), " ", /*#__PURE__*/React.createElement("b", null, D.fmtStat(D.eff(b, "def"))))))))));
  })));
}
function ArenaPaymentsHistory({
  history,
  onClose
}) {
  const rows = Array.isArray(history) ? history : [];
  const total = rows.reduce((sum, h) => sum + (Number(h.reward) || 0), 0);
  const summary = rows.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "arena-history-summary"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", null, I18N.t("ARH_PAYOUT_TOTAL")), /*#__PURE__*/React.createElement("strong", null, arenaHistoryNumber(total), " ", /*#__PURE__*/React.createElement("small", null, "FA"))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", null, I18N.t("ARH_PAYOUT_COUNT")), /*#__PURE__*/React.createElement("strong", null, arenaHistoryNumber(rows.length))));
  return /*#__PURE__*/React.createElement(ArenaHistoryDialog, {
    kind: "payout",
    titleKey: "AR2_HIST_TITLE",
    summary: summary,
    onClose: onClose
  }, !rows.length ? /*#__PURE__*/React.createElement("p", {
    className: "arena-history-empty"
  }, I18N.t("AR2_HIST_NONE")) : /*#__PURE__*/React.createElement("ol", {
    className: "arena-history-list",
    "data-fa": "hist-prix"
  }, rows.map((h, i) => /*#__PURE__*/React.createElement("li", {
    key: h.season + "-" + i,
    className: "arena-payment-record"
  }, /*#__PURE__*/React.createElement("div", {
    className: "arena-payment-identity"
  }, /*#__PURE__*/React.createElement("strong", null, h.season == null ? "—" : I18N.t("AR2_SEASON", h.season)), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", null, I18N.t("AR2_RANK"), " ", arenaHistoryNumber(h.rank)), /*#__PURE__*/React.createElement("span", {
    className: "arena-history-league",
    style: {
      "--league-color": AU.leagueColor(h.league)
    }
  }, AU.leagueLabel(h.league)))), /*#__PURE__*/React.createElement("div", {
    className: "arena-payment-amount"
  }, /*#__PURE__*/React.createElement("strong", null, h.reward == null ? "—" : "+" + arenaHistoryNumber(h.reward), " ", /*#__PURE__*/React.createElement("small", null, "FA")), h.locked && /*#__PURE__*/React.createElement("span", null, I18N.t("WL_LOCKED")))))));
}
function PrizeModal({
  prizes,
  onClaim,
  onClose
}) {
  const {
    Modal
  } = window;
  const AU = window.FA_ARENE_UI;
  const total = prizes.reduce((s, p) => s + (Number(p.reward) || 0), 0);
  const number = value => new Intl.NumberFormat(document.documentElement.lang || "fr").format(value);
  function period(p) {
    const start = new Date(p.week_start);
    if (!p.week_start || !Number.isFinite(start.getTime())) return "";
    return new Intl.DateTimeFormat(document.documentElement.lang || "fr", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC"
    }).format(start);
  }
  return /*#__PURE__*/React.createElement(Modal, {
    onClose: onClose,
    accent: "var(--gold)",
    titleId: "prize-recap-title"
  }, /*#__PURE__*/React.createElement("section", {
    className: "prize-recap",
    "aria-labelledby": "prize-recap-title"
  }, /*#__PURE__*/React.createElement("header", {
    className: "prize-recap__header"
  }, /*#__PURE__*/React.createElement("h2", {
    id: "prize-recap-title"
  }, I18N.t("PRIZE_RECAP_TITLE")), /*#__PURE__*/React.createElement("strong", {
    className: "prize-recap__total"
  }, "+", number(total), " FA"), /*#__PURE__*/React.createElement("span", null, I18N.t("PRIZE_RECAP_CREDITED"))), /*#__PURE__*/React.createElement("ul", {
    className: "prize-recap__list"
  }, prizes.map((p, i) => {
    const hbit = p.kind === "hbit";
    const tower = p.kind === "tower";
    const start = hbit ? period(p) : "";
    const detail = hbit ? [start && I18N.t("PRIZE_HBIT_WEEK", start), p.rank != null && I18N.t("PRIZE_RECAP_RANK", p.rank), p.score != null && I18N.t("PRIZE_HBIT_SCORE", p.score)].filter(Boolean).join(" · ") : tower ? I18N.t("PRIZE_TOWER_RANK", p.week_key, p.rank, p.best_floor) : I18N.t("PRIZE_SEASON_RANK", p.season, p.rank, AU.leagueLabel(p.league));
    return /*#__PURE__*/React.createElement("li", {
      key: i,
      className: "prize-recap__row prize-recap__row--" + (hbit ? "hbit" : tower ? "tower" : "arena")
    }, /*#__PURE__*/React.createElement("div", {
      className: "prize-recap__row-head"
    }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", null, I18N.t(hbit ? "PRIZE_RECAP_HBIT" : tower ? "PRIZE_RECAP_TOWER" : "PRIZE_RECAP_ARENA")), /*#__PURE__*/React.createElement("p", null, detail)), /*#__PURE__*/React.createElement("div", {
      className: "prize-recap__gain"
    }, /*#__PURE__*/React.createElement("strong", null, "+", number(p.reward), " FA"), p.locked && /*#__PURE__*/React.createElement("span", null, I18N.t("PRIZE_RECAP_LOCKED")))), (p.dotation != null || p.balance_before != null || p.balance_after != null) && /*#__PURE__*/React.createElement("div", {
      className: "prize-recap__meta"
    }, p.dotation != null && /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement(FaText, {
      text: I18N.t("PRIZE_TOWER_DOTATION", p.dotation)
    })), p.balance_before != null && /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement(FaText, {
      text: I18N.t("PRIZE_BEFORE", p.balance_before)
    })), p.balance_after != null && /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement(FaText, {
      text: I18N.t("PRIZE_AFTER", p.balance_after)
    }))));
  })), /*#__PURE__*/React.createElement("footer", {
    className: "prize-recap__footer"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn block lg btn-elec",
    onClick: onClaim
  }, I18N.t("PRIZE_RECAP_ACK")), /*#__PURE__*/React.createElement("p", null, I18N.t("PRIZE_RECAP_KEEP")))));
}
Object.assign(window, {
  Arene,
  PrizeModal,
  ArenaAttacksHistory,
  ArenaPaymentsHistory
});
})();
