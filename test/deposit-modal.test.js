"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const Babel = require("@babel/standalone");

const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const POOL = "bc1qhgnfujw5f6r0hct45vmrrwuyrkh4u8npjn0p4s";
const FB_POOL = "test-fb-deposit-address";
const TXID = "a1".repeat(32);
const ACCOUNT = { wallet: "bc1qaccount", linkedWallet: "bc1qlinked", authToken: "test-token", liquid: 12, locked: 34 };
const SUCCESS = { status: "ok", credited_sats: 50000001, fb_sats: 912345678, sender: ACCOUNT.linkedWallet };
const ERRORS = {
  already_used: "WL_DEP_ALREADY_USED",
  wrong_recipient: "FB_DEP_WRONG_DESTINATION",
  audit_unavailable: "WL_DEP_AUDIT_UNAVAILABLE",
  sender_unverified: "WL_DEP_SENDER_UNVERIFIED",
  sender_mismatch: "FB_DEP_SENDER_MISMATCH",
  tx_pending: "FB_DEP_TX_PENDING",
  tx_unconfirmed: "FB_DEP_TX_UNCONFIRMED",
  invalid_amount: "FB_DEP_INVALID_AMOUNT",
  no_account: "FB_DEP_NO_ACCOUNT",
  onchain_unavailable: "FB_DEP_ONCHAIN_UNAVAILABLE",
  deposits_disabled: "FB_DEP_DISABLED",
};
const flush = () => new Promise((resolve) => setImmediate(resolve));

function extract(source, name) {
  source = source.replace(/\r\n/g, "\n");
  const start = source.indexOf(`function ${name}(`);
  const end = source.indexOf("\n}\n", start);
  assert.ok(start >= 0 && end > start, `${name} absent`);
  return source.slice(start, end + 2);
}

function nodes(tree) {
  if (!tree || typeof tree !== "object") return [];
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  return [tree, ...(tree.children || []).flatMap(nodes)];
}

function visibleText(tree) {
  if (tree == null || typeof tree === "boolean") return "";
  if (Array.isArray(tree)) return tree.map(visibleText).join(" ");
  if (typeof tree === "object") return visibleText(tree.children);
  return String(tree);
}

function eventWindow() {
  const target = new EventTarget();
  const events = [];
  return {
    events,
    addEventListener: target.addEventListener.bind(target),
    removeEventListener: target.removeEventListener.bind(target),
    dispatchEvent(event) { events.push(event.type); return target.dispatchEvent(event); },
    FA_ACCOUNT: { withdrawDestination: () => ACCOUNT.linkedWallet, withdrawSigner: () => ({}) },
    FA_ASSET_URL: (url) => url,
  };
}

