/* Généré par tools/precompile.mjs depuis quiz.jsx — NE PAS ÉDITER. */
(function () {
/* ============================================================
   FRACTAL ARENA — Quiz éducatif : bulle de question et bandeau des dons.
   La logique décidable vit dans quiz-ui.js (pure, testée sans DOM) ; ici on
   ne fait que peindre et appeler le serveur.
   Spec : repo serveur, docs/superpowers/specs/2026-08-06-quiz-educatif-design.md
   ============================================================ */
const {
  useState,
  useEffect,
  useRef
} = React;
const {
  useFA,
  cx,
  FaText,
  TokenIcon
} = window;
const I18N = window.FA_I18N;
const QUIZ = window.FA_QUIZ_UI;

// ---- drapeau d'occupation ----
// Un seul point de vérité : la classe `fa-busy` sur <body>. Les écrans qui
// jouent un combat en ligne (Fosse, Campagne) et les actions qui ouvrent une
// signature UniSat la posent le temps qu'il faut ; le quiz la lit avant de
// proposer une bulle. Un Set de sources, sinon deux sources concurrentes se
// retireraient mutuellement le drapeau.
const _busy = new Set();
function setBusy(source, actif) {
  if (actif) _busy.add(source);else _busy.delete(source);
  if (typeof document !== "undefined" && document.body) {
    document.body.classList.toggle("fa-busy", _busy.size > 0);
  }
}
window.FA_SET_BUSY = setBusy;

// Occupé = drapeau explicite, ou n'importe quelle surcouche plein écran :
// `.overlay` couvre à la fois les modales (components.jsx) et l'écran de
// combat d'Arène (arene-battle.jsx). Une bulle par-dessus serait une coupure.
function estOccupe() {
  if (typeof document === "undefined") return false;
  if (document.body && document.body.classList.contains("fa-busy")) return true;
  return !!document.querySelector(".overlay");
}

// ---- la bulle ----

function QuizToast() {
  const {
    g,
    actions,
    toast
  } = useFA();
  const [question, setQuestion] = useState(null); // { id, q, c[], revision }
  const [verdict, setVerdict] = useState(null); // réponse du serveur
  const [envoi, setEnvoi] = useState(false); // une seule réponse à la fois
  const [donne, setDonne] = useState(false); // don déjà effectué
  const [restant, setRestant] = useState(0); // secondes affichées par le décompte
  const [pret, setPret] = useState(false); // un quiz attend d'être ouvert
  const [examModule, setExamModule] = useState(null);
  // La fiche s'ouvre DANS la bulle : pas de changement d'écran, donc pas de
  // navigation qui puisse refuser (rail de première session), pas d'écran à
  // monter, pas d'ordre de chargement à respecter. Le clic fait toujours
  // quelque chose de visible, même si le réseau échoue.
  const [fiche, setFiche] = useState(null); // null | {loading} | {error} | {module}
  const opening = useRef(false);
  const identity = useRef(null);
  identity.current = g.wallet;
  const lastAskAt = useRef(0);
  const finAt = useRef(0);
  const questionTitle = useRef(null);
  useEffect(() => {
    if (question) questionTitle.current?.focus({
      preventScroll: true
    });
  }, [question]);
  const ouvert = !!question;
  // Une bonne réponse hors révision rapporte : le joueur doit alors choisir la
  // destination des FA. Tant que ce choix est à l'écran, la bulle l'attend.
  // Révisions incluses (décision user 26-08) : tout gain réel ouvre le choix.
  const gagne = !!(verdict && verdict.correct && verdict.reward > 0);
  const choixEnAttente = gagne && !donne;
  // Le minuteur vit dans une closure figée au rendu où il a démarré ; sans cette
  // ref il lirait un choixEnAttente périmé et confirmerait une conservation après
  // un don réussi.
  const choixRef = useRef(false);
  choixRef.current = choixEnAttente;
  // Même raison pour la fiche : tant qu'elle est ouverte, le décompte ne doit
  // pas emporter la lecture du joueur.
  const ficheRef = useRef(false);
  ficheRef.current = !!fiche;

  // Plus aucune bulle spontanée (retour joueur, 15/08 : « les notifications qui
  // popent, c'est relou ») : la minuterie ne fait qu'allumer la pastille ❓.
  // shouldAsk() tranche toujours — même logique pure, seul le geste d'ouvrir
  // a changé de main : il appartient au joueur.
  useEffect(() => {
    const id = setInterval(() => {
      const etat = {
        lastAskAt: lastAskAt.current,
        toastOpen: !!question,
        busy: estOccupe(),
        wallet: g.wallet
      };
      // La pastille est COLLANTE : une fois allumée elle ne s'éteint que quand le
      // joueur ouvre le quiz (ouvrirRef) ou se déconnecte. Sans ça elle clignotait
      // (constat joueur, 21/08) : shouldAsk retombe à false dès qu'un .overlay est
      // dans le DOM — une modale, un combat d'Arène — et se rallume à sa
      // fermeture, une fois par seconde. Le critère `busy` gardait la BULLE de
      // s'ouvrir par-dessus le jeu ; il a survécu au passage en pastille du 15/08,
      // où il n'a plus de raison d'être : une pastille discrète n'interrompt
      // personne. On le laisse décider du PREMIER allumage, pas de l'extinction.
      setPret(p => {
        if (!etat.wallet) return false;
        return p || QUIZ.shouldAsk(etat, Date.now());
      });
    }, 1000);
    return () => clearInterval(id);
  }, [g.wallet, question]);

  // Le header mobile peint la pastille : il apprend l'état par événement,
  // comme le badge de non-lus du salon (fa:room-unread).
  useEffect(() => {
    const signal = () => window.dispatchEvent(new CustomEvent("fa:quiz-ready", {
      detail: pret
    }));
    window.addEventListener("fa:quiz-ready-ask", signal);
    signal();
    return () => window.removeEventListener("fa:quiz-ready-ask", signal);
  }, [pret]);

  // Ouverture à la demande : pastille du header (fa:open-quiz) ou bulle
  // flottante desktop. La question n'est fetchée qu'à ce moment-là.
  const ouvrirRef = useRef(null);
  ouvrirRef.current = async requestedModule => {
    const moduleId = typeof requestedModule === "string" ? requestedModule : requestedModule?.id;
    if (question || envoi || opening.current || !moduleId && !pret) return;
    if (!g.wallet) {
      if (moduleId) toast(I18N.t("ACADEMY_CONNECT"), "info");
      return;
    }
    const who = identity.current;
    opening.current = true;
    lastAskAt.current = Date.now(); // le cooldown repart, même si le fetch échoue
    setPret(false);
    try {
      let module = null;
      if (moduleId) {
        const detail = await actions.fetchAcademyModule(moduleId);
        if (identity.current !== who) return;
        if (!detail.ok || !detail.data?.module) {
          toast(I18N.t("ACADEMY_ERROR"), "bad");
          return;
        }
        module = detail.data.module;
        if (module.progress?.unlocked === false) {
          toast(I18N.t("ACADEMY_LOCKED_HELP"), "info");
          return;
        }
      }
      const r = await actions.fetchQuizQuestion(moduleId);
      if (identity.current !== who) return;
      if (!r.ok || !r.data?.question) {
        if (moduleId) toast(I18N.t(r.ok ? "ACADEMY_EXAM_EMPTY" : "ACADEMY_ERROR"), "info");
        return;
      }
      setExamModule(module);
      setVerdict(null);
      setDonne(false);
      setQuestion(r.data.question);
    } finally {
      opening.current = false;
    }
  };
  useEffect(() => {
    const h = event => {
      if (ouvrirRef.current) ouvrirRef.current(event.detail?.module);
    };
    window.addEventListener("fa:open-quiz", h);
    return () => window.removeEventListener("fa:open-quiz", h);
  }, []);
  useEffect(() => {
    identity.current = g.wallet;
    setQuestion(null);
    setExamModule(null);
    setVerdict(null);
    setEnvoi(false);
    setDonne(false);
    setPret(false);
    return () => {
      identity.current = null;
    };
  }, [g.wallet]);

  // Le décompte EST l'horloge de la bulle : ce que le joueur voit descendre est
  // ce qui la ferme. Il repart à 30 s quand la réponse arrive — lire l'explication
  // et choisir la destination est une étape à part entière. Une question qu'on
  // laisse expirer n'est PAS consommée (rien n'est envoyé au serveur) ; un choix
  // qu'on laisse expirer vaut « garder » : les FA sont déjà crédités, rien n'est
  // offert au pool.
  useEffect(() => {
    if (!ouvert) {
      setRestant(0);
      return undefined;
    }
    finAt.current = Date.now() + QUIZ.QUIZ_TOAST_MS;
    setRestant(QUIZ.restantSecondes(finAt.current, Date.now()));
    const id = setInterval(() => {
      const r = QUIZ.restantSecondes(finAt.current, Date.now());
      setRestant(r);
      // Laisser filer le décompte, c'est garder : même confirmation qu'un clic,
      // sinon le cas où le joueur est le plus perdu est celui qui ne dit rien.
      if (r <= 0) {
        if (ficheRef.current) return; // il lit : la bulle attend, elle ne ferme pas
        if (choixRef.current) garder();else fermer();
      }
    }, 250);
    return () => clearInterval(id);
  }, [ouvert, verdict]);
  function fermer() {
    setQuestion(null);
    setExamModule(null);
    setVerdict(null);
    setEnvoi(false);
    setDonne(false);
    setFiche(null);
    lastAskAt.current = Date.now(); // la prochaine bulle repart d'un intervalle plein
  }

  // Le clic « Lire la fiche » n'a qu'un effet, local et immédiat : la fiche du
  // module s'affiche sous l'explication. Si le réseau échoue, l'erreur s'affiche
  // aussi — jamais un clic sans réaction.
  async function ouvrirFiche() {
    if (!verdict || !verdict.module_id) return;
    const who = identity.current;
    setFiche({
      loading: true
    });
    const r = await actions.fetchAcademyModule(verdict.module_id);
    if (identity.current !== who) return;
    const module = r && r.ok && r.data && r.data.module;
    setFiche(module ? {
      module
    } : {
      error: true
    });
  }
  async function repondre(i) {
    if (envoi || verdict) return;
    const who = identity.current;
    setEnvoi(true);
    let r = await actions.answerQuiz(question.id, i);
    if (identity.current !== who) return;
    if (!r.ok && r.reason === "retry") r = await actions.answerQuiz(question.id, i);
    if (identity.current !== who) return;
    setEnvoi(false);
    if (!r.ok) {
      fermer();
      return;
    }
    setVerdict(r.data);
    window.dispatchEvent(new CustomEvent("fa:academy-refresh"));
    if (examModule) {
      const detail = await actions.fetchAcademyModule(examModule.id);
      if (identity.current === who && detail.ok && detail.data?.module) {
        setExamModule(current => current?.id === examModule.id ? detail.data.module : current);
      }
    }
  }

  // Les deux issues se confirment pareil. « Garder » n'a rien à envoyer — les FA
  // sont déjà crédités en base par /quiz/answer — mais c'est ICI que le bandeau
  // les affiche : tant que le choix est ouvert, le solde ne bouge pas, sinon
  // « garder » ressemble à un acquis et « offrir » à une reprise.
  function garder() {
    actions.creditQuizGain(verdict && verdict.reward || 0);
    toast(/*#__PURE__*/React.createElement(FaText, {
      text: I18N.t("QUIZ_KEPT", verdict && verdict.reward || 0),
      s: 12
    }), "good");
    fermer();
  }

  // « Offrir » reprend les 10 FA déjà crédités et les verse au pool (fenêtre de
  // 60 s côté serveur).
  async function offrir() {
    if (donne) return;
    let r = await actions.donateQuiz(question.id);
    if (!r.ok && r.reason === "retry") r = await actions.donateQuiz(question.id);
    if (r.ok) {
      setDonne(true);
      // Message factuel, jamais « tu soutiens le cours ». Le montant passe par
      // FaText (le toast rend son message tel quel) : logo du token, pas « FA ».
      toast(/*#__PURE__*/React.createElement(FaText, {
        text: I18N.t("QUIZ_GIVEN", r.data && r.data.granted_pool || 0),
        s: 12
      }), "good");
      // Les jauges de rachat n'interrogent le serveur qu'une fois par minute :
      // sans ce signal, la jauge ne bougerait que bien après le clic et
      // l'animation ne se rattacherait plus au geste du joueur.
      window.dispatchEvent(new CustomEvent("fa:buyback-refresh"));
    } else if (r.reason === "network") {
      // La requête est partie sans que la réponse revienne : le serveur a pu
      // commettre le don. Annoncer « tes FA sont restés » serait un mensonge une
      // fois sur deux — on renvoie le joueur à la seule source de vérité.
      toast(I18N.t("QUIZ_GIVE_UNSURE"), "bad");
    } else {
      // Le serveur a répondu non (compte non vérifié, fenêtre écoulée, 429…) : là on
      // sait que rien n'est parti — les FA restent au joueur, le bandeau doit donc
      // les afficher comme s'il avait gardé. Jamais l'erreur brute au joueur.
      //
      // Le compte non vérifié on-chain est LA cause fréquente, et la seule qui
      // demande un geste au joueur (les pools de rachat déclenchent des rachats
      // réels : ils n'acceptent que les comptes vérifiés). Le fondre dans « don
      // impossible » lui laissait croire à une panne du quiz.
      const cle = r.reason === "compte_non_verifie" ? "QUIZ_GIVE_UNVERIFIED" : "QUIZ_GIVE_REFUSED";
      actions.creditQuizGain(verdict && verdict.reward || 0);
      toast(/*#__PURE__*/React.createElement(FaText, {
        text: I18N.t(cle, verdict && verdict.reward || 0),
        s: 12
      }), "bad");
    }
    fermer();
  }
  if (!g.wallet) return null;

  // Desktop : une petite bulle ❓ apparaît quand un quiz est prêt (le header
  // mobile a sa propre pastille, cette bulle y est masquée par mobile.css).
  if (!question) {
    return pret ? /*#__PURE__*/React.createElement("button", {
      className: "quiz-fab",
      "aria-label": I18N.t("QUIZ_FAB_LABEL"),
      onClick: () => {
        if (ouvrirRef.current) ouvrirRef.current();
      }
    }, /*#__PURE__*/React.createElement("img", {
      src: `assets/nav-icons/citadel/quiz-terminal.webp?v=${window.FA_ASSET_V}`,
      alt: "",
      width: "34",
      height: "34",
      draggable: false
    })) : null;
  }
  return /*#__PURE__*/React.createElement("div", {
    className: "quiz-toast",
    role: "dialog",
    "aria-labelledby": "quiz-question-title"
  }, /*#__PURE__*/React.createElement("div", {
    className: "quiz-head"
  }, /*#__PURE__*/React.createElement("img", {
    className: "quiz-emblem",
    src: "assets/nav-icons/citadel/quiz-terminal.webp?v=" + window.FA_ASSET_V,
    alt: "",
    width: "42",
    height: "42",
    draggable: false
  }), /*#__PURE__*/React.createElement("div", {
    className: "quiz-identity"
  }, /*#__PURE__*/React.createElement("div", {
    className: "quiz-kicker"
  }, I18N.t("QUIZ_PANEL_KICKER")), /*#__PURE__*/React.createElement("div", {
    className: "quiz-title"
  }, examModule ? examModule.title : I18N.t(question.revision ? "QUIZ_PANEL_REVIEW" : "QUIZ_PANEL_TITLE")), examModule && examModule.progress && /*#__PURE__*/React.createElement("div", {
    className: "quiz-exam-score"
  }, I18N.t("ACADEMY_SCORE", examModule.progress.correct, examModule.exam.question_count))), /*#__PURE__*/React.createElement("div", {
    className: cx("quiz-clock", restant > 0 && restant <= 8 && "quiz-clock-low")
  }, /*#__PURE__*/React.createElement("div", {
    className: "quiz-timer",
    role: "timer"
  }, I18N.t("QUIZ_SECONDS", restant)), /*#__PURE__*/React.createElement("div", {
    className: "quiz-countdown",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("div", {
    className: "quiz-countdown-bar",
    style: {
      width: restant / (QUIZ.QUIZ_TOAST_MS / 1000) * 100 + "%"
    }
  }))), verdict && !choixEnAttente && /*#__PURE__*/React.createElement("button", {
    className: "quiz-close",
    "aria-label": I18N.t("QUIZ_CLOSE"),
    onClick: fermer
  }, "\xD7")), question.revision && !verdict && /*#__PURE__*/React.createElement("div", {
    className: cx("quiz-tag", question.review_left > 0 && "quiz-tag-paid")
  }, question.review_left > 0 ? /*#__PURE__*/React.createElement(FaText, {
    text: I18N.t("QUIZ_PANEL_REWARD", question.review_reward || 5),
    s: 13
  }) : I18N.t("QUIZ_PANEL_CAP")), /*#__PURE__*/React.createElement("h2", {
    className: "quiz-q",
    id: "quiz-question-title",
    ref: questionTitle,
    tabIndex: -1
  }, question.q), !verdict && /*#__PURE__*/React.createElement("div", {
    className: "quiz-answers"
  }, question.c.map((choix, i) => /*#__PURE__*/React.createElement("button", {
    key: i,
    className: "quiz-answer",
    disabled: envoi,
    onClick: () => repondre(i)
  }, /*#__PURE__*/React.createElement("span", {
    className: "quiz-answer-key",
    "aria-hidden": "true"
  }, String.fromCharCode(65 + i)), /*#__PURE__*/React.createElement("span", {
    className: "quiz-answer-text"
  }, choix)))), verdict && /*#__PURE__*/React.createElement("div", {
    className: "quiz-explain",
    "aria-live": "polite"
  }, /*#__PURE__*/React.createElement("div", {
    className: cx("quiz-verdict", verdict.correct ? "ok" : "ko")
  }, I18N.t(verdict.correct ? "QUIZ_CORRECT" : "QUIZ_WRONG")), /*#__PURE__*/React.createElement("div", {
    className: "quiz-why"
  }, verdict.explanation), !choixEnAttente && verdict.module_id && !fiche && /*#__PURE__*/React.createElement("button", {
    className: "quiz-to-lesson",
    onClick: ouvrirFiche
  }, I18N.t("ACADEMY_READ_LESSON"), " \u2192"), fiche && /*#__PURE__*/React.createElement("div", {
    className: "quiz-lesson",
    "aria-live": "polite"
  }, fiche.loading && /*#__PURE__*/React.createElement("div", {
    className: "quiz-why"
  }, I18N.t("ACADEMY_LOADING")), fiche.error && /*#__PURE__*/React.createElement("div", {
    className: "quiz-why"
  }, I18N.t("ACADEMY_ERROR")), fiche.module && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "q-name"
  }, fiche.module.title), fiche.module.lessons.map(lesson => /*#__PURE__*/React.createElement("div", {
    key: lesson.id
  }, /*#__PURE__*/React.createElement("div", {
    className: "quiz-lesson-title"
  }, lesson.title), lesson.body.map((paragraph, i) => /*#__PURE__*/React.createElement("p", {
    key: i,
    className: "quiz-why"
  }, paragraph)), !!lesson.sources.length && /*#__PURE__*/React.createElement("ul", {
    className: "quiz-lesson-sources"
  }, lesson.sources.filter(url => /^https?:\/\//i.test(url)).map((url, i) => /*#__PURE__*/React.createElement("li", {
    key: i
  }, /*#__PURE__*/React.createElement("a", {
    href: url,
    target: "_blank",
    rel: "noopener noreferrer"
  }, url)))))))), choixEnAttente && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "quiz-dest"
  }, /*#__PURE__*/React.createElement("button", {
    className: "quiz-choice",
    onClick: garder
  }, /*#__PURE__*/React.createElement(FaText, {
    text: I18N.t("QUIZ_KEEP", verdict.reward),
    s: 12
  })), /*#__PURE__*/React.createElement("button", {
    className: "quiz-choice",
    onClick: offrir
  }, /*#__PURE__*/React.createElement(TokenIcon, {
    s: 12
  }), " ", I18N.t("QUIZ_GIVE"))), /*#__PURE__*/React.createElement("div", {
    className: "quiz-timeout"
  }, I18N.t("QUIZ_TIMEOUT")))));
}

