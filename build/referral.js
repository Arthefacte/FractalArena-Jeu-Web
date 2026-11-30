/* Généré par tools/precompile.mjs depuis referral.jsx — NE PAS ÉDITER. */
(function () {
/* Parrainage : le code et les gains restent fournis par le serveur. */
const I18N = window.FA_I18N;
const {
  useFA,
  fmt,
  TokenIcon
} = window;
function CopyBtn({
  text
}) {
  const {
    toast
  } = useFA();
  const [done, setDone] = React.useState(false);
  React.useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => setDone(false), 1500);
    return () => clearTimeout(timer);
  }, [done]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      toast(I18N.t("REF_COPIED"), "good");
    } catch {
      toast(I18N.t("REF_COPY_FAILED"), "bad");
    }
  }
  return /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn relay-quiet",
    disabled: !text,
    onClick: copy
  }, done ? I18N.t("REF_COPIED") : I18N.t("REF_COPY"));
}
function Referral() {
  const {
    g,
    actions
  } = useFA();
  const [res, setRes] = React.useState(null);
  const [retry, setRetry] = React.useState(0);
  React.useEffect(() => {
    let vivant = true;
    setRes(null);
    actions.fetchReferral().then(r => {
      if (vivant) setRes(r);
    }).catch(() => {
      if (vivant) setRes({
        ok: false
      });
    });
    return () => {
      vivant = false;
    };
  }, [actions, g.wallet, retry]);
  const data = res?.ok ? res.data : null;
  const code = data?.code || "";
  const link = code ? window.FA_REFERRAL.referralLink(code) : "";
  const referees = Array.isArray(data?.referees) ? data.referees : [];
  const isolated = window.FA_LOCAL_CONNECTED && res?.reason === "403";
  return /*#__PURE__*/React.createElement("div", {
    className: "referral-screen relay-screen"
  }, /*#__PURE__*/React.createElement("section", {
    className: "relay-hero",
    "aria-labelledby": "relay-title"
  }, /*#__PURE__*/React.createElement("div", {
    className: "relay-hero-main"
  }, /*#__PURE__*/React.createElement("span", {
    className: "relay-sigil"
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/nav-icons/citadel/parrainage.webp",
    alt: ""
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    className: "relay-kicker"
  }, I18N.t("REF_EYEBROW")), /*#__PURE__*/React.createElement("h2", {
    id: "relay-title"
  }, I18N.t("REF_TITLE")))), /*#__PURE__*/React.createElement("p", null, I18N.t("REF_HINT"))), !data && /*#__PURE__*/React.createElement("div", {
    className: "relay-state"
  }, /*#__PURE__*/React.createElement("p", {
    role: "status"
  }, res === null ? I18N.t("REF_LOADING") : isolated ? I18N.t("REF_LOCAL_UNAVAILABLE") : I18N.t("REF_ERROR")), res && !isolated && res.reason !== "auth" && /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn relay-quiet",
    onClick: () => {
      setRes(null);
      setRetry(n => n + 1);
    }
  }, I18N.t("WL_H_RETRY"))), data && /*#__PURE__*/React.createElement("div", {
    className: "relay-data"
  }, /*#__PURE__*/React.createElement("section", {
    className: "relay-panel relay-invite"
  }, /*#__PURE__*/React.createElement("div", {
    className: "relay-field"
  }, /*#__PURE__*/React.createElement("h3", null, I18N.t("REF_CODE_LABEL")), /*#__PURE__*/React.createElement("div", {
    className: "relay-value"
  }, /*#__PURE__*/React.createElement("code", {
    className: "relay-code"
  }, code || "—"), /*#__PURE__*/React.createElement(CopyBtn, {
    text: code
  }))), /*#__PURE__*/React.createElement("div", {
    className: "relay-field"
  }, /*#__PURE__*/React.createElement("h3", null, I18N.t("REF_LINK_LABEL")), /*#__PURE__*/React.createElement("div", {
    className: "relay-value"
  }, /*#__PURE__*/React.createElement("code", null, link || "—"), /*#__PURE__*/React.createElement(CopyBtn, {
    text: link
  })))), /*#__PURE__*/React.createElement("section", {
    className: "relay-panel relay-gains"
  }, /*#__PURE__*/React.createElement("h3", null, I18N.t("REF_EARNED")), /*#__PURE__*/React.createElement("p", null, /*#__PURE__*/React.createElement(TokenIcon, {
    s: 25
  }), " ", /*#__PURE__*/React.createElement("strong", null, fmt(data.earned_total || 0)), " ", /*#__PURE__*/React.createElement("span", null, "FA"))), /*#__PURE__*/React.createElement("section", {
    className: "relay-panel relay-crew"
  }, /*#__PURE__*/React.createElement("h3", null, I18N.t("REF_REFEREES"), " ", /*#__PURE__*/React.createElement("span", null, referees.length)), referees.length === 0 ? /*#__PURE__*/React.createElement("p", null, I18N.t("REF_NONE")) : /*#__PURE__*/React.createElement("ul", null, referees.map(r => /*#__PURE__*/React.createElement("li", {
    key: r.wallet
  }, /*#__PURE__*/React.createElement("span", null, r.name || r.wallet), /*#__PURE__*/React.createElement("strong", null, fmt(r.earned_total || 0), " FA")))), data.referrer && /*#__PURE__*/React.createElement("p", null, I18N.t("REF_REFERRER"), " ", data.referrer))), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "btn relay-quiet relay-back",
    onClick: () => actions.setView("options")
  }, I18N.t("REF_BACK")));
}
Object.assign(window, {
  Referral
});
})();
