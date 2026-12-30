/* Généré par tools/precompile.mjs depuis app.jsx — NE PAS ÉDITER. */
(function () {
/* ============================================================
   FRACTAL ARENA — App root: state, actions, shell
   ============================================================ */
const {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback
} = React;
const D = window.FA_DATA,
  I18N = window.FA_I18N,
  LOOP = window.FA_LOOP;
const {
  FA_Ctx,
  useFA,
  cx,
  fmt,
  Coin,
  Bar
} = window;
const {
  Team,
  Fosse,
  Arene,
  Forge,
  Wallet,
  Boutique,
  Perso,
  Options,
  ChatFab,
  RoomFab,
  Leaderboard,
  Quests,
  Academie,
  Campaign,
  Tour,
  LoginGate,
  TutorialGate,
  Link,
  Cinematique,
  Market,
  LockedBanner,
  Expeditions,
  Referral,
  Minage
} = window;
const SAVE_KEY = "fractal_arena_v1";
// Stockage du bearer : delegue a FA_ACCOUNT (account-ui.js), qui applique la regle
// decidee le 2026-07-27 — sessionStorage pour un compte UniSat (efface a la fermeture
// de l'onglet, il peut re-signer a tout moment ; audit 2026-06-24), localStorage pour
// un compte genere (il n'a rien a re-signer, sinon il faudrait ressaisir le code de
// recuperation a chaque fermeture d'onglet). JAMAIS dans le blob localStorage.
const ACC = window.FA_ACCOUNT;
const readToken = () => ACC.readToken();
const writeToken = (t, kind) => ACC.writeToken(t, kind);
const clearToken = () => ACC.clearToken();
const API_URL = window.FA_API_URL;

/* Instrumentation du compteur d'échecs API (audit 22/09/2026). Le chemin « serveur
   injoignable » de l'écran réseau existait mais recevait 0 en dur ; le jeu n'ayant
   aucun wrapper d'appel, on instrumente la porte d'entrée (fetch) UNE fois, en se
   limitant à nos appels (API_URL). Ne comptent comme « injoignable » que ce qui prouve
   que la requête n'est pas arrivée à notre serveur : le refus réseau de fetch, un 502
   ou un 504 de proxy. Un 500 ou un 503 sont des RÉPONSES de notre serveur (le 503 est
   même le cas « InSwap injoignable », déjà distingué ailleurs) : les compter ferait
   clignoter l'écran hors-ligne pour une panne d'API tierce. */
let etatEchecsApi = {
  n: 0,
  dernier: 0
};
window.FA_ECHECS_API_N = () => etatEchecsApi.n;
window.FA_ECHECS_API_RAZ = () => {
  etatEchecsApi = {
    n: 0,
    dernier: 0
  };
  if (window.FA_ECHECS_API_ABONNE) window.FA_ECHECS_API_ABONNE(0);
};
(function instrumenteFetch() {
  const natif = window.fetch && window.fetch.bind(window);
  if (!natif) return;
  const notreServeur = entree => {
    const cible = String(entree && entree.url || entree || "");
    return !!API_URL && cible.indexOf(API_URL) === 0;
  };
  const injoignable = rep => rep.status === 502 || rep.status === 504;
  /* Guide de la première session (guide.jsx) : après chaque action de jeu
     réussie, il relit le parcours découverte. Un seul point d'émission — la
     porte d'entrée réseau — plutôt qu'un appel dans chaque action. */
  const ROUTES_GUIDE = /\/(fight|tower\/fight|tower\/start|pvp\/attack|campaign\/fight|discovery\/claim|guide\/skip|quests\/claim)(\?|$)/;
  /* Un combat, pour le RAIL de la première session : sa réponse porte `won`, le
     seul signal d'échec dont le guide a besoin (trois défaites sur l'étape en
     cours et elle se valide d'office, sinon le verrou d'onglets ferait mur). Lu
     ici, à la porte d'entrée : aucune action de jeu n'a à le déclarer.
     RIEN n'est émis à cet instant : le serveur a tranché, mais le joueur n'a pas
     encore VU le combat (le rejeu dure une dizaine de secondes). On garde le
     verdict en attente et on le libère à la fin du rejeu (FA_COMBAT_VU), sinon
     le guide annonce « étape réussie, +125 verrouillés » deux secondes après le
     lancement — vécu en Campagne le 15/10/2026. */
  const ROUTES_COMBAT = /\/(fight|tower\/fight|campaign\/fight|pvp\/attack)(\?|$)/;
  let combatEnAttente = null;
  let combatMinuteur = null;
  const libereCombat = () => {
    const attente = combatEnAttente || {
      url: "rejeu",
      won: true
    };
    combatEnAttente = null;
    if (combatMinuteur) {
      clearTimeout(combatMinuteur);
      combatMinuteur = null;
    }
    try {
      window.dispatchEvent(new CustomEvent("fa-guide-progress", {
        detail: attente
      }));
    } catch (e) {/* ancien navigateur */}
  };
  /* Appelé par les écrans à la FIN de leur rejeu (AreneBattle pour l'Arène et la
     Tour, la fosse et la Campagne sur leur propre boucle). Filet de sécurité :
     au-delà de 90 s sans appel, on libère quand même — un écran qui oublierait
     l'appel ne doit pas figer le parcours. */
  window.FA_COMBAT_VU = libereCombat;
  const signaleProgres = (entree, init, rep) => {
    const url = String(entree && entree.url || entree || "");
    const methode = String(init && init.method || entree && entree.method || "GET").toUpperCase();
    if (methode !== "POST" || !rep || !rep.ok || !ROUTES_GUIDE.test(url)) return;
    if (!ROUTES_COMBAT.test(url)) {
      try {
        window.dispatchEvent(new CustomEvent("fa-guide-progress", {
          detail: {
            url
          }
        }));
      } catch (e) {/* ancien navigateur */}
      return;
    }
    // `.clone()` parce que la réponse réelle continue vers son appelant : on lit
    // une copie, et une réponse non-JSON (cas d'erreur) ne fait rien échouer.
    combatEnAttente = {
      url,
      won: true
    };
    if (combatMinuteur) clearTimeout(combatMinuteur);
    combatMinuteur = setTimeout(libereCombat, 90000);
    rep.clone().json().then(d => {
      if (combatEnAttente && combatEnAttente.url === url) combatEnAttente.won = !(d && d.won === false);
    }).catch(() => {});
  };
  const note = evenement => {
    const maj = window.FA_PWA && window.FA_PWA.majCompteurEchecs;
    const maintenant = Date.now();
    etatEchecsApi = maj ? maj(etatEchecsApi, evenement, maintenant) : evenement === "ok" ? {
      n: 0,
      dernier: maintenant
    } : {
      n: etatEchecsApi.n + 1,
      dernier: maintenant
    };
    if (window.FA_ECHECS_API_ABONNE) window.FA_ECHECS_API_ABONNE(etatEchecsApi.n);
  };
  window.fetch = function () {
    const cible = arguments[0];
    const p = natif.apply(this, arguments);
    if (!notreServeur(cible)) return p;
    return p.then(rep => {
      note(injoignable(rep) ? "echec" : "ok");
      signaleProgres(cible, arguments[1], rep);
      return rep;
    }, err => {
      note("echec");
      throw err;
    });
  };
})();
// Lien de liaison d'appareil (#link=XXXX-…, QR affiché sur le PC) : lu UNE fois
// au chargement, avant le premier rendu, puis purgé de la barre — il vaut un
// accès au compte et ne doit survivre ni dans l'historique ni dans un partage
// d'URL. Consommé par DeviceLinkClaimGate ; fait aussi sauter la cinématique
// (le code expire en 2 minutes).
// `let`, pas `const` : la gate est rendue dans 3 branches d'App, et un claim
// réussi pose `wallet` → App change de branche → la gate est démontée puis
// REMONTÉE avec `useState(BOOT_LINK_CODE)`. Si le code vivait encore ici, la
// modale ressurgirait par-dessus le jeu juste après le toast « liaison faite ».
// Le claim le remet donc à null AVANT l'await (le remontage a lieu pendant).
let BOOT_LINK_CODE = (() => {
  const DL = window.FA_DEVICE_LINK;
  if (!DL) return null;
  // Fragment d'abord (la forme du QR), puis paramètre de requête : un lien
  // relayé par un aperçu de messagerie ou un webview arrive parfois sans son
  // fragment, et le code n'est alors lu par personne.
  const c = DL.parseLinkHash(window.location.hash) || DL.parseLinkHash(window.location.search);
  if (c) window.history.replaceState(null, "", window.location.pathname);
  return c;
})();
// Code de parrain (?ref=CODE, spec 2026-09-07) : lu UNE fois au boot, hors du
// state React et JAMAIS dans le blob localStorage. Il ne sert qu'aux TROIS
// points de création d'un compte (POST /account/create, POST /claim-airdrop,
// POST /save d'un joueur nouveau) — le serveur ne le lit qu'à l'INSERT de la
// ligne, jamais au DO UPDATE : un joueur déjà connecté qui arrive avec ?ref=
// n'est PAS rattaché (anti-Sybil, pas de rattachement différé). `let` : le
// code est consommé (null) dès qu'une création a été acceptée par le serveur.
let BOOT_REF_CODE = window.FA_REFERRAL ? window.FA_REFERRAL.parseRefSearch(window.location.search) : null;
const refBody = () => ({
  ...(window.FA_REFERRAL ? window.FA_REFERRAL.refBody(BOOT_REF_CODE) : {}),
  ...(window.FA_ACQ ? window.FA_ACQ.payload() : {})
});
const refConsumed = () => {
  BOOT_REF_CODE = null;
};
// Origine du compte (acquisition, acq-ui.js + serveur acq.js) : la PREMIÈRE touche
// est figée MAINTENANT, avant qu'une navigation interne ne réécrive document.referrer.
// Elle part avec refBody, donc uniquement aux trois points de création — le serveur
// ne lit l'origine qu'à l'INSERT de la ligne.
if (window.FA_ACQ) window.FA_ACQ.boot();
// Toujours via ACC : `window.unisat` peut être un portefeuille FORKÉ qui a squatté
// le global. Voir ACC.provider() dans account-ui.js.
const HAS_UNISAT = () => ACC.hasProvider();
// Dernier échec d'authentification, sous la forme { cle, detail } rendue par
// ACC.authFailure. Hors du state React à dessein : c'est un fait de diagnostic,
// il ne doit pas provoquer de rendu ni disparaître au remontage d'un écran.
let lastAuthReason = null;
// Compte que le SERVEUR a reconnu derrière le portefeuille qui vient de signer
// (/auth/verify rend `account` quand ce portefeuille est le portefeuille lié d'un
// compte créé sans wallet). Le client ne connaît que le portefeuille : sans ce
// champ, il repartait sur un compte neuf à l'adresse du portefeuille (prod,
// 23/10/2026). Renseigné par `authenticate`, consommé par `connectUnisat`.
let lastAuthAccount = null;
// Authentification en cours (une seule à la fois). Plusieurs appels simultanés
// (sauvegarde, boosts, totem, classements, combat…) prenaient chacun un 401 et
// ouvraient CHACUN une popup UniSat ; comme le challenge est indexé par portefeuille,
// le dernier nonce écrasait les autres et toutes les signatures sauf une étaient
// refusées — le joueur revoyait la popup sans fin (prod 23/10/2026).
let authEnCours = null;
const IS_MOBILE = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "");

// Ouvre le jeu dans le navigateur intégré de l'app UniSat Mobile, où window.unisat
// est injecté et la signature marche comme sur desktop. C'est le flux officiel
// « openDapp » (réponse UniSat du 2026-08-16, unisat-wallet/dev-support#105) :
// Universal Link iOS / App Link Android — la forme https://, PAS unisat://.
// Le DApp Center n'est PAS requis pour que ce lien fonctionne (et c'est toujours
// vrai maintenant que le jeu y est listé : le listing ajoute un chemin, il n'en
// retire aucun). Les deux chemins coexistent, ils ne se remplacent pas :
//   - lien universel = depuis un navigateur EXTERNE (Safari, Chrome, un lien
//     partagé sur X ou Telegram) vers une session signable. Un seul toucher ;
//   - DApp Center = depuis l'INTÉRIEUR de l'app, quand le joueur y pense seul.
// Ne jamais retirer ce lien au motif que le jeu est listé : sur iPhone il n'existe
// aucune extension, le navigateur de l'app est le seul contexte signable, et une
// fenêtre PWA installée ne peut pas afficher l'approbation UniSat (incident v111).
// Validé sur téléphone réel le 2026-08-18.
// location.origin et non l'URL courante : le joueur doit retomber sur l'accueil,
// pas sur un état de session qui n'existera pas dans le contexte vierge de l'app.
const OPEN_IN_UNISAT = () => {
  const data = encodeURIComponent(btoa(JSON.stringify([location.origin])));
  window.location.href = `https://app.unisat.cloud/request?method=openDapp&from=FractalArena&data=${data}`;
};

// Une signature UniSat ouvre une popup hors de la page : rien ne doit s'afficher
// par-dessus pendant ce temps. On marque l'application occupée (quiz.jsx pose et
// lit le drapeau `fa-busy` sur <body>) et on la libère quoi qu'il arrive.
async function pendantSignature(promesse) {
  const set = window.FA_SET_BUSY;
  if (set) set("signature", true);
  try {
    return await promesse;
  } finally {
    if (set) set("signature", false);
  }
}

// Progression campagne serveur (plat "w-f" → stars) vers le format client imbriqué.
function nestProgress(flat) {
  const out = {};
  for (const k in flat || {}) {
    const parts = k.split("-");
    const w = +parts[0],
      f = +parts[1];
    if (!out[w]) out[w] = {
      stars: new Array(D.FLOORS_PER_WORLD).fill(0)
    };
    out[w].stars[f] = flat[k];
  }
  return out;
}

// Quotas quotidiens (combats gratuits + loops Or/Argent) : le serveur ne les tranche
// qu'au /fight — GET /save renvoie les compteurs bruts, qui peuvent dater d'HIER. On
// applique donc côté client la même règle que lui (minuit UTC, LOOP.resolveDaily)
// pour que les quotas s'affichent disponibles sans devoir lancer un combat. /save
// ignore ces champs (SERVER-OWNED) : aucun risque d'écrire une valeur fabriquée.
function resolveDailyState(s, now) {
  return LOOP.resolveDaily(s, now, D.ECON.FREE_FIGHTS_PER_DAY);
}
function dailyPatch(q) {
  return {
    freeFights: q.freeFights,
    freeResetTs: q.freeResetTs,
    loopSilverToday: q.loopSilverToday,
    loopGoldToday: q.loopGoldToday,
    loopResetTs: q.loopResetTs
  };
}

// Tutorial completion is monotonic for the current account. A late save
// or UI response must not reopen it or carry it over to another account.
function preserveTutorialSeen(uiState, previousUiState) {
  const next = uiState && typeof uiState === "object" ? uiState : {};
  return previousUiState?.tutorial_seen === true && next.tutorial_seen !== true ? {
    ...next,
    tutorial_seen: true
  } : next;
}
function serverToState(save, addr, s) {
  // Le roster vient du serveur, toujours : il le génère à la création du compte
  // (accounts.js et server.js, « creatures SERVER-OWNED ») et le client ne doit pas
  // pouvoir s'en forger un. Pas de repli fabriqué ici : il a masqué pendant tout le
  // lot « compte sans wallet » un compte qui n'avait aucune créature en base, et
  // auquel le serveur refusait donc tous les combats — l'écran paraissait normal.
  // Une collection vide est un symptôme lisible ; une équipe fantôme ne l'est pas.
  const roster = Array.isArray(save.creatures) ? save.creatures : [];
  const rosterIds = new Set(roster.map(b => b.id));
  const q = resolveDailyState({
    freeFights: save.free_fights_remaining ?? D.ECON.FREE_FIGHTS_PER_DAY,
    freeResetTs: save.free_fights_reset_timestamp,
    loopSilverToday: save.loop_silver_today ?? 0,
    loopGoldToday: save.loop_gold_today ?? 0,
    loopResetTs: save.loop_reset_timestamp
  }, Date.now());
  return {
    ...s,
    wallet: addr,
    // E3 (clôture de l'audit complet 2026-09, D10/M4) : l'identifiant OPAQUE du joueur, calculé par
    // le serveur (`public_id` de la sauvegarde). C'est lui qui remplace le wallet comme clé
    // d'identité dans les listes publiques (classement, arène, salon) : le client compare des
    // identifiants, et l'adresse n'a plus à circuler pour qu'on se reconnaisse. Chaque emplacement
    // garde un repli sur `wallet` tant que le serveur sert les deux (phase 1) — le client fonctionne
    // donc aussi contre un serveur plus ancien, et l'ordre de déploiement n'a pas d'importance.
    publicId: save.public_id || "",
    liquid: save.arte_liquid ?? 0,
    locked: save.arte_locked ?? 0,
    ...dailyPatch(q),
    totalFights: save.total_combat_count ?? 0,
    ticketsSilver: save.tickets_silver ?? 0,
    ticketsGold: save.tickets_gold ?? 0,
    campaignProgress: nestProgress(save.campaign_progress),
    // Titres dérivés de la progression à CHAQUE hydratation : ils ne sont pas
    // persistés, et ne les calculer qu'au moment d'un combat les faisait
    // disparaître au rechargement pour un joueur ayant déjà tout fini.
    campaignTitles: D.deriveCampaignTitles(nestProgress(save.campaign_progress)),
    campaignFreeTs: Number(save.campaign_free_ts) || 0,
    campaignWeekly: save.campaign_weekly || {},
    uiState: preserveTutorialSeen(save.ui_state, addr === s.wallet && s.uiStateLoaded ? s.uiState : null),
    uiStateLoaded: true,
    session: {
      wins: save.session_wins ?? 0,
      losses: save.session_losses ?? 0,
      net: save.session_arte_net ?? 0
    },
    roster,
    rarityXpV2: save.rarity_xp_v2 === true,
    forgeRulesV2: save.forge_rules_v2 === true,
    equipment: Array.isArray(save.equipment) ? save.equipment : [],
    selected: s.selected.filter(id => rosterIds.has(id)),
    // retire les ids absents du nouveau roster
    // Le nom affiché vient du serveur (`display_name`, names.js) : lui seul sait si
    // `addr` est un portefeuille du joueur ou une adresse fabriquée à la création d'un
    // compte sans wallet. Le recalculer ici réaffichait cette adresse-là au joueur.
    // `player_name` n'est plus consulté : aucun écran n'en fait saisir un, et la valeur
    // figée en base par l'ancien client (le nom qu'il fabriquait) repassait devant.
    playerName: save.display_name || "",
    playerTitle: save.player_title || "",
    // Palier Liquidity Guardian (server-owned, fail-closed) : null sous 50k FA
    // de liquidité InSwap, "G1" ≥ 50k (logo 2D), "G2" ≥ 200k (logo 3D). Le
    // montant lui-même (lpFa) n'arrive que par POST /lp/refresh — on préserve
    // la dernière valeur connue (spread ...s ci-dessus).
    lpTier: save.lp_tier || null,
    holderDays: save.holder_badge_days ?? 0,
    championPoints: save.link_points ?? 0,
    // server-owned (Champion de soutien)
    lang: save.lang || s.lang || "FR",
    // Préserve la vue courante : ce helper sert aussi à resynchroniser après une
    // action (reroll/fusion/boosts…) ; forcer "team" éjectait l'utilisateur de la
    // forge et démontait l'aperçu de reroll. L'atterrissage "team" au login est
    // déjà garanti par freshState()/loadState().
    view: s.view || "team"
  };
}
function stateToServer(g) {
  // E6 (audit D10, finding M3) — la charge envoyée est réduite à ce que le serveur écrit
  // VRAIMENT : ses compteurs de session (il les persiste depuis la charge).
  //
  // Retirés : `creatures` et les 11 champs SERVER-OWNED (arte_liquid, arte_locked,
  // free_fights_remaining, free_fights_reset_timestamp, total_combat_count,
  // loop_silver_today, loop_gold_today, loop_reset_timestamp, tickets_silver,
  // tickets_gold, airdrop_claimed). Le serveur ignore les seconds et écrit SON roster
  // (`starterRoster()`) — mais il VALIDAIT `creatures` : un roster fabriqué côté client
  // que `validateCreatures` refusait répondait 400, et l'autosave mourait en silence
  // (c'est ce silence que corrige E5). Les jusqu'à 200 bêtes envoyées à chaque autosave
  // pour rien disparaissent aussi.
  return {
    session_wins: g.session.wins,
    session_losses: g.session.losses,
    session_arte_net: g.session.net,
    session_combat_count: g.totalFights,
    next_creature_id: 0,
    // player_name n'est plus envoyé : c'est le serveur qui décide du nom affiché
    // (`display_name`). Le renvoyer figeait en base un nom fabriqué par le client, qui
    // reprenait ensuite le dessus — pour un compte sans portefeuille, son adresse serveur.
    //
    // `ordinal_name` suit le même chemin depuis le 30/09/2026 : il ne pouvait rester ici
    // que pour se protéger de l'effacement (au chargement, l'état local repart sans nom ;
    // un autosave qui partait avant la lecture de la sauvegarde écrivait "" en base et
    // EFFAÇAIT le nom du joueur). Il est désormais SERVEUR-OWNED, écrit par le seul
    // geste explicite de l'écran Options (POST /vanity/ordinal-name) : un autosave ne
    // peut plus le toucher, ni le vider.
    lang: g.lang
  };
}
function freshState() {
  return {
    lang: I18N.detectLang(navigator.language),
    wallet: null,
    liquid: 0,
    locked: 0,
    useLocked: false,
    roster: [],
    equipment: [],
    selected: [],
    freeFights: D.ECON.FREE_FIGHTS_PER_DAY,
    freeResetTs: Date.now(),
    totalFights: 0,
    loopSilverToday: 0,
    loopGoldToday: 0,
    loopResetTs: Date.now(),
    ticketsSilver: 0,
    ticketsGold: 0,
    session: {
      wins: 0,
      losses: 0,
      net: 0
    },
    boosts: {
      xp_boost: 0,
      lucky_strike: 0,
      momentum: 0,
      catalyst: 0
    },
    // Armement des boosts (server-owned, resync via /boosts/status) : un boost ne se
    // consomme JAMAIS sans que le joueur l'ait armé — toggle dans la Fosse.
    boostsArmed: {
      xp_boost: false,
      lucky_strike: false,
      momentum: false,
      catalyst: false
    },
    // Progression Campagne PvE (locale uniquement, persistée dans localStorage).
    // campaignProgress : { [worldIndex]: { stars: number[10] } }
    campaignProgress: {},
    campaignWeekly: {},
    // { "w-9": lastClearMs } — défi hebdo des boss (serveur)
    campaignTitles: [],
    // clés i18n des titres débloqués (ex "CAMP_W1_TITLE")
    campaignFreeTs: 0,
    // dernier usage de l'entrée gratuite quotidienne
    playerName: "",
    playerTitle: "",
    lpTier: null,
    // palier Liquidity Guardian ("G1"/"G2"/null) — server-owned
    lpFa: null,
    // montant LP connu (POST /lp/refresh), null tant que non vérifié
    ordinalName: "",
    holderDays: 0,
    options: {
      sound: true,
      speed: 1
    },
    // Etat d'interface du COMPTE (ui_state, player-ui.js) : tutoriel vu, onglets du
    // guide deja decouverts, guide masque, dernier message de chat vu, wallets mutes.
    // Il arrive du serveur avec la sauvegarde (GET /save) ; le blob localStorage n'en
    // est qu'un cache hors-ligne. Sans lui, un navigateur neuf (le navigateur integre
    // d'UniSat, ou le joueur va retirer ses gains) rouvrait le tutoriel et rallumait le
    // badge de chat : le jeu paraissait « pas a jour ».
    uiState: {},
    uiStateLoaded: false,
    view: "team",
    authToken: "",
    accountKind: "",
    // "generated" | "unisat" | "" — decide ou vit le jeton
    onchainVerified: true,
    // optimiste : un compte UniSat l'est ; /save le corrige
    serverFight: null,
    totem: null,
    // { type, tier, active, loyaltyDays, worldsCompleted, paidWins, aura }
    pvp: {},
    pvpPrizes: [],
    pvpPrizesHistory: [],
    // paiements de saison passés (écran Arène), vus ou non
    towerPrizes: [],
    towerPrizesHistory: [],
    // historique complet (fenêtre Tour, 25/10/2026)
    // Champion de soutien (location de puissance)
    championBeastId: null,
    // ma designation (badge Equipe)
    championsList: [],
    // liste d'emprunt (GET /champions)
    championBorrow: null,
    // {owner_wallet, name, beast} — emprunt actif (session)
    championReplacedId: null,
    // troisième entité avant l'emprunt, sauvegardée localement
    championUses: {
      uses: [],
      unseen: 0,
      totals: null,
      days: []
    },
    championPoints: 0,
    // save.link_points (server-owned)
    market: {
      listings: [],
      mine: null
    },
    // Expéditions : état serveur (GET /expeditions/state) — actives + compteurs.
    expeditions: [],
    expFragments: {
      C: 0,
      B: 0,
      A: 0,
      S: 0
    },
    expCoreFragments: {
      C: 0,
      B: 0,
      A: 0,
      S: 0
    },
    expFragmentRewardPercent: 100,
    expFaWeek: null,
    // { granted, cap, week_ends_in_s }
    expDust: null,
    // règle et compteur reçus de /expeditions/state
    expNowOffset: 0,
    // horloge serveur - horloge locale (compte à rebours honnêtes)
    expExhausted: [] // [{ ids, until }] — épuisement post-échec Risquée (serveur, epoch ms)
  };
}

// Réponse GET /boosts/status → { charges, armed } par boost (4 boosts v2).
const BOOST_KEYS = ["xp_boost", "lucky_strike", "momentum", "catalyst"];
function mapBoostStatus(bd) {
  const charges = {},
    armed = {};
  for (const k of BOOST_KEYS) {
    charges[k] = bd?.[k]?.charges ?? 0;
    armed[k] = bd?.[k]?.armed === true;
  }
  return {
    charges,
    armed
  };
}
function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    const restored = Object.assign(freshState(), s, {
      view: "team",
      // Ce bit décrit uniquement le /save de la session en cours : le cache local
      // ne peut jamais servir de preuve que l'ui_state du compte est à jour.
      uiStateLoaded: false,
      // Token restauré depuis le stockage adapté au type de compte (cf. ACC en tête de
      // fichier) : sessionStorage pour UniSat, localStorage pour un compte généré.
      // JAMAIS dans le blob localStorage (ce blob-ci).
      authToken: readToken(),
      accountKind: ACC.readKind(),
      // La sélection d'équipe survit au rechargement. Elle était remise à zéro ici :
      // choisir ses 3 entités était donc à refaire à chaque F5, alors que le blob local
      // les contient déjà (l. 418 sérialise tout `g`). On les relit et on écarte tout de
      // suite les ids absents du roster restauré — un id orphelin ne doit pas passer pour
      // une équipe complète. C'est le même filtre qu'à la synchro (l. 187), où le roster
      // du SERVEUR fait foi : un blob d'un autre compte est donc nettoyé à la connexion.
      selected: (Array.isArray(s.selected) ? s.selected : []).filter(id => (Array.isArray(s.roster) ? s.roster : []).some(b => b && b.id === id)),
      ordinalName: "",
      // sera écrasé par le nom serveur à la connexion (branche 200)
      serverFight: null,
      // un replay ne survit jamais au rechargement (blobs antérieurs à l'exclusion)
      expDust: null,
      // attendre la règle et la semaine courantes du serveur
      options: Object.assign(freshState().options, s.options || {}, {
        speed: 1
      }),
      session: Object.assign({
        wins: 0,
        losses: 0,
        net: 0
      }, s.session || {}),
      boosts: Object.assign({
        xp_boost: 0,
        lucky_strike: 0,
        momentum: 0,
        catalyst: 0
      }, s.boosts || {}),
      boostsArmed: Object.assign({
        xp_boost: false,
        lucky_strike: false,
        momentum: false,
        catalyst: false
      }, s.boostsArmed || {})
    });
    return restored.championBorrow ? window.FA_CHAMPION_UI.leaveBorrowView(restored, "team") : restored;
  } catch (e) {
    return null;
  }
}

