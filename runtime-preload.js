/* Verified static assets only. Never transfer an account, API response or snapshot. */
(function(){
  'use strict';
  const CACHE='fa-runtime-assets-v1';
  const key=(path,stamp)=>path+'?fa-asset='+stamp;
  const mobile=()=>!matchMedia('(min-width: 800px) and (hover: hover) and (pointer: fine)').matches;
  const available=()=>!!navigator.serviceWorker && !!window.caches;
  const textAsset=path=>/\.(?:js|mjs|css|svg|json)$/i.test(path);
  const marker='X-FA-Asset-Stamp';

  async function verifiedBody(body,path,size,stamp) {
    if(textAsset(path) && body.size!==size) body=new Blob([(await body.text()).replace(/\r\n/g,'\n')]);
    if(body.size!==size)throw Error('Asset incomplete: '+path);
    // The CDN can serve stale or incomplete bytes even for a stamped URL.
    if(window.crypto?.subtle) {
      const digest=await window.crypto.subtle.digest('SHA-256',await body.arrayBuffer());
      const hex=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
      if(!hex.startsWith(stamp))throw Error('Asset content changed: '+path);
    }
    return body;
  }
  function contentType(response,path) {
    const type=response.headers.get('Content-Type')||'application/octet-stream';
    if (/\.m?js$/i.test(path) && !/(?:java|ecma)script/i.test(type) || /\.css$/i.test(path)&&!/^text\/css\b/i.test(type)) throw Error('Asset type changed: '+path);
    return type;
  }
  async function warm(onProgress, { scope = 'full' } = {}) {
    const source=window.FA_RUNTIME_ASSETS;
    if (!Array.isArray(source)||!source.length) throw Error('Static asset manifest unavailable');
    const profile=mobile()?'mobile':'desktop';
    const files=source.filter(f=>(f[3]==='all'||f[3]===profile)&&(scope==='full'||f[5]==='opening'));
    if (!files.length) throw Error('Static preparation group unavailable');
    const total=files.reduce((sum,f)=>sum+f[1],0);
    // Some embedded WebViews do not expose Cache Storage or service workers.
    // Still download the chosen profile before entering, using the normal
    // browser HTTP cache. Do not promise durable offline storage on that path.
    let cache=null;
    if(available()) {
      try {
        // Cache Storage is useful only when a worker can serve its stamped
        // entries. Resolve that before downloading hundreds of MB, not after.
        if(!navigator.serviceWorker.controller) {
          await new Promise((resolve,reject)=>{
            const ready=()=>{if(!navigator.serviceWorker.controller)return; stop();resolve();};
            const stop=()=>{clearTimeout(timer);navigator.serviceWorker.removeEventListener('controllerchange',ready);};
            const timer=setTimeout(()=>{stop();reject(Error('Static asset worker did not activate'));},15000);
            navigator.serviceWorker.addEventListener('controllerchange',ready);
            ready();
          });
        }
        cache=await caches.open(CACHE);
      } catch(e) { /* HTTP cache fallback when the WebView cannot activate storage */ }
    }
    const controller=new AbortController();
    let completed=0, cursor=0, inFlight=0;
    const progress=()=>onProgress(completed+inFlight,total);
    progress();

    async function consume() {
      while(!controller.signal.aborted&&cursor<files.length) {
        const [path,size,stamp,,query]=files[cursor++];
        const stamped=key(path,stamp);
        try {
          if(cache) {
            const found=await cache.match(stamped);
            if(found) {
              // Verified entries are reusable across releases; older incidental
              // cache entries are verified once and upgraded in place.
              if(found.headers.get(marker)===stamp && Number(found.headers.get('Content-Length'))===size) {
                completed+=size; progress(); continue;
              }
              try {
                const type=contentType(found,path);
                const body=await verifiedBody(await found.blob(),path,size,stamp);
                await cache.put(stamped,new Response(body,{headers:{'Content-Type':type,'Content-Length':String(size),'Accept-Ranges':'bytes',[marker]:stamp}}));
                completed+=size; progress(); continue;
              } catch(e) { await cache.delete(stamped); }
            }
          }
          const normalURL=path.startsWith('/assets/') && window.FA_ASSET_URL ? '/'+window.FA_ASSET_URL(path.slice(1)) : path+(query??((path==='/forge-tokens.mjs'||path==='/preview-combat-engine.js')&&window.FA_ASSET_V?'?v='+window.FA_ASSET_V:path.startsWith('/assets/')?'?v='+stamp.slice(0,10):''));
          const url=cache?stamped:normalURL;
          const job=new AbortController();
          const abort=()=>job.abort();
          controller.signal.addEventListener('abort',abort,{once:true});
          const timeout=setTimeout(abort,120000);
          try {
            const res=await fetch(url,{signal:job.signal,credentials:'omit'});
            if(!res.ok||res.status!==200||!res.body)throw Error('Asset unavailable: '+path);
            const type=contentType(res,path);
            const reader=res.body.getReader(), chunks=[];
            let received=0;
            try {
              for(;;) {
                const x=await reader.read();
                if(x.done) break;
                const next=received+x.value.byteLength;
                if(next>size+(textAsset(path)?Math.ceil(size/4):0))throw Error('Asset size changed: '+path);
                chunks.push(x.value);
                inFlight+=Math.min(size,next)-Math.min(size,received);
                received=next;
                progress();
              }
            } finally {reader.releaseLock();}
            const body=await verifiedBody(new Blob(chunks),path,size,stamp);
            if(cache) await cache.put(stamped,new Response(body,{headers:{'Content-Type':type,'Content-Length':String(size),'Accept-Ranges':'bytes',[marker]:stamp}}));
            inFlight-=Math.min(size,received);
            completed+=size; progress();
          } finally {
            clearTimeout(timeout);
            controller.signal.removeEventListener('abort',abort);
          }
        } catch(e) {controller.abort(e);throw e;}
      }
    }
    await Promise.all(Array.from({length:Math.min(4,files.length)},consume));
    if(completed!==total)throw Error('Static asset warm-up incomplete');

  }
  // Cache Storage contains encoded files, not decoded pixels. Prepare only
  // immediately useful visual assets so mobile does not exhaust its memory.
  const visualImages=new Map();
  const VISUAL_BUDGET=36*1024*1024;
  let visualBytes=0;
  let visualSerial=Promise.resolve();
  function prepareVisuals(root) {
    const run=async()=>{
      const allowed=new Set((window.FA_RUNTIME_ASSETS||[]).filter(f=>f[0].startsWith('/assets/') && /\.(webp|avif|png|jpe?g)$/i.test(f[0])).map(f=>f[0]));
      const localUrl=raw=>{
        try {
          const u=new URL(raw,location.href);
          return u.origin===location.origin && allowed.has(decodeURIComponent(u.pathname)) && ![...u.searchParams.keys()].some(k=>k!=='v') ? u.href : null;
        } catch(e) { return null; }
      };
      const sectors=['blocs','mines','registre','reseau','genesis','coeur'].map(w=>'/assets/expedition-sas/'+w+'.webp?v=1');
      // Keep six gallery illustrations plus at most six visible card artworks.
      // Other static resources are already verified and stored in the byte cache.
      const cardUrls=Array.from(root?.querySelectorAll?.('.card img, .design-entity-card img')||[]).map(el=>el.currentSrc||el.src).filter(Boolean);
      const urls=[...new Set([...sectors,...cardUrls].map(localUrl).filter(Boolean))].slice(0,12);
      const started=Date.now();
      for(const src of urls) {
        if(visualImages.has(src))continue;
        if(Date.now()-started>12000)throw Error('Visual preparation timed out');
        const image=new Image();
        image.decoding='async';image.src=src;
        let timer;
        try {
          await Promise.race([image.decode(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Visual unavailable: '+new URL(src).pathname)),Math.max(1,12000-(Date.now()-started)));})]);
        } finally {clearTimeout(timer);}
        const bytes=image.naturalWidth*image.naturalHeight*4;
        if(!bytes)throw Error('Visual preparation incomplete');
        if(bytes>VISUAL_BUDGET)continue;
        while(visualBytes+bytes>VISUAL_BUDGET && visualImages.size) {
          const first=visualImages.keys().next().value;
          visualBytes-=visualImages.get(first).bytes;visualImages.delete(first);
        }
        visualImages.set(src,{image,bytes});visualBytes+=bytes;
      }
      return {prepared:urls.length,retained:visualImages.size,decodedBytes:visualBytes};
    };
    const result=visualSerial.then(run);visualSerial=result.catch(()=>{});return result;
  }

  window.FA_RUNTIME_PRELOAD={warm, available, prepareVisuals};
})();
