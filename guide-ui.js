/* ============================================================
   FRACTAL ARENA — Guide de la première session (logique pure)
   ============================================================

   Pourquoi. Le tutoriel était cinq diapositives de texte, affichées une fois,
   avant que le joueur ait vu le moindre écran, au milieu de trois autres
   fenêtres (code de récupération, cadeau, bandeau verrouillé). Le vrai parcours
   guidé — « Tes premiers pas », six étapes récompensées — dormait dans l'onglet
   Quêtes, où personne n'allait le chercher (audit 22/09/2026, joué sur un compte
   neuf : découvert par hasard).

   Ce fichier décide, sans React ni réseau, QUELLE étape montrer et QUEL élément
   de l'écran mettre en avant. Le composant (guide.jsx) ne fait qu'afficher.
   Chargé aussi par les tests node (module.exports), d'où le double export.

   Deux sources de vérité, dans l'ordre :
   1. Le parcours découverte serveur (discovery.js) quand le compte y est éligible
      (compte créé sans wallet) : `steps[]` avec done/claimed — exact.
   2. Sinon (compte UniSat), une lecture LOCALE de l'état du jeu : victoires de
      session, niveau des entités, étoiles de campagne, plus deux drapeaux posés
      quand un combat de Tour ou une attaque d'Arène a eu lieu. Pas de récompense
      à réclamer dans ce cas : le guide se contente d'orienter.
   ============================================================ */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FA_GUIDE_UI = api;
})(typeof window !== "undefined" ? window : null, function () {
  "use strict";

  // Ordre = celui du parcours découverte (discovery.js DISCOVERY_STEPS).
  // view : l'onglet où l'action se fait. target : l'élément [data-guide] à
  // mettre en avant sur cet onglet ; `targetAlt` sert quand la première
  // condition n'est pas remplie (ex. Fosse : d'abord choisir l'équipe).
  //
  // Aucune étape ne porte plus de prédicat « local » (26/09/2026). Elles en
  // avaient un — victoires de session, niveau, étoiles, plus deux drapeaux
  // « Tour jouée » / « Arène jouée » posés en localStorage — utilisé pour les
  // comptes non éligibles au parcours découverte. C'est ce mode local qui
  // faisait dire au guide, dans le navigateur intégré d'UniSat, que la Tour et
  // l'Arène restaient à faire à un joueur qui les avait faites sur son
  // ordinateur : ces deux drapeaux ne pouvaient venir que de CE navigateur.
  // Les six étapes viennent maintenant du serveur pour tout le monde
  // (GET /guide/state), qui les recompte depuis l'historique réel du joueur.
  const STEPS = [
    { id: "d_win",   view: "fosse",    target: "fosse-fight",      reward: 50, skip: false },
    { id: "d_paid",  view: "fosse",    target: "fosse-bet-bronze", reward: 75 },
    // skip: false — le passage d'office après trois échecs ne s'applique PAS à une
    // étape à progression CUMULATIVE. Le niveau monte à chaque victoire et ne
    // redescend jamais : rien ne peut y faire mur, seulement ralentir. Vécu le
    // 15/10/2026 : le joueur tenait l'étape jusqu'au niveau 5, a perdu trois
    // combats en route, et l'étape s'est validée d'office au niveau 3 — il perdait
    // les 100 FA d'une étape qu'il était en train de réussir.
    { id: "d_level", view: "fosse",    target: "fosse-loop",       reward: 100, skip: false },
    { id: "d_camp",  view: "campaign", target: "camp-fight",       reward: 125 },
    { id: "d_tower", view: "tour",     target: "tour-start",       reward: 150, skip: false },
    { id: "d_pvp",   view: "arene",    target: "arene-attack",     reward: 175 },
  ];
  const TOTAL_REWARD = STEPS.reduce((n, s) => n + s.reward, 0); // 675

  // Résumé LOCAL de la progression, calculé depuis l'état client `g`.
  // Il ne sert plus qu'à une chose : savoir si l'équipe est complète, pour
  // envoyer d'abord sur Équipe plutôt que sur la Fosse. Le reste (victoires,
  // niveau, étages, drapeaux de Tour/Arène) a été retiré le 26/09/2026 avec le
  // mode local du guide — le serveur est la seule source des étapes.
  function localSummary(g) {
    const s = g || {};
    const roster = Array.isArray(s.roster) ? s.roster : [];
    const progress = s.campaignProgress || {};
    let floors = 0;
    for (const w of Object.keys(progress)) {
      const stars = progress[w] && Array.isArray(progress[w].stars) ? progress[w].stars : [];
      floors += stars.filter((n) => n > 0).length;
    }
    return {
      sessionWins: (s.session && s.session.wins) || 0,
      sessionNet: (s.session && s.session.net) || 0,
      maxLevel: roster.reduce((m, b) => Math.max(m, (b && b.level) || 1), 1),
      campaignFloors: floors,
      selected: Array.isArray(s.selected) ? s.selected.length : 0,
    };
  }

  // Décide ce que le guide affiche.
  // `disc` = réponse de GET /guide/state : { rewarded, steps:[{id,done,claimed,…}] }.
  //   - rewarded : le compte est éligible au parcours RÉCOMPENSÉ (les claims
  //     n'existent que là). Sinon le guide oriente, sans annoncer de montant.
  //   - steps : les six étapes, recomptées par le serveur. Absentes tant que la
  //     réponse n'est pas arrivée (ou hors ligne) : on ne guide rien plutôt que
  //     de guider faux.
  // → { mode: "do" | "claim" | "done", step, index, total, target, view, reward, rewarded }
  //   mode "do"    : l'étape est à faire ; target = élément à mettre en avant.
  //   mode "claim" : l'étape est accomplie côté serveur mais pas réclamée (compte
  //                  éligible seulement) ; target = son bouton Réclamer.
  //   mode "done"  : tout est fait → le guide se retire.
  function computeGuide({ disc, g, view }) {
    const rewarded = !!(disc && disc.rewarded);
    const steps = (disc && Array.isArray(disc.steps)) ? disc.steps : [];
    const sum = localSummary(g);
    for (let i = 0; i < STEPS.length; i++) {
      const st = STEPS[i];
      const srv = steps.find((x) => x && x.id === st.id);
      if (!srv) continue;                  // étape inconnue du serveur : on ne la guide pas
      if (srv.claimed) continue;           // déjà réclamée
      if (srv.skipped) continue;           // passée d'office après 3 échecs (rail, cf. allowedViews)
      if (srv.done) {
        // Accomplie côté serveur. Récompensée → on envoie réclamer ; sinon c'est
        // une étape d'orientation déjà passée, on passe à la suivante.
        if (rewarded) {
          return { mode: "claim", step: st, index: i, total: STEPS.length, view: "quests", target: "quest-claim-" + st.id, reward: srv.reward || st.reward, rewarded: true };
        }
        continue;
      }
      // À faire. Sur la Fosse, tant que l'équipe n'est pas complète, c'est
      // l'écran Équipe qu'il faut montrer (les cartes, puis le bouton d'entrée).
      let target = st.target, v = st.view;
      if (st.view === "fosse" && sum.selected < 3) { v = "team"; target = "team-grid"; }
      else if (st.view === "fosse" && view === "team") { target = "team-enter"; v = "team"; }
      // `progress` : la progression SERVEUR de cette étape au moment du verdict.
      // guide.jsx s'en sert pour compter les échecs UTILES — une défaite ne compte
      // que si la progression n'a pas bougé depuis la précédente (tout progrès
      // remet le compteur à un). Sans ça, un joueur qui avance par à-coups
      // (victoire, défaite, victoire) verrait son étape validée d'office en route.
      return { mode: "do", step: st, index: i, total: STEPS.length, view: v, target, reward: st.reward, rewarded, progress: srv.progress || 0 };
    }
    return { mode: "done", step: null, index: STEPS.length, total: STEPS.length, view: null, target: null, reward: 0, rewarded };
  }

  // Clé i18n de la consigne d'une étape selon le contexte (équipe incomplète
  // ou non). Une seule fonction pour que le composant et les tests s'accordent.
  function instructionKey(res) {
    if (!res || !res.step) return "GUIDE_DONE";
    if (res.mode === "claim") return "GUIDE_CLAIM";
    if (res.target === "team-grid") return "GUIDE_PICK_TEAM";
    if (res.target === "team-enter") return "GUIDE_ENTER_FOSSE";
    return "GUIDE_" + res.step.id.toUpperCase(); // GUIDE_D_WIN, GUIDE_D_PAID…
  }

  // Apprendre la boucle jusqu'au niveau 3 : orienter sans choisir de mise ni lancer
  // de combat. Les limites et la validation de l'étape restent celles du jeu.
  function loopGuidance({ active = false, freeSelected = false, freeFights } = {}) {
    if (active) return { target: "fosse-loop", instructionKey: "GUIDE_LEVEL_LOOP_ACTIVE" };
    if (freeSelected && freeFights === 0) return { target: "fosse-bet-bronze", instructionKey: "GUIDE_LEVEL_LOOP_BRONZE" };
    return { target: "fosse-loop", instructionKey: "GUIDE_D_LEVEL" };
  }

  // ---- Rail de la première session (2026-10-15) --------------------------
  // Le code disait l'étape ; il ne retenait RIEN : les 14 onglets restaient
  // ouverts dès le premier écran, le ✕ de la barre masquait le guide pour de bon
  // (sur le COMPTE), et un joueur pouvait passer sa première session dans la
  // Forge sans jamais livrer un combat. `allowedViews` est la seule décision du
  // rail : quels onglets restent cliquables pendant l'étape en cours.
  //
  // `null` = aucun verrou : hors parcours RÉCOMPENSÉ (un vétéran n'a pas
  // d'étapes à suivre), ou parcours terminé.
  //
  // Équipe reste toujours ouverte : c'est le berceau du roster, pas un
  // égarement. L'onglet de la consigne ET celui de l'étape sont ouverts, car la
  // consigne peut vivre sur Équipe (« choisis 3 entités ») pendant que l'étape,
  // elle, se joue dans la Fosse — n'en ouvrir qu'un enfermerait le joueur devant
  // un bouton qui change d'onglet. Exception : tant que l'équipe est incomplète
  // (target team-grid), seule Équipe est ouverte — la Fosse n'a rien à y faire.
  function allowedViews(res) {
    if (!res || !res.step || res.mode === "done" || !res.rewarded) return null;
    // En mode « claim », l'écran de la consigne est Quêtes (le serveur le dit) — mais
    // la récompense est encaissée par le guide (guide.jsx) : ouvrir Quêtes pour un
    // aller-retour déjà fait rouvrirait la porte qu'on vient de fermer. C'est donc
    // l'écran de l'ÉTAPE qui reste ouvert.
    const out = [res.mode === "claim" ? res.step.view : res.view];
    if (res.mode === "do" && res.target !== "team-grid" && res.step.view !== res.view) out.push(res.step.view);
    if (!out.includes("team")) out.push("team");
    // Options n'est JAMAIS verrouillée : c'est le seul écran qui porte l'accès
    // juridique (mentions légales, confidentialité, CGU). Un joueur au milieu du
    // parcours doit pouvoir lire les conditions du jeu qu'il est en train de jouer.
    if (!out.includes("options")) out.push("options");
    return out;
  }

  // Trois échecs sur l'étape en cours et elle se valide d'office (rail
  // verrouillé = jamais de mur). La constante vit ici pour que le composant et
  // les tests en parlent d'une seule voix.
  const FAIL_SKIP = 3;

  // Onglets qui méritent une phrase la première fois qu'on les ouvre.
  // « arene » n'y figure plus (27/10/2026) : l'onglet porte désormais son propre bandeau de
  // règles, fermable et consultable à tout moment (bouton « Règles »). L'astuce d'ouverture
  // disait la même chose en plus court, empilait un second pavé sur mobile — et annonçait un
  // « classement par ligue » que l'Arène V2 ne fait plus.
  const TAB_HINTS = ["team", "fosse", "campaign", "tour", "expeditions", "quests", "forge", "market", "wallet", "boosts", "perso", "leaderboard"];
  function tabHintKey(view) {
    return TAB_HINTS.includes(view) ? "HINT_TAB_" + view.toUpperCase() : null;
  }

  // Placement de l'aide au-dessus de l'action. Le rectangle vient du DOM,
  // mais ce calcul reste pur pour couvrir aussi les petits écrans et les
  // cibles partiellement sorties de la fenêtre. Aucun déplacement de jeu.
  function focusLayout(rect, viewport, cardHeight) {
    const positive = (n) => Number.isFinite(n) && n > 0 ? n : 0;
    const width = positive(viewport && viewport.width);
    const height = positive(viewport && viewport.height);
    const mobile = width <= 640;
    const margin = Math.min(mobile ? 12 : 16, width / 2, height / 2);
    const cardWidth = Math.min(440, Math.max(0, width - 2 * margin));
    const card = { left: (width - cardWidth) / 2, top: margin, width: cardWidth };
    const measuredHeight = Number.isFinite(cardHeight) && cardHeight >= 0 ? cardHeight : 240;
    const cardBottom = card.top + measuredHeight;
    const bottom = Math.max(0, height - (mobile ? 84 : 20));
    const idealTop = Math.min(bottom, cardBottom + 48);
    const targetY = (idealTop + bottom) / 2;
    const top = cardBottom + 24;
    let hole = null;
    if (width > 0 && height > 0 && rect &&
        Number.isFinite(rect.left) && Number.isFinite(rect.top) &&
        positive(rect.width) && positive(rect.height) &&
        rect.left < width - margin && rect.left + rect.width > margin &&
        rect.top < bottom && rect.top + rect.height > top) {
      const left = Math.max(margin, rect.left - 8);
      const right = Math.min(width - margin, rect.left + rect.width + 8);
      const upper = Math.max(top, rect.top - 8);
      const lower = Math.min(bottom, rect.top + rect.height + 8);
      if (right > left && lower > upper) hole = { left, top: upper, width: right - left, height: lower - upper };
    }
    return { card, hole, targetY };
  }

  return { STEPS, TOTAL_REWARD, localSummary, computeGuide, instructionKey, loopGuidance, TAB_HINTS, tabHintKey, allowedViews, FAIL_SKIP, focusLayout };
});
