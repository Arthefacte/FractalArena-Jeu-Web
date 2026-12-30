const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const read = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
test('the public progress total accounts for the CSS and scripts actually loaded at entry', () => {
  const index = read('index.html');
  const sheets = [...index.matchAll(/<link rel="stylesheet"[^>]+>/g)];
  assert.ok(sheets.length > 10);
  assert.ok(sheets.every(([tag]) => tag.includes('media="print" data-fa-load')));
  const body = index.split('<body class="new-interface">')[1];
  const scripts = [...body.matchAll(/^  <script (?:type="module" )?src="([^"]+)"/gm)]
    .filter(([, src]) => !/^(?:preview-preload|sw-register)\.js\?/.test(src));
  assert.equal(Number(index.match(/data-total="(\d+)"/)[1]), sheets.length + scripts.length);
  assert.ok(body.indexOf('id="fa-startup"') < body.indexOf('vendor/react.production.min.js'));
});

function simulate({preview = false, warm, hash = '', search = '', pending = !!warm, available = true, prepareVisuals = async () => {}} = {}) {
  const nodes = {
    h1: {}, output: {}, progress: {value: 0}, '[data-fa-byte-detail]': {hidden:true}, '[data-fa-boot-error]': {hidden: true},
    button: {hidden: true, addEventListener() {}}, '[data-fa-full-preload]': {hidden:true, addEventListener(type, cb) { this[type]=cb; }}
  };
  const handlers = {}, timers = [];
  const shell = {dataset:{total:2}, querySelector: s => nodes[s], remove() { this.removed = true; }};
  const document = {
    documentElement: {}, body: {}, currentScript:{hasAttribute:()=>!!warm},
    root: pending ? {firstElementChild:{hasAttribute:()=>true},querySelector:()=>null} : undefined,
    getElementById(id) { return id === 'fa-startup' ? shell : this.root; },
    addEventListener(type, cb) { handlers[type] = cb; }, removeEventListener() {}
  };
  const window = {FA_LOCAL_PREVIEW: preview, FA_RUNTIME_PRELOAD: {warm, prepareVisuals, available:()=>available}};
  let inspect;
  vm.runInNewContext(read('startup-progress.js'), {
    window, document, navigator:{language:'fr-FR'}, location:{search,hash,href:'https://game.test/'+search+hash,assign(url){window.assigned=url;}}, URLSearchParams, URL,
    console:{warn(){}},
    MutationObserver: class { constructor(cb) { inspect = cb; } observe() {} disconnect() {} },
    setTimeout(cb,ms) { timers.push({cb,ms}); return timers.length; }, clearTimeout() {},
  });
  const css = {tagName:'LINK', hasAttribute: () => true, media:'print'};
  const script = {tagName:'SCRIPT', parentNode:document.body, src:'https://test.invalid/build/app.js?v=600'};
  return {nodes, handlers, timers, shell, document, window, inspect, css, script};
}

test('count loaded assets once, paint 100%, keep the overlay over the intro redirect', async () => {
  const n=simulate();
  n.handlers.load({target:n.css,type:'load'});
  assert.equal(n.css.media,'all');
  assert.equal(n.nodes.progress.value,50);
  n.handlers.load({target:n.css,type:'load'});
  assert.equal(n.nodes.progress.value,50);
  n.document.root={firstElementChild:{hasAttribute: () => true},querySelector:()=>null};
  n.handlers.load({target:n.script,type:'load'});
  assert.equal(n.nodes.progress.value,100);
  assert.equal(n.shell.removed,undefined);
  n.timers.find(x=>x.ms===230).cb();
  await n.window.FA_PAGE_LOAD;
  assert.equal(n.shell.removed,undefined);
  n.document.root.firstElementChild={hasAttribute: () => false};
  n.inspect();
  assert.equal(n.shell.removed,true);
});

test('a failed asset offers a retry without faking 100%', () => {
  const n=simulate();
  n.handlers.error({target:n.css,type:'error'});
  n.handlers.load({target:n.script,type:'load'});
  assert.equal(n.nodes.progress.value,50);
  assert.equal(n.nodes.button.hidden,false);
  assert.equal(n.nodes['[data-fa-boot-error]'].hidden,false);
  assert.equal(n.timers.some(x=>x.ms===230),false);
});

