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

function simulate({preview = false, warm, hash = '', search = '', pending = !!warm, available = true} = {}) {
  const nodes = {
    h1: {}, output: {}, progress: {value: 0}, '[data-fa-boot-error]': {hidden: true},
    button: {hidden: true, addEventListener() {}}, '[data-fa-full-preload]': {hidden:true, addEventListener(type, cb) { this[type]=cb; }}
  };
  const handlers = {}, timers = [];
  const shell = {dataset:{total:2}, querySelector: s => nodes[s], remove() { this.removed = true; }};
  const document = {
    documentElement: {}, body: {}, currentScript:{hasAttribute:()=>!!warm},
    root: pending ? {firstElementChild:{hasAttribute:()=>true}} : undefined,
    getElementById(id) { return id === 'fa-startup' ? shell : this.root; },
    addEventListener(type, cb) { handlers[type] = cb; }, removeEventListener() {}
  };
  const window = {FA_LOCAL_PREVIEW: preview, FA_RUNTIME_PRELOAD: {warm, available:()=>available}};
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
  n.document.root={firstElementChild:{hasAttribute: () => true}};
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
  assert.equal(scope,'opening');
  assert.equal(n.nodes.h1.textContent,'Préparation de la cinématique');
  tick(50,100);
  assert.equal(n.nodes.progress.value,60);
  tick(100,100);
  assert.equal(n.nodes.progress.value,99);
  assert.equal(n.timers.some(x=>x.ms===230),false);
  done();
  await Promise.resolve();
  assert.equal(n.nodes.progress.value,100);
  n.timers.find(x=>x.ms===230).cb();
  await n.window.FA_PAGE_LOAD;
});

test('a short-lived device login does not wait for hundreds of MB', () => {
  const n=simulate({hash:'#link=EXAMPLE',warm: () => { throw Error('QR must not wait'); }});
  n.handlers.load({target:n.css,type:'load'});
  n.handlers.load({target:n.script,type:'load'});
  assert.equal(n.nodes.progress.value,100);
  assert.equal(n.timers.some(x=>x.ms===230),true);
});

test('an interrupted asset warm-up cannot reach 100% and displays Retry', async () => {
  let fail, tick;
  const n=simulate({warm: cb => new Promise((resolve,reject) => { tick=cb;fail=reject; })});
  n.handlers.load({target:n.css,type:'load'});
  n.handlers.load({target:n.script,type:'load'});
  tick(52,100);
  fail(Error('mock asset unavailable'));
  await Promise.resolve();
  assert.equal(n.nodes.progress.value,61);
  assert.equal(n.nodes.button.hidden,false);
  assert.equal(n.timers.some(x=>x.ms===230),false);
});

test('full preload remains a conscious choice on the existing loading screen', () => {
  const n=simulate({warm:()=>Promise.resolve()});
  n.inspect();
  assert.equal(n.nodes['[data-fa-full-preload]'].hidden,false);
  n.nodes['[data-fa-full-preload]'].click();
  assert.equal(n.window.assigned,'https://game.test/?preload=full');
  let scope;
  const full=simulate({search:'?preload=full',warm:(_,opts)=>{scope=opts.scope;return Promise.resolve();}});
  full.handlers.load({target:full.css,type:'load'});
  full.handlers.load({target:full.script,type:'load'});
  assert.equal(scope,'full');
  assert.equal(full.nodes.h1.textContent,'Chargement complet du jeu');
});

test('direct access after the intro does not re-download any cinematic media', () => {
  const n=simulate({search:'?ouvert=1',warm:()=>{throw Error('must not preload again');}});
  n.handlers.load({target:n.css,type:'load'});
  n.handlers.load({target:n.script,type:'load'});
  assert.equal(n.nodes.progress.value,100);
});

test('a session that has already entered the game never waits for the intro', () => {
  const n=simulate({pending:false,warm:()=>{throw Error('must not preload');}});
  n.handlers.load({target:n.css,type:'load'});
  n.handlers.load({target:n.script,type:'load'});
  assert.equal(n.nodes.progress.value,20);
  n.document.root={firstElementChild:{hasAttribute:()=>false}};
  n.inspect();
  assert.equal(n.nodes.progress.value,100);
});

test('an environment without a service worker can still reach the cinematic fallback', () => {
  const n=simulate({available:false,warm:()=>{throw Error('unavailable');}});
  n.handlers.load({target:n.css,type:'load'});
  n.handlers.load({target:n.script,type:'load'});
  assert.equal(n.nodes.progress.value,100);
  assert.equal(n.nodes.button.hidden,true);
});
