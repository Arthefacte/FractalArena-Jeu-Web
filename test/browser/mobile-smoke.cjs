'use strict';
// Browser smoke of the real committed web build. No wallet, no API credentials,
// no account creation, and no blockchain or production service communication.
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const base = 'http://127.0.0.1:8137';
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const timeout = 120000;
const errors = [];
let server, browser;

async function waitServer() {
  const end = Date.now() + 15000;
  while (Date.now() < end) {
    if (server.exitCode !== null) throw Error('Preview server stopped: ' + server.exitCode);
    try {
      const r = await fetch(base + '/version.json', { signal: AbortSignal.timeout(1000) });
      if (r.ok) return await r.json();
    } catch {}
    await sleep(100);
  }
  throw Error('Local preview server did not start');
}

async function newContext(width, serviceWorkers) {
  const context = await browser.newContext({
    viewport: { width, height: 844 },
    deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    locale: 'fr-FR', reducedMotion: 'reduce', serviceWorkers,
  });
  // Only test-local traffic is allowed. Preview itself has an API guard;
  // this also intercepts attempted external resources (including public APIs).
  // Chromium gets a DNS-deny-all rule below as defense in depth, including SW.
  await context.route('**/*', route => {
    const u = new URL(route.request().url());
    const local = u.origin === base && ['GET', 'HEAD'].includes(route.request().method());
    return local ? route.continue() : route.abort('blockedbyclient');
  });
  return context;
}

function watch(page, label) {
  page.on('pageerror', err => errors.push(label + ': ' + err.message));
  page.on('console', msg => {
    if (msg.type() === 'warning' && /Static preparation failed/.test(msg.text()))
      console.warn(label, msg.text());
  });
}

async function insideViewport(locator, label) {
  await locator.waitFor({ state: 'visible', timeout: 10000 });
  const box = await locator.boundingBox();
  assert.ok(box && box.width > 0 && box.height > 0, label + ' has no visible hit target');
  const width = await locator.page().evaluate(() => innerWidth);
  assert.ok(box.x >= -1 && box.x + box.width <= width + 1,
    label + ' clipped horizontally: ' + JSON.stringify({ box, width }));
}

async function entry(page, version, label) {
  const start = Date.now();
  await page.goto(base + '/?ouvert=1&lang=FR', { waitUntil: 'domcontentloaded', timeout });
  await page.locator('.entry-screen').waitFor({ state: 'visible', timeout });
  await page.locator('#fa-startup').waitFor({ state: 'detached', timeout });
  const data = await page.evaluate(async () => {
    const load = window.FA_PAGE_LOAD;
    if (!load || typeof load.then !== 'function') throw Error('Actual startup gate is absent');
    await load;
    const profile = matchMedia('(min-width: 800px) and (hover: hover) and (pointer: fine)').matches
      ? 'desktop' : 'mobile';
    const list = window.FA_RUNTIME_ASSETS.filter(f => f[3] === 'all' || f[3] === profile);
    const cache = await caches.open('fa-runtime-assets-v1');
    const present = new Set((await cache.keys()).map(req => req.url));
    return {
      profile, expected: list.length,
      missing: list.filter(([p, , stamp]) => !present.has(new URL(p + '?fa-asset=' + stamp, location.origin).href))
        .map(row => row[0]),
      controlled: !!navigator.serviceWorker.controller,
      inert: document.getElementById('root').inert,
      cacheNames: await caches.keys(),
      appVersion: window.FA_ASSET_V,
    };
  });
  assert.equal(data.profile, 'mobile');
  assert.equal(data.controlled, true, 'real PWA service worker did not activate');
  assert.equal(data.inert, false, 'startup overlay left root inert');
  assert.ok(data.expected > 0, 'manifest is empty');
  assert.deepEqual(data.missing, [], 'incomplete static asset preparation');
  assert.ok(!data.cacheNames.includes('fa-v1'), 'obsolete FA cache remained');
  assert.ok(data.cacheNames.includes('ci-unrelated-cache'), 'unrelated cache was purged');
  await insideViewport(page.locator('.entry-create button'), label + ' play');
  await insideViewport(page.locator('.entry-recovery button'), label + ' account recovery');
  console.log(label, { version, pixels: page.viewportSize().width, assets: data.expected, ms: Date.now() - start });
}

