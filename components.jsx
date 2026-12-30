/* ============================================================
   FRACTAL ARENA — shared components + context
   ============================================================ */
const { useState, useEffect, useRef, useMemo, useCallback, createContext, useContext } = React;
const D = window.FA_DATA;
const I18N = window.FA_I18N;

const FA_Ctx = createContext(null);
const useFA = () => useContext(FA_Ctx);

function cx(...a) { return a.filter(Boolean).join(" "); }
function fmt(n) { return Math.floor(n).toLocaleString("en-US").replace(/,/g, " "); }
function presetLabel(p) { return I18N.t(p); }
function rarityLabel(r) { return I18N.t(r); }

// Small ◎ coin glyph
function Coin({ c }) {
  return <span style={{ color: c || "var(--gold)", fontWeight: 700 }}>◎</span>;
}

// Logo du token FRACTALARENA (assets/TOKEN.png), inline à côté d'un montant.
function TokenIcon({ s = 15 }) {
  return <img src="assets/TOKEN.png" alt="FA" width={s} height={s} draggable="false"
    style={{ verticalAlign: "-2px", display: "inline-block" }} />;
}

// Convention d'affichage des montants : dans les chaînes i18n, un montant s'écrit
// « %d FA » ; FaText remplace chaque « <nombre> FA » par le logo du token suivi du
// nombre — aucune écriture « FA » à l'écran à côté d'un montant.
function TicketIcon({ kind = "silver", s = 24, label }) {
  const gold = kind === "gold";
  return <img className="fa-ticket-icon" data-ticket={gold ? "gold" : "silver"}
    src={gold ? "assets/ticket-or.svg" : "assets/ticket-argent.svg"}
    width={s} height={Math.round(s * 2 / 3)} alt={label || ""} aria-hidden={label ? undefined : true} draggable="false"
    style={{ display: "inline-block", verticalAlign: "middle", objectFit: "contain", flexShrink: 0 }} />;
}

function TicketInventory({ silver, gold }) {
  const item = (kind, label, value) => <span style={{ whiteSpace: "nowrap" }}>
    <TicketIcon kind={kind} /> {I18N.t(label)} {fmt(value ?? 0)}
  </span>;
  return <span style={{ display:"inline-flex", alignItems:"center", flexWrap:"wrap", gap:"2px 10px" }}>
    {item("silver", "AR_SILVER", silver)}{item("gold", "AR_GOLD", gold)}
  </span>;
}

function FaText({ text, s = 13 }) {
  const parts = String(text).split(/(\d[\d\s.,]*)\s*FA\b/);
  if (parts.length === 1) return text;
  return parts.map((p, i) => i % 2 === 1
    ? <span key={i} style={{ whiteSpace: "nowrap" }}><TokenIcon s={s} /> {p.trim()}</span>
    : (p || null));
}

/* ——— Cagnotte : où en est le joueur ————————————————————————————————
   La règle (150 combats de Fosse payants LE JOUR DU TIRAGE, wallet vérifié on-chain,
   compteur remis à zéro à minuit UTC) est calculée par le serveur (buyback.js →
   potEligibilityFor) et redescend par /wallet/fb-earned. Ces surfaces ne l'inventent
   jamais : sans réponse de l'API, la ligne disparaît. Une seule requête alimente la
   Fosse, le bandeau et le Wallet — les trois montrent donc le même chiffre au même
   instant, et aucun n'appelle l'API pour son compte. */
let _potEtat = null;
let _potCle = null;
let _potEnVol = false;
let _potTimer = 0;
let _potWallet = null;
let _potToken = null;
const _potAbonnes = new Set();
function _potDiffuser() { _potAbonnes.forEach((f) => f(_potEtat)); }
function _potCharger(wallet, token) {
  if (!wallet || !token || _potEnVol) return;
  const cle = wallet + "|" + token;
  _potEnVol = true;
  fetch(window.FA_API_URL + "/wallet/fb-earned", { headers: { Authorization: "Bearer " + token } })
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => {
      if (cle !== _potCle) return; // compte changé entre-temps : la réponse ne le concerne plus
      _potEtat = j && j.status === "ok" ? j : null;
      _potDiffuser();
    })
    .catch(() => { /* réseau : on garde le dernier état connu, jamais un état fabriqué */ })
    .then(() => { _potEnVol = false; });
}
// Relecture A LA DEMANDE, pour ce qui vient de faire bouger le compteur du jour sans
// changer d'ecran : un combat paye de la Fosse (il compte dans fight_history). Le cycle
// de 60 s reste le filet de securite, mais il ne doit plus etre le SEUL chemin — sinon
// le joueur lit un « 22/150 » perime juste apres son combat (signale en ZH).
function rafraichirPot() {
  if (_potAbonnes.size === 0 || !_potWallet || !_potToken) return;
  _potCharger(_potWallet, _potToken);
}
function usePotEligibility(wallet, token) {
  const [etat, setEtat] = useState(_potEtat);
  useEffect(() => {
    if (!wallet || !token) { setEtat(null); return undefined; }
    const cle = wallet + "|" + token;
    if (cle !== _potCle) { _potCle = cle; _potEtat = null; } // nouveau compte : cache vidé
    _potWallet = wallet;
    _potToken = token;
    window.FA_POT_REFRESH = rafraichirPot;
    _potAbonnes.add(setEtat);
    setEtat(_potEtat);
    _potCharger(wallet, token);
    if (!_potTimer) _potTimer = setInterval(() => _potCharger(wallet, token), 60000);
    return () => {
      _potAbonnes.delete(setEtat);
      if (_potAbonnes.size === 0 && _potTimer) { clearInterval(_potTimer); _potTimer = 0; }
      if (_potAbonnes.size === 0 && window.FA_POT_REFRESH === rafraichirPot) delete window.FA_POT_REFRESH;
    };
  }, [wallet, token]);
  return etat;
}