// Un solde qui change s'annonce : pulsation du chip + montant signé qui s'échappe.
// Une seule mécanique pour le liquide et le verrouillé — deux effets copiés l'un
// sur l'autre auraient divergé à la première correction.
// `actif` (le joueur est connecté) porte la garde du premier remplissage : à la
// connexion la sauvegarde arrive d'un coup, de 0 au solde réel, et sans elle le
// joueur verrait « +38 610 » à chaque ouverture du jeu. variationSolde() tranche
// (juice-ui.js, pure et testée).
function useVariationSolde(valeur, compte) {
  const [pop, setPop] = useState({
    n: 0,
    delta: 0,
    compte: null
  });
  const prev = useRef({
    valeur,
    compte: null
  });
  useEffect(() => {
    const active = Boolean(compte) && Number.isFinite(valeur);
    const initialise = active && prev.current.compte === compte;
    const v = window.FA_JUICE_UI.variationSolde(prev.current.valeur, valeur, initialise);
    prev.current = {
      valeur,
      compte: active ? compte : null
    };
    if (v.anime) setPop(p => ({
      n: p.n + 1,
      delta: v.delta,
      compte
    }));
  }, [valeur, compte]);
  useEffect(() => {
    if (!pop.delta) return undefined;
    const timeout = setTimeout(() => setPop(p => p.n === pop.n ? {
      ...p,
      delta: 0
    } : p), 2200);
    return () => clearTimeout(timeout);
  }, [pop.n, pop.delta]);
  return compte && pop.compte === compte && Number.isFinite(valeur) ? pop : {
    n: 0,
    delta: 0
  };
}
function App() {
  const [g, setG] = useState(() => {
    const s = loadState() || freshState();
    I18N.setLang(s.lang);
    return s;
  });
  const [toasts, setToasts] = useState([]);
  const [, setNow] = useState(Date.now()); // tic 1s pour le compte à rebours combats gratuits
  // Cinématique d'ouverture : jouée à chaque visite déconnecté — SAUF quand on
  // arrive par un lien de liaison d'appareil : le joueur vient de scanner un QR
  // dont le code expire en 2 minutes, la modale de connexion passe devant.
  const [cineDone, setCineDone] = useState(!!BOOT_LINK_CODE);
  // Secrets d'un compte tout juste créé (seed + code de récupération). Vit ICI, au niveau du
  // shell, et pas dans Onboarding : createAccount() pose g.wallet AVANT que playNow() ait fini,
  // donc App bascule hors d'Onboarding au rendu suivant et démonterait tout état local qui y
  // vivrait. SecretsGate doit rester monté malgré cette bascule → il est rendu ici, dans les
  // deux branches du if (!g.wallet) ci-dessous, jamais à l'intérieur d'Onboarding.
  const [accSecrets, setAccSecrets] = useState(null);
  // Modale de récompense fermée sans être récupérée : elle ne se rallume pas dans cette
  // session (le joueur a dit « plus tard »), mais `seen` n'est PAS touché — le prix
  // reste dû et l'historique de l'Arène le montre.
  const [prixClos, setPrixClos] = useState(false);
  const gRef = useRef(g);
  gRef.current = g;
  const pushSessionRef = useRef({
    wallet: g.wallet,
    token: g.authToken
  });
  useEffect(() => {
    const previous = pushSessionRef.current;
    pushSessionRef.current = {
      wallet: g.wallet,
      token: g.authToken
    };
    if (previous.wallet && previous.wallet !== g.wallet) void window.FA_PUSH?.detach(window, previous.token, previous.wallet);else if (g.wallet) void window.FA_PUSH?.reconcileOwner(window, g.wallet, previous.token);
  }, [g.wallet, g.authToken]);
  const fosseRequestRef = useRef(null); // synchronous lock across route mounts
  // Session-only: never persisted, re-armed, or carried to another account.
  const [loopPassState, setLoopPassState] = useState(null);
  const [passSession, setPassSession] = useState(null);
  const passSessionRef = useRef(null);
  const passStateRef = useRef(null);
  passStateRef.current = loopPassState;
  const foregroundBusy = useRef(0);
  const boostRevision = useRef(0); // discard a mobile read superseded by a boost mutation
  const viewSwitch = useRef(0);
  const passPurchaseBusy = useRef(false);
  const [, tickPass] = useState(0);
  const passEntitled = () => LOOP.passActive(passStateRef.current, gRef.current.wallet, gRef.current.authToken);
  function registerPassLoop(config) {
    passSessionRef.current = config;
    setPassSession(config);
  }
  function unregisterPassLoop(owner) {
    if (passSessionRef.current?.owner !== owner) return;
    passSessionRef.current = null;
    setPassSession(null);
  }
  async function waitFosseIdle(session) {
    const until = Date.now() + 30000;
    while (fosseRequestRef.current && Date.now() < until) {
      if (gRef.current.wallet !== session.wallet || gRef.current.authToken !== session.token) return false;
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    return !fosseRequestRef.current && gRef.current.wallet === session.wallet && gRef.current.authToken === session.token;
  }
  useEffect(() => {
    const wallet = g.wallet,
      token = g.authToken;
    passSessionRef.current?.stop();
    passSessionRef.current = null;
    setPassSession(null);
    passStateRef.current = null;
    setLoopPassState(null);
    if (!wallet || !token) return;
    const controller = new AbortController();
    fetch(`${API_URL}/fosse/loop-pass`, {
      headers: {
        Authorization: `Bearer ${token}`
      },
      signal: controller.signal
    }).then(r => r.ok ? r.json() : null).then(data => {
      if (!controller.signal.aborted && data?.ok && gRef.current.wallet === wallet && gRef.current.authToken === token) {
        const state = {
          wallet,
          token,
          data
        };
        passStateRef.current = state;
        setLoopPassState(state);
      }
    }).catch(() => {});
    return () => controller.abort();
  }, [g.wallet, g.authToken]);
  useEffect(() => {
    const expires = Date.parse(loopPassState?.data?.expires_at);
    if (!Number.isFinite(expires)) return;
    const delay = Math.max(0, expires - Date.now());
    if (!loopPassState?.data?.active || delay === 0) return;
    let timer;
    function later() {
      const remaining = expires - Date.now();
      if (remaining <= 0) {
        passSessionRef.current?.stop();
        tickPass(x => x + 1);
        return;
      }
      timer = setTimeout(later, Math.min(remaining + 5, 2147483647));
    }
    later();
    return () => clearTimeout(timer);
  }, [loopPassState]);
  useEffect(() => {
    const stop = () => {
      const session = passSessionRef.current;
      if (document.hidden && !(session?.limit && passEntitled() && LOOP.desktopBackgroundAllowed(navigator, window.matchMedia("(hover:hover) and (pointer:fine)")))) session?.stop();
    };
    const stopOnExit = () => passSessionRef.current?.stop();
    document.addEventListener("visibilitychange", stop);
    document.addEventListener("freeze", stopOnExit);
    window.addEventListener("pagehide", stopOnExit);
    return () => {
      document.removeEventListener("visibilitychange", stop);
      document.removeEventListener("freeze", stopOnExit);
      window.removeEventListener("pagehide", stopOnExit);
    };
  }, []);
  // Shared shop payment path; guarded against an in-flight Fosse replay.
  async function buyPremium(order) {
    const s = gRef.current,
      wallet = s.wallet,
      token = s.authToken;
    if (!wallet || !token || passPurchaseBusy.current || fosseRequestRef.current || equipSummonRef.current && equipSessionMatches(equipSummonRef.current)) return {
      ok: false,
      status: "premium_busy"
    };
    passPurchaseBusy.current = true;
    foregroundBusy.current++;
    try {
      const r = await fetch(`${API_URL}/fb/premium/buy`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(order)
      });
      const data = await r.json().catch(() => ({
        ok: false,
        status: "premium_unavailable"
      }));
      if (gRef.current.wallet !== wallet || gRef.current.authToken !== token) return {
        ok: false,
        status: "auth"
      };
      if (!r.ok || !data.ok) return data;
      setG(st => st.wallet === wallet && st.authToken === token ? {
        ...st,
        liquid: data.liquid,
        locked: data.locked
      } : st);
      if (data.item === "loop_pass_30d") {
        const state = {
          wallet,
          token,
          data: {
            ok: true,
            active: Date.parse(data.expires_at) > Date.now(),
            expires_at: data.expires_at
          }
        };
        passStateRef.current = state;
        setLoopPassState(state);
      }
      window.dispatchEvent(new Event("fa:fb-liquidity"));
      return data;
    } catch {
      return {
        ok: false,
        status: "network"
      };
    } finally {
      passPurchaseBusy.current = false;
      foregroundBusy.current--;
    }
  }

  // Keep HBIT receipts out of the persisted save, and never reuse another wallet's response.
  const hbitReceiptSession = useRef(null);
  const [hbitReceiptView, setHbitReceiptView] = useState(null);
  if (!hbitReceiptSession.current || hbitReceiptSession.current.wallet !== g.wallet || hbitReceiptSession.current.token !== g.authToken) {
    hbitReceiptSession.current = {
      wallet: g.wallet,
      token: g.authToken,
      pending: false
    };
  }
  const hbitSession = hbitReceiptSession.current;
  const hbitPrizes = hbitReceiptView?.session === hbitSession ? hbitReceiptView.rows : [];
  useEffect(() => {
    if (!hbitSession.token || !hbitSession.wallet) return;
    let active = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    async function readPrizes(path) {
      try {
        const r = await fetch(`${API_URL}/${path}/prizes`, {
          headers: {
            Authorization: "Bearer " + hbitSession.token
          },
          signal: controller.signal
        });
        const data = r.ok ? await r.json() : null;
        return data?.ok && Array.isArray(data.prizes) ? data.prizes : [];
      } catch (e) {
        return [];
      }
    }
    // Wait for the three reads before opening one recap. An unavailable source must
    // not block the rest (older servers may not have the HBIT route yet).
    Promise.all(["pvp", "tower", "hbit"].map(readPrizes)).then(([pvp, tower, hbit]) => {
      clearTimeout(timeout);
      if (!active || hbitReceiptSession.current !== hbitSession) return;
      setG(s => s.wallet === hbitSession.wallet && s.authToken === hbitSession.token ? {
        ...s,
        pvpPrizes: pvp,
        towerPrizes: tower
      } : s);
      setHbitReceiptView({
        session: hbitSession,
        rows: hbit
      });
    });
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [hbitSession]);
  async function markHbitPrizesSeen(rows) {
    if (hbitSession !== hbitReceiptSession.current || hbitSession.pending || !rows.length) return;
    const weekEnds = rows.map(row => row.week_end);
    hbitSession.pending = true;
    try {
      const r = await fetch(`${API_URL}/hbit/prizes/seen`, {
        method: "POST",
        headers: {
          Authorization: "Bearer " + hbitSession.token,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          weekEnds
        })
      });
      const data = r.ok ? await r.json() : null;
      if (!data?.ok || hbitReceiptSession.current !== hbitSession) return;
      setHbitReceiptView(current => current?.session === hbitSession ? {
        session: hbitSession,
        rows: current.rows.filter(row => !weekEnds.includes(row.week_end))
      } : current);
    } catch (e) {/* Leave the receipt visible; closing is not acknowledgement. */} finally {
      hbitSession.pending = false;
    }
  }
  const equipSummonRef = useRef(null);
  const [equipSummonTask, setEquipSummonTask] = useState(null);
  // Jeton de séquence du marché : une réponse « relic » arrivant après « core »
  // laissait item_type faux et rechargait le mauvais volet (audit P2#18).
  const marketSeqRef = useRef(0);
  // Options fetch pour les lectures /save : joint le Bearer du joueur connecté (preuve de
  // propriété). Rétro-compatible : le serveur l'ignore tant que la route n'est pas auth-gatée,
  // et le prendra en compte ensuite (corrige l'IDOR en lecture sur /save/:wallet — audit 2026-06-24).
  const svOpts = () => {
    const t = gRef.current && gRef.current.authToken;
    return t ? {
      headers: {
        Authorization: `Bearer ${t}`
      }
    } : {};
  };
  const saveTimerRef = useRef(null);
  // Levé par la branche 404 de connectWallet (SEUL endroit qui fabrique un
  // nouveau joueur) : tant qu'il est levé, l'autosave POST /save porte le code
  // de parrain — c'est lui qui crée la ligne si /claim-airdrop a échoué.
  // Baissé dès que le serveur a accepté une création (ligne existante ensuite).
  const newPlayerRef = useRef(false);
  const deviceClaimPending = useRef(false);
  const knownDeviceRevision = useRef(ACC.deviceSessionRevision());
  const latestDeviceRevision = () => knownDeviceRevision.current === ACC.deviceSessionRevision();
  // État d'interface du COMPTE, exposé aux modules qui n'ont pas les actions sous
  // la main (tutorial.jsx et login.jsx lisent ce drapeau pour ne pas rouvrir un
  // tutoriel déjà vu sur un autre appareil). Le serveur reste la référence :
  // c'est GET /save qui l'apporte, et POST /ui-state qui le met à jour.
  useEffect(() => {
    window.FA_UI_STATE = g.uiState && typeof g.uiState === "object" ? g.uiState : {};
  }, [g.uiState]);

  // Reconnexion à l'ouverture : si un token est encore valide en sessionStorage (rechargement
  // de l'onglet), on l'utilise directement → pas de re-signature, et la save se recharge AVEC
  // (lecture /save auth-gatée → solde serveur à jour). Sinon (nouvel onglet / token absent),
  // on re-signe (popup UniSat). Sans UniSat, pas de token → l'UI invite à se (re)connecter.
  const didAutoConnectRef = useRef(false);
  useEffect(() => {
    if (didAutoConnectRef.current || !latestDeviceRevision()) return;
    didAutoConnectRef.current = true;
    const w = gRef.current.wallet;
    if (w) {
      (async () => {
        let token = gRef.current.authToken; // restauré depuis le stockage adapté
        // Un compte généré n'a aucune clé dans le navigateur : authenticate() ouvrirait
        // une popup UniSat inexistante et rendrait "". Son jeton persiste en
        // localStorage ; s'il a expiré, l'UI le renverra vers l'écran de récupération.
        const generated = gRef.current.accountKind === ACC.KIND_GENERATED;
        // Session perdue d'un compte rattaché à un portefeuille : UNE signature suffit à
        // rouvrir le compte (le serveur le reconnaît derrière le portefeuille). Sans cette
        // branche, le client tentait de signer l'adresse du COMPTE — que personne ne peut
        // signer — et redemandait une signature à chaque action (prod 23/10/2026).
        if (!token && gRef.current.linkedWallet) {
          const r = await actions.connectUnisat();
          if (r && r.ok) return;
        }
        if (!token && !generated) token = await actions.authenticate(w);
        if (!latestDeviceRevision()) return;
        if (!token && generated) {
          clearToken();
          setG(s => ({
            ...s,
            wallet: "",
            accountKind: ""
          }));
          return;
        }
        await actions.connectWallet(w, token);
      })();
    }
  }, []);

  // A phone can keep Chrome and the installed game alive at the same time.
  // Reload only for a completed QR handoff (not for balance changes or token refreshes).
  useEffect(() => {
    let reloading = false;
    const sync = () => {
      if (reloading || deviceClaimPending.current || document.hidden || latestDeviceRevision()) return;
      if (!ACC.estAppareilLie() || !ACC.readToken()) return;
      reloading = true;
      window.location.reload();
    };
    const storage = e => {
      if (e.key === ACC.DEVICE_SESSION_KEY) sync();
    };
    window.addEventListener("storage", storage);
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.removeEventListener("storage", storage);
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  // persist
  useEffect(() => {
    if (!latestDeviceRevision()) return;
    // authToken EXCLU du blob localStorage (sinon volable trivialement par une XSS) ; il est
    // stocké à part via ACC, dans le storage adapté au type de compte (accountKind).
    // serverFight EXCLU aussi : c'est l'état transitoire d'un replay en cours. Persisté,
    // il survivrait au rechargement et gèlerait le ticker de rachat (reveillePools)
    // avec un solde faux, aucun resolveFight ne venant jamais le libérer.
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        ...g,
        authToken: "",
        serverFight: null
      }));
    } catch (e) {}
  }, [g]);
  useEffect(() => {
    if (g.authToken && latestDeviceRevision()) writeToken(g.authToken, g.accountKind);
  }, [g.authToken, g.accountKind]);
  useEffect(() => {
    if (g.authToken) actions.expeditionsState();
  }, [g.authToken]);
  useEffect(() => {
    if (g.authToken) actions.championUses();
  }, [g.authToken]);

  // language
  useEffect(() => {
    I18N.setLang(g.lang);
  }, [g.lang]);

  // Renouvellement glissant de session : l'intercepteur fetch (account-ui.js) a
  // déjà rangé le jeton frais dans le stockage — ici on aligne l'état React,
  // sinon les prochains Bearer partiraient encore avec l'ancien jeton.
  useEffect(() => {
    const h = e => {
      const {
        token: t,
        previousToken
      } = e?.detail || {};
      if (!t || !previousToken || !latestDeviceRevision()) return;
      setG(s => latestDeviceRevision() && s.authToken === previousToken ? {
        ...s,
        authToken: t
      } : s);
    };
    window.addEventListener("fa:token-refresh", h);
    return () => window.removeEventListener("fa:token-refresh", h);
  }, []);

  // HBIT tourne dans une autre fenêtre ou une iframe. Après son inscription,
  // rafraîchir uniquement le solde liquide, sans prendre de montant au stockage.
  useEffect(() => {
    if (!g.wallet || !g.authToken) return undefined;
    const key = "fa:hbit-enrolled";
    let seen,
      inFlight = false,
      disposed = false;
    const revision = () => {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    };
    seen = revision();
    const refresh = async () => {
      const expected = revision();
      const session = gRef.current;
      if (disposed || document.hidden || !expected || expected === seen || inFlight || !session.wallet || !session.authToken || deviceClaimPending.current || !latestDeviceRevision()) return;
      inFlight = true;
      try {
        const response = await fetch(`${API_URL}/save/${encodeURIComponent(session.wallet)}`, {
          headers: {
            Authorization: `Bearer ${session.authToken}`
          },
          cache: "no-store",
          signal: AbortSignal.timeout(4500)
        });
        if (!response.ok) return;
        const {
          save
        } = await response.json();
        const rawLiquid = save?.arte_liquid;
        const liquidBalance = rawLiquid == null || rawLiquid === "" ? NaN : Number(rawLiquid);
        if (disposed || !Number.isSafeInteger(liquidBalance) || liquidBalance < 0 || deviceClaimPending.current || !latestDeviceRevision()) return;
        const renewed = response.headers.get("x-fa-token-refresh");
        seen = expected;
        setG(st => st.wallet === session.wallet && (st.authToken === session.authToken || renewed && st.authToken === renewed) && st.liquid === session.liquid && liquidBalance !== st.liquid ? {
          ...st,
          liquid: liquidBalance
        } : st);
      } catch (_) {/* Réessai au prochain retour, sans modifier le solde en cache. */} finally {
        inFlight = false;
      }
    };
    const storage = event => {
      if (event.key === key) void refresh();
    };
    window.addEventListener("storage", storage);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      disposed = true;
      window.removeEventListener("storage", storage);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [g.wallet, Boolean(g.authToken)]);

  // #4 accent contextuel : chaque écran teinte l'UI via body[data-view] (cascade CSS pure)
  useEffect(() => {
    document.body.dataset.view = g.view || "team";
  }, [g.view]);

  // server save debounced 1.5s
  useEffect(() => {
    if (!g.wallet || !g.authToken) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      const s = gRef.current;
      if (!s.wallet || !s.authToken || deviceClaimPending.current || !latestDeviceRevision()) return;
      let sentToken = s.authToken;
      const sameSaveSession = () => !deviceClaimPending.current && latestDeviceRevision() && gRef.current.wallet === s.wallet && gRef.current.authToken === sentToken;
      const doSave = () => fetch(`${API_URL}/save/${s.wallet}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${sentToken}`
        },
        // Parrainage : `ref` UNIQUEMENT pour un joueur nouveau (drapeau levé en 404),
        // jamais sur un resync — le serveur l'ignore de toute façon hors INSERT.
        body: JSON.stringify({
          ...stateToServer(s),
          ...(newPlayerRef.current ? refBody() : {})
        })
      });
      let r = await doSave();
      if (!sameSaveSession()) return;
      // E5 (audit D10, finding M2) — la MÊME branche 401 que /fight, le totem et les
      // forges : re-signer, puis rejouer UNE fois. Sans elle, un jeton expiré en cours de
      // session faisait répondre 401 à l'autosave jusqu'à la fin : plus rien n'était
      // persisté (`lang`, `ordinal_name`), et rien ne le disait au joueur.
      if (r.status === 401) {
        const re = await actions.authenticate(s.wallet);
        if (deviceClaimPending.current || gRef.current.wallet !== s.wallet || gRef.current.authToken !== (re || sentToken)) return;
        if (!re) {
          toast(I18N.t("AUTH_EXPIRED"), "bad");
          return;
        }
        sentToken = re;
        r = await doSave();
        if (!sameSaveSession()) return;
      }
      if (!r.ok) {
        // Échec NON rejoué (400/403/429/5xx) : il est REMONTÉ au joueur, une fois, au lieu
        // d'être jeté (`return r.ok ? r.json() : null` auparavant). Un 400 sur `creatures`
        // tuait la sauvegarde sans que personne — joueur comme nous — ne le sache.
        const j = await r.json().catch(() => ({}));
        const code = j && (j.code || j.error) || "";
        console.warn("[autosave] échec non rejoué —", r.status, code);
        toast(I18N.t(I18N.localizeServerError(code || "ERR_GENERIC")), "bad");
        return;
      }
      // Ligne créée (ou déjà là) : le code de parrain n'a plus d'usage.
      newPlayerRef.current = false;
      refConsumed();
      const data = await r.json().catch(() => null);
      if (!sameSaveSession()) return;
      {
        // creatures SERVER-OWNED : on adopte le roster faisant foi renvoyé par le serveur
        // (roster de départ généré serveur pour un nouveau joueur, resync sinon). Compare
        // par signature pour ne PAS reboucler l'autosave quand c'est déjà synchrone.
        if (data && Array.isArray(data.creatures) && !passSessionRef.current && !fosseRequestRef.current) {
          const sig = arr => arr.map(b => `${b.id}:${b.level}:${b.xp}:${b.rarity}`).join("|");
          setG(st => st.wallet !== s.wallet || st.authToken !== sentToken || sig(st.roster) === sig(data.creatures) ? st : {
            ...st,
            roster: data.creatures
          });
        }
      }
    }, 1500);
  }, [g.liquid, g.locked, g.roster, g.freeFights, g.totalFights, g.ticketsSilver, g.ticketsGold, g.session.wins, g.session.losses, g.playerName, g.ordinalName, g.playerTitle, g.lpTier, g.lang, g.authToken]);

  // daily reset — même règle que le serveur (minuit UTC), plus 24 h glissantes :
  // l'ancienne fenêtre laissait des loops épuisés à l'écran jusqu'au prochain combat.
  useEffect(() => {
    if (!g.wallet) return;
    const q = resolveDailyState(g, Date.now());
    if (q.changed) setG(s => ({
      ...s,
      ...dailyPatch(q)
    }));
  }, [g.wallet]);

  // Tic 1s UNIQUEMENT quand un quota est épuisé (combats gratuits à 0 ou un loop au
  // cap) : met à jour le compte à rebours et recrédite en direct au passage de minuit
  // UTC (sans reload).
  useEffect(() => {
    const capped = g.loopSilverToday >= D.ECON.LOOP_SILVER_MAX || g.loopGoldToday >= D.ECON.LOOP_GOLD_MAX;
    if (!g.wallet || g.freeFights > 0 && !capped) return;
    const t = setInterval(() => {
      const q = resolveDailyState(gRef.current, Date.now());
      if (q.changed) {
        setG(s => ({
          ...s,
          ...dailyPatch(q)
        }));
      } else {
        setNow(Date.now());
      }
    }, 1000);
    return () => clearInterval(t);
  }, [g.wallet, g.freeFights, g.loopSilverToday, g.loopGoldToday]);

  // Les deux soldes du bandeau annoncent leurs mouvements de la même façon.
  const balanceAccount = g.authToken && g.uiStateLoaded && !window.FA_LOCAL_PREVIEW ? g.wallet : null;
  const liquidPop = useVariationSolde(g.liquid, balanceAccount);
  const lockedPop = useVariationSolde(g.locked, balanceAccount);
  // Toute BAISSE d'un solde = une dépense ou une mise perdue : le serveur a
  // crédité les pools de rachat dans la même transaction que la réponse. On
  // réveille donc le ticker (fa:buyback-refresh) au lieu de laisser le joueur
  // attendre le poll de 60 s — le don du quiz l'avait (v131), pas les achats
  // ni les combats perdus. La garde du login vit déjà dans useVariationSolde
  // (pas de réveil sur le premier remplissage). Garde-fou 2,5 s : la boucle de
  // Fosse enchaîne les combats, un GET /buyback/status par combat n'apprendrait
  // rien de plus. Les hausses (gains) ne réveillent pas : elles ne nourrissent
  // pas les pools, et les dépenses des AUTRES joueurs restent au poll.
  const dernierReveilPools = useRef(0);
  const reveilDiffere = useRef(false);
  const emetReveil = useCallback(() => {
    const t = Date.now();
    if (t - dernierReveilPools.current < 2500) return;
    dernierReveilPools.current = t;
    window.dispatchEvent(new CustomEvent("fa:buyback-refresh"));
  }, []);
  const reveillePools = useCallback(() => {
    // Un replay de Fosse est en cours (la mise vient de partir du solde) : le
    // serveur a déjà réglé le combat et crédité les pools sur une défaite, mais
    // le joueur, lui, regarde encore les échanges. Réveiller le ticker ici fait
    // monter les jauges PENDANT le combat — l'écran annonce la défaite avant la
    // fin du replay. On retient le réveil ; resolveFight l'émet au règlement.
    if (gRef.current.serverFight !== null) {
      reveilDiffere.current = true;
      return;
    }
    emetReveil();
  }, []);
  useEffect(() => {
    if (liquidPop.delta < 0) reveillePools();
  }, [liquidPop.n]);
  useEffect(() => {
    if (lockedPop.delta < 0) reveillePools();
  }, [lockedPop.n]);

  // SFX : synchronise le module son avec le toggle options.sound (charge + bascule).
  useEffect(() => {
    if (window.FA_SFX) window.FA_SFX.setEnabled(g.options.sound);
  }, [g.options.sound]);
  const awakeningSound = useRef({
    wallet: null,
    seen: null,
    pending: false
  });
  useEffect(() => {
    const cue = awakeningSound.current;
    if (cue.wallet !== g.wallet) Object.assign(cue, {
      wallet: g.wallet,
      seen: null,
      pending: false
    });
    if (!g.wallet || !g.totem) return;
    const revealed = !!window.FA_TOTEM_UI?.isAwakened(g.totem);
    if (cue.seen === false && revealed && g.uiStateLoaded) cue.pending = true;
    cue.seen = revealed;
    if (cue.pending && g.view === "lien") {
      cue.pending = false;
      window.FA_SFX?.play("awaken");
    }
  }, [g.wallet, g.totem, g.uiStateLoaded, g.view]);

  /* PWA — installation sur l'écran d'accueil. Le navigateur n'émet
     beforeinstallprompt que s'il juge le site installable, et il faut le
     RETENIR : l'événement n'est rejouable qu'une fois, et seulement sur un
     geste du joueur. Sans lui, install() serait refusé — d'où la règle de
     pwa-ui.js : pas d'invite tant qu'on ne détient pas l'événement. */
  const [pwaPrompt, setPwaPrompt] = useState(null);
  useEffect(() => {
    const capte = e => {
      e.preventDefault();
      setPwaPrompt(e);
    };
    const installe = () => setPwaPrompt(null);
    window.addEventListener("beforeinstallprompt", capte);
    window.addEventListener("appinstalled", installe);
    return () => {
      window.removeEventListener("beforeinstallprompt", capte);
      window.removeEventListener("appinstalled", installe);
    };
  }, []);

  /* PWA — perte de réseau. Les combats sont calculés sur le serveur : sans
     réseau il n'y a pas de partie, et le dire vaut mieux que laisser un bouton
     tourner dans le vide. On ne se fie pas qu'à navigator.onLine, qui ment
     volontiers (wifi capté mais sans Internet) : les échecs consécutifs des
     appels au jeu comptent aussi. */
  const [enLigne, setEnLigne] = useState(() => navigator.onLine !== false);
  // Tutoriel vu ? (guide de la première session) — mis à jour à sa fermeture,
  // pour que le bandeau « gains verrouillés » n'apparaisse qu'après lui.
  const [tutVu, setTutVu] = useState(() => !window.FA_TUT_SEEN || window.FA_TUT_SEEN());
  useEffect(() => {
    const vu = () => setTutVu(true);
    window.addEventListener("fa-tutorial-closed", vu);
    return () => window.removeEventListener("fa-tutorial-closed", vu);
  }, []);
  // Compteur d'échecs API RÉEL (audit 22/09/2026). Le jeu n'a aucun wrapper d'appel : on
  // instrumente la porte d'entrée — fetch — en se limitant à NOS appels (API_URL). Un 4xx
  // prouve que le serveur répond (liaison OK) ; seuls un refus réseau, un 5xx ou un
  // 502/503/504 de proxy comptent comme « injoignable ».
  const [echecsApi, setEchecsApi] = useState(0);
  useEffect(() => {
    window.FA_ECHECS_API_ABONNE = n => setEchecsApi(n);
    setEchecsApi(window.FA_ECHECS_API_N ? window.FA_ECHECS_API_N() : 0);
    return () => {
      window.FA_ECHECS_API_ABONNE = null;
    };
  }, []);
  useEffect(() => {
    const perdu = () => setEnLigne(false);
    const revenu = () => setEnLigne(true);
    window.addEventListener("offline", perdu);
    window.addEventListener("online", revenu);
    return () => {
      window.removeEventListener("offline", perdu);
      window.removeEventListener("online", revenu);
    };
  }, []);
  const etatReseau = window.FA_PWA.etatReseau({
    online: enLigne,
    echecsApi: echecsApi
  });
  function toast(msg, kind) {
    const id = Math.random();
    setToasts(T => [...T, {
      id,
      msg,
      kind
    }]);
    setTimeout(() => setToasts(T => T.filter(t => t.id !== id)), 2600);
    if (window.FA_SFX) window.FA_SFX.play(kind === "bad" ? "error" : "success");
  }

  // ---- spending helper: liquid first then locked ----
  function spendAny(s, amount) {
    if (s.liquid + s.locked < amount) return null;
    let liquid = s.liquid,
      locked = s.locked;
    if (liquid >= amount) liquid -= amount;else {
      const rem = amount - liquid;
      liquid = 0;
      locked -= rem;
    }
    return {
      liquid,
      locked
    };
  }

  // Applique une réponse /save SEULEMENT si le compte et le jeton n'ont pas changé
  // depuis l'envoi de la requête. Empêche une réponse périmée (déconnexion ou
  // changement de compte pendant la requête — plusieurs secondes sur mobile) de
  // réécrire wallet/liquid/roster avec un « compte fantôme » sans jeton (audit
  // web 2026-09-08, P1#4). `addr` et `tokenAtRequest` sont ceux capturés AU
  // MOMENT de l'envoi, jamais relus après l'await. La comparaison se fait dans
  // l'updater (état le plus frais, y compris un disconnect encore en file
  // d'attente que gRef n'a pas vu), et rendre `st` tel quel = aucun re-rendu.
  // `patch(next, st)` : retouche optionnelle du nouvel état (boosts, selected).
  function applySave(save, addr, tokenAtRequest, patch) {
    setG(st => {
      if (st.wallet !== addr || st.authToken !== tokenAtRequest) return st;
      const next = serverToState(save, addr, st);
      return patch ? patch(next, st) : next;
    });
  }
  const equipSessionMatches = ({
    wallet,
    authToken
  }) => gRef.current.wallet === wallet && gRef.current.authToken === authToken;
  function updateEquipSummon(task) {
    equipSummonRef.current = task;
    setEquipSummonTask(task);
  }
  async function syncEquipSummon(task) {
    for (const delay of [0, 650, 1800]) {
      if (delay) await new Promise(resolve => setTimeout(resolve, delay));
      if (equipSummonRef.current !== task || !equipSessionMatches(task)) return;
      try {
        const opts = {
          headers: {
            Authorization: `Bearer ${task.authToken}`
          },
          cache: "no-store",
          signal: AbortSignal.timeout(4500)
        };
        const [response, fragmentResponse] = await Promise.all([fetch(`${API_URL}/save/${task.wallet}`, opts), task.withFragments ? fetch(`${API_URL}/expeditions/state`, opts) : null]);
        if (!response.ok) continue;
        const {
          save
        } = await response.json();
        if (!save || !Array.isArray(save.equipment)) continue;
        let fragments;
        if (task.withFragments) {
          if (!fragmentResponse.ok) continue;
          fragments = await fragmentResponse.json();
          if (!fragments?.ok || !fragments.fragments || !fragments.core_fragments) continue;
        }
        if (equipSummonRef.current !== task || !equipSessionMatches(task)) return;
        applySave(save, task.wallet, task.authToken, fragments ? next => ({
          ...next,
          expFragments: fragments.fragments,
          expCoreFragments: fragments.core_fragments
        }) : undefined);
        updateEquipSummon(null);
        return;
      } catch (_) {/* Retry only the read, never the confirmed purchase. */}
    }
    if (equipSummonRef.current === task && equipSessionMatches(task)) {
      updateEquipSummon({
        ...task,
        phase: "retry"
      });
    }
  }
  async function buyEquipmentSummon(kind, cost, recipe) {
    const {
      wallet,
      authToken,
      liquid,
      locked
    } = gRef.current;
    if (!wallet || !authToken) return {
      ok: false,
      reason: "Wallet requis"
    };
    if (equipSummonRef.current && equipSessionMatches(equipSummonRef.current)) {
      return {
        ok: false,
        reason: I18N.t("FG_EQUIP_SYNC_BUSY")
      };
    }
    if (liquid + locked < cost) return {
      ok: false,
      reason: I18N.t("INSUFFICIENT", liquid + locked, cost)
    };
    const pending = {
      wallet,
      authToken,
      phase: "buy"
    };
    updateEquipSummon(pending);
    try {
      let data;
      try {
        const response = await fetch(`${API_URL}/forge/${recipe?.route || kind + "-summon"}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authToken}`
          },
          body: JSON.stringify({
            wallet,
            ...recipe?.body
          })
        });
        data = await response.json();
      } catch (_) {
        return {
          ok: false,
          reason: "Erreur réseau"
        };
      }
      if (!equipSessionMatches(pending) || equipSummonRef.current !== pending) return {
        ok: false,
        cancelled: true
      };
      if (data?.status === "insufficient_balance") return {
        ok: false,
        reason: I18N.t("INSUFFICIENT", liquid + locked, cost)
      };
      if (data?.error === "relic_upgrade_quote") return {
        ok: false,
        reason: I18N.t("FG_RELIC_UPGRADE_STALE")
      };
      if (data?.status !== "ok") return {
        ok: false,
        reason: recipe ? window.FA_FORGE_UI.equipForgeErrText(data?.error) : data?.error || "Erreur serveur"
      };
      const syncing = {
        ...pending,
        phase: "sync"
      };
      updateEquipSummon(syncing);
      void syncEquipSummon(syncing);
      return {
        ok: true,
        [kind]: data[kind]
      };
    } finally {
      if (equipSummonRef.current === pending) updateEquipSummon(null);
    }
  }
  const actions = useMemo(() => ({
    buyPremium,
    retryEquipmentSummonSync() {
      const task = equipSummonRef.current;
      if (task?.phase !== "retry" || !equipSessionMatches(task)) return;
      const syncing = {
        ...task,
        phase: "sync"
      };
      updateEquipSummon(syncing);
      void syncEquipSummon(syncing);
    },
    setLang(l) {
      I18N.setLang(l);
      setG(s => ({
        ...s,
        lang: l
      }));
    },
    setOption(k, v) {
      setG(s => ({
        ...s,
        options: {
          ...s.options,
          [k]: v
        }
      }));
    },
    setUseLocked(v) {
      setG(s => ({
        ...s,
        useLocked: v
      }));
    },
    // Rail de la première session : pendant le parcours, un onglet qui n'appartient
    // pas à l'étape en cours ne s'ouvre pas. La garde vit ICI, au seul endroit qui
    // change d'écran — un bouton d'écran, un lien de chat ou un raccourci la
    // contourneraient si elle n'était que dans la barre de navigation. Le verrou
    // est publié par guide.jsx (`window.FA_GUIDE_LOCK`) et vaut `on: false` hors
    // parcours : un vétéran ne voit aucune différence.
    setView(v) {
      if (v === "histoire") return; // rubrique fermée pendant l'écriture
      const lock = window.FA_GUIDE_LOCK;
      if (lock && lock.on && !(lock.views || []).includes(v)) {
        toast(I18N.t("GUIDE_LOCKED_TOAST", lock.label || ""), "info");
        return;
      }
      const sequence = ++viewSwitch.current;
      const pendingFosse = fosseRequestRef.current;
      const session = passSessionRef.current || (pendingFosse?.passLoop || pendingFosse?.background ? pendingFosse : null);
      if (session && ["wallet", "arene", "campaign", "tour"].includes(v) && pendingFosse) {
        foregroundBusy.current++;
        void waitFosseIdle(session).then(ready => {
          if (sequence === viewSwitch.current && ready) setG(st => st.championBorrow ? window.FA_CHAMPION_UI.leaveBorrowView(st, v) : {
            ...st,
            view: v
          });else if (sequence === viewSwitch.current) toast(I18N.t("LP_LOOP_BUSY"), "info");
        }).finally(() => {
          foregroundBusy.current--;
        });
        return;
      }
      setG(s => s.championBorrow ? window.FA_CHAMPION_UI.leaveBorrowView(s, v) : {
        ...s,
        view: v
      });
    },
    // Révélation d'un palier (après la cinématique). Écrit serveur, puis MAJ g.totem.
    async invokeTotem(tier) {
      const s = gRef.current;
      if (!s.wallet) return {
        ok: false
      };
      const doPost = () => fetch(`${API_URL}/totem/invoke`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${gRef.current.authToken}`
        },
        body: JSON.stringify({
          wallet: s.wallet,
          tier
        })
      });
      let resp = await doPost();
      if (resp.status === 401) {
        const re = await actions.authenticate(s.wallet);
        if (!re) return {
          ok: false
        };
        resp = await doPost();
      }
      if (!resp.ok) return {
        ok: false
      };
      const totem = await resp.json();
      setG(st => ({
        ...st,
        totem
      }));
      return {
        ok: true
      };
    },
    // Choix COSMÉTIQUE de l'image affichée (n'affecte jamais la puissance).
    async pickTotemImage(tier) {
      const s = gRef.current;
      if (!s.wallet) return {
        ok: false
      };
      const doPost = () => fetch(`${API_URL}/totem/display`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${gRef.current.authToken}`
        },
        body: JSON.stringify({
          wallet: s.wallet,
          tier
        })
      });
      let resp = await doPost();
      if (resp.status === 401) {
        const re = await actions.authenticate(s.wallet);
        if (!re) return {
          ok: false
        };
        resp = await doPost();
      }
      if (!resp.ok) return {
        ok: false
      };
      const totem = await resp.json();
      setG(st => ({
        ...st,
        totem
      }));
      return {
        ok: true
      };
    },
    async connectWallet(addr, token) {
      // Jeton capturé À L'ENVOI : c'est lui, et pas g.authToken relu après l'await,
      // qui décide si la réponse est encore celle du compte courant (cf. applySave).
      // Déclaré HORS du try : le catch réseau en a besoin pour la même garde.
      const tokenAtRequest = token || gRef.current && gRef.current.authToken || "";
      try {
        // token explicite (juste après authenticate) sinon celui en mémoire : la lecture
        // /save est authentifiée dès la connexion (le state React n'est pas encore à jour).
        const saveOpts = token ? {
          headers: {
            Authorization: `Bearer ${token}`
          }
        } : svOpts();
        const [saveResp, boostsResp, totemResp] = await Promise.all([fetch(`${API_URL}/save/${addr}`, saveOpts), fetch(`${API_URL}/boosts/status/${addr}`), fetch(`${API_URL}/totem/${addr}`)]);
        // État du Totem (déterministe + dérivé serveur) — non bloquant
        const totem = totemResp.ok ? await totemResp.json() : null;
        if (saveResp.ok) {
          const {
            save
          } = await saveResp.json();
          const boostsData = boostsResp.ok ? await boostsResp.json() : null;
          setG(s => {
            // Garde d'identité sur le JETON seul (pas via applySave) : c'est cet
            // appel qui POSE le wallet à la première connexion (connectUnisat,
            // createAccount, recoverAccount, claimDeviceLink), il n'est pas encore
            // en state. Scénario visé : au démarrage, wallet restauré du blob et
            // UI utilisable pendant que l'auto-connexion lit /save ; le joueur
            // fait Options → Déconnexion avant la réponse → sans cette garde,
            // serverToState réécrivait wallet/liquid/roster sans authToken.
            if (s.authToken !== tokenAtRequest) return s;
            const next = serverToState(save, addr, s);
            if (boostsData) {
              const bm = mapBoostStatus(boostsData);
              next.boosts = bm.charges;
              next.boostsArmed = bm.armed;
            }
            next.ordinalName = save.ordinal_name || ""; // nom ordinal du serveur, vide si absent
            next.totem = totem;
            next.onchainVerified = save.onchain_verified !== false;
            // Le portefeuille lié n'était écrit qu'au moment de la liaison : au
            // rechargement, l'état le perdait. Le serveur l'expose désormais.
            next.linkedWallet = save.linked_wallet || "";
            return next;
          });
          return false; // joueur existant
        } else if (saveResp.status === 404) {
          // Garde d'identité : ne pas créer de compte fantôme si déconnecté entre-temps.
          if (gRef.current.authToken !== tokenAtRequest) return false;
          newPlayerRef.current = true; // parrainage : la prochaine écriture est une CRÉATION
          setG(s => ({
            ...freshState(),
            lang: s.lang,
            options: s.options,
            wallet: addr,
            accountKind: s.accountKind,
            // Preserve le jeton deja pose en state avant cet appel (createAccount/
            // recoverAccount le fixent en un seul setG juste avant d'appeler connectWallet,
            // cf. IMPORTANT 4b) : sans ce champ, freshState() le remettrait a "" ici meme
            // pour un compte tout juste cree, et la persistance suivante l'effacerait du
            // storage (writeToken("", ...) => clearToken()).
            authToken: s.authToken,
            onchainVerified: false,
            uiStateLoaded: true,
            view: "team",
            playerName: ACC.localDisplayName(addr, s.accountKind),
            roster: D.starterRoster(),
            locked: D.ECON.WELCOME_LOCKED,
            liquid: D.ECON.WELCOME_LIQUID,
            ticketsSilver: D.ECON.WELCOME_TICKETS_SILVER,
            ticketsGold: 0,
            freeFights: D.ECON.FREE_FIGHTS_PER_DAY,
            freeResetTs: Date.now(),
            totem
          }));
          return true; // nouveau joueur → l'airdrop est réclamé APRÈS authentification (token requis)
        } else if (saveResp.status === 401 || saveResp.status === 403) {
          // Jeton présent mais invalide/expiré (sessions serveur = 30 jours, rien ne les
          // renouvelle pour un compte généré). Un compte généré n'a aucune clé à re-signer :
          // sans ce garde-fou, le code tombait dans le catch générique ci-dessous, qui
          // CONSERVAIT wallet+jeton mort → joueur "connecté" en apparence, autosave muette
          // en 401, et écran de récupération inatteignable (audit CRITICAL 2, 2026-07-27).
          if (!latestDeviceRevision() || gRef.current.authToken !== tokenAtRequest) return false;
          const generated = gRef.current.accountKind === ACC.KIND_GENERATED;
          if (generated) {
            clearToken();
            setG(s => ({
              ...s,
              wallet: "",
              accountKind: "",
              authToken: ""
            }));
            return false;
          }
          // Compte UniSat : re-signature, comme déjà fait pour /totem/invoke et /totem/display.
          const fresh = await actions.authenticate(addr);
          if (fresh) return await actions.connectWallet(addr, fresh);
          throw new Error("server " + saveResp.status);
        } else {
          throw new Error("server " + saveResp.status);
        }
      } catch (e) {
        // fallback local si réseau KO (pas de réponse /save du tout).
        // Garde d'identité : même protection que la branche ok — si le joueur
        // s'est déconnecté pendant la lecture, on ne pose pas wallet en fantôme.
        if (gRef.current.authToken !== tokenAtRequest) return false;
        // IMPORTANT (audit web 2026-09-08, P2#12) : on NE FABRIQUE PAS les soldes
        // de bienvenue ni le roster de départ ici — un compte EXISTANT sur un appareil
        // neuf (blob vide, donc s.roster.length === 0) se voyait afficher des soldes
        // fictifs persistés jusqu'au prochain /save réussi. La branche 404 ci-dessus
        // (réponse serveur normale) reste le SEUL endroit qui fabrique un nouveau joueur.
        // Ici on conserve le wallet et on affiche un état « non synchronisé ».
        setG(s => {
          // Préserve accountKind/onchainVerified/authToken (un compte généré perdrait
          // sa nature si on les remettait à leur défaut — audit IMPORTANT 4a).
          return {
            ...s,
            accountKind: s.accountKind,
            onchainVerified: s.onchainVerified,
            authToken: s.authToken,
            wallet: addr,
            view: "team",
            playerName: ACC.localDisplayName(addr, s.accountKind),
            ordinalName: ""
          };
        });
      }
    },
    // Resync /save « léger » d'un compte DÉJÀ connecté (solde après retrait, etc.) :
    // jeton de SESSION (svOpts) + garde d'identité applySave. À utiliser à la place de
    // connectWallet(wallet, jetonStepUp) : relire /save avec le jeton de portée
    // `withdraw` peut répondre 401 (scope non accepté) → connectWallet déconnectait
    // un compte généré ou faisait re-signer un compte UniSat juste après un retrait
    // réussi (audit web 2026-09-08, P2#6). Best-effort : un échec laisse l'état tel quel.
    async resyncSave(options = {}) {
      const s = gRef.current;
      if (!s.wallet || !s.authToken) return false;
      const includeBoosts = options?.includeBoosts === true,
        revision = boostRevision.current;
      const controller = includeBoosts ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 12000) : null;
      try {
        const opts = svOpts(),
          requestOpts = controller ? {
            ...opts,
            signal: controller.signal,
            cache: "no-store"
          } : opts;
        const [sv, bs] = await Promise.all([fetch(`${API_URL}/save/${encodeURIComponent(s.wallet)}`, requestOpts), includeBoosts ? fetch(`${API_URL}/boosts/status/${encodeURIComponent(s.wallet)}`, requestOpts).catch(() => null) : null]);
        if (!sv.ok) return false;
        const {
          save
        } = await sv.json();
        if (!save) return false;
        let bm = null;
        if (includeBoosts && bs?.ok) {
          const bd = await bs.json().catch(() => null);
          if (bd && BOOST_KEYS.every(k => Number.isSafeInteger(bd[k]?.charges) && bd[k].charges >= 0 && typeof bd[k].armed === "boolean")) bm = mapBoostStatus(bd);
        }
        if (gRef.current.wallet !== s.wallet || gRef.current.authToken !== s.authToken) return false;
        if (includeBoosts && (boostRevision.current !== revision || foregroundBusy.current || fosseRequestRef.current)) return false;
        applySave(save, s.wallet, s.authToken, includeBoosts ? (next, st) => {
          if (boostRevision.current !== revision || Number(save.total_combat_count) < Number(st.totalFights)) return st;
          return bm ? {
            ...next,
            boosts: bm.charges,
            boostsArmed: bm.armed
          } : next;
        } : undefined);
        // Keep retrying a failed boost read; never pretend the cached charges were refreshed.
        return !includeBoosts || !!bm;
      } catch (e) {/* best effort; the mobile poll retries */} finally {
        if (timer !== null) clearTimeout(timer);
      }
      return false;
    },
    // Écran Parrainage : GET /referral/:wallet (Bearer de session, wallet propre →
    // 403 si le jeton ne correspond pas, 404 si joueur inconnu). État LOCAL de
    // l'écran, rien dans le blob. Best-effort : l'écran affiche un message discret.
    async fetchReferral() {
      const s = gRef.current;
      if (!s.wallet || !s.authToken) return {
        ok: false,
        reason: "auth"
      };
      try {
        const r = await fetch(`${API_URL}/referral/${encodeURIComponent(s.wallet)}`, svOpts());
        if (!r.ok) return {
          ok: false,
          reason: r.status === 403 || r.status === 404 ? String(r.status) : "server"
        };
        const data = await r.json();
        return {
          ok: true,
          data
        };
      } catch (e) {
        return {
          ok: false,
          reason: "network"
        };
      }
    },
    // Réclame l'airdrop de bienvenue APRÈS authentification (le serveur exige désormais
    // un token wallet sur /claim-airdrop). Best-effort : un échec sera retenté à la
    // prochaine connexion tant que airdrop_claimed reste FALSE côté serveur.
    async claimAirdropIfNew(addr, token, isNew) {
      if (!isNew || !addr || !token) return;
      try {
        // Parrainage : le claim est un chemin de création (INSERT de la ligne) → `ref`.
        const r = await fetch(`${API_URL}/claim-airdrop`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify({
            wallet: addr,
            ...refBody()
          })
        });
        if (r.ok) {
          newPlayerRef.current = false;
          refConsumed();
        }
      } catch (e) {/* retentable à la prochaine connexion */}
    },
    // NE JAMAIS échouer en silence ici. Les quatre causes possibles (pas
    // d'extension, extension verrouillée, signature refusée, serveur en panne)
    // appellent quatre gestes différents du joueur ; les confondre dans un `""`
    // muet nous a fait diagnostiquer à l'aveugle et livrer une régression
    // (v111 → retour arrière v112). Chaque sortie nomme désormais sa cause :
    // en console pour nous, et dans `lastAuthReason` pour l'afficher au joueur.
    // UN SEUL vol d'authentification à la fois (voir `authEnCours`) : un appel qui
    // arrive pendant une signature attend celle-ci au lieu d'en ouvrir une deuxième.
    authenticate(addr) {
      if (!authEnCours) {
        authEnCours = actions._authenticate(addr).catch(e => {
          console.error("[auth] échec inattendu —", e && e.message);
          return "";
        }).then(t => {
          authEnCours = null;
          return t;
        });
      }
      return authEnCours;
    },
    async _authenticate(addr) {
      // Pas de résidu de l'appel précédent : `lastAuthAccount` décide si la
      // connexion ouvre un compte existant, il ne doit jamais venir d'un autre
      // portefeuille.
      lastAuthAccount = null;
      const echec = (etape, err, status) => {
        const r = ACC.authFailure(etape, err, status);
        lastAuthReason = r;
        console.error("[auth] échec —", r.detail, err || "");
        return "";
      };
      // Résolu UNE fois : la garde et la signature doivent porter sur le même objet.
      const uni = ACC.provider();
      if (!uni) return echec("extension", null, 0);
      // QUI SIGNE : un compte créé sans portefeuille a une adresse que PERSONNE ne peut
      // signer (le serveur n'en a jamais gardé la clé). Toute re-signature doit donc
      // passer par le PORTEFEUILLE LIÉ, et le serveur rend le compte derrière lui
      // (`want: "account"`). Sans ça, chaque 401 relançait une popup UniSat dont la
      // signature était vérifiée contre l'adresse du COMPTE : refus, « session
      // expirée » en boucle, joueur bloqué (prod 23/10/2026).
      const courant = gRef.current || {};
      // Le portefeuille lié est la SEULE clé signable de ce compte : on s'en sert dès
      // qu'il existe, sans dépendre du marqueur de genre (qui peut manquer sur une page
      // dont la sauvegarde n'a pas encore été appliquée). C'est la cause de la boucle
      // du 23/10/2026 : le marqueur absent faisait signer l'adresse du COMPTE.
      const compteRattacheSignable = !!courant.linkedWallet && addr === courant.wallet;
      if (compteRattacheSignable === false && courant.accountKind === ACC.KIND_GENERATED && addr === courant.wallet) {
        // Aucune clé disponible pour ce compte : une popup ne pourrait rien prouver.
        // Le seul chemin qui reste est le code de récupération (écran de connexion).
        console.error("[auth] compte créé sans portefeuille et aucun portefeuille lié — signature impossible, passer par le code de récupération");
        return "";
      }
      const signataire = compteRattacheSignable ? courant.linkedWallet : addr;
      try {
        const cr = await fetch(`${API_URL}/auth/challenge?wallet=${encodeURIComponent(signataire)}&scope=session`);
        if (!cr.ok) return echec("challenge", null, cr.status);
        const ch = await cr.json();
        // En fenêtre installée, la popup d'UniSat ne s'affiche PAS d'elle-même :
        // la demande part, l'extension la met en attente, et rien n'apparaît —
        // il n'y a ni barre d'adresse ni barre d'extensions pour aller la
        // chercher. Le joueur restait donc devant un écran qui ne lui demandait
        // rien. On le dit AVANT de bloquer sur la promesse, pas après.
        if (ACC.estAppInstallee()) toast(I18N.t("AUTHDIAG_PENDING_APP"), "info");
        // Signe le message lié au scope si le serveur le fournit, sinon le nonce brut
        // (rétro-compat : le serveur actuel ne renvoie que `nonce`).
        const signature = await pendantSignature(uni.signMessage(ch.message || ch.nonce));
        const vr = await fetch(`${API_URL}/auth/verify`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          // `want: "account"` : le client SAIT se rattacher au compte que le serveur
          // reconnaît derrière ce portefeuille. Sans ce drapeau, le serveur garde
          // l'ancien comportement — un client encore en cache recevrait sinon un
          // jeton pour son compte tout en utilisant l'adresse du portefeuille
          // (401/403 en boucle, signature redemandée pour chaque action).
          // `nonce` : le client renvoie CELUI qu'il a signé. Sans lui, le serveur
          // retombe sur le dernier challenge du portefeuille — écrasable par un appel
          // concurrent, donc signature refusée alors qu'elle est valide (constaté en
          // prod : « verify sans nonce » suivi d'un refus, en boucle).
          body: JSON.stringify({
            wallet: signataire,
            signature,
            nonce: ch.nonce,
            want: "account"
          })
        });
        if (!vr.ok) return echec("verify", null, vr.status);
        const {
          token,
          account
        } = await vr.json();
        // Le serveur sait à quel compte ce portefeuille appartient ; le client, non.
        // Retenu pour `connectUnisat`, seul chemin de connexion par portefeuille.
        if (account && account !== addr) lastAuthAccount = account;
        if (token) {
          lastAuthReason = null;
          // gRef n'est réassigné qu'au RENDU, or le retry après un 401 repart
          // dans la même chaîne de microtâches, AVANT le re-rendu : sans cette
          // écriture directe il renverrait le jeton expiré (double signature).
          gRef.current = {
            ...gRef.current,
            authToken: token
          };
          setG(s => ({
            ...s,
            authToken: token
          }));
        }
        return token || echec("verify", null, 0);
      } catch (e) {
        // C'est ici que tout se perdait : l'erreur de signMessage (verrouillé,
        // refusé, popup avalée par la fenêtre PWA) arrivait et repartait muette.
        return echec("signature", e, 0);
      }
    },
    async connectUnisat() {
      const uni = ACC.provider();
      if (!uni) return {
        ok: false,
        reason: "no-unisat"
      };
      try {
        const accounts = await uni.requestAccounts();
        const addr = accounts && accounts[0] || "";
        if (!/^bc1/i.test(addr)) return {
          ok: false,
          reason: "bad-address"
        };
        // Authentifier D'ABORD (obtenir le token) puis charger la save AVEC le token :
        // la lecture /save est auth-gatée côté serveur (anti-IDOR).
        const token = await actions.authenticate(addr);
        // JAMAIS connectWallet sans jeton : la lecture /save répondrait 401, et
        // le repli générique fabriquerait un compte local fantôme sur l'adresse
        // (starter, soldes de bienvenue) — le joueur croirait avoir un compte
        // neuf alors que RIEN n'existe côté serveur (constaté le 2026-08-18 via
        // la saisie manuelle d'adresse ; même règle que « pas de repli client
        // sur une donnée serveur », incident roster du 2026-07-28).
        if (!token) return {
          ok: false,
          reason: "auth"
        };
        // Le portefeuille qui vient de signer est le portefeuille LIÉ d'un compte
        // existant : le serveur l'a dit (`account`). On entre dans CE compte, on ne
        // crée rien. Sans cette branche, le premier /save ouvrait une ligne à
        // l'adresse du portefeuille — un compte neuf et vide, le vrai compte et ses
        // gains devenant inatteignables (prod 23/10/2026 : 25 000 FA perdus de vue,
        // plus de code de récupération puisque le navigateur était l'unique copie).
        if (lastAuthAccount) {
          const compte = lastAuthAccount;
          // Le marqueur décide du STOCKAGE du jeton : un compte créé sans wallet
          // n'a aucune clé dans le navigateur, son jeton vit donc en localStorage —
          // exactement comme au moment de sa création.
          writeToken(token, ACC.KIND_GENERATED);
          setG(s => ({
            ...s,
            accountKind: ACC.KIND_GENERATED
          }));
          await actions.connectWallet(compte, token);
          return {
            ok: true,
            restored: true
          };
        }
        const isNew = await actions.connectWallet(addr, token);
        await actions.claimAirdropIfNew(addr, token, isNew);
        return {
          ok: true
        };
      } catch (e) {
        return {
          ok: false,
          reason: "rejected"
        };
      }
    },
    // Crée un compte + wallet côté serveur. Les deux secrets rendus ici ne sont
    // JAMAIS persistés : ils vivent dans l'état de l'écran des secrets, puis
    // disparaissent. Aucune autre route ne les relit.
    async createAccount() {
      try {
        // Parrainage : `{ ref }` si un code bien formé est présent, `{}` sinon.
        const r = await fetch(`${API_URL}/account/create`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(refBody())
        });
        if (r.status === 429) return {
          ok: false,
          reason: "rate"
        };
        if (!r.ok) return {
          ok: false,
          reason: "server"
        };
        const d = await r.json();
        if (!d.wallet || !d.token) return {
          ok: false,
          reason: "server"
        };
        refConsumed(); // ligne créée côté serveur : le code n'a plus d'usage
        // accountKind + authToken en UN SEUL setG : entre deux setG separes par un await,
        // l'effet de persistance (qui depend de [g]) peut s'executer avec authToken encore
        // vide et appeler clearToken(), effacant le jeton tout juste ecrit. Un onglet ferme
        // dans cette fenetre laisse un blob avec wallet mais zero jeton -> meme impasse que
        // 4(a) (audit IMPORTANT 4b, 2026-07-27).
        writeToken(d.token, ACC.KIND_GENERATED);
        setG(s => ({
          ...s,
          accountKind: ACC.KIND_GENERATED,
          onchainVerified: false,
          authToken: d.token
        }));
        await actions.connectWallet(d.wallet, d.token);
        return {
          ok: true,
          wallet: d.wallet,
          recovery_code: d.recovery_code
        };
      } catch (e) {
        return {
          ok: false,
          reason: "network"
        };
      }
    },
    // Retour sur un compte généré depuis un autre appareil ou après vidage du cache.
    async recoverAccount(code) {
      // Garde anti-phishing AVANT tout appel réseau : une seed ne doit jamais
      // quitter la machine du joueur, y compris vers nous.
      if (ACC.looksLikeSeed(code)) return {
        ok: false,
        reason: "seed"
      };
      if (!ACC.isValidRecoveryCode(code)) return {
        ok: false,
        reason: "invalid"
      };
      try {
        const r = await fetch(`${API_URL}/auth/recover`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            recovery_code: String(code).trim()
          })
        });
        if (r.status === 429) return {
          ok: false,
          reason: "rate"
        };
        if (!r.ok) {
          // 4xx (hors 429) = le serveur a explicitement rejeté le code : invalide.
          // 5xx/autre = panne côté serveur, PAS un verdict sur le code — même soin
          // que pour verifyOnchain (98082b1) : sans distinguer les deux, un code
          // CORRECT frappé par un 500 passager s'affichait comme « Code invalide »,
          // et le joueur pouvait en conclure que son compte était perdu (IMPORTANT 7).
          return {
            ok: false,
            reason: r.status >= 500 ? "server" : "invalid"
          };
        }
        const d = await r.json();
        if (!d.wallet || !d.token) return {
          ok: false,
          reason: "server"
        };
        // accountKind + authToken en UN SEUL setG (meme raison qu'en 4b/createAccount) :
        // deux setG separes par un await laissent l'effet de persistance s'executer avec
        // authToken encore vide -> clearToken() efface le jeton tout juste ecrit.
        writeToken(d.token, ACC.KIND_GENERATED);
        setG(s => ({
          ...s,
          accountKind: ACC.KIND_GENERATED,
          authToken: d.token
        }));
        await actions.connectWallet(d.wallet, d.token);
        return {
          ok: true
        };
      } catch (e) {
        return {
          ok: false,
          reason: "network"
        };
      }
    },
    // Liaison d'appareil — côté ÉMETTEUR (PC connecté) : demande un code bref
    // au serveur ; l'écran Options en fait un QR. Le code EST un accès au
    // compte : il ne s'obtient qu'avec un jeton de session valide.
    async createDeviceLink() {
      const s = gRef.current;
      if (!s.authToken) return {
        ok: false,
        reason: "auth"
      };
      try {
        const r = await fetch(`${API_URL}/auth/device-link`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: "{}"
        });
        if (r.status === 429) return {
          ok: false,
          reason: "rate"
        };
        if (!r.ok) return {
          ok: false,
          reason: "server"
        };
        const d = await r.json();
        if (!d.code) return {
          ok: false,
          reason: "server"
        };
        return {
          ok: true,
          code: d.code,
          expires_in: d.expires_in || 120
        };
      } catch (e) {
        return {
          ok: false,
          reason: "network"
        };
      }
    },
    // Liaison d'appareil — côté RÉCEPTEUR (téléphone) : même mécanique que
    // recoverAccount, à une différence près : le compte rejoint peut être un
    // compte venu-avec-UniSat, et c'est le serveur qui dit le genre (kind) —
    // le client ne devine jamais l'UX de compte à partir de rien.
    // Treat claiming a QR and loading its save as a single account switch.
    async claimDeviceLink(code) {
      const DL = window.FA_DEVICE_LINK;
      if (!DL || !DL.isLinkCode(code)) return {
        ok: false,
        reason: "invalid"
      };
      if (deviceClaimPending.current) return {
        ok: false,
        reason: "sync"
      };
      const before = gRef.current;
      const unchanged = s => s.authToken === before.authToken && s.wallet === before.wallet;
      deviceClaimPending.current = true;
      let claimed = false;
      try {
        const r = await fetch(`${API_URL}/auth/device-claim`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            code: DL.normalizeLinkCode(code)
          })
        });
        if (r.status === 429) return {
          ok: false,
          reason: "rate"
        };
        if (!r.ok) return {
          ok: false,
          reason: r.status >= 500 ? "server" : "invalid"
        };
        claimed = true;
        const d = await r.json();
        if (typeof d.wallet !== "string" || !d.wallet || typeof d.token !== "string" || !d.token || !unchanged(gRef.current)) return {
          ok: false,
          reason: "sync"
        };
        const kind = d.kind === "generated" ? ACC.KIND_GENERATED : ACC.KIND_UNISAT;
        // Do not install the new token while the old wallet and roster are still on screen.
        // Ancillary requests cannot turn a successful save load into an offline fallback.
        const base = encodeURIComponent(d.wallet);
        const saveResp = await fetch(`${API_URL}/save/${base}`, {
          cache: "no-store",
          headers: {
            "Authorization": `Bearer ${d.token}`
          }
        });
        if (saveResp.status === 401 || saveResp.status === 403) return {
          ok: false,
          reason: "session"
        };
        if (!saveResp.ok) return {
          ok: false,
          reason: "sync"
        };
        const {
          save
        } = await saveResp.json();
        if (!save || !Array.isArray(save.creatures) || !unchanged(gRef.current)) return {
          ok: false,
          reason: "sync"
        };
        const current = gRef.current;
        const local = current.wallet === d.wallet ? current : {
          ...freshState(),
          options: current.options,
          lang: current.lang
        };
        const next = Object.assign(serverToState(save, d.wallet, local), {
          accountKind: kind,
          authToken: d.token,
          ordinalName: save.ordinal_name || "",
          onchainVerified: save.onchain_verified !== false,
          linkedWallet: save.linked_wallet || ""
        });
        newPlayerRef.current = false;
        ACC.markDeviceLinked();
        writeToken(d.token, kind);
        // Persist the confirmed snapshot before announcing it to other windows.
        try {
          localStorage.setItem(SAVE_KEY, JSON.stringify({
            ...next,
            authToken: "",
            serverFight: null
          }));
        } catch (e) {/* private storage */}
        knownDeviceRevision.current = ACC.announceDeviceSession();
        gRef.current = next;
        setG(s => unchanged(s) ? next : s);
        const optional = async (path, patch) => {
          try {
            const resp = await fetch(`${API_URL}/${path}/${base}`);
            if (!resp.ok) return;
            const data = await resp.json();
            setG(s => s.wallet === d.wallet && s.authToken === d.token ? {
              ...s,
              ...patch(data)
            } : s);
          } catch (e) {/* optional data, not a login failure */}
        };
        void optional("boosts/status", data => {
          const bm = mapBoostStatus(data);
          return {
            boosts: bm.charges,
            boostsArmed: bm.armed
          };
        });
        void optional("totem", totem => ({
          totem
        }));
        return {
          ok: true
        };
      } catch (e) {
        return {
          ok: false,
          reason: claimed ? "sync" : "network"
        };
      } finally {
        deviceClaimPending.current = false;
      }
    },
    // Historique des mouvements on-chain (dépôts + retraits) du compte : le
    // serveur rend les 50 derniers, le client ne fait qu'afficher.
    async fetchWalletHistory() {
      const s = gRef.current;
      if (!s.authToken) return {
        ok: false
      };
      try {
        const r = await fetch(`${API_URL}/wallet/history`, {
          headers: {
            "Authorization": `Bearer ${s.authToken}`
          }
        });
        if (!r.ok) return {
          ok: false
        };
        const d = await r.json();
        // `pot` : résumé de SES gains de cagnotte (reçus / en attente), publié par la même
        // requête depuis le 27/10/2026. Absent (null) sur une base sans cagnotte.
        return {
          ok: true,
          entries: d.entries || [],
          pot: d.pot || null
        };
      } catch (e) {
        return {
          ok: false
        };
      }
    },
    // Demande au serveur de constater une activité on-chain (solde FB > 0). Le
    // client ne décide jamais : il ne fait que déclencher la vérification.
    async verifyOnchain() {
      const s = gRef.current;
      if (!s.authToken) return {
        ok: false,
        reason: "auth"
      };
      try {
        const r = await fetch(`${API_URL}/account/verify-onchain`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: "{}"
        });
        if (!r.ok) return {
          ok: false,
          reason: "server"
        };
        const d = await r.json();
        if (d.verified) setG(st => ({
          ...st,
          onchainVerified: true
        }));
        return {
          ok: true,
          verified: !!d.verified
        };
      } catch (e) {
        return {
          ok: false,
          reason: "network"
        };
      }
    },
    // Lie au compte de jeu le portefeuille UniSat que le joueur a créé LUI-MÊME, et
    // vers lequel partiront ses retraits. On ne lui demande JAMAIS d'importer la seed
    // du compte : elle ne lui donne accès à rien, et lui faire saisir 12 mots quelque
    // part contredirait notre propre avertissement anti-phishing.
    //
    // Le serveur exige une double preuve : le Bearer prouve la possession du compte,
    // la signature prouve la possession du portefeuille. Scope « withdraw » — lier
    // un portefeuille EST l'autorisation d'y envoyer des fonds.
    // Étape 1 — demander à UniSat quelle adresse est active, et RIEN d'autre :
    // aucune signature, aucun appel serveur. C'est ce qui permet de la montrer au
    // joueur avant d'engager quoi que ce soit.
    //
    // Pourquoi ce découpage (incident du 2026-07-30) : `linkWallet` prenait
    // `accounts[0]` — le compte actif de l'extension — et enchaînait signature +
    // POST sans jamais afficher l'adresse. Le user a ainsi lié son compte de test
    // à l'adresse de son compte de jeu principal, sans l'avoir voulu ni vue. Lier
    // est irréversible côté jeu (« un compte = un portefeuille »), redirige les
    // retraits futurs et déclenche un envoi on-chain : il a fallu un accès direct
    // à la base pour le défaire.
    async requestWalletAddress() {
      const s = gRef.current;
      if (!s.authToken) return {
        ok: false,
        reason: "auth"
      };
      const uni = ACC.provider();
      if (!uni) return {
        ok: false,
        reason: "no-unisat"
      };
      try {
        const accounts = await uni.requestAccounts();
        const addr = accounts && accounts[0] || "";
        if (!/^bc1/i.test(addr)) return {
          ok: false,
          reason: "bad-address"
        };
        if (addr === s.wallet) return {
          ok: false,
          reason: "same"
        };
        return {
          ok: true,
          wallet: addr
        };
      } catch (e) {
        return {
          ok: false,
          reason: "rejected"
        };
      }
    },
    // Étape 2 — lier l'adresse CONFIRMÉE. Elle est passée en paramètre et n'est
    // jamais redemandée à UniSat : entre la confirmation et l'envoi, le compte
    // actif de l'extension a pu changer, et on lierait alors une adresse que le
    // joueur n'a jamais vue — en pire, puisqu'il croirait avoir confirmé.
    async linkWallet(addr) {
      const s = gRef.current;
      if (!s.authToken) return {
        ok: false,
        reason: "auth"
      };
      const uni = ACC.provider();
      if (!uni) return {
        ok: false,
        reason: "no-unisat"
      };
      if (!/^bc1/i.test(addr || "")) return {
        ok: false,
        reason: "bad-address"
      };
      if (addr === s.wallet) return {
        ok: false,
        reason: "same"
      };
      try {
        const cr = await fetch(`${API_URL}/auth/challenge?wallet=${encodeURIComponent(addr)}&scope=withdraw`);
        if (!cr.ok) return {
          ok: false,
          reason: "server"
        };
        const ch = await cr.json();
        const signature = await pendantSignature(uni.signMessage(ch.message || ch.nonce));
        const r = await fetch(`${API_URL}/account/link-wallet`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            wallet: addr,
            signature
          })
        });
        if (r.status === 409) return {
          ok: false,
          reason: "taken"
        };
        if (!r.ok) {
          const j = await r.json().catch(() => ({}));
          if (j.error === "portefeuille_identique") return {
            ok: false,
            reason: "same"
          };
          return {
            ok: false,
            reason: r.status >= 500 ? "server" : "refused"
          };
        }
        const d = await r.json();
        // Le portefeuille est lié : le compte est vérifié et les gains mis en attente
        // viennent d'être libérés côté serveur. On reflète les deux immédiatement.
        setG(st => ({
          ...st,
          onchainVerified: true,
          linkedWallet: d.wallet,
          liquid: Number(d.liquid),
          locked: Number(d.locked)
        }));
        return {
          ok: true,
          wallet: d.wallet
        };
      } catch (e) {
        // Rejet de la popup UniSat compris : le joueur a simplement annulé.
        return {
          ok: false,
          reason: "rejected"
        };
      }
    },
    // Step-up de retrait. Le signataire n'est pas toujours le compte : un compte créé
    // sans wallet signe avec le portefeuille qu'il a lié, et le serveur émet le jeton
    // pour le compte (paramètre `account`). Sans ça, le client demandait une signature
    // de l'adresse du compte — que le joueur ne peut pas produire, le serveur en
    // détenant seul la seed : 401 systématique, retrait impossible.
    async authForWithdraw() {
      const s = gRef.current;
      if (!s.wallet) return {
        ok: false,
        reason: "wallet"
      };
      const qui = ACC.withdrawSigner(s);
      // Compte généré sans portefeuille lié : rien à signer, et rien où envoyer. On
      // s'arrête AVANT tout appel réseau, avec un motif que la modale sait traduire en
      // « lie ton portefeuille » — et non en « signature requise », qui n'indique rien.
      if (!qui) return {
        ok: false,
        reason: "not-linked"
      };
      const uni = ACC.provider();
      if (!uni) return {
        ok: false,
        reason: "unisat"
      };
      try {
        const cr = await fetch(`${API_URL}/auth/challenge?wallet=${encodeURIComponent(qui.signer)}&scope=withdraw` + (qui.account ? `&account=${encodeURIComponent(qui.account)}` : ""));
        if (!cr.ok) return {
          ok: false,
          reason: "challenge"
        };
        const ch = await cr.json();
        // Signe le message lié au scope « withdraw » si le serveur le fournit, sinon le nonce
        // brut (rétro-compat). Lie la signature à l'intention de retrait une fois le serveur à jour.
        const signature = await pendantSignature(uni.signMessage(ch.message || ch.nonce));
        // Le compte visé doit accompagner le verify autant que le challenge : il fait
        // partie du texte signé, l'omettre ici ferait reconstruire au serveur un message
        // différent de celui que le joueur a signé.
        const vr = await fetch(`${API_URL}/auth/verify`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            wallet: qui.signer,
            signature,
            scope: "withdraw",
            ...(qui.account ? {
              account: qui.account
            } : {})
          })
        });
        if (!vr.ok) return {
          ok: false,
          reason: "verify"
        };
        const {
          token
        } = await vr.json();
        return token ? {
          ok: true,
          token
        } : {
          ok: false,
          reason: "verify"
        };
      } catch (e) {
        return {
          ok: false,
          reason: "sign"
        };
      }
    },
    disconnect() {
      try {
        localStorage.removeItem(SAVE_KEY);
      } catch (e) {}
      clearToken();
      setG(s => ({
        ...freshState(),
        lang: s.lang,
        options: s.options
      }));
    },
    toggleSelect(id, cap = 3) {
      setG(s => {
        const has = s.selected.includes(id);
        // `cap` : plafond de sélection. 3 par défaut (arène/PvP) ; 2 quand un champion
        // de soutien est emprunté (il occupe le slot AR) — sinon on laisserait cocher
        // une 3e entité propre qui serait jetée silencieusement au combat (slice(0,2)).
        let selected = has ? s.selected.filter(x => x !== id) : s.selected.length < cap ? [...s.selected, id] : s.selected;
        return {
          ...s,
          selected
        };
      });
    },
    // Réordonne l'équipe sélectionnée (= ordre de formation : index 0 Avant / 1 Milieu / 2 Arrière).
    // Échange local ; la persistance se fait via pvpSetDefense (qui poste `selected` dans l'ordre).
    pvpReorderDefense(from, to) {
      setG(s => {
        const sel = [...s.selected];
        if (from < 0 || to < 0 || from >= sel.length || to >= sel.length || from === to) return s;
        [sel[from], sel[to]] = [sel[to], sel[from]];
        return {
          ...s,
          selected: sel
        };
      });
    },
    // Remplace exactement un emplacement, sans modifier la défense déjà postée.
    // Comme dans l'Équipe, seul le roster courant fait foi (les entités fusionnées en sortent).
    replaceSelected(index, id) {
      setG(s => {
        if (!Number.isInteger(index) || index < 0 || index > 2 || index >= s.selected.length || s.selected.includes(id) || !s.roster.some(b => b && b.id === id)) return s;
        const selected = [...s.selected];
        selected[index] = id;
        return {
          ...s,
          selected
        };
      });
    },
    // Une seule mise à jour évite les doublons et les formations intermédiaires.
    selectTopThree() {
      setG(s => {
        const top = window.FA_ARENE_UI.rankedRoster(s.roster).slice(0, 3);
        if (top.length !== 3) return s;
        return {
          ...s,
          selected: top.map(b => b.id)
        };
      });
    },
    startBet({
      free,
      betTier,
      isLoop
    }) {
      const s = gRef.current;
      if (free) {
        if (s.freeFights <= 0) return {
          ok: false,
          reason: I18N.t("AR_FREE_EMPTY")
        };
        setG(st => ({
          ...st,
          freeFights: st.freeFights - 1
        }));
        return {
          ok: true,
          free: true,
          betTier: "",
          betAmount: 0,
          fromLocked: false
        };
      }
      let tier = betTier;
      let note = null;
      if (isLoop && tier === "silver" && s.loopSilverToday >= D.ECON.LOOP_SILVER_MAX) {
        tier = "bronze";
        note = I18N.t("AR_LOOP_CAP");
      }
      if (isLoop && tier === "gold" && s.loopGoldToday >= D.ECON.LOOP_GOLD_MAX) {
        tier = "bronze";
        note = I18N.t("AR_LOOP_CAP");
      }
      const amount = D.ECON.BET[tier];
      // deduction with useLocked logic
      // Verrouillage ON : la mise sort UNIQUEMENT du verrouillé, jamais du disponible.
      let fromLocked = false,
        liquid = s.liquid,
        locked = s.locked;
      if (s.useLocked) {
        if (s.locked < amount) return {
          ok: false,
          reason: I18N.t("AR_LOCKED_EMPTY")
        };
        locked -= amount;
        fromLocked = true;
      } else if (s.liquid >= amount) {
        liquid -= amount;
      } else return {
        ok: false,
        reason: I18N.t("AR_INSUFF")
      };
      setG(st => {
        const patch = {
          ...st,
          liquid,
          locked
        };
        if (isLoop && tier === "silver") patch.loopSilverToday = st.loopSilverToday + 1;
        if (isLoop && tier === "gold") patch.loopGoldToday = st.loopGoldToday + 1;
        return patch;
      });
      return {
        ok: true,
        free: false,
        betTier: tier,
        betAmount: amount,
        fromLocked,
        note
      };
    },
    async callFight({
      free,
      betTier,
      isLoop,
      background = false
    }) {
      const s = gRef.current;
      if (fosseRequestRef.current) return {
        ok: false,
        reason: I18N.t("PIT_IN_FIGHT")
      };
      // Tous les combats (gratuits ET payants) sont joués par le serveur
      //
      // On NE tente PAS de re-signer ici : en v111 cet appel partait vers
      // window.unisat.signMessage(), dont la popup ne s'ouvre pas dans la
      // fenêtre PWA — la promesse ne revenait jamais et le combat restait
      // suspendu, sans message. On refuse donc tout de suite, mais en DISANT
      // pourquoi : sans la raison, le joueur est devant un mur sans porte.
      if (!s.authToken) {
        const r = lastAuthReason;
        // Pas de raison enregistrée + fenêtre installée = le cas le plus courant
        // ici : la signature demandée au démarrage est TOUJOURS en attente dans
        // l'extension, invisible. Rien n'a échoué, donc rien n'a été consigné —
        // et sans ce cas le joueur ne lirait que le message générique, qui ne
        // lui dit pas le seul geste qui débloque.
        const detail = r ? I18N.t(r.cle) : ACC.estAppInstallee() ? I18N.t("AUTHDIAG_PENDING_APP") : "";
        return {
          ok: false,
          reason: detail ? `${I18N.t("AUTHDIAG_TITLE")} ${detail}` : I18N.t("AUTHDIAG_TITLE"),
          authReason: r
        };
      }
      const limitedSession = isLoop && passSessionRef.current?.limit ? passSessionRef.current : null;
      const hiddenAllowed = !!(limitedSession && passEntitled() && LOOP.desktopBackgroundAllowed(navigator, window.matchMedia("(hover:hover) and (pointer:fine)")));
      if (typeof document !== "undefined" && document.hidden && isLoop && !hiddenAllowed) return {
        ok: false,
        reason: "loop_pass_expired"
      };
      if (background && (!isLoop || !passEntitled() || foregroundBusy.current > 0 || !!(equipSummonRef.current && equipSessionMatches(equipSummonRef.current)) || document.hidden && !hiddenAllowed)) return {
        ok: false,
        reason: "loop_pass_expired"
      };
      if (limitedSession && (!passEntitled() || limitedSession.wallet !== s.wallet || limitedSession.token !== s.authToken || limitedSession.team !== s.selected.join(",") || limitedSession.tier !== betTier || limitedSession.locked !== s.useLocked || free)) return {
        ok: false,
        reason: I18N.t("LP_PC_STOP_CHANGED")
      };
      if (s.selected.length !== 3) return {
        ok: false,
        reason: "Sélectionne 3 entités"
      };
      if (free && s.freeFights <= 0 && (isLoop || window.FA_GUIDE_LOCK?.step !== "d_win")) return {
        ok: false,
        reason: "Plus de combats gratuits"
      };
      let tier = betTier;
      if (!free) {
        if (background && !LOOP.loopDecision(s, betTier, D.ECON).go) return {
          ok: false,
          reason: I18N.t("AR_INSUFF")
        };
        if (isLoop && tier === "silver" && s.loopSilverToday >= D.ECON.LOOP_SILVER_MAX) tier = "bronze";
        if (isLoop && tier === "gold" && s.loopGoldToday >= D.ECON.LOOP_GOLD_MAX) tier = "bronze";
        // Verrouillage ON : on refuse côté client si le verrouillé ne couvre plus la
        // mise — message localisé, et le serveur applique le même garde-fou.
        if (s.useLocked && s.locked < (D.ECON.BET[tier] || 0)) {
          return {
            ok: false,
            reason: I18N.t("AR_LOCKED_EMPTY")
          };
        }
      }
      if (limitedSession) {
        const stake = D.ECON.BET[tier] || 0;
        if (tier !== betTier || !LOOP.loopDecision(s, betTier, D.ECON).go) return {
          ok: false,
          reason: I18N.t("AR_INSUFF")
        };
        if (!LOOP.reserveLimitedStake(limitedSession.limit, stake)) return {
          ok: false,
          reason: I18N.t("LP_PC_STOP_LIMIT")
        };
      }
      const fightRequest = {
        wallet: s.wallet,
        token: s.authToken,
        passLoop: passEntitled() && isLoop,
        background,
        serverFight: null
      };
      fosseRequestRef.current = fightRequest;
      try {
        const resp = await fetch(`${API_URL}/fight`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            bet_tier: free ? "" : tier,
            is_free: free,
            selected: s.selected,
            use_locked: s.useLocked,
            is_loop: isLoop,
            background_loop: background
          })
        });
        if (resp.status === 401) {
          // session expirée → tenter une re-signature silencieuse (1 clic UniSat)
          const re = await actions.authenticate(gRef.current.wallet);
          if (!re) {
            toast(I18N.t("AUTH_EXPIRED"), "bad");
            return {
              ok: false,
              reason: "auth"
            };
          }
          return {
            ok: false,
            reason: "retry"
          };
        }
        if (!resp.ok) {
          const err = await resp.json().catch(() => ({}));
          return {
            ok: false,
            reason: err.code === "fight_in_progress" ? I18N.t("PIT_IN_FIGHT") : err.error || `Erreur serveur ${resp.status}`
          };
        }
        const data = await resp.json();
        // A response for an account left during the request must not overwrite
        // a newly signed-in account; the original server balance is authoritative.
        if (gRef.current.wallet !== s.wallet || gRef.current.authToken !== s.authToken) return {
          ok: false,
          reason: I18N.t("AUTH_EXPIRED")
        };
        fightRequest.serverFight = data;
        // Solde + résultat serveur (events + enemy pour le replay côté client)
        setG(st => {
          // Au lancement : on prélève SEULEMENT la mise (déduction optimiste, liquid puis
          // locked) pour que le joueur voie son stake partir. Le GAIN reste différé à
          // resolveFight (fin du replay) — solde final dans serverFight.new_liquid/new_locked.
          const patch = {
            ...st,
            serverFight: data
          };
          if (free) {
            patch.freeFights = Math.max(0, st.freeFights - 1);
          } else {
            const bet = D.ECON.BET[tier] || 0;
            // Doit refléter computeBetDeduction côté serveur (fight.js) : useLocked ON
            // → mise prélevée UNIQUEMENT sur le verrouillé (le serveur a déjà validé
            // que locked >= bet, sinon il aurait renvoyé 400) ; OFF → liquide d'abord.
            if (st.useLocked) {
              patch.locked = st.locked - bet;
            } else {
              const fromLiquid = Math.min(st.liquid, bet);
              patch.liquid = st.liquid - fromLiquid;
              patch.locked = st.locked - (bet - fromLiquid);
            }
          }
          // Compteurs loop : SERVER-OWNED (plafond + reset quotidien tranchés par le
          // serveur, infalsifiables). On reflète simplement les valeurs renvoyées,
          // et on date le reset local : le serveur vient de trancher pour aujourd'hui.
          if (!free && data.loop_silver_today !== undefined) patch.loopSilverToday = data.loop_silver_today;
          if (!free && data.loop_gold_today !== undefined) patch.loopGoldToday = data.loop_gold_today;
          if (!free && data.loop_silver_today !== undefined) patch.loopResetTs = Date.now();
          return patch;
        });
        return {
          ok: true,
          free,
          betTier: free ? "" : tier,
          fightRequest,
          betAmount: free ? 0 : D.ECON.BET[tier],
          fromLocked: false,
          events: data.events,
          enemy: data.enemy,
          won: data.won
        };
      } catch (e) {
        return {
          ok: false,
          reason: "Erreur réseau"
        };
      } finally {
        if (!fightRequest.serverFight && fosseRequestRef.current === fightRequest) fosseRequestRef.current = null;
      }
    },
    resolveFight({
      win,
      free,
      betTier,
      betAmount,
      fromLocked,
      isLoop,
      fightRequest
    }) {
      // A token from this exact successful request makes settlement safe even
      // if React has not yet rendered the response or the Fosse unmounted.
      if (fightRequest && fosseRequestRef.current !== fightRequest) return null;
      if (fightRequest && (gRef.current.wallet !== fightRequest.wallet || gRef.current.authToken !== fightRequest.token)) {
        fosseRequestRef.current = null;
        return null;
      }
      // Le résultat (gratuit ET payant) vient du serveur (déjà appliqué côté DB)
      const srv = fightRequest?.serverFight ?? gRef.current.serverFight;
      if (srv !== null) {
        win = srv.won ?? false; // override le résultat local par le résultat serveur
      }
      // Le résumé (modale de fin, pop d'XP, log de level-up) est calculé ICI, en pur,
      // à partir de `srv` : il est rendu synchroniquement à la Fosse, qui le lit dès
      // le retour. Le remplir DANS l'updater setG dépendait de l'exécution « eager »
      // de React 18 — désactivée dès qu'une autre mise à jour d'App est en attente —
      // et rendait alors une modale « +0 FA / +0 XP » (audit web 2026-09-08, P2#7).
      // L'updater ci-dessous ne fait plus que fusionner l'état.
      const summary = {
        payout: 0,
        net: 0,
        xp: 0,
        milestone: false,
        milestoneLocked: 0,
        milestoneSilver: 0,
        luckyBonus: 0,
        momentumBonus: 0,
        catalystUnlocked: 0,
        winStreak: 0,
        betAmount,
        levelUps: [],
        rarityUps: []
      };
      if (srv && srv.milestone) {
        summary.milestone = true;
        // Montant ANNONCÉ = montant CRÉDITÉ (server-owned) : plus de constante client
        // affichée à côté d'un crédit serveur qui pourrait diverger.
        summary.milestoneLocked = Number(srv.milestone_locked) || 0;
        summary.milestoneSilver = Number(srv.milestone_silver) || 0;
      }
      if (win) {
        const base = free ? D.ECON.BET.bronze : betAmount;
        // Le payout vient du SERVEUR dès qu'il est là (arrondi round + palier LP) : le
        // recalcul local (floor + multiplicateur fixe 1.7) annonçait « +17 » là où le
        // serveur créditait +18, et 35 contre 55 pour un détenteur G2 (audit 21/09/2026).
        // Repli = la formule EXACTE du serveur (fight.js payoutMultiplier).
        const payoutMult = !free && gRef.current.lpTier ? D.ECON.LP_PAYOUT_MULT[gRef.current.lpTier] || D.ECON.PAYOUT_MULT : D.ECON.PAYOUT_MULT;
        const payout = srv && Number.isFinite(srv.payout) && srv.payout > 0 ? srv.payout : Math.round(base * payoutMult);
        summary.payout = payout;
        summary.net = payout - betAmount;
        // lucky strike / momentum / catalyseur : appliqués et crédités CÔTÉ SERVEUR
        // (déjà inclus dans le solde srv) — on ne fait qu'afficher.
        if (srv && srv.lucky_bonus > 0) summary.luckyBonus = srv.lucky_bonus;
        if (srv && srv.momentum_bonus > 0) summary.momentumBonus = srv.momentum_bonus;
        if (srv && srv.catalyst_unlocked > 0) summary.catalystUnlocked = srv.catalyst_unlocked;
      }
      // Une défaite en Fosse donne aussi de l'XP. Seul le serveur fixe le montant.
      const lvEvents = Array.isArray(srv?.level_events) ? srv.level_events : [];
      summary.xp = Math.max(0, Number(srv?.xp) || 0);
      summary.levelUps = lvEvents.filter(e => e.type === "levelup");
      summary.rarityUps = lvEvents.filter(e => e.type === "rarity_up");
      if (srv && srv.win_streak !== undefined) summary.winStreak = srv.win_streak;
      setG(s => {
        // Solde final serveur appliqué ICI (fin du combat), pas au lancement → le gain
        // n'apparaît qu'une fois le replay terminé.
        let liquid = srv ? srv.new_liquid ?? s.liquid : s.liquid;
        let locked = srv ? srv.new_locked ?? s.locked : s.locked;
        // Compteur, tickets et milestone : SERVER-OWNED — repris de la réponse /fight
        // (récompense de milestone déjà incluse dans srv.new_locked / srv.tickets_silver).
        let totalFights = srv ? srv.total_combat_count ?? s.totalFights + 1 : s.totalFights + 1;
        let ticketsSilver = srv ? srv.tickets_silver ?? s.ticketsSilver : s.ticketsSilver;
        let ticketsGold = srv ? srv.tickets_gold ?? s.ticketsGold : s.ticketsGold;
        const session = {
          ...s.session
        };
        const boosts = {
          ...s.boosts
        };
        if (win) {
          session.wins += 1;
          // liquid/locked = solde serveur, initialisé en tête de ce setG (au settle)
          if (!free) session.net += summary.net;
        } else {
          session.losses += 1;
          if (!free) {
            // Mise perdue : 100 % → trois poches (rachat / brûlage / cagnotte), réparti côté serveur.
            session.net -= betAmount;
          }
        }
        // boosts : TOUTES les charges sont consommées CÔTÉ SERVEUR dans /fight,
        // uniquement sur victoire et seulement si armées → on resynchronise simplement.
        if (srv && srv.boosts) {
          for (const k of BOOST_KEYS) if (srv.boosts[k] !== undefined) boosts[k] = srv.boosts[k];
        }
        // roster SERVER-OWNED : on adopte les creatures renvoyées (XP/niveaux serveur).
        const roster = srv && srv.creatures ? srv.creatures : s.roster;
        return {
          ...s,
          liquid,
          locked,
          totalFights,
          ticketsSilver,
          ticketsGold,
          session,
          boosts,
          roster
        };
      });
      // record-pool / record-airdrop / record-burn supprimés : le serveur route les pools dans POST /fight
      setG(st => ({
        ...st,
        serverFight: null
      }));
      if (fightRequest && fosseRequestRef.current === fightRequest) fosseRequestRef.current = null;
      // L'auto-désarmement à 0 charge se fait CÔTÉ SERVEUR (fight.js), mais /fight ne
      // renvoie que les charges (pas le flag armed) → on relit /boosts/status pour ne
      // pas laisser la pastille Fosse / le switch Boosts affichés "armés" après la
      // consommation de la dernière charge (sinon l'UI reste armée jusqu'au rechargement).
      const addr = gRef.current.wallet;
      if (addr) {
        fetch(`${API_URL}/boosts/status/${addr}`).then(r => r.json()).then(bd => {
          const bm = mapBoostStatus(bd);
          setG(st => ({
            ...st,
            boosts: bm.charges,
            boostsArmed: bm.armed
          }));
        }).catch(() => {});
      }
      // Le réveil des pools retenu pendant le replay part maintenant que le combat
      // est réglé — seulement si une mise a réellement nourri les pools (défaite
      // payante) ; une victoire n'y verse rien, inutile de relire /buyback/status.
      // emetReveil directement : gRef n'a pas encore vu serverFight repasser à null.
      if (reveilDiffere.current) {
        reveilDiffere.current = false;
        if (!win && !free) emetReveil();
      }
      // « 22/150 » se compte en BASE (fight_history, combats payes du jour) : ce combat
      // vient de le faire bouger, donc on relit la cagnotte MAINTENANT au lieu de laisser
      // un chiffre perime a l'ecran jusqu'au prochain cycle de 60 s (components.jsx).
      if (!free) window.FA_POT_REFRESH?.();
      return summary;
    },
    async buyBoost(key) {
      const s = gRef.current;
      if (!s.wallet) return {
        ok: false,
        reason: "Wallet requis"
      };
      const def = D.BOOSTS[key];
      if (s.liquid + s.locked < def.cost) return {
        ok: false,
        reason: I18N.t("INSUFFICIENT", s.liquid + s.locked, def.cost)
      };
      try {
        const resp = await fetch(`${API_URL}/boosts/activate`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            wallet: s.wallet,
            boost_type: key
          })
        });
        const data = await resp.json();
        if (data.status !== "ok") return {
          ok: false,
          reason: data.error || "Erreur serveur"
        };
        const [svResp, bResp] = await Promise.all([fetch(`${API_URL}/save/${s.wallet}`, svOpts()), fetch(`${API_URL}/boosts/status/${s.wallet}`)]);
        if (svResp.ok && bResp.ok) {
          const [{
            save
          }, bd] = await Promise.all([svResp.json(), bResp.json()]);
          applySave(save, s.wallet, s.authToken, n => {
            const bm = mapBoostStatus(bd);
            n.boosts = bm.charges;
            n.boostsArmed = bm.armed;
            return n;
          });
        }
        return {
          ok: true
        };
      } catch (e) {
        return {
          ok: false,
          reason: "Erreur réseau"
        };
      }
    },
    // Arme/désarme un boost — la SEULE porte d'activation (persistée serveur).
    // Actionnable depuis la Fosse comme depuis l'écran Boosts.
    async toggleBoost(key, armed) {
      const s = gRef.current;
      if (!s.wallet || !s.authToken) return {
        ok: false,
        reason: "Wallet requis"
      };
      try {
        const resp = await fetch(`${API_URL}/boosts/toggle`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            wallet: s.wallet,
            boost_type: key,
            armed: !!armed
          })
        });
        const data = await resp.json();
        if (data.status !== "ok") {
          const reason = data.error === "verification_requise" ? I18N.t("BO_NEED_VERIFIED") : data.error === "no_charges" ? I18N.t("BO_NO_CHARGES") : data.error || "Erreur serveur";
          return {
            ok: false,
            reason
          };
        }
        setG(st => ({
          ...st,
          boosts: {
            ...st.boosts,
            [key]: data.charges ?? st.boosts[key]
          },
          boostsArmed: {
            ...st.boostsArmed,
            [key]: data.armed === true
          }
        }));
        return {
          ok: true,
          armed: data.armed === true
        };
      } catch (e) {
        return {
          ok: false,
          reason: "Erreur réseau"
        };
      }
    },
    // Fusion de rareté — TROIS vitesses (décision fondateur 13/10/2026) :
    //   « fa »     : coût en FA (barème D.FORGE.FUSION_COST), 75 % de réussite ;
    //   « or »     : 1 ticket Or, gratuit, 100 % garanti (comme avant) ;
    //   « argent » : tickets Argent, prix progressif par palier, 100 % garanti aussi —
    //                le ticket REMPLACE le coût en FA, aucun FA n'est débité.
    // `true` reste accepté (mode Or) : c'est la signature des appels hérités.
    // Taux, prix et RNG vivent CÔTÉ SERVEUR : le client affiche et demande, il ne tire rien.
    async rarityXp(id, cost, stamp) {
      const s = gRef.current;
      try {
        const resp = await fetch(`${API_URL}/forge/rarity-xp`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            wallet: s.wallet,
            beast_id: id,
            cost,
            stamp
          })
        });
        const data = await resp.json();
        if (!resp.ok || data.status !== "ok" || !data.beast) {
          if (data.error === "rarity_xp_changed") {
            try {
              const sv = await fetch(`${API_URL}/save/${s.wallet}`, svOpts());
              if (sv.ok) {
                const {
                  save
                } = await sv.json();
                applySave(save, s.wallet, s.authToken);
              }
            } catch (_) {}
          }
          return {
            ok: false,
            reason: data.error || "rarity_xp_error"
          };
        }
        setG(st => st.wallet !== s.wallet ? st : {
          ...st,
          liquid: Number(data.arte_liquid),
          locked: Number(data.arte_locked),
          roster: st.roster.map(b => b.id === id ? data.beast : b)
        });
        return {
          ok: true,
          beast: data.beast
        };
      } catch (_) {
        return {
          ok: false,
          reason: "rarity_xp_error"
        };
      }
    },
    async fuse(id1, id2, payment) {
      const s = gRef.current;
      const mode = payment === true || payment === "or" ? "or" : payment === "argent" ? "argent" : "fa";
      const a = s.roster.find(b => b.id === id1),
        b = s.roster.find(b => b.id === id2);
      if (!a || !b) return {
        ok: false,
        reason: I18N.t("FG_PICK2")
      };
      if (a.rarity === "Legendary") return {
        ok: false,
        reason: I18N.t("FG_NOT_FUSABLE")
      };
      if (a.rarity !== b.rarity) return {
        ok: false,
        reason: I18N.t("FG_PICK2")
      };
      const cost = D.FORGE.FUSION_COST[a.rarity];
      if (mode === "or") {
        if (s.ticketsGold < 1) return {
          ok: false,
          reason: I18N.t("FG_ERR_no_gold_ticket")
        };
      } else if (mode === "argent") {
        const need = D.FORGE.FUSION_SILVER_TICKETS[a.rarity];
        if (!need) return {
          ok: false,
          reason: I18N.t("FG_ERR_no_silver_ticket")
        };
        if ((s.ticketsSilver || 0) < need) return {
          ok: false,
          reason: I18N.t("FG_SILVER_SHORT", need, s.ticketsSilver || 0)
        };
      } else {
        if (s.liquid + s.locked < cost) return {
          ok: false,
          reason: I18N.t("INSUFFICIENT", s.liquid + s.locked, cost)
        };
      }
      if (!s.wallet) return {
        ok: false,
        reason: "Wallet requis"
      };
      try {
        const body = {
          wallet: s.wallet,
          primary_id: id1,
          secondary_id: id2
        };
        // `ticket` est la forme employée par le reste du jeu (expéditions) ; le serveur
        // accepte encore `use_gold` pour un client resté en cache.
        if (mode !== "fa") body.ticket = mode;
        const resp = await fetch(`${API_URL}/forge/fusion`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify(body)
        });
        const data = await resp.json();
        if (data.status === "insufficient_balance") return {
          ok: false,
          reason: I18N.t("INSUFFICIENT", s.liquid + s.locked, cost)
        };
        if (data.status === "error") {
          // Le refus de ticket Argent porte le BESOIN et la RÉSERVE : plus utile au joueur
          // que la phrase générique du code (le prix dépend du palier).
          if (data.reason === "no_silver_ticket") return {
            ok: false,
            reason: I18N.t("FG_SILVER_SHORT", data.need || 0, data.have || 0)
          };
          return {
            ok: false,
            reason: I18N.localizeServerError(data.reason || data.error)
          };
        }
        if (data.status !== "success" && data.status !== "fail") return {
          ok: false,
          reason: I18N.localizeServerError(data.error)
        };
        // Tickets Argent consommés : le NOMBRE vient du serveur (silver_spent), jamais d'un
        // recalcul de barème ici. Le ticket Or est repris du /save juste après.
        if (data.silver_spent) setG(st => ({
          ...st,
          ticketsSilver: Math.max(0, (st.ticketsSilver || 0) - data.silver_spent)
        }));
        const sv = await fetch(`${API_URL}/save/${s.wallet}`, svOpts());
        if (sv.ok) {
          const {
            save
          } = await sv.json();
          applySave(save, s.wallet, s.authToken, (n, st) => {
            n.selected = st.selected.filter(x => n.roster.some(r => r.id === x));
            return n;
          });
        }
        return {
          ok: true,
          success: data.status === "success",
          beast: data.beast || null,
          result: {
            rarity: data.new_rarity || a.rarity,
            premium: mode === "or",
            payment: data.payment || mode,
            silverSpent: data.silver_spent || 0
          }
        };
      } catch (e) {
        return {
          ok: false,
          reason: "Erreur réseau"
        };
      }
    },
    // Fusion de RANG — 3 entités de MÊME rang et de MÊME rareté → la carte GARDÉE monte d'un
    // rang SUR PLACE, 100 % de réussite (POST /forge/rank-fuse, décision 13/10/2026, révisée
    // le 21/11/2026 : « on arrête de supprimer l'effort qui a été fait »).
    // La gardée conserve id, niveau, XP, rareté, template, art, nom, talents, relique et core ;
    // seuls le rang et les 5 stats de base bougent. Le tirage reste le sien — plus jamais « le
    // meilleur des trois ». Les DEUX autres sont détruites, leur équipement est rendu.
    // L'avertissement obligatoire est porté par l'ÉCRAN : cette action n'est appelée que
    // depuis la confirmation explicite.
    // `keptId` = la carte qui survit, l'un des trois ids soumis (défaut : la première).
    async rankFuse(beastIds, keptId, payment, expectedCost) {
      const s = gRef.current;
      if (s.forgeRulesV2 || window.FA_LOCAL_CONNECTED) {
        try {
          const res = await fetch(`${API_URL}/forge/rank-fuse`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${s.authToken}`
            },
            body: JSON.stringify({
              wallet: s.wallet,
              beast_ids: beastIds,
              kept_id: keptId,
              payment,
              expected_cost: expectedCost
            })
          });
          const data = await res.json();
          if (!res.ok || data.status !== "ok") return {
            ok: false,
            reason: data.error || data.reason || (data.status === "insufficient_balance" ? "solde_insuffisant" : "rank_recipe_changed")
          };
          const sv = await fetch(`${API_URL}/save/${s.wallet}`, svOpts());
          if (sv.ok) {
            const {
              save
            } = await sv.json();
            applySave(save, s.wallet, s.authToken, (n, st) => {
              n.selected = st.selected.filter(id => n.roster.some(b => b.id === id));
              return n;
            });
          }
          return {
            ok: true,
            beast: data.beast,
            newRank: data.new_rank,
            equipmentDetached: data.equipment_detached || []
          };
        } catch (_) {
          return {
            ok: false,
            reason: "rank_recipe_changed"
          };
        }
      }
      if (!Array.isArray(beastIds) || beastIds.length !== 3 || new Set(beastIds).size !== 3) return {
        ok: false,
        reason: I18N.t("FG_RANK_REQ3")
      };
      const picked = beastIds.map(id => s.roster.find(b => b.id === id));
      if (picked.some(b => !b)) return {
        ok: false,
        reason: I18N.t("FG_ERR_entite_introuvable")
      };
      // Le rang est lu AVEC le même défaut que l'affichage ("C") : des entités antérieures au
      // système de rang n'ont pas de champ `rank`, l'écran les montre en C (art, pastille,
      // coût 5 000 FA) — les comparer en brut refusait la fusion avec un message « rang S :
      // sommet atteint » alors que le joueur n'avait aucune carte S sous les yeux (vécu 05/11).
      const rankOf = b => b && D.RANK_LIST.includes(b.rank) ? b.rank : "C";
      const rank = rankOf(picked[0]);
      if (picked.some(b => rankOf(b) !== rank)) return {
        ok: false,
        reason: I18N.t("FG_RANK_MISMATCH")
      };
      // Même rareté exigée depuis le 21/11/2026 : la gardée conserve la sienne, donc une Épique
      // « payait » pour trois Communes. Défaut « Common », comme le serveur.
      const rarityOf = b => b && typeof b.rarity === "string" && b.rarity ? b.rarity : "Common";
      if (picked.some(b => rarityOf(b) !== rarityOf(picked[0]))) return {
        ok: false,
        reason: I18N.t("FG_RANK_RARITY_MISMATCH")
      };
      const cost = D.FORGE.RANK_FUSE_COST[rank];
      // Deux refus distincts : le vrai sommet (S) et un rang illisible (bug de données).
      if (!cost) return {
        ok: false,
        reason: I18N.t(rank === "S" ? "FG_RANK_MAX" : "FG_RANK_BAD_RANK")
      };
      if (!s.wallet) return {
        ok: false,
        reason: "Wallet requis"
      };
      if (s.liquid + s.locked < cost) return {
        ok: false,
        reason: I18N.t("INSUFFICIENT", s.liquid + s.locked, cost)
      };
      // `kept_id` ne peut désigner qu'une des trois entités soumises (contrat serveur).
      const kept = beastIds.includes(keptId) ? keptId : beastIds[0];
      try {
        const resp = await fetch(`${API_URL}/forge/rank-fuse`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            wallet: s.wallet,
            beast_ids: beastIds,
            kept_id: kept
          })
        });
        const data = await resp.json();
        if (data.status === "insufficient_balance") return {
          ok: false,
          reason: I18N.t("INSUFFICIENT", s.liquid + s.locked, cost)
        };
        // Le code `rarity_mismatch` est PARTAGÉ avec la fusion de rareté (2 → 1) : ici il parle
        // des trois entités, d'où sa propre phrase plutôt que celle de la fusion 2 → 1.
        if (data.reason === "rarity_mismatch") return {
          ok: false,
          reason: I18N.t("FG_RANK_RARITY_MISMATCH")
        };
        if (data.status === "error") return {
          ok: false,
          reason: I18N.localizeServerError(data.reason)
        };
        if (data.status !== "ok") return {
          ok: false,
          reason: I18N.localizeServerError(data.error)
        };
        const sv = await fetch(`${API_URL}/save/${s.wallet}`, svOpts());
        if (sv.ok) {
          const {
            save
          } = await sv.json();
          applySave(save, s.wallet, s.authToken, (n, st) => {
            n.selected = st.selected.filter(x => n.roster.some(r => r.id === x));
            return n;
          });
        }
        return {
          ok: true,
          beast: data.beast,
          keptId: data.kept_id || kept,
          newRank: data.new_rank || null,
          cost: data.cost || cost,
          equipmentDetached: Array.isArray(data.equipment_detached) ? data.equipment_detached : []
        };
      } catch (e) {
        return {
          ok: false,
          reason: "Erreur réseau"
        };
      }
    },
    async specialize(id, from, to, points, token) {
      const s = gRef.current;
      try {
        const res = await fetch(`${API_URL}/forge/specialize`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            wallet: s.wallet,
            beast_id: id,
            from,
            to,
            points,
            token
          })
        });
        const d = await res.json();
        if (!res.ok || d.status !== "ok" || !d.beast) return {
          ok: false,
          reason: d.error || "spec_save_error"
        };
        setG(st => st.wallet !== s.wallet ? st : {
          ...st,
          liquid: Number(d.arte_liquid),
          locked: Number(d.arte_locked),
          roster: st.roster.map(b => b.id === id ? d.beast : b)
        });
        return {
          ok: true,
          beast: d.beast,
          cost: d.cost
        };
      } catch (_) {
        return {
          ok: false,
          reason: "spec_save_error"
        };
      }
    },
    async reroll(id, locks = []) {
      const s = gRef.current;
      const beast = s.roster.find(b => b.id === id);
      if (!beast) return {
        ok: false,
        reason: I18N.t("FG_PICK1")
      };
      if (!s.wallet) return {
        ok: false,
        reason: "Wallet requis"
      };
      try {
        const resp = await fetch(`${API_URL}/forge/reroll`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            wallet: s.wallet,
            beast_id: id,
            locks
          })
        });
        const data = await resp.json();
        if (data.status === "insufficient_balance") return {
          ok: false,
          reason: I18N.t("INSUFFICIENT", s.liquid + s.locked, data.cost || 0)
        };
        if (data.error === "locks_invalide") return {
          ok: false,
          reason: I18N.t("FG_ERR_LOCKS")
        };
        if (data.error === "budget_insuffisant") return {
          ok: false,
          reason: I18N.t("FG_ERR_BUDGET")
        };
        if (data.status !== "ok") return {
          ok: false,
          reason: data.error || "Erreur serveur"
        };
        // Mode pending : rien n'est appliqué ; on resynchronise le solde (débité) et on renvoie l'aperçu.
        const sv = await fetch(`${API_URL}/save/${s.wallet}`, svOpts());
        if (sv.ok) {
          const {
            save
          } = await sv.json();
          applySave(save, s.wallet, s.authToken);
        }
        return {
          ok: true,
          preview: {
            old_stats: data.old_stats,
            new_stats: data.new_stats,
            cost: data.cost,
            next_reroll_cost: data.next_reroll_cost,
            locks: Array.isArray(data.locks) ? data.locks : []
          }
        };
      } catch (e) {
        return {
          ok: false,
          reason: "Erreur réseau"
        };
      }
    },
    async rerollConfirm(id) {
      const s = gRef.current;
      if (!s.wallet) return {
        ok: false,
        reason: "Wallet requis"
      };
      try {
        const resp = await fetch(`${API_URL}/forge/reroll/confirm`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            wallet: s.wallet,
            beast_id: id
          })
        });
        const data = await resp.json();
        if (data.status !== "ok") return {
          ok: false,
          reason: data.error || "Erreur serveur"
        };
        const sv = await fetch(`${API_URL}/save/${s.wallet}`, svOpts());
        if (sv.ok) {
          const {
            save
          } = await sv.json();
          applySave(save, s.wallet, s.authToken);
        }
        return {
          ok: true
        };
      } catch (e) {
        return {
          ok: false,
          reason: "Erreur réseau"
        };
      }
    },
    async rerollDiscard(id) {
      const s = gRef.current;
      if (!s.wallet) return {
        ok: false,
        reason: "Wallet requis"
      };
      try {
        const resp = await fetch(`${API_URL}/forge/reroll/discard`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            wallet: s.wallet,
            beast_id: id
          })
        });
        const data = await resp.json();
        if (data.status !== "ok") return {
          ok: false,
          reason: data.error || "Erreur serveur"
        };
        const sv = await fetch(`${API_URL}/save/${s.wallet}`, svOpts());
        if (sv.ok) {
          const {
            save
          } = await sv.json();
          applySave(save, s.wallet, s.authToken);
        }
        return {
          ok: true,
          refunded: data.refunded
        };
      } catch (e) {
        return {
          ok: false,
          reason: "Erreur réseau"
        };
      }
    },
    async summon() {
      const s = gRef.current;
      if (!s.wallet) return {
        ok: false,
        reason: "Wallet requis"
      };
      const cost = D.ECON.MINT_COST;
      if (s.liquid + s.locked < cost) return {
        ok: false,
        reason: I18N.t("INSUFFICIENT", s.liquid + s.locked, cost)
      };
      try {
        const resp = await fetch(`${API_URL}/forge/summon`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            wallet: s.wallet
          })
        });
        const data = await resp.json();
        if (data.status === "insufficient_balance") return {
          ok: false,
          reason: I18N.t("INSUFFICIENT", s.liquid + s.locked, cost)
        };
        if (data.status !== "ok") return {
          ok: false,
          reason: data.error || "Erreur serveur"
        };
        const sv = await fetch(`${API_URL}/save/${s.wallet}`, svOpts());
        if (sv.ok) {
          const {
            save
          } = await sv.json();
          applySave(save, s.wallet, s.authToken);
        }
        return {
          ok: true,
          beast: data.beast
        };
      } catch (e) {
        return {
          ok: false,
          reason: "Erreur réseau"
        };
      }
    },
    relicSummon() {
      return buyEquipmentSummon("relic", D.ECON.RELIC_SUMMON_COST);
    },
    async relicEquip(beastId, relicId) {
      const s = gRef.current;
      if (!s.wallet || !s.authToken) return {
        ok: false,
        reason: "Wallet requis"
      };
      try {
        const resp = await fetch(`${API_URL}/forge/relic-equip`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            wallet: s.wallet,
            beast_id: beastId,
            relic_id: relicId
          })
        });
        const data = await resp.json();
        if (data.status !== "ok") return {
          ok: false,
          reason: data.error || "Erreur serveur"
        };
        if (Array.isArray(data.creatures)) setG(st => ({
          ...st,
          roster: data.creatures
        }));
        return {
          ok: true
        };
      } catch (e) {
        return {
          ok: false,
          reason: "Erreur réseau"
        };
      }
    },
    coreSummon() {
      return buyEquipmentSummon("core", D.ECON.CORE_SUMMON_COST);
    },
    // Fusion d'équipement : 3 reliques de même rareté → 1 relique de rareté
    // supérieure (succès 100 %, type aléatoire). Le serveur valide tout ; ici on
    // traduit ses codes d'erreur et on resynchronise la save (solde + inventaire).
    async relicFuse(relicIds) {
      const s = gRef.current;
      const first = (s.equipment || []).find(e => e.id === (relicIds || [])[0]);
      const cost = first ? D.RELIC_FUSE_COSTS[first.rarity] || 0 : 0;
      return buyEquipmentSummon("relic", cost, {
        route: "relic-fuse",
        body: {
          relic_ids: relicIds || []
        }
      });
    },
    relicUpgrade(id, rarity, cost, donorId) {
      return buyEquipmentSummon("relic", cost, {
        route: "relic-upgrade",
        body: {
          relic_id: id,
          donor_id: donorId,
          expected_rarity: rarity,
          expected_cost: cost
        }
      });
    },
    coreUpgrade(id, rarity, cost, donorId) {
      return buyEquipmentSummon("core", cost, {
        route: "core-upgrade",
        body: {
          core_id: id,
          donor_id: donorId,
          expected_rarity: rarity,
          expected_cost: cost
        }
      });
    },
    // Fusion d'équipement des CORES : 3 cores de même rareté → 1 core de rareté
    // supérieure (succès 100 %, core aléatoire). Mêmes barèmes que les reliques.
    // Le serveur valide tout ; ici on traduit ses codes d'erreur et on resync la save.
    async coreFuse(coreIds) {
      const s = gRef.current;
      if (!s.wallet || !s.authToken) return {
        ok: false,
        reason: "Wallet requis"
      };
      const first = (s.equipment || []).find(e => e.id === (coreIds || [])[0]);
      const cost = first ? D.CORE_FUSE_COSTS[first.rarity] || 0 : 0;
      if (s.liquid + s.locked < cost) return {
        ok: false,
        reason: I18N.t("INSUFFICIENT", s.liquid + s.locked, cost)
      };
      try {
        const resp = await fetch(`${API_URL}/forge/core-fuse`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            wallet: s.wallet,
            core_ids: coreIds
          })
        });
        const data = await resp.json();
        if (data.status === "insufficient_balance") return {
          ok: false,
          reason: I18N.t("INSUFFICIENT", s.liquid + s.locked, data.cost || cost)
        };
        if (data.status !== "ok") return {
          ok: false,
          reason: window.FA_FORGE_UI.equipForgeErrText(data.error)
        };
        const sv = await fetch(`${API_URL}/save/${s.wallet}`, svOpts());
        if (sv.ok) {
          const {
            save
          } = await sv.json();
          applySave(save, s.wallet, s.authToken);
        }
        return {
          ok: true,
          core: data.core
        };
      } catch (e) {
        return {
          ok: false,
          reason: "Erreur réseau"
        };
      }
    },
    // Recyclage (ex-désenchantement) : détruit une relique OU un core et crédite des
    // FRAGMENTS — plus aucun FA. Décision fondateur 2026-11-15 : créditer de l'argent pour un
    // objet vidait le marché (0 annonce active) et tuait la progression par fusion. Le coût de
    // l'opération, c'est l'objet ; le seul mouvement d'argent reste la vente au marché.
    async equipDisenchant(itemId) {
      const s = gRef.current;
      if (!s.wallet || !s.authToken) return {
        ok: false,
        reason: "Wallet requis"
      };
      if (equipSummonRef.current && equipSessionMatches(equipSummonRef.current)) {
        return {
          ok: false,
          reason: I18N.t("FG_EQUIP_SYNC_BUSY")
        };
      }
      const pending = {
        wallet: s.wallet,
        authToken: s.authToken,
        phase: "buy",
        withFragments: true
      };
      updateEquipSummon(pending);
      try {
        const resp = await fetch(`${API_URL}/forge/equip-disenchant`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            wallet: s.wallet,
            item_id: itemId
          })
        });
        const data = await resp.json();
        if (!equipSessionMatches(pending) || equipSummonRef.current !== pending) return {
          ok: false,
          cancelled: true
        };
        if (data.status !== "ok") return {
          ok: false,
          reason: window.FA_FORGE_UI.equipForgeErrText(data.error)
        };
        const syncing = {
          ...pending,
          phase: "sync"
        };
        updateEquipSummon(syncing);
        void syncEquipSummon(syncing);
        // Valeur en FA : toujours 0 depuis le 15/11. On garde le champ pour les appelants
        // existants, et on remonte les fragments pour que l'écran puisse les annoncer.
        return {
          ok: true,
          value: 0,
          fragments: data.fragments || 0,
          rank: data.rank || null
        };
      } catch (e) {
        return {
          ok: false,
          reason: "Erreur réseau"
        };
      } finally {
        if (equipSummonRef.current === pending) updateEquipSummon(null);
      }
    },
    async coreEquip(beastId, coreId) {
      const s = gRef.current;
      if (!s.wallet || !s.authToken) return {
        ok: false,
        reason: "Wallet requis"
      };
      try {
        const resp = await fetch(`${API_URL}/forge/core-equip`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            wallet: s.wallet,
            beast_id: beastId,
            core_id: coreId
          })
        });
        const data = await resp.json();
        if (data.status !== "ok") return {
          ok: false,
          reason: data.error || "Erreur serveur"
        };
        if (Array.isArray(data.creatures)) setG(st => ({
          ...st,
          roster: data.creatures
        }));
        return {
          ok: true
        };
      } catch (e) {
        return {
          ok: false,
          reason: "Erreur réseau"
        };
      }
    },
    // ---- Expéditions (idle) — le serveur fait foi, résolution au claim ----
    // Rafraîchit l'état local (actives + fragments + plafond FA). Silencieux en
    // échec : la pastille et l'écran vivent sur le dernier état connu.
    async expeditionsState() {
      const s = gRef.current;
      if (!s.authToken) return {
        ok: false
      };
      try {
        const resp = await fetch(`${API_URL}/expeditions/state`, {
          headers: {
            "Authorization": `Bearer ${s.authToken}`
          }
        });
        if (!resp.ok) return {
          ok: false
        };
        const data = await resp.json();
        if (!data.ok) return {
          ok: false
        };
        // Réponse arrivée APRÈS une déconnexion ou un changement de compte : ne
        // pas repeupler l'état avec les expéditions de l'ancien compte (pastille
        // fantôme) — le jeton doit être CELUI qui a signé la requête.
        if (gRef.current.authToken !== s.authToken) return {
          ok: false
        };
        setG(st => ({
          ...st,
          expeditions: Array.isArray(data.expeditions) ? data.expeditions : [],
          expFragments: data.fragments || {
            C: 0,
            B: 0,
            A: 0,
            S: 0
          },
          expCoreFragments: data.core_fragments || {
            C: 0,
            B: 0,
            A: 0,
            S: 0
          },
          expFragmentRewardPercent: data.fragment_reward_percent ?? 100,
          expFaWeek: data.fa_week || null,
          expDust: window.FA_EXPEDITIONS_UI.readDustState(data),
          expNowOffset: (data.now || Date.now()) - Date.now(),
          expExhausted: Array.isArray(data.exhausted) ? data.exhausted : []
        }));
        return {
          ok: true
        };
      } catch (e) {
        return {
          ok: false
        };
      }
    },
    async expeditionsStart({
      destination,
      beast_ids,
      mode,
      duration_s,
      ticket
    }) {
      const s = gRef.current;
      if (!s.wallet || !s.authToken) return {
        ok: false,
        reason: "auth"
      };
      try {
        const resp = await fetch(`${API_URL}/expeditions/start`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            destination,
            beast_ids,
            mode,
            duration_s,
            ticket: ticket || null
          })
        });
        if (resp.status === 401) {
          const re = await actions.authenticate(gRef.current.wallet);
          if (!re) {
            toast(I18N.t("AUTH_EXPIRED"), "bad");
            return {
              ok: false,
              reason: "auth"
            };
          }
          return {
            ok: false,
            reason: "retry"
          };
        }
        const data = await resp.json();
        if (!data.ok) return {
          ok: false,
          reason: data.error || "generic"
        };
        // La réponse contient l'expédition complète : fusion locale, pas de GET
        // bloquant derrière le bouton LANCER (fragments/plafond inchangés au start).
        // Même garde d'identité de jeton que expeditionsState. Le ticket est déjà
        // débité côté serveur au /start : décrément local, comme l'entrée Fosse.
        if (gRef.current.authToken === s.authToken) {
          setG(st => ({
            ...st,
            expeditions: [...(st.expeditions || []), data.expedition],
            ticketsGold: ticket === "or" ? Math.max(0, (st.ticketsGold || 0) - 1) : st.ticketsGold,
            ticketsSilver: ticket === "argent" ? Math.max(0, (st.ticketsSilver || 0) - 1) : st.ticketsSilver
          }));
        }
        return {
          ok: true,
          expedition: data.expedition
        };
      } catch (e) {
        return {
          ok: false,
          reason: "generic"
        };
      }
    },
    // Le claim crédite XP / FA verrouillés / tickets / fragments côté serveur →
    // re-fetch /save complet en plus de l'état expéditions. Le rafraîchissement
    // est POST-succès : s'il échoue (réseau mobile), le claim reste un succès —
    // sinon un butin déjà crédité s'afficherait « Erreur serveur ».
    async expeditionsClaim(id) {
      const s = gRef.current;
      if (!s.wallet || !s.authToken) return {
        ok: false,
        reason: "auth"
      };
      try {
        const resp = await fetch(`${API_URL}/expeditions/claim`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            id
          })
        });
        if (resp.status === 401) {
          const re = await actions.authenticate(gRef.current.wallet);
          if (!re) {
            toast(I18N.t("AUTH_EXPIRED"), "bad");
            return {
              ok: false,
              reason: "auth"
            };
          }
          return {
            ok: false,
            reason: "retry"
          };
        }
        const data = await resp.json();
        if (!data.ok) return {
          ok: false,
          reason: data.error || "generic"
        };
        // Fusion locale IMMÉDIATE : la ligne réclamée disparaît même si le
        // rafraîchissement ci-dessous échoue (sinon carte « prête » fantôme
        // → second claim → deja_reclame).
        if (gRef.current.authToken === s.authToken) {
          setG(st => ({
            ...st,
            expeditions: (st.expeditions || []).filter(e => e.id !== id),
            expDust: window.FA_EXPEDITIONS_UI.updateDustWeek(st.expDust, data.dust_week)
          }));
        }
        try {
          // Les deux GET sont indépendants : en parallèle (latence mobile ÷ 2).
          const [sv] = await Promise.all([fetch(`${API_URL}/save/${s.wallet}`, svOpts()), actions.expeditionsState()]);
          // Garde d'identité (applySave) : une /save de l'ancien compte arrivée
          // après un changement ne doit pas réécrire toute la session.
          if (sv.ok) {
            const {
              save
            } = await sv.json();
            applySave(save, s.wallet, s.authToken);
          }
        } catch (e2) {/* rafraîchissement raté ≠ claim raté */}
        return {
          ok: true,
          success: data.success,
          rewards: data.rewards,
          fa_week: data.fa_week,
          level_events: data.level_events
        };
      } catch (e) {
        return {
          ok: false,
          reason: "generic"
        };
      }
    },
    async expeditionsRecall(id) {
      const s = gRef.current;
      if (!s.authToken) return {
        ok: false,
        reason: "auth"
      };
      try {
        const resp = await fetch(`${API_URL}/expeditions/recall`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            id
          })
        });
        if (resp.status === 401) {
          const re = await actions.authenticate(gRef.current.wallet);
          if (!re) {
            toast(I18N.t("AUTH_EXPIRED"), "bad");
            return {
              ok: false,
              reason: "auth"
            };
          }
          return {
            ok: false,
            reason: "retry"
          };
        }
        const data = await resp.json();
        if (!data.ok) return {
          ok: false,
          reason: data.error || "generic"
        };
        // Fusion locale : la ligne rappelée disparaît, aucun GET bloquant.
        // Même garde d'identité de jeton que expeditionsState. Le serveur
        // rembourse le ticket payé au lancement : re-crédit local du compteur.
        if (gRef.current.authToken === s.authToken) {
          const refund = data.ticket_refunded;
          setG(st => ({
            ...st,
            expeditions: (st.expeditions || []).filter(e => e.id !== id),
            ticketsGold: refund === "or" ? (st.ticketsGold || 0) + 1 : st.ticketsGold,
            ticketsSilver: refund === "argent" ? (st.ticketsSilver || 0) + 1 : st.ticketsSilver
          }));
        }
        return {
          ok: true
        };
      } catch (e) {
        return {
          ok: false,
          reason: "generic"
        };
      }
    },
    // Fragments → relique : l'equipment change côté serveur → re-fetch /save.
    // Même règle que le claim : le rafraîchissement post-succès ne requalifie
    // jamais un craft réussi (fragments déjà consommés, relique déjà créée).
    async expeditionsCraftRelic(rank) {
      const s = gRef.current;
      if (!s.wallet || !s.authToken) return {
        ok: false,
        reason: "auth"
      };
      try {
        const resp = await fetch(`${API_URL}/expeditions/craft-relic`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            rank
          })
        });
        if (resp.status === 401) {
          const re = await actions.authenticate(gRef.current.wallet);
          if (!re) {
            toast(I18N.t("AUTH_EXPIRED"), "bad");
            return {
              ok: false,
              reason: "auth"
            };
          }
          return {
            ok: false,
            reason: "retry"
          };
        }
        const data = await resp.json();
        if (!data.ok) return {
          ok: false,
          reason: data.error || "generic"
        };
        try {
          const [sv] = await Promise.all([fetch(`${API_URL}/save/${s.wallet}`, svOpts()), actions.expeditionsState()]);
          // Même garde d'identité (applySave) que le claim.
          if (sv.ok) {
            const {
              save
            } = await sv.json();
            applySave(save, s.wallet, s.authToken);
          }
        } catch (e2) {/* rafraîchissement raté ≠ craft raté */}
        return {
          ok: true,
          relic: data.relic,
          fragments_left: data.fragments_left
        };
      } catch (e) {
        return {
          ok: false,
          reason: "generic"
        };
      }
    },
    // Fragments de core → core : miroir exact de expeditionsCraftRelic
    // (rang du fragment = rareté du core, route /expeditions/craft-core).
    async expeditionsCraftCore(rank) {
      const s = gRef.current;
      if (!s.wallet || !s.authToken) return {
        ok: false,
        reason: "auth"
      };
      try {
        const resp = await fetch(`${API_URL}/expeditions/craft-core`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            rank
          })
        });
        if (resp.status === 401) {
          const re = await actions.authenticate(gRef.current.wallet);
          if (!re) {
            toast(I18N.t("AUTH_EXPIRED"), "bad");
            return {
              ok: false,
              reason: "auth"
            };
          }
          return {
            ok: false,
            reason: "retry"
          };
        }
        const data = await resp.json();
        if (!data.ok) return {
          ok: false,
          reason: data.error || "generic"
        };
        try {
          const [sv] = await Promise.all([fetch(`${API_URL}/save/${s.wallet}`, svOpts()), actions.expeditionsState()]);
          // Même garde d'identité (applySave) que le claim.
          if (sv.ok) {
            const {
              save
            } = await sv.json();
            applySave(save, s.wallet, s.authToken);
          }
        } catch (e2) {/* rafraîchissement raté ≠ craft raté */}
        return {
          ok: true,
          core: data.core,
          core_fragments_left: data.core_fragments_left
        };
      } catch (e) {
        return {
          ok: false,
          reason: "generic"
        };
      }
    },
    // Talents : choix / respec d'un talent de palier. Le serveur renvoie creatures
    // directement ; un respec payant change aussi le solde → re-fetch /save complet.
    async chooseTalent(beastId, tier, talentId) {
      const s = gRef.current;
      if (!s.wallet || !s.authToken) return {
        ok: false,
        reason: "Wallet requis"
      };
      try {
        const resp = await fetch(`${API_URL}/talents/choose`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            beast_id: beastId,
            tier: tier | 0,
            talent_id: talentId
          })
        });
        const data = await resp.json();
        if (data.status !== "ok") {
          const map = {
            palier_verrouille: "TAL_ERR_LOCKED",
            deja_choisi: "TAL_ERR_ALREADY",
            solde_insuffisant: "TAL_ERR_BALANCE"
          };
          return {
            ok: false,
            reason: map[data.error] ? I18N.t(map[data.error]) : "Erreur serveur"
          };
        }
        if (Array.isArray(data.creatures)) setG(st => ({
          ...st,
          roster: data.creatures
        }));
        if (data.cost > 0) {
          // Resync best-effort : le choix est déjà commité serveur — un échec ici
          // ne doit pas se présenter comme un échec du pick (solde resynchronisé plus tard).
          try {
            const sv = await fetch(`${API_URL}/save/${s.wallet}`, svOpts());
            if (sv.ok) {
              const {
                save
              } = await sv.json();
              applySave(save, s.wallet, s.authToken);
            }
          } catch (e) {/* solde momentanément non resynchronisé */}
        }
        return {
          ok: true,
          cost: data.cost
        };
      } catch (e) {
        return {
          ok: false,
          reason: "Erreur réseau"
        };
      }
    },
    async callChat(messages) {
      const s = gRef.current;
      if (!s.wallet || !s.authToken) return {
        ok: false,
        reason: "Wallet requis"
      };
      const last20 = messages.slice(-20).filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string");
      try {
        const resp = await fetch(`${API_URL}/chat`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            messages: last20,
            ...(s.lang ? {
              lang: s.lang
            } : {})
          })
        });
        if (resp.status === 429) return {
          ok: false,
          rateLimited: true
        };
        const data = await resp.json();
        if (!resp.ok) return {
          ok: false,
          reason: data.error || "Erreur serveur"
        };
        return {
          ok: true,
          reply: data.reply
        };
      } catch (e) {
        return {
          ok: false,
          reason: "Erreur réseau"
        };
      }
    },
    async fetchRoomMessages(afterId) {
      try {
        const q = afterId !== undefined && afterId !== null ? `?after=${afterId}` : "";
        const resp = await fetch(`${API_URL}/chat-room/messages${q}`);
        if (!resp.ok) return {
          ok: false,
          messages: []
        };
        const data = await resp.json();
        return {
          ok: true,
          messages: data.messages || []
        };
      } catch (e) {
        return {
          ok: false,
          messages: []
        };
      }
    },
    async fetchLeaderboard(board) {
      const s = gRef.current;
      try {
        const q = `board=${encodeURIComponent(board)}` + (s.wallet ? `&wallet=${encodeURIComponent(s.wallet)}` : "");
        const resp = await fetch(`${API_URL}/leaderboard?${q}`);
        if (!resp.ok) return {
          ok: false
        };
        const data = await resp.json();
        return {
          ok: true,
          top: data.top || [],
          you: data.you || null
        };
      } catch (e) {
        return {
          ok: false
        };
      }
    },
    // --- Liquidity Guardian ---
    // Re-vérifie la position LP InSwap du joueur (POST /lp/refresh, Bearer).
    // Le serveur monte ET descend le palier, et pose/retire NOS titres. On adopte
    // {fa, lp_tier} tout de suite (badge sans reload), puis on re-lit /save pour
    // resynchroniser le titre affiché (display_name/player_title) — même geste
    // que setTitle.
    async refreshLp() {
      const s = gRef.current;
      if (!s.wallet || !s.authToken) return {
        ok: false,
        reason: "auth"
      };
      try {
        const resp = await fetch(`${API_URL}/lp/refresh`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            wallet: s.wallet
          })
        });
        if (resp.status === 401) {
          const re = await actions.authenticate(gRef.current.wallet);
          if (!re) {
            toast(I18N.t("AUTH_EXPIRED"), "bad");
            return {
              ok: false,
              reason: "auth"
            };
          }
          return {
            ok: false,
            reason: "retry"
          };
        }
        if (!resp.ok) return {
          ok: false,
          reason: `Erreur ${resp.status}`
        };
        const data = await resp.json();
        if (data.status !== "ok") return {
          ok: false,
          reason: data.error || "Erreur serveur"
        };
        setG(st => ({
          ...st,
          lpTier: data.lp_tier || null,
          lpFa: data.fa ?? null
        }));
        const sv = await fetch(`${API_URL}/save/${s.wallet}`, svOpts());
        if (sv.ok) {
          const {
            save
          } = await sv.json();
          applySave(save, s.wallet, s.authToken);
        }
        return {
          ok: true,
          fa: data.fa ?? null,
          lp_tier: data.lp_tier || null
        };
      } catch (e) {
        return {
          ok: false,
          reason: "network"
        };
      }
    },
    // Classement public des fournisseurs de liquidité (GET /lp/leaderboard).
    // 503 = InSwap injoignable : distingué d'une vraie erreur pour afficher un
    // message honnête plutôt qu'un classement faussement vide.
    async fetchLpLeaderboard() {
      try {
        const resp = await fetch(`${API_URL}/lp/leaderboard`);
        if (resp.status === 503) return {
          ok: false,
          unavailable: true
        };
        if (!resp.ok) return {
          ok: false
        };
        const data = await resp.json();
        return {
          ok: true,
          holders: data.holders || []
        };
      } catch (e) {
        return {
          ok: false
        };
      }
    },
    async fetchQuests() {
      const s = gRef.current;
      if (!s.wallet) return {
        ok: false
      };
      try {
        const resp = await fetch(`${API_URL}/quests/${encodeURIComponent(s.wallet)}`);
        if (!resp.ok) return {
          ok: false
        };
        const data = await resp.json();
        return {
          ok: true,
          data
        };
      } catch (e) {
        return {
          ok: false
        };
      }
    },
    async claimQuest(questId, period) {
      const s = gRef.current;
      if (!s.authToken) return {
        ok: false,
        reason: "auth"
      };
      try {
        const resp = await fetch(`${API_URL}/quests/claim`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            quest_id: questId,
            ...(period ? {
              period
            } : {})
          })
        });
        if (resp.status === 401) {
          const re = await actions.authenticate(gRef.current.wallet);
          if (!re) {
            toast(I18N.t("AUTH_EXPIRED"), "bad");
            return {
              ok: false,
              reason: "auth"
            };
          }
          return {
            ok: false,
            reason: "retry"
          };
        }
        if (!resp.ok) {
          const err = await resp.json().catch(() => ({}));
          return {
            ok: false,
            reason: err.error || `Erreur ${resp.status}`
          };
        }
        const data = await resp.json();
        setG(st => ({
          ...st,
          locked: Number(data.new_locked ?? st.locked)
        }));
        return {
          ok: true,
          data
        };
      } catch (e) {
        return {
          ok: false,
          reason: "network"
        };
      }
    },
    // --- Quiz éducatif ---
    // Tire la prochaine question. Lecture seule : le serveur n'écrit rien ici et
    // ne renvoie jamais la bonne réponse — seulement l'énoncé et les trois choix.
    async fetchAcademyModules() {
      try {
        const lang = encodeURIComponent(I18N.getLang() || "FR");
        const resp = await fetch(`${API_URL}/academy/modules?lang=${lang}`);
        if (!resp.ok) return {
          ok: false,
          status: resp.status
        };
        return {
          ok: true,
          data: await resp.json()
        };
      } catch (e) {
        return {
          ok: false
        };
      }
    },
    async fetchAcademyModule(id) {
      const s = gRef.current;
      try {
        const lang = encodeURIComponent(I18N.getLang() || "FR");
        const wallet = s.wallet ? `&wallet=${encodeURIComponent(s.wallet)}` : "";
        const resp = await fetch(`${API_URL}/academy/module/${encodeURIComponent(id)}?lang=${lang}${wallet}`);
        if (!resp.ok) return {
          ok: false,
          status: resp.status
        };
        return {
          ok: true,
          data: await resp.json()
        };
      } catch (e) {
        return {
          ok: false
        };
      }
    },
    async fetchQuizQuestion(module) {
      const s = gRef.current;
      if (!s.wallet) return {
        ok: false
      };
      try {
        const lang = encodeURIComponent(I18N.getLang() || "FR");
        const scope = module ? `&module=${encodeURIComponent(module)}` : "";
        const resp = await fetch(`${API_URL}/quiz/next/${encodeURIComponent(s.wallet)}?lang=${lang}${scope}`);
        if (!resp.ok) return {
          ok: false
        };
        return {
          ok: true,
          data: await resp.json()
        };
      } catch (e) {
        return {
          ok: false
        };
      }
    },
    // Porte au bandeau un gain que le serveur a déjà crédité, au moment où le joueur
    // décide de le garder (clic « Garder », expiration du décompte, ou don refusé).
    // N'écrit rien côté serveur : POST /save n'a pas le droit d'y toucher, les soldes
    // y sont SERVER-OWNED — c'est bien une remise à niveau de l'affichage, pas un don
    // de FA que le client s'accorderait.
    creditQuizGain(montant) {
      const m = Number(montant) || 0;
      if (m > 0) setG(st => ({
        ...st,
        locked: (st.locked || 0) + m
      }));
    },
    // Répond. La destination ne se choisit pas ici : le serveur crédite toujours
    // le joueur d'abord (il ne peut pas décider avant de savoir s'il a juste), et
    // c'est donateQuiz qui convertit ensuite ce gain en don.
    // L'AFFICHAGE, lui, ne suit PAS ce calendrier : montrer +10 au chip verrouillé
    // avant le choix puis −10 dès que le joueur offre faisait de « garder » un
    // acquis déjà en poche et de « offrir » une reprise — le joueur voyait ses FA
    // aller chez lui ET dans la poule. Le solde ne bouge donc qu'au choix, via
    // creditQuizGain, et seulement si le gain lui reste.
    async answerQuiz(questionId, choice, examModule) {
      const s = gRef.current;
      if (!s.authToken) return {
        ok: false,
        reason: "auth"
      };
      try {
        const lang = encodeURIComponent(I18N.getLang() || "FR");
        const resp = await fetch(`${API_URL}/quiz/answer?lang=${lang}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            question_id: questionId,
            choice,
            exam_module: examModule
          })
        });
        if (resp.status === 401) {
          const re = await actions.authenticate(gRef.current.wallet);
          if (!re) {
            toast(I18N.t("AUTH_EXPIRED"), "bad");
            return {
              ok: false,
              reason: "auth"
            };
          }
          return {
            ok: false,
            reason: "retry"
          };
        }
        if (resp.status === 429) {
          const attente = Number(resp.headers.get("Retry-After"));
          return {
            ok: false,
            reason: "rate",
            retry_after: attente > 0 ? attente : 20
          };
        }
        if (!resp.ok) {
          const err = await resp.json().catch(() => ({}));
          return {
            ok: false,
            reason: err.error || `Erreur ${resp.status}`
          };
        }
        return {
          ok: true,
          data: await resp.json()
        };
      } catch (e) {
        return {
          ok: false,
          reason: "network"
        };
      }
    },
    // Convertit le gain déjà crédité en don au pool de rachat (fenêtre de 60 s
    // côté serveur). Aucun solde ne bouge à l'écran : les 10 FA n'y ont jamais été
    // portés (cf. answerQuiz), et les afficher pour les retirer aussitôt était
    // précisément ce qui donnait au joueur l'impression d'un double flux.
    async donateQuiz(questionId) {
      const s = gRef.current;
      if (!s.authToken) return {
        ok: false,
        reason: "auth"
      };
      try {
        const resp = await fetch(`${API_URL}/quiz/donate`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            question_id: questionId
          })
        });
        if (resp.status === 401) {
          const re = await actions.authenticate(gRef.current.wallet);
          if (!re) {
            toast(I18N.t("AUTH_EXPIRED"), "bad");
            return {
              ok: false,
              reason: "auth"
            };
          }
          return {
            ok: false,
            reason: "retry"
          };
        }
        if (!resp.ok) {
          const err = await resp.json().catch(() => ({}));
          return {
            ok: false,
            reason: err.error || `Erreur ${resp.status}`
          };
        }
        return {
          ok: true,
          data: await resp.json()
        };
      } catch (e) {
        // La requête est partie sans que la réponse revienne : impossible de savoir
        // si le don a été commis. Plutôt que de parier (créditer = risquer d'afficher
        // des FA déjà offerts ; ne rien faire = risquer d'en cacher au joueur), on
        // relit le solde qui fait foi. Best-effort : si le réseau est vraiment coupé
        // cette lecture échoue aussi, et le prochain chargement remettra tout d'aplomb.
        try {
          const sv = await fetch(`${API_URL}/save/${s.wallet}`, svOpts());
          if (sv.ok) {
            const {
              save
            } = await sv.json();
            if (save && save.arte_locked != null) {
              setG(st => ({
                ...st,
                locked: Number(save.arte_locked)
              }));
            }
          }
        } catch (e2) {/* solde momentanément non resynchronisé */}
        return {
          ok: false,
          reason: "network"
        };
      }
    },
    // Bandeau public : aucune authentification, réponse déjà cachée 30 s côté serveur.
    async fetchQuizTicker() {
      try {
        const resp = await fetch(`${API_URL}/quiz/ticker`);
        if (!resp.ok) return {
          ok: false
        };
        return {
          ok: true,
          data: await resp.json()
        };
      } catch (e) {
        return {
          ok: false
        };
      }
    },
    // Fiche de prestige : deux compteurs (savoir, contribution) et leurs titres.
    async fetchQuizProfile() {
      const s = gRef.current;
      if (!s.wallet) return {
        ok: false
      };
      try {
        const resp = await fetch(`${API_URL}/quiz/profile/${encodeURIComponent(s.wallet)}`);
        if (!resp.ok) return {
          ok: false
        };
        return {
          ok: true,
          data: await resp.json()
        };
      } catch (e) {
        return {
          ok: false
        };
      }
    },
    // --- Parcours de découverte ---
    // État du parcours. Le serveur recompte la progression à chaque appel : le
    // client n'en garde aucune trace et n'en calcule jamais. `eligible: false`
    // (compte venu avec UniSat) est une réponse normale, pas une erreur.
    async discoveryState() {
      const s = gRef.current;
      if (!s.authToken) return {
        ok: false
      };
      try {
        const r = await fetch(`${API_URL}/discovery/state`, {
          headers: {
            "Authorization": `Bearer ${s.authToken}`
          }
        });
        if (!r.ok) return {
          ok: false
        };
        return {
          ok: true,
          data: await r.json()
        };
      } catch (e) {
        return {
          ok: false
        };
      }
    },
    // --- Guide de la première session ---
    // Les six étapes de « Tes premiers pas », pour TOUT compte : le serveur les
    // recompte depuis l'historique réel (combats, Tour, Arène, campagne, niveau).
    // `rewarded` = le compte est éligible au parcours RÉCOMPENSÉ (claims).
    // Avant, les comptes non éligibles étaient guidés par des drapeaux
    // localStorage : dans un navigateur neuf (le navigateur intégré d'UniSat),
    // la Tour et l'Arène y apparaissaient « à faire » alors qu'elles étaient
    // faites — le jeu semblait « pas à jour ».
    async guideState() {
      const s = gRef.current;
      if (!s.authToken) return {
        ok: false
      };
      try {
        const r = await fetch(`${API_URL}/guide/state`, {
          headers: {
            "Authorization": `Bearer ${s.authToken}`
          }
        });
        if (!r.ok) return {
          ok: false
        };
        return {
          ok: true,
          data: await r.json()
        };
      } catch (e) {
        return {
          ok: false
        };
      }
    },
    // --- État d'interface du COMPTE (ui_state) ---
    // Fusion côté serveur, jamais un remplacement : un appareil ne peut pas
    // effacer ce qu'un autre a retenu (badge de chat lu sur le téléphone, guide
    // masqué sur l'ordinateur). Optimiste : l'état local suit tout de suite, et
    // un échec réseau n'empêche jamais de jouer — le repli localStorage garde le
    // même effet sur cet appareil jusqu'à la prochaine ouverture.
    async pushUiState(patch) {
      const s = gRef.current;
      if (!patch || typeof patch !== "object") return {
        ok: false
      };
      setG(st => {
        const cur = st.uiState && typeof st.uiState === "object" ? st.uiState : {};
        const next = {
          ...cur
        };
        if (typeof patch.tutorial_seen === "boolean") next.tutorial_seen = cur.tutorial_seen === true || patch.tutorial_seen;
        // Même OR que tutorial_seen : lire les règles de l'Arène une fois suffit, et un
        // appareil en retard ne doit pas les rouvrir sur le compte.
        if (typeof patch.arene_help_seen === "boolean") next.arene_help_seen = cur.arene_help_seen === true || patch.arene_help_seen;
        if (typeof patch.guide_hidden === "boolean") next.guide_hidden = patch.guide_hidden;
        if (patch.room_seen_id != null) next.room_seen_id = Math.max(Number(cur.room_seen_id) || 0, Number(patch.room_seen_id) || 0);
        // Curseur du salon en `seq` (pièce commune). Clé distincte de
        // `room_seen_id`, qui a reçu des `id` de table avant la fusion : ces
        // numéros n'ont aucun rapport avec les `seq`, et la fusion serveur étant
        // un MAX, une valeur d'id y restait à jamais — la pastille ne se rallumait
        // plus pour les messages arrivés jeu fermé.
        if (patch.room_seen_seq != null) next.room_seen_seq = Math.max(Number(cur.room_seen_seq) || 0, Number(patch.room_seen_seq) || 0);
        if (Array.isArray(patch.guide_tabs)) next.guide_tabs = Array.from(new Set([...(cur.guide_tabs || []), ...patch.guide_tabs]));
        if (Array.isArray(patch.room_muted)) next.room_muted = patch.room_muted.slice();
        return {
          ...st,
          uiState: next
        };
      });
      if (!s.authToken) return {
        ok: false
      };
      try {
        const r = await fetch(`${API_URL}/ui-state`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            patch
          })
        });
        if (!r.ok) return {
          ok: false
        };
        const d = await r.json();
        if (d && d.ui_state && typeof d.ui_state === "object") {
          setG(st => st.wallet === s.wallet && st.authToken === s.authToken ? {
            ...st,
            uiState: preserveTutorialSeen(d.ui_state, st.uiState)
          } : st);
        }
        return {
          ok: true
        };
      } catch (e) {
        return {
          ok: false
        };
      }
    },
    // Réclame une étape. On n'envoie QUE son identifiant : c'est le serveur qui
    // décide si elle est accomplie, et qui connaît le montant.
    async claimDiscovery(stepId) {
      const s = gRef.current;
      if (!s.authToken) return {
        ok: false,
        reason: "auth"
      };
      try {
        const r = await fetch(`${API_URL}/discovery/claim`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            step: stepId
          })
        });
        if (r.status === 409) return {
          ok: false,
          reason: "deja"
        };
        if (!r.ok) return {
          ok: false,
          reason: r.status >= 500 ? "server" : "refuse"
        };
        const d = await r.json();
        // Appliquer le solde RENVOYÉ par le serveur, jamais locked + reward : le
        // gain part en liquide ou en verrouillé selon que le compte est vérifié, et
        // d'autres sources créditent en parallèle. Sans cette mise à jour l'écran
        // gardait l'ancien chiffre et le joueur croyait sa récompense perdue —
        // « Réclamé ✓ » sans rien voir arriver (signalé en parcours le 28/07).
        setG(st => ({
          ...st,
          liquid: d.new_liquid != null ? Number(d.new_liquid) : st.liquid,
          locked: d.new_locked != null ? Number(d.new_locked) : st.locked
        }));
        return {
          ok: true,
          reward: Number(d.reward) || 0
        };
      } catch (e) {
        return {
          ok: false,
          reason: "network"
        };
      }
    },
    // Étape passée d'office après trois échecs (rail de la première session).
    // Le client ne dit jamais où il en est : le serveur vérifie que l'étape
    // demandée est bien la COURANTE et refuse tout le reste. Aucune récompense —
    // une étape passée n'est pas une étape réussie (sinon on encaisserait les
    // 675 FA du parcours en perdant exprès).
    async skipGuideStep(stepId) {
      const s = gRef.current;
      if (!s.authToken) return {
        ok: false,
        reason: "auth"
      };
      try {
        const r = await fetch(`${API_URL}/guide/skip`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            step: stepId
          })
        });
        if (!r.ok) return {
          ok: false,
          reason: r.status >= 500 ? "server" : "refuse"
        };
        return {
          ok: true
        };
      } catch (e) {
        return {
          ok: false,
          reason: "network"
        };
      }
    },
    // Soumet le txid de la poussière reçue. Le serveur connaît la valeur attendue.
    async submitDustTxid(txid) {
      const s = gRef.current;
      if (!s.authToken) return {
        ok: false,
        reason: "auth"
      };
      try {
        const r = await fetch(`${API_URL}/discovery/txid`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            txid: String(txid || "").trim()
          })
        });
        if (!r.ok) {
          const j = await r.json().catch(() => ({}));
          if (j.error === "poussiere_non_envoyee") return {
            ok: false,
            reason: "dust"
          };
          if (j.error === "txid_invalide") return {
            ok: false,
            reason: "bad"
          };
          return {
            ok: false,
            reason: r.status >= 500 ? "server" : "refuse"
          };
        }
        const d = await r.json();
        setG(st => ({
          ...st,
          onchainVerified: true
        }));
        // Le serveur ne déclenche PAS l'envoi de l'airdrop lui-même (discovery.js
        // ne peut pas requérir server.js — cycle — et le chemin d'envoi d'argent
        // réel ne doit pas être dupliqué). C'est à nous d'enchaîner, sinon le
        // message « ton airdrop est en route » serait un mensonge.
        //
        // On poste `s.wallet`, l'adresse du compte : /claim-airdrop exige que le
        // wallet du corps soit celui du jeton, et c'est LUI qui redirige ensuite
        // l'envoi vers le portefeuille lié. Poster `d.wallet` donnerait un 403.
        if (d.airdrop_pending) await actions.claimAirdropIfNew(s.wallet, s.authToken, true);
        return {
          ok: true,
          airdrop_pending: !!d.airdrop_pending
        };
      } catch (e) {
        return {
          ok: false,
          reason: "network"
        };
      }
    },
    async fetchLoginReward() {
      const s = gRef.current;
      if (!s.wallet) return {
        ok: false
      };
      try {
        const resp = await fetch(`${API_URL}/login-reward/${encodeURIComponent(s.wallet)}`);
        if (!resp.ok) return {
          ok: false
        };
        const data = await resp.json();
        return {
          ok: true,
          data
        };
      } catch (e) {
        return {
          ok: false
        };
      }
    },
    async claimLoginReward() {
      const s = gRef.current;
      if (!s.authToken) return {
        ok: false,
        reason: "auth"
      };
      try {
        const resp = await fetch(`${API_URL}/login-reward/claim`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({})
        });
        if (resp.status === 401) {
          const re = await actions.authenticate(gRef.current.wallet);
          if (!re) {
            toast(I18N.t("AUTH_EXPIRED"), "bad");
            return {
              ok: false,
              reason: "auth"
            };
          }
          return {
            ok: false,
            reason: "retry"
          };
        }
        if (!resp.ok) {
          const err = await resp.json().catch(() => ({}));
          return {
            ok: false,
            reason: err.error || `Erreur ${resp.status}`
          };
        }
        const data = await resp.json();
        setG(st => ({
          ...st,
          locked: Number(data.new_locked ?? st.locked)
        }));
        toast(I18N.t("LOGIN_REWARD_GRANTED", data.reward_granted), "good");
        return {
          ok: true,
          data
        };
      } catch (e) {
        return {
          ok: false,
          reason: "network"
        };
      }
    },
    async sendRoomMessage(content) {
      const s = gRef.current;
      if (!s.wallet || !s.authToken) return {
        ok: false,
        reason: "auth"
      };
      try {
        const resp = await fetch(`${API_URL}/chat-room/send`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            content
          })
        });
        if (resp.status === 429) return {
          ok: false,
          reason: "rate"
        };
        const data = await resp.json();
        if (data.status === "ok") return {
          ok: true
        };
        return {
          ok: false,
          reason: data.reason || "blocked"
        };
      } catch (e) {
        return {
          ok: false,
          reason: "network"
        };
      }
    },
    async rename(id, name) {
      const s = gRef.current;
      if (!s.wallet) return {
        ok: false,
        reason: "Wallet requis"
      };
      const cost = D.ECON.VANITY_RENAME;
      if (s.liquid + s.locked < cost) return {
        ok: false,
        reason: I18N.t("INSUFFICIENT", s.liquid + s.locked, cost)
      };
      try {
        const resp = await fetch(`${API_URL}/vanity/rename-creature`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            wallet: s.wallet,
            beast_id: id,
            new_name: name
          })
        });
        const data = await resp.json();
        if (data.status !== "ok") return {
          ok: false,
          reason: data.error || "Erreur serveur"
        };
        const sv = await fetch(`${API_URL}/save/${s.wallet}`, svOpts());
        if (sv.ok) {
          const {
            save
          } = await sv.json();
          applySave(save, s.wallet, s.authToken);
        }
        return {
          ok: true
        };
      } catch (e) {
        return {
          ok: false,
          reason: "Erreur réseau"
        };
      }
    },
    async setTitle(title) {
      const s = gRef.current;
      if (!s.wallet) return {
        ok: false,
        reason: "Wallet requis"
      };
      const cost = D.ECON.VANITY_TITLE;
      if (s.liquid + s.locked < cost) return {
        ok: false,
        reason: I18N.t("INSUFFICIENT", s.liquid + s.locked, cost)
      };
      try {
        const resp = await fetch(`${API_URL}/vanity/set-title`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            wallet: s.wallet,
            title
          })
        });
        const data = await resp.json();
        if (data.status !== "ok") return {
          ok: false,
          reason: data.error || "Erreur serveur"
        };
        // Le serveur retire le nom .fb quand un titre payant est posé (un seul nom affiché) et
        // dit lequel : le rechargement de la sauvegarde juste après remet l'état d'aplomb.
        const sv = await fetch(`${API_URL}/save/${s.wallet}`, svOpts());
        if (sv.ok) {
          const {
            save
          } = await sv.json();
          applySave(save, s.wallet, s.authToken);
        }
        return {
          ok: true,
          ordinalReplaced: typeof data.ordinal_replaced === "string" ? data.ordinal_replaced : ""
        };
      } catch (e) {
        return {
          ok: false,
          reason: "Erreur réseau"
        };
      }
    },
    deposit(n) {
      setG(s => ({
        ...s,
        liquid: s.liquid + n
      }));
      return {
        ok: true
      };
    },
    // Écriture du nom ordinal : route DÉDIÉE, tout de suite (POST /vanity/ordinal-name).
    //
    // 1. Le nom est SERVEUR-OWNED. Il partait avant dans l'autosave (POST /save), qui
    //    recopiait l'état local : au chargement d'une page cet état repart sans nom, donc
    //    un autosave parti avant la lecture de la sauvegarde écrivait "" en base et
    //    EFFAÇAIT le nom (constaté en production le 30/09/2026). L'autosave ne porte plus
    //    `ordinal_name` du tout : le seul chemin d'écriture est ce geste explicite.
    // 2. Tout de suite, parce que partout ailleurs qu'ici (chat, classements, logs PvP,
    //    cartes adverses) le nom est COMPOSÉ PAR LE SERVEUR depuis la colonne
    //    `ordinal_name` : tant qu'elle n'est pas écrite, le joueur ne se voyait avec son
    //    nom qu'après un rechargement de page.
    //
    // On adopte le nom RENVOYÉ par le serveur (il normalise : chevrons, longueur,
    // suffixe .fb) au lieu de garder celui qu'on croyait avoir posé.
    async saveOrdinalName(name) {
      const s = gRef.current;
      if (!s.wallet || !s.authToken) return {
        ok: false,
        reason: "auth"
      };
      try {
        const r = await fetch(`${API_URL}/vanity/ordinal-name`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            name
          })
        });
        if (!r.ok) return {
          ok: false,
          reason: "server"
        };
        const d = await r.json().catch(() => null);
        if (!d || typeof d.ordinal_name !== "string") return {
          ok: false,
          reason: "server"
        };
        // Les vues donnent priorité à playerName (display_name), pas ordinalName.
        // Relire le nom composé par le serveur : ne pas dupliquer ici ses règles
        // de vérification et de repli des comptes générés. Ne reprendre QUE
        // l'identité, jamais les soldes/entités d'une sauvegarde potentiellement en retard.
        const sv = await fetch(`${API_URL}/save/${s.wallet}`, svOpts());
        if (!sv.ok) return {
          ok: false,
          reason: "server"
        };
        const {
          save
        } = await sv.json();
        if (!save || typeof save.display_name !== "string") return {
          ok: false,
          reason: "server"
        };
        setG(st => {
          if (st.wallet !== s.wallet || st.authToken !== s.authToken) return st;
          return {
            ...st,
            playerName: save.display_name,
            ordinalName: typeof save.ordinal_name === "string" ? save.ordinal_name : d.ordinal_name,
            playerTitle: typeof save.player_title === "string" ? save.player_title : d.player_title
          };
        });
        return {
          ok: true,
          titleCleared: !!d.title_cleared
        };
      } catch (e) {
        return {
          ok: false,
          reason: "reseau"
        };
      }
    },
    withdraw(n) {
      const s = gRef.current;
      if (n < D.ECON.WITHDRAW_MIN) return {
        ok: false,
        reason: I18N.t("WL_WD_MIN", D.ECON.WITHDRAW_MIN)
      };
      if (n > D.ECON.WITHDRAW_MAX) return {
        ok: false,
        reason: I18N.t("WL_WD_MAX", D.ECON.WITHDRAW_MAX)
      };
      if (n > s.liquid) return {
        ok: false,
        reason: I18N.t("WL_WD_INSUFF")
      };
      setG(st => ({
        ...st,
        liquid: st.liquid - n
      }));
      return {
        ok: true
      };
    },
    // ---- Campagne PvE (local) ----
    // Combat de campagne SERVEUR-AUTORITATIF : le serveur paie l'entrée (free/24h ou
    // ticket Argent), exécute le combat, crédite les récompenses en delta et persiste
    // la progression. Renvoie { ok, events, enemy, won, survivors, stars, reward, free,
    // titleUnlocked, legend } ou { ok:false, reason }.
    async campaignFight(worldIndex, floorIndex, selectedIds, posture, champion) {
      const s = gRef.current;
      if (!s.authToken) return {
        ok: false,
        reason: I18N.t("CAMP_NO_TICKET")
      };
      try {
        const resp = await fetch(`${API_URL}/campaign/fight`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            world_index: worldIndex,
            floor_index: floorIndex,
            selected: selectedIds,
            posture: posture || "equilibre",
            ...(champion ? {
              champion_owner_wallet: champion.owner_id || champion.owner_wallet,
              champion_slot: window.FA_CHAMPION_UI.CHAMPION_SLOT
            } : {})
          })
        });
        const data = await resp.json();
        if (!resp.ok) {
          const reason = data.error === "no_entry" ? I18N.t("CAMP_NO_TICKET") : data.error === "étage verrouillé" ? I18N.t("CAMP_LOCKED") : data.error || "Erreur serveur";
          return {
            ok: false,
            reason
          };
        }
        const nested = nestProgress(data.progress);
        // Titres : dérivés de la progression serveur (cosmétique). On compare à
        // l'état courant uniquement pour signaler ce que CE combat vient de
        // débloquer (bandeau) — la liste elle-même est toujours recalculée.
        const titles = D.deriveCampaignTitles(nested);
        const fresh = titles.filter(k => !s.campaignTitles.includes(k));
        const titleUnlocked = fresh.find(k => k !== "CAMP_LEGEND_TITLE") || null;
        const legend = fresh.includes("CAMP_LEGEND_TITLE");
        setG(st => ({
          ...st,
          locked: data.new_locked ?? st.locked,
          ticketsSilver: data.tickets_silver ?? st.ticketsSilver,
          ticketsGold: data.tickets_gold ?? st.ticketsGold,
          campaignProgress: nested,
          campaignFreeTs: data.campaign_free_ts ?? st.campaignFreeTs,
          campaignWeekly: data.campaign_weekly ?? st.campaignWeekly,
          campaignTitles: titles
        }));
        return {
          ok: true,
          events: data.events || [],
          enemy: data.enemy || [],
          won: !!data.won,
          survivors: data.survivors || 0,
          stars: data.stars || 0,
          reward: data.reward || {
            lockedGain: 0,
            silver: 0,
            gold: 0
          },
          free: !!data.free,
          champion: data.champion || null,
          titleUnlocked,
          legend
        };
      } catch (e) {
        return {
          ok: false,
          reason: "Erreur réseau"
        };
      }
    },
    // ---- Tour infinie (serveur-autoritaire, routes /tower/*) ----
    // reason = code serveur brut ("run_actif", "solde_insuffisant", "pas_de_run",
    // "betes_invalides") ou "auth"/"Erreur réseau" — mappé en i18n par tour.jsx.
    async towerState() {
      const s = gRef.current;
      if (!s.wallet || !s.authToken) return {
        ok: false,
        reason: "auth"
      };
      try {
        const resp = await fetch(`${API_URL}/tower/state`, {
          headers: {
            "Authorization": `Bearer ${s.authToken}`
          }
        });
        if (resp.status === 401) return {
          ok: false,
          reason: "session_expired"
        };
        const data = await resp.json();
        if (!resp.ok) return {
          ok: false,
          reason: data.error || "Erreur serveur"
        };
        return {
          ok: true,
          weekKey: data.week_key,
          weekEndsAt: data.week_ends_at,
          run: data.run,
          score: data.score,
          next_cost: data.next_cost,
          tutorial_retry: data.tutorial_retry === true,
          mutators: data.mutators || []
        };
      } catch (e) {
        return {
          ok: false,
          reason: "Erreur réseau"
        };
      }
    },
    async towerStart() {
      const s = gRef.current;
      if (!s.wallet || !s.authToken) return {
        ok: false,
        reason: "auth"
      };
      try {
        const resp = await fetch(`${API_URL}/tower/start`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: "{}"
        });
        if (resp.status === 401) return {
          ok: false,
          reason: "session_expired"
        };
        const data = await resp.json();
        if (!resp.ok || data.status !== "ok") return {
          ok: false,
          reason: data.error || "Erreur serveur"
        };
        if ((data.cost || 0) > 0) {
          // Miroir EXACT de deductBalance serveur : liquide d'abord, puis verrouillé.
          setG(st => {
            const dl = Math.min(data.cost, st.liquid);
            return {
              ...st,
              liquid: st.liquid - dl,
              locked: st.locked - (data.cost - dl)
            };
          });
        }
        return {
          ok: true,
          freeUsed: !!data.free_used,
          cost: data.cost || 0,
          run: data.run
        };
      } catch (e) {
        return {
          ok: false,
          reason: "Erreur réseau"
        };
      }
    },
    async towerFight(selectedIds, posture, champion) {
      const s = gRef.current;
      if (!s.wallet || !s.authToken) return {
        ok: false,
        reason: "auth"
      };
      try {
        const resp = await fetch(`${API_URL}/tower/fight`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            beast_ids: selectedIds,
            posture: posture || "equilibre",
            ...(champion ? {
              champion_owner_wallet: champion.owner_id || champion.owner_wallet,
              champion_slot: window.FA_CHAMPION_UI.CHAMPION_SLOT
            } : {})
          })
        });
        const data = await resp.json();
        if (!resp.ok || data.status !== "ok") return {
          ok: false,
          reason: data.error || "Erreur serveur"
        };
        const rw = data.rewards || {
          fa: 0,
          silver: 0,
          gold: 0,
          tiers: []
        };
        rw.tiers = Array.isArray(rw.tiers) ? rw.tiers : []; // contrat serveur : tiers peut manquer
        if ((rw.fa || 0) > 0 || (rw.silver || 0) > 0 || (rw.gold || 0) > 0) {
          // Paliers crédités serveur en FA LIQUIDES (contrairement à la campagne) + tickets.
          setG(st => ({
            ...st,
            liquid: st.liquid + (rw.fa || 0),
            ticketsSilver: st.ticketsSilver + (rw.silver || 0),
            ticketsGold: st.ticketsGold + (rw.gold || 0)
          }));
        }
        return {
          ok: true,
          won: !!data.won,
          floor: data.floor,
          bestFloor: data.best_floor || 0,
          rewards: rw,
          runOver: !!data.run_over,
          freeCap: !!data.free_cap,
          rosterState: data.roster_state || {},
          events: data.events || [],
          enemy: data.enemy || [],
          champion: data.champion || null
        };
      } catch (e) {
        return {
          ok: false,
          reason: "Erreur réseau"
        };
      }
    },
    async towerAbandon() {
      const s = gRef.current;
      if (!s.wallet || !s.authToken) return {
        ok: false,
        reason: "auth"
      };
      try {
        const resp = await fetch(`${API_URL}/tower/abandon`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: "{}"
        });
        const data = await resp.json();
        if (!resp.ok || data.status !== "ok") return {
          ok: false,
          reason: data.error || "Erreur serveur"
        };
        return {
          ok: true
        };
      } catch (e) {
        return {
          ok: false,
          reason: "Erreur réseau"
        };
      }
    },
    async towerLeaderboard() {
      try {
        const resp = await fetch(`${API_URL}/tower/leaderboard`);
        const data = await resp.json();
        if (!resp.ok) return {
          ok: false
        };
        // ranked / dotation / paid_run_cost / top_n : ce que le champ rapportera vraiment,
        // calcule par le serveur avec la MÊME fonction que le versement (towerRankPool).
        return {
          ok: true,
          weekKey: data.week_key,
          weekEndsAt: data.week_ends_at,
          top: data.top || [],
          ranked: data.ranked || 0,
          dotation: data.dotation || 0,
          rank1: data.rank1 || 0,
          paidRunCost: data.paid_run_cost || 0,
          topN: data.top_n || 10
        };
      } catch (e) {
        return {
          ok: false
        };
      }
    },
    async pvpRefresh() {
      const w = gRef.current.wallet;
      if (!w) return;
      const token = gRef.current.authToken;
      const authHeaders = () => ({
        "Authorization": "Bearer " + token
      });
      try {
        const [cad, season, opp, ladder, atk] = await Promise.all([fetch(`${API_URL}/pvp/cadence`, {
          headers: authHeaders()
        }).then(r => r.json()).catch(() => ({})), fetch(`${API_URL}/pvp/season`).then(r => r.json()).catch(() => ({})), fetch(`${API_URL}/pvp/opponents?friendly=1&rank_duels=1&rank_attacks=1`, {
          headers: authHeaders()
        }).then(r => r.json()).catch(() => ({})), fetch(`${API_URL}/pvp/ladder?rank_duels=1&wallet=${encodeURIComponent(w)}`).then(r => r.json()).catch(() => ({})), fetch(`${API_URL}/pvp/attacks-on-me`, {
          headers: authHeaders()
        }).then(r => r.json()).catch(() => ({}))]);
        // E3 (D10/M4, emplacement 1) : on se reconnaît par l'identifiant opaque servi à la racine de
        // la réponse (`me_player_id`), avec repli sur l'adresse tant qu'elle est là (phase 1).
        const myRow = (ladder.ladder || []).find(x => ladder.me_player_id && x.player_id ? x.player_id === ladder.me_player_id : x.wallet === w);
        setG(s => s.wallet !== w || s.authToken !== token ? s : {
          ...s,
          pvp: {
            league: myRow && myRow.league || ladder.league,
            rating: myRow ? myRow.rating : undefined,
            free_remaining: cad.free_remaining,
            fa_cost: cad.fa_cost,
            revanches: cad.revanches || [],
            heal_cost: cad.heal_cost,
            pair_limit: ladder.pair_limit ?? cad.pair_limit,
            me_defense_down: ladder.me_defense_down,
            season: season && season.ok ? season : undefined,
            opponents: (opp.opponents || []).slice(0, 6),
            friendlyOpponents: Array.isArray(opp.friendly_opponents) ? opp.friendly_opponents.slice(0, 2) : [],
            rankOpponents: Array.isArray(opp.rank_opponents) ? opp.rank_opponents : [],
            rankAttacks: opp.rank_attacks === true,
            power: opp.power,
            ladder: ladder.ladder || [],
            unified: ladder.unified || null,
            refresh_free: opp.refresh_free_remaining,
            refresh_cost: opp.refresh_cost,
            attacks: atk.attacks || [],
            attacksUnseen: atk.unseen || 0
          }
        });
      } catch (e) {/* silencieux */}
    },
    // Rafraîchit la liste d'adversaires (rotation côté serveur). Un tour gratuit par fenêtre de
    // 24 h, puis payant : le solde liquide est débité par le serveur, on l'applique à l'écran
    // (même logique optimiste que l'attaque payante — pas de double comptage, pvpRefresh ne
    // recharge pas le solde).
    async pvpRefreshList() {
      if (!gRef.current.authToken) return {
        ok: false,
        error: "auth"
      };
      const r = await fetch(`${API_URL}/pvp/refresh`, {
        method: "POST",
        headers: {
          "Authorization": "Bearer " + gRef.current.authToken
        }
      });
      if (r.status === 401) return {
        ok: false,
        error: "session_expiree"
      };
      if (r.status === 429) return {
        ok: false,
        error: "rate_limited"
      };
      const j = await r.json().catch(() => ({}));
      if (j && j.ok && j.charged > 0) setG(s => ({
        ...s,
        liquid: Math.max(0, (s.liquid || 0) - j.charged)
      }));
      return j;
    },
    async pvpPrizesSeen() {
      try {
        await fetch(`${API_URL}/pvp/prizes/seen`, {
          method: "POST",
          headers: {
            "Authorization": "Bearer " + gRef.current.authToken
          }
        });
      } catch (e) {/* silencieux */}
      // Le prix marqué « vu » ne reviendra plus dans le popup : on garde la ligne à
      // l'écran en la poussant dans l'historique, sans attendre un rechargement.
      setG(s => ({
        ...s,
        pvpPrizesHistory: [...(s.pvpPrizes || []).map(p => ({
          ...p
        })).reverse(), ...(s.pvpPrizesHistory || [])],
        pvpPrizes: []
      }));
    },
    async pvpPrizesHistory() {
      if (!gRef.current.authToken) return;
      try {
        const r = await fetch(`${API_URL}/pvp/prizes/history`, {
          headers: {
            "Authorization": "Bearer " + gRef.current.authToken
          }
        });
        const data = await r.json().catch(() => ({}));
        if (data.ok) setG(s => ({
          ...s,
          pvpPrizesHistory: data.history || []
        }));
      } catch (e) {/* silencieux */}
    },
    // Historique complet des récompenses de Tour (25/10/2026). `/tower/prizes` ci-dessus ne
    // renvoie que les prix NON VUS : une fois le popup fermé, le joueur ne pouvait plus revoir
    // ce qu'il avait touché, alors que l'Arène expose cet historique depuis le 26/10. Lecture
    // seule, servie par la même table sans le filtre `seen`. Aucun crédit n'est fait ici.
    async towerPrizesHistory() {
      if (!gRef.current.authToken) return;
      try {
        const r = await fetch(`${API_URL}/tower/prizes/history`, {
          headers: {
            "Authorization": "Bearer " + gRef.current.authToken
          }
        });
        const data = await r.json().catch(() => ({}));
        if (data.ok) setG(s => ({
          ...s,
          towerPrizesHistory: data.history || []
        }));
      } catch (e) {/* silencieux */}
    },
    async towerPrizesSeen() {
      try {
        await fetch(`${API_URL}/tower/prizes/seen`, {
          method: "POST",
          headers: {
            "Authorization": "Bearer " + gRef.current.authToken
          }
        });
      } catch (e) {/* silencieux */}
      setG(s => ({
        ...s,
        towerPrizes: []
      }));
    },
    // ---- Champion de soutien (location de puissance) ----
    async championGet() {
      const s = gRef.current;
      if (!s.authToken) return {
        ok: false
      };
      try {
        const r = await fetch(`${API_URL}/champion`, {
          headers: {
            "Authorization": `Bearer ${s.authToken}`
          }
        });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) return {
          ok: false,
          reason: d.error || "Erreur serveur"
        };
        setG(st => ({
          ...st,
          championBeastId: d.beast_id || null
        }));
        return {
          ok: true,
          beast_id: d.beast_id || null
        };
      } catch (e) {
        return {
          ok: false,
          reason: "Erreur réseau"
        };
      }
    },
    async championSet(beastId) {
      const s = gRef.current;
      if (!s.authToken) return {
        ok: false
      };
      try {
        const r = await fetch(`${API_URL}/champion`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${s.authToken}`
          },
          body: JSON.stringify({
            beast_id: beastId
          })
        });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) return {
          ok: false,
          reason: d.error || "Erreur serveur"
        };
        setG(st => ({
          ...st,
          championBeastId: d.beast_id
        }));
        return {
          ok: true,
          beast_id: d.beast_id
        };
      } catch (e) {
        return {
          ok: false,
          reason: "Erreur réseau"
        };
      }
    },
    async championsList() {
      const origin = gRef.current;
      try {
        const r = await fetch(`${API_URL}/champions`);
        const d = await r.json().catch(() => ({}));
        if (!r.ok) return {
          ok: false
        };
        const liste = d.champions || [];
        // L'emprunt suit la LISTE : un champion devenu « epuise » (plafond d'appels du
        // jour atteint par d'autres emprunteurs pendant le run) ne peut pas rester
        // « Champion actif » — sinon l'ecran garde un champion que le serveur refusera
        // a chaque combat, et le meme message revient a chaque tentative. Le retrait
        // est fait ICI (et non dans un ecran) pour couvrir Campagne et Tour, et pour
        // qu'un simple retour sur l'ecran le constate.
        if (gRef.current.wallet !== origin.wallet || gRef.current.authToken !== origin.authToken) return {
          ok: false
        };
        const CU = window.FA_CHAMPION_UI;
        const expire = CU.borrowExpire(liste, gRef.current.championBorrow);
        setG(st => {
          if (st.wallet !== origin.wallet || st.authToken !== origin.authToken) return st;
          const next = {
            ...st,
            championsList: liste
          };
          return CU.borrowExpire(liste, st.championBorrow) ? CU.clearBorrowState(next) : next;
        });
        if (expire) toast(I18N.t("CHAMP_ERR_champion_epuise"), "bad");
        return {
          ok: true,
          champions: liste
        };
      } catch (e) {
        return {
          ok: false
        };
      }
    },
    championPickBorrow(entry) {
      setG(st => window.FA_CHAMPION_UI.pickBorrowState(st, entry));
    },
    championClearBorrow(expected, runState, exhausted = false) {
      setG(st => window.FA_CHAMPION_UI.clearBorrowState(st, expected, runState, exhausted));
    },
    async championUses() {
      const s = gRef.current;
      if (!s.authToken) return {
        ok: false
      };
      try {
        const r = await fetch(`${API_URL}/champion/uses`, {
          headers: {
            "Authorization": `Bearer ${s.authToken}`
          }
        });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) return {
          ok: false
        };
        setG(st => ({
          ...st,
          championUses: {
            uses: d.uses || [],
            unseen: d.unseen || 0,
            totals: d.totals || null,
            days: d.days || []
          }
        }));
        return {
          ok: true
        };
      } catch (e) {
        return {
          ok: false
        };
      }
    },
    async championUsesSeen() {
      const s = gRef.current;
      if (!s.authToken) return {
        ok: false
      };
      try {
        await fetch(`${API_URL}/champion/uses/seen`, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${s.authToken}`
          }
        });
      } catch (e) {/* silencieux */}
      setG(st => ({
        ...st,
        championUses: {
          ...st.championUses,
          unseen: 0
        }
      }));
      return {
        ok: true
      };
    },
    async pvpAttacksSeen() {
      if (!gRef.current.authToken) return;
      try {
        await fetch(`${API_URL}/pvp/attacks-seen`, {
          method: "POST",
          headers: {
            "Authorization": "Bearer " + gRef.current.authToken
          }
        });
      } catch (e) {/* silencieux */}
      setG(s => ({
        ...s,
        pvp: {
          ...s.pvp,
          attacksUnseen: 0
        }
      }));
    },
    async pvpSetDefense(posture) {
      const authHeaders = () => ({
        "Authorization": "Bearer " + gRef.current.authToken
      });
      const sel = gRef.current.selected;
      if (sel.length !== 3) return {
        ok: false,
        error: "3 entités requises"
      };
      const r = await fetch(`${API_URL}/pvp/defense`, {
        method: "POST",
        headers: {
          ...authHeaders(),
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          selected: sel,
          posture: posture || "equilibre"
        })
      });
      // 401/429 typés, jamais un échec muet (audit 22/09/2026).
      if (r.status === 401) return {
        ok: false,
        error: "session_expiree"
      };
      if (r.status === 429) return {
        ok: false,
        error: "rate_limited"
      };
      const j = await r.json().catch(() => ({}));
      return j;
    },
    async pvpDefenseOf(wallet) {
      if (!wallet) return {
        ok: false,
        posture: null,
        error: "auth"
      };
      const authHeaders = () => ({
        "Authorization": "Bearer " + gRef.current.authToken
      });
      try {
        // Le jeton est OBLIGATOIRE sur cette route (requireWalletAuth → 401 sans Bearer) :
        // l'appel partait sans en-tête, donc en 401 systématique — masqué parce que l'appelant
        // retombait sur « equilibre », une posture que personne n'avait choisie (audit 22/09/2026).
        const r = await fetch(`${API_URL}/pvp/defense/${encodeURIComponent(wallet)}`, {
          headers: authHeaders()
        });
        if (r.status === 401) return {
          ok: false,
          status: r.status,
          posture: null,
          error: "session_expiree"
        };
        if (r.status === 429) return {
          ok: false,
          status: r.status,
          posture: null,
          error: "rate_limited"
        };
        const j = await r.json().catch(() => ({}));
        if (!r.ok) return {
          ...j,
          ok: false,
          status: r.status,
          posture: null,
          error: j.error || "server"
        };
        // `posture` n'est renvoyée que pour MA défense : pour un adversaire le serveur répond
        // posture_hidden, et on renvoie null — jamais une posture inventée.
        return {
          ...j,
          ok: !!j.ok,
          status: r.status,
          posture: j.posture || null,
          hidden: !!j.posture_hidden
        };
      } catch (e) {
        return {
          ok: false,
          posture: null,
          error: "network"
        };
      }
    },
    // Arène V2 : le soin confirme les PV ; seul /save confirme le nouveau solde.
    async pvpHeal() {
      const s = gRef.current;
      if (!s.wallet || !s.authToken) return {
        ok: false,
        error: "auth"
      };
      const options = {
        headers: {
          Authorization: `Bearer ${s.authToken}`
        }
      };
      try {
        const r = await fetch(`${API_URL}/pvp/heal`, {
          ...options,
          method: "POST"
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) return {
          ...j,
          ok: false,
          error: r.status === 401 ? "session_expiree" : j.error || (r.status === 429 ? "rate_limited" : "server")
        };
        if (j.ok && gRef.current.wallet === s.wallet && gRef.current.authToken === s.authToken) {
          try {
            const sv = await fetch(`${API_URL}/save/${s.wallet}`, options);
            if (sv.ok) {
              const {
                save
              } = await sv.json();
              applySave(save, s.wallet, s.authToken);
            }
          } catch (e) {/* Le soin est confirmé ; la prochaine synchro actualisera le solde. */}
        }
        return j;
      } catch (e) {
        return {
          ok: false,
          error: "network"
        };
      }
    },
    async pvpAttack(target, entry, attackers, posture) {
      // `target` est indifféremment un identifiant public d'humain ou l'UUID D'UN AGENT
      // (ladder unifié, 27/10/2026) : /pvp/attack reconnaît les deux et délègue lui-même au
      // chemin croisé. Le client n'appelle JAMAIS /pvp/attack-agent — deux chemins pour un
      // même combat, c'est deux façons de diverger. Les refus du chemin croisé
      // (agent_introuvable, cooldown_couple, defense_modifiee…) remontent par `error`, que
      // SERVER_ERROR_KEYS traduit en phrases (i18n.js).
      const authHeaders = () => ({
        "Authorization": "Bearer " + gRef.current.authToken
      });
      const body = {
        target,
        entry,
        posture: posture || "equilibre"
      };
      if (Array.isArray(attackers) && attackers.length === 3) body.attackers = attackers;
      const token = gRef.current.authToken;
      const submit = async () => await fetch(`${API_URL}/pvp/attack`, {
        method: "POST",
        headers: {
          ...authHeaders(),
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
      });
      let r = await submit();
      if (r.status === 401) return {
        ok: false,
        error: "session_expiree"
      };
      let j = await r.json().catch(() => ({}));
      // Une décision de matchmaking expire après quelques minutes. Ce refus
      // arrive avant tout combat ou débit. Relire la liste gratuitement, sans
      // rotation et sans changer de cible, puis retenter cette attaque une fois.
      if (r.status === 403 && j.error === "cible_non_autorisee" && entry !== "revanche") {
        if (gRef.current.authToken !== token) return {
          ok: false,
          error: "session_expiree"
        };
        const fresh = await fetch(`${API_URL}/pvp/opponents?friendly=1&rank_duels=1&rank_attacks=1`, {
          headers: authHeaders(),
          cache: "no-store"
        });
        if (fresh.status === 401 || gRef.current.authToken !== token) return {
          ok: false,
          error: "session_expiree"
        };
        const list = await fresh.json().catch(() => ({}));
        const opponents = Array.isArray(list.opponents) ? list.opponents : null;
        const friendlyOpponents = Array.isArray(list.friendly_opponents) ? list.friendly_opponents.slice(0, 2) : [];
        const rankOpponents = Array.isArray(list.rank_opponents) ? list.rank_opponents : [];
        const eligible = entry === "rank" ? rankOpponents : entry === "friendly" ? friendlyOpponents : [...(opponents || []), ...rankOpponents.filter(o => o.rank_attack === true)];
        if (fresh.ok && list.ok && eligible && eligible.some(o => (o.opponent_id || o.player_id || o.wallet) === target)) {
          if (gRef.current.authToken !== token) return {
            ok: false,
            error: "session_expiree"
          };
          r = await submit();
          if (r.status === 401) return {
            ok: false,
            error: "session_expiree"
          };
          j = await r.json().catch(() => ({}));
        } else if (fresh.ok && list.ok && opponents) {
          setG(st => st.authToken !== token ? st : {
            ...st,
            pvp: {
              ...st.pvp,
              opponents: opponents.slice(0, 6),
              friendlyOpponents,
              rankOpponents,
              rankAttacks: list.rank_attacks === true
            }
          });
        }
      }
      // Arène V2 : un 429 peut être le plafond par couple, pas le rate limiter.
      if (!r.ok) return {
        ...j,
        ok: false,
        error: j.error || (r.status === 429 ? "rate_limited" : "server")
      };
      // Déduction optimiste à l'écran : le serveur a déjà débité (FA → liquid, ou 1 ticket Argent).
      // pvpRefresh ne recharge pas le solde, donc pas de double-comptage.
      if (j && j.ok) {
        if (j.entry === "fa") {
          // Le reçu du serveur fait foi si le tarif a changé depuis l'ouverture de l'Arène.
          const cost = Number.isSafeInteger(j.fa_paid) && j.fa_paid > 0 ? j.fa_paid : gRef.current.pvp && gRef.current.pvp.fa_cost;
          if (Number.isFinite(cost)) setG(s => s.authToken !== token ? s : {
            ...s,
            liquid: Math.max(0, (s.liquid || 0) - cost)
          });
        } else if (j.entry === "ticket") {
          setG(s => ({
            ...s,
            ticketsSilver: Math.max(0, (s.ticketsSilver || 0) - 1)
          }));
        }
      }
      return j;
    },
    // ---- Marché (hôtel des ventes reliques + cores) ----
    // itemType "relic" | "core" — mémorisé dans g.market : les resync
    // post-mutation rappellent marketRefresh() SANS argument et doivent
    // recharger le volet que le joueur regarde, pas retomber sur les reliques.
    async marketRefresh(itemType) {
      const s = gRef.current;
      const t = itemType || s.market && s.market.item_type || "relic";
      const seq = ++marketSeqRef.current;
      setG(st => ({
        ...st,
        market: {
          ...st.market,
          item_type: t,
          status: "loading",
          listings: []
        }
      }));
      try {
        const r = await fetch(`${API_URL}/market/listings${t === "core" ? "?item_type=core" : ""}`);
        const j = await r.json().catch(() => ({}));
        let mine = null;
        if (s.authToken) {
          const rm = await fetch(`${API_URL}/market/mine`, {
            headers: {
              "Authorization": "Bearer " + s.authToken
            }
          });
          if (rm.ok) mine = await rm.json().catch(() => null);
        }
        if (seq !== marketSeqRef.current) return; // réponse périmée : un onglet plus récent a été demandé
        setG(st => ({
          ...st,
          market: {
            listings: r.ok && Array.isArray(j.listings) ? j.listings : [],
            mine,
            item_type: t,
            status: r.ok && Array.isArray(j.listings) ? "ready" : "unavailable"
          }
        }));
      } catch (e) {
        if (seq === marketSeqRef.current) setG(st => ({
          ...st,
          market: {
            ...st.market,
            status: "unavailable"
          }
        }));
      }
    },
    // Après toute mutation : resync du save (solde + inventaire), pattern relicSummon.
    async marketResync() {
      const s = gRef.current;
      if (!s.wallet) return;
      try {
        const sv = await fetch(`${API_URL}/save/${s.wallet}`, svOpts());
        if (sv.ok) {
          const {
            save
          } = await sv.json();
          applySave(save, s.wallet, s.authToken);
        }
      } catch (e) {/* silencieux */}
    },
    // `item` = l'OBJET d'inventaire (relique `type` / core `core_id`), pas un id :
    // l'action choisit le champ du body (relic_id OU core_id, valeur = item.id) —
    // le serveur route par la présence du champ.
    async marketList(item, price) {
      const s = gRef.current;
      if (!s.wallet || !s.authToken) return {
        error: "auth"
      };
      const body = {
        wallet: s.wallet,
        price
      };
      if (item && typeof item.core_id === "string") body.core_id = item.id;else body.relic_id = item && item.id;
      const r = await fetch(`${API_URL}/market/list`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + s.authToken
        },
        body: JSON.stringify(body)
      });
      const j = await r.json().catch(() => ({
        error: "erreur_serveur"
      }));
      if (j && j.status === "ok") {
        await actions.marketResync();
        await actions.marketRefresh();
      }
      return j;
    },
    async marketBuy(listingId) {
      const s = gRef.current;
      if (!s.wallet || !s.authToken) return {
        error: "auth"
      };
      const r = await fetch(`${API_URL}/market/buy`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + s.authToken
        },
        body: JSON.stringify({
          wallet: s.wallet,
          listing_id: listingId
        })
      });
      const j = await r.json().catch(() => ({
        error: "erreur_serveur"
      }));
      if (j && j.status === "ok") {
        await actions.marketResync();
        await actions.marketRefresh();
      }
      return j;
    },
    async marketCancel(listingId) {
      const s = gRef.current;
      if (!s.wallet || !s.authToken) return {
        error: "auth"
      };
      const r = await fetch(`${API_URL}/market/cancel`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + s.authToken
        },
        body: JSON.stringify({
          wallet: s.wallet,
          listing_id: listingId
        })
      });
      const j = await r.json().catch(() => ({
        error: "erreur_serveur"
      }));
      if (j && j.status === "ok") {
        await actions.marketResync();
        await actions.marketRefresh();
      }
      return j;
    }
  }), []);

  // Background fights and foreground game writes must not overlap. The original
  // handlers often re-read balances/roster after their network call; wait for
  // the fight settlement and hold this gate through the complete mutation.
  const mobileLoop = window.useMobileLoopRun(g, passEntitled(), () => actions.resyncSave({
    includeBoosts: true
  }), () => !foregroundBusy.current && !fosseRequestRef.current && !equipSummonRef.current);
  const mobileLoopRef = useRef(mobileLoop);
  mobileLoopRef.current = mobileLoop;
  const guardedActions = useMemo(() => {
    const cached = new Map();
    return new Proxy(actions, {
      get(target, name) {
        const fn = target[name];
        if (typeof fn !== "function" || !LOOP.isForegroundMutation(name)) return fn;
        if (cached.has(name)) return cached.get(name);
        const wrapped = async (...args) => {
          if (name === "toggleBoost" || name === "buyBoost") boostRevision.current++;
          const pending = fosseRequestRef.current;
          const session = passSessionRef.current || (pending?.passLoop || pending?.background ? pending : null);
          if ((session || mobileLoopRef.current.live || mobileLoopRef.current.pending) && LOOP.needsStoppedLoop(name)) {
            const reason = I18N.t("LP_LOOP_STOP_ACTION");
            toast(reason, "info");
            return {
              ok: false,
              error: "loop_session_active",
              reason
            };
          }
          if (!session) {
            if (!mobileLoopRef.current.live) return fn(...args);
            foregroundBusy.current++;
            try {
              return await fn(...args);
            } finally {
              foregroundBusy.current--;
            }
          }
          foregroundBusy.current++;
          try {
            if (!(await waitFosseIdle(session))) return {
              ok: false,
              error: "fight_in_progress",
              reason: I18N.t("LP_LOOP_BUSY")
            };
            return await fn(...args);
          } finally {
            foregroundBusy.current--;
          }
        };
        cached.set(name, wrapped);
        return wrapped;
      }
    });
  }, [actions]);
  const loopPass = {
    status: loopPassState && loopPassState.wallet === g.wallet && loopPassState.token === g.authToken ? loopPassState.data : null,
    mobile: mobileLoop,
    legacySelected: passSession && passEntitled() ? passSession.team.split(",") : [],
    stopLegacy: () => passSessionRef.current?.stop(),
    active: passEntitled(),
    register: registerPassLoop,
    unregister: unregisterPassLoop,
    entitled: passEntitled,
    busy: () => foregroundBusy.current > 0 || !!(equipSummonRef.current && equipSessionMatches(equipSummonRef.current)),
    isPaused: () => foregroundBusy.current > 0
  };
  // Push links only navigate; they never start a combat, claim or spend.
  useEffect(() => {
    const nav = window.FA_PUSH;
    if (!nav) return;
    const open = view => {
      const v = nav.viewOf(view);
      if (!v) return;
      if (gRef.current.wallet && gRef.current.authToken) {
        guardedActions.setView(v);
        return;
      }
      const u = new URL(window.location.href);
      u.searchParams.set("notification", v);
      window.history.replaceState(window.history.state, "", u.href);
    };
    const handler = e => {
      if (e.data?.type === "FA_PUSH_OPEN") open(e.data.view);
    };
    navigator.serviceWorker?.addEventListener("message", handler);
    const u = new URL(window.location.href),
      pending = nav.viewOf(u.searchParams.get("notification"));
    if (pending && g.wallet && g.authToken) {
      u.searchParams.delete("notification");
      window.history.replaceState(window.history.state, "", u.href);
      open(pending);
    }
    return () => navigator.serviceWorker?.removeEventListener("message", handler);
  }, [g.wallet, Boolean(g.authToken), guardedActions]);
  const ctx = {
    g,
    actions: guardedActions,
    toast,
    loopPass,
    equipSummonPhase: equipSummonTask && equipSessionMatches(equipSummonTask) ? equipSummonTask.phase : null
  };
  if (!g.wallet) {
    if (!cineDone && Cinematique && !window.FA_LOCAL_CONNECTED) {
      return /*#__PURE__*/React.createElement(FA_Ctx.Provider, {
        value: ctx
      }, /*#__PURE__*/React.createElement(window.NewOpening, {
        onEnter: () => setCineDone(true)
      }), accSecrets && /*#__PURE__*/React.createElement(window.SecretsGate, {
        secrets: accSecrets,
        onDone: () => setAccSecrets(null)
      }), /*#__PURE__*/React.createElement(DeviceLinkClaimGate, null), /*#__PURE__*/React.createElement(Toasts, {
        toasts: toasts
      }));
    }
    return /*#__PURE__*/React.createElement(FA_Ctx.Provider, {
      value: ctx
    }, /*#__PURE__*/React.createElement(Ambient, {
      view: g.wallet ? g.view : "compte"
    }), /*#__PURE__*/React.createElement(window.MiseAJourBanner, null), /*#__PURE__*/React.createElement(Onboarding, {
      onAccountCreated: s => setAccSecrets(s)
    }), /*#__PURE__*/React.createElement(Toasts, {
      toasts: toasts
    }), /*#__PURE__*/React.createElement(window.PwaOfflineGate, {
      etat: etatReseau,
      onReessayer: () => {
        window.FA_ECHECS_API_RAZ();
        setEnLigne(navigator.onLine !== false);
      }
    }), accSecrets && /*#__PURE__*/React.createElement(window.SecretsGate, {
      secrets: accSecrets,
      onDone: () => setAccSecrets(null)
    }), /*#__PURE__*/React.createElement(DeviceLinkClaimGate, null));
  }
  const VIEWS = {
    team: Team,
    fosse: Fosse,
    arene: Arene,
    campaign: Campaign,
    tour: Tour,
    expeditions: Expeditions,
    quests: Quests,
    academie: Academie,
    forge: Forge,
    market: Market,
    wallet: Wallet,
    boosts: Boutique,
    perso: Perso,
    leaderboard: Leaderboard,
    minage: Minage,
    options: Options,
    lien: Link,
    parrainage: Referral
  };
  const View = VIEWS[g.view] || Team;
  return /*#__PURE__*/React.createElement(FA_Ctx.Provider, {
    value: ctx
  }, /*#__PURE__*/React.createElement(Ambient, {
    view: g.wallet ? g.view : "compte"
  }), /*#__PURE__*/React.createElement("div", {
    className: "app-shell"
  }, /*#__PURE__*/React.createElement(window.MiseAJourBanner, null), /*#__PURE__*/React.createElement(Header, {
    liquidPop: liquidPop,
    lockedPop: lockedPop
  }), mobileLoop.live && g.view !== "fosse" && /*#__PURE__*/React.createElement(window.MobileLoopMonitor, {
    mobile: mobileLoop
  }), !mobileLoop.live && passSession && passEntitled() && g.view !== "fosse" && /*#__PURE__*/React.createElement(LoopMonitor, {
    paused: foregroundBusy.current > 0,
    stake: D.ECON.BET[passSession.tier] || 0,
    limit: passSession.limit,
    net: (Number(g.session?.net) || 0) - passSession.startNet,
    onStop: () => passSessionRef.current?.stop()
  }), g.wallet && !accSecrets && tutVu && /*#__PURE__*/React.createElement(LockedBanner, null), g.wallet && /*#__PURE__*/React.createElement(window.PwaInstallBanner, {
    prompt: pwaPrompt,
    onInstalled: () => setPwaPrompt(null)
  }), /*#__PURE__*/React.createElement(PoolsFold, null, /*#__PURE__*/React.createElement(BuybackTicker, null), /*#__PURE__*/React.createElement(window.QuizTicker, null), /*#__PURE__*/React.createElement(window.DexBuysTicker, null)), /*#__PURE__*/React.createElement(Nav, null), g.wallet && tutVu && /*#__PURE__*/React.createElement(window.GuideBar, null), /*#__PURE__*/React.createElement(window.NewFrame, null, (g.view === "fosse" || passSession && passEntitled()) && /*#__PURE__*/React.createElement("div", {
    className: "view-anim",
    key: "persistent-fosse",
    hidden: g.view !== "fosse",
    "aria-hidden": g.view !== "fosse",
    style: g.view !== "fosse" ? {
      display: "none"
    } : undefined
  }, /*#__PURE__*/React.createElement(Fosse, {
    key: g.wallet
  })), g.view !== "fosse" && /*#__PURE__*/React.createElement("div", {
    className: cx("view-anim", g.view === "minage" && "minage-view"),
    key: g.view
  }, /*#__PURE__*/React.createElement(View, null)))), /*#__PURE__*/React.createElement(ChatFab, {
    key: g.wallet
  }), /*#__PURE__*/React.createElement(RoomFab, {
    key: g.wallet || "room-guest"
  }), /*#__PURE__*/React.createElement(Toasts, {
    toasts: toasts
  }), /*#__PURE__*/React.createElement(window.PwaOfflineGate, {
    etat: etatReseau,
    onReessayer: () => {
      window.FA_ECHECS_API_RAZ();
      setEnLigne(navigator.onLine !== false);
    }
  }), g.wallet && /*#__PURE__*/React.createElement(TutorialGate, {
    blocked: !!accSecrets
  }), g.wallet && /*#__PURE__*/React.createElement(LoginGate, null), /*#__PURE__*/React.createElement(DeviceLinkClaimGate, null), g.wallet && /*#__PURE__*/React.createElement(window.QuizToast, null), accSecrets && /*#__PURE__*/React.createElement(window.SecretsGate, {
    secrets: accSecrets,
    onDone: () => setAccSecrets(null)
  }), (() => {
    if (!g.authToken || hbitReceiptView?.session !== hbitSession) return null;
    const pz = [...(Array.isArray(g.pvpPrizes) ? g.pvpPrizes.map(p => ({
      ...p,
      kind: "pvp"
    })) : []), ...(Array.isArray(g.towerPrizes) ? g.towerPrizes.map(p => ({
      ...p,
      kind: "tower"
    })) : []), ...hbitPrizes.map(p => ({
      ...p,
      kind: "hbit"
    }))];
    if (pz.length === 0 || prixClos) return null;
    /* « Récupérer » marque les prix comme vus ; fermer ne fait que masquer la modale
       pour la session. Avant, la fermeture valait récupération et le joueur pouvait
       perdre la trace d'un gain crédité (26/10/2026). */
    return /*#__PURE__*/React.createElement(window.PrizeModal, {
      prizes: pz,
      onClaim: () => {
        if (g.pvpPrizes && g.pvpPrizes.length) actions.pvpPrizesSeen();
        if (g.towerPrizes && g.towerPrizes.length) actions.towerPrizesSeen();
        if (hbitPrizes.length) markHbitPrizesSeen(hbitPrizes);
      },
      onClose: () => setPrixClos(true)
    });
  })(), g.championUses.unseen > 0 && g.championUses.uses.length > 0 && /*#__PURE__*/React.createElement(window.ChampionUsesModal, {
    uses: g.championUses.uses,
    onSeen: () => actions.championUsesSeen()
  }));
}

