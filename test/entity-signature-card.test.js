"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");
const I = require("../i18n.js");
const types = ["HASH", "MINING", "LEDGER", "BLOCK", "NETWORK", "GENESIS"];
const fr = ["Paquet fantôme", "Forage profond", "Contre-écriture", "Bloc scellé", "Relais prioritaire", "Point de restauration"];

function read(file) {
  return fs.readFileSync(path.join(__dirname, "..", file), "utf8");
}

function find(node, predicate) {
  if (Array.isArray(node)) {
    for (const child of node) {
      const match = find(child, predicate);
      if (match) return match;
    }
  } else if (node && typeof node === "object") {
    return predicate(node) ? node : find(node.children, predicate);
  }
  return undefined;
}

function teamSetup(entity, lang, selected = []) {
  I.setLang(lang);
  let cursor = 0;
  const state = [];
  const React = {
    createElement: (type, props, ...children) => ({ type, props: props || {}, children }),
    useState(defaultValue) {
      const ix = cursor++;
      if (!(ix in state)) state[ix] = defaultValue;
      return [state[ix], next => { state[ix] = next; }];
    },
    useRef(current) { return { current }; },
    useEffect() {},
    useId: () => ":signature:",
  };
  const window = {
    FA_I18N: I, CreatureCard() {}, Modal() {},
    DesignRelicSlot() {}, DesignCoreSlot() {}, DesignTalentSlot() {},
    useFA: () => ({ g: { options: {}, roster: [entity], selected, lang }, actions: {} }),
  };
  const context = vm.createContext({ window, React });
  vm.runInContext(read("data.js"), context);
  vm.runInContext(read("build/design-layout.js"), context);
  function render() {
    cursor = 0;
    return window.DesignTeam({ sorted: [entity], busyIds: new Set() });
  }
  return { window, render };
}

test("Team catalogue inspection opens labeled signature for each original and preserves talents in all languages", () => {
  for (const lang of ["FR", "EN", "ZH"]) {
    for (let index = 0; index < types.length; index++) {
      const type = types[index];
      const { window, render } = teamSetup({ id: 1, type, rarity: "common" }, lang);
      assert.equal(find(render(), n => n.type === window.Modal), undefined);
      find(render(), n => n.type === window.CreatureCard && n.props.inspect).props.inspect();
      const modal = find(render(), n => n.type === window.Modal);
      const signature = find(modal, n => n.type.name === "EntitySignature");
      const section = signature.type(signature.props);
      const title = find(section, n => n.type === "h3");
      assert.equal(title.props.id, section.props["aria-labelledby"]);
      const name = I.T[`ENTITY_SIGNATURE_${type}_NAME`][lang];
      if (lang === "FR") assert.equal(name, fr[index]);
      assert.equal(title.children[0], name);
      assert.equal(find(section, n => n.type === "p").children[0], I.T[`ENTITY_SIGNATURE_${type}_BODY`][lang]);
      assert.deepEqual(find(section, n => n.type === "footer").children.map(n => n.children[0]), [
        I.T.ENTITY_SIGNATURE_ONCE[lang], I.T.ENTITY_SIGNATURE_MODES[lang],
      ]);
      assert.ok(find(modal, n => n.type === window.DesignTalentSlot));
      modal.props.onClose();
      assert.equal(find(render(), n => n.type === window.Modal), undefined);
    }
  }
});

test("Inspecting a lineup member uses the same modal; fusion cards do not claim original abilities", () => {
  const { window, render } = teamSetup({ id: 1, type: "HASH", rarity: "common", fusion_art: { primary: "HASH", secondary: "MINING" } }, "FR", [1]);
  find(render(), n => n.props.className === "play-entity-art stage-slot" && !n.props.disabled).props.onClick();
  const modal = find(render(), n => n.type === window.Modal);
  const signature = find(modal, n => n.type.name === "EntitySignature");
  assert.equal(signature.type(signature.props), null);
  assert.ok(find(modal, n => n.type === window.DesignTalentSlot));
});
