"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const Babel = require("@babel/standalone");

const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const completeDiscovery = {
  eligible: true, game_done: true, remaining: 0,
  dust_sent: true, txid_verified: true,
};
const languages = {
  FR: { connected: /déjà connecté/, balance: /solde .+ confirmé/, noDeposit: /aucun dépôt .+ jeu/i,
    only: /seuls les gains en attente de vérification/i, locked: /utilisable en jeu.+ne peut pas être retiré/i },
  EN: { connected: /already connected/, balance: /confirmed FB balance/, noDeposit: /no deposit .+ game/i,
    only: /only earnings pending verification/i, locked: /used in the game.+cannot be withdrawn/i },
  ZH: { connected: /已连接/, balance: /已确认的 FB 余额/, noDeposit: /无需向游戏充值/,
    only: /仅解锁待验证收益/, locked: /可在游戏中使用.+无法提现/ },
};

function elements(tree) {
  if (Array.isArray(tree)) return tree.flatMap(elements);
  return tree && typeof tree === "object" ? [tree, ...elements(tree.children)] : [];
}

function visibleText(tree) {
  if (Array.isArray(tree)) return tree.map(visibleText).join(" ");
  if (tree && typeof tree === "object") return visibleText(tree.children);
  return typeof tree === "string" ? tree : "";
}

function mount(code, lang, accountKind, discovery, onchainVerified = false) {
  const states = [], toasts = [];
  let hook = 0, checks = 0;
  const g = { accountKind, linkedWallet: "", onchainVerified };
  const window = {
    Modal: "Modal", SectionHead: "SectionHead",
    useFA: () => ({ g, actions: {
      discoveryState: async () => ({ ok: true, data: discovery }),
      verifyOnchain: async () => {
        checks++;
        g.onchainVerified = true;
        return { ok: true, verified: true };
      },
    }, toast: (message, kind) => toasts.push({ message, kind }) }),
  };
  const React = {
    Fragment: "Fragment", createElement: (type, props, ...children) => ({ type, props, children }),
    useState(initial) {
      const i = hook++;
      if (!(i in states)) states[i] = typeof initial === "function" ? initial() : initial;
      return [states[i], (value) => { states[i] = value; }];
    },
    useEffect() {},
    useRef: (current) => ({ current }),
  };
  const context = vm.createContext({ window, React, localStorage: { getItem: () => null } });
  for (const script of [read("account-ui.js"), read("i18n.js"), code]) vm.runInContext(script, context);
  const i18n = window.FA_I18N;
  i18n.setLang(lang);
  function render() { hook = 0; return window.LockedBanner(); }
  function button(tree, key) {
    return elements(tree).find((node) => node.type === "button" && visibleText(node).trim() === i18n.t(key));
  }
  return {
    window, i18n, render, button, toasts,
    get checks() { return checks; },
    async open() {
      const open = button(render(), "ACC_LOCKED_HOW");
      assert.ok(open);
      open.props.onClick();
      await new Promise((resolve) => setImmediate(resolve));
      return render();
    },
  };
}

for (const file of ["account.jsx", "build/account.js"]) {
  const code = file.endsWith(".jsx")
    ? Babel.transform(read(file), { presets: ["react"], sourceType: "script" }).code : read(file);

  test(`${file} : le natif éligible avec Découverte terminée peut vérifier son activité`, async () => {
    for (const lang of Object.keys(languages)) {
      const h = mount(code, lang, "unisat", completeDiscovery);
      const tree = await h.open();
      const discovery = elements(tree).find((node) => node.type === h.window.CryptoVolet);
      assert.ok(discovery, lang);
      assert.equal(discovery.props.disc, completeDiscovery);
      const check = h.button(tree, "ACC_VERIFY_BTN");
      assert.ok(check, `${lang} : bouton de vérification masqué par Découverte`);
      assert.equal(h.checks, 0, lang);
      assert.ok(!elements(tree).some((node) => node.type === h.window.LinkWalletButton));
      await check.props.onClick();
      assert.equal(h.checks, 1, lang);
      assert.equal(h.render(), null, lang);
    }
  });

  test(`${file} : l'aide native décrit le wallet connecté et le solde confirmé en FR/EN/ZH`, async () => {
    for (const [lang, words] of Object.entries(languages)) {
      const h = mount(code, lang, "unisat", { eligible: false });
      const tree = await h.open();
      const copy = visibleText(tree);
      assert.ok(!copy.includes(h.i18n.t("ACC_HOWTO_2")), lang);
      for (const word of [words.connected, words.balance, words.noDeposit, words.only, words.locked, /Fractal Bitcoin/]) {
        assert.match(copy, word, lang);
      }
      assert.ok(h.button(tree, "ACC_VERIFY_BTN"), lang);
    }
  });

  test(`${file} : le généré garde la liaison hors parcours et le volet Découverte s'il est éligible`, async () => {
    for (const lang of Object.keys(languages)) {
      for (const eligible of [false, true]) {
        const disc = { eligible, game_done: false };
        const h = mount(code, lang, "generated", disc);
        const tree = await h.open();
        assert.ok(visibleText(tree).includes(h.i18n.t("ACC_HOWTO_2")), lang);
        assert.ok(!h.button(tree, "ACC_VERIFY_BTN"), lang);
        const discovery = elements(tree).find((node) => node.type === h.window.CryptoVolet);
        assert.equal(!!discovery, eligible, lang);
        if (eligible) assert.equal(discovery.props.disc, disc, lang);
        assert.equal(elements(tree).some((node) => node.type === h.window.LinkWalletButton), !eligible, lang);
      }
    }
  });

  test(`${file} : le compte déjà vérifié n'affiche pas de bandeau`, () => {
    for (const lang of Object.keys(languages)) {
      for (const kind of ["generated", "unisat"]) {
        assert.equal(mount(code, lang, kind, completeDiscovery, true).render(), null);
      }
    }
  });

  test(`${file} : les succès de vérification et de liaison bornent les gains libérés`, async () => {
    for (const [lang, words] of Object.entries(languages)) {
      const h = mount(code, lang, "unisat", { eligible: false });
      await h.button(await h.open(), "ACC_VERIFY_BTN").props.onClick();
      assert.equal(h.toasts[0].kind, "good");
      for (const copy of [h.toasts[0].message, h.i18n.t("ACC_LINK_OK")]) {
        assert.match(copy, words.only, lang);
        assert.match(copy, words.locked, lang);
      }
      assert.doesNotMatch(h.i18n.t("DISC_TXID_OK"), /tes gains sont débloqués|your earnings are unlocked|收益已解锁/i, lang);
    }
  });
}
