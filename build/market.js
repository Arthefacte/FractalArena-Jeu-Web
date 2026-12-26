/* Généré par tools/precompile.mjs depuis market.jsx — NE PAS ÉDITER. */
(function () {
/* ============================================================
   FRACTAL ARENA — Marché (hôtel des ventes reliques + cores)
   Onglet Reliques / Cores, puis deux volets : Parcourir (achat) /
   Mes ventes (lister, annuler, récupérer, historique). Resync du
   save après chaque mutation. Un listing porte item.type (relique)
   OU item.core_id (core) — mêmes helpers de tri que data.js.
   ============================================================ */
const {
  useState,
  useEffect
} = React;
const D = window.FA_DATA,
  I18N = window.FA_I18N;
const {
  useFA,
  cx,
  fmt,
  rarityLabel,
  TokenIcon,
  FaText,
  Modal,
  SectionHead,
  RelicIcon,
  CoreIcon
} = window;
const MKT = window.FA_MARKET;

// Message d'erreur : clé serveur connue → traduction dédiée, sinon générique.
// (Ne PAS faire I18N.t("MKT_ERR_" + e) || generic : une clé inconnue renvoie la clé brute, truthy.)
// E7 (audit D10, finding F1) : les sanctions de compte posées par sanctions.js
// (`trade_frozen` sur toute mutation du marché) et le 409 `listing_indisponible` d'un
// vendeur gelé n'étaient PAS dans cette liste : un joueur sanctionné lisait « erreur du
// Marché » alors que le serveur lui écrit un message précis. `account_frozen` et
// `withdraw_frozen` entrent par la même porte (un refus de retrait croisé depuis l'écran).
const MKT_ERR_KEYS = ["deja_vendu", "listing_expire", "auto_achat_interdit", "limite_listings", "prix_invalide", "trade_frozen", "listing_indisponible", "account_frozen", "withdraw_frozen"];
function mktErrMsg(j) {
  const e = j && j.error;
  return MKT_ERR_KEYS.indexOf(e) >= 0 ? I18N.t("MKT_ERR_" + e) : I18N.t("MKT_ERR_generic");
}

// Rendu d'un objet de listing/inventaire, relique OU core — jamais
// RELIC_<type> sur un core (type est undefined, la clé brute s'afficherait).
function ItemIcon({
  it,
  size
}) {
  return D.isCoreItem(it) ? /*#__PURE__*/React.createElement(CoreIcon, {
    type: it.core_id,
    rarity: it.rarity,
    size: size
  }) : /*#__PURE__*/React.createElement(RelicIcon, {
    type: it.type,
    rarity: it.rarity,
    size: size
  });
}
function itemLabel(it) {
  return D.isCoreItem(it) ? I18N.t("CORE_" + it.core_id.toUpperCase()) : I18N.t("RELIC_" + String(it.type || "").toUpperCase());
}
// Le volet courant ne montre QUE ses objets : /market/mine renvoie les deux.
function isKind(kind, it) {
  return kind === "core" ? D.isCoreItem(it) : D.isRelicItem(it);
}
function MarketListingCard({
  l,
  onBuy,
  own
}) {
  const it = l.item;
  const core = D.isCoreItem(it);
  const art = core ? window.FA_CORE_ASSETS?.thumb(it.core_id) : window.FA_RELIC_ASSETS?.thumb(it.type);
  const seller = String(l.seller || "");
  const shortSeller = seller.length > 14 ? seller.slice(0, 8) + "…" + seller.slice(-4) : seller;
  return /*#__PURE__*/React.createElement("article", {
    className: "market-listing",
    "data-own": own,
    style: {
      "--offer-tint": D.RARITY_COLORS[it.rarity] || "#bfced4"
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "market-listing-art",
    "aria-hidden": "true"
  }, art ? /*#__PURE__*/React.createElement("img", {
    src: art,
    alt: "",
    width: "96",
    height: "96",
    loading: "lazy",
    decoding: "async",
    draggable: "false"
  }) : /*#__PURE__*/React.createElement(ItemIcon, {
    it: it,
    size: 86
  })), /*#__PURE__*/React.createElement("div", {
    className: "market-listing-info"
  }, /*#__PURE__*/React.createElement("span", {
    className: "market-listing-rarity"
  }, /*#__PURE__*/React.createElement("i", {
    "aria-hidden": "true"
  }), rarityLabel(it.rarity)), /*#__PURE__*/React.createElement("h3", null, itemLabel(it)), /*#__PURE__*/React.createElement("div", {
    className: "market-listing-seller"
  }, I18N.t("MKT_SELLER"), " ", /*#__PURE__*/React.createElement("bdi", {
    title: seller || undefined
  }, shortSeller || "—"))), /*#__PURE__*/React.createElement("footer", {
    className: "market-listing-footer"
  }, /*#__PURE__*/React.createElement("div", {
    className: "market-listing-price"
  }, /*#__PURE__*/React.createElement("small", null, I18N.t("MKT_PRICE")), /*#__PURE__*/React.createElement("strong", null, fmt(l.price), " ", /*#__PURE__*/React.createElement(TokenIcon, {
    s: 19
  }))), own ? /*#__PURE__*/React.createElement("span", {
    className: "market-listing-own"
  }, I18N.t("MKT_BROWSE_OWN")) : /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn btn-elec market-listing-buy",
    onClick: () => onBuy(l)
  }, I18N.t("MKT_BUY"))));
}
function MarketBrowse({
  kind
}) {
  const {
    g,
    actions,
    toast,
    atelierPreview
  } = useFA();
  const [fType, setFType] = useState("");
  const [fRarity, setFRarity] = useState("");
  const [confirm, setConfirm] = useState(null); // listing en attente de confirmation
  const [busy, setBusy] = useState(false);
  const core = kind === "core";
  // Garde locale par nature : si un serveur mélange les deux dans /listings,
  // l'autre volet ne fuit pas ici. filterListings matche type OU core_id.
  const listings = MKT.filterListings(g.market && g.market.listings || [], {
    type: fType || null,
    rarity: fRarity || null
  }).filter(l => isKind(kind, l.item));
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
    if (j && j.status === "ok") toast(I18N.t(core ? "MKT_BOUGHT_OK_CORE" : "MKT_BOUGHT_OK"), "good");else if (j && j.status === "insufficient_balance") toast(I18N.t("INSUFFICIENT", (g.liquid || 0) + (g.locked || 0), confirm.price), "bad");else toast(mktErrMsg(j), "bad");
  }
  return /*#__PURE__*/React.createElement("div", {
    className: "market-browse"
  }, /*#__PURE__*/React.createElement("div", {
    className: "market-filters"
  }, /*#__PURE__*/React.createElement("label", null, /*#__PURE__*/React.createElement("span", null, I18N.t("DA_CATEGORY")), /*#__PURE__*/React.createElement("select", {
    className: "field",
    "aria-label": I18N.t("DA_CATEGORY"),
    value: fType,
    onChange: e => setFType(e.target.value)
  }, /*#__PURE__*/React.createElement("option", {
    value: ""
  }, I18N.t("MKT_ALL_TYPES")), core ? Object.keys(D.CORES).map(k => /*#__PURE__*/React.createElement("option", {
    key: k,
    value: k
  }, I18N.t("CORE_" + k.toUpperCase()))) : Object.keys(D.RELICS).map(k => /*#__PURE__*/React.createElement("option", {
    key: k,
    value: k
  }, I18N.t("RELIC_" + k.toUpperCase()))))), /*#__PURE__*/React.createElement("label", null, /*#__PURE__*/React.createElement("span", null, I18N.t("DA_RARITY")), /*#__PURE__*/React.createElement("select", {
    className: "field",
    "aria-label": I18N.t("DA_RARITY"),
    value: fRarity,
    onChange: e => setFRarity(e.target.value)
  }, /*#__PURE__*/React.createElement("option", {
    value: ""
  }, I18N.t("MKT_ALL_RARITIES")), ["Common", "Rare", "Epic", "Legendary"].map(r => /*#__PURE__*/React.createElement("option", {
    key: r,
    value: r
  }, rarityLabel(r)))))), status === "ready" && listings.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "market-offer-status"
  }, /*#__PURE__*/React.createElement("strong", {
    role: "status"
  }, I18N.t(listings.length === 1 ? "MKT_BROWSE_COUNT_ONE" : "MKT_BROWSE_COUNT", listings.length)), filtered && /*#__PURE__*/React.createElement("button", {
    className: "btn sm",
    type: "button",
    onClick: () => {
      setFType("");
      setFRarity("");
    }
  }, I18N.t("MKT_FILTER_RESET"))), listings.length === 0 && /*#__PURE__*/React.createElement("div", {
    className: "market-offers-empty"
  }, /*#__PURE__*/React.createElement("svg", {
    "aria-hidden": "true",
    width: "30",
    height: "30",
    viewBox: "0 0 32 32",
    fill: "none"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M16 3 29 10v12L16 29 3 22V10L16 3Zm0 14L3 10m13 7 13-7M16 17v12M9.5 6.5l13 7",
    stroke: "currentColor",
    strokeWidth: "1.3"
  })), /*#__PURE__*/React.createElement("span", {
    role: "status"
  }, I18N.t(status === "loading" ? "MKT_OFFERS_LOADING" : status === "unavailable" ? "MKT_OFFERS_UNAVAILABLE" : filtered ? "MKT_BROWSE_FILTER_EMPTY" : core ? "MKT_EMPTY_CORE" : "MKT_EMPTY")), status === "ready" && filtered ? /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => {
      setFType("");
      setFRarity("");
    }
  }, I18N.t("MKT_FILTER_RESET")) : status !== "loading" && /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: openCatalogue
  }, I18N.t("MKT_CATALOGUE_LINK"), " ", /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }, "\u2193"))), listings.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "market-offer-grid"
  }, listings.map(l => /*#__PURE__*/React.createElement(MarketListingCard, {
    key: l.id,
    l: l,
    own: l.seller === g.wallet,
    onBuy: setConfirm
  }))), confirm && /*#__PURE__*/React.createElement(Modal, {
    onClose: () => setConfirm(null)
  }, /*#__PURE__*/React.createElement("div", {
    className: "h2",
    style: {
      fontSize: 14,
      marginBottom: 10,
      textAlign: "center"
    }
  }, I18N.t("MKT_CONFIRM_TITLE")), /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: "center",
      padding: 8
    }
  }, /*#__PURE__*/React.createElement(ItemIcon, {
    it: confirm.item,
    size: 48
  }), /*#__PURE__*/React.createElement("p", {
    className: "mono"
  }, /*#__PURE__*/React.createElement(FaText, {
    text: I18N.t(D.isCoreItem(confirm.item) ? "MKT_CONFIRM_TEXT_CORE" : "MKT_CONFIRM_TEXT", fmt(confirm.price))
  })), /*#__PURE__*/React.createElement("p", {
    className: "muted mono"
  }, /*#__PURE__*/React.createElement(FaText, {
    text: I18N.t("MKT_BALANCE_AFTER", fmt(Math.max(0, (g.liquid || 0) + (g.locked || 0) - confirm.price)))
  })), /*#__PURE__*/React.createElement("button", {
    className: "btn btn-elec",
    disabled: busy,
    onClick: doBuy
  }, I18N.t("MKT_BUY")))));
}
function MarketMine({
  kind
}) {
  const {
    g,
    actions,
    toast
  } = useFA();
  const [sel, setSel] = useState(null); // id d'objet d'inventaire sélectionné
  const [price, setPrice] = useState("");
  const [busy, setBusy] = useState(false);
  const core = kind === "core";
  const raw = g.market && g.market.mine || {
    active: [],
    expired: [],
    history: []
  };
  const mine = {
    active: (raw.active || []).filter(l => l && isKind(kind, l.item)),
    expired: (raw.expired || []).filter(l => l && isKind(kind, l.item)),
    history: (raw.history || []).filter(l => l && isKind(kind, l.item))
  };
  // `equipment` mêle reliques et cores : chaque volet ne vend que les siens.
  const inventory = (g.equipment || []).filter(core ? D.isCoreItem : D.isRelicItem);
  const equippedBy = new Map((g.roster || []).filter(Boolean).map(c => [core ? c.core_id : c.relic_id, c]).filter(([id]) => id));
  const types = new Map();
  for (const it of inventory) {
    const type = (core ? it.core_id : it.type) + ":" + it.rarity;
    types.set(type, (types.get(type) || 0) + 1);
  }
  const rarityStyle = it => ({
    "--sell-rarity": D.RARITY_COLORS[it.rarity] || "#acc7cc"
  });
  const selItem = inventory.find(it => it.id === sel) || null;
  const p = Number(price);
  const fees = MKT.isValidPrice(p) ? MKT.listingFees(p) : null;
  async function doList() {
    if (!selItem || !fees || busy) return;
    setBusy(true);
    const j = await actions.marketList(selItem, p);
    setBusy(false);
    if (j && j.status === "ok") {
      toast(I18N.t(core ? "MKT_LISTED_OK_CORE" : "MKT_LISTED_OK"), "good");
      setSel(null);
      setPrice("");
    } else if (j && j.status === "insufficient_balance") toast(I18N.t("MKT_ERR_generic"), "bad");else toast(mktErrMsg(j), "bad");
  }
  async function doCancel(id) {
    if (busy) return;
    setBusy(true);
    const j = await actions.marketCancel(id);
    setBusy(false);
    if (j && j.status === "ok") toast(I18N.t(core ? "MKT_CANCELLED_OK_CORE" : "MKT_CANCELLED_OK"), "good");else toast(mktErrMsg(j), "bad");
  }
  function rows(list, reclaim) {
    return list.map(l => /*#__PURE__*/React.createElement("div", {
      key: l.id,
      className: "market-sale-row",
      style: rarityStyle(l.item)
    }, /*#__PURE__*/React.createElement("span", {
      className: "market-sale-thumb"
    }, /*#__PURE__*/React.createElement(ItemIcon, {
      it: l.item,
      size: 38
    })), /*#__PURE__*/React.createElement("span", {
      className: "market-sale-row-name"
    }, /*#__PURE__*/React.createElement("strong", null, itemLabel(l.item)), /*#__PURE__*/React.createElement("small", null, rarityLabel(l.item.rarity))), /*#__PURE__*/React.createElement("span", {
      className: "market-sale-value"
    }, /*#__PURE__*/React.createElement(TokenIcon, {
      s: 15
    }), " ", fmt(l.price)), /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "btn sm",
      disabled: busy,
      onClick: () => doCancel(l.id)
    }, I18N.t(reclaim ? "MKT_RECLAIM" : "MKT_CANCEL"))));
  }
  return /*#__PURE__*/React.createElement("div", {
    className: "market-sell-desk"
  }, /*#__PURE__*/React.createElement("section", {
    className: "market-sell-bay",
    "aria-labelledby": "market-sell-title"
  }, /*#__PURE__*/React.createElement("header", {
    className: "market-sell-head"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
    className: "market-sell-caption"
  }, I18N.t(core ? "MKT_TAB_CORES" : "MKT_TAB_RELICS")), /*#__PURE__*/React.createElement("h3", {
    id: "market-sell-title"
  }, I18N.t("MKT_SELL_TITLE"))), /*#__PURE__*/React.createElement("span", {
    className: "market-sell-count"
  }, I18N.t("MKT_SELL_INVENTORY", inventory.length))), /*#__PURE__*/React.createElement("div", {
    className: "market-sell-layout"
  }, /*#__PURE__*/React.createElement("div", {
    className: "market-sell-collection"
  }, /*#__PURE__*/React.createElement("h4", {
    id: "market-sell-inventory"
  }, I18N.t(core ? "MKT_SELECT_CORE" : "MKT_SELECT_RELIC")), inventory.length === 0 ? /*#__PURE__*/React.createElement("p", {
    className: "market-sell-empty"
  }, I18N.t("MKT_SELL_EMPTY_INVENTORY")) : /*#__PURE__*/React.createElement("div", {
    className: "market-sell-grid",
    role: "group",
    "aria-labelledby": "market-sell-inventory"
  }, inventory.map(it => {
    const carrier = equippedBy.get(it.id),
      type = (core ? it.core_id : it.type) + ":" + it.rarity;
    return /*#__PURE__*/React.createElement("button", {
      type: "button",
      key: it.id,
      className: "market-sell-item",
      style: rarityStyle(it),
      "aria-pressed": sel === it.id,
      disabled: busy,
      onClick: () => setSel(it.id)
    }, /*#__PURE__*/React.createElement("span", {
      className: "market-sale-thumb"
    }, /*#__PURE__*/React.createElement(ItemIcon, {
      it: it,
      size: 46
    })), /*#__PURE__*/React.createElement("span", {
      className: "market-sale-row-name"
    }, /*#__PURE__*/React.createElement("strong", null, itemLabel(it)), /*#__PURE__*/React.createElement("small", null, rarityLabel(it.rarity), types.get(type) > 1 ? " · #" + String(it.id).slice(-6) : ""), carrier && /*#__PURE__*/React.createElement("em", null, I18N.t("FG_VAULT_ASSIGNED", D.displayName(carrier)))));
  }))), /*#__PURE__*/React.createElement("form", {
    className: "market-sell-receipt",
    onSubmit: e => {
      e.preventDefault();
      doList();
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "market-sell-caption"
  }, I18N.t("MKT_SELL_SUMMARY")), /*#__PURE__*/React.createElement("div", {
    className: "market-sale-selected",
    "aria-live": "polite"
  }, selItem ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("span", {
    className: "market-sale-thumb",
    style: rarityStyle(selItem)
  }, /*#__PURE__*/React.createElement(ItemIcon, {
    it: selItem,
    size: 48
  })), /*#__PURE__*/React.createElement("span", {
    className: "market-sale-row-name",
    style: rarityStyle(selItem)
  }, /*#__PURE__*/React.createElement("strong", null, itemLabel(selItem)), /*#__PURE__*/React.createElement("small", null, rarityLabel(selItem.rarity)), equippedBy.has(selItem.id) && /*#__PURE__*/React.createElement("em", null, I18N.t("FG_VAULT_ASSIGNED", D.displayName(equippedBy.get(selItem.id)))))) : /*#__PURE__*/React.createElement("span", null, I18N.t("MKT_SELL_NOT_SELECTED"))), /*#__PURE__*/React.createElement("label", {
    className: "market-sell-price"
  }, /*#__PURE__*/React.createElement("span", null, I18N.t("MKT_PRICE"), " ", /*#__PURE__*/React.createElement("small", null, "FA")), /*#__PURE__*/React.createElement("input", {
    className: "field",
    type: "number",
    inputMode: "numeric",
    min: MKT.MARKET_PRICE_MIN,
    max: MKT.MARKET_PRICE_MAX,
    step: "1",
    placeholder: I18N.t("MKT_PRICE_INPUT"),
    value: price,
    disabled: busy,
    onChange: e => setPrice(e.target.value)
  })), fees && /*#__PURE__*/React.createElement("div", {
    className: "market-sell-fees",
    "aria-live": "polite"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement(FaText, {
    text: I18N.t("MKT_FEE_PREVIEW", fmt(fees.listing_fee)),
    s: 13
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement(FaText, {
    text: I18N.t("MKT_NET_PREVIEW", fmt(fees.net_seller)),
    s: 13
  }))), /*#__PURE__*/React.createElement("button", {
    type: "submit",
    className: "btn btn-elec market-sell-go",
    disabled: !selItem || !fees || busy
  }, I18N.t("MKT_LIST_ACTION"))))), /*#__PURE__*/React.createElement("section", {
    className: "market-sale-records",
    "aria-labelledby": "market-sale-active"
  }, /*#__PURE__*/React.createElement("h3", {
    id: "market-sale-active"
  }, I18N.t("MKT_MY_ACTIVE", (raw.active || []).length)), mine.active.length ? rows(mine.active, false) : /*#__PURE__*/React.createElement("p", {
    className: "market-sell-empty"
  }, I18N.t("MKT_SELL_EMPTY_ACTIVE"))), mine.expired.length > 0 && /*#__PURE__*/React.createElement("section", {
    className: "market-sale-records",
    "aria-labelledby": "market-sale-expired"
  }, /*#__PURE__*/React.createElement("h3", {
    id: "market-sale-expired"
  }, I18N.t("MKT_MY_EXPIRED")), rows(mine.expired, true)), mine.history.length > 0 && /*#__PURE__*/React.createElement("section", {
    className: "market-sale-records",
    "aria-labelledby": "market-sale-history"
  }, /*#__PURE__*/React.createElement("h3", {
    id: "market-sale-history"
  }, I18N.t("MKT_HISTORY")), mine.history.map(l => {
    const sold = l.status === "sold";
    const net = sold ? l.net ?? l.price - Math.floor(l.price * 0.05) : null;
    const when = l.closed_at ? new Date(l.closed_at).toLocaleDateString() : "";
    return /*#__PURE__*/React.createElement("div", {
      key: l.id,
      className: "market-sale-row market-sale-history",
      style: rarityStyle(l.item)
    }, /*#__PURE__*/React.createElement("span", {
      className: "market-sale-thumb"
    }, /*#__PURE__*/React.createElement(ItemIcon, {
      it: l.item,
      size: 35
    })), /*#__PURE__*/React.createElement("span", {
      className: "market-sale-row-name"
    }, /*#__PURE__*/React.createElement("strong", null, itemLabel(l.item)), /*#__PURE__*/React.createElement("small", null, rarityLabel(l.item.rarity)), /*#__PURE__*/React.createElement("em", null, when, sold && (l.buyer_name || l.buyer) ? " · " + I18N.t("MKT_BUYER_LINE", l.buyer_name || String(l.buyer).slice(0, 8) + "." + String(l.buyer).slice(-4)) : "")), /*#__PURE__*/React.createElement("span", {
      className: "market-sale-value"
    }, sold ? /*#__PURE__*/React.createElement(FaText, {
      text: I18N.t("MKT_SOLD_LINE", fmt(l.price), fmt(net)),
      s: 12
    }) : I18N.t("MKT_SELL_CANCELLED")));
  })));
}
function Market() {
  const {
    g,
    actions
  } = useFA();
  const [tab, setTab] = useState("browse");
  const [kind, setKind] = useState("relic"); // relic | core — pilote listings ET rendu
  const pilot = window.FA_EQUIPMENT_PILOT === true;
  const collection = pilot && new URLSearchParams(location.search).get("collection") === "1";
  // Le browse recharge quand l'onglet de nature change : /market/listings porte
  // item_type=core côté cores (marketRefresh mémorise le volet pour les resync).
  useEffect(() => {
    if (!pilot) actions.marketRefresh(kind);
  }, [g.authToken, kind]);
  if (pilot) return /*#__PURE__*/React.createElement("div", {
    className: "account-market market-pilot"
  }, /*#__PURE__*/React.createElement("section", {
    className: "card account-offers"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "market-offers-title"
  }, I18N.t("MKT_PILOT_TITLE")), /*#__PURE__*/React.createElement("p", null, I18N.t(collection ? "MKT_COLLECTION_HINT" : "MKT_PILOT_HINT")), /*#__PURE__*/React.createElement("div", {
    className: "subtabs market-pilot-switch",
    role: "group",
    "aria-label": I18N.t("MKT_PILOT_TITLE")
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: cx("subtab", kind === "relic" && "on"),
    "aria-pressed": kind === "relic",
    onClick: () => setKind("relic")
  }, I18N.t(collection ? "MKT_TAB_RELICS" : "MKT_PILOT_CHIP")), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: cx("subtab", kind === "core" && "on"),
    "aria-pressed": kind === "core",
    onClick: () => setKind("core")
  }, I18N.t(collection ? "MKT_TAB_CORES" : "MKT_PILOT_SENTINEL"))), /*#__PURE__*/React.createElement("a", {
    className: "market-pilot-back",
    href: "/?test=1"
  }, I18N.t("MKT_PILOT_EXIT"))), /*#__PURE__*/React.createElement(window.DesignModels, {
    kind: kind,
    pilot: true,
    collection: collection
  }));
  return /*#__PURE__*/React.createElement("div", {
    className: "account-market"
  }, /*#__PURE__*/React.createElement("section", {
    className: "card account-offers market-catalogue-panel"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "market-offers-title"
  }, I18N.t("DA_OFFERS")), /*#__PURE__*/React.createElement("div", {
    className: "market-controls"
  }, /*#__PURE__*/React.createElement("div", {
    className: "market-segments market-categories",
    role: "group",
    "aria-label": I18N.t("DA_CATEGORY")
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "market-segment",
    "aria-pressed": kind === "relic",
    onClick: () => setKind("relic")
  }, /*#__PURE__*/React.createElement("img", {
    className: "market-segment-art",
    src: window.FA_ASSET_URL?.("assets/equipment-pilots/prism_matrix.webp") || "assets/equipment-pilots/prism_matrix.webp",
    alt: "",
    width: "44",
    height: "44",
    decoding: "async",
    draggable: "false"
  }), /*#__PURE__*/React.createElement("span", null, I18N.t("MKT_TAB_RELICS"))), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "market-segment",
    "aria-pressed": kind === "core",
    onClick: () => setKind("core")
  }, /*#__PURE__*/React.createElement("img", {
    className: "market-segment-art",
    src: window.FA_ASSET_URL?.("assets/equipment-pilots/guardian_core.webp") || "assets/equipment-pilots/guardian_core.webp",
    alt: "",
    width: "44",
    height: "44",
    decoding: "async",
    draggable: "false"
  }), /*#__PURE__*/React.createElement("span", null, I18N.t("MKT_TAB_CORES")))), /*#__PURE__*/React.createElement("div", {
    className: "market-segments market-view-switch",
    role: "group",
    "aria-label": I18N.t("DA_OFFERS")
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "market-segment",
    "aria-pressed": tab === "browse",
    onClick: () => setTab("browse")
  }, I18N.t("MKT_TAB_BROWSE")), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "market-segment",
    "aria-pressed": tab === "mine",
    onClick: () => setTab("mine")
  }, I18N.t("MKT_TAB_MINE")))), tab === "browse" ? /*#__PURE__*/React.createElement(MarketBrowse, {
    key: kind,
    kind: kind
  }) : /*#__PURE__*/React.createElement(MarketMine, {
    key: kind,
    kind: kind
  })), /*#__PURE__*/React.createElement(window.DesignModels, {
    kind: kind
  }));
}
Object.assign(window, {
  Market
});
})();
