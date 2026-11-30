const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const Babel = require("@babel/standalone");
const GU = require("../guide-ui.js");

// Exercise the real component's refresh loop, without a game account or fight.
// Only React's hooks and the DOM controls it observes are replaced.
const source = fs.readFileSync(path.join(__dirname, "..", "guide.jsx"), "utf8");
const componentSource = source.slice(0, source.indexOf("function GuideBar()"))
  + "\nwindow.GuideFocusForTest = GuideFocus;";
const compiled = Babel.transform(componentSource, { presets: ["react"], sourceType: "script" }).code;

function harness({ arena = false } = {}) {
  const slots = [], setters = [], flags = new Set(arena ? [] : ["fa-busy"]);
  let cursor = 0, pending = null, cleanup = null, refresh = null;
  let active = !arena, scrolls = 0, modal = null;
  let props = {
    res: { target: arena ? "arene-attack" : "fosse-loop", view: arena ? "arene" : "fosse", step: { id: arena ? "d_pvp" : "d_level" }, index: arena ? 5 : 2, total: 6 },
    g: { view: arena ? "arene" : "fosse", selected: ["a", "b", "c"], freeFights: 2 },
    go() {},
  };
  const control = (label, isLoop = false) => ({
    disabled: false, tagName: "BUTTON", innerText: label,
    getAttribute: key => key === "aria-pressed" ? String(isLoop && active) : null,
    getClientRects: () => [{}],
    getBoundingClientRect: () => ({ left: 50, top: 600, width: 160, height: 40 }),
  });
  const controls = { "fosse-loop": control("Boucle", true), "camp-fight": control("Campagne"), "arene-attack": control("Attaquer") };
  const find = selector => controls[selector.match(/^\[data-guide="([^"]+)"\]$/)?.[1]];
  const modalElement = { getClientRects: () => modal?.visible ? [{}] : [] };
  const window = {
    FA_I18N: { t: key => key }, FA_GUIDE_UI: GU, FA_ACCOUNT: {},
    innerHeight: 1000, addEventListener() {}, removeEventListener() {},
    scrollBy() { scrolls++; },
  };
  const React = {
    useState(initial) {
      const i = cursor++;
      if (!(i in slots)) slots[i] = typeof initial === "function" ? initial() : initial;
      setters[i] = value => { slots[i] = typeof value === "function" ? value(slots[i]) : value; };
      return [slots[i], setters[i]];
    },
    useRef(initial) {
      const i = cursor++;
      if (!(i in slots)) slots[i] = { current: initial };
      return slots[i];
    },
    useEffect(effect, deps) {
      const i = cursor++;
      if (!slots[i] || deps.some((value, n) => value !== slots[i][n])) pending = effect;
      slots[i] = deps;
    },
    createElement(type, props, ...children) { return { type, props, children }; },
  };
  const document = {
    body: { classList: {
      contains: name => flags.has(name),
      toggle(name, value) { if (value) flags.add(name); else flags.delete(name); },
      remove: name => flags.delete(name),
    } },
    documentElement: { clientWidth: 900 },
    querySelector: find,
    querySelectorAll: selector => {
      if (modal && selector.split(",").map(s => s.trim()).includes(modal.selector)) return [modalElement];
      return find(selector) ? [find(selector)] : [];
    },
  };
  vm.runInNewContext(compiled, {
    React, window, document, getComputedStyle: () => ({ visibility: "visible" }),
    setInterval(fn) { refresh = fn; return 1; },
    clearInterval() { refresh = null; },
  });
  function render() {
    cursor = 0;
    let tree = window.GuideFocusForTest(props);
    if (pending) {
      const effect = pending; pending = null;
      if (cleanup) cleanup();
      cleanup = effect();
      cursor = 0;
      tree = window.GuideFocusForTest(props);
    }
    return tree;
  }
  return {
    render,
    tick({ loop = active, busy = flags.has("fa-busy") } = {}) {
      active = loop;
      if (busy) flags.add("fa-busy"); else flags.delete("fa-busy");
      refresh();
      return render();
    },
    collapse() { setters[0](false); return render(); },
    showModal(selector = ".modal-backdrop", visible = true) {
      modal = { selector, visible };
      refresh();
      return render();
    },
    closeModal() {
      modal = null;
      refresh();
      return render();
    },
    nextStep() {
      props = { ...props,
        res: { ...props.res, target: "camp-fight", view: "campaign", step: { id: "d_camp" }, index: 3 },
        g: { ...props.g, view: "campaign" },
      };
      return render();
    },
    coaching: () => flags.has("guide-coaching"),
    scrolls: () => scrolls,
  };
}

test("le guide reste masqué pendant les combats ET les pauses d'une boucle active", () => {
  const h = harness();
  assert.equal(h.render(), null);
  for (const busy of [false, true, false, true, false]) {
    assert.equal(h.tick({ busy }), null, "aucun panneau entre les combats");
    assert.equal(h.coaching(), false, "pas de voile ni de masquage des jauges");
    assert.equal(h.scrolls(), 0, "aucun recentrage pendant la boucle");
  }
});

test("arrêter la boucle attend la fin du combat puis rend le guide à l'étape en cours", () => {
  const h = harness();
  h.render();
  assert.equal(h.tick({ loop: false, busy: true }), null);
  const tree = h.tick({ busy: false });
  assert.equal(tree.props["data-fa"], "guide-focus");
  assert.equal(h.coaching(), true);
  assert.equal(h.scrolls(), 1, "recentrage seulement au retour de l'aide");
});

test("le bouton d'aide réduite ne réapparaît pas non plus entre les combats", () => {
  const h = harness();
  h.render();
  assert.equal(h.collapse(), null);
  assert.equal(h.tick({ busy: false }), null);
  const tree = h.tick({ loop: false });
  assert.equal(tree.props.className, "guide-focus-resume");
  assert.equal(h.coaching(), false);
});

test("la prochaine étape peut afficher sa consigne malgré l'ancien bouton de boucle", () => {
  const h = harness();
  h.render();
  h.tick({ busy: false });
  const tree = h.nextStep();
  assert.equal(tree.props["data-fa"], "guide-focus");
  assert.equal(h.coaching(), true);
});

for (const selector of [".modal-backdrop", ".overlay", "dialog[open]"]) {
  test(`la fenêtre ${selector} masque le guide d'Arène et rend la cible après fermeture`, () => {
    const h = harness({ arena: true });
    assert.equal(h.render().props["data-fa"], "guide-focus");
    assert.equal(h.coaching(), true);
    const before = h.scrolls();
    assert.equal(before, 1);

    // La carte adversaire et son bouton restent dans le DOM derrière la fenêtre.
    assert.equal(h.showModal(selector), null, "ni panneau, ni cadre, ni flèche au-dessus de la fenêtre");
    assert.equal(h.coaching(), false, "aucun voile de guidage pendant la préparation");
    for (let n = 0; n < 3; n++) assert.equal(h.tick(), null);
    assert.equal(h.scrolls(), before, "aucun recentrage sur le bouton masqué");

    assert.equal(h.closeModal().props["data-fa"], "guide-focus");
    assert.equal(h.coaching(), true);
    assert.equal(h.scrolls(), before + 1, "la cible est recentrée une fois à la fermeture");
    h.tick();
    assert.equal(h.scrolls(), before + 1, "pas de recentrage répété");
  });
}

test("l'aide réduite reste masquée pendant la préparation d'attaque", () => {
  const h = harness({ arena: true });
  h.render();
  assert.equal(h.collapse().props.className, "guide-focus-resume");
  const before = h.scrolls();
  assert.equal(h.showModal(), null);
  assert.equal(h.tick(), null);
  assert.equal(h.coaching(), false);
  assert.equal(h.scrolls(), before);
  assert.equal(h.closeModal().props.className, "guide-focus-resume");
  assert.equal(h.scrolls(), before, "la fermeture ne développe pas l'aide réduite");
});

test("une fenêtre de préparation invisible ne bloque pas le guide", () => {
  const h = harness({ arena: true });
  h.render();
  assert.equal(h.showModal(), null);
  const before = h.scrolls();
  assert.equal(h.showModal(".modal-backdrop", false).props["data-fa"], "guide-focus");
  assert.equal(h.coaching(), true);
  assert.equal(h.scrolls(), before + 1);
});