// ---- Fond peint par écran — direction « Data Citadel » (livraison Astra, 26/09/2026)
// Un seul point de vérité : le MÊME identifiant de vue que body[data-view] (accent
// contextuel, plus haut). Les peintures ne portent aucun libellé ni chiffre de jeu :
// tout ce qui se lit reste dans le DOM. Sans drapeau, rien ne change pour le joueur.
const WORLD_BG = {
  team: "team",
  fosse: "fosse",
  arene: "arene",
  campaign: "campaign",
  tour: "tour",
  expeditions: "expeditions",
  quests: "quests",
  forge: "forge",
  market: "market",
  wallet: "wallet",
  boosts: "boosts",
  leaderboard: "leaderboard",
  options: "options",
  // Sans compte : le sas d'entrée de la cité remplace l'écran Équipe (voir les deux
  // appels à <Ambient> : la vue passée est `compte` tant qu'il n'y a pas de joueur).
  compte: "compte"
};
// Écran sans peinture dédiée : il hérite de celle de son écran parent plutôt que de
// tomber sur un fond vide. Le profil et le parrainage vivent dans l'écran Équipe.
// (`quiz` n'est pas listé : le quiz du jeu n'est pas un écran, c'est une modale — sa
// peinture est livrée et gardée en réserve, à brancher le jour où il aura une surface.)
const WORLD_BG_PARENT = {
  perso: "team",
  lien: "team",
  parrainage: "team",
  academie: "quests"
};
function worldBackdrop(view) {
  return WORLD_BG[view] || WORLD_BG_PARENT[view] || "team";
}
// Le drapeau voyage dans l'URL (?cite=1 / ?cite=0) et se mémorise : on peut comparer
// les deux fonds en direct sur le site, sans redéployer. Les décors peints restent
// OPT-IN tant que la nouvelle version n'est pas prête : c'est l'ancien fond qui est
// le défaut.
function worldBackdropActif() {
  try {
    const q = new URLSearchParams(location.search).get("cite");
    if (q === "1") {
      localStorage.setItem("fa_fond", "cite");
      return true;
    }
    if (q === "0") {
      localStorage.removeItem("fa_fond");
      return false;
    }
    return localStorage.getItem("fa_fond") === "cite";
  } catch (e) {
    return false;
  }
}
// Les peintures passent par FA_ASSET_URL comme les autres images du balisage : elles ne
// sont PAS dans le manifeste d'empreintes (tools/asset-hashes.mjs ne hache que les .glb et
// les badges du header), donc c'est la version du jeu qui les cache-buste. Repli sur le
// chemin nu si le module est absent — même défense que le reste du fichier.
function assetDeFond(chemin) {
  try {
    return window.FA_ASSET_URL(chemin);
  } catch (e) {
    return chemin;
  }
}
function Ambient({
  view
}) {
  // L'attribut vit sur <body> : c'est la cascade CSS qui porte le voile de lisibilité
  // au-dessus de la peinture, pas le JS (une règle à changer, pas un composant).
  const [cite] = useState(worldBackdropActif);
  useEffect(() => {
    if (cite) document.body.dataset.fond = "cite";else delete document.body.dataset.fond;
    return () => {
      delete document.body.dataset.fond;
    };
  }, [cite]);
  const bg = worldBackdrop(view);
  const bgDesktop = assetDeFond(`assets/backgrounds/${bg}-desktop.webp`);
  const bgMobile = assetDeFond(`assets/backgrounds/${bg}-mobile.webp`);
  const bgMobile2x = assetDeFond(`assets/backgrounds/${bg}-mobile@2x.webp`);
  const embers = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 26; i++) {
      arr.push({
        left: Math.random() * 100,
        dur: 7 + Math.random() * 9,
        delay: -Math.random() * 14,
        drift: Math.random() * 80 - 40 + "px",
        cy: Math.random() < 0.4,
        size: 2 + Math.random() * 2.5
      });
    }
    return arr;
  }, []);
  return /*#__PURE__*/React.createElement(React.Fragment, null, cite && /*#__PURE__*/React.createElement("picture", {
    className: "world-backdrop",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("source", {
    media: "(max-width: 700px)",
    srcSet: `${bgMobile} 1x, ${bgMobile2x} 2x`
  }), /*#__PURE__*/React.createElement("img", {
    src: bgDesktop,
    alt: "",
    draggable: false
  })), /*#__PURE__*/React.createElement("div", {
    className: "app-bg"
  }), /*#__PURE__*/React.createElement("div", {
    className: "embers"
  }, embers.map((e, i) => /*#__PURE__*/React.createElement("span", {
    key: i,
    className: cx("ember", e.cy && "cy"),
    style: {
      left: e.left + "%",
      width: e.size,
      height: e.size,
      animationDuration: e.dur + "s",
      animationDelay: e.delay + "s",
      "--drift": e.drift
    }
  }))));
}

