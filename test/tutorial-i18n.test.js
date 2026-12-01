const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const Babel = require("@babel/standalone");

// i18n.js est une IIFE qui fait `window.FA_I18N = {...}`. On shim `window`
// sur le global pour pouvoir le charger en Node (identifiant `window` nu).
globalThis.window = {};
require("../i18n.js");
const { T } = globalThis.window.FA_I18N;

const KEYS = [
  "TUT_TITLE", "TUT_SKIP", "TUT_NEXT", "TUT_START", "TUT_HELP",
  "TUT_S1_T", "TUT_S1_B", "TUT_S2_T", "TUT_S2_B", "TUT_S3_T", "TUT_S3_B",
  "TUT_S4_T", "TUT_S4_B", "TUT_S5_T", "TUT_S5_B",
];
const LANGS = ["FR", "EN", "ZH"];

test("les 15 clés TUT_* existent dans les 3 langues, non vides", () => {
  for (const k of KEYS) {
    assert.ok(T[k], `clé manquante : ${k}`);
    for (const lg of LANGS) {
      assert.ok(T[k][lg] && T[k][lg].trim().length > 0, `${k}.${lg} vide`);
    }
  }
});

function tutorialHarness(initialG, localSeen = null) {
  let g = initialG;
  let open = false;
  let effects = [];
  const listeners = new Map();
  const window = {
    FA_I18N: { t: (key) => key },
    FA_UI_STATE: {},
    GuideMark: null,
    useFA: () => ({ g, actions: { pushUiState: () => {} } }),
    Modal: "Modal",
    addEventListener: (name, fn) => listeners.set(name, fn),
    removeEventListener: (name) => listeners.delete(name),
    dispatchEvent: (event) => listeners.get(event.type)?.(),
  };
  const context = {
    window,
    React: {
      useState: (initial) => [open, (value) => { open = typeof value === "function" ? value(open) : value; }],
      useEffect: (effect) => effects.push(effect),
      createElement: (type, props, ...children) => ({ type, props: props || {}, children }),
    },
    localStorage: { getItem: () => localSeen, setItem: () => {} },
    Event: function Event(type) { this.type = type; },
    console,
  };
  vm.runInNewContext(Babel.transform(
    fs.readFileSync(path.join(__dirname, "..", "tutorial.jsx"), "utf8"),
    { presets: ["react"] },
  ).code, context);
  const TutorialGate = window.TutorialGate;
  const flushEffects = () => { const pending = effects; effects = []; pending.forEach((effect) => effect()); };
  const render = (nextG = g, blocked = false) => {
    g = nextG;
    context.window.FA_UI_STATE = g.uiState || {};
    effects = [];
    const tree = TutorialGate({ blocked });
    flushEffects();
    return tree;
  };
  return { render, isOpen: () => open, window };
}

test("existing wallet waits for async /save hydration before deciding whether to auto-open", async () => {
  const h = tutorialHarness({ wallet: "bc1-player", uiState: {}, uiStateLoaded: false });
  h.render();
  assert.equal(h.isOpen(), false, "pending account state must not open onboarding");
  let resolveSave;
  const saveResponse = new Promise((resolve) => { resolveSave = resolve; });
  const hydrate = saveResponse.then(({ save }) => h.render({
    wallet: "bc1-player", uiState: save.ui_state, uiStateLoaded: true,
  }));
  resolveSave({ save: { ui_state: { tutorial_seen: true } } });
  await hydrate;
  assert.equal(h.isOpen(), false, "a seen account must stay closed after hydration");
});

test("authoritatively unseen account auto-opens after hydration, including a new-account 404", () => {
  const h = tutorialHarness({ wallet: "bc1-new", uiState: {}, uiStateLoaded: false }, "1");
  h.render();
  assert.equal(h.isOpen(), false, "pending account state must not open onboarding");
  h.render({ wallet: "bc1-new", uiState: {}, uiStateLoaded: true });
  assert.equal(h.isOpen(), true, "404/new-player state is authoritative and starts onboarding");
});

test("manual help remains available before account hydration", () => {
  const h = tutorialHarness({ wallet: "bc1-player", uiState: {}, uiStateLoaded: false }, "1");
  h.render();
  assert.equal(h.isOpen(), false, "auto-open remains gated while loading");
  h.window.dispatchEvent(new Event("fa-open-tutorial"));
  assert.equal(h.isOpen(), true, "the help event should open the tutorial at any time");
});

test("toutes les clés des sections Comment jouer sont traduites en FR/EN/ZH", () => {
  // Les titres, paragraphes et puces passent par t(s.t), t(s.b) et t(k) :
  // le contrôle des appels I18N.t("CLE") ne voit pas ces références indirectes.
  const source = fs.readFileSync(path.join(__dirname, "..", "tutorial.jsx"), "utf8");
  const sections = source.match(/const SECTIONS = \[([\s\S]*?)\n\];/);
  assert.ok(sections, "sections du guide introuvables");
  const keys = [...sections[1].matchAll(/"([A-Z][A-Z0-9_]+)"/g)].map(m => m[1]);
  assert.ok(keys.length > 0, "aucune clé de section vérifiée");
  const missing = [];
  for (const key of keys) {
    for (const lang of LANGS) {
      if (!T[key]?.[lang]?.trim() || T[key][lang] === key) missing.push(`${key}.${lang}`);
    }
  }
  assert.deepStrictEqual(missing, [], "ces clés seraient affichées au joueur dans le guide");
});
