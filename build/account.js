/* Généré par tools/precompile.mjs depuis account.jsx — NE PAS ÉDITER. */
(function () {
/* ============================================================
   FRACTAL ARENA — Compte sans wallet : ecrans
   SecretsGate (unique affichage des secrets), RecoverScreen, LockedBanner.
   Les secrets ne sont JAMAIS persistes : ils vivent ici, puis disparaissent.
   ============================================================ */
const {
  useState,
  useEffect,
  useRef
} = React;
const {
  useFA,
  cx,
  Modal,
  SectionHead
} = window;
const I18N = window.FA_I18N;
const ACC = window.FA_ACCOUNT;
function SecretsGate({
  secrets,
  onDone
}) {
  const [confirmed, setConfirmed] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");
  if (!secrets) return null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(secrets.recovery_code);
      setCopyStatus("copied");
    } catch (e) {
      setCopyStatus("failed");
    }
  };
  return /*#__PURE__*/React.createElement(Modal, {
    className: "acc-backup-vault",
    titleId: "acc-backup-title"
  }, /*#__PURE__*/React.createElement("header", {
    className: "acc-backup-hero"
  }, /*#__PURE__*/React.createElement("span", null, I18N.t("ACC_BACKUP_KICKER")), /*#__PURE__*/React.createElement("h2", {
    id: "acc-backup-title"
  }, I18N.t("ACC_SECRETS_TITLE"))), /*#__PURE__*/React.createElement("div", {
    className: "acc-backup-body"
  }, /*#__PURE__*/React.createElement("p", {
    className: "acc-backup-intro"
  }, I18N.t("ACC_SECRETS_INTRO")), /*#__PURE__*/React.createElement("section", {
    className: "acc-backup-code",
    "aria-labelledby": "acc-backup-code-label"
  }, /*#__PURE__*/React.createElement("div", {
    className: "acc-backup-label",
    id: "acc-backup-code-label"
  }, I18N.t("ACC_CODE_LABEL")), /*#__PURE__*/React.createElement("code", {
    dir: "ltr"
  }, secrets.recovery_code), /*#__PURE__*/React.createElement("button", {
    className: "btn acc-backup-copy",
    type: "button",
    onClick: copy
  }, /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 24 24",
    width: "17",
    height: "17",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.5",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("rect", {
    x: "8",
    y: "7",
    width: "11",
    height: "14",
    rx: "2"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M16 7V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h2"
  })), I18N.t("ACC_COPY")), /*#__PURE__*/React.createElement("p", null, I18N.t("ACC_CODE_HINT")), /*#__PURE__*/React.createElement("span", {
    className: "acc-copy-status",
    role: "status"
  }, copyStatus && I18N.t(copyStatus === "copied" ? "ACC_COPIED" : "ACC_COPY_FAILED"))), /*#__PURE__*/React.createElement("p", {
    className: "acc-backup-warning"
  }, I18N.t("ACC_PHISHING_WARN")), /*#__PURE__*/React.createElement("label", {
    className: "acc-backup-confirm"
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: confirmed,
    onChange: e => setConfirmed(e.target.checked)
  }), /*#__PURE__*/React.createElement("span", null, I18N.t("ACC_CONFIRM_SAVED"))), /*#__PURE__*/React.createElement("button", {
    className: "btn lg acc-backup-enter",
    type: "button",
    disabled: !confirmed,
    onClick: onDone
  }, I18N.t("ACC_CONTINUE"), /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 24 24",
    width: "18",
    height: "18",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.6",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M4 12h15m-6-6 6 6-6 6"
  })))));
}