// Le montant qui vient d'entrer ou de sortir, signé et coloré : un crédit se lit
// en vert, un débit en rouge. `position: absolute` côté CSS — il ne pousse rien,
// donc le bandeau ne se réagence pas à chaque mouvement.
function ChipDelta({
  delta
}) {
  if (!delta) return null;
  return /*#__PURE__*/React.createElement("span", {
    className: cx("chip-delta", delta > 0 ? "up" : "down")
  }, delta > 0 ? "+" : "−", fmt(Math.abs(delta)));
}

// Le sélecteur de langue vit à deux endroits : header (desktop) et bottom
// sheet « Plus » (mobile) — même rendu, extrait pour ne pas diverger.
function LangSwitch() {
  const {
    g,
    actions
  } = useFA();
  return /*#__PURE__*/React.createElement("div", {
    className: "lang-switch"
  }, [["FR", "FR"], ["EN", "EN"], ["ZH", "中文"]].map(([code, lbl]) => /*#__PURE__*/React.createElement("button", {
    key: code,
    className: g.lang === code ? "on" : "",
    onClick: () => actions.setLang(code)
  }, lbl)));
}

// Coquille mobile : le bandeau économie (jauges, cours DEX, tape, quiz) se
// replie derrière le header, le caret du Header pilote. L'état voyage par
// événement — Header et ce pli sont frères, et App a des early-returns qui
// interdisent d'y ajouter un hook sans risquer l'ordre des hooks.
function PoolsFold({
  children
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const h = e => setOpen(!!e.detail);
    window.addEventListener("fa:pools-open", h);
    return () => window.removeEventListener("fa:pools-open", h);
  }, []);
  return /*#__PURE__*/React.createElement("div", {
    className: cx("fa-pools", open && "open")
  }, children);
}

