/* Généré par tools/precompile.mjs depuis login.jsx — NE PAS ÉDITER. */
(function () {
/* ============================================================
   FRACTAL ARENA — Cadeau de connexion (modale calendrier 7 jours)
   ============================================================ */
const {
  useState,
  useEffect
} = React;
const {
  useFA,
  cx,
  Modal
} = window;
const I18N = window.FA_I18N;
const TUT_KEY = "fractal_arena_tutorial_v1";
function RewardGlyph({
  kind,
  className
}) {
  const paths = {
    vault: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("path", {
      d: "M12 1.5 21 6v12l-9 4.5L3 18V6zM3 6l9 4.5L21 6M12 10.5v12"
    }), /*#__PURE__*/React.createElement("path", {
      d: "m7 8 5-2.5L17 8M16 12v5l3-1.5M5.5 13l4 2v3l-4-2z"
    })),
    lock: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("rect", {
      x: "5",
      y: "10",
      width: "14",
      height: "10",
      rx: "2"
    }), /*#__PURE__*/React.createElement("path", {
      d: "M8 10V7a4 4 0 1 1 8 0v3m-4 4v2"
    })),
    check: /*#__PURE__*/React.createElement("path", {
      d: "m5 12 4.5 4.5L19 7"
    }),
    arrow: /*#__PURE__*/React.createElement("path", {
      d: "M4 12h15m-6-6 6 6-6 6"
    }),
    final: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("path", {
      d: "M12 2 22 12 12 22 2 12zM12 6l6 6-6 6-6-6z"
    }), /*#__PURE__*/React.createElement("path", {
      d: "M2 12h20m-10-10v20"
    }))
  };
  return /*#__PURE__*/React.createElement("svg", {
    className: className,
    "aria-hidden": "true",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.55",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }, paths[kind]);
}
function LoginGate() {
  const {
    g,
    actions
  } = useFA();
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState("");
  useEffect(() => {
    if (!g.wallet) return;
    let alive = true;
    let onTutClosed = null;
    actions.fetchLoginReward().then(r => {
      if (!alive) return;
      if (r.ok && r.data.claimable_today) {
        setData(r.data);
        // Cohabitation 1er login : si le tutoriel ne s'est jamais affiché,
        // on diffère le cadeau jusqu'à sa fermeture.
        // Le drapeau du COMPTE d'abord (tutorial.jsx) : un tutoriel vu sur un
        // autre appareil ne doit pas rouvrir le cadeau de connexion derrière lui.
        let seen = false;
        try {
          seen = window.FA_TUT_SEEN ? window.FA_TUT_SEEN() : localStorage.getItem(TUT_KEY) === "1";
        } catch (e) {}
        if (seen) {
          setOpen(true);
        } else {
          onTutClosed = () => setOpen(true);
          window.addEventListener("fa-tutorial-closed", onTutClosed, {
            once: true
          });
        }
      }
    }).catch(() => {});
    return () => {
      alive = false;
      if (onTutClosed) window.removeEventListener("fa-tutorial-closed", onTutClosed);
    };
  }, [g.wallet]);
  if (!open || !data) return null;
  const onClaim = async () => {
    setClaiming(true);
    setClaimError("");
    try {
      let result = await actions.claimLoginReward();
      if (result.reason === "retry") result = await actions.claimLoginReward();
      if (result.ok || result.reason === "already_claimed") {
        setOpen(false);
      } else {
        setClaimError(I18N.t("LOGIN_CLAIM_ERROR"));
      }
    } catch {
      setClaimError(I18N.t("LOGIN_CLAIM_ERROR"));
    } finally {
      setClaiming(false);
    }
  };
  const currentReward = data.rewards[data.claim_day - 1];
  const claimLabel = claiming ? I18N.t("LOGIN_CLAIMING") : I18N.t("LOGIN_CLAIM");
  return /*#__PURE__*/React.createElement(Modal, {
    onClose: () => setOpen(false),
    className: "login-vault",
    titleId: "login-vault-title",
    closeLabel: I18N.t("LOGIN_CLOSE")
  }, /*#__PURE__*/React.createElement("header", {
    className: "login-vault-head"
  }, /*#__PURE__*/React.createElement("div", {
    className: "login-vault-copy"
  }, /*#__PURE__*/React.createElement("p", {
    className: "login-vault-kicker"
  }, I18N.t("LOGIN_VAULT")), /*#__PURE__*/React.createElement("h2", {
    id: "login-vault-title"
  }, I18N.t("LOGIN_TITLE")), /*#__PURE__*/React.createElement("p", {
    className: "login-vault-caption"
  }, I18N.t("LOGIN_CYCLE"))), /*#__PURE__*/React.createElement("div", {
    className: "login-vault-seal",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement(RewardGlyph, {
    kind: "vault"
  }))), /*#__PURE__*/React.createElement("ol", {
    className: "login-vault-grid",
    "aria-label": I18N.t("LOGIN_CYCLE")
  }, data.rewards.map((amt, i) => {
    const day = i + 1;
    const isToday = day === data.claim_day;
    const isPast = day < data.claim_day;
    const isFinal = day === data.rewards.length;
    const state = I18N.t(isToday ? "LOGIN_TODAY" : isPast ? "LOGIN_CLAIMED" : "LOGIN_LOCKED");
    return /*#__PURE__*/React.createElement("li", {
      key: day,
      "aria-current": isToday ? "step" : undefined,
      className: cx("login-vault-day", isToday && "today", isPast && "past", isFinal && "jackpot")
    }, /*#__PURE__*/React.createElement("span", {
      className: "login-vault-day-label"
    }, I18N.t("LOGIN_DAY", day)), /*#__PURE__*/React.createElement(RewardGlyph, {
      className: "login-vault-day-icon",
      kind: isFinal ? "final" : "vault"
    }), /*#__PURE__*/React.createElement("strong", {
      className: "login-vault-value"
    }, "+", amt), /*#__PURE__*/React.createElement("span", {
      className: "login-vault-status"
    }, /*#__PURE__*/React.createElement(RewardGlyph, {
      kind: isPast ? "check" : isToday ? "final" : "lock"
    }), /*#__PURE__*/React.createElement("span", null, state)));
  })), /*#__PURE__*/React.createElement("footer", {
    className: "login-vault-footer"
  }, /*#__PURE__*/React.createElement("div", {
    className: "login-vault-asset"
  }, /*#__PURE__*/React.createElement(RewardGlyph, {
    kind: "lock"
  }), /*#__PURE__*/React.createElement("span", null, I18N.t("LOGIN_LOCKED_ASSET"))), /*#__PURE__*/React.createElement("button", {
    className: "login-vault-claim",
    type: "button",
    disabled: claiming,
    onClick: onClaim
  }, /*#__PURE__*/React.createElement("span", null, claimLabel), /*#__PURE__*/React.createElement("strong", null, "+", currentReward), /*#__PURE__*/React.createElement(RewardGlyph, {
    kind: "arrow"
  })), claimError && /*#__PURE__*/React.createElement("p", {
    className: "login-vault-error",
    role: "status"
  }, claimError)));
}
Object.assign(window, {
  LoginGate
});
})();