// Camera frames and the QR contents stay in this document. The existing
// recovery action is the only code path that sends a confirmed code.
let qrDecoderPromise;
function loadQrDecoder() {
  if (typeof window.jsQR === "function") return Promise.resolve(window.jsQR);
  if (!qrDecoderPromise) {
    qrDecoderPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "vendor/jsqr-1.4.0.js";
      script.onload = () => typeof window.jsQR === "function" ? resolve(window.jsQR) : reject();
      script.onerror = () => {
        script.remove();
        reject();
      };
      document.head.appendChild(script);
    }).catch(() => {
      qrDecoderPromise = null;
      throw new Error("QR decoder unavailable");
    });
  }
  return qrDecoderPromise;
}
function RecoverQrCamera({
  onResult,
  onStatus
}) {
  const videoRef = useRef(null);
  useEffect(() => {
    const video = videoRef.current;
    let active = true;
    let stream;
    let frameTimer;
    let deadline;
    const stop = () => {
      active = false;
      clearTimeout(frameTimer);
      clearTimeout(deadline);
      if (stream) stream.getTracks().forEach(track => track.stop());
      video.srcObject = null;
    };
    const finish = status => {
      if (!active) return;
      stop();
      onResult(null, status);
    };
    const hide = () => {
      if (document.hidden) finish("");
    };
    const leave = () => finish("");
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", leave);
    const start = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        finish("ACC_QR_UNAVAILABLE");
        return;
      }
      try {
        const input = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: {
              ideal: "environment"
            },
            width: {
              ideal: 720
            }
          }
        });
        if (!active) {
          input.getTracks().forEach(track => track.stop());
          return;
        }
        stream = input;
        stream.getVideoTracks().forEach(track => track.addEventListener("ended", () => finish("ACC_QR_UNAVAILABLE"), {
          once: true
        }));
        video.srcObject = stream;
        await video.play();
        if (!active) return;
        const decode = await loadQrDecoder();
        if (!active) return;
        onStatus("ACC_QR_AIM");
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d", {
          willReadFrequently: true
        });
        function frame() {
          if (!active) return;
          try {
            if (video.readyState >= 2 && video.videoWidth && video.videoHeight) {
              const scale = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight));
              const width = Math.max(1, Math.round(video.videoWidth * scale));
              const height = Math.max(1, Math.round(video.videoHeight * scale));
              if (canvas.width !== width) canvas.width = width;
              if (canvas.height !== height) canvas.height = height;
              ctx.drawImage(video, 0, 0, width, height);
              const pixels = ctx.getImageData(0, 0, width, height);
              const qr = decode(pixels.data, width, height, {
                inversionAttempts: "dontInvert"
              });
              if (qr?.data) {
                const code = window.FA_DEVICE_LINK.codeFromCamera(qr.data);
                if (code) {
                  stop();
                  onResult(code, "ACC_QR_READ");
                  return;
                }
                onStatus("ACC_QR_INVALID");
              }
            }
          } catch (e) {
            finish("ACC_QR_UNAVAILABLE");
            return;
          }
          frameTimer = setTimeout(frame, 180);
        }
        frame();
      } catch (e) {
        finish(e?.name === "NotAllowedError" ? "ACC_QR_DENIED" : "ACC_QR_UNAVAILABLE");
      }
    };
    deadline = setTimeout(() => finish("ACC_QR_TIMEOUT"), 45000);
    start();
    return () => {
      stop();
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", leave);
    };
  }, [onResult, onStatus]);
  return /*#__PURE__*/React.createElement("video", {
    className: "acc-qr-video",
    ref: videoRef,
    autoPlay: true,
    muted: true,
    playsInline: true,
    "aria-hidden": "true"
  });
}
function RecoverScreen({
  onClose
}) {
  const {
    actions,
    toast
  } = useFA();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  // L'échec s'affiche DANS la fenêtre, jamais seulement par un toast.
  //
  // Vécu le 2026-10-23 : le joueur prend son code dans Options (dans l'app
  // UniSat), revient sur le PWA, le saisit… et retombe sur l'accueil sans un
  // mot. La fenêtre se fermait au premier échec (onClose était appelé pour
  // TOUS les cas, pas seulement le succès) et le toast, monté dans l'arbre de
  // l'application, disparaissait avec elle dans le même rendu. Un code de
  // liaison ne vit que quelques minutes : le cas le plus probable était
  // l'expiration, et c'est justement celui qui se taisait.
  //
  // `echec` porte { cle, voie } : la clé i18n à lire ET le chemin tenté. Le
  // même champ sert deux codes de natures très différentes (récupération du
  // compte / liaison d'appareil) — dire lequel a été reconnu évite de faire
  // chercher au joueur une erreur de saisie qui n'existe pas.
  const [echec, setEchec] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [qrStatus, setQrStatus] = useState("");
  const qrButton = useRef(null);
  const recoverButton = useRef(null);
  const finishScan = React.useCallback((nextCode, status) => {
    setScanning(false);
    setQrStatus(status);
    if (nextCode) {
      setCode(nextCode);
      setEchec(null);
    }
    requestAnimationFrame(() => (nextCode ? recoverButton.current : qrButton.current)?.focus());
  }, []);

  // Quel code le joueur tient-il ? Le format tranche, comme avant : un code de
  // liaison est un code Crockford de 16 caractères (avec ou sans tirets, ou
  // l'URL complète d'un QR), tout le reste est traité comme un code de
  // récupération et vérifié par le serveur.
  const DL = window.FA_DEVICE_LINK;
  const lien = DL ? DL.codeFromInput(code) : null;
  const voie = lien ? "lien" : "recuperation";
  const submit = async () => {
    if (busy || scanning) return;
    setBusy(true);
    setEchec(null);
    let r;
    try {
      r = lien ? await actions.claimDeviceLink(lien) : await actions.recoverAccount(code);
    } finally {
      setBusy(false);
    }
    if (r.ok) {
      onClose && onClose();
      return;
    }
    if (r.reason === "seed") {
      setEchec({
        cle: "ACC_RECOVER_SEED_REFUSED",
        voie
      });
      toast(I18N.t("ACC_RECOVER_SEED_REFUSED"), "bad");
      setCode("");
      return;
    }
    if (r.reason === "rate") {
      setEchec({
        cle: "ACC_RECOVER_RATE",
        voie
      });
      return;
    }
    if (r.reason === "session" || r.reason === "sync") {
      setEchec({
        cle: r.reason === "session" ? "DEVLINK_SESSION" : "DEVLINK_SYNC",
        voie
      });
      return;
    }
    // Panne réseau ou serveur (5xx / exception fetch) : le code n'a PAS été jugé faux,
    // on n'a simplement pas pu le vérifier. Même soin que pour verifyOnchain (98082b1) —
    // sinon un joueur avec un code correct mais du réseau instable s'entend dire que son
    // compte est perdu (IMPORTANT 7).
    if (r.reason === "network" || r.reason === "server") {
      setEchec({
        cle: "ACC_RECOVER_ERROR",
        voie
      });
      toast(I18N.t("ACC_RECOVER_ERROR"), "bad");
      return;
    }
    // Refus explicite du serveur. Pour un code de LIAISON, l'écrasante majorité
    // des cas est l'expiration : le message doit le dire, et dire quoi faire.
    const cle = voie === "lien" ? "ACC_RECOVER_LINK_FAIL" : "ACC_RECOVER_FAIL";
    setEchec({
      cle,
      voie
    });
    toast(I18N.t(cle), "bad");
  };
  return /*#__PURE__*/React.createElement(Modal, {
    onClose: onClose,
    accent: "var(--gold)"
  }, /*#__PURE__*/React.createElement(SectionHead, {
    eyebrow: "\uD83D\uDD11 RECOVERY",
    title: I18N.t("ACC_RECOVER_TITLE")
  }), /*#__PURE__*/React.createElement("div", {
    className: "muted mono",
    style: {
      fontSize: 13,
      marginBottom: 14
    }
  }, I18N.t("ACC_RECOVER_SUB")), /*#__PURE__*/React.createElement("input", {
    className: "field",
    style: {
      marginBottom: 8
    },
    value: code,
    autoComplete: "off",
    spellCheck: false,
    "aria-label": I18N.t("ACC_RECOVER_PLACEHOLDER"),
    readOnly: scanning,
    autoCapitalize: "off",
    autoCorrect: "off",
    onChange: e => {
      setCode(e.target.value);
      if (echec) setEchec(null);
      if (qrStatus) setQrStatus("");
    },
    placeholder: I18N.t("ACC_RECOVER_PLACEHOLDER"),
    onKeyDown: e => e.key === "Enter" && submit()
  }), /*#__PURE__*/React.createElement("button", {
    ref: qrButton,
    type: "button",
    className: "btn btn-elec block acc-qr-toggle",
    disabled: busy,
    "aria-expanded": scanning,
    onClick: () => {
      if (scanning) finishScan(null, "");else {
        setQrStatus("ACC_QR_STARTING");
        setScanning(true);
      }
    }
  }, /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 24 24",
    width: "18",
    height: "18",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.5",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M8 10h3v3H8zm5 0h3v3h-3zm1 5h2v2h-2z"
  })), /*#__PURE__*/React.createElement("span", null, I18N.t(scanning ? "ACC_QR_STOP" : "ACC_QR_SCAN"))), qrStatus && /*#__PURE__*/React.createElement("p", {
    className: "acc-qr-status",
    role: "status"
  }, I18N.t(qrStatus)), scanning && /*#__PURE__*/React.createElement(RecoverQrCamera, {
    onResult: finishScan,
    onStatus: setQrStatus
  }), !!code.trim() && /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 10.5,
      color: "var(--text-dim)",
      marginBottom: 10
    }
  }, lien ? I18N.t("ACC_RECOVER_KIND_LINK") : I18N.t("ACC_RECOVER_KIND_RECOVERY")), echec && /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      lineHeight: 1.5,
      marginTop: 4,
      marginBottom: 12,
      padding: "9px 11px",
      borderRadius: 8,
      background: "rgba(255,90,90,0.12)",
      color: "var(--alert)"
    }
  }, I18N.t(echec.cle)), /*#__PURE__*/React.createElement("button", {
    ref: recoverButton,
    className: "btn btn-gold block lg",
    disabled: busy || scanning || !code.trim(),
    onClick: submit
  }, busy ? "…" : I18N.t("ACC_RECOVER_BTN")));
}