async function startupAndPwa(version) {
  const context = await newContext(320, 'allow');
  try {
    const page = await context.newPage();
    watch(page, 'startup/PWA');
    // We're in a fresh temporary profile. Create only synthetic caches to test
    // activation cleanup (no existing user cache can be touched).
    await page.goto(base + '/version.json');
    await page.evaluate(async () => {
      await caches.open('fa-v1');
      await caches.open('ci-unrelated-cache');
    });
    await entry(page, version, 'cold entry');
    // Exercise the real recovery panel without typing or submitting a code.
    await page.locator('.entry-recovery button').click();
    await page.locator('.acc-qr-toggle').waitFor({ state: 'visible' });
    assert.equal(await page.locator('.overlay input.field').isVisible(), true);
    assert.equal(await page.locator('.overlay .btn-gold').isEnabled(), false,
      'empty recovery code must not be submittable');
    // Re-enter with the same service worker/cache; this is not an FPS claim.
    await entry(page, version, 'warm entry');
    // New illustrated loop marks must survive a warm, controlled PWA, including offline.
    await page.waitForFunction(()=>navigator.serviceWorker.controller?.scriptURL.endsWith('/sw.js'));
    await context.setOffline(true);
    try {
      const icons = await page.evaluate(async () => {
        const cache = await caches.open('fa-runtime-assets-v1');
        const result = [];
        for (const name of ['loop-auto', 'loop-pass']) {
          const path = '/assets/nav-icons/citadel/' + name + '.webp';
          const row = window.FA_RUNTIME_ASSETS.find(r => r[0] === path);
          if (!row) throw Error('missing manifest ' + name);
          const stamped = path + '?fa-asset=' + row[2];
          const response = await cache.match(stamped);
          if (!response) throw Error('missing stamped cache ' + name);
          for (const blob of [await response.blob(), await (await fetch(path)).blob()]) {
            const bytes = await blob.arrayBuffer();
            const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), b => b.toString(16).padStart(2, '0')).join('').slice(0,20);
            const bitmap = await createImageBitmap(blob);
            result.push({name, exact: bytes.byteLength === row[1] && digest === row[2], width: bitmap.width, height: bitmap.height});
            bitmap.close();
          }
        }
        return result;
      });
      assert.equal(icons.length,4);
      assert.ok(icons.every(r=>r.exact&&r.width===128&&r.height===128),JSON.stringify(icons));
      console.log('PWA loop pictograms: exact stamped and UI bytes offline',icons);
      const uiBytes = await page.evaluate(async () => {
        const tags = [...document.querySelectorAll('script[data-fa-ui-library],link[data-fa-ui-library]')];
        const cache = await caches.open('fa-runtime-assets-v1');
        const results = [];
        for (const tag of tags) {
          const url = new URL(tag.src || tag.href, location.origin);
          const row = window.FA_RUNTIME_ASSETS.find(r => r[0] === url.pathname);
          if (!row) throw Error('UI dependency missing from full preload: ' + url.pathname);
          if (row[4] !== url.search || row[5] !== null) throw Error('Wrong UI cache scope: ' + url.pathname);
          const stamp = row[2];
          const hit = await cache.match(url.pathname + '?fa-asset=' + stamp);
          if (!hit) throw Error('UI dependency missing offline: ' + url.pathname);
          const response = await fetch(url.href);
          const bytes = await response.arrayBuffer();
          const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), b => b.toString(16).padStart(2, '0')).join('').slice(0,20);
          results.push({path:url.pathname, exact:bytes.byteLength === row[1] && hash === stamp});
        }
        return results;
      });
      assert.ok(uiBytes.length >= 5, 'UI-library files not registered');
      assert.ok(uiBytes.every(r=>r.exact), JSON.stringify(uiBytes));
      console.log('Five UI libraries: exact preloaded bytes offline', uiBytes);
    } finally { await context.setOffline(false); }
    // Validate the actual active worker caches a network-first document and
    // reuses it offline. Use version.json, not game or account data.
    await page.goto(base + '/version.json');
    await page.waitForFunction(async v => {
      const c = await caches.open('fa-v' + v);
      return !!await c.match(new URL('/version.json', location.origin).href);
    }, version, { timeout: 20000 });
    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 15000 });
    assert.equal(JSON.parse(await page.locator('body').innerText()).v, version);
    await context.setOffline(false);
    console.log('PWA: cache activation, cold/warm startup and offline static document passed');
    // Manifest icons must exist and the install configuration must stay intact.
    const manifestResponse = await context.request.get(base + '/manifest.webmanifest');
    assert.equal(manifestResponse.ok(), true);
    const manifest = await manifestResponse.json();
    assert.equal(manifest.display, 'standalone');
    for (const icon of manifest.icons) {
      const u = new URL(icon.src, base);
      assert.equal(u.origin, base);
      const response = await context.request.get(u.href);
      assert.equal(response.ok(), true, 'missing manifest icon ' + icon.src);
    }
  } finally { await context.close(); }
}

async function layout(page, view, width) {
  await page.locator('.design-view.design-' + view).waitFor({ state: 'visible' });
  await insideViewport(page.locator('.mobile-nav'), width + '/' + view + ' bottom navigation');
  await insideViewport(page.locator('#main .page-heading h1'), width + '/' + view + ' heading');
  const measured = await page.evaluate(() => {
    const nav = document.querySelector('.mobile-nav');
    const box = nav.getBoundingClientRect();
    const view = document.querySelector('.design-view');
    return { position: getComputedStyle(nav).position, navHeight: box.height,
      navBottom: box.bottom, height: innerHeight,
      reserve: parseFloat(getComputedStyle(view).paddingBottom) };
  });
  assert.equal(measured.position, 'fixed', 'mobile navigation is not fixed');
  assert.ok(Math.abs(measured.navBottom - measured.height) < 3,
    'mobile navigation no longer sits on the viewport bottom ' + JSON.stringify(measured));
  assert.ok(measured.reserve >= measured.navHeight + 8,
    'last controls may be hidden below navigation ' + JSON.stringify(measured));
}

