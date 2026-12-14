"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const Babel = require("@babel/standalone");
const I18N = require("../i18n.js");
const source = fs.readFileSync(path.join(__dirname, "../screens.jsx"), "utf8");
const component = source.slice(source.indexOf("function WithdrawModal"), source.indexOf("/* ---------------- PERSO / VANITY"));
const compiled = Babel.transform(component, { presets: ["react"] }).code;

function fixture({ sats, status = 403, data, mobile = false, linked = true, sign = {ok:true,token:"fixture"} } = {}) {
  let index = 0, debits = 0, restores = 0, calls = 0;
  const state = [], toasts = [];
  const ctx = {
    I18N, API_URL:"https://example.invalid", D:{ECON:{FIRST_PROOF_MIN_FB_SATS:1001,WITHDRAW_MIN:500,WITHDRAW_MAX:20000}},
    fmt: String, Modal:"modal", TokenIcon:"token-icon", CopyAddr:"copy", UnisatAppBridge:"bridge",
    React:{createElement:(type, props, ...children)=>({type, props:props || {},children})},
    window:{FA_ACCOUNT:{
      cheminLiaison:()=>mobile ? "unisat-app" : "local",
      hasProvider:()=>!mobile, estNavigateurMobile:()=>mobile,
      withdrawDestination:()=>linked ? "fixture-destination" : null,
      withdrawSigner:()=>linked ? "fixture-signer" : null,
    }},
    useState:(initial)=>{
      const i=index++;
      if (!(i in state)) state[i]=initial;
      return [state[i], (value)=>{state[i]=value;}];
    },
    useFA:()=>({
      g:{liquid:900,wallet:"fixture-account"},
      toast:(label)=>toasts.push(label),
      actions:{
        withdraw:(n)=>{debits+=n;return {ok:true};},
        deposit:(n)=>{restores+=n;},
        authForWithdraw:async()=>sign,
      },
    }),
    fetch:async()=>{calls++;return {status,json:async()=>data ?? {error:"preuve_onchain_requise",min_sats:sats}};},
  };
  vm.createContext(ctx);
  vm.runInContext(compiled,ctx);
  const render=()=>{index=0;return ctx.WithdrawModal({onClose:()=>{}});};
  return {render, counts:()=>({debits,restores,calls}),toasts};
}
function nodes(node) {
  return node && typeof node === "object" ? [node,...node.children.flatMap(nodes)] : [];
}
function words(node) {
  if (typeof node === "string" || typeof node === "number") return String(node);
  return node && typeof node === "object" ? node.children.map(words).join(" ") : "";
}
const submit=(node)=>nodes(node).find((x)=>x.type==="button" && x.props.className==="btn wallet-transfer-submit");
for (const [lang,locale] of [["FR","fr-FR"],["EN","en-US"],["ZH","zh-CN"]]) {
  test(lang + " : alerte avant signature, puis seuil serveur et restitution unique", async()=>{
    I18N.setLang(lang);
    const f=fixture({sats:1250});
    const before=f.render();
    assert.ok(words(before).includes(I18N.t("WL_WD_PROOF_BODY",(1001).toLocaleString(locale))));
    assert.ok(words(before).includes(I18N.t("WL_WD_PROOF_EXCEPTION")));
    assert.equal(f.counts().calls,0);
    await submit(before).props.onClick();
    const alert=nodes(f.render()).find(x=>x.props.role==="alert");
    assert.ok(words(alert).includes(I18N.t("WL_WD_PROOF_BODY",(1250).toLocaleString(locale))));
    assert.ok(words(alert).includes(I18N.t("WL_WD_PROOF_NO_DEBIT")));
    assert.deepEqual(f.counts(),{debits:500,restores:500,calls:1});
    assert.ok(!f.toasts.includes(I18N.t("E7_preuve_onchain_requise")));
  });
}
test("Seuil manquant ou invalide : le refus n'invente pas de montant", async()=>{
  I18N.setLang("FR");
  for (const sats of [undefined,0,"1001",-1,3.5]) {
    const f=fixture({sats});
    await submit(f.render()).props.onClick();
    const alert=nodes(f.render()).find(x=>x.props.role==="alert");
    assert.ok(words(alert).includes(I18N.t("WL_WD_PROOF_CHECK")));
    assert.doesNotMatch(words(alert),/1\s?001/);
  }
});
test("Avertissement avant le pont mobile ; compte sans destination garde son message",()=>{
  I18N.setLang("FR");
  const mobile=fixture({mobile:true}).render();
  assert.ok(nodes(mobile).some(x=>x.type==="bridge"));
  assert.ok(words(mobile).includes(I18N.t("WL_WD_PROOF_TITLE")));
  const unlinked=fixture({linked:false}).render();
  assert.ok(words(unlinked).includes(I18N.t("WL_WD_DEST_NONE")));
  assert.ok(!words(unlinked).includes(I18N.t("WL_WD_PROOF_TITLE")));
  assert.equal(submit(unlinked).props.disabled,true);
});
test("Une signature refusée ne devient pas un refus de preuve", async()=>{
  I18N.setLang("FR");
  const f=fixture({sign:{ok:false,reason:"not-linked"}});
  await submit(f.render()).props.onClick();
  assert.ok(f.toasts.includes(I18N.t("WL_WD_NOT_LINKED")));
  assert.ok(!nodes(f.render()).some(x=>x.props.role==="alert"));
  assert.deepEqual(f.counts(),{debits:500,restores:500,calls:0});
});
test("Le parcours Découverte annonce le seuil avant et après le TXID, sans promettre un envoi",()=>{
  const account=fs.readFileSync(path.join(__dirname, "../account.jsx"), "utf8").replace(/\r\n/g,"\n");
  assert.match(account,/disc\.game_done && lie && disc\.dust_sent && \(\s*<p[^>]+>\{I18N\.t\("DISC_AIRDROP_PROOF"/);
  for (const lang of ["FR","EN","ZH"]) {
    I18N.setLang(lang);
    const copy=I18N.t("DISC_AIRDROP_PROOF","1001");
    assert.match(copy,/1001/);
    assert.match(copy,/Fractal Bitcoin/);
  }
});
