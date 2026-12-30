// ============================================================
// FRACTAL ARENA — Écran Expéditions (idle, durée libre de 1 à 12 h)
// Port du proto Claude Design « Expeditions.dc.html » (4 vues +
// animation de lancement). Le serveur fait foi : l'état vient de
// GET /expeditions/state (g.expeditions), le taux affiché en
// config est un aperçu (FA_EXPEDITIONS_UI), le taux FIGÉ est
// celui renvoyé par /start. Résolution du butin AU CLAIM.
// ============================================================
const { useState, useEffect, useRef, useCallback } = React;
const I18N = window.FA_I18N;
const D = window.FA_DATA;
const XU = window.FA_EXPEDITIONS_UI;
const { useFA, SectionHead, Bar } = window;

const EXP_GLYPH = { HASH: "#", MINING: "⛏", LEDGER: "▤", NETWORK: "❖", GENESIS: "✦", BLOCK: "▣" };
const HEX_CLIP = "polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)";
const expErr = XU.errText;
function modeLabel(mode) { return mode === "risquee" ? I18N.t("EXP_MODE_RISKY") : I18N.t("EXP_MODE_PRUDENT"); }
function rateColor(pct) { return pct >= 75 ? "var(--success)" : pct >= 55 ? "var(--gold)" : "var(--alert)"; }
// La durée est libre (1 -> 12 h) : plus de table de paliers à consulter.
function durLabel(durationS) {
  return Math.round(durationS / 3600) + " " + I18N.t("EXP_HOURS");
}
function typeMeta(type) {
  const w = XU.WORLDS.find((x) => x.type === type);
  return w || { color: "var(--elec)", rgb: "0,240,255" };
}
// Range, rarete et disponibilite sont trois informations independantes.
function ExpeditionRosterCard({ b, isTired, isBusy, selected, activeTeam, loopReserved=false, loopPaused=false, citadelle, ready3, toggle }) {
  const tm = typeMeta(b.type);
  const rank = D.RANK_LIST.includes(b.rank) ? b.rank : "C";
  const knownRarity = Object.hasOwn(D.RARITY_ORDER, b.rarity);
  const rarityText = knownRarity ? window.rarityLabel(b.rarity) : I18N.t("DA_RARITY") + " —";
  const facets = knownRarity ? D.RARITY_ORDER[b.rarity] + 1 : 0;
  return (
    <button className="exq-beast" onClick={toggle} aria-pressed={selected} data-portrait-motion={isBusy || isTired || loopReserved ? "still" : "ready"} data-loop-reserved={loopReserved?"true":undefined} disabled={loopReserved||(citadelle&&(isBusy||(!selected&&ready3)))}
      style={{ "--entity-tone": tm.color, border: "1px solid " + (selected ? "var(--fire)" : isBusy ? "var(--line-soft)" : "var(--line)"),
        boxShadow: selected ? "0 0 12px rgba(247,147,26,.4)" : "none",
        cursor: isBusy || loopReserved ? "not-allowed" : "pointer" }}>
      <span className="exq-beastart" style={{ background: `linear-gradient(150deg, rgba(${tm.rgb},.14), rgba(6,9,18,.6))`,
        opacity: loopReserved ? .72 : isBusy ? 0.4 : 1, filter: loopReserved ? "none" : isBusy ? "grayscale(.85)" : "none" }}>
        <img src={citadelle?window.NewInterface.entityCardArt(b):window.NewInterface.entityArt(b)} alt="" draggable="false" />
        <span className="exq-lvl exq-mono">N{b.level}</span>
        {selected && <span className="exq-check">✓</span>}
      </span>
      <span className="exq-rank exq-mono" data-rank={rank} style={{ "--rank-tone": D.RANK_COLORS[rank] }}
        title={I18N.t("FG_RANK") + " " + rank}>
        <span className="exq-rank-label">{I18N.t("FG_RANK")}</span>{rank}
      </span>
      <span className="exq-beastname" style={{ color: isBusy && !loopReserved ? "var(--text-dim)" : "var(--text)" }}>{D.displayName(b)}</span>
      <span className="exq-rarity" data-rarity={knownRarity ? b.rarity : "unknown"} style={{ "--rarity-tone": knownRarity ? D.RARITY_COLORS[b.rarity] : "#9ca3af" }}
        aria-label={I18N.t("DA_RARITY") + ": " + rarityText}>
        <span className="exq-rarity-facets" aria-hidden="true">{Array.from({length:facets},(_,i)=><i key={i}/>)}</span>
        <span className="exq-rarity-name">{rarityText}</span>
      </span>
      {loopReserved ? <span className="exq-loop-reserved"><img src="assets/nav-icons/citadel/loop-auto.webp" width="18" height="18" alt="" aria-hidden="true"/><span>{I18N.t(loopPaused?"EXP_LOOP_PAUSED":"EXP_LOOP_RESERVED")}</span></span> : <span className="exq-mono exq-beasttag" style={{ color: isTired ? "var(--alert)" : isBusy ? "var(--text-dim)" : activeTeam ? "var(--fire)" : "var(--text-dim)" }}>
        {isTired ? I18N.t("EXP_EXHAUSTED_TAG") : isBusy ? I18N.t("EXP_IN_EXPEDITION") : activeTeam ? I18N.t("EXP_ACTIVE_TEAM") : b.type}
      </span>}
    </button>
  );
}

function fmtClock(d, locale = []) {
  try { return d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" }); }
  catch (e) { return d.getHours() + ":" + String(d.getMinutes()).padStart(2, "0"); }
}
function reducedMotion() {
  try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; }
}

// Le mouvement de la V2 se termine à 3,02 s ; le récap reste ensuite lisible.
const SAS_DURATION = 3700;
const SAS_DEPARTURES = Object.freeze({
  blocs: ["#91fbf0", "111,240,229"],
  mines: ["#ffd192", "255,192,109"],
  registre: ["#e1b4ff", "190,118,255"],
  reseau: ["#9ef5b9", "123,248,172"],
  genesis: ["#ffc698", "249,149,91"],
  coeur: ["#ffa6b5", "245,93,123"],
});
const sasClamp = (x) => Math.min(1, Math.max(0, x));
function sasEase(x) { const a = sasClamp(x); return a * a * (3 - 2 * a); }

// Warm only the three actual cards and the chosen sector while the server
// request is in flight. No simulated arrival or action; the server still decides.
function warmSas(worldId, cards) {
  if (typeof Image !== "function") return null;
  const world = Object.hasOwn(SAS_DEPARTURES, worldId) ? worldId : "blocs";
  const urls = [...new Set([`assets/expedition-sas/${world}.webp?v=1`, ...cards.map(b => window.NewInterface?.entityCardArt(b) || D.artFor(b)).filter(Boolean)])];
  const images = urls.map(url => { const img = new Image(); img.decoding="async"; img.src=url; return img; });
  const ready = Promise.allSettled(images.map(img => typeof img.decode === "function" ? img.decode() : Promise.resolve()));
  return {images,ready};
}