async function previewViews() {
  const context = await newContext(390, 'block');
  try {
    // The entire production entry preloader is already exercised above.
    // The catalogue's separate local-only asset loader depends on a local
    // asset-stamp server, so skip that one script ONLY in this isolated UI run.
    // The actual committed game bundle, navigation and CSS are not replaced.
    await context.route('**/preview-preload.js?*', route =>
      route.fulfill({ contentType: 'text/javascript', body: '/* UI smoke fixture: no catalogue preload */' }));
    const page = await context.newPage();
    watch(page, 'catalogue/mobile');
    await page.goto(base + '/?preview=1&view=team&lang=FR', { waitUntil: 'domcontentloaded' });
    for (const width of [320, 390, 430]) {
      await page.setViewportSize({ width, height: 844 });
      for (const view of ['team', 'forge', 'campaign']) {
        await page.locator('.mobile-nav [data-guide="nav-' + view + '"]').click();
        await layout(page, view, width);
      }
      // Real mobile directory and navigation handlers. No market transaction.
      await page.locator('.mobile-nav button').last().click();
      await page.locator('.navigation-menu-modal [data-guide="nav-market"]').click();
      await layout(page, 'market', width);
      console.log('actual preview UI passed at width', width);
    }
  } finally { await context.close(); }
}

async function loopPassFixture() {
  const fs = require('node:fs');
  for (const width of [320,390,430]) {
    const context = await newContext(width,'block');
    try {
      await context.route(base+'/loop-pass-fixture.html',route=>route.fulfill({contentType:'text/html',body:fs.readFileSync(path.join(ROOT,'test/browser/loop-pass-fixture.html'),'utf8')}));
      const code=fs.readFileSync(path.join(ROOT,'build/screens.js'),'utf8');const a=code.indexOf('function FbShopPanel()'),b=code.indexOf('function DepositModal',a);assert.ok(a>=0&&b>a);
      await context.route(base+'/fixture-shop.js',route=>route.fulfill({contentType:'text/javascript',body:code.slice(a,b)+'\nwindow.FixtureFbShop=FbShopPanel;'}));
      const monitor=fs.readFileSync(path.join(ROOT,'build/components.js'),'utf8');
      const ma=monitor.indexOf('function LoopMonitor('),mb=monitor.indexOf('Object.assign(window,',ma);assert.ok(ma>=0&&mb>ma);
      await context.route(base+'/fixture-loop-monitor.js',route=>route.fulfill({contentType:'text/javascript',body:monitor.slice(ma,mb)+'\nwindow.FixtureLoopMonitor=LoopMonitor;'}));
      const page = await context.newPage();watch(page,'loop-pass/'+width);
      await page.goto(base+'/loop-pass-fixture.html');
      await page.getByText('PREMIUM_OPEN',{exact:true}).click();
      await page.getByText('FB_SHOP_UNAVAILABLE',{exact:true}).waitFor();
      assert.equal(await page.locator('.fb-shop-item').count(),0,'legacy catalogue rejected, no old price');
      await page.evaluate(()=>{window.mockLegacy=false;window.mockOracleDisabled=true;});
      await page.getByText('ACADEMY_RETRY',{exact:true}).click();
      const disabledCard=page.locator('.fb-shop-item').filter({hasText:'LP_LOOP_TITLE'});
      await disabledCard.getByRole('button',{name:'7500 FA',exact:false}).waitFor();
      assert.equal(await disabledCard.getByRole('button',{name:'7500 FA',exact:false}).isEnabled(),true);
      assert.equal(await disabledCard.getByRole('button',{name:'PREMIUM_RATE_UNAVAILABLE',exact:true}).isEnabled(),false);
      await page.evaluate(()=>window.mockOracleDisabled=false);
      await page.locator('#fixture-fosse').click();
      await page.getByText('PREMIUM_OPEN',{exact:true}).click();
      const xp=page.locator('.fb-shop-item').filter({hasText:'FB_ITEM_XP2_30D'});
      await xp.getByRole('button',{name:'5000 FA',exact:false}).waitFor();
      await xp.getByRole('button',{name:'0.6800 FB',exact:false}).waitFor();
      const team2=page.locator('.fb-shop-item').filter({hasText:'FB_ITEM_TEAM2'});
      await team2.getByRole('button',{name:'5000 FA',exact:false}).waitFor();
      await team2.getByRole('button',{name:'0.6800 FB',exact:false}).waitFor();
      const card=page.locator('.fb-shop-item').filter({hasText:'LP_LOOP_TITLE'});
      await card.getByRole('button',{name:'1.0200 FB',exact:false}).click();
      assert.equal(await page.evaluate(()=>window.purchaseCalls),0);
      await page.evaluate(()=>window.currentRate=14000);
      await card.getByText('PREMIUM_CONFIRM_BUTTON',{exact:true}).click();
      await page.waitForFunction(()=>window.purchaseCalls===1);
      await card.getByRole('button',{name:'1.0500 FB',exact:false}).waitFor();
      await xp.getByRole('button',{name:'0.7000 FB',exact:false}).waitFor();
      await team2.getByRole('button',{name:'0.7000 FB',exact:false}).waitFor();
      assert.equal(await page.evaluate(()=>window.balance().liquid),6000,'no debit on price change');
      await card.getByRole('button',{name:'7500 FA',exact:false}).click();
      await card.getByText('PREMIUM_CONFIRM_BUTTON',{exact:true}).click();
      await page.waitForFunction(()=>window.purchaseCalls===2 && window.balance().liquid===0 && window.balance().locked===3500);
      assert.equal(await page.evaluate(()=>window.calls.length),0,'an entitlement purchase must not start a fight');
      await page.locator('#fixture-fosse').click();
      await page.locator('[data-guide="fosse-bet-bronze"]').click();
      await page.locator('[data-guide="fosse-loop"]').click();
      await page.waitForFunction(()=>window.calls.length>=1);
      await page.evaluate(()=>window.setView('forge'));
      await page.waitForFunction(()=>window.calls.some(c=>c.background===true),null,{timeout:10000});
      assert.equal(await page.locator('#current-view').textContent(),'forge');
      const beforeWallet=await page.evaluate(()=>window.calls.length);
      await page.evaluate(()=>window.setView('wallet'));
      await page.waitForFunction(n=>window.calls.length>n,beforeWallet,{timeout:10000});
      const walletContinued=await page.evaluate(()=>window.calls.length);
      await page.evaluate(()=>{window.holdFight=true;window.setView('forge');});
      await page.waitForFunction(()=>typeof window.pendingRelease==="function",null,{timeout:10000});
      const stopped=await page.evaluate(()=>window.calls.length);
      await page.locator('.fa-loop-stop').click();
      await page.locator('.fa-loop-monitor').waitFor({state:'detached'});
      await page.evaluate(()=>{window.holdFight=false;window.pendingRelease();});
      await page.waitForFunction(n=>window.resolves===n,stopped,{timeout:10000});
      await page.waitForTimeout(300);
      assert.equal(await page.evaluate(()=>window.calls.length),stopped);
      assert.equal(await page.evaluate(()=>window.purchaseCalls),2);
      assert.equal(await page.evaluate(()=>window.resolves),stopped,'every submitted mock fight settles once');
      console.log('Fosse React fixture: confirmed purchase, Forge, Wallet continued, stop',width,{walletContinued,stopped});
    } finally {await context.close();}
  }
}

