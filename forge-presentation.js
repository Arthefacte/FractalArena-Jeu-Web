/* Forge fermée + jetons FA/FB réels. Le résultat est celui du serveur, jamais tiré ici. */
(()=>{
 let active=null;
 const once=fn=>{let done=false;return()=>{if(!done){done=true;fn?.();}};};
 const boostTypes = Object.freeze({
  xp_boost:{label:'BO_XP_NAME',color:'#ffbe59'},
  lucky_strike:{label:'BO_LUCKY_NAME',color:'#82e9f4'},
  momentum:{label:'BO_MOM_NAME',color:'#77dce8'},
  catalyst:{label:'BO_CAT_NAME',color:'#ffc168'},
 });
 function boostPresentation(key){
  if(typeof key!=='string'||!Object.hasOwn(boostTypes,key))return null;
  return {...boostTypes[key],image:window.FA_ASSET_URL('assets/quest-boost-icons/'+key+'.webp')};
 }
 function mountBoostOutput(output,asset,signal,t){
  if(signal.aborted)return;
  const illustration=document.createElement('img');illustration.className='forge-boost-object';
  illustration.alt='';illustration.draggable=false;illustration.src=asset.image;
  output.setAttribute('role','img');
  output.setAttribute('aria-label',t(asset.label));
  output.replaceChildren(illustration);
 }
 // Never substitute FA coins for fragments on devices without WebGL.
 function mountShardFallback(host,kind){
  const art=window.FA_ASSET_URL(kind==='core'?'assets/core-shard.webp':'assets/relic-shard.webp');
  const bits=Array.from({length:5},(_,i)=>{const img=document.createElement('img');img.src=art;img.alt='';img.className='forge-shard-fallback';img.style.setProperty('--shard-x',((i-2)*28)+'px');img.style.setProperty('--shard-skew',((i-2)*66)+'deg');img.style.setProperty('--shard-delay',(i*140)+'ms');return img;});
  host.replaceChildren(...bits);host.dataset.model='fallback';host.dataset.source=art;host.dataset.instances=String(bits.length);
  return {draw(){},dispose(){host.replaceChildren();}};
 }
 // Tickets use the game's existing illustrated assets, not gold FA coin meshes.
 // Draw on the same paused scene clock as the 3D token rain, and hide behind the hopper lip.
 function rankTicketFeed(opts){
  if(opts.mode!=='rank'||opts.success===false)return null;
  const payment=opts.rankPayment;
  const file=payment?.method==='silver'?'ticket-argent.svg':payment?.method==='gold'?'ticket-or.svg':null;
  if(!file)return null;
  const count=Number.isSafeInteger(payment.cost)&&payment.cost>0?Math.min(7,payment.cost):7;
  return {art:window.FA_ASSET_URL('assets/'+file),count,method:payment.method};
 }
 function recyclePresentation(opts){
  if(opts.mode!=="disenchant"||opts.success===false||!["relic","core"].includes(opts.kind))return null;
  const core=opts.kind==="core",item=opts.inputItem,receipt=opts.recycleResult;
  const art=(core?window.FA_CORE_ASSETS:window.FA_RELIC_ASSETS)?.thumb(core?item?.core_id:item?.type);
  if(!art||!Number.isSafeInteger(receipt?.fragments)||receipt.fragments<=0||!["C","B","A","S"].includes(receipt.rank))return null;
  return {art,count:1,model:"equipment",resultArt:window.FA_ASSET_URL(core?"assets/expedition-loot-thumb-cores.webp":"assets/expedition-loot-thumb-relics.webp"),fragments:receipt.fragments,rank:receipt.rank,label:core?"CORE_RECYCLE_YIELD":"FG_RECYCLE_RELIC_GAIN"};
 }
 function mountRecycleOutput(output,asset,signal,t){
  if(signal.aborted)return;
  const card=document.createElement("div"),img=document.createElement("img"),label=document.createElement("strong");
  card.className="forge-recycle-output";card.dataset.rank=asset.rank;
  img.src=asset.resultArt;img.alt="";img.draggable=false;
  const locale={FR:"fr-FR",EN:"en-GB",ZH:"zh-CN"}[window.FA_I18N.getLang()]||"fr-FR";
  label.textContent=t(asset.label,asset.fragments.toLocaleString(locale),asset.rank);card.append(img,label);output.replaceChildren(card);
 }
 function mountTicketRain(host,feed,signal,cues){
  if(signal.aborted)throw new DOMException('Aborted','AbortError');
  const equipment=feed.model==="equipment",offsets=[-76,43,-26,80,-50,16,58],dropSeconds=1.2,dropGap=.15;
  const bits=Array.from({length:feed.count},()=>{
   const img=document.createElement('img');img.className=equipment?'forge-equipment-drop':'forge-ticket-drop';img.alt='';img.draggable=false;img.src=feed.art;img.hidden=true;return img;
  });
  let disposed=false,received=false,landed=0;
  let entryX=0,entryTop=0,mouth=0,scale=1,size=52;
  const measure=()=>{
   const area=host.getBoundingClientRect(),hopper=host.parentElement.querySelector('.forge-hopper').getBoundingClientRect(),lip=host.parentElement.querySelector('.forge-crown').getBoundingClientRect();
   entryX=(hopper.left+hopper.right)/2-area.left;entryTop=hopper.top-area.top;
   scale=hopper.width/118;size=(equipment?80:52)*scale;mouth=Math.max(0,Math.min(area.height,lip.top-area.top-.5));
   host.style.clipPath=`inset(0px 0px ${area.height-mouth}px 0px)`;
  };
  host.replaceChildren(...bits);host.dataset.model=equipment?'equipment':'ticket';host.dataset.source=feed.art;host.dataset.instances=String(bits.length);
  const allReceivedAt=dropSeconds+(bits.length-1)*dropGap;
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(measure):null;
  observer?.observe(host);measure();
  const dispose=()=>{if(disposed)return;disposed=true;observer?.disconnect();signal.removeEventListener('abort',dispose);host.replaceChildren();host.toggleAttribute('data-received',false);host.style.removeProperty('clip-path');};
  signal.addEventListener('abort',dispose,{once:true});
  const draw=(seconds=0,phase='loading')=>{
   if(disposed)return;
   if(phase==='prepare'){while(landed<bits.length&&seconds>=dropSeconds+landed*dropGap){cues.onToken?.(landed);landed++;}}
   const nextReceived=(phase==='prepare'||phase==='act')&&seconds>=allReceivedAt;
   if(nextReceived!==received){received=nextReceived;host.toggleAttribute('data-received',received);if(received)cues.onReceived?.();}
   bits.forEach((img,i)=>{
    const p=(seconds-i*dropGap)/dropSeconds;img.hidden=phase!=='prepare'||p<0||p>1;if(img.hidden)return;
    const t=Math.max(0,Math.min(1,p)),start=-size,end=mouth+size+8;
    const alignAt=Math.sqrt(Math.max(.05,(entryTop-size-start)/(end-start))),u=Math.min(1,t/alignAt);
    const x=entryX+offsets[i]*scale*(1-u*u*(3-2*u)),y=start+(end-start)*t*t;
    const width=size*(equipment?1:1.5);img.style.width=width+'px';img.style.height=size+'px';
    img.style.transform=`translate(${x-width/2}px,${y-size/2}px) rotate(${(i%2?1:-1)*(18+(equipment?35:132)*t)}deg) rotateY(${(equipment?15:35)*Math.sin(t*Math.PI*2+i)}deg)`;
   });
  };
  return {draw,dispose};
 }
 function makeRankCard(card,role){
  const tile=document.createElement('div'),image=document.createElement('img'),label=document.createElement('span'),rank=document.createElement('b');
  tile.className='forge-rank-card';tile.dataset.role=role;tile.dataset.rank=card.rank||'C';
  image.alt='';image.draggable=false;if(card.art)image.src=window.FA_ASSET_URL(card.art);
  label.textContent=card.name;rank.textContent=card.rank;tile.append(image,label,rank);
  return tile;
 }
 function makeSacrificeTray(cards){
  const tray=document.createElement('div');
  tray.className='forge-rank-sacrifice';tray.setAttribute('aria-hidden','true');
  cards.forEach((card,j)=>{
   const slot=document.createElement('div'),heat=document.createElement('i');
   slot.className='forge-rank-altar';
   slot.style.setProperty('--burn-delay',j*170+'ms');
   heat.className='forge-rank-burn-edge';
   slot.append(makeRankCard(card,'sacrifice'),heat);
   for(let i=0;i<8;i++){
    const cinder=document.createElement('i');
    cinder.className='forge-rank-cinder';
    cinder.style.setProperty('--ember-x',((i*37)%77+10)+'%');
    cinder.style.setProperty('--ember-drift',((i*31)%66-33)+'px');
    cinder.style.setProperty('--ember-delay',(420+i*64)+'ms');
    slot.append(cinder);
   }
   tray.append(slot);
  });
  return tray;
 }
 function play(opts={}){
  active?.();const done=once(opts.onDone),t=(...args)=>window.FA_I18N.t(...args);
  const recycle=recyclePresentation(opts);
  // A recycle never spends FA. Invalid presentation data skips the scene, never shows coins.
  if(opts.mode==="disenchant"&&!recycle){done();return;}
  if(matchMedia('(prefers-reduced-motion:reduce)').matches||document.documentElement.dataset.reducedMotion==='true'){done();return;}
  const sound=window.FA_SFX?.scope?.();
  const relicCraft=opts.mode==='craft-relic'&&opts.kind==='relic'&&opts.success!==false&&opts.result;
  const coreCraft=opts.mode==='craft-core'&&opts.kind==='core'&&opts.success!==false&&opts.result;
  const fragmentCraft=relicCraft||coreCraft;
  const tickets=rankTicketFeed(opts);
  const boost=opts.kind==='boost'&&opts.success!==false?boostPresentation(opts.boostKey):null;
  const abort=new AbortController(),modal=document.createElement('dialog');let raf=0,last=0,elapsed=0,tokens,model,loaded=false,phase='loading',finished=false,openingAt=0,revealAt=0,intakeAt=null;
  modal.className='demo-dialog ni-forge-result';modal.dataset.sealed='true';if(recycle)modal.dataset.recycleRelease='true';if(boost)modal.dataset.boostRelease='true';modal.dataset.cardRelease=String(opts.kind==='entity'&&!!opts.result&&opts.success!==false);modal.setAttribute('aria-label',t('NAV_FORGE'));modal.style.setProperty('--demo-color','#da9a69');
  modal.innerHTML='<section class="demo-theatre demo-with-forge" data-phase="loading"><div class="demo-stage">'+window.FA_FORGE_MACHINE+'<div class="forge-release-glow" aria-hidden="true"></div><div class="demo-output"></div></div><div class="demo-live" role="status"></div><div class="demo-progress"><i></i></div></section><div class="ni-forge-controls"><button type="button" class="btn" data-forge="retry" hidden></button><button type="button" class="btn btn-elec" data-forge="skip"></button></div>';
  const theatre=modal.querySelector('.demo-theatre'),output=modal.querySelector('.demo-output'),status=modal.querySelector('.demo-live'),retry=modal.querySelector('[data-forge=retry]'),skip=modal.querySelector('[data-forge=skip]');
  const doors=[...theatre.querySelectorAll('.forge-door')], progress=modal.querySelector('.demo-progress i');
  const tokenHost=theatre.querySelector('.forge-token-rain');
  if(opts.result&&opts.success!==false&&['entity','relic','core'].includes(opts.kind)){
   const plume=document.createElement('div'),bits=document.createDocumentFragment();
   plume.className='forge-release-sparks';plume.setAttribute('aria-hidden','true');
   // Deterministic, light fan of sparks from the chamber; no new canvas or render loop.
   for(let i=0;i<22;i++){
    const spark=document.createElement('i'),spread=((i*7)%23-11)/11,height=48+(i*29)%112;
    spark.style.setProperty('--spark-x',Math.round(spread*(56+height*.65))+'px');
    spark.style.setProperty('--spark-y',-height+'px');
    spark.style.setProperty('--spark-delay',(((i*19)%13)*12)+'ms');
    spark.style.setProperty('--spark-life',(550+(i*43)%255)+'ms');
    spark.style.setProperty('--spark-angle',Math.round(spread*49)+'deg');
    if(i%5===0)spark.className='forge-release-star';
    bits.append(spark);
   }
   plume.append(bits);theatre.querySelector('.demo-stage').append(plume);
  }
  const rankScene=opts.mode==='rank'&&opts.success!==false&&opts.result&&opts.rankCards?.kept&&opts.rankCards.sacrificed?.length ? opts.rankCards : null;
  if(rankScene)theatre.querySelector('.demo-stage').append(makeSacrificeTray(rankScene.sacrificed));
  const inputCard=rankScene?makeRankCard(rankScene.kept,'keep'):opts.mode==='rarity'&&opts.inputCard;
  const equipmentInput=opts.mode==='equipment-upgrade'&&opts.inputItem&&opts.result&&opts.success!==false;
  let equipmentIntake,modelHost;
  if(equipmentInput){
   equipmentIntake=document.createElement('div');equipmentIntake.className='forge-gear-intake';
   equipmentIntake.inert=true;equipmentIntake.setAttribute('aria-hidden','true');
   equipmentIntake.style.setProperty('--gear-intake-rim',window.FA_DATA.RARITY_COLORS[opts.inputItem.rarity]||'#a8c4ca');
   theatre.querySelector('.demo-forge-machine').append(equipmentIntake);
  }
  if(inputCard){
   const intake=document.createElement('div'),fall=document.createElement('div');
   intake.className='forge-card-intake';intake.inert=true;intake.setAttribute('aria-hidden','true');
   fall.className='forge-card-fall';
   inputCard.classList.remove('sel','selectable');
   inputCard.querySelector('.sel-check')?.remove();
   for(const prop of ['--rx','--ry','--mx','--my'])inputCard.style.removeProperty(prop);
   for(const img of inputCard.querySelectorAll('img'))img.loading='eager';
   fall.append(inputCard);intake.append(fall);
   theatre.querySelector('.demo-forge-machine').append(intake);
  }
  const OPEN_AT=5032, DOOR_BEAT=850, DISPLAY_BEAT=1130, HOLD_BEAT=610;
  const INTAKE_BEAT=900, GEAR_INTAKE_START=1180, GEAR_INTAKE_BEAT=1030, MIN_FORGE_BEAT=1500;
  if(inputCard)theatre.style.setProperty('--forge-intake-beat',INTAKE_BEAT+'ms');
  if(equipmentInput)theatre.style.setProperty('--forge-gear-beat',GEAR_INTAKE_BEAT+'ms');
  const burnBeat=rankScene?1420+(rankScene.sacrificed.length-1)*170:0;
  let coinsAt=0,openAfter=OPEN_AT+burnBeat;
  const oldFocus=document.activeElement;
  const cleanup=()=>{if(finished)return;finished=true;abort.abort();cancelAnimationFrame(raf);sound?.dispose();tokens?.dispose();model?.dispose();document.removeEventListener('visibilitychange',visibility);modal.close();modal.remove();if(active===cleanup)active=null;oldFocus?.focus?.();done();};
  active=cleanup;
  function visibility(){last=0;if(document.hidden)sound?.stop();theatre.getAnimations({subtree:true}).forEach(a=>document.hidden?a.pause():a.play());}
  function setPhase(value){phase=value;theatre.dataset.phase=value;const reveal=value==='reveal'||value==='result';modal.dataset.sealed=String(!reveal);modal.style.setProperty('--demo-color',reveal?(boost?.color||opts.color||'#da9a69'):'#da9a69');output.inert=!reveal;output.setAttribute('aria-hidden',String(!reveal));status.textContent=reveal&&boost?t(boost.label):t(value==='loading'?'DEMO_LOADING':value==='prepare'?'DEMO_BEGIN':value==='act'?'DEMO_ACT':value==='opening'?'DEMO_OPENING_DOORS':opts.success===false?'FG_FUSE_FAIL':'DEMO_REVEAL');}
  function setRankStatus(key){if(rankScene)status.textContent=t(key);}
  skip.textContent=t('DEMO_SKIP');retry.textContent=t('DEMO_RETRY');
  skip.onclick=cleanup;modal.addEventListener('cancel',e=>{e.preventDefault();cleanup();});
  document.addEventListener('visibilitychange',visibility);setPhase('loading');document.body.append(modal);modal.showModal();
  function tick(now){
   if(finished)return;
   const dt=last?Math.max(0,now-last):0;last=now;
   if(!document.hidden&&loaded){
    elapsed+=dt;
    if(phase==='sacrifice'){
     if(elapsed>=burnBeat){
      coinsAt=elapsed;setPhase('prepare');setRankStatus('FORGE_RANK_SCENE_TOKENS');
     }
    }else if(phase==='opening'){
     // The card stays sealed even if the door movement is still running after a slow frame.
     if(elapsed-openingAt>=DOOR_BEAT&&!doors.some(door=>door.getAnimations().some(anim=>anim.transitionProperty==='transform'&&anim.playState!=='finished'&&anim.playState!=='idle'))){
      revealAt=elapsed;setPhase('reveal');sound?.play(opts.success===false?'forge_fizzle':'forge_reveal',window.FA_DATA.RARITY_ORDER?.[opts.result?.rarity]);
     }
    }else if(phase==='reveal'){
     if(elapsed-revealAt>=DISPLAY_BEAT)setPhase('result');
    }else if(phase==='result'){
     if(elapsed-revealAt>=DISPLAY_BEAT+HOLD_BEAT){cleanup();return;}
    }else if(phase==='prepare'&&(inputCard||equipmentInput)){
     const coinsReceived=tokenHost.hasAttribute('data-received');
     if(intakeAt===null&&(equipmentInput?elapsed>=GEAR_INTAKE_START:coinsReceived)){
      intakeAt=elapsed;
      if(equipmentIntake&&modelHost)equipmentIntake.append(modelHost);
      theatre.dataset.intake='dropping';setRankStatus('FORGE_RANK_SCENE_INTAKE');
     }else if(intakeAt!==null&&coinsReceived&&elapsed-intakeAt>=(equipmentInput?GEAR_INTAKE_BEAT:INTAKE_BEAT)){
      if(equipmentIntake&&modelHost)output.append(modelHost);
      theatre.dataset.intake='received';openAfter=Math.max(OPEN_AT+burnBeat,elapsed+MIN_FORGE_BEAT);setPhase('act');
     }
    }else if(elapsed>=openAfter){openingAt=elapsed;setPhase('opening');sound?.play('forge_doors');}
    else if(elapsed>=2380&&phase!=='act')setPhase('act');
    const ratio=phase==='opening'?Math.min(.81,.72+.09*((elapsed-openingAt)/DOOR_BEAT)):
     (phase==='reveal'||phase==='result')?Math.min(1,.81+.19*((elapsed-revealAt)/DISPLAY_BEAT)):Math.min(.72,.72*elapsed/openAfter);
    tokens?.draw(Math.max(0,elapsed-coinsAt)/1000,phase);if(!fragmentCraft||phase==="reveal"||phase==="result")model?.draw(elapsed/1000,ratio,phase);
    progress.style.transform=`scaleX(${ratio})`;
   }
   raf=requestAnimationFrame(tick);
  }
  async function prepare(){retry.hidden=true;setPhase('loading');try{
   if(recycle)tokens=mountTicketRain(tokenHost,recycle,abort.signal,{onToken:()=>sound?.play('equip'),onReceived:()=>sound?.play('forge_motor')});
   else if(tickets)tokens=mountTicketRain(tokenHost,tickets,abort.signal,{onToken:()=>sound?.play('equip'),onReceived:()=>sound?.play('forge_motor')});
   else try{
    const module=await import('./forge-tokens.mjs?v='+window.FA_ASSET_V);
    const feed=relicCraft?window.FA_RELIC_ASSETS.shards(opts.result.type)
     :coreCraft?window.FA_CORE_ASSETS.shards(opts.result.core_id)
     :window.FA_ASSET_URL('assets/jeton.glb');
    const cues={onToken:i=>sound?.play('forge_coin',i),onReceived:()=>sound?.play('forge_motor')};
    if(fragmentCraft){cues.fragments=true;cues.onToken=()=>sound?.play('forge_strike');}
    tokens=await module.mountForgeTokens(tokenHost,feed,abort.signal,cues);
   }catch(error){if(!fragmentCraft||finished)throw error;tokens=mountShardFallback(tokenHost,opts.kind);}
   if(finished){tokens.dispose();return;}
   if(recycle){mountRecycleOutput(output,recycle,abort.signal,t);}
   else if(boost){mountBoostOutput(output,boost,abort.signal,t);}
   else if(opts.result&&opts.success!==false){
    if(opts.kind==='relic'||opts.kind==='core'){
     const id=opts.kind==='core'?opts.result.core_id:opts.result.type;
     const assets=opts.kind==='core'?window.FA_CORE_ASSETS:window.FA_RELIC_ASSETS;
     const url=fragmentCraft?assets.craftPath(id):assets.path(id);
     if(!url)throw new Error('No equipment model: '+id);
     const host=modelHost=document.createElement('div');host.className='demo-model';output.replaceChildren(host);
     try{
      const renderer=await import('./demo-renderer.mjs');model=await renderer.mountModel(host,url,abort.signal,{painted:!!relicCraft&&assets.isPainted(id),pitch:relicCraft?assets.craftPitch(id):undefined});
     }catch(error){
      if(!fragmentCraft||finished)throw error;
      const img=document.createElement('img');img.className='demo-entity-image';img.alt='';img.src=relicCraft?assets.craftThumb(id):assets.thumb(id);host.dataset.model='fallback';host.replaceChildren(img);
     }
    }else if(opts.kind!=='boost'){const img=document.createElement('img');img.className='demo-entity-image';img.alt=window.FA_DATA.displayName(opts.result);img.src=window.FA_DATA.artFor(opts.result);output.style.setProperty('--forge-polish-art','url('+JSON.stringify(img.src)+')');output.replaceChildren(img);await img.decode().catch(()=>{});}
   }
   if(finished){model?.dispose();return;}loaded=true;last=0;setPhase(rankScene?'sacrifice':'prepare');
   setRankStatus('FORGE_RANK_SCENE_SACRIFICE');raf=requestAnimationFrame(tick);
  }catch(error){if(finished)return;tokens?.dispose();model?.dispose();tokens=null;model=null;status.textContent=t('DEMO_TOKEN_ERROR');retry.hidden=false;}}
  retry.onclick=prepare;prepare();
 }
 window.FA_FORGE_PRESENTATION={play,boostPresentation,recyclePresentation};
})();
