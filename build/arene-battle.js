/* Généré par tools/precompile.mjs depuis arene-battle.jsx — NE PAS ÉDITER. */
(function () {
/* ============================================================
   FRACTAL ARENA — Rejeu de combat de l'Arène (PvP attaque).
   Propre à l'Arène (la Fosse garde son propre rejeu). Rejoue la
   séquence d'events renvoyée par /pvp/attack : barres de PV + log.
   ============================================================ */
const {
  useState,
  useEffect,
  useRef
} = React;
const D = window.FA_DATA,
  I18N = window.FA_I18N;
const {
  Bar
} = window;
const AB_POS_LABEL = ["AV", "MI", "AR"]; // Avant / Milieu / Arrière (ordre de formation)

function AB_Unit({
  beast,
  live,
  side,
  pos,
  oppTypes
}) {
  const maxHp = live ? live.maxHp : beast ? D.eff(beast, "hp") : 1;
  const hp = live ? Math.max(0, live.hp) : maxHp;
  const frac = maxHp > 0 ? hp / maxHp : 0;
  const dead = live ? live.alive === false : false;
  // Affinité de type face à l'équipe adverse — cosmétique, le serveur applique
  // déjà le ×1.25 / ×0.80 (arene-ui.js, affinityIndicator).
  const aff = window.FA_ARENE_UI.affinityIndicator(beast && beast.type, oppTypes);
  const affTip = aff ? I18N.t(aff.tipKey, beast.type, aff.vsType, aff.pct) : undefined;
  return /*#__PURE__*/React.createElement("div", {
    className: "ab-unit" + (dead ? " ab-dead" : ""),
    style: {
      opacity: dead ? 0.4 : 1,
      textAlign: "center",
      flex: 1,
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: "relative",
      width: 48,
      height: 48,
      margin: "0 auto",
      borderRadius: 8,
      overflow: "hidden",
      background: "#0b1020"
    }
  }, beast && D.ART[beast.image_key] ? /*#__PURE__*/React.createElement("img", {
    src: D.artFor(beast),
    alt: "",
    style: {
      width: "100%",
      height: "100%",
      objectFit: "contain"
    },
    draggable: "false",
    onError: e => {
      const fb = D.ART[beast.image_key];
      if (fb && !e.currentTarget.dataset.fb) {
        e.currentTarget.dataset.fb = "1";
        e.currentTarget.src = fb;
      }
    }
  }) : null, AB_POS_LABEL[pos] && /*#__PURE__*/React.createElement("span", {
    className: "mono",
    style: {
      position: "absolute",
      top: 1,
      left: 1,
      fontSize: 8,
      lineHeight: "10px",
      padding: "0 3px",
      borderRadius: 4,
      background: "rgba(0,0,0,0.6)",
      color: "var(--text-dim)"
    }
  }, AB_POS_LABEL[pos])), /*#__PURE__*/React.createElement("div", {
    title: affTip,
    style: {
      fontSize: 10,
      marginTop: 2,
      color: "var(--text-dim)",
      whiteSpace: "nowrap",
      overflow: "hidden",
      textOverflow: "ellipsis"
    }
  }, aff && /*#__PURE__*/React.createElement("span", {
    "aria-label": I18N.t(aff.ariaKey),
    style: {
      color: aff.color,
      fontWeight: 700,
      marginRight: 2
    }
  }, aff.arrow), beast ? D.displayName(beast) : "—", " \xB7 ", I18N.t("LINK_TIER"), " ", beast ? beast.level : 0), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 2
    }
  }, /*#__PURE__*/React.createElement(Bar, {
    frac: frac,
    kind: "hp"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 9,
      color: "var(--text)"
    }
  }, D.fmtStat(Math.round(hp)), "/", D.fmtStat(Math.round(maxHp))), beast && /*#__PURE__*/React.createElement("div", {
    className: "stat-row"
  }, ["atk", "def", "spd", "mag"].map(k => /*#__PURE__*/React.createElement("div", {
    className: "stat",
    key: k
  }, /*#__PURE__*/React.createElement("div", {
    className: "k"
  }, k.toUpperCase()), /*#__PURE__*/React.createElement("div", {
    className: "v"
  }, D.fmtStat(D.eff(beast, k)))))));
}
function AB_PostureBadge({
  posture
}) {
  // Posture INCONNUE : le serveur ne l'expose jamais pour un adversaire (c'est son pari
  // caché). Avant, l'absence de valeur retombait sur « Équilibre » — une posture que
  // personne n'avait choisie, présentée comme un fait (audit 22/09/2026).
  if (!posture) {
    return /*#__PURE__*/React.createElement("span", {
      className: "pill mono",
      style: {
        fontSize: 9,
        padding: "1px 6px",
        color: "var(--text-dim)"
      }
    }, I18N.t("AR2_POS_UNKNOWN"));
  }
  const key = String(posture);
  return /*#__PURE__*/React.createElement("span", {
    className: "pill mono",
    style: {
      fontSize: 9,
      padding: "1px 6px"
    }
  }, I18N.t("POSTURE_" + key.toUpperCase()));
}
function AreneBattle({
  events,
  p1Team,
  p2Team,
  won,
  delta,
  elo,
  onClose,
  opponentName,
  playerName,
  duelTitle,
  p1Posture,
  p2Posture,
  mode = "arene",
  preview = false,
  rankChange
}) {
  const boardRef = useRef(null),
    p1Refs = useRef([]),
    p2Refs = useRef([]);
  const replay = useRef(null);
  if (!replay.current) replay.current = window.FA_REPLAY.createReplayClock();
  const evs = Array.isArray(events) ? events : [];
  const [p1Live, setP1Live] = useState(evs[0]?.state?.p1 || null);
  const [p2Live, setP2Live] = useState(evs[0]?.state?.p2 || null);
  const [lines, setLines] = useState([]);
  const [done, setDone] = useState(evs.length === 0);
  const iRef = useRef(0),
    tRef = useRef(null),
    logRef = useRef(null);
  useEffect(() => {
    function step() {
      if (iRef.current >= evs.length) {
        setDone(true);
        if (window.FA_COMBAT_VU) window.FA_COMBAT_VU();
        return;
      }
      const ev = evs[iRef.current++];
      let delay = 360;
      if (window.FA_SIGNATURES?.isSignature(ev)) {
        if (ev.state) {
          setP1Live(ev.state.p1);
          setP2Live(ev.state.p2);
        }
        setLines(L => [...L, window.FA_SIGNATURES.name(ev)]);
        delay = Math.max(delay, window.FA_SIGNATURES.start(boardRef.current, ev, {
          p1: p1Refs.current,
          p2: p2Refs.current
        }, 1, replay.current));
      } else if (ev.t === "round") {
        setLines(L => [...L, "── " + I18N.t("AR_ROUND", ev.round) + " ──"]);
        delay = 260;
      } else if (ev.t === "atk" || ev.t === "sp" || ev.t === "crit") {
        if (ev.state) {
          setP1Live(ev.state.p1);
          setP2Live(ev.state.p2);
        }
        window.FA_COMBAT_VISUALS?.attack(boardRef.current, ev, (ev.side === "p1" ? p1Refs : p2Refs).current[ev.idx], (ev.tside === "p1" ? p1Refs : p2Refs).current[ev.tidx], 1, replay.current);
        const entity = (ev.side === "p1" ? p1Team : p2Team)?.[ev.idx]?.type || ev.name;
        window.FA_SFX?.play("attack", {
          crit: !!ev.crit || ev.t === "crit",
          special: ev.t === "sp",
          entity
        });
        delay = 550;
        const key = ev.crit ? "L_CRIT" : ev.t === "sp" ? "L_SP" : "L_ATK";
        setLines(L => [...L, I18N.t(key, ev.name, ev.tname, ev.dmg)]);
      } else if (ev.t === "corebuff" && ev.core === "guardian_core") {
        window.FA_SFX?.play("shield");
      } else if (ev.t === "heal") {
        if (ev.state) {
          setP1Live(ev.state.p1);
          setP2Live(ev.state.p2);
        }
        setLines(L => [...L, I18N.t("L_HEAL", ev.name, ev.heal)]);
        delay = 220;
      } else if (ev.t === "miss") {
        setLines(L => [...L, I18N.t("L_MISS", ev.name)]);
        delay = 220;
      } else if (ev.t === "win" || ev.t === "lose") {
        if (ev.state) {
          setP1Live(ev.state.p1);
          setP2Live(ev.state.p2);
        }
        delay = 120;
      }
      tRef.current = replay.current.schedule(step, delay);
    }
    tRef.current = replay.current.schedule(step, 300);
    return () => {
      replay.current.dispose();
    };
  }, []);
  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [lines]);

  // Finisher : cinématique de fin quand le combat est résolu (il joue aussi le son
  // victory/defeat). Partagé Arène + Tour — tour.jsx rend ce même composant.
  useEffect(() => {
    if (done && window.FA_FINISHER) window.FA_FINISHER.play({
      win: won
    });
  }, [done]);
  const liveOf = (team, side) => i => {
    const arr = side === "p1" ? p1Live : p2Live;
    return arr && arr[i] ? arr[i] : null;
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "overlay",
    "data-ab-replay": true,
    onClick: done ? onClose : undefined
  }, /*#__PURE__*/React.createElement("div", {
    className: "modal ab-replay-dialog",
    role: "dialog",
    "aria-modal": "true",
    "aria-labelledby": "ab-replay-title",
    onClick: e => e.stopPropagation()
  }, /*#__PURE__*/React.createElement("div", {
    className: "ab-replay-heading"
  }, /*#__PURE__*/React.createElement("h3", {
    id: "ab-replay-title"
  }, duelTitle || I18N.t(preview ? "NI_TRIAL_TITLE" : "AR2_BATTLE")), mode !== "fosse" && /*#__PURE__*/React.createElement(AB_PostureBadge, {
    posture: p1Posture
  }), preview && !done && /*#__PURE__*/React.createElement("button", {
    className: "btn ghost sm ab-replay-exit",
    type: "button",
    "aria-label": I18N.t('NI_TRIAL_STOP'),
    title: I18N.t('NI_TRIAL_STOP'),
    onClick: onClose
  }, /*#__PURE__*/React.createElement("span", {
    className: "ab-replay-exit-text"
  }, I18N.t('NI_TRIAL_STOP')), /*#__PURE__*/React.createElement("span", {
    className: "ab-replay-exit-icon",
    "aria-hidden": "true"
  }, "\xD7"))), /*#__PURE__*/React.createElement(window.CombatStage, {
    playerName: playerName,
    opponentName: opponentName,
    mode: mode,
    p1: p1Team,
    p2: p2Team,
    live1: p1Live,
    live2: p2Live,
    boardRef: boardRef,
    refs1: p1Refs,
    refs2: p2Refs,
    cards1: [0, 1, 2].map(i => /*#__PURE__*/React.createElement(AB_Unit, {
      key: i,
      beast: p1Team[i],
      live: liveOf(p1Team, 'p1')(i),
      side: "p1",
      pos: i,
      oppTypes: p2Team.map(b => b && b.type)
    })),
    cards2: [0, 1, 2].map(i => /*#__PURE__*/React.createElement(AB_Unit, {
      key: i,
      beast: p2Team[i],
      live: liveOf(p2Team, 'p2')(i),
      side: "p2",
      pos: i,
      oppTypes: p1Team.map(b => b && b.type)
    }))
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center'
    }
  }, opponentName || I18N.t('AR_VERSUS'), mode !== "fosse" && /*#__PURE__*/React.createElement(React.Fragment, null, " \xB7 ", /*#__PURE__*/React.createElement(AB_PostureBadge, {
    posture: p2Posture
  }))), /*#__PURE__*/React.createElement("div", {
    ref: logRef,
    className: "log",
    style: {
      maxHeight: 120,
      overflowY: "auto",
      marginBottom: 12
    }
  }, lines.map((l, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    className: "log-line"
  }, l))), done && /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: "center"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 800,
      fontSize: 18,
      color: won ? "var(--success)" : "var(--alert)"
    }
  }, duelTitle ? I18N.t("NI_DUEL_WINNER", won ? playerName : opponentName) : won ? I18N.t("AR2_WON") : I18N.t("AR2_LOST"), rankChange ? /*#__PURE__*/React.createElement("span", {
    className: "mono",
    style: {
      marginLeft: 8,
      fontSize: 13
    }
  }, I18N.t("AR2_RANK_DUEL_RESULT", rankChange.from, rankChange.to)) : null, (!rankChange || elo === true) && (elo === false
  /* Arène V2 : `elo: false` reste un état explicite du résultat serveur.
     Il ne permet plus de déduire que l'adversaire n'a pas de défense. */ ? /*#__PURE__*/React.createElement("span", {
    style: {
      marginLeft: 8,
      fontSize: 13,
      color: "var(--text-dim)"
    }
  }, I18N.t("AR2_NO_ELO")) : typeof delta === "number" ? /*#__PURE__*/React.createElement("span", {
    style: {
      marginLeft: 8,
      fontSize: 13,
      color: "var(--text-dim)"
    }
  }, delta >= 0 ? "+" : "", delta, " ELO") : null)), rankChange && /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      marginTop: 6
    }
  }, I18N.t("AR2_RANK_DUEL_OPPONENT", rankChange.opponent_from, rankChange.opponent_to)), /*#__PURE__*/React.createElement("button", {
    className: "btn ghost sm",
    style: {
      marginTop: 10
    },
    onClick: onClose
  }, I18N.t("AR2_CLOSE")))));
}
Object.assign(window, {
  AreneBattle,
  AB_Unit
});
})();
