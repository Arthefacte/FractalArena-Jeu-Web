(function(){
 'use strict';
 let active=null,sequence=0;
 document.addEventListener('visibilitychange',()=>{if(active)active.last=performance.now();});
 const durations={invoke:6800,fusion:6800,disenchant:6400,purchase:4200,reroll:6400};
 const operations=Object.keys(durations),kinds=['entity','relic','core','boost'];
 const boostKeys={xp_boost:'BO_XP_NAME',lucky_strike:'BO_LUCKY_NAME',momentum:'BO_MOM_NAME',catalyst:'BO_CAT_NAME'};
 const boostGlyphs={xp_boost:'×2',lucky_strike:'✧',momentum:'↗',catalyst:'⇄'};
 function normalize(config){
  const D=window.FA_DATA,c={...config};c.operation=operations.includes(c.operation)?c.operation:'invoke';c.kind=kinds.includes(c.kind)?c.kind:'entity';
  if(c.kind==='boost')c.operation='purchase';if(c.kind==='entity'&&c.operation==='disenchant')c.operation='invoke';if(c.kind!=='entity'&&c.operation==='reroll')c.operation='invoke';
  if(c.operation==='purchase'&&c.kind==='entity')c.kind='relic';
  c.rarity=D.RARITY_LIST.includes(c.rarity)?c.rarity:'Common';if(c.operation==='fusion'&&c.rarity==='Legendary')c.rarity='Epic';if(c.operation==='invoke'&&c.kind==='entity')c.rarity='Common';
  const list=c.kind==='entity'?Object.keys(D.TYPE_LABEL):c.kind==='relic'?D.RELIC_KEYS:c.kind==='core'?D.CORE_KEYS:Object.keys(D.BOOSTS);if(!list.includes(c.item))c.item=list[0];
  c.rank=D.RANK_LIST.includes(c.rank)?c.rank:'C';
  if(c.kind==='entity'&&c.operation==='fusion'&&!Object.hasOwn(D.TYPE_LABEL,c.secondary))c.secondary=Object.keys(D.TYPE_LABEL).find(type=>type!==c.item);
  c.outcome=c.operation==='fusion'&&c.kind==='entity'&&c.outcome==='failure'?'failure':'success';return c;
 }
 function name(c,UI){return c.kind==='entity'?(c.operation==='fusion'&&c.outcome==='success'&&c.item!==c.secondary?FA_DATA.displayName({type:c.item,fusion_art:{primary:c.item,secondary:c.secondary}}):FA_DATA.TYPE_LABEL[c.item]):UI.t(c.kind==='boost'?boostKeys[c.item]:(c.kind==='relic'?'RELIC_':'CORE_')+c.item.toUpperCase());}
 function rule(c){return c.operation==='purchase'?'DEMO_PURCHASE_RULE':c.operation==='disenchant'?'DEMO_DISENCHANT_RULE':c.operation==='reroll'?'DEMO_REROLL_RULE':c.operation==='fusion'?(c.kind==='entity'?'DEMO_ENTITY_FUSE':'DEMO_OBJECT_FUSE'):c.kind==='entity'?'DEMO_ENTITY_INV':'DEMO_INV_OBJECT';}
 function resultKey(c){return c.operation==='purchase'?'DEMO_PURCHASE_DONE':c.operation==='disenchant'?'DEMO_DISSOLVED':c.operation==='reroll'?'DEMO_REROLL_DONE':c.operation==='fusion'?(c.outcome==='failure'?'DEMO_FAILURE':'DEMO_SUCCESS'):c.kind==='entity'?'DEMO_INVOKE_DONE':'DEMO_OBJECT_DONE';}
 function outputRarity(c){return c.operation==='fusion'&&c.outcome==='success'?FA_DATA.RARITY_UPGRADE[c.rarity]:c.rarity;}
 function dispose(){if(!active)return;active.abort.abort();cancelAnimationFrame(active.raf);active.controller?.dispose();active.tokens?.dispose();active=null;}
 function close(){const modal=document.getElementById('visual-demo');dispose();if(modal?.open)modal.close();}
 function open(config,state,UI){
  let modal=document.getElementById('visual-demo');if(!modal){modal=document.createElement('dialog');modal.id='visual-demo';document.body.append(modal);modal.addEventListener('close',()=>{if(!modal.open)dispose();});modal.addEventListener('click',e=>{if(e.target===modal)close();});}
  dispose();const c=normalize(config),id=++sequence,abort=new AbortController();
  const inst=active={id,c,state,UI,abort,modal,raf:0,elapsed:0,time:0,last:0,paused:false,phase:'loading',controller:null,tokens:null,ready:false,reduced:state.reducedMotion||matchMedia('(prefers-reduced-motion:reduce)').matches};
  const t=UI.t,e=UI.esc,out=outputRarity(c);
  const items=c.kind==='entity'?Object.keys(FA_DATA.TYPE_LABEL):c.kind==='relic'?FA_DATA.RELIC_KEYS:c.kind==='core'?FA_DATA.CORE_KEYS:Object.keys(FA_DATA.BOOSTS);
  const rarities=c.operation==='fusion'?FA_DATA.RARITY_LIST.slice(0,3):c.kind==='entity'&&c.operation==='invoke'?['Common']:FA_DATA.RARITY_LIST;
  const inputs=c.operation==='fusion'?(c.kind==='entity'?2:3):c.operation==='disenchant'||c.operation==='reroll'?1:0;
  const fusion=c.kind==='entity'&&c.operation==='fusion'&&c.outcome==='success'&&c.item!==c.secondary;
  const fusionOutput=fusion?`<img class="demo-entity-image" src="${FA_DATA.artFor({type:c.item,rank:c.rank,fusion_art:{primary:c.item,secondary:c.secondary}})}" alt="${e(name(c,UI))}" decoding="async">`:'';
  const output=c.kind==='entity'?(fusionOutput||UI.entityImage(c.item,'demo-entity-image').replace('loading="lazy"','loading="eager"')):c.kind==='boost'?`<div class="demo-boost-glyph">${boostGlyphs[c.item]}</div>`:`<div class="demo-model" data-model="loading"><div class="demo-object-loading">${UI.icon(c.kind==='relic'?'team':'forge')}</div></div>`;
  const tokens=Array.from({length:c.operation==='fusion'?inputs:0},(_,i)=>`<div class="demo-input" style="--slot:${i};--input-x:${inputs===2?(i===0?-125:125):[-145,0,145][i]}px;--input-y:${inputs===3&&i===1?-110:10}px">${c.kind==='entity'?UI.entityImage(i===1?c.secondary:c.item):`<span class="demo-input-object">${c.kind==='relic'?'◇':'⬡'}</span>`}<span>${i+1}</span></div>`).join('');
  const forge=c.operation!=='purchase';
  const machine=forge?`<div class="demo-forge-machine" aria-hidden="true"><div class="forge-exhaust exhaust-left"></div><div class="forge-exhaust exhaust-right"></div><div class="forge-crown"><i></i><span class="forge-brand"><img class="forge-machine-logo" src="${UI.asset('assets/LOGO_cut.webp')}" alt="" width="20" height="20"></span><i></i></div><div class="forge-hopper"></div><div class="forge-shell"><div class="forge-vent vent-left"></div><div class="forge-vent vent-right"></div><div class="forge-chamber"><div class="forge-energy"></div><div class="forge-door door-left"><i></i></div><div class="forge-door door-right"><i></i></div></div><span class="forge-lamp lamp-left"></span><span class="forge-lamp lamp-right"></span><div class="forge-sill"></div></div><div class="forge-platform"></div><div class="forge-steam steam-left"></div><div class="forge-steam steam-right"></div></div><div class="forge-token-rain" data-model="loading" aria-hidden="true"></div>`:'';
  let metrics='';
  if(c.operation==='disenchant'){const gross=(c.kind==='relic'?FA_DATA.RELIC_BUYBACK:FA_DATA.CORE_BUYBACK)[c.rarity],fee=FA_DATA.DISENCHANT_FEE;metrics=`<div class="demo-return"><div><span>${t('DEMO_BASE_VALUE')}</span><b>${gross.toLocaleString(state.lang==='FR'?'fr-FR':state.lang==='ZH'?'zh-CN':'en-GB')} FA</b></div><div><span>${t('DEMO_FEE')}</span><b>−${fee} FA</b></div><div><span>${t('DEMO_NET')}</span><b>${(gross-fee).toLocaleString(state.lang==='FR'?'fr-FR':state.lang==='ZH'?'zh-CN':'en-GB')} FA</b></div></div>`;}
  else if(c.operation==='fusion'&&c.outcome==='failure')metrics=`<p class="demo-outcome-note">${t('DEMO_UNCHANGED')}</p>`;
  else if(c.operation==='reroll')metrics=`<p class="demo-outcome-note">${t('DEMO_NO_NEW_STATS')}</p>`;
  modal.className='demo-dialog';modal.dataset.sealed='true';modal.style.setProperty('--demo-color','#da9a69');
  modal.innerHTML=`<button class="dialog-close icon-button" data-preview-action="close" aria-label="${t('DEMO_CLOSE')}">${UI.icon('close')}</button><header class="demo-heading"><span class="section-label">${t('DEMO_LABEL')} <i></i> ${t('DEMO_'+c.kind.toUpperCase())}</span><h2>${t('DEMO_'+c.operation.toUpperCase())}</h2><p>${t('DEMO_NOTE')}</p></header><div class="demo-layout"><section class="demo-theatre demo-${c.operation}${forge?' demo-with-forge':''}" data-phase="loading" data-outcome="${c.outcome}"><div class="demo-stage">${machine}<div class="demo-orbit orbit-one"></div><div class="demo-orbit orbit-two"></div><div class="demo-orbit orbit-three"></div><div class="demo-axis"></div><div class="demo-particles" aria-hidden="true">${Array.from({length:16},(_,i)=>`<i style="--angle:${i*22.5}deg;--radius:${105+(i%4)*22}px;--delay:${(i%5)*.12}s"></i>`).join('')}</div><div class="demo-inputs" aria-hidden="true">${tokens}</div><div class="demo-output">${output}</div><div class="demo-scan"></div><div class="demo-purchase-frame"></div><div class="demo-burst"></div><div class="demo-dust" aria-hidden="true">✧</div></div><div class="demo-live" role="status" aria-live="polite">${t('DEMO_LOADING')}</div><div class="demo-progress" role="presentation"><i></i></div><div class="demo-steps" aria-hidden="true"><span>01 ${t('DEMO_BEGIN')}</span><span>02 ${t('DEMO_ACT')}</span><span>03 ${t('DEMO_REVEAL')}</span></div><section class="demo-result" aria-live="polite"><span class="section-label">${t('DEMO_CHOSEN')}</span><h3>${t(resultKey(c))}</h3><div class="demo-result-object"><strong>${e(name(c,UI))}</strong>${c.kind!=='boost'&&c.operation!=='disenchant'?`<span class="demo-rarity">${t('DEMO_'+out.toUpperCase())}</span>`:''}</div>${metrics}</section></section><aside class="demo-controls"><div class="demo-choice"><div class="demo-secret-note"><span class="section-label">${t('DEMO_SEALED')}</span><p>${t('DEMO_SEALED_BODY')}</p></div><div class="demo-select-grid"><label>${t('DEMO_CHOSEN')}<select data-preview-select="item">${items.map(item=>`<option value="${item}" ${item===c.item?'selected':''}>${e(c.kind==='entity'?FA_DATA.TYPE_LABEL[item]:name({...c,item},UI))}</option>`).join('')}</select></label>${c.kind==='entity'&&c.operation==='fusion'?`<label>${t('FG_SACRIFICED')}<select data-preview-select="secondary">${Object.keys(FA_DATA.TYPE_LABEL).map(type=>`<option value="${type}" ${type===c.secondary?'selected':''}>${e(FA_DATA.TYPE_LABEL[type])}</option>`).join('')}</select></label><label>${t('FG_RANK')}<select data-preview-select="rank">${FA_DATA.RANK_LIST.map(rank=>`<option value="${rank}" ${rank===c.rank?'selected':''}>${rank}</option>`).join('')}</select></label>`:''}${c.kind!=='boost'?`<label>${t('DEMO_RARITY')}<select data-preview-select="rarity" ${rarities.length===1?'disabled':''}>${rarities.map(r=>`<option value="${r}" ${r===c.rarity?'selected':''}>${t('DEMO_'+r.toUpperCase())}</option>`).join('')}</select></label>`:''}</div>${c.operation==='fusion'&&c.kind==='entity'?`<div class="demo-scenario"><span class="section-label">${t('DEMO_SCENARIO')}</span><div class="tabs">${['success','failure'].map(v=>`<button class="tab ${c.outcome===v?'active':''}" data-preview-action="scenario" data-value="${v}" aria-pressed="${c.outcome===v}">${t('DEMO_'+v.toUpperCase()+'_BTN')}</button>`).join('')}</div></div>`:''}</div><div class="demo-rule"><span class="section-label">${t(inputs?'DEMO_INPUTS':'DEMO_RESULT')}</span><p>${t(rule(c))}</p></div><p class="demo-load-error" hidden></p><button class="button demo-token-retry" data-preview-action="retry" hidden>${t('DEMO_RETRY')}</button><div class="demo-buttons"><button class="button button-primary" data-preview-action="replay" disabled>${UI.icon('arrow')}${t('DEMO_REPLAY')}</button><button class="button button-quiet" data-preview-action="pause" disabled>${t('DEMO_PAUSE')}</button><button class="demo-skip" data-preview-action="skip" disabled>${t('DEMO_SKIP')}</button></div>${inst.reduced?`<p class="demo-reduced">${t('DEMO_STATIC')}</p>`:''}</aside></div>`;
  phase(inst,'loading');
  if(!modal.open)modal.showModal();modal.scrollTop=0;
  modal.querySelectorAll('[data-preview-action]').forEach(button=>button.addEventListener('click',()=>{
   const action=button.dataset.previewAction;if(action==='close')return close();if(!active||active.id!==id)return;
   if(action==='retry')return open(c,state,UI);if(action==='scenario')return open({...c,outcome:button.dataset.value},state,UI);
   if(action==='replay'){(inst.animations||[]).forEach(a=>a.play());inst.animations=[];inst.elapsed=0;inst.time=0;inst.last=performance.now();inst.paused=false;phase(inst,'loading');void modal.offsetWidth;phase(inst,inst.reduced?'result':'prepare');modal.scrollTop=0;modal.querySelector('.demo-theatre').classList.remove('demo-paused');modal.querySelector('[data-preview-action=pause]').textContent=t('DEMO_PAUSE');}
   if(action==='skip'){(inst.animations||[]).forEach(a=>a.play());inst.animations=[];inst.paused=false;modal.querySelector('.demo-theatre').classList.remove('demo-paused');modal.querySelector('[data-preview-action=pause]').textContent=t('DEMO_PAUSE');inst.elapsed=durations[c.operation];phase(inst,'result');}
   if(action==='pause'){if(!inst.paused)advance(inst,performance.now());inst.paused=!inst.paused;inst.last=performance.now();if(inst.paused){inst.animations=modal.querySelector('.demo-theatre').getAnimations({subtree:true});inst.animations.forEach(a=>a.pause());}else{(inst.animations||[]).forEach(a=>a.play());inst.animations=[];}modal.querySelector('.demo-theatre').classList.toggle('demo-paused',inst.paused);button.textContent=t(inst.paused?'DEMO_RESUME':'DEMO_PAUSE');}
  }));
  modal.querySelectorAll('[data-preview-select]').forEach(select=>select.addEventListener('change',()=>open({...c,[select.dataset.previewSelect]:select.value},state,UI)));
  const ready=()=>{if(active?.id!==id||abort.signal.aborted)return;inst.ready=true;inst.last=performance.now();modal.querySelectorAll('.demo-buttons button').forEach(b=>b.disabled=false);phase(inst,inst.reduced?'result':'prepare');inst.raf=requestAnimationFrame(time=>tick(inst,time));};
  const jobs=[];
  if(forge){
   const host=modal.querySelector('.forge-token-rain');
   jobs.push(import('./forge-tokens.mjs').then(m=>m.mountForgeTokens(host,UI.asset('assets/jeton.glb'),abort.signal)).then(controller=>{if(active?.id!==id){controller.dispose();return;}inst.tokens=controller;}).catch(error=>{if(error.name==='AbortError'||active?.id!==id)throw error;host.dataset.model='failed';const notice=modal.querySelector('.demo-load-error');notice.hidden=false;notice.textContent=t('DEMO_TOKEN_ERROR');modal.querySelector('.demo-token-retry').hidden=false;throw error;}));
  }
  if(c.kind==='relic'||c.kind==='core'){
   const assets=c.kind==='relic'?window.FA_RELIC_ASSETS:window.FA_CORE_ASSETS;
   const host=modal.querySelector('.demo-model'),url=assets.path(c.item);
   jobs.push(import('./demo-renderer.mjs').then(m=>m.mountModel(host,url,abort.signal)).then(controller=>{if(active?.id!==id){controller.dispose();return;}inst.controller=controller;}).catch(error=>{if(error.name==='AbortError'||active?.id!==id)return;host.dataset.model='failed';host.innerHTML=`<span class="demo-fallback-name">${e(name(c,UI))}</span>`;const notice=modal.querySelector('.demo-load-error');notice.hidden=false;notice.textContent=t('DEMO_NO_MODEL');}));
  }else{
   const image=modal.querySelector('.demo-output img');if(image&&!image.complete)jobs.push(new Promise(resolve=>{image.addEventListener('load',resolve,{once:true});image.addEventListener('error',resolve,{once:true});}));
  }
  Promise.all(jobs).then(ready).catch(()=>{});

 }
 function phase(inst,next){
  if(active?.id!==inst.id)return;inst.phase=next;
  const el=inst.modal.querySelector('.demo-theatre'),revealed=next==='reveal'||next==='result';
  el.dataset.phase=next;inst.modal.dataset.sealed=String(!revealed);inst.tokens?.draw(inst.elapsed/1000,next);
  inst.modal.style.setProperty('--demo-color',revealed?FA_DATA.RARITY_COLORS[outputRarity(inst.c)]||'#da9a69':'#da9a69');
  for(const node of inst.modal.querySelectorAll('.demo-select-grid,.demo-scenario,.demo-result')){node.inert=!revealed;node.setAttribute('aria-hidden',String(!revealed));}
  const output=el.querySelector('.demo-output'),visible= revealed&&inst.c.operation!=='disenchant';output.inert=!visible;output.setAttribute('aria-hidden',String(!visible));
  const index={loading:-1,prepare:0,act:1,reveal:2,result:2}[next];el.querySelectorAll('.demo-steps>span').forEach((e,i)=>e.classList.toggle('active',i===index));
  el.querySelector('.demo-live').textContent=inst.UI.t({loading:'DEMO_LOADING',prepare:'DEMO_BEGIN',act:'DEMO_ACT',reveal:'DEMO_REVEAL',result:'DEMO_FINISHED'}[next]);
 }
 function advance(inst,time){const delta=inst.last?Math.max(0,time-inst.last):0;inst.last=time;
  if(!document.hidden&&!inst.paused){inst.time+=delta/1000;if(inst.phase!=='result'){inst.elapsed+=delta;const p=inst.reduced?1:Math.min(1,inst.elapsed/durations[inst.c.operation]);const next=p>=1?'result':p>=.74?'reveal':p>=.35?'act':'prepare';if(next!==inst.phase)phase(inst,next);}const progress=inst.phase==='result'?1:Math.min(1,inst.elapsed/durations[inst.c.operation]);inst.modal.querySelector('.demo-progress i').style.transform=`scaleX(${progress})`;inst.controller?.draw(inst.reduced?0:inst.time,progress,inst.phase);inst.tokens?.draw(inst.elapsed/1000,inst.phase);}
 }
 function tick(inst,time){if(active?.id!==inst.id||inst.abort.signal.aborted)return;advance(inst,time);inst.raf=requestAnimationFrame(t=>tick(inst,t));}
 window.DesignDemo={open,close,normalize};
})();
