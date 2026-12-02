/* ============================================================
   FRACTAL ARENA — Tour infinie (endgame hebdomadaire).
   Serveur-autoritaire intégral : le client envoie 3 IDs (ordre =
   formation) + posture, et rejoue les events renvoyés (AreneBattle).
   PV du run (hp_frac) = état LOCAL du run serveur, jamais g.roster.
   ============================================================ */
const { useState, useEffect } = React;
const D = window.FA_DATA, I18N = window.FA_I18N;
const { useFA, cx, fmt, rarityLabel, Bar, Modal, SectionHead, PostureSelect, AreneBattle, TokenIcon, FaText } = window;
const TU = window.FA_TOUR_UI;

const TOUR_ERRK = {
  run_actif: "TOUR_ERR_ACTIVE", pas_de_run: "TOUR_ERR_NORUN",
  solde_insuffisant: "TOUR_ERR_BALANCE", betes_invalides: "TOUR_ERR_BEASTS",
};
function tourErr(code) { return I18N.t(TOUR_ERRK[code] || "TOUR_ERR_GENERIC"); }

/* Tuile roster : art + nom + barre de PV du RUN + sélection (ordre = formation). */
function TourBeastTile({ beast, hpFrac, dead, selIdx, onToggle }) {
  const rc = D.RARITY_COLORS[beast.rarity];
  const POS = ["AV", "MI", "AR"];
  return (
    <button className="panel oct" disabled={dead} onClick={onToggle}
      style={{
        border: "1px solid " + (selIdx >= 0 ? "var(--elec)" : "var(--line)"),
        padding: 8, minWidth: 0, textAlign: "center", cursor: dead ? "not-allowed" : "pointer",
        opacity: dead ? 0.45 : 1, position: "relative",
      }}>
      {selIdx >= 0 && (
        <span className="mono" style={{ position: "absolute", top: 4, left: 4, fontSize: 9, padding: "1px 5px", borderRadius: 4, background: "var(--elec)", color: "#03121a", fontWeight: 700 }}>
          {POS[selIdx]}
        </span>
      )}
      <div style={{ position: "relative", width: 56, maxWidth: "100%", aspectRatio: "1", margin: "0 auto", borderRadius: 8, overflow: "hidden", background: "#0b1020", border: "1px solid " + rc }}>
        {D.ART[beast.image_key] && <img src={D.artFor(beast)} alt="" draggable="false" style={{ width: "100%", height: "100%", objectFit: "contain", filter: dead ? "grayscale(1)" : "none" }}
          onError={(e) => { const fb = D.ART[beast.image_key]; if (fb && !e.currentTarget.dataset.fb) { e.currentTarget.dataset.fb = "1"; e.currentTarget.src = fb; } }} />}
        {dead && <span style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: 22 }}>☠</span>}
      </div>
      <div className="mono" style={{ fontSize: 10, marginTop: 4, whiteSpace: "normal", overflowWrap: "anywhere", color: "var(--text-dim)" }}>
        {D.displayName(beast)} · LV{beast.level}
      </div>
      <div style={{ marginTop: 3 }}><Bar frac={dead ? 0 : hpFrac} kind="hp" /></div>
      <div className="mono" style={{ fontSize: 9, color: dead ? "var(--alert)" : "var(--text)" }}>
        {dead ? I18N.t("TOUR_DEAD_TAG") : Math.round(hpFrac * 100) + "%"}
      </div>
    </button>
  );
}

/* Bandeau des mutateurs de la semaine. Les VALEURS viennent du serveur
   (/tower/state) et ne sont jamais redéclarées ici — seuls les noms sont
   localisés. Absent/vide → rien affiché : c'est ce qui permet de déployer
   ce client AVANT le serveur sans rien casser. */
