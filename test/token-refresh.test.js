// Renouvellement glissant de session (serveur PR #127) : l'intercepteur fetch
// d'account-ui.js range le jeton frais et prévient app.jsx. Sans ce câblage,
// un joueur actif est déconnecté tous les 30 jours et repasse par le parcours
// de signature UniSat (vécu par le user le 2026-08-27).
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const ACC = read("account-ui.js");
const APP = read("app.jsx");
const API = "https://api.example.test";

function chargeIntercepteur() {
  function stockage() {
    const m = new Map();
    return {
      getItem: (k) => (m.has(k) ? m.get(k) : null),
      setItem: (k, v) => m.set(k, String(v)),
      removeItem: (k) => m.delete(k),
    };
  }
  const appels = [];
  const evenements = [];
  const win = {
    FA_API_URL: API,
    localStorage: stockage(),
    sessionStorage: stockage(),
    navigator: {},
    fetch(input, init) {
      const appel = { input, init };
      appel.promise = new Promise((resolve, reject) => Object.assign(appel, { resolve, reject }));
      appels.push(appel);
      return appel.promise;
    },
    dispatchEvent: (e) => evenements.push(e),
  };
  function CustomEvent(type, options) {
    this.type = type;
    this.detail = options && options.detail;
  }
  new Function("window", "localStorage", "sessionStorage", "CustomEvent", ACC)(
    win, win.localStorage, win.sessionStorage, CustomEvent);
  return { A: win.FA_ACCOUNT, win, appels, evenements };
}

function reponseRefresh(token) {
  return { ok: true, headers: { get: (nom) => nom.toLowerCase() === "x-fa-token-refresh" ? token : null } };
}

test("account-ui.js : l'intercepteur lit x-fa-token-refresh et range via writeToken", () => {
  assert.match(ACC, /x-fa-token-refresh/, "l'en-tête du serveur doit être lu");
  assert.match(ACC, /installTokenRefresh/, "l'enveloppe fetch doit exister");
  // Le jeton passe par writeToken (même stockage que la connexion), jamais un setItem direct.
  const bloc = ACC.slice(ACC.indexOf("installTokenRefresh"));
  assert.match(bloc, /writeToken\(neuf,\s*kindRequete\)/);
  assert.match(ACC, /fa:token-refresh/, "app.jsx doit pouvoir être prévenu");
});

test("account-ui.js : seuls les appels vers FA_API_URL sont inspectés", () => {
  const bloc = ACC.slice(ACC.indexOf("installTokenRefresh"));
  assert.match(bloc.slice(0, 1200), /estNotreApi\(input\)/,
    "sans ce filtre, chaque fetch tiers (UniSat, InSwap) serait inspecté pour rien");
});

