"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const src = fs.readFileSync(path.join(__dirname, "../screens.jsx"),"utf8");
const i18n = fs.readFileSync(path.join(__dirname, "../i18n.js"),"utf8");
const component = (start,end) => src.slice(src.indexOf("function "+start+"("),src.indexOf("function "+end+"("));

test("wallet clipboard guards lifecycle and only confirms resolved writes", () => {
  const copy = component("CopyAddr","FbCaseModal");
  assert.match(copy,/key=\{scope \+ ":" \+ addr\}/);
  assert.match(copy,/useLayoutEffect\(\(\) => \(\) => \{\s*request\.current \+= 1;\s*clearTimeout/);
  assert.match(copy,/await navigator\.clipboard\.writeText\(addr\);\s*if \(id !== request\.current\) return;\s*setStatus\("copied"\);\s*toast/);
  assert.match(copy,/catch \{\s*if \(id === request\.current\) setStatus\("manual"\)/);
  assert.match(copy,/if \(CopyAddrControl\.pending\) \{/);
  assert.match(copy,/finally \{\s*CopyAddrControl\.pending = false;/);
  assert.match(copy,/role="status"/);
  assert.match(copy,/aria-label=\{I18N\.t\("WL_COPY_MANUAL_VALUE"\)\} readOnly value=\{addr\}/);
  assert.match(copy,/onFocus=\{\(event\) => event\.currentTarget\.select\(\)\}/);
});

test("deposit warns about verified FA fractions before exposing address and reflects route-specific statuses", () => {
  const deposit = component("DepositModal","WithdrawModal");
  assert.match(deposit,/faRemainder.value == null \? "WL_FA_DEPOSIT_UNKNOWN" : "WL_FA_DEPOSIT_DECIMALS"/);
  assert(deposit.indexOf("WL_FA_DEPOSIT_DECIMALS") < deposit.indexOf("<CopyAddr addr={address}"));
  assert.match(deposit,/<CopyAddr addr=\{address\} scope=\{asset\}/);
  assert.match(deposit,/wrong_recipient: "FB_DEP_WRONG_DESTINATION"/);
  assert.match(deposit,/audit_unavailable: "WL_DEP_AUDIT_UNAVAILABLE"/);
  for (const [status,key] of [
    ["wrong_recipient","WL_DEP_FA_ADDRESS_OR_SENDER"],
    ["invalid_amount","WL_DEP_FA_INVALID_AMOUNT"],
    ["sender_ambiguous","WL_DEP_FA_AMBIGUOUS"],
    ["audit_unavailable","WL_DEP_AUDIT_UNAVAILABLE"],
  ]) assert.match(deposit, new RegExp('data.status === "'+status+'"\\) \\{\\s*toast\\(I18N.t\\("'+key+'"'));
  for (const key of ["WL_COPY_MANUAL","WL_COPY_MANUAL_VALUE","WL_FA_DEPOSIT_DECIMALS","WL_DEP_FA_INVALID_AMOUNT","WL_DEP_FA_AMBIGUOUS","WL_DEP_FA_ADDRESS_OR_SENDER","FB_DEP_WRONG_DESTINATION","WL_DEP_AUDIT_UNAVAILABLE"]) {
    assert.match(i18n,new RegExp(key+': \\{ FR: "[^"]+", EN: "[^"]+", ZH: "[^"]+" \\}'));
  }
});
