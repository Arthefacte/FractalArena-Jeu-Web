"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
test("Pit report preserves real counters behind a native disclosure",()=>{
 const js=read("fosse.jsx");
 assert.match(js,/<PitReport g=\{g\}/);
 assert.match(js,/<details className="pit-report" onToggle=/);
 assert.match(js,/<summary className="pit-report-summary">/);
 assert.match(js,/wins\/total/);
 assert.match(js,/g\.totalFights % eco\.MILESTONE_EVERY/);
 for(const key of ["loopSilverToday","loopGoldToday","ticketsSilver","ticketsGold"])assert.match(js,new RegExp("g\\."+key));
 assert.match(js,/role="meter" aria-label=\{label\}/);
 assert.match(read("pit-console.css"),/\.pit-report-pair \{[^}]*minmax\(0,1fr\)/);
});
test("Pit report labels are present in French, English and Chinese",()=>{
 const window={};vm.runInNewContext(read("i18n.js"),{window});
 const i=window.FA_I18N;
 for(const lang of ["FR","EN","ZH"]){
   i.setLang(lang);
   for(const k of ["RATE","WINS","LOSSES","MILESTONE","LEFT_ONE","LEFT","LOOPS","SILVER_LOOP","GOLD_LOOP","TICKETS"]){
     const key="PIT_REPORT_"+k;assert.notEqual(i.t(key),key);
   }
 }
});

test("Pit report and help use the 100-fight milestone",()=>{
 const window={};
 vm.runInNewContext(read("data.js"),{window,location:{hostname:"localhost"}});
 vm.runInNewContext(read("i18n.js"),{window});
 assert.equal(window.FA_DATA.ECON.MILESTONE_EVERY,100);
 for(const lang of ["FR","EN","ZH"]){
   window.FA_I18N.setLang(lang);
   for(const key of ["CAMP_TICKET_HINT","GUIDE_D_CAMP"]){
     assert.match(window.FA_I18N.t(key),/\b100\b/);
     assert.doesNotMatch(window.FA_I18N.t(key),/\b50\b/);
   }
 }
});