test("app.jsx : écoute fa:token-refresh et aligne g.authToken", () => {
  assert.match(APP, /addEventListener\("fa:token-refresh"/);
  const idx = APP.indexOf('fa:token-refresh');
  const bloc = APP.slice(Math.max(0, idx - 600), idx + 600);
  assert.match(bloc, /authToken: t/,
    "l'état React doit adopter le jeton frais, sinon les Bearer suivants partent périmés");
});

test("une réponse de refresh arrivée après logout ne recrée aucun jeton", async () => {
  const { A, win, appels, evenements } = chargeIntercepteur();
  const ancien = jetonFixture(3000);
  A.writeToken(ancien, A.KIND_GENERATED);
  const requete = win.fetch(`${API}/save/joueur`, {
    headers: { Authorization: "Bearer " + ancien },
  });

  A.clearToken();
  appels[0].resolve(reponseRefresh(jetonFixture(4000)));
  await requete;
  await Promise.resolve();

  assert.strictEqual(A.readToken(), "", "la réponse pré-logout ne doit restaurer aucun Bearer");
  assert.strictEqual(A.readKind(), "", "le type de compte supprimé au logout doit rester absent");
  assert.deepStrictEqual(evenements, [], "React ne doit recevoir aucun refresh de l'ancienne session");
});

test("la génération bloque aussi une ancienne réponse après reconnexion avec le même jeton", async () => {
  const { A, win, appels, evenements } = chargeIntercepteur();
  const partage = jetonFixture(3000);
  A.writeToken(partage, A.KIND_UNISAT);
  const requete = win.fetch(`${API}/save/joueur`, {
    headers: { Authorization: "Bearer " + partage },
  });

  A.clearToken();
  A.writeToken(partage, A.KIND_UNISAT);
  appels[0].resolve(reponseRefresh(jetonFixture(4000)));
  await requete;
  await Promise.resolve();

  assert.strictEqual(A.readToken(), partage, "l'ancienne génération ne doit pas modifier la nouvelle session");
  assert.deepStrictEqual(evenements, [], "l'ancienne génération ne doit pas notifier React");
});

test("un refresh du Bearer courant conserve la rotation normale", async () => {
  const { A, win, appels, evenements } = chargeIntercepteur();
  const courant = jetonFixture(3000);
  const frais = jetonFixture(4000);
  A.writeToken(courant, A.KIND_GENERATED);
  const requete = win.fetch(`${API}/save/joueur`, {
    headers: { authorization: "Bearer " + courant },
  });

  appels[0].resolve(reponseRefresh(frais));
  await requete;
  await Promise.resolve();

  assert.strictEqual(A.readToken(), frais, "le Bearer courant doit toujours pouvoir être renouvelé");
  assert.strictEqual(A.readKind(), A.KIND_GENERATED, "la rotation doit conserver le stockage du compte");
  assert.deepStrictEqual(evenements.map((e) => [e.type, e.detail.token]),
    [["fa:token-refresh", frais]], "React doit recevoir le jeton accepté");
});

test("un refresh sans Bearer authentifié est ignoré", async () => {
  const { A, win, appels, evenements } = chargeIntercepteur();
  A.writeToken("courant", A.KIND_GENERATED);
  const requete = win.fetch(`${API}/public`);

  appels[0].resolve(reponseRefresh("injecte"));
  await requete;
  await Promise.resolve();

  assert.strictEqual(A.readToken(), "courant", "une réponse publique ne doit pas remplacer la session");
  assert.deepStrictEqual(evenements, [], "une réponse publique ne doit pas notifier React");
});

function jetonFixture(exp, patch = {}) {
  const champs = { wallet: "joueur-test", scope: "session", orig_iat: 1000, ep: 0, exp, ...patch };
  return "fixture." + Buffer.from(JSON.stringify(champs)).toString("base64url") + ".fixture";
}

test("apres liaison PWA, une reponse conservee ne remplace pas le nouveau jeton", async () => {
  const { A, win, appels, evenements } = chargeIntercepteur();
  const ancien = jetonFixture(100);
  const lie = jetonFixture(3000, { orig_iat: 2000 });
  A.markDeviceLinked();
  A.writeToken(lie, A.KIND_UNISAT);
  const lecture = win.fetch(API + "/champion", { headers: { Authorization: "Bearer " + lie } });
  // Un ancien en-tete peut rester dans une reponse HTTP revalidee par un 304.
  appels[0].resolve({ ...reponseRefresh(ancien), status: 200, ok: true });
  await lecture;
  assert.equal(A.readToken(), lie);
  assert.deepEqual(evenements, []);
  const sauvegarde = win.fetch(API + "/save/joueur-test", {
    method: "POST",
    headers: { Authorization: "Bearer " + A.readToken() },
  });
  assert.equal(appels[1].init.headers.Authorization, "Bearer " + lie);
  appels[1].resolve({ ok: true });
  await sauvegarde;
});

test("les lectures Bearer de notre API ne passent pas par le cache HTTP", async () => {
  const { A, win, appels } = chargeIntercepteur();
  const lie = jetonFixture(3000);
  A.writeToken(lie, A.KIND_UNISAT);
  const headers = { Authorization: "Bearer " + lie };
  const init = { headers, cache: "default" };
  const lectures = [
    win.fetch(API + "/expeditions/state", init),
    win.fetch(new Request(API + "/champion/uses", { headers })),
    win.fetch(API + "/public", { cache: "default" }),
    win.fetch(API + ".autre.example/champion", init),
  ];
  assert.equal(appels[0].init.cache, "no-store");
  assert.equal(appels[1].init.cache, "no-store");
  assert.equal(appels[2].init.cache, "default");
  assert.equal(appels[3].init.cache, "default");
  assert.equal(init.cache, "default");
  for (const appel of appels) appel.resolve({ ok: true });
  await Promise.all(lectures);
});

test("un jeton plus long mais issu d'une autre session n'est pas adopte", async () => {
  const { A, win, appels, evenements } = chargeIntercepteur();
  const lie = jetonFixture(3000);
  A.writeToken(lie, A.KIND_UNISAT);
  const lecture = win.fetch(API + "/champion", { headers: { Authorization: "Bearer " + lie } });
  appels[0].resolve({ ...reponseRefresh(jetonFixture(4000, { orig_iat: 999 })), ok: true });
  await lecture;
  assert.equal(A.readToken(), lie);
  assert.deepEqual(evenements, []);
});