/* Pont vers l'app UniSat — mobile sans extension.
   Ce que ce bloc remplace : se déconnecter, rouvrir le jeu dans le navigateur
   de l'app UniSat, retaper un code de récupération. Un code de liaison
   d'appareil (le même que le QR PC→téléphone, écran Options) fait tout ça en
   un toucher : la session suit le joueur dans l'app, où le provider est
   injecté (vérifié en réel le 2026-08-18) et où liaison et retraits se
   signent. Et comme la session y persiste (fa_device_linked), les retraits
   suivants n'ont plus besoin du pont : rouvrir le jeu dans l'app suffit.
   `mode` choisit la marche finale : "link" (volet crypto) ou "withdraw". */
function UnisatAppBridge({
  mode
}) {
  const {
    actions,
    toast
  } = useFA();
  const [link, setLink] = useState(null); // { url, expiresAt }
  const [restant, setRestant] = useState(0);
  const [busy, setBusy] = useState(false);
  const [secours, setSecours] = useState(false); // le pont à code, replié par défaut

  // Même règle que DeviceLinkPanel (Options) : un code mort ne doit pas rester
  // affiché comme s'il était encore collable.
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
    const DL = window.FA_DEVICE_LINK;
    const url = DL.linkUrl(window.location.origin, r.code);
    setLink({
      url,
      code: r.code,
      open: DL.openDappUrl(window.location.origin, r.code),
      expiresAt: Date.now() + r.expires_in * 1000
    });
    setRestant(r.expires_in);
    // PAS de copie du lien : on ne peut RIEN coller dans la recherche de l'app
    // UniSat (constaté par le user, 2026-08-20) — le champ de recherche ne prend
    // pas d'URL, ça n'a pas changé avec le listing. Ce qui a changé : le jeu EST
    // maintenant listé au DApp Center, donc l'app le trouve par son nom si le
    // joueur cherche lui-même. Proposer un collage reste inutile pour autant
    // (même impasse qu'avant), mais l'argument « elle ne le trouve pas non plus »
    // est périmé et ne doit pas servir à justifier une suppression.
    // Le lien universel ci-dessous reste le SEUL chemin en un toucher depuis un
    // navigateur externe ; le code sert de repli une fois dans l'app.
    // PAS de navigation par script ici : après l'await du fetch, le « geste
    // utilisateur » est consommé et Android/iOS refusent d'ouvrir une app sur
    // une navigation lancée hors toucher — constaté en prod le 2026-08-18
    // (deux codes créés, jamais réclamés : le saut ne partait pas).
    // L'ouverture est le VRAI lien <a> rendu ci-dessous, un toucher direct.
  };

  // Lien STATIQUE vers le jeu dans l'app : aucun appel serveur, donc il est
  // prêt dès l'affichage — c'est ce qui permet UN SEUL toucher. Le joueur qui a
  // déjà lié sa session là-bas y retombe connecté et signe son retrait.
  const direct = window.FA_DEVICE_LINK.openDappUrl(window.location.origin);
  return /*#__PURE__*/React.createElement("div", {
    className: "acc-warn",
    style: {
      marginTop: 8,
      fontSize: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      marginBottom: 8
    }
  }, I18N.t(mode === "withdraw" ? "UAPP_WD_INTRO" : "UAPP_LINK_INTRO")), /*#__PURE__*/React.createElement("a", {
    className: "btn btn-elec block",
    style: {
      textAlign: "center"
    },
    href: direct,
    target: "_blank",
    rel: "noopener"
  }, "\u2197 ", I18N.t("UAPP_OPEN_BTN")), !window.FA_ACCOUNT.estDansAppUnisat() && /*#__PURE__*/React.createElement("a", {
    className: "btn-link",
    style: {
      display: "inline-block",
      marginTop: 8,
      color: "var(--text-dim)",
      fontSize: 11,
      textDecoration: "underline"
    },
    href: "https://unisat.io/download",
    target: "_blank",
    rel: "noopener noreferrer"
  }, I18N.t("UAPP_INSTALL")), !secours ?
  /*#__PURE__*/
  /* Le pont à code n'est PAS le chemin courant : il ne sert qu'au premier
     passage, ou si la session de l'app a été perdue. Au premier plan, il
     faisait lire un mode d'emploi d'installation à quelqu'un dont le
     portefeuille est déjà lié — et mettait en avant un code de secours
     dont il n'a aucun usage tant que le bouton marche. */
  React.createElement("button", {
    className: "btn ghost sm block",
    style: {
      marginTop: 8
    },
    onClick: () => setSecours(true)
  }, I18N.t("UAPP_FIRST_TIME")) : /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      lineHeight: 1.7
    }
  }, /*#__PURE__*/React.createElement("div", null, I18N.t("UAPP_STEP1")), /*#__PURE__*/React.createElement("div", null, I18N.t("UAPP_STEP2")), /*#__PURE__*/React.createElement("div", null, I18N.t(mode === "withdraw" ? "UAPP_STEP3_WD" : "UAPP_STEP3_LINK"))), !link ? /*#__PURE__*/React.createElement("button", {
    className: "btn btn-elec block",
    style: {
      marginTop: 10
    },
    disabled: busy,
    onClick: generer
  }, I18N.t("UAPP_PREP_BTN")) : /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement("a", {
    className: "btn btn-elec block",
    style: {
      textAlign: "center"
    },
    href: link.open,
    target: "_blank",
    rel: "noopener"
  }, "\u2197 ", I18N.t("UAPP_OPEN_BTN")), /*#__PURE__*/React.createElement("div", {
    style: {
      margin: "10px 0 6px"
    }
  }, I18N.t("UAPP_FALLBACK")), /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 15,
      fontWeight: 700,
      letterSpacing: 1,
      userSelect: "all"
    }
  }, link.code), /*#__PURE__*/React.createElement("div", {
    className: "mono muted",
    style: {
      fontSize: 10.5,
      margin: "6px 0"
    }
  }, I18N.t("OP_DEVLINK_TTL", restant)))));
}

