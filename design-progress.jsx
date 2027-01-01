/* Mise en page du prototype Design, données et commandes du client courant. */
const {useState}=React;
const I=window.FA_I18N,D=window.FA_DATA;
const num=n=>Number.isFinite(n)?window.fmt(n):'—';
function Fact({label,value}){return <div className="stat"><span>{I.t(label)}</span><strong>{value??'—'}</strong></div>;}
const questRoutes={
 wins:['fosse','Q_WINS'],paid:['fosse','Q_PAID'],chat:['chat','Q_CHAT'],
 w_pvp:['arene','QW_PVP'],w_tower:['tour','QW_TOWER'],w_fosse:['fosse','QW_FOSSE'],
 d_win:['fosse','DISC_D_WIN'],d_paid:['fosse','DISC_D_PAID'],d_level:['team','DISC_D_LEVEL'],d_camp:['campaign','DISC_D_CAMP'],d_tower:['tour','DISC_D_TOWER'],d_pvp:['arene','DISC_D_PVP'],
 r_free:['fosse','Q_ROT_FREE'],r_free_win:['fosse','Q_ROT_FREE_WIN'],r_launch:['expeditions','Q_ROT_LAUNCH'],r_return:['expeditions','Q_ROT_RETURN'],
 r_quiz:['academie','Q_ROT_QUIZ'],r_attack:['arene','Q_ROT_ATTACK'],rw_tower:['tour','QW_TOWER']
};
for(const id of ['free','free_win','launch','return','quiz','attack'])questRoutes['rw_'+id]=questRoutes['r_'+id];
const questActivities={
 fosse:['NAV_FOSSE','M4 3h16l-2 7-6 7-6-7-2-7Zm5 13-3 5m9-5 3 5'],
 expeditions:['NAV_EXPEDITIONS','M12 2 21 12l-9 10L3 12 12 2Zm0 5v10m-4-5h8'],
 academie:['NAV_ACADEMIE','M3 6l9-3 9 3-9 5-9-5Zm3 3v6l6 4 6-4V9m-6 2v8'],
 arene:['NAV_ARENE','M3 4l4 1 12 12-2 2L5 7 3 4Zm18 0-4 1-4 4m-4 4-4 4 2 2 4-4'],
 tour:['NAV_TOUR','M5 21h14M7 21V8l-2-1V3h4v3h6V3h4v4l-2 1v13m-5-8v8'],
 campaign:['NAV_CAMPAIGN','M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15'],
 chat:['ROOM_FAB_LABEL','M3 4h18v12H9l-6 4V4Zm4 5h10m-10 3h7'],
 team:['NAV_TEAM','M12 3l8 4v10l-8 4-8-4V7l8-4Zm0 5 4 2v4l-4 2-4-2v-4l4-2Z']
};
const illustratedQuestActivities=new Set(['fosse','expeditions','academie','arene','tour','campaign']);
function QuestGlyph({activity}){
 if(illustratedQuestActivities.has(activity)) return <window.IllustratedMark name={activity} size={44}/>;
 return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={(questActivities[activity]||questActivities.team)[1]}/></svg>;
}
function DesignQuests({st,disc,showDisc,etapeCrypto,finish,setFinish,loadDisc,claiming,claimingDisc,onClaim,onClaimDisc,reset,resetW,retry}){
 const {actions}=window.useFA();const [category,setCategory]=useState(null);
 const preview=!!window.FA_LOCAL_PREVIEW;
 const categories=[...(showDisc?['discovery']:[]),'daily','weekly',...(!showDisc&&preview?['discovery']:[])];
 const active=categories.includes(category)?category:showDisc?'discovery':'daily';
 const catKey={daily:'Q_PREVIEW_DAILY',weekly:'Q_PREVIEW_WEEKLY',discovery:'Q_PREVIEW_DISCOVERY'};
 const description={daily:'Q_BOARD_DAY_DESC',weekly:'Q_BOARD_WEEK_DESC',discovery:'DISC_SUB'};
 const list=c=>preview?D.QUEST_PREVIEW[c]:c==='discovery'?(disc?.steps||[]):c==='weekly'?(st.data?.weekly?.quests||[]):(st.data?.quests||[]);
 const quests=list(active)||[],discovery=active==='discovery',weekly=active==='weekly';
 const seconds=Math.max(0,weekly?resetW:reset);
 const resolved=q=>q.claimed||q.skipped||q.done;
 const received=quests.filter(q=>q.claimed||q.skipped).length;
 const claimable=quests.filter(q=>q.done&&!q.claimed&&!q.skipped).length;
 const days=Math.floor(seconds/86400), hours=Math.floor(seconds/3600)%24, minutes=Math.floor(seconds/60)%60;
 const countdown=days?I.t('Q_BOARD_TIME_DAYS',days,hours):I.t('Q_BOARD_TIME_HOURS',hours,String(minutes).padStart(2,'0'));
 const go=activity=>activity==='chat'?window.dispatchEvent(new Event('fa:open-room')):actions.setView(activity);
 return <div className="progress-quest-layout quest-command" data-board={active}>
  <aside className="progress-quest-index">
   <h2 className="section-label">{I.t('PG_OBJECTIVES')}</h2>
   <div className="quest-board-navigation">{categories.map((c,i)=><button type="button" key={c} className={'progress-quest-category '+(active===c?'active':'')} aria-pressed={active===c} onClick={()=>setCategory(c)}>
    <span className="quest-tab-glyph"><window.IllustratedMark name={c} size={26}/></span><span>{I.t(catKey[c])}</span>
    {list(c)?.length>0&&<small>{list(c).filter(resolved).length}/{list(c).length}</small>}
   </button>)}</div>
   {!preview&&st.data&&<div className="quest-streak"><span>{I.t('Q_STREAK',st.data.streak)}</span><small>{I.t('Q_BOARD_STREAK_HELP',st.data.streak_period)}</small></div>}
  </aside>
  <section className="progress-quest-main" aria-labelledby="quest-board-title">
   <header className="quest-board-mast">
    <div><span className="section-label">{I.t(discovery?'Q_BOARD_PATH':st.data?.rotation?.[active]?'Q_BOARD_ROTATION':'Q_BOARD_CONTRACTS')}</span>
     <h2 id="quest-board-title">{I.t(catKey[active])}</h2><p>{I.t(description[active])}</p></div>
    {!discovery&&st.data&&<div className="quest-deadline"><small>{I.t('Q_BOARD_NEXT')}</small><strong>{countdown}</strong></div>}
   </header>
   {!preview&&!discovery&&st.loading&&<p role="status" className="quest-board-message">{I.t('Q_LOADING')}</p>}
   {!preview&&!discovery&&st.error&&<div className="quest-board-message"><p role="status">{I.t('Q_ERROR')}</p><button type="button" className="button button-quiet" onClick={retry}>{I.t('ACADEMY_RETRY')}</button></div>}
   {quests.length>0&&<div className="quest-board-totals"><span>{I.t('Q_BOARD_COLLECTED',received,quests.length)}</span>{claimable>0&&<strong>{I.t('Q_BOARD_CLAIMABLE',claimable)}</strong>}</div>}
   <div className="progress-quest-list">{quests.map((q,i)=>{
    const [activity,label]=questRoutes[q.id]||['team','PG_OBJECTIVES'];
    const n=Number.isFinite(q.progress)?Math.max(0,Math.min(q.target,q.progress)):0;
    const state=q.skipped?'skipped':q.claimed?'claimed':q.done?'ready':'open';
    const busy=(discovery?claimingDisc:claiming)===q.id;
    return <article key={q.id} className="progress-quest-item" data-state={state} data-activity={activity}>
     <div className="progress-quest-summary">
      <span className="quest-card-glyph"><QuestGlyph activity={activity}/></span>
      <div className="progress-quest-title">
       <div className="quest-activity"><span>{I.t(questActivities[activity][0])}</span>{discovery&&<small>{String(i+1).padStart(2,'0')}</small>}</div>
       <h3>{I.t(q.target===1&&I.T[label+'_ONE']?label+'_ONE':label,q.target)}</h3>
      </div>
      <div className="progress-quest-reward"><b>+{num(q.reward)}</b><small>{I.t('PG_LOCKED_FA')}</small></div>
     </div>
     <div className="progress-quest-detail">
      <div className="quest-card-progress"><span>{I.t('PG_PROGRESS')} <b>{num(n)} / {num(q.target)}</b></span>
       <progress aria-label={I.t('PG_PROGRESS')} value={n} max={q.target}/></div>
      {q.id==='chat'&&state==='open'&&<p className="quest-card-hint">{I.t('Q_PREVIEW_CHAT_CONDITION')}</p>}
      <div className="quest-card-controls">
       {(q.claimed||q.skipped)?<span className="quest-card-seal">{I.t(q.skipped?'DISC_SKIPPED':discovery?'DISC_CLAIMED':'Q_CLAIMED')}</span>
        :q.done?<button type="button" className="button button-primary" data-guide={discovery?'quest-claim-'+q.id:undefined} disabled={preview||busy} onClick={()=>discovery?onClaimDisc(q.id):onClaim(q.id)}>{I.t(discovery?'DISC_CLAIM':'Q_CLAIM')}</button>
        :<button type="button" className="button button-quiet" onClick={()=>go(activity)}>{I.t('PG_TO_ACTIVITY')} <span aria-hidden="true">↗</span></button>}
      </div>
     </div>
    </article>;
   })}</div>
   {discovery&&etapeCrypto&&<div className="quest-discovery-finish"><button type="button" className="button button-primary" onClick={()=>setFinish(true)}>{I.t('DISC_FINISH_OPEN')}</button></div>}
   {preview&&<p className="account-note">{I.t('PG_QUEST_CLAIM_NOTE')}</p>}
  </section>{disc?.txid_verified&&<section className="card"><button className="btn block" onClick={()=>setFinish(true)}>{I.t("TR_TITLE")} ↗</button></section>}{finish&&<window.DiscoveryFinish disc={disc} reload={loadDisc} onClose={()=>setFinish(false)}/>}
 </div>;
}