async function pcBackgroundFixture() {
  const fs=require('node:fs');const context=await browser.newContext({viewport:{width:1366,height:900},serviceWorkers:'block'});
  try {
    await context.route('**/*',route=>{
      const u=new URL(route.request().url());if(u.origin!==base||route.request().method()!=='GET')return route.abort('blockedbyclient');
      if(u.pathname==='/loop-pass-fixture.html')return route.fulfill({contentType:'text/html',body:fs.readFileSync(path.join(ROOT,'test/browser/loop-pass-fixture.html'),'utf8')});
      const names={'/fixture-shop.js':['screens','function FbShopPanel()','function DepositModal','window.FixtureFbShop=FbShopPanel;'],'/fixture-loop-monitor.js':['components','function LoopMonitor(','Object.assign(window,','window.FixtureLoopMonitor=LoopMonitor;']};
      if(names[u.pathname]){const [file,start,end,exportName]=names[u.pathname];const code=fs.readFileSync(path.join(ROOT,'build/'+file+'.js'),'utf8');const a=code.indexOf(start),b=code.indexOf(end,a);assert.ok(a>=0&&b>a);return route.fulfill({contentType:'text/javascript',body:code.slice(a,b)+'\n'+exportName});}
      return route.continue();
    });
    const page=await context.newPage();watch(page,'pc-background');
    const start=async budget=>{
      await page.goto(base+'/loop-pass-fixture.html?pc-pass');await page.locator('[data-guide="fosse-loop"]').waitFor();
      assert.equal(await page.evaluate(()=>window.calls.length),0);
      await page.locator('.pit-stake').nth(2).click();await page.locator('.pit-pc-limits').waitFor();
      await page.locator('.pit-pc-fields input').nth(0).fill(String(budget));
      await page.locator('.pit-pc-fields input').nth(1).fill('5');
      await page.evaluate(()=>window.holdFight=true);
      await page.locator('.pit-pc-limits .btn').click();
      await page.waitForFunction(()=>window.calls.length===1&&typeof window.pendingRelease==='function');
    };
    await start(50);
    await page.evaluate(()=>{window.fixtureHide(true);window.holdFight=false;window.pendingRelease();});
    await page.waitForFunction(()=>window.calls.length===2&&window.resolves===2&&document.querySelector('[data-guide="fosse-loop"]').getAttribute('aria-pressed')==='false');
    assert.equal(await page.evaluate(()=>window.calls[1].background),true);
    await page.evaluate(()=>window.fixtureHide(false));await page.waitForTimeout(300);
    assert.equal(await page.evaluate(()=>window.calls.length),2);
    await page.getByText('LP_PC_STOP_LIMIT',{exact:true}).waitFor();
    await start(75);
    await page.evaluate(()=>{window.fixtureHide(true);window.fixtureHide(false);});
    await page.locator('.pit-pc-limits .fa-loop-stop').click();
    await page.evaluate(()=>{window.holdFight=false;window.pendingRelease();});
    await page.waitForFunction(()=>window.resolves===1);await page.waitForTimeout(300);
    assert.equal(await page.evaluate(()=>window.calls.length),1);
    await page.goto(base+'/loop-pass-fixture.html?pc-pass&no-pass');
    await page.locator('[data-guide="fosse-loop"]').waitFor();assert.equal(await page.locator('.pit-pc-limits').count(),0);
    assert.equal(await page.evaluate(()=>window.calls.length),0);
    console.log('Legacy PC Silver pass: hidden mock, capped budget, stop with reply in flight, non-subscriber');
  } finally {await context.close();}
}

