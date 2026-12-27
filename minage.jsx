/* Minage : flux en lecture seule de l'explorateur Fractal Mempool. */
const { useFA } = window;
const I18N = window.FA_I18N;
const feed = window.FA_CHAIN_LIVE;
const locale = { FR: "fr-FR", EN: "en-GB", ZH: "zh-CN" };

function ChainCore() {
  return <svg className="chain-core" viewBox="0 0 112 108" fill="none" aria-hidden="true">
    <path className="chain-core-base" d="M32 80h48l16 12-16 10H32L16 92Z M23 94h67"/>
    <path className="chain-core-side" d="m56 78 35-19V32L56 51Z"/>
    <path className="chain-core-front" d="M21 32v27l35 19V51Z"/>
    <path className="chain-core-top" d="M21 32 56 13l35 19-35 19Z"/>
    <path className="chain-core-grooves" d="m36 32 20-11 20 11-20 11Zm-6 13 16 9v8l-16-9Zm35 9 17-9m-17 15 17-9m-17 15 13-7M56 51v27"/>
    <path className="chain-core-lamp" d="m49 32 7-4 7 4-7 4Zm-16 17 8 5v3l-8-5Z"/>
  </svg>;
}


/* One replayable illustration of the actual tip. No invented heights or
   predicted confirmations; the surrounding feed remains the source of truth. */