function BoostModule({type,hero=false}){
 return <window.IllustratedMark name={type} className={hero?'boost-module-art':'boost-module-icon'} size={hero?148:36}/>;
}
function DesignBoosts({items,buy,arm,buyingKey,togglingKey}){
 const {g}=window.useFA(),[key,setKey]=useState(items[0].key);
 const it=items.find(i=>i.key===key),def=D.BOOSTS[key],remaining=g.boosts[key]||0,armed=g.boostsArmed[key]===true;
 const needsProof=key==='catalyst'&&!g.onchainVerified, disabled=togglingKey!==null||(remaining<=0&&!armed)||(needsProof&&!armed);
 return <div className="boost-console">
  <aside className="boost-catalog" aria-label={I.t('PG_CATALOG')}>
   <h2 className="section-label">{I.t('PG_CATALOG')}</h2>
   <div className="boost-catalog-grid">{items.map(b=><button type="button" key={b.key} data-boost={b.key} className="boost-choice" aria-pressed={b.key===key} onClick={()=>setKey(b.key)}>
    <BoostModule type={b.key}/><span>{b.name}</span>
   </button>)}</div>
  </aside>
  <section className="boost-workbench" data-boost={key} aria-labelledby="boost-selected-title">
   <header className="boost-workbench-head">
    <div className="boost-module-stage"><BoostModule type={key} hero/></div>
    <div className="boost-workbench-intro"><span className="section-label">{I.t('PG_PACK')}</span><h2 id="boost-selected-title">{it.name}</h2><p>{it.desc}</p></div>
   </header>
   <dl className="boost-metrics">
    <div><dt>{I.t('PG_COST')}</dt><dd><img src="assets/fa-badge.webp" alt=""/>{num(def.cost)} FA</dd></div>
    <div><dt>{I.t('BO_PACK_CHARGES')}</dt><dd>{num(def.charges)}</dd></div>
    <div><dt>{I.t('PG_AVAILABLE_CHARGES')}</dt><dd>{window.FA_LOCAL_PREVIEW?'—':num(remaining)}</dd></div>
   </dl>
   <div className="boost-actions"><window.DesignDemoButton kind="boost" item={key} operation="purchase"/><button type="button" className="button button-primary boost-buy" disabled={!!buyingKey} onClick={()=>buy(key)}>{buyingKey===key?'…':I.t('BO_BUY',def.cost)}</button></div>
   <div className="boost-control">
    <div><h3 id="boost-activation-title">{I.t('PG_ACTIVATION')}</h3><p id="boost-activation-hint">{I.t(needsProof?'BO_NEED_VERIFIED':remaining<=0&&!armed?'BO_EMPTY_HINT':'BO_ARM_HINT')}</p></div>
    <button type="button" className="boost-switch" role="switch" aria-labelledby="boost-activation-title" aria-describedby="boost-activation-hint" aria-checked={armed} disabled={disabled} onClick={()=>arm(key)}>
     <span className="boost-switch-track" aria-hidden="true"/><span aria-hidden="true">{I.t(armed?'BO_STATE_ARMED':'BO_STATE_OFF')}</span>
    </button>
   </div>
  </section>
 </div>;
}

