/* ============================================================
   FRACTAL ARENA — Cadeau de connexion (modale calendrier 7 jours)
   ============================================================ */
const { useState, useEffect } = React;
const { useFA, cx, Modal } = window;
const I18N = window.FA_I18N;
const TUT_KEY = "fractal_arena_tutorial_v1";

function RewardGlyph({ kind, className }) {
  const paths = {
    vault: <><path d="M12 1.5 21 6v12l-9 4.5L3 18V6zM3 6l9 4.5L21 6M12 10.5v12"/><path d="m7 8 5-2.5L17 8M16 12v5l3-1.5M5.5 13l4 2v3l-4-2z"/></>,
    lock: <><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v2"/></>,
    check: <path d="m5 12 4.5 4.5L19 7"/>,
    arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
    final: <><path d="M12 2 22 12 12 22 2 12zM12 6l6 6-6 6-6-6z"/><path d="M2 12h20m-10-10v20"/></>,
  };
  return <svg className={className} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">{paths[kind]}</svg>;
}

function LoginGate() {
  const { g, actions } = useFA();
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState("");

  useEffect(() => {
    if (!g.wallet) return;
    let alive = true;
    let onTutClosed = null;
    actions.fetchLoginReward().then((r) => {
      if (!alive) return;
      if (r.ok && r.data.claimable_today) {
        setData(r.data);
        // Cohabitation 1er login : si le tutoriel ne s'est jamais affiché,
        // on diffère le cadeau jusqu'à sa fermeture.
        // Le drapeau du COMPTE d'abord (tutorial.jsx) : un tutoriel vu sur un
        // autre appareil ne doit pas rouvrir le cadeau de connexion derrière lui.
        let seen = false;
        try { seen = window.FA_TUT_SEEN ? window.FA_TUT_SEEN() : localStorage.getItem(TUT_KEY) === "1"; } catch (e) {}
        if (seen) {
          setOpen(true);
        } else {
          onTutClosed = () => setOpen(true);
          window.addEventListener("fa-tutorial-closed", onTutClosed, { once: true });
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
  return (
    <Modal onClose={() => setOpen(false)} className="login-vault" titleId="login-vault-title" closeLabel={I18N.t("LOGIN_CLOSE")}>
      <header className="login-vault-head">
        <div className="login-vault-copy">
          <p className="login-vault-kicker">{I18N.t("LOGIN_VAULT")}</p>
          <h2 id="login-vault-title">{I18N.t("LOGIN_TITLE")}</h2>
          <p className="login-vault-caption">{I18N.t("LOGIN_CYCLE")}</p>
        </div>
        <div className="login-vault-seal" aria-hidden="true"><RewardGlyph kind="vault" /></div>
      </header>
      <ol className="login-vault-grid" aria-label={I18N.t("LOGIN_CYCLE")}>
        {data.rewards.map((amt, i) => {
          const day = i + 1;
          const isToday = day === data.claim_day;
          const isPast = day < data.claim_day;
          const isFinal = day === data.rewards.length;
          const state = I18N.t(isToday ? "LOGIN_TODAY" : isPast ? "LOGIN_CLAIMED" : "LOGIN_LOCKED");
          return (
            <li key={day} aria-current={isToday ? "step" : undefined} className={cx("login-vault-day", isToday && "today", isPast && "past", isFinal && "jackpot")}>
              <span className="login-vault-day-label">{I18N.t("LOGIN_DAY", day)}</span>
              <RewardGlyph className="login-vault-day-icon" kind={isFinal ? "final" : "vault"} />
              <strong className="login-vault-value">+{amt}</strong>
              <span className="login-vault-status"><RewardGlyph kind={isPast ? "check" : isToday ? "final" : "lock"} /><span>{state}</span></span>
            </li>
          );
        })}
      </ol>
      <footer className="login-vault-footer">
        <div className="login-vault-asset"><RewardGlyph kind="lock" /><span>{I18N.t("LOGIN_LOCKED_ASSET")}</span></div>
        <button className="login-vault-claim" type="button" disabled={claiming} onClick={onClaim}>
          <span>{claimLabel}</span><strong>+{currentReward}</strong><RewardGlyph kind="arrow" />
        </button>
        {claimError && <p className="login-vault-error" role="status">{claimError}</p>}
      </footer>
    </Modal>
  );
}

Object.assign(window, { LoginGate });