// La ligne « où j'en suis » : Fosse, bandeau, Wallet. Le libellé de la poche est celui
// du bandeau (BB_POOL_KIND_POT) — un seul mot pour une seule chose.
// `sansLibelle` : dans le bandeau, la rangée porte DÉJÀ le nom de la poche ; sans ce
// drapeau, « Cagnotte » s'écrivait deux fois, l'une sous l'autre (retour user 22/10).
function PotLigne({ etat, s = 12, sansLibelle = false }) {
  const r = etat && window.FA_POT ? window.FA_POT.resume(etat) : null;
  if (!r) return null;
  const l = window.FA_POT.ligne(r);
  return (
    <div className="flex between center pot-ligne" style={{ gap: 8 }}>
      {!sansLibelle && (
        <span className="mono" style={{ fontSize: s, color: "var(--text-dim)" }}>{I18N.t("BB_POOL_KIND_POT")}</span>
      )}
      <span className="mono" style={{ fontSize: s, color: l.couleur, textAlign: "right" }}>
        {I18N.t(l.cle, ...l.args)}
      </span>
    </div>
  );
}

function Bar({ frac, kind, className }) {
  const pct = Math.max(0, Math.min(1, frac)) * 100;
  let mod = "";
  if (kind === "hp") { if (pct < 30) mod = "low"; else if (pct < 60) mod = "mid"; }
  return (
    <div className={cx("bar", kind, mod, className)}>
      <i style={{ width: pct + "%" }} />
    </div>
  );
}

function StatGrid({ beast, compact }) {
  const stats = [
    ["HP", D.eff(beast, "hp")],
    ["ATK", D.eff(beast, "atk")],
    ["DEF", D.eff(beast, "def")],
    ["SPD", D.eff(beast, "spd")],
    ["MAG", D.eff(beast, "mag")],
  ];
  const show = compact ? stats.slice(1) : stats;
  return (
    <div className="stat-row">
      {show.map(([k, v]) => (
        <div className="stat" key={k}>
          <div className="k">{k}</div>
          <div className="v" title={String(v)} style={{ color: k === "HP" ? "var(--success)" : "var(--text)" }}>{D.fmtStat(v)}</div>
        </div>
      ))}
    </div>
  );
}

// Collection / selection card
// Intensité du foil holographique par rareté (subtile → éclatante).
const FOIL_BY_RARITY = { Common: 0.4, Rare: 0.55, Epic: 0.72, Legendary: 0.92 };
const MAX_TILT = 7; // degrés

function CardRoll({ beast, starter = false }) {
  const pct = starter ? 0 : beast.summon_roll_pct;
  const max = !starter && beast.summon_roll_max;
  const label = starter ? "CARD_STARTER_ROLL" : max ? "FG_SUMMON_GAUGE_MAX" : "FG_SUMMON_GAUGE";
  return <div className="forge-roll" data-max={!!max} role="meter"
    aria-label={I18N.t(label)} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}
  aria-valuetext={I18N.t(starter ? "CARD_STARTER_ROLL_VALUE" : max ? "FG_SUMMON_ROLL_MAX" : "FG_SUMMON_ROLL", pct)}
  title={I18N.t(starter ? "CARD_STARTER_ROLL_TIP" : "CARD_ROLL_TIP")}>
  <div className="forge-roll-label" aria-hidden="true">
    <small>{I18N.t(label)}</small>
    <b>{pct}<span> %</span></b>
  </div>
  <span className="forge-roll-segments" aria-hidden="true">
    {Array.from({length:10}, (_, i) => <i key={i} data-lit={pct >= (i+1)*10 ? "true" : "false"} style={{"--step":i}} />)}
  </span>
</div>;
}

