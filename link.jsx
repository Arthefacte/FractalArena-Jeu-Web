/* Totem: display-only progression from the account plus the public tier rules. */
const I18N = window.FA_I18N;
const { useFA } = window;

function Link() {
  const { g, actions } = useFA();
  const TU = window.FA_TOTEM_UI;
  const t = g.totem;
  const tier = t?.tier ?? 0;
  const dormant = tier <= 0;
  const revealed = TU.isAwakened(t);
  const loc = ({ FR:"fr-FR", EN:"en", ZH:"zh-CN" })[I18N.getLang()] || "fr-FR";
  const num = n => Number.isFinite(n) ? new Intl.NumberFormat(loc).format(n) : "—";
  const part = (kind, key, value, target) => {
    const known = Number.isFinite(value) && Number.isFinite(target);
    const done = known && value >= target;
    return <div className="totem-condition" data-kind={kind} data-done={done}>
      <span>{I18N.t(known ? "LINK_TRACK_" + kind.toUpperCase() : key, num(target))}</span>
      {known && <><strong className="totem-condition-count">{num(value)} <span>/ {num(target)}</span>{done && <span aria-hidden="true"> ✓</span>}</strong>
        <span className="totem-condition-track" aria-hidden="true"><i style={{width: Math.max(0, Math.min(100, value / target * 100)) + "%"}} /></span></>}
    </div>;
  };
  const op = key => <b className="totem-operator">{I18N.t(key)}</b>;
  const aura = t?.aura, same = Math.round((aura?.ampSameType || 0) * 100), global = Math.round((aura?.globalBuff || 0) * 100);

  return (
    <section className="container link-screen totem-dossier">
      <header className="totem-hero" data-dormant={dormant}>
        <div className="totem-portrait" data-revealed={revealed}><img key={revealed ? t.type : "sealed"} alt="" src={TU.totemArt(t)} /></div>
        <div className="totem-hero-copy">
          <span className="totem-eyebrow">{I18N.t("LINK_CAPTAIN")}</span>
          <h2>{I18N.t("LINK_TITLE")}</h2>
          <div className="totem-status"><span>{revealed ? (window.FA_DATA.TYPE_LABEL[t.type] || t.type) : I18N.t("LINK_TOTEM_CONCEALED")}</span>{t && <strong>{I18N.t("LINK_TIER")} {tier} · {TU.tierName(tier)}</strong>}</div>
          <div className="totem-aura"><b>{I18N.t("LINK_AURA")}</b>
            {!global && !same ? <span>{I18N.t("LINK_AURA_NONE")}</span> : <>
              {global > 0 && <span>{I18N.t("LINK_AURA_TEAM", global)}</span>}
              {same > 0 && <span>{I18N.t("LINK_AURA_MATCH", same)}</span>}
            </>}
          </div>
        </div>
      </header>


      <section className="totem-awaken" data-awake={tier >= 1} aria-labelledby="totem-awaken-title">
        <div className="totem-pane-heading">
          <div><div className="totem-eyebrow">{I18N.t("LINK_TIER")} 1</div><h3 id="totem-awaken-title">{I18N.t("LINK_AWAKEN_TITLE")}</h3></div>
          <span>{I18N.t(!t ? "LINK_AWAKEN_UNAVAILABLE" : tier >= 1 ? "LINK_AWAKEN_ACTIVE" : "LINK_AWAKEN_DORMANT")}</span>
        </div>
        <div className="totem-awaken-threshold">
          <img className="totem-awaken-logo" src="assets/TOKEN.png" alt="" width="128" height="128" />
          <div><span className="totem-awaken-kicker">{I18N.t("LINK_AWAKEN_MINIMUM")}</span>
            <div className="totem-awaken-value"><strong>{num(TU.AWAKEN_MIN_FA)}</strong><span>$FRACTALARENA</span></div>
            <div className="totem-awaken-chain">Fractal Bitcoin</div>
          </div>
        </div>
        <dl className="totem-awaken-facts">
          <div><dt>{I18N.t("LINK_AWAKEN_WALLET")}</dt><dd>{I18N.t("LINK_AWAKEN_WALLET_DESC")}</dd></div>
          <div><dt>{I18N.t("LINK_AWAKEN_CHECK")}</dt><dd>{I18N.t("LINK_AWAKEN_CHECK_DESC")}</dd></div>
        </dl>
        <details className="totem-awaken-details"><summary>{I18N.t("LINK_AWAKEN_LOYALTY")}</summary><p>{I18N.t("LINK_LOYALTY_RULE")}</p></details>
      </section>

      {t && <div className="totem-snapshot">
        <span>{I18N.t("LINK_LOYALTY", t.loyaltyDays)}</span><span>{I18N.t("LINK_WORLDS", t.worldsCompleted)}</span><span>{I18N.t("LINK_WINS", t.paidWins)}</span>
      </div>}

      <section className="totem-roadmap" aria-labelledby="totem-roadmap-title">
        <div className="totem-pane-heading"><h3 id="totem-roadmap-title">{I18N.t("LINK_PROG_TITLE")}</h3></div>
        <p>{I18N.t("LINK_PATH_RULE")}</p>
        <ol className="totem-path-list" role="list">
          {TU.TIER_PATH.map((row) => {
            const reached = tier >= row.tier, next = !!t && tier === row.tier - 1;
            return <li key={row.tier} data-path-state={reached ? "reached" : next ? "next" : "locked"}>
              <div className="totem-path-heading"><b>{I18N.t("LINK_TIER")} {row.tier}</b><strong>{TU.tierName(row.tier)}</strong>
                {(reached || next) && <small>{I18N.t(reached ? "LINK_PATH_ACTIVATED" : "LINK_PATH_NEXT")}</small>}
              </div>
              <div className="totem-path-requirements" data-final={!!row.loyaltyOnly}>
                {part("loyalty", "LINK_PATH_DAYS", t?.loyaltyDays, row.days)}
                {!row.loyaltyOnly && <>{op("LINK_PATH_OR")}{part("campaign", row.worlds === 1 ? "LINK_PATH_WORLD" : "LINK_PATH_WORLDS", t?.worldsCompleted, row.worlds)}{op("LINK_PATH_OR")}{part("pit", "LINK_PATH_PAID_WINS", t?.paidWins, row.wins)}</>}
              </div>
            </li>;
          })}
        </ol>
        <p className="totem-what-counts">{I18N.t("LINK_PATH_WHAT_COUNTS")}</p>
      </section>

      <button type="button" className="btn ghost sm totem-back" onClick={() => actions.setView("team")}>{I18N.t("LINK_BACK")}</button>
    </section>
  );
}
Object.assign(window, { Link });