async function cursorFixture() {
  const fs = require('node:fs');
  for (const [mode,opts] of [
    ['desktop',{viewport:{width:1366,height:768}}],
    ['touch',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}],
    ['contrast',{viewport:{width:1366,height:768},forcedColors:'active'}],
  ]) {
    const context=await browser.newContext({...opts,serviceWorkers:'block'});
    try {
      await context.route('**/*',route=>{
        const u=new URL(route.request().url());
        if(u.origin!==base||route.request().method()!=='GET')return route.abort();
        if(u.pathname==='/test/browser/cursor-fixture.html')return route.fulfill({contentType:'text/html',body:fs.readFileSync(path.join(ROOT,'test/browser/cursor-fixture.html'),'utf8')});
        return route.continue();
      });
      const page=await context.newPage();watch(page,'cursor/'+mode);
      await page.goto(base+'/test/browser/cursor-fixture.html');
      const read=id=>page.locator('#'+id).evaluate(el=>getComputedStyle(el).cursor);
      if(mode==='desktop'){
        assert.match(await read('navigation'),/data-citadel-nav\.png.*3 2, auto/);
        assert.match(await read('action'),/data-citadel-action\.png.*3 2, pointer/);
        assert.match(await read('target'),/data-citadel-target\.png.*16 16, crosshair/);
        assert.match(await read('card'),/data-citadel-target\.png/);
        assert.match(await read('inspect'),/data-citadel-action\.png/);
        assert.equal(await read('blocked'),'not-allowed');
        assert.equal(await read('editor'),'text');
        assert.equal(await read('drag'),'grab');
        assert.deepEqual(await page.evaluate(async()=>Promise.all(['nav','action','target'].map(async name=>{const img=new Image();img.src='/assets/cursors/data-citadel-'+name+'.png';await img.decode();return [img.naturalWidth,img.naturalHeight];}))),[[32,32],[32,32],[32,32]]);
      } else {
        for(const id of ['navigation','action','target','inspect'])assert.doesNotMatch(await read(id),/data-citadel-/);
      }
      await page.locator('#action').click();
      assert.equal(await page.evaluate(()=>window.clicks),1,'native cursor did not affect click target');
    } finally { await context.close(); }
  }
  console.log('Cursor: desktop, touch and forced-colors passed');
}