function ExpeditionSas({ trip, returning = false, worldName, sound, onDone }) {
  const dialog = useRef(null);
  const scene = useRef(null);
  const gallery = useRef(null);
  const deck = useRef(null);
  const sill = useRef(null);
  const destination = useRef(null);
  const summary = useRef(null);
  const phase = useRef(null);
  const audio = useRef(null);
  const canPlaySound = useRef(sound);
  useEffect(() => {
    canPlaySound.current = sound;
    if (!sound) audio.current?.pause();
  }, [sound]);
  const world = Object.hasOwn(SAS_DEPARTURES, trip.worldId) ? trip.worldId : "blocs";
  const [tone, rgb] = SAS_DEPARTURES[world];
  const locale = { FR: "fr-FR", EN: "en", ZH: "zh-CN" }[I18N.getLang()];

  useEffect(() => {
    const modal = dialog.current;
    const stage = scene.current;
    const platform = deck.current;
    const soundtrack = audio.current;
    const slots = Array.from(platform.children);
    const doors = Array.from(stage.querySelectorAll('.fa-sas-door'));
    const rail = stage.querySelector('.fa-sas-rails');
    const galleryPanel = stage.querySelector('.fa-sas-gallery');
    const lights = [galleryPanel, stage.querySelector('.fa-sas-dock-light'), stage.querySelector('.fa-sas-frame-bar')];
    // Do not invalidate the entire card subtree with unchanged inherited variables.
    const lastStyle = new WeakMap();
    const setCss = (node,key,value) => {
      if (!node) return;
      let prev = lastStyle.get(node);
      if (!prev) lastStyle.set(node, prev = new Map());
      if (prev.get(key) === value) return;
      prev.set(key, value); node.style.setProperty(key, value);
    };
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches || typeof modal.showModal !== "function") { onDone(); return; }
    modal.showModal();
    let frame, timeLimit, decodeLimit, disposed = false, begun = false;
    let travel = 0, lastPhase = "";
    const measure = () => {
      // The mount follows the tallest width-fitted card, not a fixed empty rectangle.
      const cardHeight = Math.max(0, ...slots.map(slot => {
        const card = slot.firstElementChild;
        return card.offsetHeight * Math.min(1, (slot.clientWidth-4) / Math.max(1,card.offsetWidth));
      }));
      stage.style.setProperty("--dock-card-h", Math.ceil(Math.min(195,stage.clientHeight*.405,cardHeight+6))+"px");
      for (const slot of slots) {
        const card = slot.firstElementChild;
        slot.style.setProperty("--card-fit",Math.min(1,(slot.clientWidth-4)/Math.max(1,card.offsetWidth),(slot.clientHeight-6)/Math.max(1,card.offsetHeight)).toFixed(4));
      }
      const h = platform.offsetHeight;
      const edge = stage.clientHeight * .435;
      travel = Math.max(0, platform.offsetTop + h / 2 - (edge - h * .65 * .32 - 11));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    observer.observe(platform);
    for (const slot of slots) observer.observe(slot.firstElementChild);
    measure();

    const paint = (t) => {
      const closeAt = returning ? 2360 : 2245;
      const openness = sasEase((t - (returning ? 360 : 690)) / 460) * (1 - sasEase((t - closeAt) / 478));
      const descent = returning ? 1 - sasEase((t - 835) / 1120) : sasEase((t - 1440) / 790);
      setCss(platform,"--deck-visible", returning ? sasEase((t - 760)/255).toFixed(3) : "1");
      let flashes = 0;
      slots.forEach((slot, i) => {
        const start = returning ? 1620 + i * 125 : 25 + i * 155;
        const seated = returning ? 1 : sasEase((t - start) / 255);
        const lock = Math.max(0, 1 - Math.abs(t - start - (returning ? 110 : 254)) / 105);
        flashes += lock;
        setCss(slot,"--entry", seated.toFixed(3));
        setCss(slot,"--lock", (.73 * lock).toFixed(3));
        setCss(slot,"--coupled", seated >= .997 ? "1" : "0");
      });
      doors.forEach(door => setCss(door,"--opening",(openness * 111).toFixed(2) + "%"));
      setCss(rail,"--rail-show",openness.toFixed(3));
      setCss(galleryPanel,"--gallery-dim",(.34 + .66 * openness).toFixed(3));
      const power=(.24 + .44 * openness + .24 * sasClamp(flashes)).toFixed(3);
      lights.forEach(light => setCss(light,"--power",power));
      setCss(platform,"--down",descent.toFixed(3));
      setCss(platform,"--journey", (travel * descent).toFixed(2) + "px");
      setCss(sill.current,"opacity",(sasEase((t - (returning ? 670 : 920)) / 240) * (1 - sasEase((t - closeAt) / 330))).toFixed(3));
      setCss(destination.current,"opacity",returning ? "0" : (sasEase((t - 980) / 210) * (1 - sasEase((t - 1835) / 285))).toFixed(3));
      setCss(summary.current,"opacity",returning ? "0" : sasEase((t - 2730) / 285).toFixed(3));
      const key = returning
        ? t < 360 ? "SIGNAL" : t < 835 ? "OPEN" : t < 2020 ? "ASCENT" : (trip.success === false ? "RECOVERED" : "RETURNED")
        : t < 690 ? "DOCK" : t < 1440 ? "OPEN" : t < 2245 ? "DESCENT" : t < 2730 ? "CLOSE" : "SEALED";
      if (key !== lastPhase) {
        lastPhase = key;
        stage.dataset.phase = key.toLowerCase();
        phase.current.textContent = I18N.t("EXP_SAS_" + key);
      }
    };
    const begin = () => {
      if (disposed || begun) return;
      begun = true;
      clearTimeout(decodeLimit);
      // Give the decoded scene a presentation opportunity before starting the
      // actual clock, so a cold raster/upload cannot skip the opening dock beat.
      let started = null;
      const step = () => {
        if (disposed) return;
        const now = performance.now();
        if (started === null) {
          started = now;
          clearTimeout(timeLimit);
          timeLimit = setTimeout(onDone, SAS_DURATION + 200);
          if (canPlaySound.current && !document.hidden) void soundtrack.play().catch(() => {});
        }
        const elapsed = now - started;
        paint(Math.min(elapsed, SAS_DURATION));
        if (elapsed < SAS_DURATION) frame = requestAnimationFrame(step);
        else onDone();
      };
      frame = requestAnimationFrame(() => { if (!disposed) frame = requestAnimationFrame(step); });
      // A background tab can stop rAF before the first frame; keep a hard exit.
      timeLimit = setTimeout(onDone, SAS_DURATION + 1400);
    };
    const reduce = () => { if (media.matches) onDone(); };
    const pauseOnHide = () => { if (document.hidden) soundtrack.pause(); };
    soundtrack.volume = .55;
    document.addEventListener("visibilitychange", pauseOnHide);
    media.addEventListener("change", reduce);
    paint(0);
    // Decode just the selected illustration. The dock opens even on a slow/broken fetch.
    decodeLimit = setTimeout(begin, 900);
    const images = [gallery.current, ...platform.querySelectorAll("img")].filter(Boolean);
    Promise.allSettled([...images.map(img => img.decode?.()), trip.warm?.ready]).then(begin);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      clearTimeout(decodeLimit);
      clearTimeout(timeLimit);
      media.removeEventListener("change", reduce);
      document.removeEventListener("visibilitychange", pauseOnHide);
      observer.disconnect();
      soundtrack.pause();
      if (modal.open) modal.close();
    };
  }, [onDone, returning, trip]);

  return (
    <dialog ref={dialog} className="fa-sas-overlay" aria-label={I18N.t(returning ? "EXP_SAS_RETURN_TITLE" : "EXP_SAS_TITLE")}
      onCancel={(event) => { event.preventDefault(); onDone(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onDone(); }}>
      <div className="fa-sas-panel">
        <section ref={scene} className="fa-sas-scene" data-world={world} data-direction={returning ? "return" : "departure"} style={{ "--light": tone, "--light-rgb": rgb }}>
          <div className="fa-sas-side" /><div className="fa-sas-side fa-sas-right" />
          <div className="fa-sas-deep" aria-hidden="true">
            <div className="fa-sas-gallery"><img ref={gallery} src={`assets/expedition-sas/${world}.webp?v=1`} alt="" /></div>
            <div className="fa-sas-door"><span className="fa-sas-bolts" /></div>
            <div className="fa-sas-door fa-sas-right"><span className="fa-sas-bolts" /></div>
          </div>
          <div className="fa-sas-frame-bar" />
          <div className="fa-sas-railbed" aria-hidden="true">
            <svg className="fa-sas-rails" viewBox="0 0 1000 220" preserveAspectRatio="none">
              <defs><linearGradient id="fa-sas-rail"><stop stopColor="#553927" /><stop offset=".51" stopColor="#f8b671" /><stop offset="1" stopColor="#221710" /></linearGradient></defs>
              <path d="M92 218 462 5h14L243 218Zm665 0L524 5h14l370 213Z" fill="#17100b" stroke="#503c2f" />
              <path d="M123 218 469 6m62 0 346 212M247 218 479 8m42 0 232 210" fill="none" stroke="url(#fa-sas-rail)" strokeWidth="4" />
              <path d="M384 56h232m-271 27h310m-357 35h404m-460 43h516m-575 47h634" fill="none" stroke="#b48b6370" strokeWidth="3" />
            </svg>
          </div>
          <div className="fa-sas-dock-light" />
          <div ref={sill} className="fa-sas-deep-seuil" />
          <div className="fa-sas-deck-window">
            <div ref={deck} className="fa-sas-deck">
              {trip.cards.map(b => (
                <div key={b.id} className="fa-sas-slot" data-entity-card={b.id}>
                  <div className="fa-sas-card-shell"><window.CreatureCard beast={b} result hideStats /></div>
                </div>
              ))}
            </div>
          </div>
          <div ref={destination} className="fa-sas-ready-note" aria-hidden="true"><span>{I18N.t("EXP_SAS_DEST")}</span><strong>{worldName}</strong></div>
          <div ref={summary} className="fa-sas-end-card">
            <div className="fa-sas-end-inner"><small>{worldName}</small><b>{I18N.t("EXP_SAS_EN_ROUTE")}</b>
              {!returning && <span>{I18N.t("EXP_BACK_AT", fmtClock(trip.endsAt, locale))}</span>}</div>
          </div>
          <span ref={phase} className="fa-sas-stage-chip" aria-hidden="true" />
          <div className="fa-sas-clock" aria-hidden="true"><small>{I18N.t("EXP_SAS_ROUTE")}</small><strong>{worldName}</strong></div>
        </section>
        <button type="button" className="fa-sas-skip" onClick={onDone}>{I18N.t("TUT_SKIP")}</button>
      </div>
      <audio ref={audio} preload={sound ? "auto" : "none"} src="assets/expedition-sas/departure.mp3?v=1" />
    </dialog>
  );
}