const BIRTH_COPY = {
  FR: { title:"Dernier bloc confirmé", newTitle:"Nouveau bloc confirmé", waiting:"Prochain bloc", pending:"En attente du réseau", offline:"Dernier bloc connu", replay:"Rejouer", visual:"Reconstitution visuelle", target:"Cible moyenne : ≈ 30 s", standby:"Flux de données illustratif", stopped:"Flux en pause" },
  EN: { title:"Latest confirmed block", newTitle:"New confirmed block", waiting:"Next block", pending:"Waiting for the network", offline:"Last known block", replay:"Replay", visual:"Visual reconstruction", target:"Average target: ≈ 30 s", standby:"Illustrative data flow", stopped:"Feed paused" },
  ZH: { title:"最新已确认区块", newTitle:"新确认区块", waiting:"下一个区块", pending:"等待网络确认", offline:"最后已知区块", replay:"重播", visual:"视觉重现", target:"平均目标：约 30 秒", standby:"数据流示意", stopped:"数据流已暂停" }
};
function BlockBirth({ block, lang, status, isNew }) {
  const copy = BIRTH_COPY[lang] || BIRTH_COPY.FR;
  const [scene, setScene] = React.useState(() => ({ mode:isNew ? "confirmed" : "waiting", seq:0 }));
  const connected = status === "live" || status === "polling";
  const phase = !connected ? "offline" : scene.mode;
  React.useEffect(() => {
    if (!connected) { setScene(s => s.mode === "waiting" ? s : { ...s, mode:"waiting" }); return; }
    if (scene.mode === "waiting") return;
    const timer=setTimeout(() => setScene(s => s.seq===scene.seq ? {...s, mode:"waiting"} : s), 3600);
    return () => clearTimeout(timer);
  }, [connected, scene.mode, scene.seq]);
  const waiting = phase === "waiting", offline = phase === "offline";
  const title = waiting ? copy.waiting : offline ? copy.offline : phase === "confirmed" ? copy.newTitle : copy.title;
  return <section className="chain-birth" data-phase={phase} aria-label={title}>
    <div className="chain-birth-header">
      <div><span className="chain-birth-kicker">SHA-256 · {title}</span><strong>{waiting ? copy.pending : "#"+block.height}</strong></div>
      {connected && <button type="button" className="chain-birth-replay" onClick={() => setScene(s => ({mode:"replay",seq:s.seq+1}))} aria-label={copy.replay}><span aria-hidden="true">↻</span> {copy.replay}</button>}
    </div>
    <svg key={block.id + ':' + phase + ':' + scene.seq} className="chain-birth-art" viewBox="0 0 480 224" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="fa-birth-top" x1="175" y1="70" x2="295" y2="125" gradientUnits="userSpaceOnUse"><stop stopColor="#b8f5e9"/><stop offset=".38" stopColor="#4a898d"/><stop offset="1" stopColor="#142d39"/></linearGradient>
        <linearGradient id="fa-birth-front" x1="172" y1="90" x2="235" y2="173" gradientUnits="userSpaceOnUse"><stop stopColor="#2c6071"/><stop offset=".56" stopColor="#133748"/><stop offset="1" stopColor="#0a212d"/></linearGradient>
        <linearGradient id="fa-birth-side" x1="231" y1="120" x2="309" y2="145" gradientUnits="userSpaceOnUse"><stop stopColor="#74492d"/><stop offset=".5" stopColor="#362f2e"/><stop offset="1" stopColor="#192a33"/></linearGradient>
        <radialGradient id="fa-birth-halo"><stop stopColor="#6ce4f7" stopOpacity=".38"/><stop offset=".55" stopColor="#247e94" stopOpacity=".12"/><stop offset="1" stopColor="#103142" stopOpacity="0"/></radialGradient>
        <linearGradient id="fa-birth-base" x1="133" y1="162" x2="344" y2="210" gradientUnits="userSpaceOnUse"><stop stopColor="#4d858d"/><stop offset=".55" stopColor="#112c36"/><stop offset="1" stopColor="#a36e43"/></linearGradient>
      </defs>
      <ellipse cx="240" cy="108" rx="154" ry="101" fill="url(#fa-birth-halo)" className="birth-halo"/>
      <g className="birth-rails" stroke="#46757d" strokeWidth="1"><path d="M8 143h94l31 26h36m-161-48h76l36 28h38M472 143h-94l-31 26h-36m161-48h-76l-36 28h-38"/><path d="M18 72h78l42 35m324-35h-78l-42 35" strokeDasharray="3 5"/><path d="M240 16v22m-6-16h12M240 199v14"/></g>
      <g className="birth-platform" strokeLinejoin="round"><path d="m127 178 113-64 113 64-113 40Z" fill="#071820" stroke="#1c4952"/><path d="m147 178 93-47 93 47-93 34Z" fill="url(#fa-birth-base)" stroke="#58959a" strokeWidth="1.3"/><path d="m159 178 81-40 81 40-81 29Z" fill="#0c202a" stroke="#c3915e"/><path d="m187 179 53-26 53 26-53 20Z" fill="#183942" stroke="#5d9ba4"/><path d="m147 178 93 34 93-34M240 212v6" stroke="#b3d4c9" strokeWidth=".9"/><path d="M154 183l32 12m108 0 32-12" stroke="#d8ad77" strokeWidth="2.5" strokeDasharray="8 5"/></g>
      <g className="birth-orbit" stroke="#87faef" strokeWidth="1.4"><ellipse cx="240" cy="120" rx="105" ry="49" strokeDasharray="8 8"/><ellipse cx="240" cy="120" rx="126" ry="60" stroke="#e9b470" strokeDasharray="3 13"/></g>
      <g className="birth-streams">{Array.from({length: 12}, (_,i) => {const left=i<6, row=i%6; return <g key={i} transform={`translate(${left ? 33 + row*5 : 437-row*5} ${67+row*18})`}><g style={{'--dx':left?'160px':'-160px','--dy':`${(2-row)*13}px`,'--delay':`${row * 80 + (left ? 0 : 90)}ms`}} className="birth-packet"><path d={left?'M-28 0H0':'M28 0H0'} stroke={left?'#54cce0':'#edb372'} strokeWidth="1.2"/><rect x="-2" y="-2" width="4" height="4" fill={left?'#d4fff8':'#ffe6ad'}/></g></g>})}</g>
      <g className="birth-wire" stroke="#b2fff2" strokeWidth="1.4" strokeDasharray="5 5"><path d="m164 91 76-42 76 42v72l-76 42-76-42Zm0 0 76 43 76-43m-76 43v71"/></g>
      <g className="birth-core">
        <g className="birth-panel birth-panel-front" strokeLinejoin="round"><path d="m164 91 76 43v71l-76-42Z" fill="url(#fa-birth-front)" stroke="#7dc7cf" strokeWidth="2"/><path d="m172 103 59 34v54l-59-33Z" fill="#102935" stroke="#356d7d"/><path d="m184 123 34 19v27l-34-19Z" fill="#193e4a" stroke="#61b6c1"/><path d="m196 135 12 7v16l-12-7Z" fill="#91ffe6" stroke="#caffef"/><path d="m175 110 16 9m-17 42 21 12m17-35 15 9v32" stroke="#548b97" strokeWidth="1.8"/><path d="m177 151 7 4m34 20 9 5" stroke="#baf7f1" strokeWidth="2.6"/></g>
        <g className="birth-panel birth-panel-side" strokeLinejoin="round"><path d="m240 134 76-43v72l-76 42Z" fill="url(#fa-birth-side)" stroke="#e5b07a" strokeWidth="2"/><path d="m249 138 59-34v54l-59 33Z" fill="#1c3038" stroke="#865e45"/><path d="m259 143 37-21v33l-37 21Z" fill="#413b31" stroke="#d2a16b"/><path d="m268 145 19-11v19l-19 11Z" fill="#ffc77e" stroke="#ffebbf"/><path d="m252 150 7-4m37-15 9-5m-8 39 8-5m-52 23 14-8" stroke="#f1bd86" strokeWidth="2"/></g>
        <g className="birth-panel birth-panel-top" strokeLinejoin="round"><path d="m164 91 76-42 76 42-76 43Z" fill="url(#fa-birth-top)" stroke="#b7efe8" strokeWidth="2"/><path d="m181 91 59-32 59 32-59 33Z" fill="#163944" stroke="#78b8b7"/><path d="m196 91 44-23 44 23-44 24Z" fill="#29575e" stroke="#c7be9a" strokeWidth="1.5"/><path d="m214 91 26-14 26 14-26 15Z" fill="#142a31" stroke="#eace97" strokeWidth="1.6"/><path className="birth-heart" d="m227 91 13-7 13 7-13 7Z" fill="#d5fff2" stroke="#ffffff" strokeWidth="1.2"/><path d="m181 91 15 0m88 0 15 0m-59-32v9m0 47v9" stroke="#8ed8cc" strokeWidth="1.5"/></g>
      </g>
      <g className="birth-seal" stroke="#ffe0a2" strokeWidth="1.5"><ellipse cx="240" cy="129" rx="119" ry="66"/><path d="M240 31v-12m-5 5h10M107 129H94m13 0 5-5m-5 5 5 5m261-5h13m-13 0-5-5m5 5-5 5"/></g>
      <g className="birth-lock" stroke="#d3fdf2" strokeWidth="1.5" strokeLinecap="round"><path d="M120 32h53m-53 0v30M307 32h53m0 0v30M120 190v22h53m187-22v22h-53"/><path d="m339 44 6 6 12-14" stroke="#ffc17e" strokeWidth="2.7"/></g>
    </svg>
    <div className="chain-birth-foot"><span><i aria-hidden="true"/>{waiting ? copy.standby : offline ? copy.stopped : copy.visual}</span>{waiting ? <b>{copy.target}</b> : <code>{block.id.slice(0,8)}…{block.id.slice(-8)}</code>}</div>
  </section>;
}