function EntityCardReadout({ beast, showXp, nameContent, hideStats }) {
  const rarityXpV2 = useFA()?.g?.rarityXpV2;
  const rank=beast.rank||"C", accent=D.RANK_COLORS[rank], cap=beast.rarity==="Legendary"?D.ECON.MAX_LEVEL_CAP:D.ECON.MAX_LEVEL_UPGRADE;
  const name=D.displayName(beast), xpMax=showXp&&!hideStats?D.xpToNext(beast, rarityXpV2):0;
  // Older packs had no origin marker. Their original template, name and
  // identifier distinguish them from Forge invocations.
  const starterSlot = {"HashByte-1":1, "Block-1":2, "Ledger-1":3}[beast.template_name];
  const legacyStarter = starterSlot && /^beast_\d{1,9}_\d{1,6}$/.test(beast.id) &&
    beast.name === D.TYPE_LABEL[beast.type] + " #" + starterSlot;
  const value=stat=>D.eff(beast, stat);
  const cell=(stat,glyph)=><div key={stat} className={stat==="hp"?"forge-vital":"forge-stat"}>
    {glyph&&<svg viewBox="0 0 24 24" aria-hidden="true"><path d={glyph} /></svg>}
    <div><dt>{I18N.t("MUT_STAT_"+stat.toUpperCase())}</dt><dd title={String(value(stat))}>{D.fmtStat(value(stat))}</dd></div>
  </div>;
  return <section className="body forge-calibration" aria-label={name} style={{"--forge-signal":accent}}>
      <header className="forge-calibration-id">
        <div><h3 title={name}>{nameContent || name}</h3><p><span className="forge-calibration-preset">{presetLabel(beast.preset)}</span><span className="forge-calibration-rarity"><span className="forge-calibration-divider" aria-hidden="true">/</span> {rarityLabel(beast.rarity)}</span></p></div>
        <span className="forge-rank-seal" aria-label={I18N.t("FG_RANK")+" "+rank}>{rank}</span>
      </header>
      {!hideStats && <>
        {Number.isFinite(beast.summon_roll_pct) && <CardRoll beast={beast} />}
        {!Number.isFinite(beast.summon_roll_pct) && (Number.isFinite(beast.starter_roll_pct) || legacyStarter)
          && <CardRoll beast={beast} starter />}
        <dl className="forge-matrix">
          {cell("hp","M2 12h5l3-7 4 14 3-7h5")}
          {cell("atk","M6 18 18 6m-1-2h3v3M4 16v4h4")}
          {cell("def","M12 3 5 6v6c0 4 3 6 7 9 4-3 7-5 7-9V6z")}
          {cell("spd","m5 6 5 6-5 6m7-12 5 6-5 6")}
          {cell("mag","M12 3 8 12l4 9 4-9zM3 12h4m10 0h4")}
        </dl>
        <div className="forge-calibration-level">
          <span>{I18N.t("TAL_TIER",beast.level)}</span>
          <span className="forge-cap-track" aria-hidden="true"><i style={{width:(Math.min(beast.level/cap,1)*100)+"%"}} /></span>
          <span>{beast.level}/{cap}</span>
        </div>
        {showXp && <div className="forge-card-xp"><div className="bar-label"><span>XP</span><span>{beast.xp}/{xpMax}</span></div><Bar frac={xpMax>0?beast.xp/xpMax:0} kind="xp" /></div>}
      </>}
    </section>;
}

function CreatureCard({ beast, selected, onClick, selectable, showXp, badge, compact, result, nameContent, inspect, inspectLabel, hideStats }) {
  const rc = D.RARITY_COLORS[beast.rarity];
  const rarity = Object.hasOwn(D.RARITY_ORDER, beast.rarity) ? beast.rarity : "Common";
  const facets = D.RARITY_ORDER[rarity] + 1;
  const ref = useRef(null);
  const raf = useRef(0);

  // Tilt parallax + position du reflet, pilotés par des vars CSS (pas de re-render).
  function onMove(e) {
    const el = ref.current; if (!el) return;
    if (window.matchMedia && window.matchMedia("(hover: none), (prefers-reduced-motion: reduce)").matches) return; // tactile : pas de tilt
    const cx0 = e.clientX, cy0 = e.clientY;
    if (raf.current) return;
    raf.current = requestAnimationFrame(() => {
      raf.current = 0;
      const el2 = ref.current; if (!el2) return;
      const r = el2.getBoundingClientRect();
      const px = Math.min(1, Math.max(0, (cx0 - r.left) / r.width));
      const py = Math.min(1, Math.max(0, (cy0 - r.top) / r.height));
      el2.style.setProperty("--rx", ((px - 0.5) * 2 * MAX_TILT).toFixed(2) + "deg"); // rotateY
      el2.style.setProperty("--ry", ((0.5 - py) * 2 * MAX_TILT).toFixed(2) + "deg"); // rotateX
      el2.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
      el2.style.setProperty("--my", (py * 100).toFixed(1) + "%");
    });
  }
  function onLeave() {
    const el = ref.current; if (!el) return;
    if (raf.current) { cancelAnimationFrame(raf.current); raf.current = 0; }
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  }

  const image = <img src={window.NewInterface?.entityCardArt(beast)||D.artFor(beast)}
    alt={D.displayName(beast)} draggable="false" loading={result ? "eager" : "lazy"} decoding="async"
    onError={(e) => { const fb = D.ART[beast.image_key]; if (fb && !e.currentTarget.dataset.fb) { e.currentTarget.dataset.fb = "1"; e.currentTarget.src = fb; } }} />;
  return (
    <div
      ref={ref}
      className={cx("card", "design-entity-card", "rank-card", "entity-skin", result && "forge-calibration-card", D.fusionArtKey(beast) && "fusion-card", compact && "design-card-compact", "r-" + String(beast.rarity || "Common").toLowerCase(), selectable && "selectable", selected && "sel")}
      data-card-rarity={rarity}
      style={{ "--rc": rc, "--foil": FOIL_BY_RARITY[beast.rarity] || 0.4 }}
      onClick={onClick}
      onMouseMove={result||compact ? undefined : onMove}
      onMouseLeave={result||compact ? undefined : onLeave}
    >
      <div className="art">
        {inspect ? <button type="button" className="entity-skin-inspect" onClick={inspect} aria-label={inspectLabel}>{image}</button> : image}
        {selectable && <div className="sel-check">✓</div>}
        {badge}
      </div>
      <div className="card-rarity-rail" aria-hidden="true" title={rarityLabel(rarity)}>
        <span className="card-rarity-badge">
          {Array.from({ length: facets }, (_, i) => <i key={i} />)}
        </span>
      </div>
      <EntityCardReadout beast={beast} showXp={showXp} nameContent={nameContent} hideStats={hideStats} />
      <div className="foil" aria-hidden="true" />
    </div>
  );
}