// ---- le bandeau des dons ----

function texteDon(it) {
  return it.type === "don" ? I18N.t("QUIZ_TICKER_DON", it.nom, it.amount) : I18N.t("QUIZ_TICKER_TOTAL", it.total);
}

// Les dons réels — agrégés par donateur — défilent comme la tape boursière du
// dessus (mêmes classes .fa-tape : piste dupliquée, couture invisible), avec le
// cumul communautaire en fin de cycle. tickerItems() tranche (quiz-ui.js) : le
// composant n'invente jamais de joueur pour remplir la barre. Un seul item
// n'aurait rien à faire défiler : il s'affiche en ligne fixe, comme avant.
function QuizTicker() {
  const {
    actions
  } = useFA();
  const [data, setData] = useState(null);
  useEffect(() => {
    let vivant = true;
    async function charger() {
      const r = await actions.fetchQuizTicker();
      if (vivant && r.ok) setData(r.data);
    }
    charger();
    // Même cadence que les bulles ; le serveur cache sa réponse 30 s de son côté.
    const id = setInterval(charger, QUIZ.QUIZ_INTERVAL_MS);
    return () => {
      vivant = false;
      clearInterval(id);
    };
  }, [actions]);
  const items = QUIZ.tickerItems(data);
  // Pas de don, pas de cumul : pas de barre. Une barre vide serait un bandeau
  // qui occupe l'écran pour ne rien dire.
  if (!items.length) return null;
  if (items.length === 1) {
    return /*#__PURE__*/React.createElement("div", {
      className: "quiz-ticker fa-tape-lane"
    }, /*#__PURE__*/React.createElement("span", {
      className: "fa-tape-label"
    }, I18N.t("FEED_DONATIONS")), /*#__PURE__*/React.createElement("span", {
      className: "fa-tape-single"
    }, /*#__PURE__*/React.createElement(FaText, {
      text: texteDon(items[0]),
      s: 11
    })));
  }
  const piste = cle => /*#__PURE__*/React.createElement("span", {
    className: "fa-tape-run",
    "aria-hidden": cle === "b" ? "true" : undefined
  }, items.map((it, i) => /*#__PURE__*/React.createElement("span", {
    className: "fa-tape-item",
    key: cle + i
  }, /*#__PURE__*/React.createElement("span", {
    className: "fa-tape-copy"
  }, /*#__PURE__*/React.createElement(FaText, {
    text: texteDon(it),
    s: 10
  })))));
  return /*#__PURE__*/React.createElement("div", {
    className: "quiz-ticker fa-tape-lane"
  }, /*#__PURE__*/React.createElement("span", {
    className: "fa-tape-label"
  }, I18N.t("FEED_DONATIONS")), /*#__PURE__*/React.createElement("div", {
    className: "fa-tape toujours fa-tape-window",
    role: "region",
    "aria-label": I18N.t("FEED_DONATIONS"),
    tabIndex: 0
  }, /*#__PURE__*/React.createElement("div", {
    className: "fa-tape-track"
  }, piste("a"), piste("b"))));
}
Object.assign(window, {
  QuizToast,
  QuizTicker,
  quizEstOccupe: estOccupe
});
})();