async function expeditionRankFixture() {
  const fixture=require('./expedition-rank-fixture.cjs');
  for(const width of [320,390,430,700,1366]){
    const context=width<=700?await newContext(width,'block'):await browser.newContext({viewport:{width,height:844},serviceWorkers:'block'});
    try {
      await context.route('**/*',route=>{
        const u=new URL(route.request().url());
        if(u.origin!==base||route.request().method()!=='GET')return route.abort();
        if(u.pathname==='/expedition-rank-fixture.html')return route.fulfill({contentType:'text/html',body:fixture.html()});
        if(u.pathname==='/fixture-expedition-card.js')return route.fulfill({contentType:'text/javascript',body:fixture.script()});
        return route.continue();
      });
      const page=await context.newPage();watch(page,'expedition-rank/'+width);
      await page.goto(base+'/expedition-rank-fixture.html');
      await page.locator('.exq-beast').nth(8).waitFor();
      await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()));});
      for(const lang of ['FR','EN','ZH']){
        await page.evaluate(lang=>{window.renderRoster(lang);},lang);
        await page.waitForFunction(()=>document.querySelectorAll('.exq-beast').length===9);
        await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
        const cards=await page.evaluate(fixture.measure);
        for(const c of cards){
          assert.ok(c.inside&&c.visibleLabel&&c.imgLoaded&&c.fit==='contain',JSON.stringify(c));
          assert.ok(c.rarity&&c.artHeight>=64&&c.artWidth>0,JSON.stringify(c));
          if(width<=700){
            assert.equal(c.position,'static');assert.ok(c.rankBottom<=c.artTop+0.5,JSON.stringify(c));
            assert.ok(c.labelSize>=9&&c.rankHeight>=22,JSON.stringify(c));
            assert.ok(c.imgHeight>=100&&Math.abs(c.imgWidth-c.imgHeight)<=1&&c.levelClear,JSON.stringify(c));
            assert.equal(c.columns,width<=520?2:3);
          }else assert.equal(c.position,'absolute');
        }
        assert.equal(cards[3].selected,'true');
        for(const i of [1,2]){assert.equal(cards[i].disabled,true);assert.ok(cards[i].reserved&&cards[i].reservedBelow);}
      }
      await page.locator('.exq-beast').first().click();
      assert.equal(await page.evaluate(()=>window.clicks),1);
    }finally{await context.close();}
  }
  const motion=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'no-preference'});
  try {
    await motion.route('**/*',route=>{
      const u=new URL(route.request().url());
      if(u.origin!==base||route.request().method()!=='GET')return route.abort();
      if(u.pathname==='/expedition-rank-fixture.html')return route.fulfill({contentType:'text/html',body:fixture.html()});
      if(u.pathname==='/fixture-expedition-card.js')return route.fulfill({contentType:'text/javascript',body:fixture.script()});
      return route.continue();
    });
    const page=await motion.newPage();watch(page,'expedition-portrait-motion');
    await page.goto(base+'/expedition-rank-fixture.html');
    await page.locator('.exq-beast').nth(8).waitFor();
    const names=await page.locator('.exq-beast').evaluateAll(cards=>cards.map(c=>getComputedStyle(c.querySelector('img')).animationName));
    assert.equal(names[0],'fa-exp-portrait-arrival');
    assert.equal(names[3],'fa-exp-portrait-selected');
    assert.equal(names[7],'none');
    const lift=await page.locator('.exq-beast').first().evaluate(c=>{
      const img=c.querySelector('img'),art=c.querySelector('.exq-beastart'),a=img.getAnimations()[0];
      a.pause();a.currentTime=900;
      const r=img.getBoundingClientRect(),b=art.getBoundingClientRect();
      return {y:new DOMMatrixReadOnly(getComputedStyle(img).transform).m42,inside:r.top>=b.top-1&&r.bottom<=b.bottom+1,iterations:a.effect.getTiming().iterations};
    });
    assert.ok(lift.y < -2&&lift.inside);assert.equal(lift.iterations,1);
    await page.evaluate(()=>window.renderRoster('FR',0));
    await page.waitForFunction(()=>document.querySelector('.exq-beast').getAttribute('aria-pressed')==='true');
    assert.equal(await page.locator('.exq-beast img').first().evaluate(img=>getComputedStyle(img).animationName),'fa-exp-portrait-selected');
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await page.locator('.exq-beast img').first().evaluate(img=>getComputedStyle(img).animationName),'none');
  }finally{await motion.close();}
  console.log('Expedition rank: mobile badge outside portrait, desktop preserved, FR/EN/ZH; finite portrait animations respect reduced motion');
}

