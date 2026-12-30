// buyback.jsx
// Ticker économie — 3 poches (rachat 50k / brûlage 100k / cagnotte 200k, 33/33/33) sous le header ← /buyback/status.
// Preuve = le pool du DEX (InSwap) où le rachat est exécuté puis la liquidité verrouillée à vie.
// Auto-suffisant : fait ses propres fetch + polling. Aucune prop. Exposé sur window.

const API_URL = window.FA_API_URL;
const { FaText, Modal } = window;

// Lien « preuve » = page du DEX InSwap (paire FractalArena / sFB) — même cible que la vitrine arthefacte.com.
const DEX_URL = "https://inswap.net/swap?t0=FractalArena&t1=sFB___000";

// Pur : fraction de remplissage de la jauge, bornée [0, 1].
function buybackFraction(total, threshold) {
  if (!threshold || threshold <= 0) return 0;
  return Math.max(0, Math.min(1, total / threshold));
}

// Formatage compact des entiers (séparateurs de milliers).
function bbFmt(n) {
  return Math.round(n || 0).toLocaleString("en-US");
}

// ——— Cumul racheté : ce qu'on affiche, et ce que le chiffre EST.
// Le total on-chain (/dex/status) fait foi : la somme des tranches (total_bought)
// sous-déclare les restes sous-seuil (carryover). Quand /dex/status manque, on
// garde la dernière valeur on-chain connue (localStorage) plutôt que de faire
// RECULER le compteur devant le joueur (constaté le 2026-09-17 : le bandeau
// retombait sur la base sous un libellé « depuis le lancement » inchangé). Sans
// mémoire, la somme des tranches — sous son propre libellé, qui ne se réclame
// pas de l'on-chain. Helpers purs, exposés sur window comme buybackFraction.
const BB_CUMUL_KEY = "fa:buyback-cumul-onchain";

