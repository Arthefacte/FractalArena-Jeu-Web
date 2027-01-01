/* ============================================================
   FRACTAL ARENA — service worker
   Ce fichier n'est QUE la couche d'exécution : les décisions (quoi mettre en
   cache, quoi laisser au réseau) vivent dans sw-policy.js, qui est éprouvé en
   node par test/sw-policy.test.js.

   Ce qu'il fait : accélérer le second lancement en gardant les assets
   versionnés, et permettre l'installation du jeu sur l'écran d'accueil.
   Ce qu'il ne fait PAS : servir du jeu hors ligne. Les combats sont calculés
   sur le serveur ; sans réseau, aucun match ne peut démarrer. On ne fabrique
   donc jamais de réponse de remplacement pour l'API.
   ============================================================ */
importScripts("sw-policy.js?v=709");
importScripts("runtime-assets.js?v=709");
importScripts("push-notifications.js?v=709");
self.addEventListener("push", e=>e.waitUntil(self.FA_PUSH.handlePush(self,e)));
self.addEventListener("notificationclick", e=>e.waitUntil(self.FA_PUSH.handleClick(self,e)));
const P = self.FA_SW_POLICY;
const STATIC_CACHE = "fa-runtime-assets-v1";
const assets = new Map(self.FA_RUNTIME_ASSETS.map(([path,size,stamp,profile,openingQuery]) => [path,{size,stamp,openingQuery}]));
function staticAsset(request) {
  const u = new URL(request.url);
  if (u.origin !== self.location.origin || request.method !== "GET" || request.mode === "navigate" || request.headers.has("Authorization")) return null;
  const path = decodeURIComponent(u.pathname);
  const asset = assets.get(path);
  if (!asset || [...u.searchParams.keys()].some(k => k !== "v" && k !== "font")) return null;
  if (path.startsWith("/assets/")) {
    const v=u.searchParams.get("v");
    if (v && /^[0-9a-f]{10}$/i.test(v) && !asset.stamp.startsWith(v)) return null;
  } else if (!path.startsWith("/vendor/three-0.160.0/")) {
    // Les trois modules tardifs figurent dans le manifeste du jeu complet ;
    // autoriser seulement leur URL réelle (et jamais une ancienne version).
    const currentQuery="?v="+P.CACHE.replace(/^fa-v/,"");
    const lateModule=asset.openingQuery===null&&(
      path==="/demo-renderer.mjs"&&u.search==="" ||
      (path==="/forge-tokens.mjs"||path==="/preview-combat-engine.js")&&u.search===currentQuery
    );
    if (!lateModule && u.search!==asset.openingQuery) return null;
  }
  return u.pathname+"?fa-asset="+asset.stamp;
}
async function serveStatic(request, key, event) {
  let found;
  try { found=await (await caches.open(STATIC_CACHE)).match(key); } catch (e) { /* storage disabled */ }
  const range=request.headers.get("Range");
  if (!found) {
    // Serve only exact, manifest-stamped static assets. Keep range misses
    // and very large models on the normal network path; never store partials.
    const u = new URL(request.url);
    const item = assets.get(decodeURIComponent(u.pathname));
    if (!event || range || !item || item.size>5*1024*1024) return fetch(request);
    const stamped = new URL(key, self.location.origin).href;
    let response;
    try { response = await fetch(stamped, {credentials:"omit"}); } catch (e) { return fetch(request); }
    if (!P.copiable(response)) return fetch(request);
    const copy = response.clone();
    event.waitUntil((async () => {
      try { await (await caches.open(STATIC_CACHE)).put(key,copy); } catch (e) { /* request remains usable */ }
    })());
    return response;
  }
  if (!range) return found;
  const match=/^bytes=(\d+)-(\d*)$/.exec(range);
  if (!match) return fetch(request);
  const size=Number(found.headers.get("Content-Length"));
  const first=Number(match[1]), last=match[2]?Math.min(size-1,Number(match[2])):size-1;
  if (!Number.isSafeInteger(size) || first>last) return fetch(request);
  const headers=new Headers(found.headers);
  headers.set("Content-Range", "bytes "+first+"-"+last+"/"+size);
  headers.set("Content-Length",String(last-first+1));
  return new Response((await found.blob()).slice(first,last+1),{status:206,headers});
}

/* Une seule ouverture pour toute la vie du worker : caches.open() était appelé
   à chaque requête, soit une cinquantaine de fois par lancement. */