/* Réception d'un lien de liaison d'appareil (#link=XXXX-…) : le téléphone qui
   scanne le QR du PC arrive ici. Le hash est lu UNE fois puis effacé de la
   barre (il vaut un accès au compte : il ne doit pas survivre dans
   l'historique). Rien n'est réclamé sans un geste du joueur — et si ce
   navigateur porte déjà une session, on lui dit laquelle il remplace. */
function DeviceLinkClaimGate() {
  const {
    g,
    actions,
    toast
  } = useFA();
  const [code, setCode] = useState(BOOT_LINK_CODE);
  const [busy, setBusy] = useState(false);
  if (!code) return null;
  const claim = async () => {
    setBusy(true);
    // Consommé hors React, avant l'await : si App remonte la gate pendant le
    // claim (bascule vers la branche connectée), elle relit null et reste fermée.
    BOOT_LINK_CODE = null;
    const r = await actions.claimDeviceLink(code);
    setBusy(false);
    setCode(null);
    if (r.ok) {
      toast(I18N.t("DEVLINK_DONE"), "good");
      return;
    }
    if (r.reason === "invalid") {
      toast(I18N.t("DEVLINK_FAIL"), "bad");
      return;
    }
    if (r.reason === "session" || r.reason === "sync") {
      toast(I18N.t(r.reason === "session" ? "DEVLINK_SESSION" : "DEVLINK_SYNC"), "bad");
      return;
    }
    // réseau / serveur / rate : le code n'a pas été jugé faux — le dire tel quel.
    toast(I18N.t("DEVLINK_ERROR"), "bad");
  };
  return /*#__PURE__*/React.createElement(window.Modal, {
    onClose: () => setCode(null),
    accent: "var(--elec)",
    className: "fa-device-link-claim"
  }, /*#__PURE__*/React.createElement(window.SectionHead, {
    eyebrow: "\uD83D\uDCF1 LINK",
    title: I18N.t("DEVLINK_CLAIM_TITLE")
  }), /*#__PURE__*/React.createElement("div", {
    className: "muted mono",
    style: {
      fontSize: 13,
      marginBottom: 14
    }
  }, g.wallet ? I18N.t("DEVLINK_CLAIM_REPLACE", g.playerName || g.wallet) : I18N.t("DEVLINK_CLAIM_SUB")), /*#__PURE__*/React.createElement("button", {
    className: "btn btn-elec block lg",
    disabled: busy,
    onClick: claim
  }, I18N.t("DEVLINK_CLAIM_BTN")));
}

