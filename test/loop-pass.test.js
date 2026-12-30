const {test}=require("node:test"), assert=require("node:assert/strict");
const L=require("../loop");
const valid={wallet:"w",token:"t",data:{active:true,expires_at:"2027-01-26T20:00:00Z"}};
const now=Date.parse("2026-12-27T20:00:00Z");
test("subscription expiry and correct session binding",()=>{
 assert.equal(L.passActive(valid,"w","t",now),true);
 assert.equal(L.passActive(valid,"w","other",now),false);
 assert.equal(L.passActive(valid,"other","t",now),false);
 assert.equal(L.passActive(valid,"w","t",Date.parse(valid.data.expires_at)),false);
 assert.equal(L.passActive(null,"w","t",now),false);
});
const ok={running:true,entitled:true,sameSession:true,visible:true,sameTeam:true,sameBet:true,foregroundBusy:false,view:"forge"};
test("running across ordinary tabs",()=>{for(const view of ["team","forge","market","expeditions","quests","minage","boosts","options"])assert.equal(L.backgroundDecision({...ok,view}),"go");});
test("pause on conflicting operations, not automatically stop pass",()=>{for(const view of ["wallet","arene","campaign","tour"])assert.equal(L.backgroundDecision({...ok,view}),"go");assert.equal(L.backgroundDecision({...ok,foregroundBusy:true}),"pause");});
test("no auto-start or account, roster, stake or visibility drift",()=>{for(const key of ["running","entitled","sameSession","visible","sameTeam","sameBet"])assert.equal(L.backgroundDecision({...ok,[key]:false}),"stop");});
test("mutating actions guarded; navigation and ordinary reads stay immediate",()=>{for(const k of ["buyBoost","rankFuse","marketBuy","expeditionsStart","towerFight","resyncSave"])assert.equal(L.isForegroundMutation(k),true);for(const k of ["callFight","resolveFight","setView","fetchLeaderboard","expeditionsState"])assert.equal(L.isForegroundMutation(k),false);});

test("navigation is not a conflicting operation; an actual different combat needs explicit stop",()=>{for(const n of ["campaignFight","towerStart","towerFight","pvpAttack"])assert.equal(L.needsStoppedLoop(n),true);for(const n of ["setView","expeditionsStart","expeditionsClaim","resyncSave","buyBoost"])assert.equal(L.needsStoppedLoop(n),false);});
