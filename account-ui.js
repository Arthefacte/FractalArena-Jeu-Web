/* ============================================================
   FRACTAL ARENA — Compte sans wallet : helpers purs (testables Node)
   Le serveur fait foi (accounts.js) : ici, seulement les decisions
   d'affichage et la regle de stockage du jeton de session.
   ============================================================ */
(function () {
  const TOKEN_KEY = "fa_auth_token";
  const KIND_KEY = "fa_account_kind";
  const KIND_GENERATED = "generated";
  const KIND_UNISAT = "unisat";
  // Un logout invalide aussi les traitements asynchrones partis avec l'ancienne
  // session. Cette generation reste volontairement en memoire : elle distingue
  // deux sessions meme si le serveur leur a remis exactement le meme jeton.
  let authGeneration = 0;

  // L'app tourne-t-elle en fenetre installee (PWA) plutot que dans un onglet ?
  // Gardes larges : ces API manquent dans les environnements de test et sur
  // certains navigateurs — l'absence de reponse doit valoir "onglet", jamais une
  // exception au chargement du module.
  function estAppInstallee() {
    try {
      if (window.navigator && window.navigator.standalone === true) return true;
      return !!(window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);
    } catch (e) { return false; }
  }

  // Ou vit le jeton de session.
  //
  // Un compte genere n'a rien a re-signer : son jeton persiste en localStorage,
  // sinon il faudrait ressaisir le code de recuperation a chaque fois.
  //
  // Un compte UniSat gardait le sien en sessionStorage (efface a la fermeture,
  // audit 2026-06-24), au motif qu'il « peut re-signer silencieusement a tout
  // moment ». EN APPLICATION INSTALLEE, CE MOTIF EST FAUX : la popup
  // d'approbation d'UniSat ne s'affiche pas dans une fenetre standalone, et il
  // n'y a ni barre d'adresse ni barre d'extensions pour aller la chercher. Le
  // joueur ne pouvait donc plus combattre des la deuxieme ouverture (constate en
  // conditions reelles le 2026-08-02).
  //
  // On persiste donc aussi le jeton UniSat quand on est en fenetre installee.
  // Ce que ca coute, dit franchement : un jeton qui survit a la fermeture est un
  // jeton qu'une XSS pourrait voler. Ce qui le borne : la CSP est stricte depuis
  // le 2026-08-01 (ni script en ligne, ni eval), et ce jeton est de portee
  // `session` — IL NE PERMET PAS DE RETIRER DES FONDS, un retrait exige une
  // signature separee en portee `withdraw`. C'est deja le traitement des
  // comptes generes. En onglet, ou la popup fonctionne, rien ne change.
  // Appareil rejoint par liaison (QR depuis le PC) : il n'a PAS d'extension
  // UniSat, donc « peut re-signer a tout moment » y est faux au meme titre
  // qu'en fenetre installee — sessionStorage y condamnerait le joueur a
  // re-scanner un QR a chaque ouverture. Le marqueur persiste avec le jeton
  // et part avec lui (clearToken).
  const DEVICE_LINKED_KEY = "fa_device_linked";
  const DEVICE_SESSION_KEY = "fa_device_session_revision";
  function deviceSessionRevision() { return get(window.localStorage, DEVICE_SESSION_KEY); }
  function announceDeviceSession() {
    const revision = String(Date.now()) + "." + Math.random().toString(36).slice(2);
    set(window.localStorage, DEVICE_SESSION_KEY, revision);
    return deviceSessionRevision();
  }
  function markDeviceLinked() { set(window.localStorage, DEVICE_LINKED_KEY, "1"); }
  function estAppareilLie() { return get(window.localStorage, DEVICE_LINKED_KEY) === "1"; }

  function store(kind) {
    if (kind === KIND_GENERATED) return window.localStorage;
    return (estAppInstallee() || estAppareilLie()) ? window.localStorage : window.sessionStorage;
  }
  function get(s, k) { try { return s.getItem(k) || ""; } catch (e) { return ""; } }
  function set(s, k, v) { try { s.setItem(k, v); } catch (e) {} }
  function del(s, k) { try { s.removeItem(k); } catch (e) {} }

  function readKind() { return get(window.localStorage, KIND_KEY); }

  function readToken() {
    const shared = get(window.localStorage, TOKEN_KEY);
    // Session storage is scoped to a window. An installed app may retain an
    // old value after a QR is accepted in a different window of the same origin.
    return (estAppareilLie() && shared) || get(window.sessionStorage, TOKEN_KEY) || shared;
  }

  function writeToken(token, kind) {
    const k = kind || readKind() || KIND_UNISAT;
    if (!token) { clearToken(); return; }
    // Purger l'autre stockage AVANT d'ecrire : jamais deux jetons en vie, sinon
    // readToken pourrait rendre le perime apres un changement de compte.
    // On deduit "l'autre" de la cible reellement choisie par store() — le
    // deduire du `kind` seul etait juste tant qu'UniSat signifiait
    // sessionStorage, ce qui n'est plus vrai en application installee.
    const cible = store(k);
    del(cible === window.localStorage ? window.sessionStorage : window.localStorage, TOKEN_KEY);
    set(cible, TOKEN_KEY, token);
    set(window.localStorage, KIND_KEY, k);
  }

  function clearToken() {
    authGeneration += 1;
    del(window.sessionStorage, TOKEN_KEY);
    del(window.localStorage, TOKEN_KEY);
    del(window.localStorage, KIND_KEY);
    del(window.localStorage, DEVICE_LINKED_KEY);
  }

  // makeRecoveryCode() serveur : randomBytes(24).toString("base64url") → 32
  // caracteres de l'alphabet base64url. On borne large mais on borne (le serveur
  // refuse au-dela de 256).
  const CODE_RE = /^[A-Za-z0-9_-]{24,256}$/;
  function isValidRecoveryCode(s) {
    return typeof s === "string" && CODE_RE.test(s.trim());
  }

  // Garde anti-phishing : si le joueur colle sa seed dans le champ du code, on
  // refuse AVANT tout envoi reseau et on l'avertit. La seed ne doit jamais
  // quitter sa machine, y compris vers nous.
  function looksLikeSeed(s) {
    if (typeof s !== "string") return false;
    const words = s.trim().split(/\s+/).filter(Boolean);
    return words.length >= 11 && words.every((w) => /^[a-zA-Z]+$/.test(w));
  }

  const BANNER_SNOOZE_MS = 24 * 3600 * 1000;
  // Le serveur verrouille l'economie sur onchain_verified (colonne NOT NULL DEFAULT
  // FALSE, jamais renseignee a l'insertion d'un nouveau joueur) — PAS sur le type de
  // compte. Un joueur UniSat tout neuf a donc, lui aussi, ses gains verrouilles cote
  // serveur ; sans ce bandeau il n'a ni explication ni acces au bouton de verification
  // on-chain (qui vit dans sa modale). Les comptes deja existants ont ete backfilles a
  // TRUE cote serveur : ce changement ne les affecte pas (audit IMPORTANT 6, 2026-07-27).
  function shouldShowLockedBanner(o) {
    const s = o || {};
    if (s.onchainVerified !== false) return false;
    const now = s.now || 0;
    const dismissed = s.dismissedAt || 0;
    return now - dismissed >= BANNER_SNOOZE_MS;
  }

  // Qui signe une demande de retrait, et pour quel compte.
  //
  // Un compte genere ne peut PAS signer sous sa propre adresse : elle est produite
  // par le serveur, qui seul en detient la seed. UniSat, lui, ne sait signer que le
  // portefeuille du joueur. Le joueur signe donc avec son PORTEFEUILLE LIE, et le
  // serveur emet le jeton pour son COMPTE (parametre `account`, serveur PR #72).
  //
  // Renvoie null quand aucun retrait n'est possible — un compte genere qui n'a lie
  // aucun portefeuille. L'appelant doit alors dire quoi faire (lier son
  // portefeuille), pas laisser partir une signature vouee au refus.
  function withdrawSigner(state) {
    const s = state || {};
    const wallet = s.wallet || "";
    const linked = s.linkedWallet || "";
    if (!wallet) return null;
    if (s.accountKind !== KIND_GENERATED) return { signer: wallet, account: null };
    if (!linked) return null;
    // linked === wallet : le serveur refuse deja (« portefeuille identique »), et
    // viser un compte egal au signataire ne changerait rien au message signe.
    return linked === wallet ? { signer: wallet, account: null } : { signer: linked, account: wallet };
  }

  // Adresse vers laquelle partiront reellement les jetons. Meme regle que le
  // serveur (`destination = linked_wallet || wallet`) : le joueur doit pouvoir la
  // verifier avant de retirer, elle n'etait affichee nulle part.
  function withdrawDestination(state) {
    const s = state || {};
    return s.linkedWallet || s.wallet || "";
  }

  // Ce qu'il reste a faire du volet crypto, ou null s'il n'y a rien a demander.
  // Tout vient du serveur (/discovery/state) : le client ne decide jamais si un
  // parcours est fini, il le lit.
  //
  // Sert deux affichages : la fenetre « Bien joue » qui s'ouvre d'elle-meme quand
  // la sixieme etape vient d'etre reclamee, et la porte permanente du panneau du
  // parcours. Avant, la seule porte etait un bandeau fermable qui se taisait
  // ensuite 24 h : un joueur qui l'avait ferme finissait ses six etapes sans
  // qu'aucun ecran ne lui propose de lier son portefeuille.
  // `isNative` : un compte venu avec UniSat n'a rien a lier — son wallet EST son
  // compte, et le serveur refuse d'ailleurs de lier un compte natif. Pour lui,
  // l'etape « link » n'existe pas : poussiere puis txid directement.
  function discoveryNextAction(disc, linkedWallet, isNative) {
    if (!disc || !disc.eligible || !disc.game_done) return null;
    if (disc.txid_verified) return null;
    if (!linkedWallet && !isNative) return "link";
    return disc.dust_sent ? "txid" : "dust";
  }

  // Le portefeuille UniSat à interroger — JAMAIS window.unisat en direct.
  //
  // UniSat a introduit `window.unisat_wallet` parce que de nombreux portefeuilles
  // forkent leur code et injectent eux aussi `window.unisat` (docs/api/browser-detection.md
  // de unisat-wallet/wallet). Sur une machine où un fork est installé, `window.unisat`
  // peut donc désigner un AUTRE portefeuille que celui que le joueur croit utiliser.
  // Or lier un portefeuille est IRRÉVERSIBLE côté jeu (incident du 2026-07-30) et la
  // signature engage les retraits : on prend le global dédié en premier, et on ne
  // retombe sur l'ancien que parce que les versions installées aujourd'hui n'exposent
  // que celui-là.
  function provider() {
    return (typeof window.unisat_wallet !== "undefined" && window.unisat_wallet)
        || (typeof window.unisat !== "undefined" && window.unisat)
        || null;
  }

  function hasProvider() {
    return !!provider();
  }

  // Nom à afficher quand le serveur n'a PAS répondu (404, réseau coupé) : lui seul
  // fournit `display_name`. Pour un compte généré, l'adresse du compte a été fabriquée
  // par le serveur — l'afficher présenterait au joueur, comme sien, un portefeuille
  // dont il n'a pas la clé. On préfère ne rien afficher : le nom arrive à la synchro.
  // Pour un compte UniSat, l'adresse EST le portefeuille du joueur : on l'abrège.
  function localDisplayName(addr, kind) {
    if (!addr || kind === KIND_GENERATED) return "";
    return addr.slice(0, 6) + "…" + addr.slice(-4);
  }

  // Ce navigateur est-il un mobile ? Gardes larges, comme estAppInstallee : ces
  // API manquent en environnement de test, et l'absence de réponse vaut
  // « desktop » — jamais une exception au chargement.
  function estNavigateurMobile() {
    try {
      if (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) return true;
      return /Android|iPhone|iPad|Mobi/i.test((window.navigator && window.navigator.userAgent) || "");
    } catch (e) { return false; }
  }

  // Le jeu tourne-t-il dans le navigateur INTÉGRÉ de l'app UniSat ?
  //
  // Pourquoi ça compte (vécu le 2026-10-23, PWA / Safari sur téléphone) : les
  // écrans « sans wallet » proposaient TOUJOURS « Ouvrir dans l'app UniSat » et
  // « Télécharge l'app » — y compris quand le joueur était DÉJÀ dans l'app.
  // Toucher le bouton pendant qu'on est dedans renvoie sur
  // app.unisat.cloud/request, une page de TÉLÉCHARGEMENT : le jeu disparaît,
  // et la promesse « ouvre le jeu dans l'app » est un mensonge circulaire.
  //
  // Le marqueur est le portefeuille lui-même : l'app ne l'injecte que dans SON
  // navigateur (réponse UniSat, dev-support#97 et #105). `ou` volontairement
  // ouvert : un faux positif (desktop dont le provider s'injecte tard) ne
  // coûte que le chemin principal, jamais un cul-de-sac.
  function estDansAppUnisat() {
    return hasProvider();
  }

  // Quel chemin proposer pour lier (ou signer) quand le joueur est là. Sans
  // extension injectée, rien n'est signable sur place — mais le secours diffère :
  //  - mobile → « unisat-app » : le navigateur intégré de l'app UniSat injecte le
  //    provider (vérifié en réel le 2026-08-18) ; un code de liaison d'appareil y
  //    transporte la session, sans déconnexion ni code de récupération ;
  //  - desktop → « desktop » : installer l'extension.
  // Le joueur ne l'apprenait qu'après avoir cliqué (échec « no-unisat ») ; autant
  // le dire au moment où il décide, avec la marche à suivre.
  function cheminLiaison(hasUnisat, mobile) {
    if (hasUnisat) return "extension";
    return mobile ? "unisat-app" : "desktop";
  }

  // Nommer un échec d'authentification.
  //
  // `authenticate()` attrapait TOUTE erreur et rendait "" sans rien dire :
  // extension absente, extension verrouillée, signature refusée, serveur en
  // panne — quatre causes appelant quatre gestes différents, réduites au même
  // silence. On a diagnostiqué à l'aveugle, et ça a coûté une régression
  // (v111 : le combat restait suspendu, v112 pour revenir en arrière).
  //
  // Rend { cle, detail } : `cle` est une clé i18n montrable au joueur, `detail`
  // la trace brute (message de l'extension, code HTTP) pour la console.
  function authFailure(etape, err, status) {
    const msg = (err && (err.message || err.reason || String(err))) || "";
    const code = Number(status) || 0;
    const detail = [etape, msg, code ? "HTTP " + code : ""].filter(Boolean).join(" · ");
    let cle;
    if (etape === "extension") {
      cle = "AUTHDIAG_NO_EXTENSION";
    } else if (etape === "challenge") {
      cle = "AUTHDIAG_CHALLENGE";
    } else if (etape === "signature") {
      // Verrouillé et refusé demandent deux gestes DIFFÉRENTS au joueur
      // (déverrouiller vs accepter) : les confondre le laisse sans solution.
      if (/lock/i.test(msg)) cle = "AUTHDIAG_LOCKED";
      else if (/reject|denied|refus|cancel/i.test(msg)) cle = "AUTHDIAG_REJECTED";
      else cle = "AUTHDIAG_SIGN_FAILED";
    } else if (etape === "verify") {
      cle = "AUTHDIAG_VERIFY";
    } else {
      // Une étape imprévue reste NOMMÉE : c'est tout l'objet de cette fonction.
      cle = "AUTHDIAG_UNKNOWN";
    }
    return { cle, detail };
  }

  // ——— Renouvellement glissant de session (serveur PR #127) ———
  // Dès qu'un jeton de session a plus de 7 jours, le serveur répond avec un
  // jeton frais dans x-fa-token-refresh. Les appels authentifiés partent de
  // dizaines d'endroits (app.jsx, écrans, modules) : plutôt que d'instrumenter
  // chaque site, on enveloppe fetch UNE fois. Le jeton est rangé par writeToken
  // (même stockage que la connexion) et fa:token-refresh prévient app.jsx pour
  // que l'état React suive. Sans ça, un joueur actif était déconnecté tous les
  // 30 jours et repassait par le parcours de signature UniSat (vécu 27-08).
  function bearerDeRequete(input, init) {
    // `init.headers` remplace les headers d'un éventuel Request ; s'il est absent,
    // on lit ceux du Request. Headers, tableau de paires et objet simple sont les
    // trois formes acceptées par fetch.
    const headers = init && init.headers != null ? init.headers : input && input.headers;
    let valeur = "";
    if (headers && typeof headers.get === "function") {
      valeur = headers.get("Authorization") || "";
    } else if (Array.isArray(headers)) {
      const paire = headers.find((h) => Array.isArray(h) && String(h[0]).toLowerCase() === "authorization");
      valeur = paire ? paire[1] : "";
    } else if (headers && typeof headers === "object") {
      const cle = Object.keys(headers).find((k) => k.toLowerCase() === "authorization");
      valeur = cle ? headers[cle] : "";
    }
    const match = /^Bearer[ \t]+([^ \t]+)[ \t]*$/i.exec(String(valeur || ""));
    return match ? match[1] : "";
  }

  function metaSession(token) {
    try {
      const parts = token.split(".");
      if (parts.length !== 3) return null;
      const p = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
      return p && p.scope === "session" && typeof p.wallet === "string" && p.wallet &&
        Number.isSafeInteger(p.orig_iat) && Number.isSafeInteger(p.ep) && Number.isSafeInteger(p.exp)
        ? p : null;
    } catch (e) { return null; }
  }

  // This is a rollback guard, not authentication: the server still verifies every Bearer.
  function estRenouvellement(courant, nouveau) {
    const a = metaSession(courant), b = metaSession(nouveau);
    return !!(a && b && a.wallet === b.wallet && a.orig_iat === b.orig_iat &&
      a.ep === b.ep && b.exp > a.exp);
  }

  function estNotreApi(input) {
    if (!window.FA_API_URL) return false;
    const base = window.location && window.location.href;
    const api = new URL(window.FA_API_URL, base);
    const cible = new URL(input && input.url ? input.url : input, base);
    const prefixe = api.pathname.replace(/\/$/, "");
    return cible.origin === api.origin &&
      (cible.pathname === prefixe || cible.pathname.startsWith(prefixe + "/"));
  }

  (function installTokenRefresh() {
    if (typeof window.fetch !== "function") return;
    const fetchOrigine = window.fetch.bind(window);
    let lastRefreshTs = 0; // dédupe : un seul refresh par fenêtre d'1 s (audit P2#11)
    window.fetch = function (input, init) {
      // Capturer le contexte AVANT de lancer fetch : la réponse n'a le droit de
      // renouveler que la session précise qui a émis cette requête.
      const generationRequete = authGeneration;
      let jetonRequete = "";
      let kindRequete = "";
      let revisionRequete = "";
      let notreApi = false;
      let options = init;
      try {
        notreApi = estNotreApi(input);
        if (notreApi) {
          jetonRequete = bearerDeRequete(input, init);
          kindRequete = readKind();
          revisionRequete = deviceSessionRevision();
          const methode = String((init && init.method) || (input && input.method) || "GET").toUpperCase();
          // A 304 can retain an old refresh header from the browser's cached 200.
          if (jetonRequete && (methode === "GET" || methode === "HEAD")) options = { ...init, cache: "no-store" };
        }
      } catch (e) { /* Let fetch handle invalid input as usual. */ }
      const p = fetchOrigine(input, options);
      try {
        if (notreApi && jetonRequete) {
          p.then((resp) => {
            try {
              const neuf = resp.headers && resp.headers.get && resp.headers.get("x-fa-token-refresh");
              if (resp.ok && neuf && estRenouvellement(jetonRequete, neuf)) {
                // Refuser les appels publics, les anciens Bearer, les changements
                // de compte et surtout toute réponse arrivée après clearToken().
                // Le kind capturé est passé explicitement : jamais de repli UniSat
                // après qu'un logout a supprimé le type de compte.
                if (!jetonRequete || generationRequete !== authGeneration ||
                    revisionRequete !== deviceSessionRevision() || jetonRequete !== readToken() ||
                    !kindRequete || kindRequete !== readKind()) return;
                const now = Date.now();
                if (now - lastRefreshTs < 1000) return; // un refresh vient déjà d'être appliqué
                lastRefreshTs = now;
                writeToken(neuf, kindRequete);
                window.dispatchEvent(new CustomEvent("fa:token-refresh", { detail: { token: neuf, previousToken: jetonRequete } }));
              }
            } catch (e) { /* un refresh raté ne casse jamais l'appel porteur */ }
          }).catch(() => {});
        }
      } catch (e) { /* idem : l'enveloppe est best-effort */ }
      return p;
    };
  })();

  window.FA_ACCOUNT = {
    KIND_GENERATED, KIND_UNISAT, TOKEN_KEY, KIND_KEY, DEVICE_LINKED_KEY, BANNER_SNOOZE_MS,
    readToken, writeToken, clearToken, readKind, markDeviceLinked, estAppareilLie,
    DEVICE_SESSION_KEY, deviceSessionRevision, announceDeviceSession,
    isValidRecoveryCode, looksLikeSeed, shouldShowLockedBanner, discoveryNextAction,
    withdrawSigner, withdrawDestination, cheminLiaison, estNavigateurMobile, estDansAppUnisat, authFailure,
    estAppInstallee, provider, hasProvider, localDisplayName,
  };
})();