/* Le geste de liaison, en deux temps : on demande son adresse à UniSat, on la
   MONTRE, et rien ne part avant un second clic.

   Pourquoi (incident du 2026-07-30) : le bouton liait directement le compte actif
   de l'extension, sans jamais afficher l'adresse. Le user a lié son compte de
   test à l'adresse de son compte de jeu principal — sans l'avoir voulu, sans
   l'avoir vue. Or lier redirige tous les retraits futurs, déclenche un envoi
   on-chain de 1 000 sats, et le jeu refuse ensuite tout relink (« un compte = un
   portefeuille ») : seul un accès direct à la base a pu le défaire.

   Composant unique, monté partout où l'on peut lier : deux implémentations
   divergeraient, et c'est celle sans confirmation qui ferait le dégât. */
function LinkWalletButton({
  onLinked,
  disabled
}) {
  const {
    actions,
    toast
  } = useFA();
  const [pending, setPending] = useState(""); // adresse en attente de confirmation
  const [busy, setBusy] = useState(false);
  const REFUS = {
    "no-unisat": "ACC_LINK_NO_UNISAT",
    "taken": "ACC_LINK_TAKEN",
    "same": "ACC_LINK_SAME",
    "rejected": "ACC_LINK_REJECTED",
    "bad-address": "ACC_LINK_FAIL"
  };
  const demander = async () => {
    setBusy(true);
    let r;
    try {
      r = await actions.requestWalletAddress();
    } finally {
      setBusy(false);
    }
    if (r.ok) {
      setPending(r.wallet);
      return;
    }
    toast(I18N.t(REFUS[r.reason] || "ACC_LINK_FAIL"), "bad");
  };

  // C'est `pending` qui part — la valeur affichée, pas une relecture d'UniSat.
  const confirmer = async () => {
    setBusy(true);
    let r;
    try {
      r = await actions.linkWallet(pending);
    } finally {
      setBusy(false);
    }
    if (r.ok) {
      setPending("");
      toast(I18N.t("ACC_LINK_OK"), "good");
      onLinked && onLinked();
      return;
    }
    setPending("");
    toast(I18N.t(REFUS[r.reason] || "ACC_LINK_FAIL"), "bad");
  };
  if (!pending) {
    // Sans extension injectée, rien n'est signable sur place : le dire ICI, pas
    // après un clic qui échoue. Le chemin de secours dépend de l'appareil
    // (cheminLiaison) : sur mobile, le pont vers l'app UniSat — dont le
    // navigateur intégré injecte le provider ; sur ordinateur, l'extension (le
    // bouton reste actif, elle peut s'injecter tardivement). Sur le chemin
    // mobile, le bouton disparaît : il ne peut pas aboutir, et les étapes du
    // pont désignent leur propre bouton.
    const chemin = ACC.cheminLiaison(ACC.hasProvider(), ACC.estNavigateurMobile());
    return /*#__PURE__*/React.createElement(React.Fragment, null, chemin !== "unisat-app" && /*#__PURE__*/React.createElement("button", {
      className: "btn block",
      disabled: busy || disabled,
      onClick: demander
    }, I18N.t("ACC_LINK_BTN")), chemin === "desktop" && /*#__PURE__*/React.createElement("div", {
      className: "acc-warn",
      style: {
        marginTop: 8,
        fontSize: 12
      }
    }, /*#__PURE__*/React.createElement("div", null, I18N.t("ACC_LINK_DESKTOP_ONLY")), /*#__PURE__*/React.createElement("a", {
      className: "btn btn-elec block",
      style: {
        marginTop: 10,
        textAlign: "center"
      },
      href: "https://unisat.io/download",
      target: "_blank",
      rel: "noopener noreferrer"
    }, "\u2913 ", I18N.t("OB_INSTALL_EXT_BTN")), /*#__PURE__*/React.createElement("div", {
      className: "muted",
      style: {
        fontSize: 11,
        marginTop: 8,
        lineHeight: 1.6
      }
    }, I18N.t("ACC_LINK_INSTALL_HINT")), /*#__PURE__*/React.createElement("button", {
      className: "btn-link",
      style: {
        marginTop: 6,
        background: "none",
        border: "none",
        color: "var(--text-dim)",
        fontSize: 11,
        cursor: "pointer",
        textDecoration: "underline"
      },
      onClick: () => window.location.reload()
    }, I18N.t("ACC_LINK_RELOAD"))), chemin === "unisat-app" && /*#__PURE__*/React.createElement(UnisatAppBridge, {
      mode: "link"
    }));
  }
  return /*#__PURE__*/React.createElement("div", {
    className: "acc-warn",
    style: {
      marginTop: 4
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      marginBottom: 8
    }
  }, I18N.t("ACC_LINK_CONFIRM")), /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 12,
      wordBreak: "break-all",
      marginBottom: 10
    }
  }, pending), /*#__PURE__*/React.createElement("div", {
    className: "muted",
    style: {
      fontSize: 11,
      lineHeight: 1.5,
      marginBottom: 10
    }
  }, I18N.t("ACC_LINK_OTHER_ADDR")), /*#__PURE__*/React.createElement("button", {
    className: "btn btn-gold block",
    disabled: busy,
    onClick: confirmer
  }, I18N.t("ACC_LINK_CONFIRM_BTN")), /*#__PURE__*/React.createElement("button", {
    className: "btn block sm",
    style: {
      marginTop: 6
    },
    disabled: busy,
    onClick: () => setPending("")
  }, I18N.t("ACC_LINK_CANCEL")));
}

