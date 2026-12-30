"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const Babel = require("@babel/standalone");

const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const layout = Babel.transform(read("design-layout.jsx"), { presets: ["react"], sourceType: "script" }).code;
const store = read("app.jsx");
const actionsSource = ["toggleSelect", "pvpReorderDefense", "replaceSelected"].map(name => {
  const start = store.indexOf("    " + name + "(");
  assert.ok(start >= 0, name);
  return store.slice(start, store.indexOf("\n    },", start) + "\n    }".length);
}).join(",\n");

function elements(tree) {
  if (Array.isArray(tree)) return tree.flatMap(elements);
  if (!tree || typeof tree !== "object") return [];
  return [tree, ...tree.children.flatMap(elements)];
}

function team(initial = []) {
  const roster = ["a", "b", "c", "d", "absente"].map(id => ({
    id, name: id, type: "HASH", level: 3, rank: "C", rarity: "Common"
  }));
  const busyIds = new Set(["absente"]);
  let g = { roster, selected: initial, lang: "FR", options: {} };
  const states = [], notices = [];
  let index, nodes, dialog;
  const React = {
    createElement: (type, props, ...children) => ({ type, props: props || {}, children }),
    useState(value) {
      const i = index++;
      if (!(i in states)) states[i] = value;
      return [states[i], next => { states[i] = typeof next === "function" ? next(states[i]) : next; }];
    },
    useEffect() {},
    useRef: current => ({ current }),
  };
  const context = vm.createContext({ React, window: {}, setG: update => { g = update(g); } });
  vm.runInContext(read("i18n.js"), context);
  vm.runInContext(read("data.js"), context);
  const actions = vm.runInContext("({" + actionsSource + "})", context);
  context.window.useFA = () => ({ g, actions, toast: message => notices.push(message) });
  vm.runInContext(layout, context);

  function render() {
    index = 0;
    nodes = elements(context.window.DesignTeam({ sorted: roster, busyIds }));
    const picker = nodes.find(node => node.type?.name === "TeamReplacementDialog");
    dialog = picker && picker.type(picker.props);
    if (dialog) dialog.props.ref.current = { close: dialog.props.onClose };
  }
  function click(button) {
    assert.ok(button && !button.props.disabled, "Le bouton doit être utilisable");
    button.props.onClick();
    render();
  }
  const slots = () => nodes.filter(node => node.props["data-slot"] !== undefined);
  const slotAction = slot => elements(slots()[slot]).find(node => node.props.className?.includes("team-slot-action"));
  const candidate = id => elements(dialog).find(node => node.props["data-entity-id"] === id);
  render();
  return {
    moveButtons: slot => elements(slots()[slot]).filter(n=>n.props["data-move"]),
    slotAction, candidate, click, open: slot => click(slotAction(slot)), choose: id => click(candidate(id)),
    selection: () => Array.from(g.selected), ready: () => !nodes.find(node => node.props["data-guide"] === "team-enter").props.disabled,
    hasDialog: () => Boolean(dialog), notices,
    setSelection: ids => { g = { ...g, selected: ids }; render(); },
  };
}

test("équipe vide : ajouter successivement à l'avant, au milieu et à l'arrière", () => {
  const ui = team();
  const ids = ["a", "b", "c"];
  for (const [slot, id] of ids.entries()) {
    assert.equal(ui.ready(), false);
    assert.equal(ui.slotAction(slot).props["data-next-empty"], true);
    for (let later = slot + 1; later < 3; later++) assert.equal(ui.slotAction(later), undefined);
    ui.open(slot);
    for (const used of ids.slice(0, slot)) assert.equal(ui.candidate(used), undefined);
    assert.equal(ui.candidate("absente").props.disabled, true);
    ui.choose(id);
    assert.equal(ui.hasDialog(), false);
    assert.deepEqual(ui.selection(), ids.slice(0, slot + 1));
  }
  assert.equal(ui.ready(), true);
});

test("une place occupée permet de permuter deux membres ou de remplacer un seul membre", () => {
  const ui = team(["a", "b"]);
  ui.open(1);
  assert.equal(ui.candidate("b"), undefined);
  ui.choose("a");
  assert.deepEqual(ui.selection(), ["b", "a"]);
  ui.open(2);
  ui.choose("c");
  ui.open(1);
  ui.choose("d");
  assert.deepEqual(ui.selection(), ["b", "d", "c"]);
});

test("une expédition et un changement de formation pendant le choix sont protégés", () => {
  const ui = team(["a", "b", "c"]);
  ui.open(1);
  const away = ui.candidate("absente");
  assert.equal(away.props.disabled, true);
  // Vérifie aussi la garde dans le callback, indépendamment de l'attribut disabled.
  away.props.onClick();
  assert.deepEqual(ui.selection(), ["a", "b", "c"]);
  assert.equal(ui.notices.length, 1);
  ui.open(1);
  ui.setSelection(["b", "a", "c"]);
  ui.choose("d");
  assert.deepEqual(ui.selection(), ["b", "a", "c"]);
});

test('aucune flèche de déplacement sur le trio, même sans la bibliothèque',()=>{
 const ui=team(['a','b','c']);for(let i=0;i<3;i++)assert.equal(ui.moveButtons(i).length,0);
 ui.open(0);ui.choose('c');assert.deepEqual(ui.selection(),['c','b','a']);
});

test('la permutation du sélecteur reste accessible sans flèches',()=>{
 const ui=team(['a','b']);ui.open(0);ui.choose('b');assert.deepEqual(ui.selection(),['b','a']);
});
