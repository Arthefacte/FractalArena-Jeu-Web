const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const splash = fs.readFileSync(path.join(__dirname, '..', 'opening-boot-splash.js'), 'utf8');
const source = fs.readFileSync(path.join(__dirname, '..', 'opening-cinematic.js'), 'utf8');

test('la préparation suit les neuf étapes dans l’ordre, une seule fois chacune', () => {
  const status = { textContent: '' };
  const boot = { dataset: {}, style: {}, parentNode: {}, setAttribute() {}, remove() {} };
  const listeners = new Map();
  const window = {
    FA_I18N: { t: () => 'PREPARATION' },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    addEventListener(type, fn) { listeners.set(type, fn); },
    removeEventListener() {},
    dispatchEvent(event) { listeners.get(event.type)?.(event); }
  };
  class MutationObserver { observe() {} disconnect() {} }
  const document = {
    documentElement: { dataset: {} },
    getElementById: id => id === 'boot' ? boot : id === 'root' ? { children: [] } : null,
    querySelector: selector => selector === '#boot .boot-prep' ? status : null
  };
  vm.runInNewContext(splash, {
    window, document, MutationObserver, Event,
    Date: { now: () => 0 }, setTimeout: () => 1, clearTimeout() {}
  });

  const etapes = ['react', 'three', 'glb', 'environnement', 'shaders', 'textures', 'images', 'audio', 'polices'];
  assert.deepEqual(Array.from(window.FA_PREP.ETAPES), etapes);
  assert.equal(status.textContent, 'PREPARATION 0 %');
  etapes.forEach((nom, index) => {
    window.FA_PREP.etape(nom);
    const attendu = index === etapes.length - 1
      ? 'MINING GENESIS'
      : `PREPARATION ${Math.round(100 * (index + 1) / 9)} %`;
    assert.equal(status.textContent, attendu);
    const apresEtape = status.textContent;
    window.FA_PREP.etape(nom);
    assert.equal(status.textContent, apresEtape, `${nom} ne doit compter qu’une fois`);
    assert.equal(window.FA_PREP.pret(), index === etapes.length - 1);
  });
  assert.equal(status.textContent, 'MINING GENESIS');
});

test('les étapes de la cinématique sont acquittées après leurs événements réels', () => {
  for (const nom of ['three', 'glb', 'environnement', 'shaders', 'textures', 'images', 'audio', 'polices']) {
    assert.match(source, new RegExp(`(?:etape|marquer)\\(['\"]${nom}['\"]\\)`), `${nom} doit être annoncé dans la préparation`);
  }
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'opening-start.js'), 'utf8'), /etape\('react'\)/);
});