// Les plus petits soldes positifs demandent jusqu'à huit décimales.
function fbFmt(sats) {
  const v = (Number(sats) || 0) / 1e8;
  if (v === 0) return "0";
  if (v > 0 && v < 0.0001) return v.toFixed(8);
  return v >= 0.01 ? v.toFixed(4) : v.toFixed(6);
}

// Format COMPACT pour les chips du bandeau : « 1,25 M », « 10,5 k », « 950 ».
// Sur un téléphone, une montée de liquidité de sept chiffres poussait la rangée
// hors du cadre (fondateur, 25/10/2026) : la place se gagne en abrégeant, pas en
// rétrécissant la police. Le montant EXACT n'est jamais perdu — ChipAmount
// l'affiche en entier au clic, au-dessus du bandeau.
// Seuils volontairement bas (10 k, 1 M) : sous 10 000, la valeur exacte tient.
function abbr(n) {
  const v = Math.abs(Math.floor(Number(n) || 0));
  const s = x => {
    // Une décimale, sauf .0 qu'on jette : « 1,5 M » mais « 2 M ».
    const r = Math.round(x * 10) / 10;
    return (Number.isInteger(r) ? String(r) : r.toFixed(1)).replace(".", ",");
  };
  if (v >= 1e6) return s(v / 1e6) + " M";
  if (v >= 1e4) return s(v / 1e3) + " k";
  return fmt(v);
}
function fbCompact(sats) {
  const fb = (Number(sats) || 0) / 1e8;
  return fb > 0 && fb < 1 ? fbFmt(sats) : abbr(Math.round(fb));
}

