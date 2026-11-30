
/* Parrainage : le code et les gains restent fournis par le serveur. */
const I18N = window.FA_I18N;
const { useFA, fmt, TokenIcon } = window;

function CopyBtn({ text }) {
  const { toast } = useFA();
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
  return <button type="button" className="btn relay-quiet" disabled={!text} onClick={copy}>{done ? I18N.t("REF_COPIED") : I18N.t("REF_COPY")}</button>;
}

function Referral() {
  const { g, actions } = useFA();
  const [res, setRes] = React.useState(null);
  const [retry, setRetry] = React.useState(0);
  React.useEffect(() => {
    let vivant = true;
    setRes(null);
    actions.fetchReferral().then((r) => { if (vivant) setRes(r); }).catch(() => { if (vivant) setRes({ ok: false }); });
    return () => { vivant = false; };
  }, [actions, g.wallet, retry]);

  const data = res?.ok ? res.data : null;
  const code = data?.code || "";
  const link = code ? window.FA_REFERRAL.referralLink(code) : "";
  const referees = Array.isArray(data?.referees) ? data.referees : [];
  const isolated = window.FA_LOCAL_CONNECTED && res?.reason === "403";

  return (
    <div className="referral-screen relay-screen">
      <section className="relay-hero" aria-labelledby="relay-title">
        <div className="relay-hero-main">
          <span className="relay-sigil"><img src="assets/nav-icons/citadel/parrainage.webp" alt="" /></span>
          <div><p className="relay-kicker">{I18N.t("REF_EYEBROW")}</p><h2 id="relay-title">{I18N.t("REF_TITLE")}</h2></div>
        </div>
        <p>{I18N.t("REF_HINT")}</p>
      </section>
      {!data && <div className="relay-state">
        <p role="status">{res === null ? I18N.t("REF_LOADING") : isolated ? I18N.t("REF_LOCAL_UNAVAILABLE") : I18N.t("REF_ERROR")}</p>
        {res && !isolated && res.reason !== "auth" && <button type="button" className="btn relay-quiet" onClick={() => { setRes(null); setRetry(n => n + 1); }}>{I18N.t("WL_H_RETRY")}</button>}
      </div>}
      {data && <div className="relay-data">
        <section className="relay-panel relay-invite">
          <div className="relay-field">
            <h3>{I18N.t("REF_CODE_LABEL")}</h3>
            <div className="relay-value"><code className="relay-code">{code || "—"}</code><CopyBtn text={code} /></div>
          </div>
          <div className="relay-field">
            <h3>{I18N.t("REF_LINK_LABEL")}</h3>
            <div className="relay-value"><code>{link || "—"}</code><CopyBtn text={link} /></div>
          </div>
        </section>
        <section className="relay-panel relay-gains">
          <h3>{I18N.t("REF_EARNED")}</h3>
          <p><TokenIcon s={25} /> <strong>{fmt(data.earned_total || 0)}</strong> <span>FA</span></p>
        </section>
        <section className="relay-panel relay-crew">
          <h3>{I18N.t("REF_REFEREES")} <span>{referees.length}</span></h3>
          {referees.length === 0 ? <p>{I18N.t("REF_NONE")}</p> : <ul>{referees.map(r => <li key={r.wallet}><span>{r.name || r.wallet}</span><strong>{fmt(r.earned_total || 0)} FA</strong></li>)}</ul>}
          {data.referrer && <p>{I18N.t("REF_REFERRER")} {data.referrer}</p>}
        </section>
      </div>}
      <button type="button" className="btn relay-quiet relay-back" onClick={() => actions.setView("options")}>{I18N.t("REF_BACK")}</button>
    </div>
  );
}
Object.assign(window, { Referral });