function TourMutatorBand({ mutators }) {
  const list = TU.formatMutators(mutators);
  if (!list.length) return null;
  return (
    <div className="panel oct" style={{ border: "1px solid var(--line)", padding: 12 }}>
      <div className="h2" style={{ fontSize: 13, color: "var(--elec)", marginBottom: 4 }}>
        <window.IllustratedMark name="tour-mutator"/> {I18N.t("MUT_TITLE")}
      </div>
      <div className="mono" style={{ fontSize: 10, color: "var(--text-dim)", marginBottom: 8 }}>
        {I18N.t("MUT_HINT")}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {list.map((m) => (
          <div key={m.id} style={{ flex: "1 1 160px", minWidth: 0, padding: 8, borderRadius: 6, background: "rgba(255,255,255,0.03)" }}>
            <div className="mono" style={{ fontSize: 12, color: "var(--gold)", marginBottom: 4 }}>
              {I18N.t("MUT_NAME_" + String(m.id).toUpperCase())}
            </div>
            {m.types && (
              <div className="mono" style={{ fontSize: 10, color: "var(--text-dim)", marginBottom: 2 }}>
                {I18N.t("MUT_AFFINITY_LINE",
                  I18N.t("MUT_TYPE_" + m.types.favored),
                  I18N.t("MUT_TYPE_" + m.types.penalized))}
              </div>
            )}
            <div className="mono" style={{ fontSize: 11 }}>
              {m.parts.map((p, i) => (
                <span key={p.stat} style={{ color: p.text.startsWith("+") ? "var(--elec)" : "var(--alert)" }}>
                  {i > 0 && <span style={{ color: "var(--text-dim)" }}>{" · "}</span>}
                  {I18N.t("MUT_STAT_" + p.stat.toUpperCase())} {p.text}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* Bandeau des paliers de la semaine (✓ = payé) — 13 depuis les jalons 75/100. */
function TourTierBand({ score, verified }) {
  const tiers = TU.tiersView(score.best_floor, score.claimed_tiers);
  return (
    <div className="panel oct" style={{ border: "1px solid var(--line)", padding: 12 }}>
      <div className="h2" style={{ fontSize: 13, color: "var(--gold)", marginBottom: 8 }}><window.IllustratedMark name="tour-trophy"/> {I18N.t("TOUR_TIERS_TITLE")}</div>
      {verified === false && (
        <div className="mono" style={{ fontSize: 10, color: "var(--text-dim)", marginBottom: 6 }}>{I18N.t("TOUR_TIERS_LOCKED")}</div>
      )}
      <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 4 }}>
        {tiers.map((t) => (
          <div key={t.floor} className="oct-sm" style={{
            flex: "none", minWidth: 74, padding: "8px 6px", textAlign: "center",
            border: "1px solid " + (t.claimed ? "rgba(0,240,120,0.5)" : "var(--line-soft)"),
            background: t.claimed ? "rgba(0,240,120,0.07)" : "rgba(255,255,255,0.02)",
            opacity: t.claimed ? 1 : t.reached ? 0.9 : 0.55,
          }}>
            <div className="mono" style={{ fontSize: 10, color: "var(--text-dim)" }}>{I18N.t("TOUR_FLOOR", t.floor)}</div>
            <div className="mono" style={{ fontSize: 12, fontWeight: 700, color: t.claimed ? "var(--success)" : "var(--text)" }}><TokenIcon s={11} /> {fmt(t.fa)}</div>
            <div style={{ fontSize: 10, minHeight: 14 }}>
              {t.silver > 0 && <span style={{ color: "var(--elec)" }}><TicketIcon s={23} label={I18N.t("PLAY_TICKETS_SILVER")} /> ×{t.silver}</span>}
              {t.gold > 0 && <span style={{ color: "var(--gold)" }}><TicketIcon kind="gold" s={23} label={I18N.t("PLAY_TICKETS_GOLD")} /> ×{t.gold}</span>}
              {t.claimed && <span style={{ color: "var(--success)", marginLeft: 3 }}>✓</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* Top 50 de la semaine — lignes enrichies serveur {rank, name, wallet_short, value}. */
function TourLeaderboard() {
  const { g, actions } = useFA();
  const [st, setSt] = useState({ loading: true, top: [], error: false, ranked: 0, dotation: 0, rank1: 0 });
  useEffect(() => {
    let alive = true;
    actions.towerLeaderboard().then((r) => {
      if (!alive) return;
      if (r.ok) setSt({ loading: false, top: r.top, error: false, ranked: r.ranked || 0, dotation: r.dotation || 0, rank1: r.rank1 || 0 });
      else setSt({ loading: false, top: [], error: true, ranked: 0, dotation: 0, rank1: 0 });
    });
    return () => { alive = false; };
  }, []);
  // Part du rang 1 : servie par le serveur (towerRankFirstShare) — elle inclut le reste de
  // division, que `pool * 10 / 55` laisse tomber (186 payes contre 181 calcules).
  const rang1 = st.rank1 || 0;
  const myShort = g.wallet ? g.wallet.slice(0, 6) + "…" + g.wallet.slice(-4) : "";
  return (
    <div className="panel oct" style={{ border: "1px solid var(--line)", padding: 12 }}>
      <div className="h2" style={{ fontSize: 13, color: "var(--elec)", marginBottom: 8 }}><window.IllustratedMark name="tour"/> {I18N.t("TOUR_LB_TITLE")}</div>
      {/* 26/10/2026 : la ligne annonçait « jusqu'à 3 000 FA », un montant que le barème ne
          produisait pas alors (10 payés × 100 FA = 1 000 max). On affiche désormais la
          dotation RÉELLE de la semaine, servie par le serveur (towerRankPool), et la part
          du rang 1. La dotation ne suit pas le prix du run : 100 FA par classé, plafond
          1 000 pour un top 10 complet, même si l'entrée coûte 1 000 FA depuis le 05/11. */}
      <div className="mono" style={{ fontSize: 11, color: "var(--text-dim)", marginBottom: 4 }}><FaText text={I18N.t("TOUR_LB_DOTATION")} s={11} /></div>
      {!st.loading && !st.error && (
        <div className="mono" style={{ fontSize: 11, color: "var(--gold)", marginBottom: 8 }}>
          <FaText text={I18N.t("TOUR_LB_LIVE", st.ranked, st.dotation, rang1)} s={11} />
        </div>
      )}
      {st.loading && <div className="muted mono" style={{ fontSize: 12, padding: 8 }}>{I18N.t("TOUR_LOADING")}</div>}
      {st.error && <div className="muted mono" style={{ fontSize: 12, padding: 8, color: "var(--alert)" }}>{I18N.t("TOUR_ERROR")}</div>}
      {!st.loading && !st.error && (
        <div className="lb-list">
          {st.top.length === 0 && <div className="muted mono" style={{ fontSize: 12, padding: 8 }}>{I18N.t("TOUR_LB_EMPTY")}</div>}
          {st.top.map((row) => (
            <div key={row.rank} className={cx("lb-row", row.wallet_short === myShort && "mine", row.rank <= 3 && "top" + row.rank)}>
              <span className="lb-rank">#{row.rank}</span>
              <span className="lb-name">{row.name}</span>
              <span className="lb-val">{I18N.t("TOUR_FLOOR", row.value)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* Modale de départ (gratuit, ou le prix du prochain run annoncé par le serveur). */
function TourStartModal({ state, score, balance, busy, onConfirm, onClose }) {
  // Le montant vient du serveur (`next_cost`) : depuis que le prix monte avec les runs
  // déjà payés dans la semaine, une constante figée afficherait 2 000 là où on débite 500.
  const cost = TU.nextCost(state, score);
  const free = cost === 0;
  const canPay = balance >= cost;
  return (
    <Modal onClose={busy ? null : onClose} className="tower-entry" titleId="tower-entry-title" closeLabel={I18N.t("CLOSE")}>
      <header className="tower-entry-hero">
        <p>{I18N.t("TOUR_TITLE")}</p>
        <h2 id="tower-entry-title">{I18N.t("TWR_ENTRY_TITLE")}</h2>
      </header>
      <div className="tower-entry-body">
        <div className="tower-entry-cost" data-free={free}>
          <span>{I18N.t("TWR_ENTRY_FEE")}</span>
          <strong>{free ? I18N.t(state.tutorial_retry ? "GUIDE_FREE_RETRY" : "TWR_ENTRY_FREE_WEEK") : <><TokenIcon s={20} />{fmt(cost)} FA</>}</strong>
        </div>
        <p className="tower-entry-rule">{I18N.t(free ? "TWR_FREE_RULE" : "TWR_ENTRY_PAID_RULE")}</p>
        {!free && <p className="tower-entry-reserve">{I18N.t("TWR_ENTRY_RESERVE")}</p>}
        {!free && !canPay && <p className="tower-entry-alert" role="status">{I18N.t("TOUR_ERR_BALANCE")}</p>}
        <div className="tower-entry-actions">
          <button type="button" className="btn ghost" autoFocus onClick={onClose} disabled={busy}>{I18N.t("TOUR_CANCEL")}</button>
          <button type="button" className="btn tower-entry-confirm" onClick={onConfirm} disabled={busy || (!free && !canPay)}>
            {I18N.t("TWR_ENTRY_CONFIRM")}<svg aria-hidden="true" viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M3 10h13m-5-5 5 5-5 5"/></svg>
          </button>
        </div>
      </div>
    </Modal>
  );
}

/* Modale de résultat post-rejeu : victoire/défaite, paliers payés, run over. */
function TourResultModal({ result, onClose }) {
  const { won, rewards, runOver, floor, freeCap } = result;
  // L'état du compte vit dans le contexte : sans cette lecture, `g` est
  // indéfini et la modale casse (écran blanc) dès le premier palier payant.
  const g = useFA() || {};
  return (
    <Modal onClose={onClose} accent={won ? "var(--success)" : "var(--alert)"} openSound={null}>
      <div className="h1" style={{ fontSize: 26, textAlign: "center", color: won ? "var(--success)" : "var(--alert)", margin: "4px 0 12px" }}>
        {won ? I18N.t("TOUR_VICTORY") : I18N.t("TOUR_DEFEAT")}
      </div>
      {rewards.tiers.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 12 }}>
          <div className="h2" style={{ fontSize: 13, color: "var(--gold)" }}>{I18N.t("TOUR_REWARDS")}</div>
          {rewards.tiers.map((f) => (
            <div key={f} className="flex between center" style={{ padding: "8px 12px", background: "rgba(255,255,255,0.02)", border: "1px solid var(--line-soft)" }}>
              <span className="mono" style={{ fontSize: 12, color: "var(--text-dim)" }}>{I18N.t("TOUR_TIER_REACHED", f)}</span>
              <span className="mono" style={{ fontSize: 14, fontWeight: 700, color: "var(--success)" }}>
                +<TokenIcon s={11} /> {fmt((TU.TIERS.find((t) => t.floor === f) || { fa: 0 }).fa)}
                {g.onchainVerified === false && <span className="chip-lbl"> {I18N.t("LOCKED_CHIP")}</span>}
              </span>
            </div>
          ))}
          {rewards.silver > 0 && <div className="mono" style={{ fontSize: 12, color: "var(--elec)", textAlign: "center" }}><TicketIcon s={32} /> +{rewards.silver} {I18N.t("AR_SILVER")}</div>}
          {rewards.gold > 0 && <div className="mono" style={{ fontSize: 12, color: "var(--gold)", textAlign: "center" }}><TicketIcon kind="gold" s={32} /> +{rewards.gold} {I18N.t("AR_GOLD")}</div>}
        </div>
      )}
      {(result.commission || 0) > 0 && (
        <div className="mono" style={{ fontSize: 12, color: "var(--elec)", textAlign: "center", marginBottom: 8 }}>
          {I18N.t("CHAMP_COMMISSION_ROW", result.champName)} : <TokenIcon s={11} /> {fmt(result.commission)}
        </div>
      )}
      {runOver && freeCap ? (
        <div style={{ textAlign: "center", padding: "8px 0" }}>
          <div className="mono" style={{ fontSize: 13, color: "var(--gold)", fontWeight: 700 }}>{I18N.t("TOUR_FREE_CAP_TITLE")}</div>
          <div className="muted mono" style={{ fontSize: 11, marginTop: 4 }}>{I18N.t("TOUR_FREE_CAP_SUB")}</div>
        </div>
      ) : runOver ? (
        <div className="mono" style={{ fontSize: 13, textAlign: "center", color: "var(--alert)", padding: "8px 0" }}>{I18N.t("TOUR_RUN_OVER")}</div>
      ) : won ? (
        <div className="mono" style={{ fontSize: 13, textAlign: "center", color: "var(--text-dim)", padding: "4px 0" }}>{I18N.t("TOUR_FLOOR", floor)} →</div>
      ) : null}
      <button className="btn btn-elec block lg" style={{ marginTop: 14 }} onClick={onClose}>{I18N.t("TOUR_CONTINUE")}</button>
    </Modal>
  );
}

function Tour() {
  const { g, actions, toast } = useFA();
  const [st, setSt] = useState({ loading: true, error: false, weekKey: "", weekEndsAt: 0, run: null, score: null, mutators: [] });
  const [busy, setBusy] = useState(false);
  const [posture, setPosture] = useState(g.options?.posture || "equilibre");
  const [showStart, setShowStart] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [showAbandon, setShowAbandon] = useState(false);
  // Historique des récompenses de Tour (25/10/2026) : le popup de fin de semaine disparaît à la
  // fermeture et le joueur ne pouvait plus revoir ses gains — l'Arène a ce bloc, la Tour non.
  // Même présentation que l'Arène : un bouton, une fenêtre qui défile.
  const [histOpen, setHistOpen] = useState(false);
  const [battle, setBattle] = useState(null);   // { events, p1Team, p2Team, won, floorFought }
  const [result, setResult] = useState(null);   // TourResultModal (affichée à la fermeture du rejeu)
  const [, setTick] = useState(0);
  const [autoRunning, setAutoRunning] = useState(false);
  const [autoLog, setAutoLog] = useState([]);      // [{ floor, won, casualties:[nom], tiers:[floor] }]
  const [autoRecap, setAutoRecap] = useState(null); // { startFloor, bestFloor, tiers:[], silver, gold }
  const stopRef = React.useRef(false);
  const runningRef = React.useRef(false);
  // Vivant tant que l'écran est monté : la boucle d'auto-combat (onAuto) le relit
  // après chaque await pour sortir dès le démontage, sans attendre le tour suivant.
  const mountedRef = React.useRef(true);

  async function refresh() {
    const r = await actions.towerState();
    if (r.ok) setSt({ loading: false, error: false, weekKey: r.weekKey, weekEndsAt: r.weekEndsAt, run: r.run, score: r.score, next_cost: r.next_cost, tutorial_retry: r.tutorial_retry, mutators: r.mutators || [] });
    else if (r.reason !== "auth") setSt((s) => ({ ...s, loading: false, error: r.reason === "session_expired" ? "session_expired" : "load" }));
    else setSt((s) => ({ ...s, loading: false }));
  }
  useEffect(() => { setSt((s) => ({ ...s, loading: true })); refresh(); }, [g.wallet, g.authToken]);
  useEffect(() => { const id = setInterval(() => setTick((t) => t + 1), 30000); return () => clearInterval(id); }, []);
  // Champion de soutien : la liste d'emprunt se charge en entrant dans la Tour.
  useEffect(() => { actions.championsList(); }, []);
  // Historique des récompenses de Tour (25/10/2026) : la route /tower/prizes ne renvoie que
  // les prix NON VUS, donc le bouton n'aurait aucun compteur sans ce chargement.
  useEffect(() => { actions.towerPrizesHistory(); }, [g.authToken]);
  // Démontage : l'auto-combat s'arrête. Sans ce cleanup la boucle `while (!stopRef.current)`
  // d'onAuto continuait ses POST /tower/fight (et ses setState) sur un composant mort.
  useEffect(() => () => { stopRef.current = true; mountedRef.current = false; }, []);

  if (!g.wallet || !g.authToken) {
    return (
      <window.DesignTower/>
    );
  }
  if (st.loading) return <div className="container"><div className="muted mono" style={{ textAlign: "center", padding: 40 }}>{I18N.t("TOUR_LOADING")}</div></div>;
  if (st.error || !st.score) {
    const expired = st.error === "session_expired";
    const retry = () => { setSt(s => ({ ...s, loading: true })); refresh(); };
    return <div className="container"><section className="tower-retry" aria-labelledby="tower-retry-title">
      <h2 id="tower-retry-title">{I18N.t(expired ? "TWR_SESSION_TITLE" : "TOUR_ERROR")}</h2>
      <p>{I18N.t(expired ? "TWR_SESSION_BODY" : "TWR_LOAD_RETRY_HINT")}</p>
      <div>{expired && <button type="button" className="btn btn-elec" onClick={() => setRecovering(true)}>{I18N.t("ACC_RECOVER_LINK")}</button>}
      <button type="button" className="btn ghost" onClick={retry}>{I18N.t("TWR_LOAD_RETRY")}</button></div>
    </section>{recovering && <window.RecoverScreen onClose={() => setRecovering(false)} />}</div>;
  }

  const run = st.run;
  const rosterState = run ? run.roster_state : {};
  const view = TU.rosterRunView(g.roster, rosterState);
  const alive = TU.aliveCount(g.roster, rosterState);
  // Champion de soutien : avec un champion loué, 2 entités propres suffisent
  // (le serveur insère le snapshot au slot 2). Un champion tombé CE run est
  // désactivé d'office — sa tuile reste grisée dans la rangée.
  const CU = window.FA_CHAMPION_UI;
  const champDead = g.championBorrow ? CU.championRunState(rosterState, g.championBorrow.beast.id).dead : false;
  const champ = champDead ? null : g.championBorrow;
  const ownNeeded = CU.requiredOwnCount(!!champ);
  const engage = TU.validateEngage(g.selected.slice(0, ownNeeded), g.roster, rosterState, ownNeeded);
  const selectedBeasts = g.selected.slice(0, ownNeeded).map((id) => g.roster.find((b) => b.id === id)).filter(Boolean);

  async function onStart() {
    if (busy) return;
    setBusy(true);
    const r = await actions.towerStart();
    setBusy(false);
    setShowStart(false);
    if (r.reason === "session_expired") { setSt(s => ({ ...s, loading: false, error: "session_expired" })); return; }
    if (!r.ok) { toast(tourErr(r.reason), "bad"); refresh(); return; }
    setSt((s) => {
      const runsPaid = s.score.runs_paid + (r.cost > 0 ? 1 : 0);
      return {
        ...s, run: r.run, tutorial_retry: false,
        score: { ...s.score, free_run_used: true, runs_paid: runsPaid },
        // `next_cost` vient d'être invalidé par ce run : le recalculer localement, sinon
        // l'écran continue d'annoncer le prix précédent jusqu'au prochain /tower/state.
        next_cost: TU.entryCost(runsPaid),
      };
    });
  }

  async function onFight() {
    if (busy || !run) return;
    if (!engage.ok) { toast(I18N.t(champ ? "CHAMP_NEED2" : "TOUR_NEED3"), "bad"); return; }
    setBusy(true);
    const r = await actions.towerFight(g.selected.slice(0, ownNeeded), posture, champ);
    setBusy(false);
    if (!r.ok) {
      if (r.reason === "champion_indisponible" || r.reason === "champion_epuise") {
        toast(I18N.t("CHAMP_ERR_" + r.reason), "bad");
        actions.championClearBorrow();
        actions.championsList();
        return;
      }
      toast(tourErr(r.reason), "bad"); refresh(); return;
    }
    setBattle({ events: r.events, p1Team: champ ? [...selectedBeasts, champ.beast] : selectedBeasts, p2Team: r.enemy, won: r.won, floorFought: run.floor });
    setResult({ won: r.won, rewards: r.rewards, runOver: r.runOver, floor: r.floor, freeCap: r.freeCap,
      commission: (r.champion && r.champion.commission) || 0, champName: champ ? champ.name : "" });
    setSt((s) => ({
      ...s,
      run: r.runOver ? null : { floor: r.floor, roster_state: r.rosterState },
      score: {
        ...s.score,
        best_floor: Math.max(s.score.best_floor, r.bestFloor),
        claimed_tiers: Array.from(new Set([...(s.score.claimed_tiers || []), ...r.rewards.tiers])),
      },
    }));
    if (r.runOver) refresh();
  }

  function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

  // Bêtes passées de vivantes à mortes entre deux états de run (pour le log).
  function newCasualties(prevState, nextState) {
    const names = [];
    for (const b of g.roster) {
      if (!TU.isDeadInRun(prevState, b.id) && TU.isDeadInRun(nextState, b.id)) names.push(D.displayName(b));
    }
    return names;
  }

  async function onAuto() {
    if (runningRef.current || busy || !run) return;
    runningRef.current = true;
    stopRef.current = false;
    setAutoRunning(true);
    setAutoLog([]);
    let curState = run.roster_state || {};
    let curFloor = run.floor;
    const startFloor = run.floor;
    // Équipe préférée = la sélection manuelle au lancement de l'auto (figée) :
    // ces entités jouent jusqu'à la mort, une morte est remplacée par la plus en forme.
    const preferred = g.selected.slice();
    const sessionTiers = []; let sSilver = 0, sGold = 0, sessionBest = 0, sCommission = 0;
    let over = false;
    // Le champion suit l'auto-combat : les 2 plus en forme + lui. S'il tombe ou
    // disparaît, l'auto continue sans lui (il ne prolonge jamais le run : la règle
    // « moins de 3 vivantes du roster propre = fin » est inchangée).
    const champRef = { current: champ };
    try {
      while (!stopRef.current) {
        const ownTeam = TU.pickPreferred3(preferred, g.roster, curState);
        if (!ownTeam) { over = true; break; } // < 3 vivantes → run terminé
        if (champRef.current && CU.championRunState(curState, champRef.current.beast.id).dead) champRef.current = null;
        const curChamp = champRef.current;
        const r = await actions.towerFight(curChamp ? ownTeam.slice(0, 2) : ownTeam, posture, curChamp);
        if (!mountedRef.current) break; // écran quitté pendant l'appel : plus rien à afficher ni à relancer
        if (!r.ok) {
          if (r.reason === "trop_rapide") { await sleep(300); continue; } // throttle serveur : ré-attente
          if (r.reason === "champion_indisponible" || r.reason === "champion_epuise") {
            // Le champion ne repart pas : la rangee doit le montrer RETIRE. Un simple
            // `champRef` local laissait « Champion actif : X » sur un champion epuise,
            // et chaque combat manuel suivant relancait le meme message (constate le
            // 21/10/2026). On purge donc aussi l'etat visible + on re-liste.
            champRef.current = null;
            actions.championClearBorrow();
            actions.championsList();
            toast(I18N.t("CHAMP_ERR_" + r.reason), "bad");
            continue;
          }
          toast(tourErr(r.reason), "bad");
          break;
        }
        if (r.champion && r.champion.commission > 0) sCommission += r.champion.commission;
        const nextState = r.rosterState || {};
        const casualties = newCasualties(curState, nextState);
        setAutoLog((L) => [...L, { floor: curFloor, won: r.won, casualties, tiers: r.rewards.tiers }]);
        r.rewards.tiers.forEach((f) => sessionTiers.push(f));
        sSilver += r.rewards.silver || 0; sGold += r.rewards.gold || 0;
        if (r.won) sessionBest = Math.max(sessionBest, curFloor);
        setSt((s) => ({
          ...s,
          run: r.runOver ? null : { floor: r.floor, roster_state: nextState },
          score: {
            ...s.score,
            best_floor: Math.max(s.score.best_floor, r.bestFloor),
            claimed_tiers: Array.from(new Set([...(s.score.claimed_tiers || []), ...r.rewards.tiers])),
          },
        }));
        curState = nextState;
        curFloor = r.runOver ? curFloor : r.floor;
        if (r.runOver) { over = true; break; }
        if (stopRef.current) break;
        await sleep(350);
        if (!mountedRef.current) break;
      }
    } finally {
      runningRef.current = false;
      setAutoRunning(false);
      setAutoRecap({ startFloor, bestFloor: sessionBest, tiers: sessionTiers, silver: sSilver, gold: sGold, commission: sCommission, over });
    }
  }

  async function onAbandon() {
    if (busy) return;
    setBusy(true);
    const r = await actions.towerAbandon();
    setBusy(false);
    setShowAbandon(false);
    if (!r.ok) { toast(tourErr(r.reason), "bad"); }
    refresh();
  }

  return (

    <div className="design-tower-content">
      <div className="tower-week" data-ranked={st.score.runs_paid > 0}>
        <div><b>{I18N.t("TWR_WEEK")}</b><span>{I18N.t("TOUR_WEEK_ENDS", I18N.dur(st.weekEndsAt - Date.now()))}</span></div>
        <div><b>{I18N.t(st.score.runs_paid > 0 ? "TOUR_RANKED" : "TWR_NOT_RANKED")}</b>
          <span>{I18N.t(st.tutorial_retry ? "GUIDE_FREE_RETRY" : st.score.free_run_used ? "TWR_RANK_RULE" : "TOUR_FREE_BADGE")}</span></div>
      </div>
      <window.DesignTower score={st.score} run={run}>{!run ? (
        <div className="tower-departure">
          <div><strong>{I18N.t("TWR_READY")}</strong><p>{I18N.t(!st.score.free_run_used ? "TWR_FREE_RULE" : "TOUR_NO_RUN")}</p></div>
          <button className="btn btn-fire lg" data-guide="tour-start" onClick={() => setShowStart(true)} disabled={busy}>
            {st.tutorial_retry ? I18N.t("GUIDE_FREE_RETRY") : TU.nextCost(st, st.score) === 0 ? I18N.t("TOUR_START_FREE") : <FaText text={I18N.t("TOUR_START_PAID", fmt(TU.nextCost(st, st.score)))} />}
          </button>
          {/* Hors run, AUCUNE rangée de champions (décision fondateur, 24/10/2026) :
              l'emprunt ne sert qu'une fois le run lancé, donc l'écran d'avant-run
              n'affiche que le bouton de départ. La rangée vit dans la vue du run
              (plus bas), où le choix part au combat suivant. */}
        </div>
      ) : (
        <div className="panel oct" style={{ border: "1px solid var(--elec)", padding: 18, marginBottom: 14 }}>
          <div className="flex between center wrap" style={{ marginBottom: 12, gap: 10 }}>
            <span className="h2" style={{ fontSize: 18, color: "var(--elec)" }}>{I18N.t("TOUR_FLOOR", run.floor)}</span>
            <span className="pill mono" style={{ fontSize: 11 }}>{I18N.t("TOUR_ALIVE", alive)}</span>
            {/* Le run gratuit s'arrête à l'étage 20 : autant l'annoncer pendant le run
                plutôt que de laisser la fin surprendre (décision 19/10/2026). */}
            {run.free && <span className="pill mono" style={{ fontSize: 11, color: "var(--gold)" }}>{I18N.t("TOUR_FREE_CAP_TAG")}</span>}
            <button className="btn ghost sm" onClick={() => setShowAbandon(true)} disabled={busy || autoRunning}>{I18N.t("TOUR_ABANDON")}</button>
          </div>

          <div className="tour-run-roster">
            {view.map(({ beast, hpFrac, dead }) => (
              <TourBeastTile key={beast.id} beast={beast} hpFrac={hpFrac} dead={dead}
                selIdx={g.selected.indexOf(beast.id)}
                onToggle={() => actions.toggleSelect(beast.id, ownNeeded)} />
            ))}
          </div>

          {!autoRunning && (
            <div style={{ marginBottom: 14 }}>
              <window.ChampionRow champions={g.championsList} activeOwner={champ ? (champ.owner_id || champ.owner_wallet) : null}
                runState={rosterState} myWallet={g.wallet} myId={g.publicId}
                onPick={(e) => actions.championPickBorrow(e)} onClear={() => actions.championClearBorrow()} />
              {champ && (
                <div className="mono" style={{ fontSize: 11, color: "var(--elec)", marginTop: 4 }}>
                  {I18N.t("CHAMP_ACTIVE", champ.name)} · {I18N.t("CHAMP_NEED2")}
                </div>
              )}
            </div>
          )}

          {autoRunning ? (
            <div>
              <div className="flex between center" style={{ marginBottom: 8 }}>
                <span className="mono" style={{ fontSize: 12, color: "var(--elec)" }}>{I18N.t("TOUR_AUTO_RUNNING")}</span>
                <button className="btn btn-fire sm" onClick={() => { stopRef.current = true; }}>{I18N.t("TOUR_AUTO_STOP")}</button>
              </div>
              <div className="mono" style={{ maxHeight: 180, overflowY: "auto", fontSize: 11, display: "flex", flexDirection: "column-reverse", gap: 2, background: "rgba(0,0,0,0.2)", padding: 8, border: "1px solid var(--line-soft)" }}>
                {autoLog.slice().reverse().map((e, i) => (
                  <div key={autoLog.length - i} style={{ color: e.won ? "var(--success)" : "var(--alert)" }}>
                    {I18N.t(e.won ? "TOUR_AUTO_LOG_WIN" : "TOUR_AUTO_LOG_LOSS", e.floor)}
                    {e.tiers.length > 0 && <span style={{ color: "var(--gold)" }}> <window.IllustratedMark name="tour-trophy" size={18}/></span>}
                    {e.casualties.length > 0 && <span style={{ color: "var(--text-dim)" }}> · {e.casualties.join(", ")} ☠</span>}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex between center wrap" style={{ gap: 12 }}>
              <PostureSelect value={posture} onChange={setPosture} disabled={busy} />
              <div className="flex gap8">
                {TU.pickFittest3(g.roster, rosterState) && (
                  <button className="btn btn-elec lg" onClick={onAuto} disabled={busy}>{I18N.t("TOUR_AUTO")}</button>
                )}
                {engage.ok
                  ? <button className="btn btn-fire lg" data-guide="tour-start" onClick={onFight} disabled={busy}>{I18N.t("TOUR_FIGHT", run.floor)}</button>
                  : <span className="mono" style={{ fontSize: 12, color: "var(--alert)" }}>{I18N.t(champ ? "CHAMP_NEED2" : "TOUR_NEED3")}</span>}
              </div>
            </div>
          )}
        </div>
      )}</window.DesignTower><TourMutatorBand mutators={st.mutators}/><TourLeaderboard /><button
        className="btn block"
        style={{ marginTop: 14 }}
        data-fa="tour-hist-open"
        onClick={() => setHistOpen(true)}
      >
        {I18N.t("TOWER_HIST_TITLE")}
        {(g.towerPrizesHistory || []).length > 0 && (
          <span className="mono" style={{ opacity: .7 }}> · {g.towerPrizesHistory.length}</span>
        )}
      </button>{histOpen && (() => {
        const hist = Array.isArray(g.towerPrizesHistory) ? g.towerPrizesHistory : [];
        const total = hist.reduce((s, h) => s + (h.reward || 0), 0);
        return (
          <Modal onClose={() => setHistOpen(false)} accent="var(--gold)">
            <h3 style={{ margin: "0 0 10px" }}>{I18N.t("TOWER_HIST_TITLE")}</h3>
            {hist.length === 0
              ? <div style={{ color: "var(--text-dim)", fontSize: 12 }}>{I18N.t("TOWER_HIST_NONE")}</div>
              : (
                <div style={{ maxHeight: "55vh", overflowY: "auto", WebkitOverflowScrolling: "touch" }} data-fa="tour-hist">
                  {hist.map((h, i) => (
                    <div key={h.week_key + "-" + i} style={{ borderTop: i ? "1px solid var(--line,#1c2740)" : "none", padding: "8px 0" }}>
                      <div className="flex between" style={{ fontSize: 12, gap: 8 }}>
                        <span className="mono">{I18N.t("PRIZE_TOWER_RANK", h.week_key, h.rank, h.best_floor)}</span>
                        <span className="mono" style={{ color: "var(--success)", whiteSpace: "nowrap" }}>
                          <FaText text={"+" + (h.reward || 0) + " FA"} s={12} />
                        </span>
                      </div>
                      {h.dotation != null && (
                        <div className="mono" style={{ fontSize: 10, color: "var(--text-dim)", marginTop: 2 }}>
                          {I18N.t("PRIZE_TOWER_DOTATION", h.dotation)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            <div className="mono" style={{ marginTop: 10, fontSize: 11, color: "var(--text-dim)", textAlign: "right" }}>
              <FaText text={I18N.t("AR2_HIST_TOTAL", total)} s={11} />
            </div>
            <button className="btn block" style={{ marginTop: 14 }} onClick={() => setHistOpen(false)}>
              {I18N.t("CLOSE")}
            </button>
          </Modal>
        );
      })()}{showStart && (
        <TourStartModal state={st} score={st.score} balance={g.liquid + g.locked} busy={busy}
          onConfirm={onStart} onClose={() => setShowStart(false)} />
      )}{showAbandon && (
        <Modal onClose={() => setShowAbandon(false)} accent="var(--alert)">
          <div className="h1" style={{ fontSize: 20, textAlign: "center", margin: "4px 0 10px" }}>{I18N.t("TOUR_ABANDON_TITLE")}</div>
          <div className="mono" style={{ fontSize: 12, textAlign: "center", color: "var(--text-dim)", marginBottom: 16 }}>{I18N.t("TOUR_ABANDON_DESC")}</div>
          <div className="flex gap8">
            <button className="btn ghost block" style={{ flex: 1 }} onClick={() => setShowAbandon(false)} disabled={busy}>{I18N.t("TOUR_CANCEL")}</button>
            <button className="btn btn-fire block" style={{ flex: 1 }} onClick={onAbandon} disabled={busy}>{I18N.t("TOUR_ABANDON_CONFIRM")}</button>
          </div>
        </Modal>
      )}{battle && (
        <AreneBattle mode="tour" events={battle.events} p1Team={battle.p1Team} p2Team={battle.p2Team} won={battle.won}
          opponentName={I18N.t("TOUR_FLOOR", battle.floorFought)} p1Posture={posture} p2Posture="equilibre"
          onClose={() => setBattle(null)} />
      )}{!battle && result && <TourResultModal result={result} onClose={() => setResult(null)} />}{autoRecap && (
        <Modal onClose={() => { setAutoRecap(null); refresh(); }} accent="var(--elec)">
          <div className="h1" style={{ fontSize: 22, textAlign: "center", margin: "4px 0 12px" }}>{I18N.t(autoRecap.over ? "TOUR_AUTO_RECAP_TITLE" : "TOUR_AUTO_RECAP_STOPPED")}</div>
          <div className="mono" style={{ fontSize: 14, textAlign: "center", color: "var(--elec)", marginBottom: 12 }}>
            {I18N.t("TOUR_AUTO_RECAP_CLIMB", autoRecap.startFloor, Math.max(autoRecap.startFloor, autoRecap.bestFloor))}
          </div>
          {autoRecap.tiers.length > 0 && (
            <div className="mono" style={{ fontSize: 12, textAlign: "center", color: "var(--gold)", marginBottom: 8 }}>
              <window.IllustratedMark name="tour-trophy"/> {autoRecap.tiers.map((f) => I18N.t("TOUR_FLOOR", f)).join(" · ")}
            </div>
          )}
          {(autoRecap.silver > 0 || autoRecap.gold > 0) && (
            <div className="mono" style={{ fontSize: 12, textAlign: "center", marginBottom: 8 }}>
              {autoRecap.silver > 0 && <span style={{ color: "var(--elec)" }}><TicketIcon s={23} /> +{autoRecap.silver} {I18N.t("AR_SILVER")} </span>}
              {autoRecap.gold > 0 && <span style={{ color: "var(--gold)" }}><TicketIcon kind="gold" s={23} /> +{autoRecap.gold} {I18N.t("AR_GOLD")}</span>}
              {autoRecap.commission > 0 && <span className="mono" style={{ color: "var(--elec)", display: "block", marginTop: 4 }}><FaText text={I18N.t("CHAMP_COMMISSION_GAIN", autoRecap.commission)} /></span>}
            </div>
          )}
          <button className="btn btn-elec block lg" style={{ marginTop: 10 }} onClick={() => { setAutoRecap(null); refresh(); }}>{I18N.t("TOUR_CONTINUE")}</button>
        </Modal>
      )}</div>
  );
}

Object.assign(window, { Tour });