// Exécute les vrais composants, leurs handlers et leurs effets avec état persistant entre rendus.
// Les réponses réseau sont simulées ; aucune transaction n'est envoyée.
function mount(code, { component = "DepositModal", props = {}, lang = "FR", response = SUCCESS,
  fbState = { deposit_address: FB_POOL, deposit_min_sats: 100000 },
  fetcher, browserWindow = eventWindow() } = {}) {
  const states = [], effects = [], requests = [], toasts = [], deposits = [], syncs = [];
  let cursor = 0, pendingEffects = [], closed = 0, tree;
  const context = {
    window: browserWindow, Event, AbortController, setInterval:()=>1, clearInterval:()=>{},
    React: { Fragment: "Fragment", createElement: (type, props, ...children) => ({ type, props, children }) },
    useState(initial) {
      const i = cursor++;
      if (!(i in states)) states[i] = initial;
      return [states[i], (value) => { states[i] = typeof value === "function" ? value(states[i]) : value; }];
    },
    useEffect(effect, deps) {
      const i = cursor++;
      const previous = effects[i];
      if (previous && deps.every((value, j) => Object.is(value, previous.deps[j]))) return;
      pendingEffects.push(() => {
        previous?.cleanup?.();
        effects[i] = { deps, cleanup: effect() };
      });
    },
    useFA: () => ({ g: ACCOUNT, actions: { deposit: (amount) => deposits.push(amount), resyncSave: () => syncs.push(true) },
      toast: (message, kind) => toasts.push({ message, kind }) }),
    usePotEligibility: () => null,
    Modal: "Modal", CopyAddr: "CopyAddr", SectionHead: "SectionHead",
    WithdrawModal: "WithdrawModal", HistoryModal: "HistoryModal", WalletSigil: "WalletSigil", fmt: String,
    D: { ECON: { DEPOSIT_MIN: 100, WITHDRAW_MIN: 500, WITHDRAW_MAX: 20000 } },
    API_URL: "https://api.test",
    fetch: async (url, options) => {
      requests.push({ url, options });
      if (/\/wallet\/fa-remainder$/.test(String(url))) return { ok: true, json: async () => ({ status: "ok", remainder_fa: "0" }) };
      // L'adresse de dépôt FB vient du SERVEUR (`GET /fb` → `deposit_address`) : on la sert
      // ici comme le ferait la prod, au lieu de laisser le composant la coder en dur. Le
      // `fetcher` du cas garde la main sur le RESTE du corps (solde, etc.).
      if (/\/fb\?wallet=/.test(String(url))) {
        let corps = {};
        if (fetcher) {
          try { const r = await fetcher(url, options); corps = (r && r.json) ? await r.json() : {}; } catch (e) { corps = {}; }
        }
        return { ok: true, json: async () => ({ ...fbState, ...corps }) };
      }
      if (fetcher) return fetcher(url, options);
      return { ok: response.status === "ok", json: async () => response };
    },
  };
  context.React.useMemo = (fn,deps) => {
    const i=cursor++;
    const old=states[i];
    if (!old || !deps.every((v,j)=>Object.is(v,old.deps[j]))) states[i]={deps,value:fn()};
    return states[i].value;
  };
  context.React.useRef = initial => {
    const i=cursor++;
    if (!(i in states)) states[i]={current:initial};
    return states[i];
  };
  context.React.useLayoutEffect = context.useEffect;
  vm.createContext(context);
  vm.runInContext(read("i18n.js"), context);
  context.I18N = browserWindow.FA_I18N;
  context.I18N.setLang(lang);
  vm.runInContext(code, context);
  const render = () => {
    cursor = 0;
    pendingEffects = [];
    tree = context[component]({ onClose: () => { closed++; }, ...props });
    pendingEffects.forEach((effect) => effect());
    return tree;
  };
  render();
  const button = (key) => {
    const found = nodes(tree).find((node) => node.type === "button" && node.children.includes(context.I18N.t(key)));
    assert.ok(found, `bouton ${key} absent`);
    return found;
  };
  return {
    render, button, context, requests, toasts, deposits, syncs, browserWindow,
    get closed() { return closed; },
    get tree() { return tree; },
    async choose(asset) {
      button(asset === "fb" ? "WL_DEP_FB" : "WL_DEP_FA").props.onClick();
      render();
      await flush();   // la porte FB recharge l'adresse servie
      render();
    },
    enter(value = TXID) {
      nodes(tree).find((node) => node.type === "input").props.onChange({ target: { value } }); render();
    },
    submit() { return button("WL_DEP_SEND").props.onClick(); },
    unmount() { effects.forEach(({ cleanup }) => cleanup?.()); },
  };
}

