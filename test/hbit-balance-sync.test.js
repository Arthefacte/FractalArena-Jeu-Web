"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function setup({ hidden = false, response, revision = "old" } = {}) {
  const src = fs.readFileSync(path.join(__dirname, "..", "app.jsx"), "utf8");
  const block = src.slice(src.indexOf("  // HBIT tourne dans"), src.indexOf("  // #4 accent contextuel"));
  const events = {}, docEvents = {}, requests = [];
  let cleanup;
  const gRef = { current: { wallet: "alpha", authToken: "test-token", liquid: 200, locked: 100 } };
  const doc = { hidden, addEventListener: (key, fn) => { docEvents[key] = fn; }, removeEventListener: key => { delete docEvents[key]; } };
  const window = { addEventListener: (key, fn) => { events[key] = fn; }, removeEventListener: key => { delete events[key]; } };
  const fetch = async (url, opts) => {
    requests.push({ url, opts });
    if (response) return response();
    return { ok: true, headers: new Headers(), json: async () => ({ save:{ arte_liquid: 150 } }) };
  };
  vm.runInNewContext(block,{
    g: gRef.current, gRef, setG: fn => { gRef.current=fn(gRef.current); },
    API_URL:"https://example.test", localStorage:{ getItem: () => revision },
    window,document: doc,AbortSignal,fetch,deviceClaimPending:{current:false},
    latestDeviceRevision:()=>true,useEffect:fn=>{cleanup=fn();}
  });
  return {events,docEvents,doc,requests,gRef,cleanup, mark(value){revision=value;}};
}

test("HBIT signal refreshes the liquid balance from the authenticated server, never from storage", async () => {
  const x = setup();
  x.mark("999999");
  await x.events.focus();
  assert.equal(x.requests.length,1);
  assert.equal(x.requests[0].url,"https://example.test/save/alpha");
  assert.equal(x.requests[0].opts.headers.Authorization,"Bearer test-token");
  assert.equal(x.requests[0].opts.cache,"no-store");
  assert.equal(x.gRef.current.liquid,150);
  assert.equal(x.gRef.current.locked,100);
  await x.events.focus();
  assert.equal(x.requests.length,1);
  x.cleanup();
  assert.equal(x.events.focus,undefined);
});

test("HBIT refresh waits for visibility and rejects a different signed-in account", async () => {
  let release;
  const response = new Promise(resolve => { release = resolve; });
  const x = setup({hidden:true,response:()=>response});
  x.mark("new");
  await x.events.focus();
  assert.equal(x.requests.length,0);
  x.doc.hidden=false;
  const pending=x.docEvents.visibilitychange();
  x.gRef.current={...x.gRef.current,wallet:"beta",authToken:"other-token"};
  release({ok:true,headers:new Headers(),json:async()=>({save:{arte_liquid:150}})});
  await pending;
  assert.equal(x.gRef.current.liquid,200);
});