/* Le volet crypto du parcours, en cinq états tous dictés par le serveur.
   Extrait de LockedBanner (2026-07-29) pour être monté aussi par la fenêtre
   « Bien joué » : deux copies auraient divergé, et le joueur aurait vu un écran
   différent selon la porte empruntée.
   `onLinked` permet à l'appelant de réagir à la liaison (la fenêtre de fin, elle,
   reste ouverte : lier n'est pas la fin, la poussière part ensuite). */
/* Real wallet practice. Only the authenticated server can certify progress. */
function TransactionTraining({
  onDeposit,
  onOpenWallet,
  compact = false
}) {
  const {
    g
  } = useFA();
  const [state, setState] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const generation = useRef(0);
  const auth = g.authToken;
  const wallet = g.wallet;
  const load = async (verify = false) => {
    const id = ++generation.current;
    if (!auth || !wallet || window.FA_LOCAL_PREVIEW) return;
    if (verify) setBusy(true);
    try {
      const r = await fetch(window.FA_API_URL + "/discovery/transaction-training" + (verify ? "/verify-swap" : ""), {
        method: verify ? "POST" : "GET",
        headers: {
          Authorization: "Bearer " + auth
        },
        cache: "no-store"
      });
      const d = await r.json();
      if (id !== generation.current) return;
      if (!r.ok) {
        setNotice("TR_UNAVAILABLE");
        return;
      }
      setState(d);
      setNotice(verify && d.status === "not_seen" ? "TR_NOT_SEEN" : verify && d.status === "unavailable" ? "TR_UNAVAILABLE" : null);
    } catch {
      if (id === generation.current) setNotice("TR_UNAVAILABLE");
    } finally {
      if (id === generation.current) setBusy(false);
    }
  };
  useEffect(() => {
    setState(null);
    setNotice(null);
    setBusy(false);
    load();
    const refresh = () => {
      if (!document.hidden) load();
    };
    window.addEventListener("focus", refresh);
    window.addEventListener("fa:fa-remainder", refresh);
    const timer = setInterval(refresh, 60000);
    return () => {
      generation.current++;
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("fa:fa-remainder", refresh);
    };
  }, [auth, wallet, g.linkedWallet]);
  const t = I18N.t;
  const status = state?.airdrop;
  return /*#__PURE__*/React.createElement("section", {
    className: "transaction-training " + (compact ? "transaction-training-compact" : ""),
    "aria-label": t("TR_TITLE")
  }, /*#__PURE__*/React.createElement("header", null, /*#__PURE__*/React.createElement("span", {
    className: "eyebrow"
  }, t("TR_KICKER")), /*#__PURE__*/React.createElement("h2", null, t("TR_TITLE")), /*#__PURE__*/React.createElement("p", null, t("TR_INTRO"))), state?.linked === false && /*#__PURE__*/React.createElement("p", {
    className: "acc-warn"
  }, t("TR_LINK")), /*#__PURE__*/React.createElement("ol", {
    className: "transaction-training-steps"
  }, /*#__PURE__*/React.createElement("li", null, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("strong", null, t("TR_AIRDROP")), /*#__PURE__*/React.createElement("p", null, t("TR_AIRDROP_DESC")), /*#__PURE__*/React.createElement("span", {
    className: "transaction-training-status",
    "data-done": status === "broadcast"
  }, t(status === "broadcast" ? "TR_BROADCAST" : status === "wallet_no_activity" ? "TR_NO_FB" : status === "pending" ? "TR_PENDING" : status === "review" ? "TR_AIRDROP_REVIEW" : status === "history_unknown" ? "TR_HISTORY_UNKNOWN" : state?.linked ? "TR_WAIT" : "TR_STATUS_UNKNOWN")), state?.airdrop_txid && /*#__PURE__*/React.createElement("p", {
    className: "transaction-training-id"
  }, state.airdrop_txid))), /*#__PURE__*/React.createElement("li", null, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("strong", null, t("TR_SWAP")), /*#__PURE__*/React.createElement("p", null, t("TR_SWAP_DESC")), /*#__PURE__*/React.createElement("p", null, t("TR_FEES")), /*#__PURE__*/React.createElement("span", {
    className: "transaction-training-status",
    "data-done": !!state?.swap_verified
  }, t(state?.swap_verified ? "TR_SWAP_OK" : "TR_SWAP_WAIT")), /*#__PURE__*/React.createElement("div", {
    className: "transaction-training-actions"
  }, /*#__PURE__*/React.createElement("a", {
    className: "btn btn-elec",
    href: "https://inswap.net/swap?t0=FractalArena&t1=sFB___000",
    target: "_blank",
    rel: "noopener noreferrer"
  }, t("TR_OPEN_SWAP"), " \u2197"), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn",
    disabled: busy || !state?.linked,
    onClick: () => load(true)
  }, t("TR_VERIFY_SWAP"))))), /*#__PURE__*/React.createElement("li", null, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("strong", null, t("TR_DEPOSIT")), /*#__PURE__*/React.createElement("p", null, t("TR_DEPOSIT_DESC")), /*#__PURE__*/React.createElement("span", {
    className: "transaction-training-status",
    "data-done": !!state?.deposit_verified
  }, t(state?.deposit_verified ? "TR_DEPOSIT_OK" : "TR_DEPOSIT_WAIT")), /*#__PURE__*/React.createElement("div", {
    className: "transaction-training-actions"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn btn-elec",
    disabled: !state?.swap_verified,
    onClick: onDeposit || onOpenWallet
  }, t("TR_OPEN_DEPOSIT")))))), state?.deposit_verified && /*#__PURE__*/React.createElement("p", {
    className: "transaction-training-complete",
    role: "status"
  }, t("TR_COMPLETE")), notice && /*#__PURE__*/React.createElement("p", {
    className: "acc-warn",
    role: "status"
  }, t(notice)), /*#__PURE__*/React.createElement("p", {
    className: "transaction-training-note"
  }, t("TR_SUPPORT")), /*#__PURE__*/React.createElement("button", {
    className: "btn block",
    type: "button",
    disabled: busy || !auth,
    onClick: () => load()
  }, t("TR_REFRESH")));
}
function CryptoVolet({
  disc,
  reload,
  onLinked,
  onOpenWallet
}) {
  const {
    g,
    actions,
    toast
  } = useFA();
  const [txid, setTxid] = useState("");
  const [sending, setSending] = useState(false);
  // Un natif est « deja lie » par nature : son wallet EST son compte.
  const lie = !!g.linkedWallet || g.accountKind === ACC.KIND_UNISAT;
  // Ce qu'il reste a faire, relu ici aussi : c'est cette valeur qui dit s'il faut
  // ATTENDRE (et donc se relire). La fenetre de fin s'en sert pour son sous-titre.
  // Une seule regle, deux lectures — jamais deux regles.
  const etape = ACC.discoveryNextAction(disc, g.linkedWallet, g.accountKind === ACC.KIND_UNISAT);

  // La poussiere part APRES la liaison (envoi asynchrone cote serveur) : a
  // l'instant ou le joueur lie, l'etat relu dit encore « pas envoyee ». Cet ecran
  // ne se relisait qu'une fois — devant « Compte quelques minutes », plus rien ne
  // bougeait, et l'epreuve du txid n'apparaissait qu'en quittant l'ecran pour y
  // revenir (signale par le fondateur le 2026-09-23). On se relit donc pendant
  // l'attente. Effet de bord utile : GET /discovery/state est justement le
  // troisieme declencheur de l'envoi cote serveur (reprise apres un plafond
  // quotidien ou une panne UniSat) — un client qui attend redonne sa chance a un
  // envoi qui n'a jamais eu lieu, au lieu de laisser le joueur sur un silence.
  // `reload` est recree a chaque rendu du parent : le garder dans une ref evite de
  // relancer le minuteur a chaque rendu — sinon il ne se declencherait jamais.
  const reloadRef = useRef(reload);
  reloadRef.current = reload;
  useEffect(() => {
    if (etape !== "dust") return undefined;
    const id = setInterval(() => {
      const relire = reloadRef.current;
      if (relire) relire();
    }, 15000);
    return () => clearInterval(id);
  }, [etape]);
  const submitTxid = async () => {
    setSending(true);
    let r;
    try {
      r = await actions.submitDustTxid(txid);
    } finally {
      setSending(false);
    }
    if (r.ok) {
      toast(I18N.t("DISC_TXID_OK"), "good");
      setTxid("");
      reload && reload(); // relire l'état plutôt que de le patcher : une seule source de vérité
      return;
    }
    const messages = {
      dust: "DISC_TXID_NONE",
      bad: "DISC_TXID_BAD"
    };
    toast(I18N.t(messages[r.reason] || "ACC_VERIFY_ERR"), "bad");
  };
  return /*#__PURE__*/React.createElement(React.Fragment, null, !disc.game_done && /*#__PURE__*/React.createElement("div", {
    className: "muted",
    style: {
      fontSize: 12,
      lineHeight: 1.6,
      opacity: 0.65
    }
  }, I18N.t("DISC_CRYPTO_LOCKED")), disc.game_done && !lie && /*#__PURE__*/React.createElement(LinkWalletButton, {
    onLinked: () => {
      reload && reload();
      onLinked && onLinked();
    }
  }), disc.game_done && lie && !disc.dust_sent && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "muted",
    style: {
      fontSize: 12,
      lineHeight: 1.6
    }
  }, I18N.t("DISC_DUST_WAIT")), /*#__PURE__*/React.createElement("div", {
    className: "muted mono",
    style: {
      fontSize: 11,
      marginTop: 6,
      opacity: 0.75
    }
  }, I18N.t("DISC_DUST_AUTO"))), disc.game_done && lie && disc.dust_sent && /*#__PURE__*/React.createElement("p", {
    className: "acc-warn"
  }, I18N.t("DISC_AIRDROP_PROOF", window.FA_DATA.ECON.FIRST_PROOF_MIN_FB_SATS.toLocaleString({
    FR: "fr-FR",
    EN: "en-US",
    ZH: "zh-CN"
  }[I18N.getLang()]))), disc.game_done && lie && disc.dust_sent && !disc.txid_verified && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "muted",
    style: {
      fontSize: 12,
      lineHeight: 1.6
    }
  }, I18N.t("DISC_DUST_ARRIVED")), /*#__PURE__*/React.createElement("label", {
    className: "mono",
    style: {
      fontSize: 12,
      display: "block",
      margin: "10px 0 4px"
    }
  }, I18N.t("DISC_TXID_LABEL")), /*#__PURE__*/React.createElement("input", {
    className: "field",
    value: txid,
    onChange: e => setTxid(e.target.value),
    placeholder: I18N.t("DISC_TXID_PLACEHOLDER"),
    autoComplete: "off",
    autoCapitalize: "off",
    autoCorrect: "off",
    spellCheck: false
  }), /*#__PURE__*/React.createElement("div", {
    className: "muted",
    style: {
      fontSize: 11,
      marginTop: 4
    }
  }, I18N.t("DISC_TXID_HINT")), disc.txid_reward > 0 && /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 12,
      marginTop: 6,
      color: "var(--gold)"
    }
  }, I18N.t("DISC_TXID_REWARD", disc.txid_reward)), /*#__PURE__*/React.createElement("button", {
    className: "btn block",
    style: {
      marginTop: 10
    },
    disabled: sending || !txid.trim(),
    onClick: submitTxid
  }, I18N.t("DISC_TXID_BTN"))), disc.txid_verified && /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 12,
      lineHeight: 1.6,
      color: "var(--success)"
    }
  }, I18N.t("DISC_TXID_OK"), g.onchainVerified === true && /*#__PURE__*/React.createElement("div", null, I18N.t("ACC_HOWTO_CAP")), /*#__PURE__*/React.createElement(TransactionTraining, {
    compact: true,
    onOpenWallet: onOpenWallet || (() => actions.setView("wallet"))
  })));
}