// Montant d'un chip : compact par défaut, EXACT au clic (retour haptique/visuel
// par une bulle au-dessus du bandeau, refermée au tap ailleurs ou après 3 s).
// Pas de `title` en seul canal : sur téléphone, un title ne s'ouvre pas.
function ChipAmount({
  value,
  format = fmt,
  compactFormat = abbr
}) {
  const [open, setOpen] = useState(false);
  const exact = format(value);
  const compact = compactFormat(value);
  useEffect(() => {
    if (!open) return undefined;
    const fermer = () => setOpen(false);
    const t = setTimeout(fermer, 3000);
    window.addEventListener("pointerdown", fermer, {
      once: true
    });
    return () => {
      clearTimeout(t);
      window.removeEventListener("pointerdown", fermer);
    };
  }, [open]);
  return /*#__PURE__*/React.createElement("span", {
    className: "chip-amount-wrap"
  }, /*#__PURE__*/React.createElement("b", {
    className: "chip-amount",
    role: "button",
    tabIndex: 0,
    "aria-label": exact,
    onClick: e => {
      e.stopPropagation();
      setOpen(o => !o);
    },
    onKeyDown: e => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setOpen(o => !o);
      }
    }
  }, compact), open && /*#__PURE__*/React.createElement("span", {
    className: "chip-exact",
    role: "tooltip"
  }, exact));
}

// Badge 2D d'un chip : sprite figé des deux modèles 3D (mêmes caméra, lumières
// et pose de repos que le rendu temps réel), baké le 21/09/2026 — source dans
// l'historique de _bake-badges.html, fichiers assets/fa-badge.webp / fb-badge.webp.
// Pourquoi un sprite et plus un canvas : dans le bandeau mobile (« une ligne »,
// flex-wrap: nowrap), un canvas de 56 px débordait du chip et poussait la rangée
// hors du cadre ; trois contextes WebGL dans le header coûtaient aussi cher au
// premier écran. La taille redevient du CSS (56 px desktop, 16 px mobile via
// mobile.css) — donc contrôlable par écran, ce que le canvas interdisait.
function ChipBadge({
  src,
  alt
}) {
  return /*#__PURE__*/React.createElement("img", {
    className: "chip-badge",
    src: window.FA_ASSET_URL(src),
    alt: alt || "",
    width: 56,
    height: 56
  });
}
function Header({
  liquidPop = {
    n: 0,
    delta: 0
  },
  lockedPop = {
    n: 0,
    delta: 0
  }
}) {
  const {
    g,
    actions
  } = useFA();
  // Mobile : les deux chats deviennent des boutons du header (les bulles
  // flottantes recouvraient stats et boutons « Réclamer ») ; le badge de
  // non-lus du salon arrive par événement depuis RoomFab.
  const [poolsOpen, setPoolsOpen] = useState(false);
  const [roomUnread, setRoomUnread] = useState(0);
  // Le tiroir « Plus » (Nav) demande le pli des pools depuis la v402 : le caret
  // a quitté le bandeau en mobile. On écoute ici et on émet l'état (une seule
  // source, comme le caret desktop).
  useEffect(() => {
    const t = () => togglePools();
    window.addEventListener("fa:toggle-pools", t);
    return () => window.removeEventListener("fa:toggle-pools", t);
  }, []);
  // Liquidité FB (le FB DÉPOSÉ, celui qui se dépense dans la boutique) : MÊME source
  // que la case FB — GET /fb — jamais un second calcul, jamais un solde inventé : si
  // le serveur ne répond pas, le chip disparaît.
  //
  // Relecture A LA DEMANDE après un dépôt ou un achat réussi (événement
  // « fa:fb-liquidity » émis par FbCaseModal) : le cycle de 60 s reste le filet de
  // sécurité, mais il ne doit pas être le SEUL chemin — sinon le joueur lit le solde
  // d'avant son dépôt, juste après l'avoir fait.
  const [fbRead, setFbLiq] = useState(null);
  useEffect(() => {
    if (!g.wallet || !g.authToken) {
      setFbLiq(null);
      return undefined;
    }
    let vivant = true;
    const lire = async () => {
      try {
        const r = await fetch(`${API_URL}/fb?wallet=${encodeURIComponent(g.wallet)}`, {
          headers: {
            Authorization: `Bearer ${g.authToken}`
          }
        });
        const data = r.ok ? await r.json() : null;
        if (!vivant) return;
        setFbLiq(data ? {
          data,
          wallet: g.wallet
        } : null);
      } catch (e) {
        if (vivant) setFbLiq(null);
      }
    };
    lire();
    window.addEventListener("fa:fb-liquidity", lire);
    const id = setInterval(lire, 60000);
    return () => {
      vivant = false;
      window.removeEventListener("fa:fb-liquidity", lire);
      clearInterval(id);
    };
  }, [g.wallet, g.authToken]);
  const fbLiq = fbRead && fbRead.wallet === g.wallet ? fbRead.data : null;
  const fbValue = fbLiq?.fb_sats == null || fbLiq.fb_sats === "" ? NaN : Number(fbLiq.fb_sats);
  const fbPop = useVariationSolde(fbValue, g.authToken && !window.FA_LOCAL_PREVIEW ? g.wallet : null);
  // FB gagné au pot, pas ENCORE envoyé au wallet lié : état PARTAGÉ (components.jsx,
  // usePotEligibility), le même que la Fosse et le Wallet — le bandeau n'appelle donc
  // plus /wallet/fb-earned pour son compte. Ce n'est pas un solde de jeu mais un
  // paiement en route, et le « (+…) » du chip le dit.
  const potEtat = usePotEligibility(g.wallet, g.authToken);
  const fbEnAttente = potEtat && potEtat.status === "ok" ? Number(potEtat.fb_pending_sats) || 0 : 0;
  // Un quiz attend : point orange pulsant sur la pastille ❓. L'état vient de
  // QuizToast (fa:quiz-ready) — plus aucune bulle ne s'ouvre toute seule.
  const [quizReady, setQuizReady] = useState(false);
  useEffect(() => {
    const h = e => setRoomUnread(e.detail || 0);
    window.addEventListener("fa:room-unread", h);
    // Le compteur est calculé APRÈS le montage du header (premier poll) : on le
    // réclame, sinon la pastille n'apparaît qu'au message suivant.
    window.dispatchEvent(new CustomEvent("fa:room-unread-ask"));
    const ask = setInterval(() => window.dispatchEvent(new CustomEvent("fa:room-unread-ask")), 2000);
    const stopAsk = setTimeout(() => clearInterval(ask), 6000);
    const q = e => setQuizReady(!!e.detail);
    window.addEventListener("fa:quiz-ready", q);
    return () => {
      window.removeEventListener("fa:room-unread", h);
      window.removeEventListener("fa:quiz-ready", q);
      clearInterval(ask);
      clearTimeout(stopAsk);
    };
  }, []);
  const togglePools = () => setPoolsOpen(o => {
    const n = !o;
    window.dispatchEvent(new CustomEvent("fa:pools-open", {
      detail: n
    }));
    return n;
  });
  if (window.DesignHeader) return /*#__PURE__*/React.createElement(window.DesignHeader, {
    fbLiq: fbLiq,
    fbPending: fbEnAttente,
    roomUnread: roomUnread,
    quizReady: quizReady,
    liquidPop: liquidPop,
    lockedPop: lockedPop,
    fbPop: fbPop
  });
  return /*#__PURE__*/React.createElement("header", {
    className: "hdr"
  }, window.Emblem3D ? /*#__PURE__*/React.createElement("span", {
    className: "hdr-logo",
    style: {
      display: "inline-block"
    }
  }, /*#__PURE__*/React.createElement(window.Emblem3D, null)) : /*#__PURE__*/React.createElement("img", {
    className: "hdr-logo",
    src: "assets/LOGO_cut.webp",
    alt: "Fractal Arena"
  }), /*#__PURE__*/React.createElement("div", {
    className: "hdr-word"
  }, /*#__PURE__*/React.createElement("span", {
    className: "hdr-title"
  }, "FRACTAL ARENA"), /*#__PURE__*/React.createElement("span", {
    className: "hdr-sub"
  }, "AUTO-BATTLER ON-CHAIN")), window.FA_API_URL && window.FA_API_URL.includes("localhost") && /*#__PURE__*/React.createElement("span", {
    className: "pill mono",
    style: {
      background: "rgba(255,59,92,0.14)",
      border: "1px solid var(--alert)",
      color: "var(--alert)",
      fontSize: 10,
      letterSpacing: 2,
      padding: "3px 8px"
    }
  }, "LOCAL"), /*#__PURE__*/React.createElement(window.NewGroups, null), /*#__PURE__*/React.createElement("div", {
    className: "hdr-spacer"
  }), /*#__PURE__*/React.createElement("div", {
    className: "flex gap8 center wrap",
    style: {
      justifyContent: "flex-end"
    }
  }, /*#__PURE__*/React.createElement("span", {
    key: "lq" + liquidPop.n,
    className: cx("chip", "liquid", liquidPop.n > 0 && "pop")
  }, /*#__PURE__*/React.createElement(ChipBadge, {
    src: "assets/fa-badge.webp"
  }), window.FA_LOCAL_PREVIEW ? "—" : /*#__PURE__*/React.createElement(ChipAmount, {
    value: g.liquid
  }), /*#__PURE__*/React.createElement(ChipDelta, {
    delta: liquidPop.delta
  })), fbLiq && /*#__PURE__*/React.createElement("span", {
    className: "chip fb",
    title: I18N.t("FB_CHIP_TITLE")
  }, /*#__PURE__*/React.createElement(ChipBadge, {
    src: "assets/fb-badge.webp",
    alt: ""
  }), /*#__PURE__*/React.createElement(ChipAmount, {
    value: fbValue,
    format: fbFmt,
    compactFormat: fbCompact
  }), fbEnAttente > 0 && /*#__PURE__*/React.createElement("span", {
    className: "chip-lbl",
    title: I18N.t("FB_POT_PEND_TITLE"),
    style: {
      color: "var(--text-dim)"
    }
  }, "(+", fbFmt(fbEnAttente), ")")), g.locked > 0 && /*#__PURE__*/React.createElement("span", {
    key: "lk" + lockedPop.n,
    className: cx("chip", "locked", lockedPop.n > 0 && "pop")
  }, /*#__PURE__*/React.createElement(ChipBadge, {
    src: "assets/fa-padlock.webp",
    alt: ""
  }), /*#__PURE__*/React.createElement(ChipAmount, {
    value: g.locked
  }), /*#__PURE__*/React.createElement(ChipDelta, {
    delta: lockedPop.delta
  })), "        ", /*#__PURE__*/React.createElement(LangSwitch, null), /*#__PURE__*/React.createElement("button", {
    className: "btn ghost sm tut-help",
    title: I18N.t("TUT_HELP"),
    "aria-label": I18N.t("TUT_HELP"),
    onClick: () => window.dispatchEvent(new Event("fa-open-tutorial"))
  }, "?"), /*#__PURE__*/React.createElement("div", {
    className: "hdr-mtools"
  }, g.wallet && /*#__PURE__*/React.createElement("button", {
    className: "hdr-mbtn",
    "aria-label": I18N.t("QUIZ_FAB_LABEL"),
    onClick: () => window.dispatchEvent(new Event("fa:open-quiz"))
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }, "\u2753"), quizReady && /*#__PURE__*/React.createElement("span", {
    className: "hdr-mdot",
    "aria-hidden": "true"
  })), /*#__PURE__*/React.createElement("button", {
    className: "hdr-mbtn",
    "aria-label": I18N.t("CHAT_FAB_LABEL"),
    onClick: () => window.dispatchEvent(new Event("fa:open-chat"))
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }, "\uD83D\uDCAC")), /*#__PURE__*/React.createElement("button", {
    className: "hdr-mbtn",
    "aria-label": I18N.t("ROOM_FAB_LABEL"),
    onClick: () => window.dispatchEvent(new Event("fa:open-room"))
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }, "\uD83D\uDC65"), roomUnread > 0 && /*#__PURE__*/React.createElement("span", {
    className: "hdr-mbadge"
  }, roomUnread > 9 ? "9+" : roomUnread)), /*#__PURE__*/React.createElement("button", {
    className: cx("hdr-mbtn", "hdr-mcaret", poolsOpen && "on"),
    "aria-label": I18N.t("DS_MENU_POOLS"),
    "aria-expanded": poolsOpen,
    onClick: togglePools
  }, poolsOpen ? "▲" : "▼"))));
}

// Verrou du rail de la première session, publié par guide.jsx (window.FA_GUIDE_LOCK
// + événement « fa-guide-lock »). Un seul calcul, dans guide-ui.js : ici on ne fait
// que peindre les onglets fermés — la garde réelle est dans actions.setView, pour
// qu'aucun bouton d'écran ne puisse la contourner.
function useGuideLock() {
  const lire = () => window.FA_GUIDE_LOCK || {
    on: false,
    views: [],
    step: null,
    label: ""
  };
  const [lock, setLock] = useState(lire);
  useEffect(() => {
    const maj = () => setLock(lire());
    window.addEventListener("fa-guide-lock", maj);
    maj();
    return () => window.removeEventListener("fa-guide-lock", maj);
  }, []);
  return lock;
}

