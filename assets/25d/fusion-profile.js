// Un petit profil par silhouette ; aucun chargement des 120 images au démarrage.
const cache = new Map();
const TYPE = '(?:hbit|block|genesis|ledger|network|miner)';
export const fusionKey = new RegExp('^'+TYPE+'-'+TYPE+'-[CBAS]$');
export const originalRankKey = new RegExp('^(?:hashbyte|block|genesis|ledger|network|miner)-[CBAS]$');
async function loadProfile(cacheKey, path, valid) {
  if (!cache.has(cacheKey)) {
    const url = new URL(path, import.meta.url);
    url.searchParams.set('v', window.FA_ASSET_V || '448');
    const pending = fetch(url).then(async response => {
      if (!response.ok) throw Error('Profil de relief indisponible');
      const profile = await response.json();
      if (!valid(profile)) throw Error('Profil de relief incompatible');
      const bytes = Uint8Array.from(atob(profile.depth), c => c.charCodeAt(0));
      if (bytes.length !== profile.grid ** 2) throw Error('Profondeur incomplète');
      return {...profile, samples:bytes};
    }).catch(error => {cache.delete(cacheKey); throw error;});
    cache.set(cacheKey, pending);
    if (cache.size > 18) cache.delete(cache.keys().next().value);
  }
  return cache.get(cacheKey);
}
export async function loadFusionProfile(key) {
  if (!fusionKey.test(key)) throw Error('Profil de fusion invalide');
  return loadProfile('fusion:'+key, './fusions/'+key+'.json', profile => profile.schema === 1 && profile.key === key && profile.grid === 65 && profile.id === 6);
}
export async function loadOriginalRankProfile(key) {
  if (!originalRankKey.test(key)) throw Error('Profil original invalide');
  return loadProfile('original:'+key, './original-ranks/'+key+'.json', profile => profile.schema === 1 && profile.key === key && profile.grid === 65 && profile.id >= 0 && profile.id <= 5);
}
