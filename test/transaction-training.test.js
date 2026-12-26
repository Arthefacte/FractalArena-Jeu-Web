"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
test("practical training reachable from discovery, guide and wallet, uses original verified deposit flow",()=>{
  const account=read("account.jsx"),wallet=read("screens.jsx");
  assert.match(account,/disc\.txid_verified[\s\S]*<TransactionTraining compact/);
  assert.match(read("guide.jsx"),/TR_GUIDE[\s\S]*actions\.setView\("wallet"\)/);
  assert.match(wallet,/<window\.TransactionTraining onDeposit=\{\(\)=>setModal\("deposit-fa"\)\}/);
  assert.match(wallet,/modal === "deposit-fa" && <DepositModal initialAsset="fa"/);
  assert.match(account,/href="https:\/\/inswap\.net\/swap\?t0=FractalArena&t1=sFB___000"/);
  assert.match(account,/disabled=\{!state\?\.swap_verified\}/);
  assert.match(account,/state\?\.deposit_verified&&/);
  assert.match(account,/Authorization: "Bearer " \+ auth/);
  assert.doesNotMatch(account.slice(account.indexOf("function TransactionTraining("),account.indexOf("function CryptoVolet(")),/signTransaction|sendBitcoin|signPsbt|claim-airdrop/);
});
test("training labels are translated and mark broadcast separately from receipt",()=>{
  const {T}=require("../i18n.js");
  for(const key of Object.keys(T).filter(k=>k.startsWith("TR_"))) for(const l of ["FR","EN","ZH"]) assert.ok(T[key][l],key+" "+l);
  assert.match(T.TR_BROADCAST.FR,/vérifie sa confirmation/);
  assert.match(T.TR_COMPLETE.FR,/autres conditions/);
});
