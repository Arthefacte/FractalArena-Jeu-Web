/* Verified static assets only. Never transfer an account, API response or snapshot. */
(function(){
  'use strict';
  const CACHE='fa-runtime-assets-v1';
  const key=(path,stamp)=>path+'?fa-asset='+stamp;
  const mobile=()=>!matchMedia('(min-width: 800px) and (hover: hover) and (pointer: fine)').matches;
  async function warm(onProgress, { scope = 'opening' } = {}) {
    const source=window.FA_RUNTIME_ASSETS;
    if (!Array.isArray(source)||!source.length||!window.caches) throw Error('Static asset cache unavailable');
    const profile=mobile()?'mobile':'desktop';
    const files=source.filter(f=>(f[3]==='all'||f[3]===profile)&&(scope==='full'||f[5]==='opening'));
    if (!files.length) throw Error('Static preparation group unavailable');
    const total=files.reduce((sum,f)=>sum+f[1],0);
    if (!navigator.serviceWorker) throw Error('Static asset worker unavailable');
    const cache=await caches.open(CACHE);
    const available=new Set((await cache.keys()).map(x=>x.url));
    const controller=new AbortController();
    let completed=0, cursor=0;
    const jobs=[];
    for(const [path,size,stamp] of files) {
      if(available.has(new URL(key(path,stamp),location.origin).href)) completed+=size;
      else jobs.push([path,size,stamp]);
    }
    const progress=()=>onProgress(completed,total);
    progress();
    async function consume() {
      while(!controller.signal.aborted&&cursor<jobs.length) {
        const [path,size,stamp]=jobs[cursor++];
        const url=key(path,stamp);
        try {
          const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(120000)]);
          const res=await fetch(url,{signal,credentials:'omit'});
          if(!res.ok||res.status!==200||!res.body)throw Error('Asset unavailable: '+path);
          const isText=/\.(?:js|mjs|css|svg|json)$/i.test(path);
          const reader=res.body.getReader(), chunks=[];
          let received=0;
          try {
            for(;;) {
              const x=await reader.read();
              if(x.done) break;
              const next=received+x.value.byteLength;
              if(next>size+(isText?Math.ceil(size/4):0))throw Error('Asset size changed: '+path);
              chunks.push(x.value);
              completed+=Math.min(size,next)-Math.min(size,received);
              received=next;
              progress();
            }
          } finally {reader.releaseLock();}
          let body=new Blob(chunks);
          if(isText && received!==size) body=new Blob([(await body.text()).replace(/\r\n/g,'\n')]);
          if(body.size!==size)throw Error('Asset incomplete: '+path);
          const type=res.headers.get('Content-Type')||'application/octet-stream';
          if (/\.m?js$/i.test(path) && !/(?:java|ecma)script/i.test(type) || /\.css$/i.test(path)&&!/^text\/css\b/i.test(type)) throw Error('Asset type changed: '+path);
          await cache.put(url,new Response(body,{headers:{'Content-Type':type,'Content-Length':String(size),'Accept-Ranges':'bytes'}}));
        } catch(e) {controller.abort(e);throw e;}
      }
    }
    await Promise.all(Array.from({length:Math.min(4,jobs.length)},consume));
    if(completed!==total)throw Error('Static asset warm-up incomplete');
    if (!navigator.serviceWorker.controller) {
      await new Promise((resolve,reject)=>{
        const ready=()=>{if(!navigator.serviceWorker.controller)return; stop();resolve();};
        const stop=()=>{clearTimeout(timer);navigator.serviceWorker.removeEventListener('controllerchange',ready);};
        const timer=setTimeout(()=>{stop();reject(Error('Static asset worker did not activate'));},15000);
        navigator.serviceWorker.addEventListener('controllerchange',ready);
        ready();
      });
    }
  }
  window.FA_RUNTIME_PRELOAD={warm, available:()=>!!navigator.serviceWorker && !!window.caches};
})();