function Expeditions() {
  const { g, actions, toast, citadelle, loopPass } = useFA();
  const initialReturn = XU.expeditionReturnState(g.expeditions, Date.now() + (g.expNowOffset || 0)).ready[0];
  const [view, setView] = useState(initialReturn ? "track" : "dest"); // dest | config | track | loot
  const [selWorld, setSelWorld] = useState(initialReturn?.destination || XU.WORLDS[0].id);
  const claimLock = useRef(false);
  const [sel, setSel] = useState([]);
  const [durH, setDurH] = useState(8);            // heures, curseur 1 -> 12
  const [mode, setMode] = useState("prudente");
  const [ticket, setTicket] = useState(null);     // null | "argent" | "or"
  const [busyCall, setBusyCall] = useState(false);
  const [fx, setFx] = useState(null);              // { worldId, endsAt, cards } pendant l'animation
  const [justLaunched, setJustLaunched] = useState(null);
  const [claiming, setClaiming] = useState(false);
  const [rfx, setRfx] = useState(null);            // { worldId, ids, success } : retour du portail
  const [loot, setLoot] = useState(null);          // { success, rewards, fa_week, worldId, beastIds }
  const [confirmRecall, setConfirmRecall] = useState(false);
  const [, setTick] = useState(0);
  const fxWorldRef = useRef(null);   // monde de l'anim en cours (lu par endFx, jamais périmé)
  const flashTimer = useRef(null);   // pulse justLaunched 800 ms
  const claimTimer = useRef(null);   // burst claiming 750 ms
  const endReturnFx = useCallback(() => setRfx(null), []);

  // Tick 1 s seulement là où un compte à rebours est VISIBLE ET VIVANT :
  // dest/track avec au moins une expédition qui court encore.
  const nowPre = Date.now() + (g.expNowOffset || 0);
  const anyRunning = (Array.isArray(g.expeditions) ? g.expeditions : []).some((e) => XU.statusOf(e, nowPre) === "running");
  const ticking = anyRunning;
  useEffect(() => {
    if (!ticking) return undefined;
    const t = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [ticking]);
  // Rafraîchit à l'OUVERTURE de l'écran ; le changement de jeton est déjà
  // couvert par l'effet global d'app.jsx (sinon double requête au boot).
  useEffect(() => { if (g.authToken) actions.expeditionsState(); }, []);
  useEffect(() => () => {
    if (flashTimer.current) clearTimeout(flashTimer.current);
    if (claimTimer.current) clearTimeout(claimTimer.current);
  }, []);

  const now = Date.now() + (g.expNowOffset || 0);
  const exps = Array.isArray(g.expeditions) ? g.expeditions : [];
  const byDest = {};
  exps.forEach((e) => { byDest[e.destination] = e; });
  const busyIds = new Set(exps.flatMap((e) => (Array.isArray(e.beast_ids) ? e.beast_ids : [])));
  const serverLoop=loopPass?.mobile?.live?loopPass.mobile.run:null;
  const reservedIds=new Set([...(Array.isArray(serverLoop?.selected)?serverLoop.selected:[]),...(Array.isArray(loopPass?.legacySelected)?loopPass.legacySelected:[])]);
  const reservedKey=[...reservedIds].sort().join("|");
  useEffect(()=>setSel(old=>old.some(id=>reservedIds.has(id))?old.filter(id=>!reservedIds.has(id)):old),[reservedKey]);
  // Épuisement post-échec Risquée : servi par GET /expeditions/state (g.expExhausted),
  // donc fiable après rechargement — `until` est en epoch ms serveur.
  const exhausted = Array.isArray(g.expExhausted) ? g.expExhausted : [];
  const exhaustedIds = new Set(exhausted.flatMap((x) => (x.until > now ? x.ids : [])));
  const roster = Array.isArray(g.roster) ? g.roster : [];
  const beastById = (id) => roster.find((b) => b && String(b.id) === String(id));
  // Les références du lot sont capturées avant le rafraîchissement du /save.
  const cardsById = (ids) => (Array.isArray(ids) ? ids : []).map(beastById).filter(Boolean);

  // Une vue orpheline (expédition rappelée/réclamée ailleurs, butin absent)
  // retombe sur les destinations — via un effet, jamais en plein rendu.
  const trackOrphan = view === "track" && !byDest[selWorld];
  const lootOrphan = view === "loot" && !loot;
  useEffect(() => { if (trackOrphan || lootOrphan) setView("dest"); }, [trackOrphan, lootOrphan]);

  // ---- Lancement : serveur d'abord (taux figé), animation ensuite ----
  const endFx = useCallback(() => {
    // Le monde vient d'une ref (jamais périmée dans la closure du setTimeout) ;
    // l'updater de setFx reste PUR — pas de setState imbriqué dedans.
    const wid = fxWorldRef.current;
    if (!wid) return;
    fxWorldRef.current = null;
    setFx(null);
    setJustLaunched(wid);
    clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setJustLaunched(null), 800);
    setView("dest"); setSel([]);
  }, []);
  if ((!g.wallet || !g.authToken) && !window.FA_LOCAL_PREVIEW) {
    return (
      <div className="container">
        <SectionHead eyebrow="◇ IDLE" title={I18N.t("EXP_TITLE")} sub={I18N.t("EXP_SUB")} />
        <div className="muted mono" style={{ textAlign: "center", padding: 24 }}>{I18N.t("EXP_LOGIN")}</div>
      </div>
    );
  }

  async function launch() {
    if (busyCall || fxWorldRef.current || sel.length !== 3 || sel.some(id=>reservedIds.has(id))) return;
    const cards = cardsById(sel);
    const warm = !reducedMotion() && !g.options?.reducedMotion ? warmSas(selWorld,cards) : null;
    setBusyCall(true);
    let r = await actions.expeditionsStart({ destination: selWorld, beast_ids: sel, mode, duration_s: durH * 3600, ticket });
    if (!r.ok && r.reason === "retry") r = await actions.expeditionsStart({ destination: selWorld, beast_ids: sel, mode, duration_s: durH * 3600, ticket });
    setBusyCall(false);
    // reason "auth" : app.jsx a déjà affiché AUTH_EXPIRED — pas de second toast.
    if (!r.ok) { if(r.reason==="bete_en_boucle")loopPass?.mobile?.refresh?.(); if (r.reason !== "auth") toast(expErr(r.reason), "bad"); return; }
    if (reducedMotion() || g.options?.reducedMotion) {
      toast(I18N.t("EXP_STATUS_RUNNING") + " · " + r.expedition.success_rate + " %", "good");
      setView("dest"); setSel([]);
      return;
    }
    fxWorldRef.current = selWorld;
    setFx({ worldId: selWorld, cards, endsAt: new Date(r.expedition.ends_at), warm });
  }

  // ---- Claim : résolution serveur puis vue butin ----
  async function claim(e) {
    if (busyCall || claimLock.current || XU.statusOf(e, Date.now() + (g.expNowOffset || 0)) !== "ready") return;
    const cards = cardsById(e.beast_ids);
    const warm = !reducedMotion() && !g.options?.reducedMotion ? warmSas(e.destination,cards) : null;
    claimLock.current = true;
    setBusyCall(true); setClaiming(true);
    let r;
    try {
      r = await actions.expeditionsClaim(e.id);
      if (!r.ok && r.reason === "retry") r = await actions.expeditionsClaim(e.id);
    } catch (error) {
      r = { ok: false, reason: "network" };
    } finally {
      claimLock.current = false;
      setBusyCall(false);
    }
    if (!r.ok) { setClaiming(false); if (r.reason !== "auth") toast(expErr(r.reason), "bad"); return; }
    setClaiming(false);   // le portail de retour prend le relais (même batch React : pas de trou)
    setLoot({ success: r.success, rewards: r.rewards, fa_week: r.fa_week, worldId: e.destination, beastIds: e.beast_ids || [] });
    setSelWorld(e.destination);
    setView("loot");
    // Le même quai s’ouvre en sens inverse, après validation serveur seulement.
    if (!reducedMotion() && !g.options?.reducedMotion) {
      setRfx({ worldId: e.destination, cards, success: r.success !== false, warm });
    }
  }

  async function doRecall(e) {
    if (busyCall) return;
    setBusyCall(true);
    let r = await actions.expeditionsRecall(e.id);
    if (!r.ok && r.reason === "retry") r = await actions.expeditionsRecall(e.id);
    setBusyCall(false);
    setConfirmRecall(false);
    if (!r.ok) { if (r.reason !== "auth") toast(expErr(r.reason), "bad"); return; }
    setView("dest");
  }

  const world = XU.worldOf(selWorld) || XU.WORLDS[0];
  const wName = (w) => I18N.t(w.i18nKey);

  function WorldHead() {
    return (
      <div className="exq-headworld">
        <span style={{ width: 6, height: 22, background: world.color, flex: "none" }} />
        <div style={{ minWidth: 0 }}>
          <div className="eyebrow" style={{ fontSize: 10, color: world.color }}>{I18N.t("EXP_AFFINITY")} {world.type}</div>
          <b className="exq-sector-title">{wName(world)}</b>
        </div>
      </div>
    );
  }

  // ============ VUE DESTINATIONS ============
  function renderDest() {
    let running = 0, ready = 0;
    XU.WORLDS.forEach((w) => {
      const s = XU.statusOf(byDest[w.id], now);
      if (s === "running") running++; else if (s === "ready") ready++;
    });
    const fa = g.expFaWeek;
    return (
      <div className="exq-col">
        <h2 className="section-label">{I18N.t("PG_DESTINATIONS")}</h2>
        <div className="exq-summary">
          <span className="exq-mono"><b style={{ color: "var(--elec)" }}>{running}</b> {I18N.t("EXP_STATUS_RUNNING")}</span>
          <span className="exq-vline" />
          <span className="exq-mono" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            {ready > 0 && <span className="exq-dot" />}
            <b style={{ color: "var(--fire)" }}>{ready}</b> {I18N.t("EXP_STATUS_READY")}
          </span>
        </div>
        {fa && (
          <div className="panel" style={{ padding: "10px 13px", display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: 10, alignItems: "center" }}>
            <div style={{ minWidth: 0 }}>
              <div className="exq-mono" style={{ fontSize: 10, color: "var(--text-dim)", marginBottom: 5 }}>{I18N.t("EXP_FA_WEEK")}</div>
              <Bar frac={Math.min(1, (fa.granted || 0) / (fa.cap || 5000))} kind="xp" />
            </div>
            <b className="exq-mono" style={{ color: "var(--fire)" }}>{fa.granted || 0}/{fa.cap || 5000}</b>
          </div>
        )}
        <div className="exq-worlds">
          {XU.WORLDS.map((w) => {
            const e = byDest[w.id];
            const s = XU.statusOf(e, now);
            const border = s === "ready" ? "rgba(247,147,26,.55)" : s === "running" ? `rgba(${w.rgb},.35)` : "var(--line)";
            // Une carte « à réclamer » OUVRE le suivi, elle n'encaisse pas : le
            // butin tiré au claim est définitif, il doit rester un geste
            // délibéré (bouton Réclamer de la vue suivi) et pas le hasard d'un
            // clic destiné à consulter. (vécu : un joueur croyait regarder sa
            // carte et recevait le butin sans avoir rien réclamé.)
            const onClick = s === "free"
              ? () => { setSelWorld(w.id); setSel([]); setDurH(8); setMode("prudente"); setTicket(null); setView("config"); }
              : () => { setSelWorld(w.id); setConfirmRecall(false); setView("track"); };
            return (
              <button key={w.id} className="exq-world" onClick={onClick} aria-pressed={selWorld === w.id} data-status={s}
                style={{ "--sector": w.color, border: "1px solid " + border, boxShadow: s === "ready" ? "0 0 16px rgba(247,147,26,.22)" : "none" }}>
                <span className="exq-worldbar" style={{ background: w.color }} />
                {justLaunched === w.id && <span className="exq-fresh" style={{ borderColor: w.color }} />}
                <span className="exq-worldhead">
                  <b>{wName(w)}</b>
                  <span className="exq-aff exq-mono" style={{ color: w.color, borderColor: `rgba(${w.rgb},.4)`, background: `rgba(${w.rgb},.08)` }}>{w.type}</span>
                </span>
                {s === "free" && <span className="exq-mono exq-dim">{I18N.t("EXP_STATUS_FREE")} · ›</span>}
                {s === "running" && (
                  <span className="exq-worldrow">
                    <span className="exq-mono exq-dim">{modeLabel(e.mode)}</span>
                    <b className="exq-mono" style={{ color: "var(--elec)", fontVariantNumeric: "tabular-nums" }}>{XU.fmtCountdown(new Date(e.ends_at).getTime() - now)}</b>
                  </span>
                )}
                {s === "ready" && (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
                    <span className="exq-dot" />
                    <b className="exq-mono" style={{ color: "var(--fire)", fontSize: 12 }}>{I18N.t("EXP_STATUS_READY")} ›</b>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ============ VUE CONFIGURATION ============
  function renderConfig() {
    const team = sel.map(beastById).filter(Boolean);
    const ready3 = sel.length === 3 && !sel.some(id=>reservedIds.has(id));
    const pow = XU.collectionPower(team);
    const affBonus = XU.affinityBonus(team, selWorld);
    // Le taux NE DÉPEND PLUS DU MODE : Prudente et Risquée affichent le même
    // chiffre, et c'est voulu. Le mode joue sur ce qu'on perd en échec, pas sur
    // les chances. Seul le ticket Or déplace le taux, à 100 %.
    const pct = XU.previewStartRate(team, selWorld, ticket);
    const successColor = rateColor(pct);
    const warnTeam = sel.some((id) => (g.selected || []).includes(id));
    // Poussière de FB : la condition est AFFICHÉE, pas devinée (elle ne
    // dépend pas que de l'équipe — durée et compte vérifié on-chain aussi).
    const dust = g.expDust;
    const dustTeamOk = !!dust && ready3 && XU.isDustTeam(team, dust.minRarity);
    const dustAccountOk = g.onchainVerified === true;
    const dustCapped = !!dust && (dust.left === 0 || dust.used >= dust.cap);
    const dustEligible = !!dust && !dustCapped && dustTeamOk && dustAccountOk && durH >= dust.minHours;
    // Aperçu du butin dans les deux issues — c'est ce qui rend le choix de mode
    // lisible sans calcul : à droite, ce que la Risquée abandonne.
    const win = ready3 ? XU.previewLoot(selWorld, durH, mode, ticket, true, g.expFragmentRewardPercent) : null;
    const lose = ready3 ? XU.previewLoot(selWorld, durH, mode, ticket, false, g.expFragmentRewardPercent) : null;
    const silverLeft = g.ticketsSilver | 0;
    const goldLeft = g.ticketsGold | 0;
    return (
      <div className="design-exp-preparation" style={{ "--sector": world.color }}><section className="progress-exp-main"><div className="progress-destination-hero"><window.DesignBackdrop view="expeditions"/><div>{WorldHead()}</div></div><div className="design-exp-settings"><div className="exq-steprow">
          <span className="eyebrow" style={{ fontSize: 10 }}>1 · {I18N.t("EXP_SELECT_3")}</span>
          <b className="exq-mono exq-crew-meter" data-ready={ready3} aria-live="polite">{sel.length} / 3</b>
        </div>{reservedIds.size>0&&<div className="exq-loop-legend"><img src="assets/nav-icons/citadel/loop-auto.webp" width="26" height="26" alt="" aria-hidden="true"/><span>{I18N.t("EXP_LOOP_LEGEND")}</span></div>}<div className="exq-roster">
          {roster.map((b) => {
            const isTired = exhaustedIds.has(b.id);
            const loopReserved=reservedIds.has(b.id);
            const isBusy = busyIds.has(b.id) || isTired || loopReserved;
            const selected = sel.includes(b.id);
            const toggle = () => {
              if (isBusy) return;
              setSel((s) => s.includes(b.id) ? s.filter((x) => x !== b.id) : (s.length < 3 ? [...s, b.id] : s));
            };
            return <ExpeditionRosterCard key={b.id} b={b} isTired={isTired} isBusy={isBusy}
              selected={selected&&!loopReserved} activeTeam={(g.selected || []).includes(b.id)} loopReserved={loopReserved} loopPaused={serverLoop?.state==="paused"} citadelle={citadelle}
              ready3={ready3} toggle={toggle}/>;
          })}
        </div>{warnTeam && <div className="exq-warn"><span style={{ color: "var(--fire)" }}>⚠</span><span>{I18N.t("EXP_TEAM_WARN")}</span></div>}<span className="eyebrow" style={{ fontSize: 10 }}>2 · {I18N.t("EXP_DURATION")}</span><div className="exq-durbox">
          <div className="exq-durhead">
            <b className="exq-mono exq-durval">{durH} {I18N.t("EXP_HOURS")}</b>
            <span className="exq-mono exq-dim" style={{ fontSize: 10 }}>{I18N.t("EXP_BACK_AT", fmtClock(new Date(Date.now() + durH * 3600e3)))}</span>
          </div>
          <input type="range" className="exq-slider" min={XU.DURATION_MIN_H} max={XU.DURATION_MAX_H} step={1}
            value={durH} onChange={(e) => setDurH(parseInt(e.target.value, 10))}
            aria-label={I18N.t("EXP_DURATION")} />
          <div className="exq-durticks exq-mono">
            <span>{XU.DURATION_MIN_H}h</span><span>6h</span><span>{XU.DURATION_MAX_H}h</span>
          </div>
          <div className="exq-mono exq-durnote">{I18N.t("EXP_DURATION_NOTE")}</div>
        </div><span className="eyebrow" style={{ fontSize: 10 }}>3 · {I18N.t("EXP_MODE_PRUDENT")} / {I18N.t("EXP_MODE_RISKY")}</span><div className="exq-modes">
          {[["prudente", "EXP_MODE_PRUDENT", "EXP_MODE_PRUDENT_SUB", "var(--elec)", "rgba(0,240,255,.08)"],
            ["risquee", "EXP_MODE_RISKY", "EXP_MODE_RISKY_SUB", "var(--alert)", "rgba(255,59,92,.1)"]].map(([k, tk, sk, accent, bgOn]) => {
            const on = mode === k;
            return (
              <button key={k} onClick={() => setMode(k)} className="exq-toggle" aria-pressed={on} data-mode={k} style={{ alignItems: "flex-start", background: on ? bgOn : "var(--bg-panel)", borderColor: on ? accent : "var(--line)", color: on ? accent : "var(--text)" }}>
                <b style={{ fontSize: 13, letterSpacing: ".5px" }}>{I18N.t(tk)}</b>
                <span style={{ fontSize: 10, lineHeight: 1.35, color: "var(--text-dim)", textAlign: "left" }}>{I18N.t(sk)}</span>
              </button>
            );
          })}
        </div><span className="eyebrow" style={{ fontSize: 10 }}>4 · {I18N.t("EXP_TICKET_STEP")}</span><div className="exq-tickets">
          {[[null, "EXP_TICKET_NONE", "EXP_TICKET_NONE_SUB", "var(--text-dim)", 999],
            ["argent", "EXP_TICKET_SILVER", "EXP_TICKET_SILVER_SUB", "var(--elec)", silverLeft],
            ["or", "EXP_TICKET_GOLD", "EXP_TICKET_GOLD_SUB", "var(--gold)", goldLeft]].map(([k, tk, sk, accent, left]) => {
            const on = ticket === k;
            const out = left <= 0;
            return (
              <button key={String(k)} className="exq-toggle exq-ticket" disabled={out} aria-pressed={on}
                onClick={() => { if (!out) setTicket(k); }}
                style={{ alignItems: "flex-start", background: on ? "rgba(255,230,0,.08)" : "var(--bg-panel)",
                  borderColor: on ? accent : "var(--line)", color: on ? accent : out ? "var(--text-faint)" : "var(--text)",
                  opacity: out ? 0.5 : 1, cursor: out ? "not-allowed" : "pointer" }}>
                {k !== null && <TicketIcon kind={k === "or" ? "gold" : "silver"} s={39} />}
                <b style={{ fontSize: 12, letterSpacing: ".4px" }}>
                  {I18N.t(tk)}{k !== null && <span className="exq-mono" style={{ fontSize: 10, opacity: 0.7 }}> ×{left}</span>}
                </b>
                <span style={{ fontSize: 10, lineHeight: 1.35, color: "var(--text-dim)", textAlign: "left" }}>{I18N.t(sk)}</span>
              </button>
            );
          })}
        </div></div></section><aside className="progress-exp-return"><p className="section-label">{I18N.t('PG_REWARDS')}</p><div className="panel" style={{ padding: "13px 14px", border: "1px solid " + (ready3 ? successColor : "var(--line)") }}>
          <div className="eyebrow" style={{ fontSize: 10, marginBottom: 7 }}>{I18N.t("EXP_RATE")}</div>
          {ready3 ? (
            <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
              <b style={{ fontSize: 44, lineHeight: 0.9, color: successColor, textShadow: "0 0 18px rgba(0,0,0,.4)" }}>{pct} %</b>
              <span className="exq-mono" style={{ fontSize: 11, lineHeight: 1.5, color: "var(--text-dim)" }}>
                {I18N.t("EXP_POWER")} <b style={{ color: "var(--text)" }}>{pow.toLocaleString()}</b><br />
                {I18N.t("EXP_AFFINITY")} {world.type} <b style={{ color: world.color }}>+{affBonus} %</b>
              </span>
            </div>
          ) : (
            <span style={{ color: "var(--text-dim)" }}>{I18N.t("EXP_SELECT_3")}</span>
          )}
          {ready3 && ticket === "or" && (
            <div className="exq-mono exq-goldnote">{I18N.t("EXP_TICKET_GOLD_LOCKED")}</div>
          )}
          {ready3 && <div className="exq-mono" style={{ fontSize: 10, color: "var(--text-faint)", marginTop: 6 }}>{I18N.t("EXP_RATE_NOTE")}</div>}
          {ready3 && win && (
            <div className="exq-lootprev">
              <div className="exq-lootcol">
                <span className="exq-mono exq-cap">{I18N.t("EXP_LOOT_WIN")}</span>
                <b className="exq-mono" style={{ color: "var(--success)" }}>+{win.fa} FA</b>
                <span className="exq-mono exq-dim">+{win.xp} XP</span>
                <span className="exq-mono" style={{ color: world.color }}>+{XU.fragmentLabel(win.frags, win.fragRange)} · {I18N.t("EXP_FRAG")} {win.rank}</span>
                {win.core_frags > 0 && <span className="exq-mono" style={{ color: world.color }}>+{XU.fragmentLabel(win.core_frags, win.coreFragRange)} · ⬡ {I18N.t("EXP_FRAG_CORE")} {win.rank}</span>}
              </div>
              <div className="exq-lootsep" />
              <div className="exq-lootcol">
                <span className="exq-mono exq-cap">{I18N.t("EXP_LOOT_LOSE")}</span>
                {lose.fa > 0
                  ? <b className="exq-mono" style={{ color: "var(--text-dim)" }}>+{lose.fa} FA</b>
                  : <b className="exq-mono" style={{ color: "var(--alert)" }}>0 FA</b>}
                <span className="exq-mono exq-dim">+{lose.xp} XP</span>
                <span className="exq-mono" style={{ color: lose.frags > 0 ? world.color : "var(--text-faint)" }}>+{XU.fragmentLabel(lose.frags, lose.fragRange)} · {I18N.t("EXP_FRAG")} {lose.rank}</span>
                {lose.core_frags > 0 && <span className="exq-mono" style={{ color: world.color }}>+{XU.fragmentLabel(lose.core_frags, lose.coreFragRange)} · ⬡ {I18N.t("EXP_FRAG_CORE")} {lose.rank}</span>}
              </div>
            </div>
          )}
          {/* La règle et le compteur viennent du serveur ; aucun chiffre avant chargement. */}
          {dust && (
            <div className={dustEligible ? "exq-epicbox" : "exq-mono exq-dustnote"}>
              {dustEligible && <span style={{ color: "var(--gold)", fontSize: 15, flex: "none" }}>◈</span>}
              <div style={{ minWidth: 0 }}>
                <b style={{ fontSize: 11, lineHeight: 1.4 }}>{I18N.t("EXP_DUST")}</b>
                <div className="exq-mono" style={{ fontSize: 11, marginTop: 4 }}>
                  {I18N.t("EXP_DUST_WEEK", dust.used, dust.cap)}
                </div>
                <div style={{ fontSize: 11, marginTop: 3, color: dustCapped ? "var(--alert)" : "var(--text-dim)" }}>
                  {dustCapped ? I18N.t("EXP_DUST_CAPPED") : I18N.t("EXP_DUST_LEFT", dust.left)}
                </div>
                <div className="exq-mono" style={{ fontSize: 11, lineHeight: 1.5, marginTop: 6 }}>
                  {I18N.t("EXP_DUST_RULE", XU.formatDustFB(dust.sats, I18N.getLang()),
                    Number((dust.probability * 100).toFixed(8)).toLocaleString(I18N.getLang().toLowerCase(), { maximumFractionDigits: 8 }),
                    dust.minHours, dust.cap)}
                </div>
                <div style={{ fontSize: 11, lineHeight: 1.5, color: "var(--text-dim)", marginTop: 4 }}>
                  {I18N.t("EXP_DUST_CONDITIONS", I18N.t(dust.minRarity))}
                </div>
                <div style={{ fontSize: 11, lineHeight: 1.5, color: "var(--text-dim)", marginTop: 4 }}>
                  {I18N.t("EXP_DUST_DESTINATION")}
                </div>
                {!dustCapped && durH < dust.minHours && (
                  <div style={{ marginTop: 4 }}>{I18N.t("EXP_DUST_NEEDS_H", dust.minHours)}</div>
                )}
                {!dustCapped && !dustAccountOk && (
                  <div style={{ marginTop: 4 }}>{I18N.t("EXP_DUST_NEEDS_ONCHAIN")}</div>
                )}
                {!dustCapped && sel.length > 0 && !dustTeamOk && (
                  <div style={{ marginTop: 4 }}>{I18N.t("EXP_DUST_NEEDS_RARITY", I18N.t(dust.minRarity))}</div>
                )}
              </div>
            </div>
          )}
        </div><button className="exq-launch" disabled={!ready3 || busyCall} onClick={launch}
          style={ready3 ? { background: "linear-gradient(180deg, #14e0a0, #0fae7d)", border: "1px solid #6dffce", color: "#031a12", boxShadow: "0 0 22px rgba(39,224,138,.4)" } : {}}>
          ⬢ {I18N.t("EXP_LAUNCH")}
        </button><div className="exq-mono" style={{ textAlign: "center", fontSize: 11, color: "var(--text-dim)" }}>{I18N.t("EXP_FREE_ENTRY")}</div></aside></div>
    );
  }

  // ============ VUE SUIVI ============
  function renderTrack() {
    const e = byDest[selWorld];
    if (!e) return null;   // l'effet trackOrphan ramène sur les destinations
    const endsAt = new Date(e.ends_at).getTime();
    const startedAt = new Date(e.started_at).getTime();
    const remain = Math.max(0, endsAt - now);
    // À 00:00 la vue bascule : RÉCLAMER remplace Rappeler (qui 409-erait,
    // le serveur refuse le rappel d'une expédition déjà arrivée à terme).
    const isReady = XU.statusOf(e, now) === "ready";
    const progPct = Math.round(Math.min(100, Math.max(0, (1 - remain / Math.max(1, endsAt - startedAt)) * 100)));
    const rate = e.success_rate;
    const crew = (e.beast_ids || []).map(beastById).filter(Boolean);
    return (
      <div className="exq-col">
        {BackRow()}
        {WorldHead()}
        <div className="exq-trackbox">
          <div className="eyebrow" style={{ fontSize: 10, color: isReady ? "var(--fire)" : "var(--elec)" }}>{I18N.t(isReady ? "EXP_STATUS_READY" : "EXP_STATUS_RUNNING")}</div>
          {isReady ? <b className="exq-return-arrived">{I18N.t("ALERT_EXP_ONE")}</b>
            : <b className="exq-mono exq-bigtime">{XU.fmtCountdown(remain)}</b>}
          {!isReady && <span className="exq-mono exq-dim">{I18N.t("EXP_BACK_AT", fmtClock(new Date(endsAt)))}</span>}
          <div className="exq-prog"><div style={{ width: progPct + "%" }} /></div>
        </div>
        {isReady && <button className="exq-launch exq-claim-primary" disabled={busyCall} onClick={() => claim(e)}>
          {I18N.t("EXP_CLAIM")}
        </button>}
        <div className="exq-statrow">
          <div><span className="exq-mono exq-cap">MODE</span><b style={{ color: e.mode === "risquee" ? "var(--alert)" : "var(--elec)" }}>{modeLabel(e.mode)}</b></div>
          <div><span className="exq-mono exq-cap">⏱</span><b>{durLabel(e.duration_s)}</b></div>
          <div><span className="exq-mono exq-cap">%</span><b style={{ color: rateColor(rate) }}>{rate} %</b></div>
        </div>
        <span className="exq-mono" style={{ fontSize: 10, color: "var(--text-faint)", marginTop: -8 }}>{I18N.t("EXP_RATE_LOCKED")}</span>
        <div className="eyebrow" style={{ fontSize: 10 }}>{I18N.t("EXP_CREW")}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
          {crew.map((b) => {
            const tm = typeMeta(b.type);
            return (
              <div key={b.id} className="exq-crewrow">
                <span className="exq-crewart" style={{ background: `linear-gradient(150deg, rgba(${tm.rgb},.16), rgba(6,9,18,.6))` }}>
                  <img src={window.NewInterface.entityArt(b)} alt="" draggable="false" />
                </span>
                <div style={{ minWidth: 0 }}>
                  <b style={{ display: "block", fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{D.displayName(b)}</b>
                  <span className="exq-mono" style={{ fontSize: 10 }}>
                    <span style={{ color: tm.color }}>{b.type}</span>{" "}
                    <span style={{ color: D.RARITY_COLORS[b.rarity] || "var(--text-dim)" }}>{b.rarity}</span>
                  </span>
                </div>
                <b className="exq-mono" style={{ flex: "none", color: "var(--text-dim)", fontSize: 12 }}>NIV {b.level}</b>
              </div>
            );
          })}
        </div>
        {!isReady && (!confirmRecall ? (
          <button className="exq-recall" onClick={() => setConfirmRecall(true)}>{I18N.t("EXP_RECALL")}</button>
        ) : (
          <div className="exq-recallbox">
            <b style={{ color: "var(--alert)", fontSize: 14 }}>{I18N.t("EXP_RECALL")}</b>
            <span style={{ fontSize: 12, lineHeight: 1.45, color: "var(--text-dim)" }}>{I18N.t("EXP_RECALL_CONFIRM")}</span>
            <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 8 }}>
              <button className="btn" onClick={() => setConfirmRecall(false)}>{I18N.t("CANCEL")}</button>
              <button className="btn" disabled={busyCall} style={{ background: "var(--alert)", borderColor: "#ff8ba4", color: "#14030a", fontWeight: 700 }} onClick={() => doRecall(e)}>{I18N.t("EXP_RECALL_YES")}</button>
            </div>
          </div>
        ))}
      </div>
    );
  }

  // ============ VUE BUTIN ============
  function renderLoot() {
    if (!loot) return null;   // l'effet lootOrphan ramène sur les destinations
    const rw = loot.rewards || {};
    const frags = rw.frags || {};
    const fragRanks = Object.keys(XU.FRAGMENT_COSTS).filter((rk) => (frags[rk] || 0) > 0);
    // Fragments de core : absents des réponses d'un serveur antérieur — rien ne s'affiche alors.
    const coreFrags = rw.core_frags || {};
    const coreFragRanks = Object.keys(XU.CORE_FRAGMENT_COSTS).filter((rk) => (coreFrags[rk] || 0) > 0);
    const failed = loot.success === false;
    const crew = (loot.beastIds || []).map(beastById).filter(Boolean);
    const fa = loot.fa_week || g.expFaWeek || { granted: 0, cap: 20000 };
    return (
      <div className="exq-col">
        <div>
          <div className="eyebrow" style={{ fontSize: 10, color: failed ? "var(--alert)" : "var(--fire)" }}>{wName(world)}</div>
          <b style={{ fontSize: 20 }}>{failed ? I18N.t("EXP_HARD_RETURN") : I18N.t("EXP_VICTORY")}</b>
        </div>
        {failed && <div className="exq-warn" style={{ background: "rgba(255,59,92,.08)", borderColor: "rgba(255,59,92,.35)" }}><span style={{ color: "var(--alert)" }}>⚠</span><span>{I18N.t("EXP_EXHAUSTED")}</span></div>}
        {rw.dust && (
          <div className="exq-dustbox">
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
              <span className="exq-mono exq-goldchip">◈ ULTRA-RARE</span>
              <span className="exq-mono" style={{ fontSize: 9, letterSpacing: 1, color: "var(--gold)", opacity: 0.85 }}>ON-CHAIN</span>
            </div>
            <b style={{ fontSize: 19, color: "#ffe6a8", textShadow: "0 0 16px rgba(255,230,0,.5)" }}>{I18N.t("EXP_DUST")}</b>
            {XU.formatDustFB(rw.dust_sats, I18N.getLang()) && (
              <b className="exq-mono">{I18N.t("EXP_DUST_GAIN", XU.formatDustFB(rw.dust_sats, I18N.getLang()))}</b>
            )}
            <span style={{ fontSize: 11, lineHeight: 1.5 }}>{I18N.t("EXP_DUST_DESTINATION")}</span>
          </div>
        )}
        {rw.ticket && (
          <div className="exq-ticketbox">
            <TicketIcon kind="gold" s={54} />
            <div style={{ minWidth: 0 }}>
              <b style={{ display: "block", fontSize: 15 }}>{I18N.t("EXP_TICKET")}</b>
            </div>
          </div>
        )}
        {fragRanks.length > 0 && (
          <div className="panel" style={{ padding: 0, overflow: "hidden" }}>
            {/* Illustration du butin : sans elle, une ligne « Fragments C ×2 »
                ne montrait rien de ce qu'on venait de trouver. */}
            <h3 style={{ margin: 0, padding: "10px 13px 9px", fontSize: 14, lineHeight: 1.25 }}>{I18N.t("EXP_LOOT_RELIC_TITLE")}</h3>
            <img src="assets/expedition-loot-painted-relics.webp" alt="" width={1200} height={427} style={{ display: "block", width: "100%", height: "auto", maxHeight: 250, objectFit: "contain", background: "#0b1016" }} />
            <div style={{ padding: "12px 13px", display: "flex", flexDirection: "column", gap: 10 }}>
            {fragRanks.map((rk) => {
              const total = (g.expFragments && g.expFragments[rk]) || 0;
              const need = XU.FRAGMENT_COSTS[rk];
              const col = D.RANK_COLORS[rk];
              return (
                <div key={rk} style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span className="exq-hex" style={{ color: col, borderColor: col, background: "rgba(255,255,255,.04)", padding: 0, overflow: "hidden" }}>
                      <img src="assets/expedition-loot-thumb-relics.webp" width={144} height={144} alt="" style={{ display: "block", width: "100%", height: "100%", objectFit: "cover" }} />
                    </span>
                    <b style={{ flex: 1, minWidth: 0, fontSize: 13 }}>{I18N.t("EXP_FRAG_LINE", rk, frags[rk])}</b>
                    <b className="exq-mono" style={{ color: col }}>{total} / {need}</b>
                  </div>
                  <Bar frac={Math.min(1, total / need)} kind="xp" />
                </div>
              );
            })}
            </div>
          </div>
        )}
        {coreFragRanks.length > 0 && (
          <div className="panel" style={{ padding: 0, overflow: "hidden" }}>
            {/* Illustration des fragments de CORE — miroir de la bannière relique
                au-dessus : sans elle, une ligne « Fragments de core C ×2 » ne
                montrait rien de ce qu'on venait de trouver. */}
            <h3 style={{ margin: 0, padding: "10px 13px 9px", fontSize: 14, lineHeight: 1.25 }}>{I18N.t("EXP_LOOT_CORE_TITLE")}</h3>
            <img src="assets/expedition-loot-painted-cores.webp" alt="" width={1200} height={427} style={{ display: "block", width: "100%", height: "auto", maxHeight: 250, objectFit: "contain", background: "#0b1016" }} />
            <div style={{ padding: "12px 13px", display: "flex", flexDirection: "column", gap: 10 }}>
            {coreFragRanks.map((rk) => {
              const total = (g.expCoreFragments && g.expCoreFragments[rk]) || 0;
              const need = XU.CORE_FRAGMENT_COSTS[rk];
              const col = D.RANK_COLORS[rk];
              return (
                <div key={rk} style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    {/* Fragment de CORE : son illustration, comme la relique au-dessus */}
                    <span className="exq-hex" style={{ color: col, borderColor: col, background: "rgba(255,255,255,.04)", padding: 0, overflow: "hidden" }}>
                      <img src="assets/expedition-loot-thumb-cores.webp" width={144} height={144} alt="" style={{ display: "block", width: "100%", height: "100%", objectFit: "cover" }} />
                    </span>
                    <b style={{ flex: 1, minWidth: 0, fontSize: 13 }}>{I18N.t("EXP_FRAG_CORE_LINE", rk, coreFrags[rk])}</b>
                    <b className="exq-mono" style={{ color: col }}>{total} / {need}</b>
                  </div>
                  <Bar frac={Math.min(1, total / need)} kind="xp" />
                </div>
              );
            })}
            </div>
          </div>
        )}
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {crew.map((b) => (
            <div key={b.id} className="exq-xprow">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                <span style={{ width: 8, height: 8, background: "var(--success)", clipPath: "polygon(50% 0,100% 50%,50% 100%,0 50%)", flex: "none" }} />
                <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{D.displayName(b)}</span>
              </span>
              <b className="exq-mono" style={{ flex: "none", color: "var(--success)" }}>+{rw.xp || 0} XP</b>
            </div>
          ))}
        </div>
        <div className="exq-farow">
          <div style={{ minWidth: 0 }}>
            <b style={{ color: "var(--fire)", fontSize: 15 }}>🔒 {I18N.t("EXP_FA_LOCKED_GAIN", rw.fa || 0)}</b>
            <div className="exq-mono" style={{ fontSize: 10, color: "var(--text-dim)" }}>{I18N.t("EXP_FA_CAP", fa.granted || 0, fa.cap || 5000)}</div>
          </div>
          <div style={{ flex: "none", width: "38%", maxWidth: 150 }}>
            <Bar frac={Math.min(1, (fa.granted || 0) / (fa.cap || 5000))} kind="xp" />
          </div>
        </div>
        <button className="exq-launch" onClick={() => { setLoot(null); setView("dest"); }}
          style={{ background: "linear-gradient(180deg, #ffb64d, #f7931a)", border: "1px solid #ffd08a", color: "#180a02", boxShadow: "0 0 22px rgba(247,147,26,.5)" }}>
          {I18N.t("EXP_BACK")}
        </button>
      </div>
    );
  }

  function BackRow() {
    return (
      <button className="exq-back exq-mono" onClick={() => { setView("dest"); setConfirmRecall(false); }}>
        {I18N.t("EXP_BACK")}
      </button>
    );
  }

  // ============ PORTAIL : briques partagées par l'ALLER et le RETOUR ============
  function renderFx() {
    if (!fx) return null;
    const w = XU.worldOf(fx.worldId) || XU.WORLDS[0];
    return <ExpeditionSas trip={fx} worldName={wName(w)} sound={g.options?.sound === true} onDone={endFx} />;
  }

  function renderReturnFx() {
    if (!rfx) return null;
    const w = XU.worldOf(rfx.worldId) || XU.WORLDS[0];
    return <ExpeditionSas trip={rfx} returning worldName={wName(w)} sound={g.options?.sound === true} onDone={endReturnFx} />;
  }

  const returns = XU.expeditionReturnState(exps, now).ready;
  const showReturns = returns.length > 0 && view !== "loot" && !fx;
  return (
    <div className="design-exp-layout" data-returns={showReturns || undefined}>
      {showReturns && <section className="exp-return-queue" aria-labelledby="exp-return-title">
        <h2 id="exp-return-title">{I18N.t("EXP_RETURN_TITLE")} <span>{returns.length}</span></h2>
        <div className="exp-return-list">{returns.map(e => <button key={e.id} type="button"
          className="exp-return-entry" aria-pressed={view === "track" && selWorld === e.destination}
          disabled={busyCall} onClick={() => {setSelWorld(e.destination);setConfirmRecall(false);setView("track");}}>
          <strong>{wName(XU.worldOf(e.destination))}</strong><span>{I18N.t("EXP_RETURN_OPEN")} <span aria-hidden="true">›</span></span>
        </button>)}</div>
      </section>}
      <aside className="progress-destinations">{renderDest()}</aside><div className="design-exp-current">{(view==='dest'||view==='config')&&renderConfig()}{view==='track'&&renderTrack()}{view==='loot'&&renderLoot()}</div>{renderFx()}{renderReturnFx()}{claiming && (
        <div className="exq-claimfx">
          <div style={{ position: "relative", display: "grid", placeItems: "center" }}>
            <span className="exq-burst" style={{ borderColor: "var(--fire)" }} />
            <span className="exq-burst" style={{ width: 110, height: 110, borderColor: "var(--gold)", animationDelay: ".1s" }} />
            <b style={{ fontSize: 18, color: "var(--gold)", letterSpacing: 1, textShadow: "0 0 16px rgba(255,230,0,.8)" }}>◈</b>
          </div>
        </div>
      )}</div>
  );
}

Object.assign(window, { Expeditions });
