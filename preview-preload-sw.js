/* Loopback-only static asset cache for the full preview preloader.
   Boot HTML and client scripts are still fetched fresh on reload. */
'use strict';
const CACHE='fa-local-resources-v1';
const delayed=/^\/(?:opening(?:[-.][^/]*)|preview-combat-engine\.js|brand-model\.js|demo-renderer\.mjs|forge-tokens\.mjs|favicon\.ico)$/;
const warmDirectories=/^\/(?:assets|vendor|mini-jeux)\//;
// Equipment models are loaded on demand. The preloader intentionally does not
// warm them; never let its old path-only entries override a content-hashed URL.
const equipmentDirectories=/^\/assets\/(?:equipment-pilots|relics|cores)\//;
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin)return;
 if(equipmentDirectories.test(url.pathname))return;
 // Preloader verifies fresh bytes directly, not through this cache.
 if(url.searchParams.has('faPreload'))return;
 const fromOpening=Boolean(request.referrer&&new URL(request.referrer).pathname==='/opening.html');
 if(!warmDirectories.test(url.pathname)&&!delayed.test(url.pathname)&&
    !(fromOpening&&/^\/[^/]+\.(?:js|mjs|css)$/.test(url.pathname)))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  const hit=await cache.match(url.origin+url.pathname);
  if(!hit)return fetch(request);
  const range=request.headers.get('range');
  if(!range)return hit;
  const m=/^bytes=(\d*)-(\d*)$/.exec(range);
  if(!m||(!m[1]&&!m[2]))return fetch(request);
  const blob=await hit.blob(),size=blob.size;
  const start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]));
  const end=m[1]&&m[2]?Math.min(Number(m[2]),size-1):size-1;
  if(start>end||start>=size)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
  const headers=new Headers(hit.headers);
  headers.set('Content-Range','bytes '+start+'-'+end+'/'+size);
  headers.set('Content-Length',String(end-start+1));headers.set('Accept-Ranges','bytes');
  return new Response(blob.slice(start,end+1,blob.type),{status:206,headers});
 })());
});

