"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const source = read("arene.jsx");
const locale = read("i18n.js");
const css = read("arena-field.css");
const context = vm.createContext({ I18N:{getLang:()=>"FR"} });
vm.runInContext(source.slice(source.indexOf("function arenaHistoryLocale"),source.indexOf("function ArenaHistoryMark")) +
  source.slice(source.indexOf("function arenaAttackDate"),source.indexOf("function ArenaAttacksHistory")),context);
test("history amounts and dates are localized without inventing unknown values", () => {
  assert.equal(context.arenaHistoryNumber(39971), "39 971");
  assert.equal(context.arenaHistoryNumber(null), "—");
  assert.equal(context.arenaAttackDate(null), null);
  const t = context.arenaAttackDate(Date.parse("2026-12-02T18:00:00Z"));
  assert.equal(t.iso, "2026-12-02T18:00:00.000Z");
  assert.match(t.label, /2026/);
});
test("attacks keep the server identity and result, and payments retain locked status", () => {
  assert.match(source, /a\.attacker_name \|\| a\.attacker_id \|\| "—"/);
  assert.match(source, /a\.attacker_won === true \? "breached" : a\.attacker_won === false \? "held" : null/);
  assert.match(source, /h\.locked && <span>\{I18N\.t\("WL_LOCKED"\)\}/);
  assert.match(source, /ARH_PAYOUT_TOTAL/);
  for(const key of ["ARH_HELD","ARH_BREACHED","ARH_PAYOUT_TOTAL","ARH_PAYOUT_COUNT"]) {
    assert.match(locale, new RegExp(key + ":[^\\n]+FR:[^\\n]+EN:[^\\n]+ZH:"));
  }
});
test("history dialogs share an accessible scroll region and keep the footer outside it", () => {
  assert.match(source, /titleId=\{titleId\} closeLabel=\{I18N.t\("CLOSE"\)\}/);
  assert.match(source, /className="arena-history-scroll"[^\n]+role="region"[^\n]+\{children\}<\/div>\s*<footer className="arena-history-footer"/);
  assert.match(css, /\.arena-history-scroll \{[^}]*overflow:auto/);
  assert.match(css, /\.arena-history-footer \{[^}]*flex:none/);
});