/* « Bien joué » — la fenêtre qui conclut le parcours.
   Le volet crypto n'avait qu'une porte : le bandeau des gains verrouillés, que le
   joueur peut fermer et qui se tait alors 24 h. Fermé, aucun écran ne proposait
   plus de lier son portefeuille — il ne restait que la console du navigateur.
   Celle-ci s'ouvre d'elle-même quand la sixième étape vient d'être réclamée, et
   ne se laisse pas condamner : la refermer ne l'empêche pas de revenir. */
function DiscoveryFinish({
  disc,
  reload,
  onClose
}) {
  const {
    g,
    actions
  } = useFA();
  if (!disc) return null;
  // Le sous-titre annonce ce qu'il reste à FAIRE. Il parlait de « relier un
  // portefeuille » même une fois le portefeuille lié (constaté en prod le
  // 2026-07-30, à l'étape txid) : un écran qui décrit une étape déjà franchie
  // fait douter le joueur de ce qu'il vient de faire.
  const etape = ACC.discoveryNextAction(disc, g.linkedWallet, g.accountKind === ACC.KIND_UNISAT);
  return /*#__PURE__*/React.createElement(Modal, {
    onClose: onClose,
    accent: "var(--gold)"
  }, /*#__PURE__*/React.createElement(SectionHead, {
    eyebrow: "\uD83C\uDF89 BIEN JOU\xC9",
    title: I18N.t("DISC_FINISH_TITLE")
  }), etape === "link" && /*#__PURE__*/React.createElement("div", {
    className: "muted",
    style: {
      fontSize: 13,
      lineHeight: 1.7,
      marginBottom: 14
    }
  }, I18N.t("DISC_FINISH_SUB")), /*#__PURE__*/React.createElement(CryptoVolet, {
    disc: disc,
    reload: reload,
    onOpenWallet: () => {
      onClose?.();
      actions.setView("wallet");
    }
  }), /*#__PURE__*/React.createElement("div", {
    className: "acc-warn",
    style: {
      marginTop: 14
    }
  }, I18N.t("ACC_PHISHING_WARN")));
}
const DISMISS_KEY = "fa_locked_banner_dismissed";
function readDismissed() {
  try {
    return parseInt(localStorage.getItem(DISMISS_KEY) || "0", 10) || 0;
  } catch (e) {
    return 0;
  }
}
function writeDismissed(ts) {
  try {
    localStorage.setItem(DISMISS_KEY, String(ts));
  } catch (e) {}
}
function LockedBanner() {
  const {
    g,
    actions,
    toast
  } = useFA();
  const [dismissedAt, setDismissedAt] = useState(readDismissed);
  const [howto, setHowto] = useState(false);
  const [checking, setChecking] = useState(false);
  // Parcours de découverte. Chargé à l'ouverture de la fenêtre seulement : le
  // bandeau est monté en permanence, un appel au montage serait tiré à chaque
  // session pour des joueurs qui n'ouvriront jamais ce panneau.
  const [disc, setDisc] = useState(null);
  const show = ACC.shouldShowLockedBanner({
    kind: g.accountKind,
    onchainVerified: g.onchainVerified,
    dismissedAt,
    now: Date.now()
  });
  if (!show && !howto) return null;

  // Compte cree sans wallet : il lie SON propre portefeuille, qui devient sa
  // destination de retrait. Compte venu d'UniSat mais pas encore verifie : il
  // prouve simplement l'activite de l'adresse avec laquelle il est deja connecte —
  // rien a lier, elle est deja la sienne.
  const genere = g.accountKind === ACC.KIND_GENERATED;
  const loadDisc = () => {
    actions.discoveryState().then(r => {
      if (r.ok) setDisc(r.data);
    }).catch(() => {});
  };
  const openHowto = () => {
    setHowto(true);
    loadDisc();
  };

  // L'éligibilité à la découverte est indépendante de la vérification UniSat.
  const parcours = !!(disc && disc.eligible);
  const close = () => {
    const t = Date.now();
    writeDismissed(t);
    setDismissedAt(t);
  };
  const check = async () => {
    setChecking(true);
    let r;
    try {
      r = await actions.verifyOnchain();
    } finally {
      setChecking(false);
    }
    if (r.ok && r.verified) {
      toast(I18N.t("ACC_VERIFY_OK"), "good");
      setHowto(false);
      return;
    }
    if (r.ok && !r.verified) {
      toast(I18N.t("ACC_VERIFY_NONE"), "bad");
      return;
    }
    toast(I18N.t("ACC_VERIFY_ERR"), "bad");
  };
  return /*#__PURE__*/React.createElement(React.Fragment, null, show && /*#__PURE__*/React.createElement("div", {
    className: "acc-banner"
  }, /*#__PURE__*/React.createElement("span", {
    className: "grow"
  }, "\uD83D\uDD12 ", I18N.t("ACC_LOCKED_BANNER")), /*#__PURE__*/React.createElement("button", {
    className: "btn sm",
    onClick: openHowto
  }, I18N.t("ACC_LOCKED_HOW")), /*#__PURE__*/React.createElement("button", {
    className: "btn-link",
    style: {
      background: "none",
      border: "none",
      color: "var(--text-dim)",
      fontSize: 11,
      cursor: "pointer",
      textDecoration: "underline"
    },
    onClick: close
  }, I18N.t("ACC_LOCKED_CLOSE"))), howto && /*#__PURE__*/React.createElement(Modal, {
    onClose: () => setHowto(false),
    accent: "var(--gold)"
  }, /*#__PURE__*/React.createElement(SectionHead, {
    eyebrow: "\uD83D\uDD13 UNLOCK",
    title: I18N.t("ACC_HOWTO_TITLE")
  }), /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 13,
      lineHeight: 2
    }
  }, genere ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", null, I18N.t("ACC_HOWTO_1")), /*#__PURE__*/React.createElement("div", null, I18N.t("ACC_HOWTO_2")), /*#__PURE__*/React.createElement("div", null, I18N.t("ACC_HOWTO_3"))) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", null, I18N.t("ACC_VERIFY_HOWTO_WALLET")), /*#__PURE__*/React.createElement("div", null, I18N.t("ACC_VERIFY_HOWTO_BALANCE")))), /*#__PURE__*/React.createElement("div", {
    className: "acc-warn",
    style: {
      marginTop: 12
    }
  }, I18N.t("ACC_PHISHING_WARN")), /*#__PURE__*/React.createElement("div", {
    className: "muted",
    style: {
      fontSize: 12,
      marginTop: 12,
      lineHeight: 1.6
    }
  }, I18N.t("ACC_HOWTO_CAP")), !genere && g.onchainVerified === false && /*#__PURE__*/React.createElement("button", {
    className: "btn block",
    style: {
      marginTop: 14
    },
    disabled: checking,
    onClick: check
  }, I18N.t("ACC_VERIFY_BTN")), parcours ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 16,
      borderTop: "1px solid var(--line)",
      paddingTop: 14
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "mono",
    style: {
      fontSize: 13,
      marginBottom: 8
    }
  }, I18N.t("DISC_CRYPTO_TITLE")), /*#__PURE__*/React.createElement(CryptoVolet, {
    disc: disc,
    reload: loadDisc
  })) : genere &&
  /*#__PURE__*/
  // Compte généré hors parcours : lier conclut, on ferme. Même bouton
  // confirmé que dans le parcours — c'est le même geste irréversible.
  React.createElement("div", {
    style: {
      marginTop: 14
    }
  }, /*#__PURE__*/React.createElement(LinkWalletButton, {
    onLinked: () => setHowto(false)
  }))));
}
Object.assign(window, {
  SecretsGate,
  RecoverScreen,
  LockedBanner,
  TransactionTraining,
  CryptoVolet,
  DiscoveryFinish,
  LinkWalletButton,
  UnisatAppBridge
});
})();