// Nombre fini > 0, sinon 0 : null, undefined, "abc", NaN, -5, Infinity, objets
// et booléens retombent tous à 0 — jamais de NaN ni de négatif à l'écran.
function nombrePositif(v) {
  if (v === null || v === undefined || typeof v === "boolean" || typeof v === "object") return 0;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

// Pur. value = ce qu'on affiche ; source = ce que le chiffre EST (le libellé en dépend).
//   onchain > 0   → { value: onchain,  source: "onchain" }
//   sinon stored  → { value: stored,   source: "stored" }   (dernière valeur on-chain connue)
//   sinon         → { value: tranches, source: "tranches" }
function resolveBoughtTotal({ onchain, tranches, stored } = {}) {
  const oc = nombrePositif(onchain);
  if (oc > 0) return { value: oc, source: "onchain" };
  const st = nombrePositif(stored);
  if (st > 0) return { value: st, source: "stored" };
  return { value: nombrePositif(tranches), source: "tranches" };
}

// "onchain" et "stored" sont le même chiffre (un cumul vérifié on-chain, mémorisé
// ou non) ; "tranches" est d'une autre nature et son libellé le dit.
function cleLibelleCumul(source) {
  return source === "tranches" ? "BB_BOUGHT_SUB_DB" : "BB_BOUGHT_SUB";
}

// D'un rendu à l'autre, le nombre affiché ne recule jamais : si le parent re-rend
// avec une valeur plus faible, on garde la précédente (et sa source). À égalité,
// la nouvelle résolution l'emporte (source à jour).
function plancherCumul(prev, next) {
  const vp = prev ? nombrePositif(prev.value) : 0;
  const vn = next ? nombrePositif(next.value) : 0;
  if (next && vn >= vp) return { value: vn, source: next.source || "tranches" };
  if (prev) return { value: vp, source: prev.source || "tranches" };
  return { value: 0, source: "tranches" };
}

// Lecture/écriture derrière try/catch : localStorage peut être indisponible ou
// lever (mode privé, iframe interstitielle, quota) — l'échec ne casse jamais le
// rendu. Lecture : nombre > 0 connu, sinon 0.
function lireCumulOnChain(storage) {
  try { return storage ? nombrePositif(storage.getItem(BB_CUMUL_KEY)) : 0; } catch (e) { return 0; }
}
// Écriture : seulement une valeur > 0, et jamais plus faible que celle déjà
// connue (la mémoire ne recule pas non plus). Renvoie true si écrit.
function ecrireCumulOnChain(storage, valeur) {
  const v = nombrePositif(valeur);
  if (!storage || v <= 0) return false;
  try {
    if (v <= lireCumulOnChain(storage)) return false;
    storage.setItem(BB_CUMUL_KEY, String(v));
    return true;
  } catch (e) { return false; }
}
// L'accès même à window.localStorage peut lever (SecurityError en iframe).
function storageLocal() {
  try { return window.localStorage || null; } catch (e) { return null; }
}

// Une rangée = une jambe économique (liquidité ou rachat).
// `gain` : ce qui vient d'entrer dans ce pool, à annoncer une fois. La rangée
// s'allume et le montant s'affiche — sinon un don part sans que rien ne bouge à
// l'écran, et « Offrir » redevient un bouton qui ne produit rien de visible.
function poolFmt(n) {
  const lang = window.FA_I18N.getLang();
  return Math.round(n || 0).toLocaleString(lang === "FR" ? "fr-FR" : lang === "ZH" ? "zh-CN" : "en-US");
}
function PoolMark({ type }) {
  return <img src={"assets/pool-icons/" + type + ".webp?v=551"} alt="" width="32" height="32" decoding="async" draggable="false" />;
}
function TickerRow({ kind, icon, label, total, threshold, sub, subExtra, gain, rachat, potLigne, pool }) {
  const frac = buybackFraction(total, threshold);
  return (
    <div data-pool={pool} className={"bb-row " + kind + (gain ? " bb-gain" : "") + (rachat ? " bb-rachat" : "")}>
      <div className="bb-line">
        <span className="bb-icon" aria-hidden="true">{pool ? <PoolMark type={pool} /> : icon}</span>
        <span className="bb-label">{label}</span>
        <div className="bb-bar"><i style={{ width: (frac * 100) + "%" }} /></div>
        {/* Hors de .bb-bar : celle-ci a `overflow: hidden` pour arrondir son
            remplissage, le montant y serait rogné. */}
        {gain > 0 && <span className="bb-delta">+{bbFmt(gain)}</span>}
        <span className="bb-nums"><strong>{poolFmt(total)}</strong> <span>/ {poolFmt(threshold)} FA</span></span>
      </div>
      {sub && (
        <div className="bb-sub">
          <FaText text={sub} s={10} />
          {/* Suite de la même phrase (bouton, lien) : posée DANS la ligne du
              cumul, jamais sur une ligne à part — c'est le même sujet. */}
          {subExtra}
        </div>
      )}
      {/* Cagnotte : « où j'en suis » — la seule ligne du bandeau qui parle du joueur et
          non du pot. Rien tant que le serveur n'a pas répondu. */}
      {potLigne && <div className="bb-sub">{potLigne}</div>}
    </div>
  );
}

// ——— Modèle 3 pools × 2 instances (halving du buyback, 20/09/2026) ———
// /buyback/status renvoie {human: {buyback, burn, pot}, agent: {…}}. Le bandeau
// montre l'instance HUMAINE sous la forme tabulaire historique que juice-ui et
// tape-ui savent lire : tier = kind, last_buyback = last_confirm, buyback_count
// = confirm_count. Pur, exposé sur window pour les tests.
function aplatirPoolsHumain(poolsByInstance) {
  const hum = (poolsByInstance && poolsByInstance.human) || {};
  return ["buyback", "burn", "pot"]
    .filter((k) => hum[k])
    .map((k) => Object.assign({}, hum[k], {
      tier: k,
      last_buyback: hum[k].last_confirm || null,
      buyback_count: hum[k].confirm_count || 0,
    }));
}

// Libellé court d'un kind de pool (rachat / brûlage / cagnotte), i18n 3 langues.
function labelPool(I, kind) {
  if (kind === "buyback") return I.t("BB_POOL_KIND_BUYBACK");
  if (kind === "burn") return I.t("BB_POOL_KIND_BURN");
  if (kind === "pot") return I.t("BB_POOL_KIND_POT");
  return String(kind);
}

// ——— Tape boursière (#7 header vivant) : les items structurés de FA_TAPE,
// formatés via I18N puis FaText (convention : jamais « FA » écrit à côté d'un
// montant). Piste dupliquée pour un défilement sans couture (translateX -50 %).
function ageTexte(I, age) {
  if (age.unite === "min") return I.t("TAPE_AGE_MIN", age.n);
  if (age.unite === "h") return I.t("TAPE_AGE_H", age.n);
  if (age.unite === "j") return I.t("TAPE_AGE_J", age.n);
  return I.t("TAPE_AGE_NOW");
}
function texteTape(I, it) {
  if (it.type === "rachat") {
    const base = it.tier === "burn"
      ? I.t("TAPE_BURN_K", bbFmt(it.montant))
      : it.tier === "pot"
        ? I.t("TAPE_POT_K")
        : typeof it.tier === "string"
          ? I.t("TAPE_RACHAT_K", bbFmt(it.montant))
          : I.t("TAPE_RACHAT", bbFmt(it.tier), bbFmt(it.montant));
    return base + " · " + ageTexte(I, it.age);
  }
  if (it.type === "entree") return typeof it.tier === "string"
    ? I.t("TAPE_ENTREE_K", bbFmt(it.montant), labelPool(I, it.tier))
    : I.t("TAPE_ENTREE", bbFmt(it.montant), bbFmt(it.tier));
  if (it.type === "pool") return typeof it.tier === "string"
    ? I.t("TAPE_POOL_K", labelPool(I, it.tier), it.pct)
    : I.t("TAPE_POOL", bbFmt(it.tier), it.pct);
  if (it.type === "cumul") return I.t("TAPE_CUMUL", bbFmt(it.montant));
  return "";
}
function TapeBoursiere({ pools, gainsSession, fraiche, cumulOnChain }) {
  // Repli : tape-ui.js absent (404 de déploiement) → pas de tape, pas de crash.
  if (!window.FA_TAPE) return null;
  const I = window.FA_I18N;
  const items = window.FA_TAPE.composerTape(pools, gainsSession, Date.now(), cumulOnChain);
  if (!items.length) return null;
  const run = (cle) => (
    <span className="fa-tape-run" aria-hidden={cle === "b" ? "true" : undefined}>
      {items.map((it, i) => (
        <span className="fa-tape-item" key={cle + i}><span className="fa-tape-copy"><FaText text={texteTape(I, it)} s={10} /></span></span>
      ))}
    </span>
  );
  return (
    <div className={"fa-tape fa-tape-lane fa-tape-pools" + (fraiche ? " fraiche" : "")}>
      <span className="fa-tape-label">{I.t("FEED_POOLS")}</span>
      <div className="fa-tape-window" role="region" aria-label={I.t("FEED_POOLS")} tabIndex={0}><div className="fa-tape-track">{run("a")}{run("b")}</div></div>
    </div>
  );
}

// La pluie d'or d'un rachat exécuté. Spans en transform/opacity uniquement
// (patron embers de la cinématique) — pas de canvas, pas de filtre : leçon
// Mali-G68. `graine` remonte les nœuds pour rejouer la chute à chaque rachat.
function PluieOr({ graine }) {
  const gouttes = React.useMemo(() => Array.from({ length: 30 }, (_, i) => {
    const s = 2.5 + Math.random() * 2.5;
    return { id: i, style: {
      left: (Math.random() * 100) + "%",
      width: s + "px", height: s + "px",
      animationDuration: (1.1 + Math.random() * 0.9) + "s",
      animationDelay: (Math.random() * 0.5) + "s",
      "--drift": ((Math.random() * 2 - 1) * 26) + "px",
    } };
  }), [graine]);
  return (
    <div className="fa-pluie" aria-hidden="true">
      {gouttes.map((g) => <span key={g.id} className="fa-or" style={g.style} />)}
    </div>
  );
}

// Pied du bandeau : prix spot InSwap + variation 24 h. Ne s'affiche que si
// /dex/status a répondu — pas de valeur fabriquée quand le serveur ou UniSat
// manque. Le compte de rachats vérifiés, lui, vit sur la ligne du rachat.
function RangeeDex({ dex }) {
  const I = window.FA_I18N, FDX = window.FA_DEX;
  if (!dex || !dex.pool || !FDX) return null;
  const prix = FDX.prixTexte(dex.pool.price_fb);
  if (!prix) return null;
  const chg = Number(dex.pool.price_change_24h) || 0;
  return (
    <div className="bb-dex mono">
      <span className="bb-dex-prix"><FaText text={I.t("DEX_PRICE", prix)} s={10} /></span>
      <span style={{ color: chg >= 0 ? "var(--success)" : "var(--alert)" }}>
        {I.t("DEX_CHANGE", FDX.variationTexte(chg))}
      </span>
    </div>
  );
}

// Jauge burn : 5e rangée du ticker, même corps et mêmes animations que les pools
// (barre qui se remplit vers la cérémonie de 100 000, +delta quand ça entre,
// pulse à la cérémonie). Ne s'affiche que si /burn/status a répondu — pas de
// valeur fabriquée quand le serveur manque : une panne ne devient pas « 0 brûlé ».
function RangeeBurn({ burn, split }) {
  const I = window.FA_I18N;
  // Ce qui vient d'entrer au compteur (dû qui monte) → même +delta que les pools.
  const [gain, setGain] = React.useState({ n: 0, montant: 0 });
  // Une cérémonie vient d'être confirmée (dû qui chute + txid neuf) → pulse or.
  const [ceremonie, setCeremonie] = React.useState(0);
  const prev = React.useRef(null); // { owed, txid } du relevé précédent
  React.useEffect(() => {
    if (!burn) return;
    const owed = Number(burn.owed) || 0;
    const txid = (burn.last_burn && burn.last_burn.txid) || null;
    const p = prev.current;
    prev.current = { owed, txid };
    if (!p) return; // premier relevé : pas d'animation pour du passé
    if (owed > p.owed) {
      setGain((g) => ({ n: g.n + 1, montant: owed - p.owed }));
      const t = setTimeout(() => setGain((g) => ({ n: g.n, montant: 0 })), 1900);
      return () => clearTimeout(t);
    }
    if (owed < p.owed && txid && txid !== p.txid) {
      setCeremonie((c) => c + 1);
      if (window.FA_SFX) window.FA_SFX.play("kaching");
    }
  }, [burn && burn.owed, burn && burn.last_burn && burn.last_burn.txid]);
  const [voirBurns, setVoirBurns] = React.useState(false);
  if (!burn || !(burn.total_burned > 0)) return null;
  const frac = buybackFraction(burn.owed, burn.ceremony_threshold);
  // current_rate ∈ {1, 0.5, 0.25, …} — affiché tel quel, le halving se lit dedans.
  const rateTxt = String(Number(burn.current_rate) || 1);
  // Part RÉELLE du burn dans la répartition dynamique (burn → cagnotte → rachat) : le libellé
  // suit /buyback/status → split.burn_bp, jamais une fraction figée — le split bouge toutes les
  // 5 min et le halving le réduit. Part absente → la nominale que le SERVEUR publie ; les deux
  // absentes → on n'écrit pas de part du tout (aucune valeur inventée côté client).
  const burnBp = Number(split && split.burn_bp);
  const nomBp = Number(split && split.nominal_bp && split.nominal_bp.burn);
  const partBp = Number.isFinite(burnBp) ? burnBp : (Number.isFinite(nomBp) ? nomBp : null);
  const partTxt = partBp == null ? null : Math.round(partBp / 100) + " %";
  return (
    <React.Fragment>
    <div
      key={"g" + gain.n + ":c" + ceremonie}
      data-pool="burn"
      className={"bb-row burn" + (gain.montant > 0 ? " bb-gain" : "") + (ceremonie > 0 ? " bb-rachat" : "")}
    >
      <div className="bb-line">
        <span className="bb-icon" aria-hidden="true"><PoolMark type="burn" /></span>
        <span className="bb-label">{I.t("BURN_POOL_LABEL")}</span>
        <div className="bb-bar"><i style={{ width: (frac * 100) + "%" }} /></div>
        {gain.montant > 0 && <span className="bb-delta">+{bbFmt(gain.montant)}</span>}
        <span className="bb-nums"><strong>{poolFmt(burn.owed)}</strong> <span>/ {poolFmt(burn.ceremony_threshold)} FA</span></span>
      </div>
      <div className="bb-sub">
        <button className="bb-dex-btn" onClick={() => setVoirBurns(true)}>
          <FaText text={I.t("BURN_ROW", poolFmt(burn.total_burned))} s={10} />
        </button>
        {" "}
        <FaText text={"· " + (partTxt
          ? I.t("BURN_SUB", partTxt, rateTxt, poolFmt(burn.next_halving_at_burned))
          : I.t("BURN_SUB_NOPART", rateTxt, bbFmt(burn.next_halving_at_burned)))} s={10} />
        {" "}
        {/* UniScan, pas fractal.unisat.io : la page wallet d'UniSat affiche un panneau
            Actifs vide pour l'adresse de burn — UniScan montre badge « Burn Address »,
            transactions et le solde FractalArena brûlé. */}
        <a className="bb-burn-lien" href={"https://uniscan.cc/fractal/address/" + burn.burn_address}
           target="_blank" rel="noreferrer">{I.t("BURN_PROOF")} ↗</a>
      </div>
    </div>
    {/* Hors du div à key animée : le panneau ne se remonte pas quand le dû bouge. */}
    {voirBurns && <PanneauBurns burn={burn} onClose={() => setVoirBurns(false)} />}
    </React.Fragment>
  );
}

// Panneau des burns vérifiés : chaque cérémonie confirmée on-chain (burn
// fondateur inclus), telle que renvoyée par /burn/status. Le txid pointe la
// page de transaction UniScan — on y voit les FA entrer à l'adresse de burn.
function PanneauBurns({ burn, onClose }) {
  const I = window.FA_I18N;
  return (
    <Modal onClose={onClose}>
      <div className="h2" style={{ fontSize: 14, marginBottom: 6, textAlign: "center" }}>{I.t("BURN_MODAL_TITLE")}</div>
      <p className="muted" style={{ fontSize: 12, margin: "0 0 10px" }}>{I.t("BURN_MODAL_SUB")}</p>
      <div className="mono" style={{ marginBottom: 10, textAlign: "center" }}>
        <FaText text={I.t("BURN_ROW", bbFmt(burn.total_burned))} s={12} />
      </div>
      <div className="bb-dex-liste">
        {(burn.burns || []).map((b) => (
          <div key={b.txid} className="bb-dex-item mono">
            <span className="muted">{new Date(b.ts * 1000).toLocaleDateString()}</span>
            <span><FaText text={bbFmt(b.amount) + " FA"} s={11} /></span>
            <a className="bb-burn-lien" href={"https://uniscan.cc/fractal/tx/" + b.txid}
               target="_blank" rel="noreferrer">{b.txid.slice(0, 8)}…{b.txid.slice(-6)} ↗</a>
          </div>
        ))}
      </div>
      <div style={{ textAlign: "center", marginTop: 10 }}>
        <a className="btn sm" href={"https://uniscan.cc/fractal/address/" + burn.burn_address}
           target="_blank" rel="noreferrer">{I.t("BURN_MODAL_ADDR")} ↗</a>
      </div>
    </Modal>
  );
}

// Panneau de preuve : la liste des achats DEX des adresses officielles de rachat,
// telle que renvoyée par le serveur (lecture on-chain via l'Open API InSwap).
function PanneauRachats({ dex, onClose }) {
  const I = window.FA_I18N;
  const t = dex.buyback_totals;
  const rows = Array.isArray(dex.buybacks) ? dex.buybacks : [];
  const locale = { FR: "fr-FR", EN: "en-GB", ZH: "zh-CN" }[I.getLang()] || "fr-FR";
  const amount = (n, decimals = 0) => n == null || !Number.isFinite(Number(n)) ? "—" :
    Number(n).toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return (
    <Modal onClose={onClose} className="bb-proof" titleId="bb-proof-title" closeLabel={I.t("CLOSE")}>
      <header className="bb-proof-head">
        <img src="assets/nav-icons/citadel/market.webp" alt="" width="44" height="44" />
        <div><div className="bb-proof-kicker">InSwap · Fractal Bitcoin</div>
          <h2 id="bb-proof-title">{I.t("DEX_MODAL_TITLE")}</h2></div>
      </header>
      <p className="bb-proof-intro">{I.t("DEX_MODAL_SUB")}</p>
      {dex.truncated === true && <p className="bb-proof-scope">{I.t("DEX_PROOF_PARTIAL")}</p>}
      <section className="bb-proof-totals" aria-label={I.t("DEX_PROOF_HISTORY")}>
        <div className="bb-proof-metric is-fa"><span><img src="assets/TOKEN.png" alt="" />{I.t("DEX_PROOF_FA")}</span>
          <strong>{amount(t?.fa)} <small>FA</small></strong></div>
        <div className="bb-proof-metric is-fb"><span><img src="assets/fb-badge.webp" alt="" />{I.t("DEX_PROOF_FB")}</span>
          <strong>{amount(t?.fb, 2)} <small>FB</small></strong></div>
      </section>
      <div className="bb-proof-section"><h3>{I.t("DEX_PROOF_HISTORY")}</h3>
        {t?.count != null && <span className="bb-proof-count">{I.t("DEX_VERIFIED_BTN", t.count)}</span>}</div>
      <div className="bb-proof-ledger" tabIndex={0} role="region" aria-label={I.t("DEX_PROOF_HISTORY")}>
        <table><thead><tr><th scope="col">{I.t("DEX_PROOF_DATE")}</th><th scope="col">FA</th><th scope="col">FB</th></tr></thead>
          <tbody>{rows.map((b) => <tr key={b.id}><td><time>{new Date(b.ts * 1000).toLocaleDateString(locale)}</time></td>
            <td className="bb-proof-credit">{amount(b.fa)}</td><td className="bb-proof-cost">{amount(b.fb, 2)}</td></tr>)}</tbody>
        </table>
        {!rows.length && <p className="bb-proof-empty">{I.t("DEX_PROOF_EMPTY")}</p>}
      </div>
      <footer className="bb-proof-footer"><a className="btn bb-proof-link" href={DEX_URL} target="_blank" rel="noreferrer">{I.t("DEX_OPEN_INSWAP")} ↗</a></footer>
    </Modal>
  );
}

// Panneau des paiements de la cagnotte (demande fondateur 15/10/2026) : jour et heure de l'envoi,
// montant, TXID on-chain de chaque envoi et destinataire TRONQUÉ, tels que renvoyés par
// `GET /pot/history`. C'est la preuve que le FB est bien sorti du wallet Reward : l'adresse entière
// ne sort pas du serveur (règle D9-5 : liste publique, jamais nominative), et le TXID — publié en
// entier parce que c'est un fait on-chain — se vérifie sur UniScan d'un clic.
function PanneauPaiements({ hist, onClose }) {
  const I = window.FA_I18N, FP = window.FA_POT;
  const liste = (hist && hist.payments) || [];
  const sats = (n) => (FP ? FP.fbTexte(n) : String(n));
  // File d'envoi (27/10/2026). L'écran disait « envoi en cours » pour toute part sans txid, y
  // compris celles qui n'avaient pas encore leur tour : le joueur lisait « bloqué » là où le
  // serveur disait « dans la file ». `pending_count` inclut les `sending` — on isole les parts
  // qui attendent VRAIMENT, et on annonce le rythme publié par le serveur (jamais un 5 min
  // recodé ici).
  const quand = (iso) => {
    const d = new Date(iso);
    return isNaN(d.getTime()) ? "" : d.toLocaleString();
  };
  const cadence = (hist && hist.payout_interval_ms) || 5 * 60 * 1000;
  const enFile = Math.max(0, ((hist && hist.pending_count) || 0) - ((hist && hist.sending_count) || 0));
  return (
    <Modal onClose={onClose}>
      <div className="h2" style={{ fontSize: 14, marginBottom: 6, textAlign: "center" }}>{I.t("POT_PAY_MODAL_TITLE")}</div>
      <p className="muted" style={{ fontSize: 12, margin: "0 0 10px" }}>{I.t("POT_PAY_MODAL_SUB")}</p>
      <div className="mono" style={{ marginBottom: 10, textAlign: "center" }}>
        <FaText text={I.t("POT_PAY_TOTALS", sats((hist && hist.paid_sats) || 0), (hist && hist.paid_count) || 0)} s={12} />
      </div>
      {/* Combien de parts attendent, à quel rythme elles partent, et quand la dernière passera :
          une attente annoncée vaut mieux qu'un « en cours » sans fin. */}
      {enFile > 0 && (
        <div className="muted" style={{ fontSize: 11, textAlign: "center", marginBottom: 10, lineHeight: 1.4 }} data-fa="pot-file">
          {I.t("POT_PAY_QUEUE_SUB", enFile, I.dur(cadence), I.dur(enFile * cadence))}
        </div>
      )}
      <div className="bb-dex-liste">
        {liste.length === 0 && <div className="muted" style={{ fontSize: 12 }}>{I.t("POT_PAY_EMPTY")}</div>}
        {liste.map((p) => (
          <div key={p.id} className="bb-dex-item mono">
            <span className="muted">{quand(p.paid_at || p.draw_at)}</span>
            <span><FaText text={sats(p.share_sats) + " FB"} s={11} /></span>
            {/* Adresse TRONQUÉE fournie par le serveur : on n'affiche jamais l'adresse entière ici. */}
            <span className="muted">{p.wallet || "?"}</span>
            {p.txid
              // UniScan réseau Fractal (`/fractal/tx/`), pas `/tx/` : le second cherche sur Bitcoin.
              ? <a className="bb-burn-lien" href={"https://uniscan.cc/fractal/tx/" + p.txid}
                   target="_blank" rel="noreferrer">{p.txid.slice(0, 8)}…{p.txid.slice(-6)} ↗</a>
              // Trois états réels, trois mots : la tx est partie (`sending`), la part attend son
              // tour (`pending`, avec son rang et son délai), ou le serveur ne dit rien d'utile.
              : p.status === "sending"
                ? <span className="muted">{I.t("POT_PAY_PENDING")}</span>
                : p.queue_rank
                  ? <span className="muted" data-fa="pot-rang">{I.t("POT_PAY_QUEUED", p.queue_rank, I.dur(p.queue_rank * cadence))}</span>
                  : <span className="muted">{I.t("POT_PAY_QUEUED_NOWAIT")}</span>}
          </div>
        ))}
      </div>
    </Modal>
  );
}

function BuybackTicker() {
  // Cagnotte : « où j'en suis » (150 combats payants le jour du tirage). Le bandeau est le
  // seul endroit qui parle du pot en permanence : c'est donc aussi le bon endroit pour
  // rappeler au joueur qu'il doit s'y mettre aujourd'hui.
  const { g } = useFA();
  const pot = usePotEligibility(g.wallet, g.authToken);
  const [bb, setBb] = React.useState(null);
  const [dex, setDex] = React.useState(null);
  const [burn, setBurn] = React.useState(null);
  const [voirRachats, setVoirRachats] = React.useState(false);
  // Paiements de la cagnotte : la preuve on-chain (jour, heure, TXID, destinataire tronqué) servie
  // par /pot/history. Le bouton n'apparaît qu'une fois des parts RÉELLEMENT payées : une part en
  // attente d'envoi n'est pas une preuve, et l'annoncer en serait une fausse.
  const [paiements, setPaiements] = React.useState(null);
  const [voirPaiements, setVoirPaiements] = React.useState(false);
  // Ce qui vient d'entrer, par tier, et un compteur de relevé pour que React
  // remonte les nœuds et rejoue l'animation même si le montant est identique.
  const [gains, setGains] = React.useState({ n: 0, par: {} });
  // Un rachat vient d'être exécuté : {tier: montant}, compteur pour rejouer.
  const [rachat, setRachat] = React.useState({ n: 0, tiers: {} });
  // Mobile : la tape est repliée par défaut ; `on` la déplie quand il y a du
  // neuf (entrée ou rachat), ~8 s, puis elle se replie.
  const [fraiche, setFraiche] = React.useState(false);
  const fraicheTimer = React.useRef(0);
  // Entrées cumulées de la session, par tier — la matière « en direct » de la tape.
  const cumulGains = React.useRef({});
  const prevPools = React.useRef([]);
  const poolsPret = React.useRef(false);
  // Jeton de séquence : deux réponses inversées écrasaient prevPools avec un
  // relevé plus ancien (faux « +delta », pluie d'or fantôme). On n'applique que
  // la réponse la plus récente (audit web 2026-09-08, P2#15).
  const loadSeq = React.useRef(0);
  // Cumul racheté : dernière valeur on-chain connue (session précédente), relue
  // une fois au montage ; et plancher d'affichage — le nombre ne recule jamais
  // d'un rendu à l'autre, même si le parent re-rend avec une valeur plus faible.
  const [cumulStocke] = React.useState(() => lireCumulOnChain(storageLocal()));
  const cumulAffiche = React.useRef(null);
  const cumulOnChainBrut = dex && dex.buyback_totals ? dex.buyback_totals.fa : 0;
  React.useEffect(() => {
    ecrireCumulOnChain(storageLocal(), cumulOnChainBrut);
  }, [cumulOnChainBrut]);

  React.useEffect(() => {
    let alive = true;
    async function load() {
      const seq = ++loadSeq.current;
      // /dex/status en parallèle : cache serveur 60 s, donc les réveils fréquents
      // (fa:buyback-refresh à chaque dépense) ne coûtent aucun appel UniSat de plus.
      // /pot/history en parallèle : même famille d'appel que les trois autres (lecture publique,
      // sans clé), et le bandeau n'affiche rien tant qu'elle n'a pas répondu.
      const [rb, dx, br, ph] = await Promise.all([
        fetch(API_URL + "/buyback/status").then((r) => r.json()).catch(() => null),
        window.FA_LOCAL_CONNECTED ? Promise.resolve(null) : fetch(API_URL + "/dex/status").then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch(API_URL + "/burn/status").then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch(API_URL + "/pot/history?instance=human&limit=50").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      ]);
      if (!alive) return;
      if (seq !== loadSeq.current) return; // réponse périmée : une plus récente est arrivée
      if (dx && dx.dex) setDex(dx.dex);
      if (br && br.burn) setBurn(br.burn);
      if (ph && ph.status === "ok") setPaiements(ph);
      if (rb && rb.buyback && rb.buyback.pools && !Array.isArray(rb.buyback.pools)) {
        // Modèle 3 pools × 2 instances : aplati sur l'instance HUMAINE (le bandeau
        // est celui du jeu des humains) sous la forme tabulaire historique.
        const flat = aplatirPoolsHumain(rb.buyback.pools);
        if (!flat.length) return;
        const par = window.FA_JUICE_UI.gainsPools(prevPools.current, flat, poolsPret.current);
        // AVANT d'écraser prevPools : la détection compare l'ancien relevé au
        // nouveau. Même garde d'initialisation que gainsPools — pas de pluie
        // d'or à la connexion pour des rachats passés.
        const rachats = window.FA_TAPE
          ? window.FA_TAPE.rachatsDetectes(prevPools.current, flat, poolsPret.current)
          : {};
        prevPools.current = flat;
        poolsPret.current = true;
        setBb(Object.assign({}, rb.buyback, { pools: flat }));
        // La tape se nourrit du neuf : on déplie (mobile) sur entrée OU rachat.
        function reveille() {
          setFraiche(true);
          clearTimeout(fraicheTimer.current);
          fraicheTimer.current = setTimeout(() => { if (alive) setFraiche(false); }, 8000);
        }
        if (Object.keys(par).length) {
          for (const t of Object.keys(par)) cumulGains.current[t] = (cumulGains.current[t] || 0) + par[t];
          setGains((g) => ({ n: g.n + 1, par }));
          // Le montant vit dans le flux de sa rangée : le laisser en place une
          // fois effacé garderait la jauge rétrécie autour d'un élément devenu
          // invisible. On le retire après l'animation (1,8 s côté CSS).
          setTimeout(() => { if (alive) setGains((g) => ({ n: g.n, par: {} })); }, 1900);
          reveille();
        }
        if (Object.keys(rachats).length) {
          // Le moment fort de l'économie : pluie d'or + ka-ching + jauge qui pulse.
          setRachat((r) => ({ n: r.n + 1, tiers: rachats }));
          if (window.FA_SFX) window.FA_SFX.play("kaching");
          setTimeout(() => { if (alive) setRachat((r) => ({ n: r.n, tiers: {} })); }, 2400);
          reveille();
        }
      }
    }
    load();
    const id = setInterval(load, 60000); // rafraîchit chaque minute
    // Un don vient d'être versé : on ne fait pas attendre le joueur jusqu'à la
    // minute suivante, sinon l'animation ne se rattache plus à son geste.
    // /buyback/status lit la base sans cache, la valeur est donc déjà à jour.
    window.addEventListener("fa:buyback-refresh", load);
    return () => {
      alive = false;
      clearInterval(id);
      clearTimeout(fraicheTimer.current);
      window.removeEventListener("fa:buyback-refresh", load);
    };
  }, []);

  // Rien tant que les pools ne sont pas chargés — pas de bandeau vide.
  if (!bb || !bb.pools || !bb.pools.length) return null;

  const I = window.FA_I18N;
  // Le total on-chain fait foi dès qu'il est connu (même choix que la vitrine
  // arthefacte.com — les deux affichent le même chiffre) ; sinon la dernière
  // valeur on-chain connue ; sinon la somme des tranches, sous son propre
  // libellé. Puis le plancher : jamais moins qu'au rendu précédent.
  const cumul = plancherCumul(cumulAffiche.current, resolveBoughtTotal({
    onchain: cumulOnChainBrut,
    tranches: bb.pools.reduce((s, p) => s + (p.total_bought || 0), 0),
    stored: cumulStocke,
  }));
  cumulAffiche.current = cumul;
  // Le burn n'a pas de jauge de poche sous le rachat : son unique affichage est
  // la rangée de cérémonie (RangeeBurn — envoi wallet vers l'adresse morte).
  // Un seul « brûlage » dans le ticker, pas deux (correction user 20/09).
  const rows = bb.pools.filter((p) => p.tier !== "burn");
  // Le compte de rachats vérifiés parle du MÊME sujet que le cumul déjà racheté :
  // il vit sur la ligne du rachat, à la suite du texte « cumul vérifié on-chain »
  // (retour user 22/10). Sur sa propre ligne, il flottait entre deux jauges.
  const dexCount = (dex && dex.buyback_totals && dex.buyback_totals.count) || 0;
  return (
    <section className="bb-ticker pool-console" aria-label={I.t("DS_MENU_POOLS")}>
      <header className="pool-console-head">
        <h2>{I.t("DS_MENU_POOLS")}</h2>
        {window.FA_LOCAL_CONNECTED && <span className="pool-console-local">{I.t("BB_LOCAL_DATA")}</span>}
      </header>
      <div className="pool-console-grid">
      {rows.map((p, i) => (
        <TickerRow
          key={p.tier + ":" + (gains.par[p.tier] ? gains.n : 0) + ":" + (rachat.tiers[p.tier] ? rachat.n : 0)}
          gain={gains.par[p.tier] || 0}
          rachat={rachat.tiers[p.tier] || 0}
          kind="buy"
          pool={p.tier}
          icon=""
          label={labelPool(I, p.tier)}
          total={p.total}
          threshold={p.threshold}
          sub={p.tier === "buyback" ? I.t(cleLibelleCumul(cumul.source), bbFmt(cumul.value)) : null}
          subExtra={p.tier === "buyback" && dexCount > 0 ? (
            <React.Fragment>
              {" · "}
              <button className="bb-dex-btn" onClick={() => setVoirRachats(true)}>
                {I.t("DEX_VERIFIED_BTN", dexCount)}
              </button>
            </React.Fragment>
          ) : null}
          potLigne={p.tier === "pot" ? (
            <React.Fragment>
              <PotLigne etat={pot} s={10} sansLibelle />
              {/* Le bouton des paiements vit SOUS la ligne du joueur : il ne remplace aucun
                  libellé, il ouvre la preuve. Rien tant qu'aucune part n'est payée. */}
              {paiements && (paiements.paid_count > 0 || window.FA_LOCAL_CONNECTED) && (
                <React.Fragment>
                  {" "}
                  <button className="bb-dex-btn" onClick={() => setVoirPaiements(true)}>
                    {paiements.paid_count > 0 ? I.t("POT_PAY_BTN", paiements.paid_count) : I.t("POT_PAY_HISTORY") }
                  </button>
                </React.Fragment>
              )}
            </React.Fragment>
          ) : null}
        />
      ))}
      <RangeeBurn burn={burn} split={bb.split} />
      </div>
      {/* Pied du bandeau : le prix spot seul. La ligne d'info ne se glisse jamais
          entre deux jauges (retour user 22/10) et le compte de rachats vérifiés
          est remonté sur la ligne du rachat, à la suite de son cumul. */}
      <RangeeDex dex={dex} />
      {/* La tape reçoit la valeur RÉSOLUE (plancher compris) : même chiffre que
          le sous-titre, jamais plus faible qu'un précédent de la session. */}
      {!window.FA_LOCAL_CONNECTED && <TapeBoursiere pools={bb.pools} gainsSession={cumulGains.current} fraiche={fraiche} cumulOnChain={cumul.value} />}
      {rachat.n > 0 && Object.keys(rachat.tiers).length > 0 && <PluieOr graine={rachat.n} />}
      {voirRachats && dex && <PanneauRachats dex={dex} onClose={() => setVoirRachats(false)} />}
      {voirPaiements && paiements && <PanneauPaiements hist={paiements} onClose={() => setVoirPaiements(false)} />}
    </section>
  );
}

// ——— Bandeau des ACHATS DEX ————————————————————————————————————————
// « X a acheté N FA sur InSwap », juste sous le bandeau des dons du quiz, mais en
// orange et plus lisible : c'est la preuve que le jeton se trade vraiment. Le
// serveur ne renvoie que de VRAIS achats récents (wallets de rachat du studio
// exclus en amont, poussière sous le plancher écartée). Aucun achat récent → aucun
// bandeau : une barre qui invente du trafic se repère tout de suite.
// Cadence 30 s : le serveur cache déjà sa réponse, et rien ne presse — un achat
// n'est pas une alerte.
const DEX_BUYS_MS = 30_000;

function DexBuysTicker() {
  const I = window.FA_I18N;
  const [data, setData] = React.useState(null);

  React.useEffect(() => {
    let vivant = true;
    async function charger() {
      try {
        const r = await fetch(API_URL + "/dex/buys");
        if (!r.ok) return; // 503 (DEX indisponible) : on garde le dernier état connu
        const d = await r.json();
        if (vivant) setData(d);
      } catch (e) { /* réseau : on garde le dernier état connu, jamais un état fabriqué */ }
    }
    charger();
    const id = setInterval(charger, DEX_BUYS_MS);
    return () => { vivant = false; clearInterval(id); };
  }, []);

  const items = window.FA_TAPE.itemsAchats(data);
  if (!items.length) return null;

  // Le montant est formaté ici (fmt : « 14 000 ») pour que FaText pose l'icône FA
  // devant le nombre, comme partout ailleurs dans le jeu.
  const texte = (it) => I.t("DEX_BUYS_ONE", it.nom, fmt(it.fa));

  // Un seul acheteur : une ligne fixe. Une piste qui défile pour un seul item
  // tournerait dans le vide.
  if (items.length === 1) {
    return (
      <div className="dex-buys fa-tape-lane">
        <span className="fa-tape-label">{I.t("FEED_MARKET")}</span>
        <span className="fa-tape-single"><FaText text={texte(items[0])} s={11} /></span>
      </div>
    );
  }

  const piste = (cle) => (
    <span className="fa-tape-run" aria-hidden={cle === "b" ? "true" : undefined}>
      {items.map((it, i) => (
        <span className="fa-tape-item" key={cle + i}><span className="fa-tape-copy"><FaText text={texte(it)} s={11} /></span></span>
      ))}
    </span>
  );
  return (
    <div className="dex-buys fa-tape-lane">
      <span className="fa-tape-label">{I.t("FEED_MARKET")}</span>
      {/* `toujours` : sur mobile ce bandeau RESTE visible (il est le contenu). */}
      <div className="fa-tape toujours fa-tape-window" role="region" aria-label={I.t("FEED_MARKET")} tabIndex={0}>
        <div className="fa-tape-track">{piste("a")}{piste("b")}</div>
      </div>
    </div>
  );
}

Object.assign(window, {
  BuybackTicker, buybackFraction, aplatirPoolsHumain, labelPool,
  resolveBoughtTotal, plancherCumul, cleLibelleCumul, lireCumulOnChain, ecrireCumulOnChain, BB_CUMUL_KEY,
  PanneauPaiements, DexBuysTicker,
});