// Un logement de la nav mobile : socket hexagonal à ratio fixe, entièrement
// dessiné en CSS (clip-path + dégradés) — aucun bitmap, rien qui puisse
// s'étirer ou pixelliser.
function MnavSlot({
  active,
  icon,
  glyph,
  label,
  badge,
  onClick,
  locked
}) {
  return /*#__PURE__*/React.createElement("button", {
    className: cx("fa-mnav-slot", active && "on", locked && "locked"),
    "aria-disabled": locked ? "true" : undefined,
    onClick: onClick
  }, /*#__PURE__*/React.createElement("span", {
    className: "fa-mnav-socket"
  }, icon ? /*#__PURE__*/React.createElement("img", {
    className: "fa-mnav-ico",
    src: icon,
    alt: "",
    "aria-hidden": "true",
    draggable: "false"
  }) : /*#__PURE__*/React.createElement("span", {
    className: "fa-mnav-glyph",
    "aria-hidden": "true"
  }, glyph), badge ? /*#__PURE__*/React.createElement("span", {
    className: "fa-mnav-badge"
  }, badge) : null), /*#__PURE__*/React.createElement("span", {
    className: "fa-mnav-label"
  }, label));
}
function Nav() {
  const {
    g,
    actions
  } = useFA();
  // Le tiroir « Plus » porte aussi les outils du bandeau mobile (quiz, support,
  // salon, pli des pools) : la rangée du header ne laisse plus la place au logo
  // ni au nom du jeu. Le Header reste la SOURCE de ces états — on les écoute
  // ici, on ne les recalcule pas.
  const [roomUnread, setRoomUnread] = useState(0);
  const [quizReady, setQuizReady] = useState(false);
  // Le caret des pools vit ici depuis la v402 : il lui faut SON état, sinon on
  // lit `poolsOpen` sans l'avoir déclaré — ReferenceError, et React démonte
  // tout l'arbre (écran blanc au tap sur « Plus »). Le Header reste la source
  // du pli ; ici on n'affiche que la flèche.
  const [poolsOpen, setPoolsOpen] = useState(false);
  useEffect(() => {
    const r = e => setRoomUnread(e.detail || 0);
    const q = e => setQuizReady(!!e.detail);
    const p = e => setPoolsOpen(!!e.detail);
    window.addEventListener("fa:room-unread", r);
    window.addEventListener("fa:quiz-ready", q);
    window.addEventListener("fa:pools-open", p);
    return () => {
      window.removeEventListener("fa:room-unread", r);
      window.removeEventListener("fa:quiz-ready", q);
      window.removeEventListener("fa:pools-open", p);
    };
  }, []);
  // Mobile : 4 onglets principaux + « Plus » (bottom sheet avec le reste).
  const [sheetOpen, setSheetOpen] = useState(false);
  // Chiffres du bouton « jauges » du tiroir (25/10/2026) : rachat en cours / plafond et
  // cagnotte à pourvoir. Lus sur les mêmes routes publiques que le bandeau, à son ouverture
  // seulement — le tiroir est un geste rare, deux requêtes ne pèsent rien.
  const [nums, setNums] = useState(null);
  useEffect(() => {
    if (!sheetOpen) return;
    let vivant = true;
    (async () => {
      const [rb, ph] = await Promise.all([fetch(API_URL + "/buyback/status").then(r => r.ok ? r.json() : null).catch(() => null), fetch(API_URL + "/pot/history?instance=human&limit=1").then(r => r.ok ? r.json() : null).catch(() => null)]);
      if (!vivant) return;
      const hum = rb && rb.buyback && rb.buyback.pools && rb.buyback.pools.human || {};
      const cap = Number(hum.buyback && hum.buyback.threshold || 0);
      const r = Number(hum.buyback && hum.buyback.total || 0);
      // Cagnotte = ce qui n'a pas encore été tiré : plafond de la semaine × jours restants.
      const p = Number(hum.pot && hum.pot.total || 0);
      const pcap = Number(hum.pot && hum.pot.threshold || 0);
      if (!cap && !p) return;
      setNums({
        r,
        cap: cap || pcap,
        pot: p,
        k: x => x >= 1000 ? (x / 1000).toFixed(x >= 10000 ? 0 : 1) + " k" : String(x)
      });
    })();
    return () => {
      vivant = false;
    };
  }, [sheetOpen]);
  const tabs = [["team", "NAV_TEAM"], ["fosse", "NAV_FOSSE"], ["arene", "NAV_ARENE"], ["campaign", "NAV_CAMPAIGN"], ["tour", "NAV_TOUR"], ["expeditions", "NAV_EXPEDITIONS"], ["quests", "NAV_QUESTS"], ["academie", "NAV_ACADEMIE"], ["forge", "NAV_FORGE"], ["market", "NAV_MARKET"], ["wallet", "NAV_WALLET"], ["boosts", "NAV_BOOSTS"], ["perso", "NAV_PERSO"], ["leaderboard", "NAV_LEADERBOARD"], ["minage", "NAV_MINAGE"], ["options", "NAV_OPTIONS"]];
  const MAIN = ["team", "fosse", "campaign", "forge"];
  const more = tabs.filter(([k]) => !MAIN.includes(k));
  // Rail : les onglets hors de l'étape en cours sont peints comme fermés (et le
  // sont vraiment — actions.setView refuse). Le calcul vit dans guide-ui.js.
  const lock = useGuideLock();
  const bloque = k => !!(lock.on && !lock.views.includes(k));
  const go = k => {
    if (window.FA_SFX) window.FA_SFX.play("tab");
    actions.setView(k);
    setSheetOpen(false);
  };
  // Le résultat du quiz propose la fiche correspondante : ce composant-ci porte la
  // navigation, donc c'est lui qui bascule l'écran (l'Académie lit le module).
  useEffect(() => {
    const versAcademie = () => go("academie");
    window.addEventListener("fa:academy-module", versAcademie);
    return () => window.removeEventListener("fa:academy-module", versAcademie);
  }, []);
  const areneBadge = g.pvp && g.pvp.attacksUnseen > 0 ? g.pvp.attacksUnseen : 0;
  // Pastille Expéditions : dérivée des ends_at connus (aucun poll réseau) — un
  // tick de 30 s suffit pour qu'elle s'allume pendant qu'on joue ailleurs, et
  // il ne tourne que si une expédition COURT encore (déjà prêtes = compte figé,
  // rien à re-calculer).
  const [, setExpTick] = useState(0);
  const XU = window.FA_EXPEDITIONS_UI;
  const hasRunning = (g.expeditions || []).some(e => XU.statusOf(e, Date.now() + (g.expNowOffset || 0)) === "running");
  useEffect(() => {
    if (!hasRunning) return undefined;
    const t = setInterval(() => setExpTick(n => n + 1), 30000);
    return () => clearInterval(t);
  }, [hasRunning]);
  // Même prédicat que l'écran (statusOf) : une seule définition de « prête ».
  const expNow = Date.now() + (g.expNowOffset || 0);
  const expReady = (g.expeditions || []).filter(e => XU.statusOf(e, expNow) === "ready").length;
  if (window.DesignNav) return /*#__PURE__*/React.createElement(window.DesignNav, {
    go: go,
    blocked: bloque,
    areneBadge: areneBadge,
    expReady: expReady
  });
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("nav", {
    className: "nav"
  }, tabs.filter(([k]) => (window.NewInterface.GROUPS.find(x => x[2].includes(g.view)) || window.NewInterface.GROUPS[0])[2].includes(k)).map(([k, key]) => /*#__PURE__*/React.createElement("button", {
    key: k,
    className: cx("nav-tab", g.view === k && "on", bloque(k) && "locked"),
    onClick: () => go(k),
    "aria-disabled": bloque(k) ? "true" : undefined,
    title: bloque(k) ? lock.label : undefined
  }, /*#__PURE__*/React.createElement("img", {
    className: "nav-icon",
    src: k === "minage" ? window.FA_ASSET_URL("assets/nav-icons/minage.svg") : `assets/nav-icons/${k}.png?v=216`,
    alt: "",
    "aria-hidden": "true",
    draggable: "false"
  }), /*#__PURE__*/React.createElement("span", {
    className: "nav-label"
  }, I18N.t(key)), k === "arene" && areneBadge > 0 && /*#__PURE__*/React.createElement("span", {
    className: "nav-badge",
    style: {
      marginLeft: 4,
      background: "var(--alert)",
      color: "#fff",
      borderRadius: 9,
      fontSize: 10,
      padding: "0 5px",
      fontWeight: 700
    }
  }, areneBadge), k === "expeditions" && expReady > 0 && /*#__PURE__*/React.createElement("span", {
    className: "nav-badge",
    style: {
      marginLeft: 4,
      background: "var(--fire)",
      color: "#180a02",
      borderRadius: 9,
      fontSize: 10,
      padding: "0 5px",
      fontWeight: 700
    }
  }, expReady)))), /*#__PURE__*/React.createElement("nav", {
    className: "fa-mnav"
  }, /*#__PURE__*/React.createElement("span", {
    className: "fa-mnav-liseret",
    "aria-hidden": "true"
  }), MAIN.map(k => {
    const key = tabs.find(([t]) => t === k)[1];
    return /*#__PURE__*/React.createElement(MnavSlot, {
      key: k,
      active: g.view === k,
      icon: `assets/nav-icons/${k}.png?v=216`,
      label: I18N.t(key),
      badge: k === "arene" ? areneBadge : 0,
      onClick: () => go(k)
    });
  }), /*#__PURE__*/React.createElement(MnavSlot, {
    active: more.some(([k]) => g.view === k),
    glyph: "\u2630",
    label: I18N.t("NAV_MORE")
    /* Deux signaux, un seul logement. Sur téléphone, la rangée d'outils du
       header (et donc sa pastille) vit DANS ce tiroir : sans ce badge, un
       message non lu ne s'annonçait nulle part avant d'ouvrir « Plus » —
       constat fondateur 31/10/2026. Un message est plus urgent qu'une
       expédition prête : il prend la place, sinon on montre les expéditions. */,
    badge: roomUnread > 0 ? roomUnread > 9 ? "9+" : roomUnread : expReady,
    onClick: () => {
      if (window.FA_SFX) window.FA_SFX.play("tab");
      setSheetOpen(true);
    },
    locked: more.every(([k]) => bloque(k))
  })), sheetOpen && /*#__PURE__*/React.createElement("div", {
    className: "fa-sheet-overlay",
    onClick: () => setSheetOpen(false)
  }, /*#__PURE__*/React.createElement("div", {
    className: "fa-sheet",
    onClick: e => e.stopPropagation()
  }, /*#__PURE__*/React.createElement("div", {
    className: "fa-sheet-head"
  }, /*#__PURE__*/React.createElement("span", {
    className: "fa-sheet-eyebrow"
  }, I18N.t("NAV_MORE")), /*#__PURE__*/React.createElement("button", {
    className: "fa-sheet-close",
    onClick: () => setSheetOpen(false),
    "aria-label": I18N.t("CLOSE")
  }, "\u2715")), /*#__PURE__*/React.createElement("div", {
    className: "fa-sheet-grid"
  }, more.map(([k, key]) => /*#__PURE__*/React.createElement("button", {
    key: k,
    className: cx("fa-sheet-item", g.view === k && "on", bloque(k) && "locked"),
    onClick: () => go(k),
    "aria-disabled": bloque(k) ? "true" : undefined
  }, /*#__PURE__*/React.createElement("img", {
    src: k === "minage" ? window.FA_ASSET_URL("assets/nav-icons/minage.svg") : `assets/nav-icons/${k}.png?v=216`,
    alt: "",
    "aria-hidden": "true",
    draggable: "false"
  }), /*#__PURE__*/React.createElement("span", null, I18N.t(key)), k === "expeditions" && expReady > 0 && /*#__PURE__*/React.createElement("span", {
    className: "fa-sheet-dot",
    "aria-hidden": "true"
  })))), /*#__PURE__*/React.createElement("div", {
    className: "fa-sheet-tools"
  }, g.wallet && /*#__PURE__*/React.createElement("button", {
    className: "hdr-mbtn",
    "aria-label": I18N.t("QUIZ_FAB_LABEL"),
    onClick: () => {
      setSheetOpen(false);
      window.dispatchEvent(new Event("fa:open-quiz"));
    }
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }, "\u2753"), quizReady && /*#__PURE__*/React.createElement("span", {
    className: "hdr-mdot",
    "aria-hidden": "true"
  })), /*#__PURE__*/React.createElement("button", {
    className: "hdr-mbtn",
    "aria-label": I18N.t("CHAT_FAB_LABEL"),
    onClick: () => {
      setSheetOpen(false);
      window.dispatchEvent(new Event("fa:open-chat"));
    }
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }, "\uD83D\uDCAC")), /*#__PURE__*/React.createElement("button", {
    className: "hdr-mbtn",
    "aria-label": I18N.t("ROOM_FAB_LABEL"),
    onClick: () => {
      setSheetOpen(false);
      window.dispatchEvent(new Event("fa:open-room"));
    }
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }, "\uD83D\uDC65"), roomUnread > 0 && /*#__PURE__*/React.createElement("span", {
    className: "hdr-mbadge"
  }, roomUnread > 9 ? "9+" : roomUnread)), /*#__PURE__*/React.createElement("button", {
    className: "hdr-mbtn",
    "aria-label": I18N.t("TUT_HELP"),
    "data-fa": "howto-open-sheet",
    onClick: () => {
      setSheetOpen(false);
      window.dispatchEvent(new Event("fa-open-tutorial"));
    }
  }, "?"), /*#__PURE__*/React.createElement("button", {
    className: cx("hdr-mbtn", "hdr-mcaret", poolsOpen && "on"),
    "aria-label": I18N.t("POOLS_FOLD_LABEL"),
    onClick: () => {
      setSheetOpen(false);
      window.dispatchEvent(new Event("fa:toggle-pools"));
    }
  }, "\u25BE")), /*#__PURE__*/React.createElement("button", {
    className: "btn block fa-sheet-pools",
    "data-fa": "pools-open-sheet",
    onClick: () => {
      setSheetOpen(false);
      window.dispatchEvent(new Event("fa:toggle-pools"));
    }
  }, I18N.t("POOLS_OPEN_LABEL"), /*#__PURE__*/React.createElement("span", {
    className: "mono fa-sheet-pools-n",
    "data-fa": "pools-sheet-nums"
  }, nums ? (nums.cap ? nums.k(nums.r) + " / " + nums.k(nums.cap) : "") + (nums.cap && nums.pot ? " · " : "") + (nums.pot ? nums.k(nums.pot) + " FA" : "") : "")), /*#__PURE__*/React.createElement("div", {
    className: "fa-sheet-foot"
  }, /*#__PURE__*/React.createElement(LangSwitch, null), /*#__PURE__*/React.createElement("div", {
    className: "legal-links legal-links-sheet"
  }, /*#__PURE__*/React.createElement("a", {
    href: "mentions-legales.html"
  }, I18N.t("LEGAL_NOTICE")), /*#__PURE__*/React.createElement("a", {
    href: "confidentialite.html"
  }, I18N.t("LEGAL_PRIVACY")), /*#__PURE__*/React.createElement("a", {
    href: "cgu.html"
  }, I18N.t("LEGAL_TERMS"))), /*#__PURE__*/React.createElement("button", {
    className: "btn ghost sm",
    onClick: () => {
      setSheetOpen(false);
      window.dispatchEvent(new Event("fa-open-tutorial"));
    }
  }, "? ", I18N.t("TUT_HELP"))))));
}
function Onboarding({
  onAccountCreated
}) {
  const {
    actions,
    toast
  } = useFA();
  // Quelle action est en cours : null | "create" | "connect".
  // Un booléen partagé ne suffit pas — il bloque bien les boutons, mais il
  // ne dit pas LAQUELLE tourne, et « Création… » s'affichait alors sur « Jouer
  // maintenant » quand le joueur cliquait « J'ai déjà un wallet » (constaté en
  // prod le 28/07). Voir aussi que tout bouton reste gardé par `busy`, sinon un
  // double-clic créerait deux comptes dont un orphelin.
  //
  // « Saisir une adresse manuellement » n'existe plus (2026-08-18) : une
  // adresse tapée ne peut PAS connecter — sans signature le serveur refuse
  // (anti-IDOR), et le chemin fabriquait alors un compte local fantôme. Avec
  // extension il ne faisait rien de plus que « J'ai déjà un wallet ». Le user
  // l'a vécu avec son wallet principal : « ça m'a créé un compte ».
  const [busy, setBusy] = useState(null);
  const [recovering, setRecovering] = useState(false);
  // Aide affichée quand on clique « J'ai déjà UniSat » sans provider disponible.
  const [besoinExtension, setBesoinExtension] = useState(false);
  // L'extension UniSat peut s'injecter APRÈS le premier rendu — constaté sur la
  // landing : un joueur qui l'a installée lisait « Pas encore UniSat ? L'installer »
  // parce que `hasWallet` était figé au montage. On relit la présence du provider
  // quelques instants, puis à chaque retour sur l'onglet (installation à chaud,
  // extension activée entre-temps, rechargement refusé).
  const [hasWallet, setHasWallet] = useState(() => HAS_UNISAT());
  useEffect(() => {
    if (hasWallet) return undefined;
    const relire = () => {
      if (HAS_UNISAT()) setHasWallet(true);
    };
    const minuteries = [50, 250, 600, 1200, 2500].map(ms => setTimeout(relire, ms));
    window.addEventListener("focus", relire);
    document.addEventListener("visibilitychange", relire);
    return () => {
      minuteries.forEach(clearTimeout);
      window.removeEventListener("focus", relire);
      document.removeEventListener("visibilitychange", relire);
    };
  }, [hasWallet]);
  const mobile = IS_MOBILE();
  async function connectUnisat() {
    // La détection peut être muette (extension installée mais provider pas encore
    // injecté : mesuré sur un profil neuf et en local, `window.unisat` absent).
    // Plutôt qu'un toast d'échec sec, on ouvre l'aide à l'endroit du clic.
    if (!HAS_UNISAT()) {
      setBesoinExtension(true);
      return;
    }
    setBusy("connect");
    let r;
    try {
      r = await actions.connectUnisat();
    } finally {
      setBusy(null);
    }
    if (!r.ok) toast(I18N.t("OB_CONNECT_FAIL"), "bad");
  }
  // Entrée sans friction : on crée le compte, puis on remonte les secrets vers App —
  // createAccount() pose déjà g.wallet, donc Onboarding peut être démonté au rendu
  // suivant. L'écran des secrets vit au niveau du shell (App), pas ici, pour lui survivre.
  async function playNow() {
    setBusy("create");
    let r;
    try {
      r = await actions.createAccount();
    } finally {
      setBusy(null);
    }
    if (!r.ok) {
      toast(I18N.t("ACC_CREATE_FAIL"), "bad");
      return;
    }
    onAccountCreated && onAccountCreated({
      recovery_code: r.recovery_code
    });
  }
  const arrow = /*#__PURE__*/React.createElement("svg", {
    className: "entry-arrow",
    viewBox: "0 0 24 24",
    fill: "none",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M5 12h14m-6-6 6 6-6 6",
    stroke: "currentColor",
    strokeWidth: "1.5",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }));
  const walletIcon = /*#__PURE__*/React.createElement("svg", {
    className: "entry-action-icon",
    viewBox: "0 0 24 24",
    fill: "none",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M4 6.5V6a2 2 0 0 1 2-2h12v4M4 6.5A1.5 1.5 0 0 0 5.5 8H20v12H6a2 2 0 0 1-2-2V6.5ZM20 12h-5v4h5",
    stroke: "currentColor",
    strokeWidth: "1.5",
    strokeLinejoin: "round"
  }));
  const recoveryIcon = /*#__PURE__*/React.createElement("svg", {
    className: "entry-action-icon",
    viewBox: "0 0 24 24",
    fill: "none",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M14 14a5 5 0 1 0-4-4L3 17v4h4v-3h3l4-4Z",
    stroke: "currentColor",
    strokeWidth: "1.5",
    strokeLinejoin: "round"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "16",
    cy: "8",
    r: "1",
    fill: "currentColor"
  }));
  return /*#__PURE__*/React.createElement("main", {
    className: "entry-screen",
    lang: I18N.getLang() === "ZH" ? "zh-CN" : I18N.getLang().toLowerCase()
  }, /*#__PURE__*/React.createElement("div", {
    className: "entry-backdrop",
    "aria-hidden": "true"
  }), /*#__PURE__*/React.createElement("header", {
    className: "entry-header"
  }, /*#__PURE__*/React.createElement("div", {
    className: "lang-switch entry-languages",
    role: "group",
    "aria-label": I18N.t("ENTRY_LANGUAGE")
  }, [["FR", "Français"], ["EN", "English"], ["ZH", "中文"]].map(([code, lbl]) => /*#__PURE__*/React.createElement("button", {
    key: code,
    className: I18N.getLang() === code ? "on" : "",
    "aria-pressed": I18N.getLang() === code,
    onClick: () => actions.setLang(code)
  }, lbl)))), /*#__PURE__*/React.createElement("div", {
    className: "entry-layout"
  }, /*#__PURE__*/React.createElement("section", {
    className: "entry-hero",
    "aria-labelledby": "entry-title"
  }, /*#__PURE__*/React.createElement("p", {
    className: "entry-eyebrow"
  }, I18N.t("ENTRY_KICKER")), /*#__PURE__*/React.createElement("h1", {
    className: "entry-title",
    id: "entry-title"
  }, /*#__PURE__*/React.createElement("span", null, "FRACTAL"), /*#__PURE__*/React.createElement("span", null, "ARENA")), /*#__PURE__*/React.createElement("div", {
    className: "entry-insignia"
  }, /*#__PURE__*/React.createElement("span", {
    className: "entry-insignia-mark",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/LOGO_cut.webp",
    alt: "",
    width: "54",
    height: "54"
  })), /*#__PURE__*/React.createElement("p", {
    className: "entry-manifesto"
  }, /*#__PURE__*/React.createElement("span", null, I18N.t("ENTRY_MANIFESTO_SETUP")), " ", /*#__PURE__*/React.createElement("strong", null, I18N.t("ENTRY_MANIFESTO_VERDICT"))))), /*#__PURE__*/React.createElement("section", {
    className: "entry-panel",
    "aria-labelledby": "entry-panel-title",
    "aria-busy": !!busy
  }, /*#__PURE__*/React.createElement("div", {
    className: "entry-panel-heading"
  }, /*#__PURE__*/React.createElement("span", {
    className: "entry-eyebrow"
  }, I18N.t("ENTRY_NEW")), /*#__PURE__*/React.createElement("h2", {
    className: "h1 entry-panel-title",
    id: "entry-panel-title",
    "aria-label": I18N.t("ENTRY_TITLE")
  }, I18N.t("ENTRY_TITLE").split(/([’'])/).map((part, index) => /^[’']$/.test(part) ? /*#__PURE__*/React.createElement("span", {
    className: "entry-apostrophe",
    key: index
  }, part) : part))), /*#__PURE__*/React.createElement("p", {
    className: "entry-description",
    id: "entry-create-description"
  }, I18N.t("ACC_PLAY_NOW_SUB")), /*#__PURE__*/React.createElement("div", {
    className: "entry-create"
  }, /*#__PURE__*/React.createElement("button", {
    className: "btn btn-fire block lg",
    disabled: !!busy,
    onClick: playNow,
    "aria-describedby": "entry-create-description entry-gift"
  }, /*#__PURE__*/React.createElement("span", {
    "aria-live": "polite"
  }, busy === "create" ? I18N.t("ACC_CREATING") : I18N.t("ACC_PLAY_NOW")), arrow)), /*#__PURE__*/React.createElement("div", {
    className: "entry-gift",
    id: "entry-gift"
  }, /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 24 24",
    fill: "none",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M4 10h16v11H4V10ZM3 6h18v4H3V6Zm9 0v15M12 6H8.5A2.5 2.5 0 1 1 11 3.5L12 6Zm0 0h3.5A2.5 2.5 0 1 0 13 3.5L12 6Z",
    stroke: "currentColor",
    strokeWidth: "1.4",
    strokeLinejoin: "round"
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", null, I18N.t("ENTRY_LOADOUT")), /*#__PURE__*/React.createElement("ul", null, /*#__PURE__*/React.createElement("li", null, /*#__PURE__*/React.createElement("strong", null, fmt(D.ECON.WELCOME_LOCKED)), " ", I18N.t("ENTRY_LOCKED_FA")), /*#__PURE__*/React.createElement("li", null, /*#__PURE__*/React.createElement("strong", null, fmt(D.ECON.FREE_FIGHTS_PER_DAY)), " ", I18N.t("ENTRY_FREE_FIGHTS"))))), /*#__PURE__*/React.createElement("div", {
    className: "entry-divider"
  }, /*#__PURE__*/React.createElement("span", null, I18N.t("ENTRY_RETURN"))), /*#__PURE__*/React.createElement("div", {
    className: "entry-wallet"
  }, mobile ? /*#__PURE__*/React.createElement(React.Fragment, null, hasWallet ? /*#__PURE__*/React.createElement("button", {
    className: "btn block",
    disabled: !!busy,
    onClick: connectUnisat,
    "aria-describedby": "entry-wallet-description"
  }, walletIcon, /*#__PURE__*/React.createElement("span", {
    "aria-live": "polite"
  }, busy === "connect" ? I18N.t("ENTRY_CONNECTING") : I18N.t("ACC_HAVE_WALLET")), arrow) : /*#__PURE__*/React.createElement("button", {
    className: "btn block",
    disabled: !!busy,
    onClick: OPEN_IN_UNISAT,
    "aria-describedby": "entry-wallet-description"
  }, walletIcon, /*#__PURE__*/React.createElement("span", null, I18N.t("OB_OPEN_UNISAT_BTN")), arrow), /*#__PURE__*/React.createElement("p", {
    className: "entry-help",
    id: "entry-wallet-description"
  }, I18N.t(hasWallet ? "ACC_HAVE_WALLET_SUB" : "OB_OPEN_UNISAT_SUB"))) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("button", {
    className: "btn block",
    disabled: !!busy,
    onClick: connectUnisat,
    "aria-describedby": "entry-wallet-description"
  }, walletIcon, /*#__PURE__*/React.createElement("span", {
    "aria-live": "polite"
  }, busy === "connect" ? I18N.t("ENTRY_CONNECTING") : I18N.t("ACC_HAVE_WALLET")), arrow), /*#__PURE__*/React.createElement("p", {
    className: "entry-help",
    id: "entry-wallet-description"
  }, I18N.t("ACC_HAVE_WALLET_SUB")), besoinExtension && /*#__PURE__*/React.createElement("div", {
    className: "acc-warn entry-wallet-help",
    "aria-live": "polite"
  }, /*#__PURE__*/React.createElement("div", null, I18N.t("ACC_LINK_DESKTOP_ONLY")), /*#__PURE__*/React.createElement("a", {
    className: "btn btn-elec block",
    style: {
      marginTop: 10,
      textAlign: "center"
    },
    href: "https://unisat.io/download",
    target: "_blank",
    rel: "noopener noreferrer"
  }, "\u2913 ", I18N.t("OB_INSTALL_EXT_BTN")), /*#__PURE__*/React.createElement("p", {
    className: "entry-help"
  }, I18N.t("ACC_LINK_INSTALL_HINT")), /*#__PURE__*/React.createElement("button", {
    className: "entry-install",
    onClick: () => window.location.reload()
  }, I18N.t("ACC_LINK_RELOAD"))), !hasWallet && !besoinExtension && /*#__PURE__*/React.createElement("div", {
    className: "entry-install-wrap"
  }, /*#__PURE__*/React.createElement("a", {
    className: "entry-install",
    href: "https://unisat.io/download",
    target: "_blank",
    rel: "noopener noreferrer"
  }, I18N.t("ACC_NO_UNISAT"))))), /*#__PURE__*/React.createElement("div", {
    className: "entry-recovery"
  }, mobile && !hasWallet ? /*#__PURE__*/React.createElement("button", {
    className: "btn block",
    disabled: !!busy,
    onClick: () => setRecovering(true)
  }, recoveryIcon, /*#__PURE__*/React.createElement("span", null, I18N.t("ACC_ALREADY_LINKED")), arrow) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("button", {
    className: "btn ghost sm block",
    disabled: !!busy,
    onClick: () => setRecovering(true),
    "aria-describedby": "entry-recover-description"
  }, recoveryIcon, /*#__PURE__*/React.createElement("span", null, I18N.t("ACC_RECOVER_LINK")), arrow), /*#__PURE__*/React.createElement("p", {
    className: "entry-help",
    id: "entry-recover-description"
  }, I18N.t("ACC_RECOVER_HINT")))))), /*#__PURE__*/React.createElement("footer", {
    className: "entry-footer"
  }, /*#__PURE__*/React.createElement("span", null, "FRACTAL ARENA / FRACTAL BITCOIN"), /*#__PURE__*/React.createElement("div", {
    className: "legal-links"
  }, /*#__PURE__*/React.createElement("a", {
    href: "mentions-legales.html"
  }, I18N.t("LEGAL_NOTICE")), /*#__PURE__*/React.createElement("a", {
    href: "confidentialite.html"
  }, I18N.t("LEGAL_PRIVACY")), /*#__PURE__*/React.createElement("a", {
    href: "cgu.html"
  }, I18N.t("LEGAL_TERMS")))), recovering && /*#__PURE__*/React.createElement(window.RecoverScreen, {
    onClose: () => setRecovering(false)
  }));
}
function Toasts({
  toasts
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "toast-wrap"
  }, toasts.map(t => /*#__PURE__*/React.createElement("div", {
    key: t.id,
    className: cx("toast", t.kind)
  }, t.msg)));
}

// Jalon de diagnostic : situe la fin de l'exécution des scripts. Tout ce qui se
// passe avant est du chargement, tout ce qui suit est de l'application.
window.FA_DIAG && window.FA_DIAG.marque('react-monte');
function previewStartView() {
  const view = new URLSearchParams(location.search).get("view");
  return view === "histoire" ? "campaign" : view || "team";
}
function LocalPreview() {
  const citadelle = new URLSearchParams(location.search).get('citadelle') === '1';
  function previewRoster(fusions, rank) {
    const types = Object.keys(D.FUSION_ART_TYPES);
    return fusions ? types.flatMap(primary => types.filter(secondary => secondary !== primary).map(secondary => ({
      ...D.mintBeast(D.TYPE_LABEL[primary] + '-1', 'Rare', null, rank),
      id: 'preview-' + primary + '-' + secondary,
      fusion_art: {
        primary,
        secondary
      }
    }))) : ['HashByte', 'Miner', 'Ledger', 'Network', 'Block', 'Genesis'].map((name, i) => ({
      ...D.mintBeast(name + '-1', 'Common', i + 1, rank),
      id: 'preview-' + i
    }));
  }
  const [g, setG] = useState(() => {
    const params = new URLSearchParams(location.search),
      requested = (params.get('lang') || 'FR').toUpperCase(),
      lang = ['FR', 'EN', 'ZH'].includes(requested) ? requested : 'FR';
    I18N.setLang(lang);
    const roster = previewRoster(params.get('fusions') === '1', D.RANK_LIST.includes(params.get('rank')) ? params.get('rank') : 'C');
    return {
      ...freshState(),
      ...window.FA_PREVIEW_FORGE.seed(),
      lang,
      view: previewStartView(),
      roster,
      selected: [roster[0].id, roster[4].id, roster[2].id],
      options: {
        sound: false,
        speed: 1
      },
      playerName: '',
      wallet: null
    };
  });
  const [message, renderMessage] = useState('');
  const messageTimer = useRef(null);
  const setMessage = useCallback(text => {
    if (messageTimer.current !== null) clearTimeout(messageTimer.current);
    messageTimer.current = null;
    renderMessage(text);
    if (text) messageTimer.current = setTimeout(() => {
      messageTimer.current = null;
      renderMessage('');
    }, 2600);
  }, []);
  useEffect(() => () => {
    if (messageTimer.current !== null) clearTimeout(messageTimer.current);
  }, []);
  const forgeState = useRef(g);
  forgeState.current = g;
  const actions = useMemo(() => {
    function forge(op, ...args) {
      const next = {
        ...forgeState.current
      };
      const result = window.FA_PREVIEW_FORGE.execute(next, op, ...args);
      if (result.ok) {
        forgeState.current = next;
        const {
          liquid,
          ticketsSilver,
          ticketsGold,
          roster,
          selected,
          equipment,
          expFragments,
          expCoreFragments
        } = next;
        setG(prev => ({
          ...prev,
          liquid,
          ticketsSilver,
          ticketsGold,
          roster,
          selected,
          equipment,
          expFragments,
          expCoreFragments
        }));
      }
      return result;
    }
    const forgeOps = ['summon', 'rarityXp', 'hybridize', 'rankFuse', 'rankTestStock', 'specialize', 'coreSummon', 'relicSummon', 'coreFuse', 'relicFuse', 'relicUpgrade', 'coreUpgrade', 'expeditionsCraftRelic', 'expeditionsCraftCore', 'equipDisenchant', 'previewRefill'];
    return new Proxy({
      ...Object.fromEntries(forgeOps.map(op => [op, async (...args) => forge(op, ...args)])),
      setView: view => {
        if (view === 'histoire') return;
        setMessage('');
        setG(g => ({
          ...g,
          view
        }));
        const url = new URL(location.href);
        url.searchParams.set('view', view);
        history.replaceState(null, '', url);
        window.scrollTo(0, 0);
      },
      setPreviewFusions: (fusions, rank = 'C') => {
        const roster = previewRoster(fusions, rank);
        setG(g => ({
          ...g,
          roster,
          selected: roster.slice(0, 3).map(b => b.id)
        }));
        const url = new URL(location.href);
        url.searchParams.set('fusions', fusions ? '1' : '0');
        url.searchParams.set('rank', rank);
        history.replaceState(null, '', url);
      },
      setLang: lang => {
        I18N.setLang(lang);
        setG(g => ({
          ...g,
          lang
        }));
      },
      setOption: (key, value) => setG(g => ({
        ...g,
        options: {
          ...g.options,
          [key]: value
        }
      })),
      toggleSelect: id => setG(g => ({
        ...g,
        selected: g.selected.includes(id) ? g.selected.filter(x => x !== id) : g.selected.length < 3 ? [...g.selected, id] : g.selected
      })),
      pvpReorderDefense: (from, to) => setG(g => {
        const selected = [...g.selected];
        if (from < 0 || to < 0 || from >= selected.length || to >= selected.length) return g;
        [selected[from], selected[to]] = [selected[to], selected[from]];
        return {
          ...g,
          selected
        };
      }),
      replaceSelected: (index, id) => setG(g => {
        if (index < 0 || index >= g.selected.length || g.selected.includes(id) || !g.roster.some(b => b.id === id)) return g;
        const selected = [...g.selected];
        selected[index] = id;
        return {
          ...g,
          selected
        };
      }),
      setUseLocked: value => setG(g => ({
        ...g,
        useLocked: value
      }))
    }, {
      get: (target, key) => key in target ? target[key] : async () => {
        if (!/^(fetch.*|pushUiState|.*Refresh|.*State|.*Get|.*List|.*Uses)$/.test(String(key))) setMessage(I18N.t('NI_NO_ACCOUNT'));
        return {
          ok: false,
          reason: 'local_preview',
          data: [],
          items: []
        };
      }
    });
  }, []);
  useEffect(() => {
    I18N.setLang(g.lang);
    document.documentElement.lang = g.lang.toLowerCase();
    window.FA_SFX?.setEnabled(g.options.sound);
  }, [g.lang, g.options.sound]);
  const views = {
    team: Team,
    fosse: window.PreviewTools,
    arene: Arene,
    campaign: Campaign,
    tour: Tour,
    expeditions: Expeditions,
    quests: Quests,
    academie: Academie,
    minage: Minage,
    forge: Forge,
    market: Market,
    wallet: Wallet,
    boosts: Boutique,
    perso: Perso,
    leaderboard: Leaderboard,
    options: Options,
    lien: Link,
    parrainage: Referral
  };
  const View = views[g.view] || Team;
  return /*#__PURE__*/React.createElement(FA_Ctx.Provider, {
    value: {
      g,
      actions,
      toast: setMessage,
      atelierPreview: true,
      citadelle
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: citadelle ? "app-shell citadelle-preview" : "app-shell"
  }, citadelle ? /*#__PURE__*/React.createElement(window.CitadelleShell, null) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Header, null), /*#__PURE__*/React.createElement(Nav, null)), /*#__PURE__*/React.createElement(window.NewFrame, null, g.view === 'forge' && /*#__PURE__*/React.createElement("div", {
    className: "panel flex between center gap12 wrap",
    style: {
      marginBottom: 20,
      padding: 14
    },
    "data-preview-forge": true
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("strong", {
    "data-preview-balance": true
  }, I18N.t('NI_TEST_FA', fmt(g.liquid))), /*#__PURE__*/React.createElement("div", {
    className: "muted"
  }, I18N.t('NI_TEST_FORGE_NOTE'))), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn ghost",
    onClick: () => actions.previewRefill()
  }, I18N.t('NI_TEST_FORGE_REFILL'))), ['arene', 'tour'].includes(g.view) && /*#__PURE__*/React.createElement(window.PreviewTools, {
    key: g.view
  }), /*#__PURE__*/React.createElement("div", {
    className: cx("view-anim", g.view === "minage" && "minage-view"),
    key: g.view + '-view'
  }, /*#__PURE__*/React.createElement(View, null))), /*#__PURE__*/React.createElement("div", {
    role: "status",
    className: "ni-preview-message"
  }, message)), /*#__PURE__*/React.createElement(TutorialGate, null), /*#__PURE__*/React.createElement(ChatFab, null), /*#__PURE__*/React.createElement(RoomFab, {
    key: g.wallet || "room-guest"
  }));
}
function EquipmentPilotPage() {
  const req = (new URLSearchParams(location.search).get("lang") || "FR").toUpperCase();
  const lang = ["FR", "EN", "ZH"].includes(req) ? req : "FR";
  I18N.setLang(lang);
  const options = {
    reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches
  };
  return /*#__PURE__*/React.createElement(FA_Ctx.Provider, {
    value: {
      g: {
        view: "market",
        lang,
        options
      },
      actions: {},
      atelierPreview: true
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "app-shell equipment-pilot-shell"
  }, /*#__PURE__*/React.createElement(window.NewFrame, null, /*#__PURE__*/React.createElement(Market, null))));
}
const root = ReactDOM.createRoot(document.getElementById("root"));
if (window.FA_EQUIPMENT_PILOT) root.render(/*#__PURE__*/React.createElement(EquipmentPilotPage, null));else if (window.FA_LOCAL_CONNECTED && window.FA_PREVIEW_BOOT) window.FA_PREVIEW_BOOT.start(() => root.render(/*#__PURE__*/React.createElement(App, null)));else if (!window.FA_LOCAL_PREVIEW) root.render(/*#__PURE__*/React.createElement(App, null));else {
  const enter = () => root.render(/*#__PURE__*/React.createElement(LocalPreview, null));
  if (window.FA_PREVIEW_BOOT) window.FA_PREVIEW_BOOT.start(enter);else enter();
}
})();
