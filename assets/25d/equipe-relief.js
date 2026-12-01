/* Relief 2,5D des socles et combats. Images de collection hors de ce parcours.
 * Le canevas reprend le cadrage, l'orientation et l'ombre du détourage affiché.
 * Le sprite reste disponible pendant le chargement et en cas de perte WebGL.
 */
(() => {
  'use strict';
  if (window.__faRelief25d) return;
  const hosts = '.team25 .stage-slot, .team-stage .stage-slot, .combat-stage, .ni-fighter .duel-motion';
  const imageSelector = 'img.stage-entity, img.ni-fighter-art';
  const sourcePattern = /(?:^|\/)assets\/entities\/(?:fusions\/((?:hbit|block|genesis|ledger|network|miner)-(?:hbit|block|genesis|ledger|network|miner)-[CBAS])|original-ranks\/((?:hashbyte|block|genesis|ledger|network|miner)-[CBAS])|(?:miner-articulated\/)?([A-Za-z]+))\.webp(?:\?|$)/;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mounted = new Map();
  window.__faRelief25d = mounted;
  let modulePromise, frame = 0, planned = 0, last = 0;
  const load = () => modulePromise ||= import('./relief.js?v='+(window.FA_ASSET_V || '448')).catch(() => {modulePromise=null;return null;});
  const getImage = host => host.querySelector(imageSelector);
  const keyOf = img => {const match=(img?.getAttribute('src')||'').match(sourcePattern);return match && (match[1]||match[2]||match[3]);};
  const motionReduced = () => reduced.matches || document.documentElement.dataset.reducedMotion === 'true';

  function fit(host, entry) {
    const img = getImage(host), canvas = entry.vue.renderer?.domElement;
    if (!img || !canvas || !img.naturalWidth) return;
    const style = getComputedStyle(img), w=img.offsetWidth, h=img.offsetHeight;
    if (!w || !h) return;
    const scale=Math.min(w/img.naturalWidth,h/img.naturalHeight), dw=img.naturalWidth*scale, dh=img.naturalHeight*scale;
    const position=style.objectPosition.split(' ').map(parseFloat);
    const left=img.offsetLeft+(w-dw)*(Number.isFinite(position[0])?position[0]/100:.5);
    const top=img.offsetTop+(h-dh)*(Number.isFinite(position[1])?position[1]/100:.5);
    const width=Math.max(1,Math.round(dw)), height=Math.max(1,Math.round(dh));
    // Le plan de 6,5 unités occupe exactement la surface naturelle du sprite.
    const stamp=[left,top,width,height,style.transform,style.filter].join('|');
    if(entry.frame===stamp)return;
    entry.frame=stamp;
    Object.assign(canvas.style,{position:'absolute',left:left+'px',top:top+'px',width:width+'px',height:height+'px',zIndex:'3',pointerEvents:'none',transform:style.transform,filter:style.filter,transformOrigin:'50% 50%'});
    canvas.style.transformOrigin=style.transformOrigin;
    const camera=entry.vue.camera;
    camera.left=-3.25;camera.right=3.25;camera.top=3.25;camera.bottom=-3.25;camera.updateProjectionMatrix();
    entry.vue.renderer.setSize(width,height,false);
    entry.vue.draw(0);
  }

  function unmount(host) {
    const entry=mounted.get(host);if(!entry)return;
    mounted.delete(host);sizes.unobserve(host);entry.events.abort();entry.vue.dispose();
  }

  async function mount(host,key) {
    const module=await load();
    if(!module||!document.contains(host)||keyOf(getImage(host))!==key||motionReduced())return;
    let entry=mounted.get(host);
    if(!entry){
      const vue=new module.EntityRelief(host,()=>getImage(host)?.getAttribute('src'));
      entry={vue,key:null,img:null,frame:null,events:new AbortController()};
      mounted.set(host,entry);sizes.observe(host);
      const options={signal:entry.events.signal};
      host.addEventListener('pointermove',event=>{const b=host.getBoundingClientRect();vue.pointer.set((event.clientX-b.left)/b.width*2-1,(event.clientY-b.top)/b.height*2-1);},options);
      host.addEventListener('pointerleave',()=>vue.pointer.set(0,0),options);
      host.addEventListener('load',()=>{entry.frame=null;fit(host,entry);}, {...options,capture:true});
    }
    const img=getImage(host);
    if(entry.key!==key||entry.img!==img){entry.key=key;entry.img=img;entry.frame=null;await entry.vue.setEntity(key);}
    if(mounted.get(host)!==entry)return;
    fit(host,entry);animate();
  }

  function synchronize() {
    for(const host of [...mounted.keys()])if(!document.contains(host)||!keyOf(getImage(host))||motionReduced())unmount(host);
    if(motionReduced())return;
    for(const host of document.querySelectorAll(hosts)){const key=keyOf(getImage(host));if(key)mount(host,key);}
  }

  function animate() {
    if(frame)return;
    last=performance.now();
    const tick=now=>{
      if(!mounted.size){frame=0;return;}
      frame=requestAnimationFrame(tick);
      if(now-last<1000/30)return;
      const dt=Math.min((now-last)/1000,.05);last=now;
      if(document.hidden)return;
      for(const [host,entry] of mounted){
        const rect=host.getBoundingClientRect();
        if(rect.bottom<0||rect.top>innerHeight||rect.right<0||rect.left>innerWidth)continue;
        const stage=host.closest('.team25,.ni-combat');
        const paused=stage?.dataset.paused==='true';
        entry.vue.active=!paused;
        entry.vue.flat=stage?.dataset.flat==='true';
        entry.vue.amount=Math.min(1,Math.max(0,Number(stage?.dataset.amount??.72)));
        fit(host,entry);
        entry.vue.draw(paused?0:dt);
      }
    };
    frame=requestAnimationFrame(tick);
  }

  const sizes=new ResizeObserver(entries=>{for(const {target} of entries){const entry=mounted.get(target);if(entry){entry.frame=null;fit(target,entry);}}});
  const schedule=()=>{if(!planned)planned=requestAnimationFrame(()=>{planned=0;synchronize();});};
  const observer=new MutationObserver(schedule);
  function start(){observer.observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['src','data-reduced-motion','data-paused','data-flat']});synchronize();}
  reduced.addEventListener('change',schedule);
  addEventListener('resize',()=>{for(const [host,entry] of mounted){entry.frame=null;fit(host,entry);}});
  addEventListener('pagehide',()=>{for(const host of [...mounted.keys()])unmount(host);});
  addEventListener('pageshow',schedule);
  if(document.readyState==='loading')addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