async function mobileBackgroundFixture() {
 const fixture=require('./mobile-loop-fixture.cjs')(ROOT);
 for(const width of [320,390,430,1366]){
  const desktop=width>700;
  const context=desktop?await browser.newContext({viewport:{width,height:900},serviceWorkers:'block',reducedMotion:'reduce'}):await newContext(width,'block');
  if(desktop)await context.route('**/*',route=>{const u=new URL(route.request().url());return u.origin===base&&['GET','HEAD'].includes(route.request().method())?route.continue():route.abort();});
  try {
   await context.route(base+'/mobile-loop-fixture.html**',route=>route.fulfill({contentType:'text/html',body:fixture}));
   const page=await context.newPage();watch(page,'mobile-background/'+width);
   await page.goto(base+'/mobile-loop-fixture.html?lang=FR');
   const panel=page.locator('.pit-mobile-limits');await panel.waitFor();
   const start=panel.locator('.pit-pc-start');
   assert.equal(await start.isDisabled(),true);
   assert.equal(await page.evaluate(()=>window.mobilePosts.length),0);
   await page.locator('[data-guide="fosse-bet-bronze"]').click();
   const liquid=panel.locator('input[name="pit-mobile-funding"][value="liquid"]'),locked=panel.locator('input[name="pit-mobile-funding"][value="locked"]');
   assert.equal(await liquid.isChecked(),true);
   await page.locator(".pit-locked").click();assert.equal(await page.locator(".pit-locked").getAttribute("aria-checked"),"true");
   assert.equal(await liquid.isChecked(),true,"classic locked switch must not affect durable liquid default");
   await panel.locator('.pit-pc-fields input').nth(0).fill('20');
   assert.equal(await panel.locator('.pit-mobile-duration').textContent(),'00:00:40');
   assert.equal(await start.isDisabled(),true);
   await panel.locator('.pit-mobile-consent input').check();
   await locked.check();assert.equal(await panel.locator(".pit-mobile-consent input").isChecked(),false);assert.equal(await start.isDisabled(),true);
   await panel.locator(".pit-mobile-consent input").check();await liquid.check();assert.equal(await panel.locator(".pit-mobile-consent input").isChecked(),false);assert.equal(await start.isDisabled(),true);
   await panel.locator('.pit-mobile-consent input').check();
   assert.equal(await start.isEnabled(),true);
   await panel.locator('.pit-mobile-presets button').last().click();
   assert.equal(await panel.locator('.pit-pc-fields input').inputValue(),'3600');
   assert.equal(await panel.locator('.pit-mobile-duration').textContent(),'02:00:00');
   assert.equal(await start.isDisabled(),true);
   await panel.locator('.pit-pc-fields input').fill('20');
   await panel.locator('.pit-mobile-consent input').check();
   assert.equal(await start.isEnabled(),true);
   await insideViewport(panel,'mobile background panel '+width);
   await start.click();
   await panel.locator('.fa-loop-stop').waitFor();
   const posts=await page.evaluate(()=>window.mobilePosts);
   assert.equal(posts.length,1);assert.equal(posts[0].b.budget,20);assert.equal(posts[0].b.duration_seconds,40);assert.equal(posts[0].b.bet_tier,'bronze');assert.equal(posts[0].b.funding,'liquid');assert.equal(posts[0].b.confirm,true);assert.equal(posts[0].b.origin,desktop?'pc':'mobile');
   assert.equal(await page.locator('[data-guide="fosse-loop"]').isDisabled(),true);
   await page.evaluate(()=>window.setView('campaign'));await page.waitForTimeout(300);
   await page.evaluate(()=>window.setView('expeditions'));await page.waitForTimeout(300);
   assert.equal(await page.evaluate(()=>window.mockRun()?.state),'running');
   assert.equal(await page.evaluate(()=>window.mobilePosts.filter(x=>x.p==='/pause').length),0);
   await page.evaluate(()=>window.setView('wallet'));await page.waitForTimeout(300);
   assert.equal(await page.evaluate(()=>window.mockRun()?.state),'running');
   assert.equal(await page.evaluate(()=>window.mobilePosts.filter(x=>x.p==='/pause').length),0);
   await page.locator('.fa-mobile-loop-actions .fa-loop-stop').click();
   await page.waitForFunction(()=>window.mockRun()?.state==='stopped');
   await page.evaluate(()=>window.setView("fosse"));await panel.waitFor();await liquid.waitFor();assert.equal(await liquid.isChecked(),true);
   await page.locator('[data-guide="fosse-bet-bronze"]').click();
   if(await page.locator(".pit-locked").getAttribute("aria-checked")==="true")await page.locator(".pit-locked").click();
   await panel.locator(".pit-pc-fields input").fill("20");await locked.check();assert.equal(await start.isDisabled(),true);
   await panel.locator(".pit-mobile-consent input").check();await start.click();await panel.locator(".fa-loop-stop").waitFor();
   const lockedPost=await page.evaluate(()=>window.mobilePosts.filter(x=>x.p==="/start").at(-1));assert.equal(lockedPost.b.funding,"locked");assert.equal(await panel.locator(".pit-mobile-fund-summary").getAttribute("data-funding"),"locked");assert.equal(await page.locator(".pit-locked").getAttribute("aria-checked"),"false");
   await page.evaluate(()=>window.setView("expeditions"));await page.locator(".fa-loop-funding[data-funding=locked]").waitFor();
   await page.locator(".fa-mobile-loop-actions .fa-loop-stop").click();await page.waitForFunction(()=>window.mockRun()?.state==="stopped");
   await page.evaluate(()=>window.setView("fosse"));await liquid.waitFor();assert.equal(await liquid.isChecked(),true,"new session returns to liquid");assert.equal(await panel.locator(".pit-mobile-consent input").isChecked(),false);
   if(width===320||desktop){
    await page.goto(base+"/mobile-loop-fixture.html?uncertain&lang=FR");await panel.waitFor();await page.locator('[data-guide="fosse-bet-bronze"]').click();await panel.locator(".pit-pc-fields input").fill("10");await locked.check();await panel.locator(".pit-mobile-consent input").check();await start.click();
    await panel.locator(".pit-mobile-fund-summary[data-funding=locked]").waitFor();assert.equal(await panel.locator(".pit-mobile-funding").count(),0);assert.equal(await panel.locator(".pit-pc-fields input").inputValue(),"10");assert.equal(await panel.locator(".pit-pc-fields input").isDisabled(),true);
    await page.evaluate(()=>window.setView("wallet"));await page.evaluate(()=>window.setView("fosse"));await panel.locator(".pit-mobile-fund-summary[data-funding=locked]").waitFor();await start.click();await panel.locator(".fa-loop-stop").waitFor();const retries=await page.evaluate(()=>window.mobilePosts.filter(x=>x.p==="/start"));assert.equal(retries.length,2);assert.deepEqual(retries[0].b,retries[1].b);assert.equal(retries[1].b.funding,"locked");await panel.locator(".fa-loop-stop").click();await liquid.waitFor();assert.equal(await liquid.isChecked(),true);
   }
   await page.goto(base+'/mobile-loop-fixture.html?restored');
   await page.locator('.pit-mobile-limits .fa-loop-stop').waitFor();
   assert.equal(await page.evaluate(()=>window.mobilePosts.length),0);
   assert.equal(await page.evaluate(()=>window.mockRun().remaining),10);
   await page.goto(base+'/mobile-loop-fixture.html?restored&paused');
   await page.locator('.pit-mobile-limits .fa-loop-stop').waitFor();
   await page.evaluate(()=>window.setView('wallet'));
   const resume=page.locator('.fa-mobile-loop-actions .btn');await resume.waitFor();await resume.click();
   await page.waitForFunction(()=>window.mockRun()?.state==='running');
   assert.equal(await page.evaluate(()=>window.mobilePosts.filter(x=>x.p==='/resume').length),1);
   await page.goto(base+'/mobile-loop-fixture.html?no-pass');
   await page.locator('.pit-pass-card').waitFor();await page.waitForTimeout(300);
   assert.equal(await page.locator('.pit-mobile-limits').count(),0);
   assert.equal(await page.evaluate(()=>window.mobilePosts.length),0);
   if(width===390){for(const lang of ["EN","ZH"]){await page.goto(base+"/mobile-loop-fixture.html?lang="+lang);await panel.waitFor();await page.locator('[data-guide="fosse-bet-bronze"]').click();await liquid.waitFor();assert.equal(await liquid.isChecked(),true);await insideViewport(panel.locator(".pit-mobile-funding"),"funding "+lang);assert.doesNotMatch(await panel.locator(".pit-mobile-funding").textContent(),/LP_MOBILE_FUND_/);}}
   console.log('Durable server session fixture '+width+': independent funding/consent, explicit locked, reset, pending retry, pause/resume, restored session, no-pass OK');
  } finally {await context.close();}
 }
}

