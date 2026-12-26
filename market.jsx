/* ============================================================
   FRACTAL ARENA — Marché (hôtel des ventes reliques + cores)
   Onglet Reliques / Cores, puis deux volets : Parcourir (achat) /
   Mes ventes (lister, annuler, récupérer, historique). Resync du
   save après chaque mutation. Un listing porte item.type (relique)
   OU item.core_id (core) — mêmes helpers de tri que data.js.
   ============================================================ */
const { useState, useEffect } = React;
const D = window.FA_DATA, I18N = window.FA_I18N;
const { useFA, cx, fmt, rarityLabel, TokenIcon, FaText, Modal, SectionHead, RelicIcon, CoreIcon } = window;
const MKT = window.FA_MARKET;

// Message d'erreur : clé serveur connue → traduction dédiée, sinon générique.
// (Ne PAS faire I18N.t("MKT_ERR_" + e) || generic : une clé inconnue renvoie la clé brute, truthy.)
// E7 (audit D10, finding F1) : les sanctions de compte posées par sanctions.js
// (`trade_frozen` sur toute mutation du marché) et le 409 `listing_indisponible` d'un
// vendeur gelé n'étaient PAS dans cette liste : un joueur sanctionné lisait « erreur du
// Marché » alors que le serveur lui écrit un message précis. `account_frozen` et
// `withdraw_frozen` entrent par la même porte (un refus de retrait croisé depuis l'écran).
const MKT_ERR_KEYS = ["deja_vendu", "listing_expire", "auto_achat_interdit", "limite_listings", "prix_invalide",
                      "trade_frozen", "listing_indisponible", "account_frozen", "withdraw_frozen"];
function mktErrMsg(j) {
  const e = j && j.error;
  return MKT_ERR_KEYS.indexOf(e) >= 0 ? I18N.t("MKT_ERR_" + e) : I18N.t("MKT_ERR_generic");
}

// Rendu d'un objet de listing/inventaire, relique OU core — jamais
// RELIC_<type> sur un core (type est undefined, la clé brute s'afficherait).
function ItemIcon({ it, size }) {
  return D.isCoreItem(it)
    ? <CoreIcon type={it.core_id} rarity={it.rarity} size={size} />
    : <RelicIcon type={it.type} rarity={it.rarity} size={size} />;
}
function itemLabel(it) {
  return D.isCoreItem(it)
    ? I18N.t("CORE_" + it.core_id.toUpperCase())
    : I18N.t("RELIC_" + String(it.type || "").toUpperCase());
}
// Le volet courant ne montre QUE ses objets : /market/mine renvoie les deux.
function isKind(kind, it) { return kind === "core" ? D.isCoreItem(it) : D.isRelicItem(it); }

function MarketListingCard({ l, onBuy, own }) {
  const it = l.item;
  const core = D.isCoreItem(it);
  const art = core ? window.FA_CORE_ASSETS?.thumb(it.core_id) : window.FA_RELIC_ASSETS?.thumb(it.type);
  const seller = String(l.seller || "");
  const shortSeller = seller.length > 14 ? seller.slice(0, 8) + "…" + seller.slice(-4) : seller;
  return <article className="market-listing" data-own={own} style={{"--offer-tint":D.RARITY_COLORS[it.rarity] || "#bfced4"}}>
    <div className="market-listing-art" aria-hidden="true">
      {art ? <img src={art} alt="" width="96" height="96" loading="lazy" decoding="async" draggable="false" /> : <ItemIcon it={it} size={86}/>}
    </div>
    <div className="market-listing-info">
      <span className="market-listing-rarity"><i aria-hidden="true"/>{rarityLabel(it.rarity)}</span>
      <h3>{itemLabel(it)}</h3>
      <div className="market-listing-seller">{I18N.t("MKT_SELLER")} <bdi title={seller || undefined}>{shortSeller || "—"}</bdi></div>
    </div>
    <footer className="market-listing-footer">
      <div className="market-listing-price"><small>{I18N.t("MKT_PRICE")}</small><strong>{fmt(l.price)} <TokenIcon s={19}/></strong></div>
      {own ? <span className="market-listing-own">{I18N.t("MKT_BROWSE_OWN")}</span> : <button type="button" className="btn btn-elec market-listing-buy" onClick={() => onBuy(l)}>{I18N.t("MKT_BUY")}</button>}
    </footer>
  </article>;
}

