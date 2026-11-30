/* Généré par tools/precompile.mjs depuis link.jsx — NE PAS ÉDITER. */
(function () {
/* Totem: display-only progression from the account plus the public tier rules. */
const I18N = window.FA_I18N;
const {
  useFA
} = window;
function Link() {
  const {
    g,
    actions
  } = useFA();
  const TU = window.FA_TOTEM_UI;
  const t = g.totem;
  const tier = t?.tier ?? 0;
  const dormant = tier <= 0;
  const revealed = TU.isAwakened(t);
  const loc = {
    FR: "fr-FR",
    EN: "en",
    ZH: "zh-CN"
  }[I18N.getLang()] || "fr-FR";
  const num = n => Number.isFinite(n) ? new Intl.NumberFormat(loc).format(n) : "—";
  const part = (kind, key, value, target) => {
    const known = Number.isFinite(value) && Number.isFinite(target);
    const done = known && value >= target;
    return /*#__PURE__*/React.createElement("div", {
      className: "totem-condition",
      "data-kind": kind,
      "data-done": done
    }, /*#__PURE__*/React.createElement("span", null, I18N.t(known ? "LINK_TRACK_" + kind.toUpperCase() : key, num(target))), known && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("strong", {
      className: "totem-condition-count"
    }, num(value), " ", /*#__PURE__*/React.createElement("span", null, "/ ", num(target)), done && /*#__PURE__*/React.createElement("span", {
      "aria-hidden": "true"
    }, " \u2713")), /*#__PURE__*/React.createElement("span", {
      className: "totem-condition-track",
      "aria-hidden": "true"
    }, /*#__PURE__*/React.createElement("i", {
      style: {
        width: Math.max(0, Math.min(100, value / target * 100)) + "%"
      }
    }))));
  };
  const op = key => /*#__PURE__*/React.createElement("b", {
    className: "totem-operator"
  }, I18N.t(key));
  const aura = t?.aura,
    same = Math.round((aura?.ampSameType || 0) * 100),
    global = Math.round((aura?.globalBuff || 0) * 100);
  return /*#__PURE__*/React.createElement("section", {
    className: "container link-screen totem-dossier"
  }, /*#__PURE__*/React.createElement("header", {
    className: "totem-hero",
    "data-dormant": dormant
  }, /*#__PURE__*/React.createElement("div", {
    className: "totem-portrait",
    "data-revealed": revealed
  }, /*#__PURE__*/React.createElement("img", {
    key: revealed ? t.type : "sealed",
    alt: "",
    src: TU.totemArt(t)
  })), /*#__PURE__*/React.createElement("div", {
    className: "totem-hero-copy"
  }, /*#__PURE__*/React.createElement("span", {
    className: "totem-eyebrow"
  }, I18N.t("LINK_CAPTAIN")), /*#__PURE__*/React.createElement("h2", null, I18N.t("LINK_TITLE")), /*#__PURE__*/React.createElement("div", {
    className: "totem-status"
  }, /*#__PURE__*/React.createElement("span", null, revealed ? window.FA_DATA.TYPE_LABEL[t.type] || t.type : I18N.t("LINK_TOTEM_CONCEALED")), t && /*#__PURE__*/React.createElement("strong", null, I18N.t("LINK_TIER"), " ", tier, " \xB7 ", TU.tierName(tier))), /*#__PURE__*/React.createElement("div", {
    className: "totem-aura"
  }, /*#__PURE__*/React.createElement("b", null, I18N.t("LINK_AURA")), !global && !same ? /*#__PURE__*/React.createElement("span", null, I18N.t("LINK_AURA_NONE")) : /*#__PURE__*/React.createElement(React.Fragment, null, global > 0 && /*#__PURE__*/React.createElement("span", null, I18N.t("LINK_AURA_TEAM", global)), same > 0 && /*#__PURE__*/React.createElement("span", null, I18N.t("LINK_AURA_MATCH", same)))))), /*#__PURE__*/React.createElement("section", {
    className: "totem-awaken",
    "data-awake": tier >= 1,
    "aria-labelledby": "totem-awaken-title"
  }, /*#__PURE__*/React.createElement("div", {
    className: "totem-pane-heading"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "totem-eyebrow"
  }, I18N.t("LINK_TIER"), " 1"), /*#__PURE__*/React.createElement("h3", {
    id: "totem-awaken-title"
  }, I18N.t("LINK_AWAKEN_TITLE"))), /*#__PURE__*/React.createElement("span", null, I18N.t(!t ? "LINK_AWAKEN_UNAVAILABLE" : tier >= 1 ? "LINK_AWAKEN_ACTIVE" : "LINK_AWAKEN_DORMANT"))), /*#__PURE__*/React.createElement("div", {
    className: "totem-awaken-threshold"
  }, /*#__PURE__*/React.createElement("img", {
    className: "totem-awaken-logo",
    src: "assets/TOKEN.png",
    alt: "",
    width: "128",
    height: "128"
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
    className: "totem-awaken-kicker"
  }, I18N.t("LINK_AWAKEN_MINIMUM")), /*#__PURE__*/React.createElement("div", {
    className: "totem-awaken-value"
  }, /*#__PURE__*/React.createElement("strong", null, num(TU.AWAKEN_MIN_FA)), /*#__PURE__*/React.createElement("span", null, "$FRACTALARENA")), /*#__PURE__*/React.createElement("div", {
    className: "totem-awaken-chain"
  }, "Fractal Bitcoin"))), /*#__PURE__*/React.createElement("dl", {
    className: "totem-awaken-facts"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("dt", null, I18N.t("LINK_AWAKEN_WALLET")), /*#__PURE__*/React.createElement("dd", null, I18N.t("LINK_AWAKEN_WALLET_DESC"))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("dt", null, I18N.t("LINK_AWAKEN_CHECK")), /*#__PURE__*/React.createElement("dd", null, I18N.t("LINK_AWAKEN_CHECK_DESC")))), /*#__PURE__*/React.createElement("details", {
    className: "totem-awaken-details"
  }, /*#__PURE__*/React.createElement("summary", null, I18N.t("LINK_AWAKEN_LOYALTY")), /*#__PURE__*/React.createElement("p", null, I18N.t("LINK_LOYALTY_RULE")))), t && /*#__PURE__*/React.createElement("div", {
    className: "totem-snapshot"
  }, /*#__PURE__*/React.createElement("span", null, I18N.t("LINK_LOYALTY", t.loyaltyDays)), /*#__PURE__*/React.createElement("span", null, I18N.t("LINK_WORLDS", t.worldsCompleted)), /*#__PURE__*/React.createElement("span", null, I18N.t("LINK_WINS", t.paidWins))), /*#__PURE__*/React.createElement("section", {
    className: "totem-roadmap",
    "aria-labelledby": "totem-roadmap-title"
  }, /*#__PURE__*/React.createElement("div", {
    className: "totem-pane-heading"
  }, /*#__PURE__*/React.createElement("h3", {
    id: "totem-roadmap-title"
  }, I18N.t("LINK_PROG_TITLE"))), /*#__PURE__*/React.createElement("p", null, I18N.t("LINK_PATH_RULE")), /*#__PURE__*/React.createElement("ol", {
    className: "totem-path-list",
    role: "list"
  }, TU.TIER_PATH.map(row => {
    const reached = tier >= row.tier,
      next = !!t && tier === row.tier - 1;
    return /*#__PURE__*/React.createElement("li", {
      key: row.tier,
      "data-path-state": reached ? "reached" : next ? "next" : "locked"
    }, /*#__PURE__*/React.createElement("div", {
      className: "totem-path-heading"
    }, /*#__PURE__*/React.createElement("b", null, I18N.t("LINK_TIER"), " ", row.tier), /*#__PURE__*/React.createElement("strong", null, TU.tierName(row.tier)), (reached || next) && /*#__PURE__*/React.createElement("small", null, I18N.t(reached ? "LINK_PATH_ACTIVATED" : "LINK_PATH_NEXT"))), /*#__PURE__*/React.createElement("div", {
      className: "totem-path-requirements",
      "data-final": !!row.loyaltyOnly
    }, part("loyalty", "LINK_PATH_DAYS", t?.loyaltyDays, row.days), !row.loyaltyOnly && /*#__PURE__*/React.createElement(React.Fragment, null, op("LINK_PATH_OR"), part("campaign", row.worlds === 1 ? "LINK_PATH_WORLD" : "LINK_PATH_WORLDS", t?.worldsCompleted, row.worlds), op("LINK_PATH_OR"), part("pit", "LINK_PATH_PAID_WINS", t?.paidWins, row.wins))));
  })), /*#__PURE__*/React.createElement("p", {
    className: "totem-what-counts"
  }, I18N.t("LINK_PATH_WHAT_COUNTS"))), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn ghost sm totem-back",
    onClick: () => actions.setView("team")
  }, I18N.t("LINK_BACK")));
}
Object.assign(window, {
  Link
});
})();