function MiningHardware({ lang }) {
  const [hardware, setHardware] = React.useState(undefined);
  React.useEffect(() => {
    const gpu = window.FA_GPU_HASHRATE;
    const raw = gpu?.detectGpu();
    const detected = gpu?.resolveGpu(raw);
    setHardware(detected ? { ...detected, memory: detected.nom ? gpu.rendererMemory(raw) : null } : null);
  }, []);
  const estimate = Number.isFinite(hardware?.gh)
    ? window.FA_MINAGE_UI?.formaterGh(hardware.gh, lang)
    : null;

  const hasGpu = Boolean(hardware?.nom);
  const origin = estimate
    ? (hardware.mesure ? "minage.qualityReference" : "minage.qualityEstimated")
    : (hardware === undefined ? "REF_LOADING" : hasGpu ? "minage.qualityNoReference" : "minage.gpuUnavailable");
  return (
    <section className="mining-hardware mining-dossier" aria-labelledby="mining-hardware-title">
      <header>
        <div>
          <span className="mining-dossier-kicker">{I18N.t("minage.localReadout")}</span>
          <h2 id="mining-hardware-title">{I18N.t("minage.machine")}</h2>
        </div>
        <span className="mining-dossier-status" data-quality={estimate ? (hardware.mesure ? "reference" : "estimate") : "none"} role="status"><i aria-hidden="true" />{I18N.t(origin)}</span>
      </header>
      <div className="mining-dossier-body">
        <div className="mining-dossier-art" aria-hidden="true">
          <svg viewBox="0 0 180 93" fill="none"><path className="mining-gpu-edge" d="M17 69V25l10-10h130l11 11v44l-8 9H29Zm-4-48v51l11 12h137l13-13V22l-12-12H24zM40 79v7h53v-7m-50 3v4m5-4v4m5-4v4m5-4v4m5-4v4m5-4v4m5-4v4m5-4v4m5-4v4M13 28H6v35h7m-7-30H2m4 10H2m4 10H2"/><path className="mining-gpu-circuit" d="M30 24h47l8 7h21l8-7h37m-121 46h46l9-7h21l8 7h36m-76-51h33m-39 55h44M153 32h9m-9 6h9m-9 6h9m-9 6h9m-9 6h9"/><g className="mining-gpu-fans"><circle cx="53" cy="47" r="18"/><circle cx="127" cy="47" r="18"/><circle cx="53" cy="47" r="4"/><circle cx="127" cy="47" r="4"/><path d="m53 43-7-9m11 13 10-6m-14 10 7 10m-11-14-10 6m88-10-7-9m11 13 10-6m-14 10 7 10m-11-14-10 6"/></g><path className="mining-gpu-light" d="M89 39h8v16h-8zm-60 32h20m85-47h16"/></svg>
        </div>
        <dl>
          <div><dt>{I18N.t("minage.gpuLabel")}</dt><dd>{hardware === undefined ? I18N.t("REF_LOADING") : hardware?.nom || I18N.t("minage.gpuUnavailable")}</dd></div>
          <div className="mining-dossier-rate"><dt>{I18N.t("minage.hashrateLabel")}</dt><dd>{estimate || I18N.t("minage.indisponible")}</dd></div>
          <div className="mining-dossier-memory"><dt>{I18N.t("minage.vramLabel")}</dt><dd>{hardware?.memory ? hardware.memory.value + " " + I18N.t("minage.vram" + hardware.memory.unit) : I18N.t("minage.vramUnknown")}</dd></div>
        </dl>
      </div>
      <p>{I18N.t("minage.hardwareNote")}</p>
    </section>
  );
}

