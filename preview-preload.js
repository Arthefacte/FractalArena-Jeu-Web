/* Local boot: stage and verify every playable static file before the intro. */
(function(){
 'use strict';
 if(window.FA_EQUIPMENT_PILOT||(!window.FA_LOCAL_PREVIEW&&!window.FA_LOCAL_CONNECTED))return;
 const CACHE='fa-local-resources-v1';
 const requested=(new URLSearchParams(location.search).get('lang')||'FR').toUpperCase();
 const lang=['FR','EN','ZH'].includes(requested)?requested:'FR';
 const labels={
  FR:{title:'Chargement du jeu',prepare:'Préparation des ressources…',files:'fichiers prêts',done:'Toutes les ressources sont prêtes',error:'Le chargement a été interrompu.',retry:'Réessayer'},
  EN:{title:'Loading the game',prepare:'Preparing resources…',files:'files ready',done:'All resources are ready',error:'Loading was interrupted.',retry:'Try again'},
  ZH:{title:'正在加载游戏',prepare:'正在准备资源…',files:'个文件已就绪',done:'所有资源已就绪',error:'加载已中断。',retry:'重试'},
 }[lang];
 const el=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value)n.textContent=value;return n;};
 const overlay=el('div','fa-preload');
 overlay.id='fa-preview-preload';overlay.lang=lang.toLowerCase();overlay.dataset.state='loading';
 const card=el('section','fa-preload-card');card.setAttribute('aria-labelledby','fa-preload-title');
 const mark=el('div','fa-preload-mark');mark.setAttribute('aria-hidden','true');
 const logo=el('img');logo.alt='';logo.src='assets/LOGO_cut.webp';mark.append(logo);
 const brand=el('div','fa-preload-brand','FRACTAL ARENA');
 const title=el('h1','fa-preload-title',labels.title);title.id='fa-preload-title';
 if (lang==='FR' && labels.title.startsWith('Ch')) {
  title.replaceChildren(el('span','fa-preload-tight-c','C'),document.createTextNode(labels.title.slice(1)));
 }
 const value=el('output','fa-preload-value','0 %');value.setAttribute('aria-hidden','true');
 const bar=el('div','fa-preload-bar');bar.setAttribute('role','progressbar');bar.setAttribute('aria-labelledby',title.id);
 bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','100');bar.setAttribute('aria-valuenow','0');
 const fill=el('i');bar.append(fill);
 const detail=el('p','fa-preload-detail',labels.prepare);
 const failure=el('p','fa-preload-failure');failure.setAttribute('role','alert');failure.hidden=true;
 const retry=el('button','fa-preload-retry',labels.retry);retry.type='button';retry.hidden=true;
 card.append(mark,brand,title,value,bar,detail,failure,retry);overlay.append(card);document.body.append(overlay);
 document.documentElement.classList.add('fa-preload-active');
 const fmt=new Intl.NumberFormat(lang==='ZH'?'zh-CN':lang==='EN'?'en':'fr-FR');
 const paint=(pct,n,total)=>{
  value.textContent=pct+' %';bar.setAttribute('aria-valuenow',String(pct));fill.style.width=pct+'%';
  detail.textContent=pct===100?labels.done:total?fmt.format(n)+' / '+fmt.format(total)+' '+labels.files:labels.prepare;
 };
 async function control(){
  if(!navigator.serviceWorker||!window.caches)throw Error('Resource cache unavailable');
  await navigator.serviceWorker.register('/preview-preload-sw.js',{scope:'/',updateViaCache:'none'});
  if(navigator.serviceWorker.controller)return;
  await new Promise((resolve,reject)=>{
   const ready=()=>{if(navigator.serviceWorker.controller){clearTimeout(timer);navigator.serviceWorker.removeEventListener('controllerchange',ready);resolve();}};
   const timer=setTimeout(()=>{navigator.serviceWorker.removeEventListener('controllerchange',ready);reject(Error('Resource cache did not start'));},12000);
   navigator.serviceWorker.addEventListener('controllerchange',ready);ready();
  });
 }
 async function warm(){
  const res=await fetch('/preview-assets.json',{cache:'no-store',signal:AbortSignal.timeout(15000)});
  if(!res.ok)throw Error('Asset manifest unavailable');
  const manifest=await res.json();
  const files=Array.isArray(manifest.files)?manifest.files.filter(f=>!/^\/assets\/(equipment-pilots|relics|cores)\//.test(f.path)):null;
  if(!Array.isArray(files)||!files.length||files.some(f=>!f.path?.startsWith('/')||f.path.startsWith('//')||
    !Number.isSafeInteger(f.bytes)||f.bytes<=0||!f.stamp))throw Error('Invalid asset manifest');
  const total=files.reduce((n,f)=>n+f.bytes,0),cache=await caches.open(CACHE);
  // Cache entries stay individually reusable when network/storage interrupts a run.
  const stored=new Map((await cache.keys()).map(r=>[new URL(r.url).pathname,r]));
  let bytes=0,count=0,next=0,error=null,queued=false;
  const update=()=>{
   if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;if(overlay.dataset.state==='loading')paint(Math.min(99,Math.floor(bytes/total*100)),count,files.length);});}
  };
  const jobs=[];
  for(const file of files){
   const key=stored.get(file.path);
   const found=key&&await cache.match(key);
   if(found?.headers.get('X-FA-Asset-Stamp')===file.stamp){bytes+=file.bytes;count++;}
   else jobs.push(file);
   stored.delete(file.path);
   update();
  }
  await Promise.all([...stored.values()].map(key=>cache.delete(key)));
  async function download(){
   while(!error&&next<jobs.length){
    const f=jobs[next++];
    try{
     const r=await fetch(f.path+'?faPreload=1',{cache:'no-store',signal:AbortSignal.timeout(60000)});
     if(!r.ok||r.headers.get('X-FA-Asset-Stamp')!==f.stamp||!r.body)throw Error('Resource changed or unavailable: '+f.path);
     const reader=r.body.getReader(),chunks=[];let n=0;
     try{for(;;){const part=await reader.read();if(part.done)break;n+=part.value.byteLength;chunks.push(part.value);bytes+=part.value.byteLength;update();}}finally{reader.releaseLock();}
     if(n!==f.bytes)throw Error('Incomplete resource: '+f.path);
     await cache.put(f.path,new Response(new Blob(chunks),{headers:r.headers}));
     count++;update();
    }catch(err){error ||= err;}
   }
  }
  await Promise.all(Array.from({length:Math.min(jobs.length,5)},download));
  if(error)throw error;
  if(count!==files.length||bytes!==total)throw Error('Incomplete file set');
  return count;
 }
 let started=false;
 window.FA_PREVIEW_BOOT={
  start(enter){
   if(started)return;started=true;
   async function run(){
    retry.hidden=true;failure.hidden=true;overlay.dataset.state='loading';paint(0,0,0);
    try{
     await control();
     const size=await warm();
     overlay.dataset.state='ready';paint(100,size,size);
     await new Promise(resolve=>setTimeout(resolve,320));
     const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
     // The separate cinematic still waits for its own decoded images/GPU scene.
     const stop=window.DesignOpening.start({lang,reducedMotion,onDone:enter});
     if(typeof stop!=='function')throw Error('Opening unavailable');
     overlay.remove();document.documentElement.classList.remove('fa-preload-active');
    }catch(err){
     console.error('Fractal Arena preview preload:',err);
     overlay.dataset.state='error';failure.textContent=labels.error;failure.hidden=false;retry.hidden=false;retry.focus();
    }
   }
   retry.addEventListener('click',run);
   run();
  }
 };
})();