for (const file of ["screens.jsx", "build/screens.js"]) {
  const source = read(file);
  const components = ["DepositModal", "FbCaseModal", "formatFbBalance", "Wallet", "FbShopPanel", "exactFaDecimal", "useFaRemainder", "FaRemainderPanel", "faDecimalDisplay"];
  const code = Babel.transform(components.map((name) => extract(source, name)).join("\n"),
    { presets: ["react"], sourceType: "script" }).code;

  test(`${file} : choix explicite, une seule porte avec ses consignes et son adresse`, async () => {
    for (const lang of ["FR", "EN", "ZH"]) {
      const h = mount(code, { lang });
      assert.equal(nodes(h.tree).filter((n) => n.type === "input" || n.type === "CopyAddr").length, 0);
      for (const asset of ["fa", "fb", "fa"]) {
        await h.choose(asset);
        const selected = nodes(h.tree).filter((n) => n.type === "button" && n.props["aria-pressed"]);
        assert.equal(selected.length, 1);
        assert.equal(visibleText(selected[0]).trim(), h.context.I18N.t(asset === "fb" ? "WL_DEP_FB" : "WL_DEP_FA"));
        assert.equal(nodes(h.tree).filter((n) => n.type === "input").length, 1);
        const address = asset === "fb" ? FB_POOL : POOL;
        assert.deepEqual(nodes(h.tree).filter((n) => n.type === "CopyAddr").map((n) => n.props.addr), [address]);
        const text = visibleText(h.tree);
        const own = asset === "fb" ? "FB_DEP" : "WL_DEP";
        const other = asset === "fb" ? "WL_DEP" : "FB_DEP";
        assert.ok(text.includes(h.context.I18N.t(`${own}_INFO`)));
        assert.ok(text.includes(h.context.I18N.t(`${own}_CONFIRMS`)));
        assert.ok(!text.includes(h.context.I18N.t(`${other}_INFO`)));
        assert.ok(text.includes(address));
        if (asset === "fb") {
          assert.match(text, /100[\s,]000 sats/);
          assert.match(text, /0[,.]001 FB/);
          assert.match(text, /3/);
        }
      }
    }
  });

  test(`${file} : le minimum FB dynamique précède l'adresse et sa copie en FR/EN/ZH`, async () => {
    const explanations = {
      FR: [/solde FB du jeu/i, /ne vérifie pas ton portefeuille/i],
      EN: [/in-game FB balance/i, /does not verify your wallet/i],
      ZH: [/游戏内的 FB 余额/, /不会验证你的钱包/],
    };
    for (const [lang, words] of Object.entries(explanations)) {
      const h = mount(code, { lang, fbState: { deposit_address: FB_POOL, deposit_min_sats: lang === "FR" ? 234567 : "0234567" } });
      await h.choose("fb");
      const minimum = /0[,.]00234567 FB.+234[\s,]?567 sats/;
      const copy = visibleText(h.tree);
      assert.match(copy, minimum, lang);
      assert.ok(copy.search(minimum) < copy.indexOf(FB_POOL), lang);
      const rendered = nodes(h.tree);
      assert.ok(rendered.findIndex((n) => n.type === "p" && minimum.test(visibleText(n))) >= 0);
      assert.ok(rendered.findIndex((n) => n.type === "p" && minimum.test(visibleText(n)))
        < rendered.findIndex((n) => n.type === "CopyAddr"), lang);
      for (const word of words) assert.match(copy, word, lang);
      assert.equal(h.requests.length, 1, lang);
      assert.match(h.requests[0].url, /\/fb\?wallet=/, lang);
    }
  });

  test(`${file} : sans minimum exploitable, aucune adresse ni bouton de copie n'incite à envoyer`, async () => {
    for (const deposit_min_sats of [
      true, false, [1], ["100000"], {}, { value: 100000 }, null, undefined,
      0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, "9007199254740992",
      "", "0", "100.0", "1e5", "0x186a0", "+100000", " 100000 ", "100000\n", "invalid",
    ]) {
      const h = mount(code, { fbState: { deposit_address: FB_POOL, deposit_min_sats } });
      await h.choose("fb");
      assert.ok(!visibleText(h.tree).includes(FB_POOL), `minimum invalide : ${JSON.stringify(deposit_min_sats)}`);
      assert.ok(!nodes(h.tree).some((n) => n.type === "CopyAddr"));
      assert.match(visibleText(h.tree), /n[’']envoie pas de FB/i);
      h.enter();
      await h.submit();
      assert.ok(h.requests.some(({ url }) => /verify-deposit\/fb$/.test(url)), "un TXID déjà envoyé reste vérifiable");
    }
  });

  test(`${file} : FB appelle sa route avec le compte, le jeton et le TXID, sans crédit FA`, async () => {
    for (const lang of ["FR", "EN", "ZH"]) {
      const h = mount(code, { lang });
      await h.choose("fb"); h.enter(TXID.toUpperCase()); await h.submit();
      // Un seul POST de dépôt (le GET /fb qui sert l'adresse est un autre appel, hors sujet ici).
      const depots = h.requests.filter((r) => /verify-deposit/.test(r.url));
      assert.equal(depots.length, 1);
      const { url, options } = depots[0];
      assert.equal(url, "https://api.test/verify-deposit/fb");
      assert.equal(options.method, "POST");
      assert.equal(options.headers.Authorization, `Bearer ${ACCOUNT.authToken}`);
      assert.equal(options.headers["Content-Type"], "application/json");
      assert.deepEqual(JSON.parse(options.body), { wallet: ACCOUNT.wallet, txid: TXID });
      assert.deepEqual(h.deposits, []);
      assert.deepEqual(h.toasts, [{ message: h.context.I18N.t("FB_DEP_OK", SUCCESS.credited_sats, SUCCESS.fb_sats), kind: "good" }]);
      assert.ok(h.toasts[0].message.includes(String(SUCCESS.credited_sats)));
      assert.ok(h.toasts[0].message.includes(String(SUCCESS.fb_sats)));
      assert.deepEqual(h.browserWindow.events, ["fa:fb-liquidity"]);
      assert.equal(h.closed, 1);
    }
  });

  test(`${file} : FA garde sa route, son crédit et ses messages`, async () => {
    for (const [status, key] of Object.entries({ ok: "WL_DEP_OK", already_used: "WL_DEP_ALREADY_USED",
      wrong_recipient: "WL_DEP_FA_ADDRESS_OR_SENDER", invalid_amount: "WL_DEP_FA_INVALID_AMOUNT", sender_ambiguous: "WL_DEP_FA_AMBIGUOUS", audit_unavailable: "WL_DEP_AUDIT_UNAVAILABLE", sender_unverified: "WL_DEP_SENDER_UNVERIFIED", missing: "WL_DEP_NOT_FOUND" })) {
      const h = mount(code, { response: { status, credited: 321 } });
      await h.choose("fa"); h.enter(); await h.submit();
      const { url, options } = h.requests.find(({url})=>url.endsWith("/verify-deposit"));
      assert.equal(url, "https://api.test/verify-deposit");
      assert.equal(options.method, "POST");
      assert.equal(options.headers.Authorization, `Bearer ${ACCOUNT.authToken}`);
      assert.deepEqual(JSON.parse(options.body), { wallet: ACCOUNT.wallet, txid: TXID });
      assert.deepEqual(h.deposits, []);
      assert.deepEqual(h.syncs, status === "ok" ? [true] : []);
      assert.equal(h.toasts[0].message, status === "ok" ? h.context.I18N.t("WL_FA_DEPOSIT_SYNC") : h.context.I18N.t(key));
      assert.equal(h.closed, status === "ok" ? 1 : 0);
      assert.deepEqual(h.browserWindow.events, status === "ok" ? ["fa:fa-remainder"] : []);
    }
  });

  test(`${file} : les refus FB usuels sont localisés en FR/EN/ZH`, async () => {
    for (const lang of ["FR", "EN", "ZH"]) {
      for (const [status, key] of Object.entries(ERRORS)) {
        const h = mount(code, { lang, response: { status } });
        assert.ok(h.context.I18N.T[key]?.[lang]?.trim(), `${key}.${lang}`);
        await h.choose("fb"); h.enter(); await h.submit(); h.render();
        assert.deepEqual(h.toasts, [{ kind: "bad", message: h.context.I18N.t(key) }]);
        assert.ok(!h.toasts[0].message.includes(status), `code brut : ${status}`);
        assert.doesNotMatch(h.toasts[0].message, /%[sd]|undefined|NaN|(?:FB|WL)_DEP_/);
        assert.equal(h.closed, 0);
        assert.equal(h.button("WL_DEP_SEND").props.disabled, false);
        assert.deepEqual(h.deposits, []);
        assert.deepEqual(h.browserWindow.events, []);
      }
    }
  });

  test(`${file} : sous le minimum, le refus persiste avec les consignes et le TXID copiable`, async () => {
    const explanations = {
      FR: [/virement on-chain n[’']est pas annulé/i, /n[’']envoie pas de complément.+même transaction/i, /contacte le support.+TXID/i],
      EN: [/on-chain transfer is not reversed/i, /do not send .+same transaction/i, /contact support.+TXID/i],
      ZH: [/链上转账不会被撤销/, /请勿.+同一笔交易/, /提供 TXID.+联系支持/],
    };
    for (const [lang, words] of Object.entries(explanations)) {
      const h = mount(code, { lang, response: { status: "below_minimum", minimum_sats: lang === "FR" ? 345678 : "345678" } });
      await h.choose("fb");
      const oldLimit = /0[,.]001 FB.+100[\s,]?000 sats/;
      const newLimit = /0[,.]00345678 FB.+345[\s,]?678 sats/;
      assert.match(visibleText(h.tree), oldLimit, lang);
      h.enter(TXID.toUpperCase()); await h.submit(); h.render();
      const alert = nodes(h.tree).find((n) => n.props?.role === "alert");
      assert.ok(alert, lang);
      const copy = visibleText(alert);
      assert.match(copy, newLimit, lang);
      for (const word of words) assert.match(copy, word, lang);
      assert.equal(nodes(alert).find((n) => n.type === "CopyAddr")?.props.addr, TXID);
      assert.equal(nodes(h.tree).find((n) => n.type === "input").props.value, TXID.toUpperCase());
      assert.equal(h.closed, 0);
      assert.deepEqual(h.deposits, []);
      assert.deepEqual(h.browserWindow.events, []);
      assert.doesNotMatch(visibleText(h.tree), oldLimit, lang);
      assert.ok(visibleText(h.tree).search(newLimit) < visibleText(h.tree).indexOf(FB_POOL), lang);
      h.enter("b2".repeat(32));
      assert.ok(!nodes(h.tree).some((n) => n.props?.role === "alert"));
      assert.match(visibleText(h.tree), newLimit, lang);
      assert.doesNotMatch(visibleText(h.tree), oldLimit, lang);
      assert.deepEqual(nodes(h.tree).filter((n) => n.type === "CopyAddr").map((n) => n.props.addr), [FB_POOL]);
    }
  });

  test(`${file} : un refus sans seuil valable retire l'adresse même après édition du TXID`, async () => {
    for (const minimum_sats of [undefined, true, [345678], "3e5"]) {
      const h = mount(code, { response: { status: "below_minimum", minimum_sats } });
      await h.choose("fb");
      assert.ok(visibleText(h.tree).includes(FB_POOL));
      h.enter(); await h.submit(); h.render();
      const alert = nodes(h.tree).find((n) => n.props?.role === "alert");
      assert.ok(alert);
      assert.deepEqual(nodes(h.tree).filter((n) => n.type === "CopyAddr").map((n) => n.props.addr), [TXID]);
      assert.match(visibleText(alert), /support.+TXID/i);
      assert.doesNotMatch(visibleText(h.tree), /\bFB\s*\([\d\s,]+ sats\)/);
      h.enter("b2".repeat(32));
      assert.ok(!visibleText(h.tree).includes(FB_POOL));
      assert.ok(!nodes(h.tree).some((n) => n.type === "CopyAddr"));
      assert.match(visibleText(h.tree), /n[’']envoie pas de FB/i);
      assert.equal(h.button("WL_DEP_SEND").props.disabled, false);
    }
  });

  test(`${file} : erreurs inconnues, HTTP et réseau sans faux succès ni code brut`, async () => {
    for (const status of ["future_status", "constructor", "ok"]) {
      const h = mount(code, { fetcher: async () => ({ ok: false, json: async () => ({ status }) }) });
      await h.choose("fb"); h.enter(); await h.submit();
      assert.equal(h.toasts[0].message, h.context.I18N.t("FB_DEP_ERROR"));
      assert.equal(h.closed, 0);
      assert.deepEqual(h.browserWindow.events, []);
    }
    const h = mount(code, { fetcher: async () => { throw new Error("offline"); } });
    await h.choose("fb"); h.enter(); await h.submit(); h.render();
    assert.equal(h.toasts[0].message, h.context.I18N.t("WL_NET_ERROR"));
    assert.equal(h.button("WL_DEP_SEND").props.disabled, false);
    assert.equal(h.closed, 0);
    assert.deepEqual(h.browserWindow.events, []);
  });

  test(`${file} : changement de porte efface le TXID et un TXID invalide ne part jamais`, async () => {
    const h = mount(code);
    for (const asset of ["fa", "fb"]) {
      await h.choose(asset);
      for (const invalid of ["", TXID.slice(1), TXID + "0", TXID.slice(1) + "g"]) {
        h.enter(invalid);
        assert.equal(h.button("WL_DEP_SEND").props.disabled, true);
      }
      h.enter(" " + TXID.toUpperCase() + " ");
      assert.equal(h.button("WL_DEP_SEND").props.disabled, false);
    }
    await h.choose("fa"); h.enter(); await h.choose("fb");
    assert.equal(nodes(h.tree).find((n) => n.type === "input").props.value, "");
    await h.submit();
    h.enter("abc"); await h.submit();
    assert.equal(h.requests.filter((r) => /verify-deposit/.test(r.url)).length, 0);
    assert.ok(h.toasts.every((toast) => toast.message === h.context.I18N.t("WL_DEP_TXID_INVALID")));
  });

  test(`${file} : pendant une requête, portes et TXID sont verrouillés et aucun second envoi ne part`, async () => {
    let finish;
    const h = mount(code, { fetcher: (url) => /\/fb\?wallet=/.test(url) ? Promise.resolve({ok:true,json:async()=>({deposit_address:POOL})}) : new Promise((resolve) => { finish = resolve; }) });
    await h.choose("fb"); h.enter();
    const pending = h.submit(); h.render();
    assert.ok(nodes(h.tree).filter((n) => n.type === "button" || n.type === "input").every((n) => n.props.disabled));
    await h.choose("fa");
    assert.equal(h.button("WL_DEP_FB").props["aria-pressed"], true);
    await h.button("WL_DEP_DETECT").props.onClick();
    assert.equal(h.requests.filter((r) => /verify-deposit/.test(r.url)).length, 1);
    finish({ ok: true, json: async () => SUCCESS }); await pending;
    assert.equal(h.closed, 1);
  });

  test(`${file} : le bouton FB du Wallet ouvre DepositModal avec FB sélectionné`, async () => {
    const h = mount(code, { component: "Wallet", response: { status: "ok", fb_sats: 100000 } });
    await flush(); h.render();
    h.button("FB_CASE_OPEN").props.onClick(); h.render();
    const entry = nodes(h.tree).find((n) => n.type === h.context.FbCaseModal);
    assert.ok(entry);
    const modal = entry.type(entry.props);
    assert.equal(modal.type, h.context.DepositModal);
    assert.equal(modal.props.initialAsset, "fb");
    const deposit = mount(code, { props: modal.props });
    assert.equal(deposit.button("WL_DEP_FB").props["aria-pressed"], true);
    assert.equal(nodes(deposit.tree).filter((n) => n.type === "input").length, 1);
    h.unmount();
  });

  test(`${file} : le Wallet affiche un petit solde FB positif à huit décimales`, async () => {
    const h = mount(code, { component: "Wallet",
      fetcher: async () => ({ ok: true, json: async () => ({ fb_sats: 855 }) }) });
    await flush(); h.render();
    assert.match(visibleText(h.tree).replace(/\s+/g, " "), /0\.00000855 FB/);
    h.unmount();
  });

  test(`${file} : la Boutique affiche aussi le petit solde FB sans changer les prix`, async () => {
    for (const [fb_sats, expected] of [[855, "0.00000855 FB"], [123456789, "1.2346 FB"]]) {
      const h = mount(code, { component: "FbShopPanel", fetcher: async () => ({
        ok: true, json: async () => ({ premium_catalog_version: 1, fb_sats, items: [{ id: "xp2_30d", price_sats: 400000000 }] }),
      }) });
      await flush(); h.render();
      assert.ok(visibleText(h.tree).includes(h.context.I18N.t("FB_CASE_TITLE", expected)));
      assert.ok(visibleText(h.tree).includes(h.context.I18N.t("FB_BUY", "4.0000 FB")));
      h.unmount();
    }
  });

  test(`${file} : le succès FB déclenche le listener existant et relit GET /fb authentifié`, async () => {
    const browserWindow = eventWindow();
    let balance = 100000000;
    const wallet = mount(code, { component: "Wallet", browserWindow,
      fetcher: async () => ({ ok: true, json: async () => ({ fb_sats: balance }) }) });
    await flush(); wallet.render();
    assert.ok(visibleText(wallet.tree).replace(/\s+/g, " ").includes("1.0000 FB"));
    const deposit = mount(code, { browserWindow });
    await deposit.choose("fb"); deposit.enter();
    // Valeur GET distincte du POST : le test exige bien une relecture, pas une addition locale.
    balance = 2345678900;
    await deposit.submit(); await flush(); wallet.render();
    assert.equal(wallet.requests.filter(r => r.url.includes("/fb?wallet=")).length, 2);
    for (const { url, options } of wallet.requests.filter(r => r.url.includes("/fb?wallet="))) {
      assert.equal(url, `https://api.test/fb?wallet=${ACCOUNT.wallet}`);
      assert.equal(options.headers.Authorization, `Bearer ${ACCOUNT.authToken}`);
    }
    assert.ok(visibleText(wallet.tree).replace(/\s+/g, " ").includes("23.4568 FB"));
    wallet.unmount();
    browserWindow.dispatchEvent(new Event("fa:fb-liquidity")); await flush();
    assert.equal(wallet.requests.filter(r => r.url.includes("/fb?wallet=")).length, 2, "listener retiré au démontage");
  });
}

test("tous les nouveaux libellés de dépôt existent dans les trois langues", () => {
  const context = { window: {} };
  vm.runInNewContext(read("i18n.js"), context);
  const keys = ["WL_DEPOSIT", "WL_DEP_CHOOSE", "WL_DEP_FA", "WL_DEP_FB", "FB_DEP_INFO",
    "FB_DEP_CONFIRMS", "FB_DEP_LIMIT", "FB_DEP_MIN", "FB_DEP_MIN_UNAVAILABLE",
    "FB_DEP_BELOW_MINIMUM", "FB_DEP_OK", "FB_DEP_ERROR", ...Object.values(ERRORS)];
  for (const key of keys) for (const lang of ["FR", "EN", "ZH"]) {
    assert.ok(context.window.FA_I18N.T[key]?.[lang]?.trim(), `${key}.${lang}`);
  }
});