async function startupLogoVisualFixture() {
 const source=require("fs").readFileSync(path.join(ROOT,"index.html"),"utf8");
 const style=[...source.matchAll(/<style>[\s\S]*?<\/style>/g)].find(([s])=>s.includes("#fa-startup"))[0];
 const shell=source.match(/<section id="fa-startup"[\s\S]*?<\/section>/)[0];
 for(const [width,height,systemReduced,gameReduced] of [[320,680,false,false],[390,844,false,false],[844,390,false,false],[390,844,true,false],[390,844,false,true]]){
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:width<600,hasTouch:width<600,reducedMotion:systemReduced?"reduce":"no-preference",serviceWorkers:"block"});
  try{await context.route("**/*",route=>{const u=new URL(route.request().url());if(u.origin!==base)return route.abort();if(u.pathname==="/startup-visual-fixture.html")return route.fulfill({contentType:"text/html",body:"<!doctype html><html "+(gameReduced?"data-reduced-motion=true":"")+"><head><meta name=viewport content=\"width=device-width,initial-scale=1\">"+style+"</head><body>"+shell+"</body></html>"});return route.continue()});
   const page=await context.newPage();watch(page,"startup visual "+width);await page.goto(base+"/startup-visual-fixture.html");
   const mark=page.locator(".fa-startup-mark"),image=mark.locator("img");await image.waitFor();await page.waitForFunction(()=>document.querySelector(".fa-startup-mark img").naturalWidth===512);await insideViewport(mark,"startup logo "+width);
   const status=await page.evaluate(()=>{const s=document.querySelector("#fa-startup"),m=s.querySelector(".fa-startup-mark"),p=s.querySelector("progress");const a=m.getAnimations({subtree:true});return {names:a.map(x=>x.animationName),properties:a.flatMap(x=>x.effect.getKeyframes().flatMap(k=>Object.keys(k))),scroll:s.scrollWidth,client:s.clientWidth,progress:p.getBoundingClientRect().toJSON(),height:innerHeight}});
   assert(status.scroll<=status.client+1);assert(status.progress.y>=0&&status.progress.bottom<=status.height+1,JSON.stringify(status));
   if(systemReduced||gameReduced)assert.equal(status.names.length,0);else{assert(status.names.includes("fa-startup-breathe"));assert(status.names.includes("fa-startup-turn"));assert(status.names.includes("fa-startup-aura"));assert(status.names.includes("fa-startup-charge"));assert(status.properties.every(k=>["transform","opacity","offset","computedOffset","easing","composite"].includes(k)),JSON.stringify(status.properties));}
   if(!systemReduced&&!gameReduced&&width===390){await page.emulateMedia({reducedMotion:"reduce"});await page.waitForFunction(()=>document.querySelector(".fa-startup-mark").getAnimations({subtree:true}).length===0);}
   console.log("Startup visual",width,height,systemReduced?"OS reduced":gameReduced?"game reduced":"animated",status.names);
  }finally{await context.close()}
 }
}

async function main() {
  // All assets are the committed build, never rebuilt inside the smoke. The
  // existing required Node suite remains responsible for source/build parity.
  server = spawn(process.execPath, ['tools/preview-server.mjs'], {
    cwd: ROOT, env: { PATH: process.env.PATH, FA_PREVIEW_PORT: '8137' },
    stdio: ['ignore', 'inherit', 'inherit'],
  });
  const { v } = await waitServer();
  assert.ok(Number.isInteger(v) && v > 1, 'version.json not a real release');
  browser = await chromium.launch({ headless: true, args: [
    '--disable-background-networking', '--no-proxy-server',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost',
  ] });
  await startupLogoVisualFixture();
  await startupAndPwa(v);
  await previewViews();
  await loopPassFixture();
  await pcBackgroundFixture();
  await mobileBackgroundFixture();
  await cursorFixture();
  await expeditionRankFixture();
  assert.deepEqual(errors, [], 'uncaught browser JavaScript errors');
}

main().catch(error => {
  console.error(error);
  if (errors.length) console.error('Browser uncaught errors:', errors);
  process.exitCode = 1;
}).finally(async () => {
  await browser?.close();
  server?.kill();
});