function MarketBrowse({ kind }) {
  const { g, actions, toast, atelierPreview } = useFA();
  const [fType, setFType] = useState("");
  const [fRarity, setFRarity] = useState("");
  const [confirm, setConfirm] = useState(null); // listing en attente de confirmation
  const [busy, setBusy] = useState(false);
  const core = kind === "core";
  // Garde locale par nature : si un serveur mélange les deux dans /listings,
  // l'autre volet ne fuit pas ici. filterListings matche type OU core_id.
  const listings = MKT.filterListings((g.market && g.market.listings) || [], { type: fType || null, rarity: fRarity || null })
    .filter((l) => isKind(kind, l.item));

  const filtered = !!(fType || fRarity);
  const status = g.market?.item_type === kind ? g.market.status : atelierPreview ? "unavailable" : "loading";
  function openCatalogue() {
    const heading = document.getElementById("market-catalogue");
    heading?.focus();
  }

  async function doBuy() {
    if (!confirm || busy) return;
    setBusy(true);
    const j = await actions.marketBuy(confirm.id);
    setBusy(false);
    setConfirm(null);
    if (j && j.status === "ok") toast(I18N.t(core ? "MKT_BOUGHT_OK_CORE" : "MKT_BOUGHT_OK"), "good");
    else if (j && j.status === "insufficient_balance") toast(I18N.t("INSUFFICIENT", (g.liquid || 0) + (g.locked || 0), confirm.price), "bad");
    else toast(mktErrMsg(j), "bad");
  }

  return (
    <div className="market-browse">
      <div className="market-filters">
        <label><span>{I18N.t("DA_CATEGORY")}</span><select className="field" aria-label={I18N.t("DA_CATEGORY")} value={fType} onChange={(e) => setFType(e.target.value)}>
          <option value="">{I18N.t("MKT_ALL_TYPES")}</option>
          {core
            ? Object.keys(D.CORES).map((k) => <option key={k} value={k}>{I18N.t("CORE_" + k.toUpperCase())}</option>)
            : Object.keys(D.RELICS).map((k) => <option key={k} value={k}>{I18N.t("RELIC_" + k.toUpperCase())}</option>)}
        </select></label>
        <label><span>{I18N.t("DA_RARITY")}</span><select className="field" aria-label={I18N.t("DA_RARITY")} value={fRarity} onChange={(e) => setFRarity(e.target.value)}>
          <option value="">{I18N.t("MKT_ALL_RARITIES")}</option>
          {["Common", "Rare", "Epic", "Legendary"].map((r) => <option key={r} value={r}>{rarityLabel(r)}</option>)}
        </select></label>
      </div>
      {status==="ready" && listings.length>0 && <div className="market-offer-status">
        <strong role="status">{I18N.t(listings.length===1?"MKT_BROWSE_COUNT_ONE":"MKT_BROWSE_COUNT",listings.length)}</strong>
        {filtered && <button className="btn sm" type="button" onClick={()=>{setFType("");setFRarity("");}}>{I18N.t("MKT_FILTER_RESET")}</button>}
      </div>}
      {listings.length === 0 && <div className="market-offers-empty">
        <svg aria-hidden="true" width="30" height="30" viewBox="0 0 32 32" fill="none">
          <path d="M16 3 29 10v12L16 29 3 22V10L16 3Zm0 14L3 10m13 7 13-7M16 17v12M9.5 6.5l13 7" stroke="currentColor" strokeWidth="1.3"/>
        </svg>
        <span role="status">{I18N.t(status==="loading" ? "MKT_OFFERS_LOADING" : status==="unavailable" ? "MKT_OFFERS_UNAVAILABLE" :
          filtered ? "MKT_BROWSE_FILTER_EMPTY" : core ? "MKT_EMPTY_CORE" : "MKT_EMPTY")}</span>
        {status==="ready" && filtered ? <button type="button" onClick={()=>{setFType("");setFRarity("");}}>{I18N.t("MKT_FILTER_RESET")}</button> :
          status!=="loading" && <button type="button" onClick={openCatalogue}>{I18N.t("MKT_CATALOGUE_LINK")} <span aria-hidden="true">↓</span></button>}
      </div>}
      {listings.length>0 && <div className="market-offer-grid">{listings.map((l) =>
        <MarketListingCard key={l.id} l={l} own={l.seller === g.wallet} onBuy={setConfirm} />)}
      </div>}
      {confirm && (
        <Modal onClose={() => setConfirm(null)}>
          <div className="h2" style={{ fontSize: 14, marginBottom: 10, textAlign: "center" }}>{I18N.t("MKT_CONFIRM_TITLE")}</div>
          <div style={{ textAlign: "center", padding: 8 }}>
            <ItemIcon it={confirm.item} size={48} />
            <p className="mono"><FaText text={I18N.t(D.isCoreItem(confirm.item) ? "MKT_CONFIRM_TEXT_CORE" : "MKT_CONFIRM_TEXT", fmt(confirm.price))} /></p>
            <p className="muted mono"><FaText text={I18N.t("MKT_BALANCE_AFTER", fmt(Math.max(0, (g.liquid || 0) + (g.locked || 0) - confirm.price)))} /></p>
            <button className="btn btn-elec" disabled={busy} onClick={doBuy}>{I18N.t("MKT_BUY")}</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function MarketMine({ kind }) {
  const { g, actions, toast } = useFA();
  const [sel, setSel] = useState(null);   // id d'objet d'inventaire sélectionné
  const [price, setPrice] = useState("");
  const [busy, setBusy] = useState(false);
  const core = kind === "core";
  const raw = (g.market && g.market.mine) || { active: [], expired: [], history: [] };
  const mine = {
    active: (raw.active || []).filter((l) => l && isKind(kind, l.item)),
    expired: (raw.expired || []).filter((l) => l && isKind(kind, l.item)),
    history: (raw.history || []).filter((l) => l && isKind(kind, l.item)),
  };
  // `equipment` mêle reliques et cores : chaque volet ne vend que les siens.
  const inventory = (g.equipment || []).filter(core ? D.isCoreItem : D.isRelicItem);
  const equippedBy = new Map((g.roster || []).filter(Boolean)
    .map(c=>[core ? c.core_id : c.relic_id, c]).filter(([id])=>id));
  const types = new Map();
  for(const it of inventory){
    const type = (core ? it.core_id : it.type)+":"+it.rarity;
    types.set(type,(types.get(type)||0)+1);
  }
  const rarityStyle = it => ({"--sell-rarity":D.RARITY_COLORS[it.rarity] || "#acc7cc"});
  const selItem = inventory.find((it) => it.id === sel) || null;
  const p = Number(price);
  const fees = MKT.isValidPrice(p) ? MKT.listingFees(p) : null;

  async function doList() {
    if (!selItem || !fees || busy) return;
    setBusy(true);
    const j = await actions.marketList(selItem, p);
    setBusy(false);
    if (j && j.status === "ok") { toast(I18N.t(core ? "MKT_LISTED_OK_CORE" : "MKT_LISTED_OK"), "good"); setSel(null); setPrice(""); }
    else if (j && j.status === "insufficient_balance") toast(I18N.t("MKT_ERR_generic"), "bad");
    else toast(mktErrMsg(j), "bad");
  }

  async function doCancel(id) {
    if (busy) return;
    setBusy(true);
    const j = await actions.marketCancel(id);
    setBusy(false);
    if (j && j.status === "ok") toast(I18N.t(core ? "MKT_CANCELLED_OK_CORE" : "MKT_CANCELLED_OK"), "good");
    else toast(mktErrMsg(j), "bad");
  }

  function rows(list,reclaim){
    return list.map(l=><div key={l.id} className="market-sale-row" style={rarityStyle(l.item)}>
      <span className="market-sale-thumb"><ItemIcon it={l.item} size={38}/></span>
      <span className="market-sale-row-name"><strong>{itemLabel(l.item)}</strong><small>{rarityLabel(l.item.rarity)}</small></span>
      <span className="market-sale-value"><TokenIcon s={15}/> {fmt(l.price)}</span>
      <button type="button" className="btn sm" disabled={busy} onClick={()=>doCancel(l.id)}>{I18N.t(reclaim?"MKT_RECLAIM":"MKT_CANCEL")}</button>
    </div>);
  }
  return <div className="market-sell-desk">
    <section className="market-sell-bay" aria-labelledby="market-sell-title">
      <header className="market-sell-head">
        <div><span className="market-sell-caption">{I18N.t(core?"MKT_TAB_CORES":"MKT_TAB_RELICS")}</span>
          <h3 id="market-sell-title">{I18N.t("MKT_SELL_TITLE")}</h3></div>
        <span className="market-sell-count">{I18N.t("MKT_SELL_INVENTORY",inventory.length)}</span>
      </header>
      <div className="market-sell-layout">
        <div className="market-sell-collection">
          <h4 id="market-sell-inventory">{I18N.t(core?"MKT_SELECT_CORE":"MKT_SELECT_RELIC")}</h4>
          {inventory.length===0?<p className="market-sell-empty">{I18N.t("MKT_SELL_EMPTY_INVENTORY")}</p>:
            <div className="market-sell-grid" role="group" aria-labelledby="market-sell-inventory">
              {inventory.map(it=>{
                const carrier=equippedBy.get(it.id), type=(core?it.core_id:it.type)+":"+it.rarity;
                return <button type="button" key={it.id} className="market-sell-item" style={rarityStyle(it)}
                  aria-pressed={sel===it.id} disabled={busy} onClick={()=>setSel(it.id)}>
                  <span className="market-sale-thumb"><ItemIcon it={it} size={46}/></span>
                  <span className="market-sale-row-name"><strong>{itemLabel(it)}</strong>
                    <small>{rarityLabel(it.rarity)}{types.get(type)>1?" · #"+String(it.id).slice(-6):""}</small>
                    {carrier&&<em>{I18N.t("FG_VAULT_ASSIGNED",D.displayName(carrier))}</em>}
                  </span>
                </button>;
              })}
            </div>}
        </div>
        <form className="market-sell-receipt" onSubmit={e=>{e.preventDefault();doList();}}>
          <span className="market-sell-caption">{I18N.t("MKT_SELL_SUMMARY")}</span>
          <div className="market-sale-selected" aria-live="polite">
            {selItem?<><span className="market-sale-thumb" style={rarityStyle(selItem)}><ItemIcon it={selItem} size={48}/></span>
              <span className="market-sale-row-name" style={rarityStyle(selItem)}><strong>{itemLabel(selItem)}</strong><small>{rarityLabel(selItem.rarity)}</small>
              {equippedBy.has(selItem.id)&&<em>{I18N.t("FG_VAULT_ASSIGNED",D.displayName(equippedBy.get(selItem.id)))}</em>}</span></>
              :<span>{I18N.t("MKT_SELL_NOT_SELECTED")}</span>}
          </div>
          <label className="market-sell-price"><span>{I18N.t("MKT_PRICE")} <small>FA</small></span>
            <input className="field" type="number" inputMode="numeric" min={MKT.MARKET_PRICE_MIN} max={MKT.MARKET_PRICE_MAX} step="1"
              placeholder={I18N.t("MKT_PRICE_INPUT")} value={price} disabled={busy} onChange={(e)=>setPrice(e.target.value)}/>
          </label>
          {fees&&<div className="market-sell-fees" aria-live="polite">
            <div><FaText text={I18N.t("MKT_FEE_PREVIEW",fmt(fees.listing_fee))} s={13}/></div>
            <div><FaText text={I18N.t("MKT_NET_PREVIEW",fmt(fees.net_seller))} s={13}/></div>
          </div>}
          <button type="submit" className="btn btn-elec market-sell-go" disabled={!selItem||!fees||busy}>{I18N.t("MKT_LIST_ACTION")}</button>
        </form>
      </div>
    </section>
    {/* Le serveur compte les annonces actives de toutes les familles. */}
    <section className="market-sale-records" aria-labelledby="market-sale-active">
      <h3 id="market-sale-active">{I18N.t("MKT_MY_ACTIVE",(raw.active||[]).length)}</h3>
      {mine.active.length?rows(mine.active,false):<p className="market-sell-empty">{I18N.t("MKT_SELL_EMPTY_ACTIVE")}</p>}
    </section>
    {mine.expired.length>0&&<section className="market-sale-records" aria-labelledby="market-sale-expired">
      <h3 id="market-sale-expired">{I18N.t("MKT_MY_EXPIRED")}</h3>{rows(mine.expired,true)}
    </section>}
    {mine.history.length>0&&<section className="market-sale-records" aria-labelledby="market-sale-history">
      <h3 id="market-sale-history">{I18N.t("MKT_HISTORY")}</h3>
      {mine.history.map(l=>{
        const sold=l.status==="sold";
        const net=sold?(l.net ?? l.price-Math.floor(l.price*0.05)):null;
        const when=l.closed_at?new Date(l.closed_at).toLocaleDateString():"";
        return <div key={l.id} className="market-sale-row market-sale-history" style={rarityStyle(l.item)}>
          <span className="market-sale-thumb"><ItemIcon it={l.item} size={35}/></span>
          <span className="market-sale-row-name"><strong>{itemLabel(l.item)}</strong><small>{rarityLabel(l.item.rarity)}</small>
            <em>{when}{sold&&(l.buyer_name||l.buyer)?" · "+I18N.t("MKT_BUYER_LINE",l.buyer_name||(String(l.buyer).slice(0,8)+"."+String(l.buyer).slice(-4))):""}</em></span>
          <span className="market-sale-value">{sold?<FaText text={I18N.t("MKT_SOLD_LINE",fmt(l.price),fmt(net))} s={12}/>:I18N.t("MKT_SELL_CANCELLED")}</span>
        </div>;
      })}
    </section>}
  </div>;
}

function Market() {
  const { g, actions } = useFA();
  const [tab, setTab] = useState("browse");
  const [kind, setKind] = useState("relic");   // relic | core — pilote listings ET rendu
  const pilot = window.FA_EQUIPMENT_PILOT === true;
  const collection = pilot && new URLSearchParams(location.search).get("collection") === "1";
  // Le browse recharge quand l'onglet de nature change : /market/listings porte
  // item_type=core côté cores (marketRefresh mémorise le volet pour les resync).
  useEffect(() => { if(!pilot) actions.marketRefresh(kind); }, [g.authToken, kind]);
  if(pilot) return <div className="account-market market-pilot">
    <section className="card account-offers">
      <h2 className="market-offers-title">{I18N.t("MKT_PILOT_TITLE")}</h2>
      <p>{I18N.t(collection?"MKT_COLLECTION_HINT":"MKT_PILOT_HINT")}</p>
      <div className="subtabs market-pilot-switch" role="group" aria-label={I18N.t("MKT_PILOT_TITLE")}>
        <button type="button" className={cx("subtab",kind==="relic"&&"on")} aria-pressed={kind==="relic"} onClick={()=>setKind("relic")}>{I18N.t(collection?"MKT_TAB_RELICS":"MKT_PILOT_CHIP")}</button>
        <button type="button" className={cx("subtab",kind==="core"&&"on")} aria-pressed={kind==="core"} onClick={()=>setKind("core")}>{I18N.t(collection?"MKT_TAB_CORES":"MKT_PILOT_SENTINEL")}</button>
      </div>
      <a className="market-pilot-back" href="/?test=1">{I18N.t("MKT_PILOT_EXIT")}</a>
    </section>
    <window.DesignModels kind={kind} pilot collection={collection}/>
  </div>;
  return (
    <div className="account-market"><section className="card account-offers market-catalogue-panel">
      <h2 className="market-offers-title">{I18N.t("DA_OFFERS")}</h2>
      <div className="market-controls">
        <div className="market-segments market-categories" role="group" aria-label={I18N.t("DA_CATEGORY")}>
          <button type="button" className="market-segment" aria-pressed={kind === "relic"} onClick={() => setKind("relic")}>
            <img className="market-segment-art" src={window.FA_ASSET_URL?.("assets/equipment-pilots/prism_matrix.webp") || "assets/equipment-pilots/prism_matrix.webp"} alt="" width="44" height="44" decoding="async" draggable="false" />
            <span>{I18N.t("MKT_TAB_RELICS")}</span>
          </button>
          <button type="button" className="market-segment" aria-pressed={kind === "core"} onClick={() => setKind("core")}>
            <img className="market-segment-art" src={window.FA_ASSET_URL?.("assets/equipment-pilots/guardian_core.webp") || "assets/equipment-pilots/guardian_core.webp"} alt="" width="44" height="44" decoding="async" draggable="false" />
            <span>{I18N.t("MKT_TAB_CORES")}</span>
          </button>
        </div>
        <div className="market-segments market-view-switch" role="group" aria-label={I18N.t("DA_OFFERS")}>
          <button type="button" className="market-segment" aria-pressed={tab === "browse"} onClick={() => setTab("browse")}>{I18N.t("MKT_TAB_BROWSE")}</button>
          <button type="button" className="market-segment" aria-pressed={tab === "mine"} onClick={() => setTab("mine")}>{I18N.t("MKT_TAB_MINE")}</button>
        </div>
      </div>
      {tab === "browse" ? <MarketBrowse key={kind} kind={kind} /> : <MarketMine key={kind} kind={kind} />}
    </section><window.DesignModels kind={kind}/></div>
  );
}

Object.assign(window, { Market });