function Modal({ children, onClose, wide, accent, openSound = "open", className, titleId, closeLabel }) {
  const panelRef = React.useRef(null);
  React.useLayoutEffect(() => window.FA_UI_MOTION?.openDialog?.(panelRef.current), []);
  useEffect(() => {
    const h = (e) => { if (e.key === "Escape") onClose && onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  // Son d'ouverture/fermeture (mount/unmount uniquement ; openSound=null pour laisser
  // le contenu jouer son propre son — ex. victoire/défaite).
  useEffect(() => {
    if (openSound && window.FA_SFX) window.FA_SFX.play(openSound);
    return () => { if (window.FA_SFX) window.FA_SFX.play("close"); };
  }, []);
  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget && onClose) onClose(); }}>
      <div ref={panelRef} className={cx("modal", wide && "wide", className)} role={titleId ? "dialog" : undefined} aria-modal={titleId ? true : undefined} aria-labelledby={titleId} style={accent ? { borderColor: accent } : null}>
        {onClose && (
          <button type="button" className="btn ghost sm modal-close" aria-label={closeLabel} style={{ position: "absolute", top: 14, right: 14, padding: "5px 10px" }} onClick={onClose}>✕</button>
        )}
        {children}
      </div>
    </div>
  );
}

function SectionHead({ eyebrow, title, sub }) {
  return (
    <div style={{ marginBottom: 22 }}>
      {eyebrow && <div className="eyebrow">{eyebrow}</div>}
      <div className="h1">{title}</div>
      {sub && <div className="muted mono" style={{ fontSize: 13, marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

// Stat bars used in forge preview
function MiniStats({ beast }) {
  const rows = [["HP", D.eff(beast, "hp")], ["ATK", D.eff(beast, "atk")], ["DEF", D.eff(beast, "def")], ["SPD", D.eff(beast, "spd")], ["MAG", D.eff(beast, "mag")]];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      {rows.map(([k, v]) => (
        <div key={k} className="flex center" style={{ gap: 8 }}>
          <span className="mono" style={{ width: 34, fontSize: 11, color: "var(--text-dim)" }}>{k}</span>
          <div className="bar" style={{ flex: 1, height: 6 }}><i style={{ width: Math.min(100, v / 2.2) + "%", background: "linear-gradient(90deg,var(--elec),#7af6ff)" }} /></div>
          <span className="mono" title={String(v)} style={{ width: 34, fontSize: 12, textAlign: "right", fontWeight: 700 }}>{D.fmtStat(v)}</span>
        </div>
      ))}
    </div>
  );
}

// Posture pré-combat (1.3) — sélecteur partagé PvE/PvP
// Display mirror of the combat engine's postureMultipliers fixtures.
const POSTURE_EFFECTS = {
  equilibre: [],
  assaut: [["atk", 7], ["spd", 10], ["def", -12]],
  rempart: [["def", 14], ["hp", 10], ["spd", -10]],
  tactique: [["crit", 6], ["atk", -6]],
};
const POSTURE_MARKS = {
  equilibre: "m12 3 9 5v8l-9 5-9-5V8l9-5Zm0 5 4 4-4 4-4-4 4-4Z",
  assaut: "m4 14 7-9v6h8l-7 9v-6H4Zm1-5h3m8 8h3",
  rempart: "m12 3 8 4v5c0 4-4 7-8 9-4-2-8-5-8-9V7l8-4Zm0 5v8m-4-4h8",
  tactique: "M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5m-3-11 3 3-3 3-3-3 3-3Z",
};
function PostureSelect({ value, onChange, disabled, defense = false }) {
  const active = Object.hasOwn(POSTURE_EFFECTS, value) ? value : "equilibre";
  const keyFor = (k) => "POSTURE_" + k.toUpperCase();
  const locale = ({ FR: "fr-FR", EN: "en", ZH: "zh-CN" })[I18N.getLang?.()] || "fr-FR";
  const percent = new Intl.NumberFormat(locale, { style: "percent", signDisplay: "always" });
  return (
    <fieldset className="combat-posture" disabled={disabled}>
      <legend>{I18N.t(defense ? "POSTURE_DEFENSE_TITLE" : "POSTURE_TITLE")}</legend>
      <div className="combat-posture-options">
        {Object.entries(POSTURE_EFFECTS).map(([k, effects]) => (
          <button key={k} type="button" className="combat-posture-tile" data-posture={k} aria-pressed={active === k} onClick={() => onChange?.(k)}>
            <span className="combat-posture-head"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={POSTURE_MARKS[k]} /></svg><strong>{I18N.t(keyFor(k))}</strong></span>
            <span className="combat-posture-role">{I18N.t(keyFor(k) + "_ROLE")}</span>
            <span className="combat-posture-stats">{effects.length ? effects.map(([stat, n]) =>
              <span key={stat} className={n > 0 ? "is-bonus" : "is-cost"}><span>{I18N.t("POSTURE_STAT_" + stat.toUpperCase())}</span><b>{stat === "crit" ? I18N.t("POSTURE_CRIT_POINTS", n) : percent.format(n / 100)}</b></span>
            ) : <span className="is-neutral">{I18N.t("POSTURE_UNCHANGED")}</span>}</span>
          </button>
        ))}
      </div>
      <p className="combat-posture-effect" aria-live="polite" aria-atomic="true">
        <strong>{I18N.t(keyFor(active))}</strong> <span>{I18N.t(keyFor(active) + "_TIP")}</span>
      </p>
    </fieldset>
  );
}

// Icône 3D des reliques (2.1/2.2) — vignette Three.js (modèle .glb), repli primitive/pastille
function RelicIcon({ type, rarity, size }) {
  const s = size || 28;
  const [, force] = useState(0);
  useEffect(() => {
    const onReady = (e) => { if (!e.detail || e.detail.type === type) force((n) => n + 1); };
    window.addEventListener("fa:relic-model-ready", onReady);
    window.addEventListener("fa:3d-ready", onReady);
    return () => { window.removeEventListener("fa:relic-model-ready", onReady); window.removeEventListener("fa:3d-ready",onReady); };
  }, [type]);
  const url = window.FA_RELIC_ASSETS?.thumb(type) || (window.FA_RELIC_ICON && window.FA_RELIC_ICON.get(type, rarity, s * 2)) || null;
  if (url) return <img src={url} alt="" width={s} height={s} draggable="false" style={{ display: "inline-block", verticalAlign: "middle", objectFit: "contain", filter: rarity && rarity !== "Common" ? "drop-shadow(0 0 4px " + (window.FA_DATA?.RARITY_COLORS[rarity] || "transparent") + ")" : undefined }} />;
  const col = (window.FA_DATA && window.FA_DATA.RARITY_COLORS[rarity]) || "#9CA3AF";
  return <span style={{ width: Math.round(s * 0.45), height: Math.round(s * 0.45), display: "inline-block", background: col, clipPath: "polygon(50% 0,100% 50%,50% 100%,0 50%)" }} />;
}

// Icône 3D des cores — même pipeline que RelicIcon (vignette Three.js, repli primitive/pastille)
function CoreIcon({ type, rarity, size }) {
  const s = size || 28;
  const [, force] = useState(0);
  useEffect(() => {
    const onReady = (e) => { if (!e.detail || e.detail.type === type) force((n) => n + 1); };
    window.addEventListener("fa:core-model-ready", onReady);
    window.addEventListener("fa:3d-ready", onReady);
    return () => { window.removeEventListener("fa:core-model-ready", onReady); window.removeEventListener("fa:3d-ready",onReady); };
  }, [type]);
  const url = window.FA_CORE_ASSETS?.thumb(type) || (window.FA_CORE_ICON && window.FA_CORE_ICON.get(type, rarity, s * 2)) || null;
  if (url) return <img src={url} alt="" width={s} height={s} draggable="false" style={{ display: "inline-block", verticalAlign: "middle", objectFit: "contain", filter: rarity && rarity !== "Common" ? "drop-shadow(0 0 4px " + (window.FA_DATA?.RARITY_COLORS[rarity] || "transparent") + ")" : undefined }} />;
  const col = (window.FA_DATA && window.FA_DATA.RARITY_COLORS[rarity]) || "#9CA3AF";
  return <span style={{ width: Math.round(s * 0.45), height: Math.round(s * 0.45), display: "inline-block", background: col, clipPath: "polygon(50% 0,100% 50%,50% 100%,0 50%)" }} />;
}

// Badge Liquidity Guardian : le logo du jeu à côté du pseudo quand le joueur
// tient un palier LP VERROUILLÉE sur InSwap (server-owned, null sous 50k FA).
// G1 = emblème 2D (assets/LOGO_cut.webp) ; G2 = le JETON 3D du jeu, jamais
// l'emblème 2D :
//   - hors liste : canvas live (window.Emblem3D, même GLB que le header) ;
//   - en liste (`flat`) : le même jeton rendu une fois en image
//     (assets/lp-logo3d-badge.webp, 64 px, 2 Ko). Un canvas WebGL par ligne
//     ferait tomber le framerate du classement, et à 20-24 px la rotation ne se
//     lit de toute façon pas : c'est la FACE du jeton qui distingue le badge,
//     pas son animation.
// Tooltip : titre + montant LP quand il est connu.
// URL résolue au premier usage (FA_ASSET_URL vit dans data.js, chargé avant
// components.jsx — mais on ne parie pas sur l'ordre : on résout à l'affichage).
let _lpBadge3dUrl = null;
function lpBadge3dUrl() {
  if (!_lpBadge3dUrl) {
    _lpBadge3dUrl = (window.FA_ASSET_URL && window.FA_ASSET_URL("assets/lp-logo3d-badge.webp"))
      || "assets/lp-logo3d-badge.webp";
  }
  return _lpBadge3dUrl;
}
function LpBadge({ tier, fa, size = 22, flat = false }) {
  if (tier !== "G1" && tier !== "G2") return null;
  const tip = I18N.t(tier === "G2" ? "LP_TIER_G2" : "LP_TIER_G1") + (fa > 0 ? ` · ${fmt(fa)} FA` : "");
  if (tier === "G2") {
    if (!flat && window.Emblem3D) {
      // Plancher 28px pour le canvas WebGL : sous ça le jeton 3D n'est qu'une
      // tache de pixels (le user le prenait pour le 2D) — mieux vaut un badge un
      // peu plus grand que le nom qu'un logo 3D illisible.
      const s3d = Math.max(size, 28);
      return (
        <span className="lp-badge" title={tip} aria-label={tip}
          style={{ display: "inline-block", width: s3d, height: s3d, verticalAlign: "middle" }}>
          <window.Emblem3D />
        </span>
      );
    }
    // Image du jeton : plancher 20px (le fichier est rendu en 64 px, il reste
    // net en dessous de sa taille native).
    const s3i = Math.max(size, 20);
    return <img className="lp-badge" src={lpBadge3dUrl()} alt="" title={tip} aria-label={tip}
      width={s3i} height={s3i} draggable="false"
      style={{ display: "inline-block", verticalAlign: "middle", objectFit: "contain" }} />;
  }
  return <img className="lp-badge" src="assets/LOGO_cut.webp" alt="" title={tip} aria-label={tip}
    width={size} height={size} draggable="false"
    style={{ display: "inline-block", verticalAlign: "middle", objectFit: "contain" }} />;
}

// Nom de joueur avec marquee au survol : un nom composé (titre 32 + ordinal 24
// côté serveur) peut dépasser la largeur de la ligne du classement. Deux spans :
// la fenêtre de clip (.lb-name-txt, ellipse au repos) et le texte (.lb-name-scroll)
// — c'est le texte interne que le CSS translate, une boîte qui porte son propre
// overflow:hidden clipperait relativement à elle-même et ne révélerait rien.
// Si le texte déborde : classe `over` + --dx (pixels d'excédent, le défilement
// s'arrête pile à la fin) + --marquee-dur (vitesse constante quel que soit le
// nom). Un nom qui tient ne reçoit ni classe ni style — inerte comme avant.
function MarqueeName({ children }) {
  const ref = useRef(null);
  const [dx, setDx] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const measure = () => setDx(Math.max(0, el.scrollWidth - el.clientWidth));
    measure();
    let ro = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(measure);
      ro.observe(el);
      if (el.parentElement) ro.observe(el.parentElement);
    }
    window.addEventListener("resize", measure);
    return () => { if (ro) ro.disconnect(); window.removeEventListener("resize", measure); };
  }, [children]);
  return (
    <span ref={ref} className={cx("lb-name-txt", dx > 0 && "over")}
      title={dx > 0 && typeof children === "string" ? children : undefined}
      style={dx > 0 ? { "--dx": dx + "px", "--marquee-dur": (1.2 + dx / 50).toFixed(2) + "s" } : undefined}>
      <span className="lb-name-scroll">{children}</span>
    </span>
  );
}

// PotLigne / usePotEligibility : utilisés HORS de ce fichier (fosse.jsx, buyback.jsx,
// screens.jsx). Sans cette liste, ils ne sont pas atteignables là-bas : lire `PotLigne`
// renvoie undefined, React lève « Element type is invalid » au PREMIER rendu du header,
// #root reste vide et boot-splash.js n'enlève jamais l'écran de démarrage — le jeu
// n'ouvre plus (incident du 21/09, v273). Tout composant appelé depuis un autre .jsx
// DOIT figurer ici.
// Decorative art only: the adjacent text remains the accessible label.
function IllustratedMark({name, className = "", size = 22}) {
  return <img className={"fa-illustrated-mark " + className} data-fa-mark={name} src={"assets/quest-boost-icons/" + name + ".webp?v=601"} width={size} height={size} alt="" draggable={false} />;
}
const JOURNAL_EVENT_LABELS = {
  hit: "JOURNAL_HIT", special: "JOURNAL_SPECIAL", crit: "JOURNAL_CRIT",
  heal: "JOURNAL_HEAL", ko: "JOURNAL_KO", miss: "JOURNAL_MISS",
};

function CombatJournal({ entries }) {
  const scroller = useRef(null);
  const followsLatest = useRef(true);
  const title = I18N.t("PLAY_JOURNAL");
  function scrollToLatest() {
    const node = scroller.current;
    if (node) node.scrollTop = node.scrollHeight;
  }
  useEffect(() => {
    if (!entries.length) followsLatest.current = true;
    if (followsLatest.current) scrollToLatest();
  }, [entries]);
  const content = <div className="combat-journal-stream" ref={scroller} role="region" aria-label={title}
    tabIndex={entries.length ? 0 : undefined}
    onScroll={(e) => {
      const node = e.currentTarget;
      followsLatest.current = node.scrollHeight - node.clientHeight - node.scrollTop < 28;
    }}>
    {!entries.length ? <p className="combat-journal-empty">{I18N.t("JOURNAL_EMPTY")}</p> :
      <ol className="combat-journal-events" role="list">
        {entries.map(({ text, cls, kind, amount }, i) => <li key={i} className={cx("combat-journal-event", cls)}
          data-event={kind || "note"}>
          {kind === "round" ? <strong>{text}</strong> : <>
            {JOURNAL_EVENT_LABELS[kind] && <span className="combat-journal-badge">{I18N.t(JOURNAL_EVENT_LABELS[kind])}</span>}
            <span className="combat-journal-message">{text}</span>
            {Number.isFinite(amount) && <b className="combat-journal-amount">{amount < 0 ? "−" : kind === "heal" ? "+" : ""}{Math.abs(amount)}</b>}
          </>}
        </li>)}
      </ol>}
  </div>;
  const heading = <><span className="combat-journal-mark" aria-hidden="true">≋</span><strong>{title}</strong></>;
  return <details className="play-journal combat-journal"
    onToggle={(e) => { if (e.currentTarget.open && followsLatest.current) scrollToLatest(); }}>
    <summary className="combat-journal-heading">{heading}<i aria-hidden="true" /></summary>{content}
  </details>;
}

// Header telemetry for an active continuous-loop session. Presentation only.
function LoopMonitor({ paused, stake, net, onStop, limit }) {
  return <div className="fa-loop-rail">
    <section className="fa-loop-monitor" data-state={paused ? "paused" : "running"} aria-label={I18N.t("LP_LOOP_TITLE")}>
      <img className="fa-loop-emblem" src="assets/nav-icons/citadel/loop-pass.webp" width="38" height="38" alt="" aria-hidden="true"/>
      <div className="fa-loop-readout">
        <strong role="status" className="fa-loop-state"><i aria-hidden="true"/>{I18N.t(paused ? "LP_LOOP_PAUSED" : "LP_LOOP_RUNNING")}</strong>
        <span className="fa-loop-metrics">{I18N.t("LP_LOOP_STAKE", stake, fmt(net))}</span>
        {limit&&<span className="fa-loop-metrics">{I18N.t("LP_PC_REMAINING",Math.max(0,limit.budget-limit.spent),new Date(limit.deadline).toLocaleTimeString())}</span>}
      </div>
      <button type="button" className="fa-loop-stop" onClick={onStop}><span aria-hidden="true"/> {I18N.t("LP_LOOP_STOP")}</button>
    </section>
  </div>;
}

// Durable server session on desktop and mobile: no browser timer creates fights.
// Never start/resume on mount. A failed/uncertain start reuses the same run_id.
function useMobileLoopRun(g,passActive,resync,canResync) {
  const identity=String(g.wallet||"")+"|"+String(g.authToken||"");
  const liveIdentity=useRef(identity);liveIdentity.current=identity;
  const stateRef=useRef(null),flight=useRef(null),pendingRef=useRef(null),synced=useRef(null);
  const callbacks=useRef({resync,canResync});callbacks.current={resync,canResync};
  const [snapshot,setSnapshot]=useState(null),[busy,setBusy]=useState(false),[pending,setPending]=useState(false),[error,setError]=useState("");
  // Viewing any tab is always read-only for a durable session.
  const valid=!!(g.wallet&&g.authToken&&!window.FA_LOCAL_PREVIEW);
  function apply(data,id){
    if(liveIdentity.current!==id||!data?.ok)return;
    const next={identity:id,active:!!data.active,run:data.run||null,ready:true};
    stateRef.current=next;setSnapshot(next);
    if(pendingRef.current?.run_id===next.run?.run_id){pendingRef.current=null;setPending(false);}
  }
  async function request(action="",body=null){
    if(!valid)return {ok:false};
    // Never lose a stop behind a status poll. Supersede reads only, never another mutation.
    if(flight.current){if(!action||flight.current.action)return {ok:false,localBusy:true};flight.current.controller.abort();flight.current=null;}
    const id=identity,controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000),op={controller,id,action};
    flight.current=op;if(action)setBusy(true);
    try{
      const response=await fetch(window.FA_API_URL+"/fosse/mobile-loop"+(action?"/"+action:""),{method:action?"POST":"GET",headers:{Authorization:"Bearer "+g.authToken,...(action?{"Content-Type":"application/json"}:{})},...(action?{body:JSON.stringify(body)}:{}),signal:controller.signal,cache:"no-store"});
      const data=await response.json();
      if(liveIdentity.current!==id||flight.current!==op)return {ok:false,stale:true};
      if(!response.ok||!data.ok){
        if(data.run)apply({ok:true,active:passActive,run:data.run},id);
        if(action)setError(data.error||"mobile_loop_unavailable");
        return {ok:false,definite:response.status>=400&&response.status<500,error:data.error};
      }
      apply({...data,active:data.active??passActive},id);setError("");return {ok:true,run:data.run};
    }catch(_){if(liveIdentity.current===id&&action)setError("mobile_loop_uncertain");return {ok:false};}
    finally{clearTimeout(timer);if(flight.current===op){flight.current=null;if(liveIdentity.current===id)setBusy(false);}}
  }
  const current=snapshot?.identity===identity?snapshot:null;
  const run=current?.run||null,live=!!run&&["running","paused"].includes(run.state);
  async function start(config){
    if(!valid||!current?.ready||!current.active||live||busy||g.view!=="fosse")return {ok:false};
    if(!pendingRef.current){
      if(!config?.confirm)return {ok:false};
      const id=globalThis.crypto?.randomUUID?.()||Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");
      pendingRef.current={...config,run_id:id};setPending(true);
    }
    const result=await request("start",pendingRef.current);
    if(result.ok||result.definite){pendingRef.current=null;setPending(false);}
    return result;
  }
  async function control(action){
    if(!live||busy||!run)return {ok:false};
    return request(action,{run_id:run.run_id});
  }
  // An ordinary opening merely reads the server session, even on another device.
  useEffect(()=>{
    stateRef.current=null;setSnapshot(null);pendingRef.current=null;setPending(false);setError("");setBusy(false);synced.current=null;
    if(!valid)return;
    request();
    return ()=>{flight.current?.controller.abort();flight.current=null;};
  },[identity,valid]);
  useEffect(()=>{
    if(!valid||!(passActive||current?.active||live||pending))return;
    const poll=()=>{if(!document.hidden)request();};
    const timer=setInterval(poll,8000);document.addEventListener("visibilitychange",poll);window.addEventListener("focus",poll);poll();
    return ()=>{clearInterval(timer);document.removeEventListener("visibilitychange",poll);window.removeEventListener("focus",poll);};
  },[identity,valid,passActive,current?.active,live,pending]);
  // No view-driven pause or resume. Conflicting actions require explicit stop.
  useEffect(()=>{
    if(!valid||!run||!run.fights)return;
    const key=run.run_id+":"+run.fights;
    let syncing=false;const sync=async()=>{if(syncing||synced.current===key||!callbacks.current.canResync())return;syncing=true;try{if(await callbacks.current.resync())synced.current=key;}finally{syncing=false;}};
    sync();const timer=setInterval(sync,2000);return ()=>clearInterval(timer);
  },[identity,valid,run?.run_id,run?.fights]);
  return {ready:!!current?.ready,entitled:!!current?.active,run,live,busy,pending,pendingConfig:pending&&current&&pendingRef.current?{funding:pendingRef.current.funding,budget:pendingRef.current.budget}:null,error,start,control,refresh:()=>request()};
}