function DesignIdentity() {
  const { g, actions } = window.useFA();
  const links = [["lien","LINK_TITLE"],["parrainage","OP_REFERRAL_BTN"],["options","DA_SECURITY"]];
  const lpTier = g.lpTier === "G1" || g.lpTier === "G2" ? g.lpTier : null;
  const reduced = !!g.options?.reducedMotion || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const facts = [["PE_TITLE_TAB",g.playerTitle],["OP_ORDINAL",g.ordinalName]];
  return <section className="card account-identity profile-dossier" aria-labelledby="profile-identity-title">
    <header className="profile-id-hero">
      <div className="profile-id-emblem account-identity-model" aria-hidden="true">
        <img className="profile-emblem-fallback" src="assets/lp-logo3d-badge.webp" alt="" draggable="false"/>
        {!reduced && <window.Emblem3D/>}
      </div>
      <div className="profile-id-heading">
        <span className="section-label">{I.t("DA_IDENTITY")}</span>
        <h2 id="profile-identity-title">{g.playerName || g.ordinalName || "—"}</h2>
        {lpTier && <div className="profile-lp-chip" data-tier={lpTier}>
          {lpTier==="G1" && <window.LpBadge tier={lpTier} fa={g.lpFa} size={20} flat/>}
          <span>{I.t(lpTier==="G2"?"LP_TIER_G2":"LP_TIER_G1")}</span>
          {Number(g.lpFa)>0 && <small>{window.fmt(Number(g.lpFa))} FA</small>}
        </div>}
      </div>
    </header>
    <dl className="account-identity-stats profile-id-facts">{facts.map(([key,value])=><div key={key} className="profile-id-fact" data-empty={!value}>
      <dt>{I.t(key)}</dt><dd>{value || I.t("DA_PROFILE_UNSET")}</dd>
    </div>)}</dl>
    <nav className="design-identity-links" aria-label={I.t("DA_PROFILE_LINKS")}>{links.map(([v,k]) => <button type="button" className="button button-quiet" key={v} onClick={() => actions.setView(v)}>
      <span className="profile-link-icon" aria-hidden="true"><img src={"assets/nav-icons/citadel/"+v+".webp"} alt="" draggable="false"/></span>
      <span className="profile-link-name">{I.t(k)}</span>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
    </button>)}</nav>
  </section>;
}

