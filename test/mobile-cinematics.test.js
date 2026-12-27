const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('intro: 60 Hz for the central emblem in motion, original mirror cadence and energy detail', () => {
  const opening = read('opening-cinematic.js');
  const energy = read('opening-energy.js');
  assert.match(opening, /fullQuality \|\| tRef\.current < duration \? 60 : 30/);
  assert.match(opening, /fullQuality \? 60 : 30/);
  assert.match(energy, /particleCount: mobile \? 260 : 460/);
  assert.match(energy, /ribbonCount: mobile \? 8 : 10/);
  assert.match(energy, /ringCount: mobile \? 4 : 5/);
  assert.match(energy, /const shards = s\.mobile \? 65 : 110/);
  assert.match(energy, /budget = mobile \? 750000 : 2000000/);
  assert.match(energy, /Math\.floor\(nextTime \* 30\)/);
});
test('expedition: deduplicate presentation writes and keep node scopes independent', () => {
  const s = read('expeditions.jsx');
  const snippet = s.slice(s.indexOf('const lastStyle = new WeakMap();'), s.indexOf('const media = window.matchMedia', s.indexOf('const lastStyle = new WeakMap();')));
  const setCss = vm.runInNewContext(snippet + '\nsetCss');
  const calls = [];
  const node = () => ({style:{setProperty:(...args)=>calls.push(args)}});
  const first=node(), second=node();
  setCss(first,'--opening','10%');setCss(first,'--opening','10%');
  setCss(second,'--opening','10%');setCss(first,'--opening','11%');
  assert.equal(calls.length,3);
  assert.match(s,/doors\.forEach\(door => setCss\(door,"--opening"/);
  assert.match(s,/setCss\(platform,"--journey"/);
  assert.doesNotMatch(s,/stage\.style\.setProperty\("--(?:opening|down|journey|power|gallery-dim|rail-show)"/);
});
test('expedition: preloads only visual assets, keeps server responses and automatic skip intact', () => {
  const s = read('expeditions.jsx');
  const warm = s.slice(s.indexOf('function warmSas('),s.indexOf('function ExpeditionSas('));
  assert.doesNotMatch(warm,/fetch\(|actions\.|expeditionsStart|expeditionsClaim/);
  assert.match(warm,/\.map\(b => window\.NewInterface\?\.entityCardArt\(b\) \|\| D\.artFor\(b\)\)/);
  assert.match(s,/const SAS_DURATION = 3700/);
  assert.match(s,/const now = performance\.now\(\)/);
  assert.match(s,/setTimeout\(begin, 900\)/);
  assert.match(s,/if \(media\.matches \|\| typeof modal\.showModal !== "function"\) \{ onDone\(\); return; \}/);
  assert.match(s,/setFx\(\{ worldId: selWorld, cards, endsAt: new Date\(r\.expedition\.ends_at\), warm \}\)/);
  assert.match(s,/if \(!r\.ok\).*return; \}/);
});

test('expedition retains the original filters, lighting and card art',()=>{
  const css=read('expedition-dock.css');
  assert.match(css,/\.fa-sas-gallery\{[^}]*filter:brightness\(\.92\) saturate\(\.86\)/);
  assert.match(css,/\.fa-sas-gallery::after\{[^}]*mix-blend-mode:screen/);
  assert.doesNotMatch(css,/\.fa-sas-gallery\{filter:none/);
  assert.match(read('expeditions.jsx'),/<window\.CreatureCard beast=\{b\} result hideStats \/>/);
});
