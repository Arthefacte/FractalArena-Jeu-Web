/* ============================================================
   FRACTAL ARENA — Décision de poursuite du mode Boucle (arène)
   Pur, sans effet de bord. Global navigateur (window.FA_LOOP) + export Node.

   Règle produit : quand le quota quotidien de loops du tier choisi (Or/Argent)
   est atteint, la BOUCLE S'ARRÊTE. Pas de repli automatique sur Bronze — sinon
   la boucle continuerait à puiser dans le solde après l'épuisement des « boucles
   d'or ». Le Bronze, lui, n'a aucun plafond (loop illimité tant que solvable).
   ============================================================ */
(function () {
  "use strict";

  // state : { freeFights, loopSilverToday, loopGoldToday, liquid, locked, useLocked }
  // econ  : { BET:{bronze,silver,gold}, LOOP_SILVER_MAX, LOOP_GOLD_MAX }
  // → { go:true } | { go:false, reason:"free"|"cap"|"funds", tier? }
  function loopDecision(state, betTier, econ) {
    const s = state || {};

    // Boucle de combats gratuits : continue tant qu'il reste des combats gratuits.
    if (betTier === "") {
      return s.freeFights > 0 ? { go: true } : { go: false, reason: "free" };
    }

    // Plafond quotidien atteint sur le tier choisi → ARRÊT (priorité sur la solvabilité).
    if (betTier === "silver" && s.loopSilverToday >= econ.LOOP_SILVER_MAX) {
      return { go: false, reason: "cap", tier: "silver" };
    }
    if (betTier === "gold" && s.loopGoldToday >= econ.LOOP_GOLD_MAX) {
      return { go: false, reason: "cap", tier: "gold" };
    }

    // Solvabilité. Verrouillage ON : la mise sort UNIQUEMENT du verrouillé.
    const amt = econ.BET[betTier] || 0;
    const solvent = s.useLocked ? s.locked >= amt : (s.liquid + s.locked) >= amt;
    return solvent ? { go: true } : { go: false, reason: "funds" };
  }

  // Miroir CLIENT de resolveLoopBet/resolveFreeFights (fight.js serveur) : les quotas
  // quotidiens se réinitialisent à MINUIT UTC (resetTs antérieur au jour courant →
  // compteurs remis à neuf). Le serveur ne tranche qu'au /fight suivant et GET /save
  // renvoie les compteurs bruts d'hier — sans ce calcul, l'écran affiche des loops
  // épuisés jusqu'au prochain combat. Pur AFFICHAGE/état local : /save ignore ces
  // champs (SERVER-OWNED), le serveur refera le même calcul, infalsifiable, au combat.
  const ONE_DAY_MS = 86_400_000;
  function resolveDaily(s, now, freeMax) {
    const dayStart = now - (now % ONE_DAY_MS);
    const freeStale = (Number(s.freeResetTs) || 0) < dayStart;
    const loopStale = (Number(s.loopResetTs) || 0) < dayStart;
    const freeFights = freeStale ? freeMax : Math.min(Math.max(s.freeFights | 0, 0), freeMax);
    const loopSilverToday = loopStale ? 0 : s.loopSilverToday | 0;
    const loopGoldToday = loopStale ? 0 : s.loopGoldToday | 0;
    return {
      changed: freeStale || loopStale || freeFights !== s.freeFights,
      freeFights,
      freeResetTs: freeStale ? now : Number(s.freeResetTs) || 0,
      loopSilverToday,
      loopGoldToday,
      loopResetTs: loopStale ? now : Number(s.loopResetTs) || 0,
      nextResetAt: dayStart + ONE_DAY_MS,
    };
  }

  // The purchased entitlement never starts a loop by itself, and expires
  // on the server. Wallet and other combat modes pause between fights.
  function passActive(status, wallet, token, now = Date.now()) {
    return !!(status && status.wallet === wallet && status.token === token &&
      status.data?.active === true && Date.parse(status.data.expires_at) > now);
  }
  function backgroundDecision(input) {
    if (!input.running || !input.entitled || !input.sameSession || (!input.visible && input.allowHidden !== true)) return "stop";
    if (!input.sameTeam || !input.sameBet) return "stop";
    if (input.foregroundBusy) return "pause";
    return "go";
  }
  // The user explicitly opts in for a bounded PC session; no saved or auto-started consent.
  function desktopBackgroundAllowed(nav, media) {
    return !!(media?.matches && nav && nav.userAgentData?.mobile !== true &&
      !/Android|iPhone|iPad|iPod|Mobile/i.test(nav.userAgent || "") &&
      !(nav.platform === "MacIntel" && nav.maxTouchPoints > 1));
  }
  function createBackgroundLimit(budget, minutes, stake, now = Date.now()) {
    if (!Number.isSafeInteger(budget) || !Number.isSafeInteger(minutes) ||
        !Number.isSafeInteger(stake) || stake <= 0 || budget < stake ||
        minutes < 1 || minutes > 120 || !Number.isFinite(now)) return null;
    return { budget, spent: 0, deadline: now + minutes * 60_000 };
  }
  function limitDecision(limit, stake, now = Date.now()) {
    if (!limit || !Number.isSafeInteger(limit.budget) || !Number.isSafeInteger(limit.spent) ||
        limit.spent < 0 || !Number.isSafeInteger(stake) || stake <= 0) return "invalid";
    if (!Number.isFinite(limit.deadline) || now >= limit.deadline) return "duration";
    if (stake > limit.budget - limit.spent) return "budget";
    return "go";
  }
  function reserveLimitedStake(limit, stake, now = Date.now()) {
    if (limitDecision(limit, stake, now) !== "go") return false;
    limit.spent += stake; // reserve before the request; ambiguous replies never rearm
    return true;
  }
  // Shared server cadence: same Bronze limits on desktop and mobile.
  function mobileLoopLimit(budget){
    if(!Number.isSafeInteger(budget)||budget<10||budget>3600||budget%10!==0)return null;
    const fights=budget/10, durationSeconds=fights*20;
    const pad=n=>String(n).padStart(2,"0");
    const display=pad(Math.floor(durationSeconds/3600))+":"+pad(Math.floor(durationSeconds/60)%60)+":"+pad(durationSeconds%60);
    return {budget,fights,durationSeconds,display};
  }
  // A live or uncertain server session stays visible on every device/tier.
  // The legacy browser mode remains available for Silver/Gold only, with
  // its original limits, and must never overlap a durable session.
  function backgroundSurfaces({desktop,passActive,serverEntitled,live,pending,tier,legacyRunning}){
    const blocking=!!(live||pending);
    const legacyTier=tier==="silver"||tier==="gold";
    return {
      durable:!!(blocking||serverEntitled&&(!desktop||!legacyTier)),
      legacy:!!(desktop&&passActive&&!blocking&&(legacyTier||legacyRunning))
    };
  }
  const MUTATIONS = new Set((
    "buyPremium retryEquipmentSummonSync buyBoost toggleBoost rarityXp fuse rankFuse specialize reroll rerollConfirm rerollDiscard summon relicSummon relicEquip coreSummon relicFuse relicUpgrade coreUpgrade coreFuse equipDisenchant coreEquip expeditionsStart expeditionsClaim expeditionsRecall expeditionsCraftRelic expeditionsCraftCore chooseTalent claimQuest answerQuiz donateQuiz claimDiscovery submitDustTxid claimLoginReward rename setTitle saveOrdinalName campaignFight towerStart towerFight towerAbandon championSet pvpSetDefense pvpHeal pvpAttack marketList marketBuy marketCancel invokeTotem verifyOnchain claimAirdropIfNew linkWallet refreshLp resyncSave"
  ).split(" "));
  function isForegroundMutation(name) { return MUTATIONS.has(name); }
  // Starting another combat mode is an explicit action, not tab navigation.
  function needsStoppedLoop(name){return ["campaignFight","towerStart","towerFight","pvpAttack"].includes(name);}

  const api = { loopDecision, resolveDaily, passActive, backgroundDecision, desktopBackgroundAllowed, createBackgroundLimit, limitDecision, reserveLimitedStake, mobileLoopLimit, backgroundSurfaces, isForegroundMutation, needsStoppedLoop };
  if (typeof window !== "undefined") window.FA_LOOP = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