const marketItemTones = {
  ruby_shard:'#ef8588', sapphire_plate:'#88aeff', quartz_lens:'#dfdcce', amber_cell:'#ffcb78',
  cobalt_spring:'#79c2ff', onyx_membrane:'#9ac6c6', jade_circuit:'#89d9a4', prism_matrix:'#bf9bf8',
  fury_core:'#ff976e', guardian_core:'#ffd588', overclock_core:'#71cde4', regen_core:'#87d5a1',
  feedback_core:'#b4a0fb', last_stand_core:'#ee939d',
};

function DesignModels({kind='relic',pilot=false,collection=false}) {
  const {actions}=window.useFA();
  const [selected,setSelected]=useState({});
  const core=kind==='core';
  const original=core?'guardian_core':'ruby_shard';
  const baseKeys=core?D.CORE_KEYS:D.RELIC_KEYS;
  const keys=pilot&&!collection?[original]:baseKeys;
  const key=keys.includes(selected[kind])?selected[kind]:keys[0];
  const dataKey=key;
  const tone=k=>marketItemTones[k];
  const prefix=core?'CORE_':'RELIC_';
  const Viewer=core?window.CoreViewer:window.RelicViewer;
  const Icon=core?window.CoreIcon:window.RelicIcon;
  const name=k=>I.t(prefix+k.toUpperCase());
  const cat=I.t(core?'MKT_TAB_CORES':'MKT_TAB_RELICS');
  const index=k=>String(keys.indexOf(k)+1).padStart(2,'0');
  const effect=core?window.FA_CORE_UI.coreDesc({core_id:dataKey,rarity:'Common'},I.t):I.t(prefix+dataKey.toUpperCase()+'_D');
  // React Bits is an optional presentation layer for the selected Prism Matrix only.
  const bits=!core&&key==='prism_matrix'?window.FA_REACT_BITS:null;
  const ArtifactCopy=bits?.MarketDetail||'div';
  const ArtifactTitle=bits?.MarketTitle||React.Fragment;
  return <section className={'market-archive'+(collection?' market-collection':'')} aria-labelledby="market-catalogue" style={{'--specimen':tone(key)}}>
    <header className="market-archive-head">
      <div><h2 id="market-catalogue" tabIndex={-1}>{I.t('DA_CATALOGUE')}</h2><p>{I.t('DA_CATALOGUE_HINT')}</p></div>
      <span className="market-inventory-count">{cat} <b>{I.t('MKT_ARCHIVE_COUNT',keys.length)}</b></span>
    </header>
    <div className="market-archive-body">
      {(!pilot||collection)&&<div className="market-specimen-tray" role="group" aria-label={cat}>
        {keys.map(k=><button key={k} type="button" className="market-specimen" style={{'--sample':tone(k)}} aria-pressed={k===key} aria-controls="market-specimen-sheet" onClick={()=>setSelected(old=>({...old,[kind]:k}))}>
          <span className="market-specimen-id" aria-hidden="true">{index(k)}</span>
          <span className="market-specimen-thumb" aria-hidden="true"><Icon type={k} rarity="Common" size={58}/></span>
          <strong>{name(k)}</strong>
        </button>)}
      </div>}
      <div className="market-artifact" id="market-specimen-sheet">
        <div className="market-display" aria-hidden="true">
          <span className="market-display-id">{index(key)} / {String(keys.length).padStart(2,'0')}</span>
          <span className="market-display-cross">+</span>
          <div className="market-display-reticle"/>
          <div className="market-display-plinth"/>
          <div className="market-display-model"><Viewer key={kind+key} type={key} rarity="Common" size={260}/></div>
        </div>
        <ArtifactCopy className="market-artifact-copy">
          <div className="market-artifact-caption"><span>{I.t('DA_OBJECT_SHEET')}</span><span className="market-rarity-chip">{window.rarityLabel('Common')}</span></div>
          <div aria-live="polite" aria-atomic="true">
            <h3><ArtifactTitle>{name(key)}</ArtifactTitle></h3>
            <div className="market-artifact-effect"><span>{I.t('MKT_ARCHIVE_EFFECT')}</span><p>{effect}</p></div>
          </div>
          <div className="market-artifact-foot">
            <small>{I.t(pilot?'MKT_PILOT_ROTATE':'DA_OBJECT_HINT')}</small>
            {!pilot&&<button type="button" className="market-forge-link" onClick={()=>actions.setView('forge')}>{I.t('NAV_FORGE')} <span aria-hidden="true">→</span></button>}
          </div>
        </ArtifactCopy>
      </div>
    </div>
  </section>;
}
Object.assign(window,{DesignQuests,DesignBoosts,DesignIdentity,DesignModels});

