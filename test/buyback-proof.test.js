'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'), read=f=>fs.readFileSync(path.join(root,f),'utf8');
const src=read('buyback.jsx'), panel=src.slice(src.indexOf('function PanneauRachats('),src.indexOf('function PanneauPaiements('));
test('buyback proof keeps the official data and link',()=>{
 assert.match(panel,/dex\.buyback_totals/);assert.match(panel,/dex\.buybacks/);assert.match(panel,/amount\(t\?\.fa\)/);assert.match(panel,/amount\(t\?\.fb, 2\)/);assert.match(panel,/amount\(b\.fa\)/);assert.match(panel,/amount\(b\.fb, 2\)/);assert.match(panel,/href=\{DEX_URL\}/);assert.doesNotMatch(panel,/fetch\(|POST|1,815,000|237\.35/);
});
test('buyback proof accessibility and responsive scroll',()=>{
 assert.match(panel,/titleId="bb-proof-title"/);assert.match(panel,/closeLabel=\{I\.t\("CLOSE"\)\}/);assert.match(panel,/scope="col"/);assert.match(panel,/tabIndex=\{0\}/);assert.match(read('styles.css'),/\.bb-proof-ledger\{[^}]*overflow:auto/);
});
test('proof fixture uses compiled real components',()=>{const f=require('./browser/buyback-proof-fixture.cjs');assert.match(f.script(),/function PanneauRachats/);assert.match(f.script(),/function Modal/);});
test("partial history is explicit without treating the recent list as all buybacks",()=>{assert.match(panel,/dex\.truncated === true/);assert.match(panel,/DEX_PROOF_PARTIAL/);const i=read("i18n.js");assert.match(i,/Derniers rachats/);assert.match(i,/Partial history/);const f=require("./browser/buyback-proof-fixture.cjs");assert.match(f.script(),/length:50/);assert.match(f.script(),/partial\?51:36/);});