test('the local preview keeps its own loader and still activates styles', () => {
  const n=simulate({preview:true});
  n.inspect();
  n.handlers.load({target:n.css,type:'load'});
  assert.equal(n.shell.removed,true);
  assert.equal(n.css.media,'all');
  assert.equal(n.window.FA_PAGE_LOAD,undefined);
});

test('the startup title stays centered and does not inherit the decorative heading font', () => {
  const match=read('index.html').match(/#fa-startup #fa-startup-title *\{([^}]+)\}/);
  assert.ok(match);
  assert.match(match[1], /text-align:center/);
  assert.match(match[1], /font-family:system-ui,sans-serif !important/);
  assert.match(match[1], /text-shadow:none !important/);
});

test('starts the cinematic only after its required bytes have been stored', async () => {
  let done, tick, scope;
  const n=simulate({warm: (cb,opts) => new Promise(resolve => { tick=cb;done=resolve;scope=opts.scope; })});
  n.handlers.load({target:n.css,type:'load'});
  n.handlers.load({target:n.script,type:'load'});
  assert.equal(n.nodes.progress.value,20);
  assert.equal(scope,'full');
  assert.equal(n.nodes.h1.textContent,'Chargement complet du jeu');
  tick(50,100);
  assert.equal(n.nodes.progress.value,60);
  tick(100,100);
  assert.equal(n.nodes.progress.value,99);
  assert.equal(n.timers.some(x=>x.ms===230),false);
  done();
  await new Promise(setImmediate);
  assert.equal(n.nodes.progress.value,100);
  n.timers.find(x=>x.ms===230).cb();
  await n.window.FA_PAGE_LOAD;
});

test('a short-lived device login can be confirmed while full loading keeps the game covered', async () => {
  let done;
  const n=simulate({hash:'#link=EXAMPLE',warm: () => new Promise(resolve=>{done=resolve;})});
  n.document.root.firstElementChild={hasAttribute:()=>false};
  n.document.root.querySelector=()=>({});
  n.handlers.load({target:n.css,type:'load'});
  n.handlers.load({target:n.script,type:'load'});
  assert.equal(n.document.root.inert,false);
  assert.equal(n.shell.removed,undefined);
  assert.equal(n.nodes.progress.value,20);
  n.document.root.querySelector=()=>null;
  n.inspect();
  assert.equal(n.document.root.inert,true);
  done();await new Promise(setImmediate);
  n.timers.find(x=>x.ms===230).cb();
  assert.equal(n.shell.removed,true);
  assert.equal(n.document.root.inert,false);
  assert.match(read('app.jsx'),/className="fa-device-link-claim"/);
  assert.match(read('index.html'),/body:has\(#fa-startup\) \.overlay:has\(\.fa-device-link-claim\)/);
});

test('an interrupted asset warm-up cannot reach 100% and displays Retry', async () => {
  let fail, tick;
  const n=simulate({warm: cb => new Promise((resolve,reject) => { tick=cb;fail=reject; })});
  n.handlers.load({target:n.css,type:'load'});
  n.handlers.load({target:n.script,type:'load'});
  tick(52,100);
  fail(Error('mock asset unavailable'));
  await new Promise(setImmediate);
  assert.equal(n.nodes.progress.value,61);
  assert.equal(n.nodes.button.hidden,false);
  assert.equal(n.timers.some(x=>x.ms===230),false);
});

test('full preload starts automatically; no manual option or URL parameter', async () => {
  let scope;
  const full=simulate({warm:(_,opts)=>{scope=opts.scope;return Promise.resolve();}});
  full.handlers.load({target:full.css,type:'load'});
  full.handlers.load({target:full.script,type:'load'});
  assert.equal(scope,'full');
  assert.equal(full.nodes.h1.textContent,'Chargement complet du jeu');
  assert.doesNotMatch(read('index.html'),/data-fa-full-preload|Tout précharger/);
  assert.equal(full.window.assigned,undefined);
});

for (const search of ['?ouvert=1','?preload=opening','?preload=full','']) {
  test('direct or returning entry still checks the full profile: '+search, async () => {
    let finish,scope;
    const n=simulate({search,pending:false,warm:(_,opts)=>{scope=opts.scope;return new Promise(r=>{finish=r;});}});
    n.handlers.load({target:n.css,type:'load'});
    n.handlers.load({target:n.script,type:'load'});
    assert.equal(n.nodes.progress.value,20);
    n.document.root={firstElementChild:{hasAttribute:()=>false},querySelector:()=>null};
    n.inspect();
    assert.equal(scope,'full');
    assert.equal(n.shell.removed,undefined);
    assert.equal(n.document.root.inert,true);
    finish();await new Promise(setImmediate);
    n.timers.find(x=>x.ms===230).cb();
    assert.equal(n.shell.removed,true);
    assert.equal(n.document.root.inert,false);
  });
}

test('an environment without a service worker still waits for the HTTP preload fallback', async () => {
  let finish;
  const n=simulate({available:false,warm:()=>new Promise(r=>{finish=r;})});
  n.handlers.load({target:n.css,type:'load'});
  n.handlers.load({target:n.script,type:'load'});
  assert.equal(n.nodes.progress.value,20);
  assert.equal(n.shell.removed,undefined);
  assert.equal(n.nodes.button.hidden,true);
  finish();await new Promise(setImmediate);
  assert.equal(n.nodes.progress.value,100);
});

test('returning game waits for actual decoded visual preparation at 99%', async () => {
  let completeVisuals, prepCalls=0;
  const n=simulate({warm:cb=>{cb(100,100);return Promise.resolve();},
    prepareVisuals:()=>{prepCalls++;return new Promise(r=>{completeVisuals=r;});}});
  n.document.root.firstElementChild={hasAttribute:()=>false};
  n.handlers.load({target:n.css,type:'load'});
  n.handlers.load({target:n.script,type:'load'});
  await new Promise(setImmediate);
  assert.equal(prepCalls,1);
  assert.equal(n.nodes.h1.textContent,'Préparation des visuels');
  assert.equal(n.nodes.progress.value,99);
  assert.equal(n.document.root.inert,true);
  assert.equal(n.timers.some(x=>x.ms===230),false);
  completeVisuals();await new Promise(setImmediate);
  assert.equal(n.nodes.progress.value,100);
  n.timers.find(x=>x.ms===230).cb();
  assert.equal(n.shell.removed,true);
});

test('decode error never reports ready and shows retry', async () => {
  const n=simulate({warm:cb=>{cb(100,100);return Promise.resolve();},prepareVisuals:()=>Promise.reject(Error('decode'))});
  n.document.root.firstElementChild={hasAttribute:()=>false};
  n.handlers.load({target:n.css,type:'load'});
  n.handlers.load({target:n.script,type:'load'});
  await new Promise(setImmediate);
  assert.equal(n.nodes.progress.value,99);
  assert.equal(n.nodes.button.hidden,false);
  assert.equal(n.timers.some(x=>x.ms===230),false);
});

for(const missing of ['h1','output','progress','[data-fa-byte-detail]','[data-fa-boot-error]','button']) {
  test('streamed startup shell waits for '+missing+' without losing resource events', async()=>{
    const n=simulate();
    const child=n.nodes[missing];
    delete n.nodes[missing];
    assert.doesNotThrow(()=>n.handlers.load({target:n.css,type:'load'}));
    assert.doesNotThrow(()=>n.inspect());
    assert.equal(n.css.media,'all');
    n.nodes[missing]=child;
    n.document.root={firstElementChild:{hasAttribute:()=>false},querySelector:()=>null};
    assert.doesNotThrow(()=>n.inspect());
    assert.equal(n.nodes.progress.value,50);
    n.handlers.load({target:n.script,type:'load'});
    assert.equal(n.nodes.progress.value,100);
    n.timers.find(x=>x.ms===230).cb();
    await n.window.FA_PAGE_LOAD;
    assert.equal(n.shell.removed,true);
    assert.equal(n.document.root.inert,false);
  });
}

test("animated startup uses the existing real 512px PWA artwork, not a blocking dependency or artificial delay",()=>{const html=read("index.html"),manifest=JSON.parse(read("manifest.webmanifest")),shell=html.match(/<section id="fa-startup"[\s\S]*?<\/section>/)[0];assert.equal(manifest.background_color,"#05070f");assert.ok(manifest.icons.some(i=>i.src.startsWith("assets/pwa/icon-512.png?")));assert.match(shell,/src="assets\/pwa\/icon-512\.png\?v=\d+" width="512" height="512"/);assert.match(shell,/fa-startup-charge fire/);assert.match(shell,/fa-startup-charge ice/);assert.doesNotMatch(shell,/<(?:video|script|canvas)/i);assert.match(html,/@media\(prefers-reduced-motion:reduce\)[^\n]*animation:none!important/);assert.match(html,/html\[data-reduced-motion="true"\][^\n]*animation:none!important/);});