function MobileLoopMonitor({mobile}) {
  const r=mobile.run;if(!r||!mobile.live)return null;
  return <div className="fa-loop-rail"><section className="fa-loop-monitor" data-state={r.state==="paused"?"paused":"running"} aria-label={I18N.t("LP_MOBILE_TITLE")}>
    <img className="fa-loop-emblem" src="assets/nav-icons/citadel/loop-pass.webp" width="38" height="38" alt=""/>
    <div className="fa-loop-readout"><strong role="status" className="fa-loop-state"><i aria-hidden="true"/>{I18N.t(r.state==="paused"?"LP_MOBILE_PAUSED":"LP_MOBILE_RUNNING")}</strong>
      <span className="fa-loop-metrics">{I18N.t("LP_MOBILE_METRICS",r.fights,fmt(r.remaining),new Date(r.deadline).toLocaleTimeString())}</span>
      <span className="fa-loop-metrics fa-loop-funding" data-funding={r.funding}>{I18N.t(r.funding==="locked"?"LP_MOBILE_FUND_LOCKED":"LP_MOBILE_FUND_LIQUID")}</span>
      {mobile.error&&<span className="fa-loop-metrics" role="alert">{I18N.t("LP_MOBILE_CHECK")}</span>}
    </div><div className="fa-mobile-loop-actions">
     {r.state==="paused"&&<button type="button" className="btn" disabled={mobile.busy} onClick={()=>mobile.control("resume")}>{I18N.t("LP_MOBILE_RESUME")}</button>}
     <button type="button" className="fa-loop-stop" disabled={mobile.busy} onClick={()=>mobile.control("stop")}><span aria-hidden="true"/>{I18N.t("LP_LOOP_STOP")}</button>
    </div></section></div>;
}

Object.assign(window, { useMobileLoopRun, MobileLoopMonitor, LoopMonitor, CombatJournal, IllustratedMark, FA_Ctx, useFA, cx, fmt, presetLabel, rarityLabel, Coin, TokenIcon, TicketIcon, TicketInventory, FaText, Bar, StatGrid, CreatureCard, Modal, SectionHead, MiniStats, PostureSelect, RelicIcon, CoreIcon, LpBadge, MarqueeName, PotLigne, usePotEligibility });
