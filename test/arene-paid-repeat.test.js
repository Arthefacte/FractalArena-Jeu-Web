"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const app = fs.readFileSync(path.join(__dirname, "..", "app.jsx"), "utf8");
const arena = fs.readFileSync(path.join(__dirname, "..", "arene.jsx"), "utf8");
const source = app.slice(app.indexOf("async pvpAttack("), app.indexOf("// ---- Marché (hôtel des ventes"));
function harness(replyBody, opt = {}) {
  const calls = [];
  const gRef = { current: {authToken: "test", liquid: 77, pvp: { fa_cost: 50 }} };
  let mutations = 0;
  const fetch = async (url, args) => {
    calls.push({url, args});
    if (opt.switched) gRef.current = { ...gRef.current, liquid: 300, authToken: "other" };
    return { status: opt.status || 200, ok: !opt.status, json: async () => replyBody };
  };
  const setG = (apply) => { ++mutations; gRef.current = apply(gRef.current); };
  const api = vm.runInNewContext("({" + source + "})", {gRef, setG, API_URL:"https://fake.example", fetch});
  return {api, gRef, calls, mutations: () => mutations};
}
test("attaque payante : déduit les 10 FA du reçu, pas l'ancien tarif mis en cache", async () => {
  const h = harness({ok:true, entry:"fa", fa_paid:10});
  const reply = await h.api.pvpAttack("j-target", "fa", ["1","2","3"], "equilibre");
  assert.equal(reply.fa_paid, 10);
  assert.equal(h.gRef.current.liquid, 67);
  assert.equal(h.mutations(), 1);
  assert.equal(h.calls.length, 1);
  assert.equal(JSON.parse(h.calls[0].args.body).entry, "fa");
});
test("attaque payante : refus sans impact, et succès tardif sans toucher un autre compte", async () => {
  const refused = harness({ok:false, error:"defense_tombee"}, {status:409});
  await refused.api.pvpAttack("j-target", "fa");
  assert.equal(refused.gRef.current.liquid, 77);
  assert.equal(refused.mutations(), 0);
  const switched = harness({ok:true, entry:"fa", fa_paid:10}, {switched:true});
  await switched.api.pvpAttack("j-target", "fa");
  assert.equal(switched.gRef.current.liquid, 300);
});
test("le plan de combat affiche le prix du serveur et laisse le joueur choisir avant de payer", () => {
  assert.match(arena,/\(paidRepeatHuman \|\| pick\.rankAttack\) && !pick\.revanche/);
  assert.match(arena,/arene-plan-entry-/);
  assert.match(arena,/onClick=\{\(\) => setEntry\(m\.key\)\}/);
  assert.match(arena,/entry === "fa" && entryFaLabel && ` · \$\{entryFaLabel\}`/);
});

test("une autorisation perimee renouvelle la vraie attaque depuis le classement sans changer de cible", async () => {
  const calls = [];
  let count = 0;
  const gRef = { current: {authToken: "test", liquid: 77} };
  const fetch = async (url,args) => {
    calls.push({url,args});
    if (url.includes("/pvp/opponents")) return {ok:true,status:200,json:async()=>({ok:true,opponents:[],rank_opponents:[{opponent_id:"rival",rank_attack:true}]})};
    if (count++ === 0) return {ok:false,status:403,json:async()=>({ok:false,error:"cible_non_autorisee"})};
    return {ok:true,status:200,json:async()=>({ok:true,entry:"fa",fa_paid:10,hp_left:23})};
  };
  const api = vm.runInNewContext("({"+source+"})",{gRef,setG:f=>{gRef.current=f(gRef.current)},API_URL:"https://fake.example",fetch});
  assert.equal((await api.pvpAttack("rival","fa")).hp_left,23);
  assert.equal(calls.length,3);
  assert.match(calls[1].url,/rank_attacks=1/);
  assert.deepEqual(JSON.parse(calls[0].args.body),JSON.parse(calls[2].args.body));
  assert.equal(gRef.current.liquid,67);
});
