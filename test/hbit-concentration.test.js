'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

function harness({ reduced = false, hidden = false } = {}) {
  const dir = path.join(__dirname, '../mini-jeux/hbit-la-trace');
  const source = fs.readFileSync(path.join(dir, 'jeu.js'), 'utf8');
  function element() {
    return {
      dataset: {}, style: {setProperty() {}}, classList: {add() {}},
      textContent: '', hidden: false, children: [],
      focus() {}, addEventListener() {}, setAttribute() {},
      append(node) { this.children.push(node); },
      replaceChildren(...nodes) { this.children = nodes; },
      removeAttribute(name) { if (name === 'data-interference') delete this.dataset.interference; }
    };
  }
  const nodes = new Map();
  const getElementById = id => {
    if (!nodes.has(id)) nodes.set(id, element());
    return nodes.get(id);
  };
  const board = getElementById('board');
  const field = board.parentElement = element();
  let time = 0;
  let frames = 0;
  const context = vm.createContext({
    window: {
      HbitLanguage: {lang:'fr', t: s => s, tr: s => s},
      HbitRanked: {status: () => Promise.reject(new Error('offline'))},
      matchMedia: () => ({matches: reduced}),
      FractalCircuit: {load: () => null, ownEcho: () => null},
      addEventListener() {}
    },
    document: {getElementById, createElement: element, querySelector: () => null, addEventListener() {}, hidden},
    location: {protocol:'file:'}, localStorage: {getItem: () => null, setItem() {}},
    performance: {now: () => time}, requestAnimationFrame: () => ++frames, cancelAnimationFrame() {},
  });
  const end = source.lastIndexOf('})();');
  assert.ok(end >= 0);
  vm.runInContext(source.slice(0, end) + `
    globalThis.qa = {
      round(at) { rankedRun = null; level = at; beginRound(); },
      ranked(run) { showRankedRun(run); },
      tick,
      reset: clearInterference,
      leave: () => showOverlay('timeout','','','')
    };
  ` + source.slice(end), context);
  return { ...context.qa, field, board, getElementById, advanceTo(ms) { time = ms; context.qa.tick(); } };
}

test('entraînement : premiers paliers plus tôt, une différence et toujours 45 s', () => {
  const game = harness();
  for (const [level, count, digits] of [[1,6,4],[2,6,4],[3,8,5],[6,8,5],[7,9,6],[12,10,7],[18,12,7],[22,12,8]]) {
    game.round(level);
    const ref = game.getElementById('reference').textContent;
    assert.equal(game.getElementById('time').textContent, '45 s');
    assert.equal(game.board.children.length, count);
    assert.equal(ref.replace('-', '').length, digits);
    const cells = game.board.children.map(cell => cell.children[0].textContent);
    const [target, ...extra] = cells.filter(s => s !== ref);
    assert.equal(extra.length, 0);
    assert.equal([...target].filter((s,i) => s !== ref[i]).length, 1);
  }
});

test('reflet : un signal hors grille dès le niveau 4 et aucun en mouvement réduit ou arrière-plan', () => {
  for (const options of [{}, {reduced:true}, {hidden:true}]) {
    const game = harness(options);
    game.round(4);
    game.advanceTo(1800);
    assert.equal(game.field.dataset.interference, undefined);
    const cells = game.board.children.map(cell => cell.children[0].textContent);
    game.advanceTo(1860);
    assert.equal(game.field.dataset.interference, options.reduced || options.hidden ? undefined : 'left');
    assert.deepEqual(game.board.children.map(cell => cell.children[0].textContent), cells);
    game.field.removeAttribute('data-interference');
    game.advanceTo(2300);
    assert.equal(game.field.dataset.interference, undefined, 'no second pulse');
  }
  const game = harness();
  game.round(4);
  game.advanceTo(1860);
  game.leave();
  assert.equal(game.field.dataset.interference, undefined);
});

test('tournoi : plateau, phase et chrono dictés par le serveur, sans reflet', () => {
  const game = harness();
  game.ranked({
    id:'test', level:4, lives:5, score:0, attempts:0, reference:'01-AB',
    cells:['01-AB','01-AB','01-AB','01-AB','01-AB','01-AE'], misses:[],
    status:'playing', remainingMs:42000,
  });
  assert.equal(game.board.children.length, 6);
  assert.equal(game.getElementById('phase-name').textContent, 'Acquisition');
  assert.equal(game.getElementById('time').textContent, '42 s');
  game.advanceTo(1900);
  assert.equal(game.field.dataset.interference, undefined);
});
