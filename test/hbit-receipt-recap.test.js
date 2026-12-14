"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const app = fs.readFileSync(path.join(__dirname, "..", "app.jsx"), "utf8");
const ack = app.match(/  async function markHbitPrizesSeen\(rows\) \{[\s\S]*?\n  \}/)?.[0];
assert.ok(ack, "receipt acknowledgement is wired");
const week = "2026-12-14T00:00:00.000Z";
const row = {week_end: week, reward: 550, locked: true};
function setup(fetch) {
  const session = {wallet:"test-account",token:"test-token",pending:false};
  const ref = {current:session};
  let view = {session, rows:[row]};
  const run = vm.runInNewContext(`(${ack})`, {
    hbitSession:session, hbitReceiptSession:ref, API_URL:"https://example.invalid", fetch,
    setHbitReceiptView: fn => {view = fn(view)},
  });
  return {run, ref, view: () => view};
}
test("HBIT pending receipts join the modal without changing any balance", () => {
  assert.match(app, /\.\.\.hbitPrizes\.map\(p => \(\{ \.\.\.p, kind: "hbit" \}\)\)/);
  assert.match(app, /if \(hbitPrizes.length\) markHbitPrizesSeen\(hbitPrizes\)/);
  assert.doesNotMatch(ack, /setG|balance|arte_locked|liquid/);
});
test("HBIT acknowledgement removes only the receipt confirmed by the server", async () => {
  const state = setup(async (url, opts) => {
    assert.match(url, /\/hbit\/prizes\/seen$/);
    assert.deepEqual(JSON.parse(opts.body), {weekEnds:[week]});
    assert.equal(opts.headers.Authorization, "Bearer test-token");
    return {ok:true,json:async()=>({ok:true})};
  });
  await state.run([row]);
  assert.equal(state.view().rows.length,0);
});
test("a failed acknowledgement leaves the HBIT receipt visible", async () => {
  const state = setup(async()=>({ok:false}));
  await state.run([row]);
  assert.equal(state.view().rows[0], row);
});
test("a delayed acknowledgement does not clear a switched session", async () => {
  let makeReply;
  const state = setup(() => new Promise(resolve => { makeReply=resolve; }));
  const task = state.run([row]);
  state.ref.current = {wallet:"other-account",token:"other-token"};
  makeReply({ok:true,json:async()=>({ok:true})});
  await task;
  assert.equal(state.view().rows[0], row);
});

test("the recap waits for HBIT, then presents the three sources together", async () => {
  const block = app.match(/  useEffect\(\(\) => \{\n    if \(!hbitSession.token[\s\S]*?\n  \}, \[hbitSession\]\);/)?.[0];
  assert.ok(block);
  const api = "https://example.invalid";
  const values = {pvp:[{reward:654}],tower:[{reward:112}],hbit:[row]};
  let finishHbit;
  const hbit = new Promise(resolve => {finishHbit=resolve;});
  let state = {wallet:"test-account",authToken:"test-token"};
  const session = {wallet:state.wallet,token:state.authToken};
  let view, cleanup;
  vm.runInNewContext(block,{
    hbitSession:session,hbitReceiptSession:{current:session},API_URL:api,AbortController,setTimeout,clearTimeout,
    useEffect: fn => {cleanup=fn();},
    fetch: async url => {
      const match = url.match(/\/(pvp|tower|hbit)\/prizes$/);
      assert.ok(match);
      const source = match[1];
      if(source === "hbit") await hbit;
      return {ok:true,json:async()=>({ok:true,prizes:values[source]})};
    },
    setG:fn=>{state=fn(state);},setHbitReceiptView:v=>{view=v;},
  });
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(view,undefined,"nothing is rendered while one source is pending");
  finishHbit();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(state.pvpPrizes[0].reward+state.towerPrizes[0].reward+view.rows[0].reward,1316);
  cleanup();
});
