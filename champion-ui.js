/* ==== FRACTAL ARENA — Champion de soutien : helpers purs ====
   Spec serveur : fractal-arena-server/docs/superpowers/specs/2026-08-23-champion-soutien-design.md
   Testable en Node (globalThis.window = {}) comme tour-ui.js. */
(function () {
  // v1 : le champion emprunte occupe TOUJOURS le slot 2 (arriere).
  const CHAMPION_SLOT = 2;

  function requiredOwnCount(hasChampion) { return hasChampion ? 2 : 3; }

  // Etat du champion dans le run de Tour : suivi par SON id dans roster_state
  // (le serveur applique l attrition au snapshot comme aux autres entites).
  function championRunState(rosterState, beastId) {
    const st = (rosterState || {})[beastId];
    if (!st) return { hpFrac: 1, dead: false };
    const hpFrac = typeof st.hp_frac === "number" ? st.hp_frac : 1;
    return { hpFrac, dead: !!st.dead || hpFrac <= 0 };
  }

  // Agregat pour le bandeau « ton champion a servi » : une ligne par jour.
  function aggregateUsesByDay(uses) {
    const map = new Map();
    for (const u of uses || []) {
      const k = String(u.day).slice(0, 10);
      const a = map.get(k) || { day: k, fights: 0, commission: 0, points: 0, names: [] };
      a.fights += 1;
      a.commission += u.commission || 0;
      a.points += u.points || 0;
      if (u.borrower_name && !a.names.includes(u.borrower_name) && a.names.length < 3) a.names.push(u.borrower_name);
      map.set(k, a);
    }
    return [...map.values()].sort((x, y) => (x.day < y.day ? 1 : -1));
  }

  // Un emprunt ne survit pas a l epuisement de son champion : la liste annotee par
  // le serveur (`epuise`, plafond d appels du jour) fait foi. Champion ABSENT de la
  // liste (hors des 10 affiches) = on garde l emprunt : c est le combat qui tranche
  // (409 champion_indisponible), sinon on retirerait un champion encore valable.
  function borrowExpire(champions, borrow) {
    if (!borrow) return false;
    const id = borrow.owner_id || borrow.owner_wallet || null;
    if (!id) return false;
    const found = (Array.isArray(champions) ? champions : [])
      .find((c) => c && (c.owner_id || c.owner_wallet) === id);
    return !!(found && found.epuise);
  }

  function sameBorrow(a, b) {
    if (!a || !b) return false;
    const ownerA = a.owner_id || a.owner_wallet;
    const ownerB = b.owner_id || b.owner_wallet;
    return !!ownerA && ownerA === ownerB && a.beast?.id === b.beast?.id;
  }
  // Conserver précisément l'arrière avant de réduire temporairement l'équipe à 2.
  function pickBorrowState(st, entry) {
    const own = Array.isArray(st.selected) ? st.selected : [];
    return {...st, championBorrow: entry, championReplacedId: own[CHAMPION_SLOT] ?? st.championReplacedId ?? null,
      selected: own.slice(0, requiredOwnCount(true))};
  }
  function restoreBorrowSelection(st, runState) {
    const own = (Array.isArray(st.selected) ? st.selected : []).slice(0,3);
    const id = st.championReplacedId;
    if (id != null && own.length < 3 && !own.includes(id)
      && (st.roster || []).some(b=>b && b.id===id) && !championRunState(runState,id).dead) own.push(id);
    return own;
  }
  function clearBorrowState(st, expected, runState, exhausted = false) {
    if (!st.championBorrow || (expected && !sameBorrow(st.championBorrow,expected))) return st;
    const owner = st.championBorrow.owner_id || st.championBorrow.owner_wallet;
    const list = exhausted ? (st.championsList || []).map(c=>(c.owner_id||c.owner_wallet)===owner
      ? {...c,epuise:true} : c) : st.championsList;
    return {...st,championBorrow:null,championReplacedId:null,championsList:list,selected:restoreBorrowSelection(st)}; // Tour fatigue never applies to the Fosse selection.
  }

  function leaveBorrowView(st, view) {
    // Champions are supported only in Tour/Campagne. Leaving either must never
    // leave the shared Fosse/Equipe selection truncated to two.
    return {...(!["tour","campaign"].includes(view) ? clearBorrowState(st) : st),view};
  }

  // Jours a afficher : les agregats serveur (exhaustifs, /champion/uses days[])
  // portent les chiffres ; les noms viennent des 20 dernieres lignes, seule
  // source qui les connait. Sans days (vieux serveur), repli sur l agregat local.
  function mergeDays(days, uses) {
    const local = aggregateUsesByDay(uses);
    if (!Array.isArray(days) || !days.length) return local;
    const names = new Map(local.map((a) => [a.day, a.names]));
    return days.map((d) => ({ day: d.day, fights: d.fights, commission: d.commission,
      points: d.points, names: names.get(d.day) || [] }));
  }

  window.FA_CHAMPION_UI = { CHAMPION_SLOT, requiredOwnCount, championRunState, aggregateUsesByDay, mergeDays, borrowExpire, sameBorrow, pickBorrowState, restoreBorrowSelection, clearBorrowState, leaveBorrowView };
})();