function Minage() {
  const { g } = useFA();
  const [data, setData] = React.useState({ status: "loading", newId: null, updatedAt: 0, blocks: [] });
  React.useEffect(() => {
    if (!feed) { setData(s => ({...s, status: "offline"})); return; }
    let previousTip = null;
    return feed.subscribe(next => {
      const tip=next.blocks.at(-1);
      const confirmed = Boolean(previousTip && tip && tip.height > previousTip.height && next.newId === tip.id && (next.status === "live" || next.status === "polling"));
      if (confirmed) window.FA_SFX?.play("block");
      if (tip) previousTip=tip;
      setData(s => ({...next, birthId:confirmed ? tip.id : s.birthId === tip?.id ? s.birthId : null}));
    });
  }, []);
  const lang = locale[g.lang] || locale.FR;
  const num = new Intl.NumberFormat(lang);
  const tip = data.blocks.at(-1);
  return (
    <section className="container minage" aria-label={I18N.t("minage.titre")}>
      <section className="chain-observatory chain-live" aria-labelledby="chain-observatory-title"
        data-reduced-motion={g.options?.reducedMotion ? "true" : undefined}>
        <header className="chain-observatory-head">
          <div className="chain-observatory-crest" aria-hidden="true"><img src="assets/fb-badge.webp" alt="" width="58" height="58" /></div>
          <div className="chain-observatory-name"><span>Fractal Bitcoin</span><h2 id="chain-observatory-title">{I18N.t("CHAIN_CREATION_TITLE")}</h2></div>
          <span className="chain-observatory-mode" data-state={data.status} role="status"><i aria-hidden="true"/>{I18N.t("CHAIN_" + data.status.toUpperCase())}</span>
        </header>
        {tip && <BlockBirth key={tip.id} block={tip} lang={g.lang} status={data.status} isNew={data.birthId === tip.id} />}
        <div className="chain-observatory-track">
          {data.blocks.length > 0 ? (
            <>
            <div className="chain-track-caption" aria-hidden="true"><span>{I18N.t("CHAIN_RECENT")}</span><span>SHA-256</span></div>
            {data.newId && <div key={data.newId} className="chain-propagation" aria-hidden="true"/>}
            <ol className="chain-block-list" aria-label={I18N.t("CHAIN_RECENT")}>
              {data.blocks.map((block, i) => <li key={block.id} data-older={i < data.blocks.length - 4 ? "true" : undefined}
                  data-tip={block.id === tip.id ? "true" : undefined} data-new={block.id === data.newId ? "true" : undefined}>
                <a href={feed.origin + "/block/" + block.id} target="_blank" rel="noopener noreferrer"
                  aria-label={I18N.t("CHAIN_OPEN_BLOCK", num.format(block.height))}>
                  <ChainCore/>
                  <span className="chain-block-number">#{block.height}</span>
                  {block.id === data.newId && <span className="chain-lock-ring" aria-hidden="true"/>}
                </a>
              </li>)}
            </ol>
            </>
          ) : <p className="chain-live-empty">{I18N.t(data.status === "offline" ? "CHAIN_UNAVAILABLE" : "CHAIN_WAITING")}</p>}
        </div>
        <footer className="chain-observatory-key">
          {tip && <div className="chain-tip-data">
            <span className="chain-tip-height">{I18N.t("CHAIN_TIP", num.format(tip.height))}</span>
            <span className="chain-tip-time"><small>{I18N.t(data.status === "offline" ? "CHAIN_STALE" : "CHAIN_BLOCK_TIME")}</small>
              <time dateTime={new Date(tip.timestamp * 1000).toISOString()}>{new Intl.DateTimeFormat(lang, {dateStyle:"short",timeStyle:"medium"}).format(tip.timestamp * 1000)}</time></span>
            <span className="chain-tip-hash"><small>{I18N.t("CHAIN_HASH")}</small><code title={tip.id}>{tip.id.slice(0,6)}…{tip.id.slice(-8)}</code></span>
          </div>}
          <a className="chain-explorer-link" href="https://mempool.fractalbitcoin.io/blocks" target="_blank" rel="noopener noreferrer">Mempool <span aria-hidden="true">↗</span></a>
        </footer>
      </section>
      <MiningHardware lang={g.lang} />
    </section>
  );
}

Object.assign(window, { Minage });