function DesignTower({score,run,children}){
 const {g}=window.useFA(),[picked,setPicked]=useState(null);
 const TU=window.FA_TOUR_UI;
 const tiers=TU.tiersView(score?.best_floor,score?.claimed_tiers);
 const next=score?TU.nextTier(score.best_floor):null;
 const tier=tiers.find(t=>t.floor===picked) || tiers.find(t=>t.floor===next?.floor) || tiers.findLast(t=>t.claimed) || tiers[0];
 const squad=(g.selected||[]).map(id=>(g.roster||[]).find(b=>b.id===id)).filter(Boolean);
 const claimed=tiers.filter(t=>t.claimed).length;
 function status(t){return !score?'TWR_REWARD_PREVIEW':t.claimed?'TWR_REWARD_CLAIMED':t.reached?'TWR_REWARD_REACHED':'TWR_REWARD_LOCKED';}
 return <div className="play-tower-layout tower-station">
   <section className="tower-ascent" aria-labelledby="tower-ascent-title">
    <div className="tower-ascent-head">
     <img src="assets/nav-icons/tour.png" alt="" width="52" height="52"/>
     <div><span className="tower-kicker">{I.t('TOUR_TITLE')}</span><h2 id="tower-ascent-title">{I.t('TWR_ASCENT')}</h2></div>
    </div>
    <div className="play-tower-status tower-gauges">
     <Fact label="PLAY_CURRENT_FLOOR" value={run?.floor??'—'}/>
     <Fact label="PLAY_BEST" value={score?.best_floor??'—'}/>
     {score&&<Fact label="TWR_NEXT_TIER" value={next?.floor??'—'}/>}
    </div>
    {(!run && (score||squad.length>0))&&<div className="play-tower-team">
     <h3 className="tower-kicker">{I.t('PLAY_TOUR_TEAM')}</h3>
     <div className="play-tower-portraits">{[0,1,2].map(j=>{const b=squad[j];return <div key={j} data-empty={!b}>
       <span aria-hidden="true">0{j+1}</span>{b?<><img src={window.NewInterface.entityArt(b)} alt=""/><strong>{D.displayName(b)}</strong></>:<strong>{I.t('TWR_SLOT_EMPTY')}</strong>}
      </div>;})}</div>
    </div>}
    {children||<p className="tower-unavailable">{I.t('TOUR_LOGIN')}</p>}
   </section>
   <section className="tower-ladder" aria-labelledby="tower-ladder-title">
     <header className="tower-ladder-head"><div><span className="tower-kicker">{I.t('TOUR_REWARDS')}</span><h2 id="tower-ladder-title">{I.t('TOUR_TIERS_TITLE')}</h2></div>{score&&<span className="tower-count">{I.t('TWR_CLAIM_COUNT',claimed,tiers.length)}</span>}</header>
     <div className="play-tier-grid" role="group" aria-labelledby="tower-ladder-title">{tiers.map(t=>
       <button key={t.floor} type="button" className="play-tier" aria-pressed={t.floor===tier.floor} aria-label={I.t('TOUR_FLOOR',t.floor)+' · '+I.t(status(t))}
         data-claimed={t.claimed} onClick={()=>setPicked(t.floor)}>
         <span>{I.t('PLAY_FLOOR')}</span><strong>{t.floor}</strong>{t.claimed&&<small aria-hidden="true">✓</small>}
       </button>)}</div>
     <div className="play-tier-detail" aria-live="polite">
       <div className="tower-reward-head"><h3>{I.t('TOUR_FLOOR',tier.floor)}</h3><span data-claimed={tier.claimed}>{I.t(status(tier))}</span></div>
       <div className="tower-reward-list">
        <div><span>FA</span><strong><window.TokenIcon s={18}/> {num(tier.fa)}</strong></div>
        {tier.silver>0&&<Fact label="PLAY_TICKETS_SILVER" value={<><TicketIcon s={23} /> {tier.silver}</>}/>}
        {tier.gold>0&&<Fact label="PLAY_TICKETS_GOLD" value={<><TicketIcon kind="gold" s={23} /> {tier.gold}</>}/>}
       </div>
     </div>
     {score&&!g.onchainVerified&&<p className="tower-wallet-note">{I.t('TOUR_TIERS_LOCKED')}</p>}
   </section>
 </div>;
}
window.DesignTower=DesignTower;