let _cache = null;
const cache = () => (_cache || (_cache = caches.open(P.CACHE)));

self.addEventListener("install", () => {
  /* Le chargement intégral du profil mobile/PC est piloté par l'écran de
     démarrage (progression et reprise). Ne pas lancer un second téléchargement
     dans le worker lors de son installation. */

  /* Prend la main sans attendre la fermeture de tous les onglets. Sans ceci, un
     worker fraîchement installé reste en attente tant qu'un client de l'ancienne
     version vit encore : le joueur recharge, voit l'ancienne version, et conclut
     que la livraison n'a rien changé. Constaté le 08/08/2026 — un rapport de
     diagnostic est revenu en v135 alors que la v136 était servie et vérifiée,
     et plusieurs livraisons de la veille ont été jugées « sans effet » pour
     cette raison.

     Contrepartie assumée : une page déjà ouverte peut voir ses imports tardifs
     servis par le nouveau worker. Le risque de mélange de versions existait
     déjà sans lui — `app.js?v=135` et `?v=136` désignent le même fichier sur
     GitHub Pages, dont le contenu est toujours celui de la dernière livraison ;
     l'ancien cache ne faisait que retarder l'échéance. */
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const noms = await caches.keys();
    await Promise.all(noms.filter(P.obsolete).map((n) => caches.delete(n)));
    // Keep entries unchanged across releases and all device variants.
    try {
      const runtime=await caches.open(STATIC_CACHE);
      const keys=await runtime.keys();
      await Promise.allSettled(keys.filter(request=>{
        const url=new URL(request.url);
        const item=assets.get(decodeURIComponent(url.pathname));
        return !item || url.searchParams.get("fa-asset") !== item.stamp;
      }).map(request=>runtime.delete(request)));
    } catch (e) { /* a storage failure cannot block worker activation */ }
    /* Sans ceci, intercepter la navigation SÉRIALISE le démarrage du worker et
       le téléchargement du document : rien ne part tant que le worker n'est pas
       prêt. Mesuré sur téléphone simulé, c'est ce qui rendait le lancement
       suivant le démarrage du worker très lent. La préconnexion laisse Chrome
       lancer la requête du document EN MÊME TEMPS que le worker. */
    if (self.registration.navigationPreload) {
      try { await self.registration.navigationPreload.enable(); } catch (err) {}
    }
    await self.clients.claim();
  })());
});

/* Met en cache SANS retarder la réponse : attendre caches.open() avant de
   rendre la ressource ajoutait une attente à chaque requête, pour rien. La
   copie part en tâche de fond, tenue en vie par waitUntil ; le clone doit être
   pris tout de suite, avant que le corps soit consommé par la page. Ce qui
   mérite d'être copié est décidé par la politique (P.copiable). */
function metsEnCache(e, req, res) {
  if (!P.copiable(res)) return res;
  const copie = res.clone();
  e.waitUntil((async () => {
    try { (await cache()).put(req, copie); } catch (err) { /* quota, mode privé */ }
  })());
  return res;
}

self.addEventListener("fetch", (e) => {
  let key;
  try { key = staticAsset(e.request); } catch (err) { /* unrecognized path */ }
  if (key) { e.respondWith(serveStatic(e.request, key, e)); return; }
  const route = P.routeFor(e.request, self.location.origin);
  if (route === "reseau-seul") return; // on ne s'interpose pas du tout

  if (route === "reseau-d-abord") {
    e.respondWith((async () => {
      try {
        /* La réponse préchargée quand elle existe : Chrome l'a lancée en
           parallèle du démarrage du worker, l'ignorer reviendrait à refaire la
           requête et à perdre tout le bénéfice. */
        const precharge = e.preloadResponse ? await e.preloadResponse : null;
        return metsEnCache(e, e.request, precharge || await fetch(e.request));
      } catch (err) {
        /* Hors ligne : on rend le dernier document connu s'il existe, sinon on
           laisse le navigateur afficher SA page d'erreur — mentir avec une
           page « tout va bien » serait pire que l'absence de réseau. */
        const c = await cache();
        const vieux = await c.match(e.request) || await c.match("index.html");
        if (vieux) return vieux;
        throw err;
      }
    })());
    return;
  }

  /* Il n'y a pas de troisième route : les assets sont laissés au cache HTTP du
     navigateur, qui les garde déjà (ils portent ?v=N) et le fait mieux — mesuré
     dans sw-policy.js. */
});
