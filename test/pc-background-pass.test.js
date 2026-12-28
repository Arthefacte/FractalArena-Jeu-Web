"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm");
const L=require("../loop.js");
const PC={userAgent:"Windows Chrome",userAgentData:{mobile:false}};
const ECON={BET:{bronze:10,silver:25,gold:50},PAYOUT_MULT:1.7,LOOP_SILVER_MAX:50,LOOP_GOLD_MAX:50};
test("Explicit limits must be valid; total stake is consumed even after a win",()=>{
 const now=1000,limit=L.createBackgroundLimit(25,1,10,now);
 for(const args of [[0,1,10],[9,1,10],[10,0,10],[10,121,10],[10,1,0],[10.5,1,10]])assert.equal(L.createBackgroundLimit(...args,now),null);
 assert.ok(L.reserveLimitedStake(limit,10,now));
 assert.ok(L.reserveLimitedStake(limit,10,now+1));
 assert.equal(L.reserveLimitedStake(limit,10,now+2),false);
 assert.equal(limit.spent,20);
 assert.equal(L.limitDecision(limit,5,now+60_000),"duration");
});
test("Only a compatible PC is offered the mode; mobile or absent pointer do not qualify",()=>{
 assert.equal(L.desktopBackgroundAllowed(PC,{matches:true}),true);
 for(const nav of [{userAgent:"Android"}, {userAgent:"iPhone"}, {userAgentData:{mobile:true}},{platform:"MacIntel",maxTouchPoints:5}])assert.equal(L.desktopBackgroundAllowed(nav,{matches:true}),false);
 assert.equal(L.desktopBackgroundAllowed(PC,{matches:false}),false);
});
test("Hidden continuation is gated by explicit consent, entitlement and unchanged session",()=>{
 const valid={running:true,entitled:true,sameSession:true,visible:false,allowHidden:true,sameTeam:true,sameBet:true,foregroundBusy:false,view:"fosse"};
 assert.equal(L.backgroundDecision(valid),"go");
 for(const k of ["allowHidden","entitled","running","sameSession","sameTeam","sameBet"])assert.equal(L.backgroundDecision({...valid,[k]:false}),"stop");
 for(const view of ["wallet","arene","campaign","tour"])assert.equal(L.backgroundDecision({...valid,view}),"pause");
});
for(const file of ["app.jsx","build/app.js"]) {
 function fixture(over={}) {
  const src=fs.readFileSync(file,"utf8"),from=src.indexOf("async callFight("),to=src.indexOf("async buyBoost(",from);
  assert.ok(from>=0&&to>from);
  const initial={authToken:"test-token",wallet:"fixture",selected:["a","b","c"],freeFights:3,loopSilverToday:0,loopGoldToday:0,useLocked:false,liquid:100,locked:0,totalFights:1,ticketsSilver:0,ticketsGold:0,session:{wins:0,losses:0,net:0},boosts:{},roster:[],serverFight:null};
  const session={wallet:initial.wallet,token:initial.authToken,team:"a,b,c",tier:"bronze",locked:false,limit:L.createBackgroundLimit(10,1,10)};
  let calls=0;
  const ctx={passEntitled:()=>true,gRef:{current:initial},passSessionRef:{current:session},fosseRequestRef:{current:null},I18N:{t:k=>k},LOOP:L,D:{ECON},API_URL:"/fixture",
    document:{hidden:true},navigator:PC,window:{matchMedia:()=>({matches:true}),FA_POT_REFRESH(){}},foregroundBusy:{current:0},equipSummonRef:{current:null},
    fetch:async(url,options)=>{if(url.endsWith("/fight")){calls++;assert.equal(JSON.parse(options.body).background_loop,true);return {ok:true,status:200,json:async()=>({won:true,payout:17,new_liquid:107,new_locked:0,total_combat_count:2,enemy:[],events:[]})};}return {json:async()=>({})};},
    setG:fn=>{ctx.gRef.current=fn(ctx.gRef.current);},BOOST_KEYS:[],mapBoostStatus:()=>({charges:{},armed:{}}),reveilDiffere:{current:false},toast(){},...over};
  const actions=vm.runInNewContext("({"+src.slice(from,to)+"})",ctx);ctx.actions=actions;
  const start=()=>actions.callFight({free:false,betTier:"bronze",isLoop:true,background:true});
  return {ctx,session,actions,start,count:()=>calls};
 }
 test(file+" : a simulated hidden PC request reserves the full stake and never exceeds budget",async()=>{
  const f=fixture(),bet=await f.start();assert.equal(bet.ok,true);assert.equal(f.count(),1);assert.equal(f.session.limit.spent,10);
  assert.equal((await f.start()).ok,false);
  const summary=f.actions.resolveFight({win:true,free:false,betTier:"bronze",betAmount:10,fromLocked:false,isLoop:true,fightRequest:bet.fightRequest});assert.ok(summary);
  assert.equal(f.ctx.gRef.current.liquid,107);
  assert.equal((await f.start()).ok,false);assert.equal(f.count(),1);
 });
 test(file+" : hidden requests cannot start without entitlement, explicit consent, budget, PC, or unchanged team",async()=>{
  const cases=[
   f=>f.ctx.passEntitled=()=>false,
   f=>f.ctx.passSessionRef.current=null,
   f=>f.session.limit.deadline=Date.now()-1,
   f=>f.session.limit.spent=10,
   f=>f.ctx.navigator={userAgent:"Android"},
   f=>f.ctx.gRef.current.selected=["c","b","a"],
   f=>f.ctx.foregroundBusy.current=1,
   f=>f.ctx.gRef.current.useLocked=true
  ];
  for(const setup of cases){const f=fixture();setup(f);assert.equal((await f.start()).ok,false);assert.equal(f.count(),0);}
 });
}

for(const file of ["app.jsx","build/app.js"])test(file+" : visibility may keep only opted PC sessions, freeze and pagehide always stop",()=>{
 const src=fs.readFileSync(file,"utf8");
 const anchor=src.indexOf('document.addEventListener("visibilitychange",'),from=src.lastIndexOf("useEffect(",anchor),to=src.indexOf("// Shared shop payment path",anchor);
 assert.ok(from>=0&&to>from);
 for(const scenario of ["pc","ordinary","mobile","expired","freeze","pagehide"]){
  const document=new EventTarget(),window=new EventTarget();document.hidden=false;
  window.matchMedia=()=>({matches:true});let stopped=0;
  const session={limit:scenario==="ordinary"?null:L.createBackgroundLimit(20,1,10),stop(){stopped++;ctx.passSessionRef.current=null;}};
  const ctx={document,window,navigator:scenario==="mobile"?{userAgent:"Android"}:PC,passSessionRef:{current:session},passEntitled:()=>scenario!=="expired",LOOP:L,useEffect:fn=>fn()};
  vm.runInNewContext(src.slice(from,to),ctx);
  document.hidden=true; document.dispatchEvent(new Event("visibilitychange"));
  assert.equal(stopped,["ordinary","mobile","expired"].includes(scenario)?1:0);
  if(scenario==="freeze")document.dispatchEvent(new Event("freeze"));
  if(scenario==="pagehide")window.dispatchEvent(new Event("pagehide"));
  document.hidden=false;document.dispatchEvent(new Event("visibilitychange"));
  assert.equal(stopped,scenario==="pc"?0:1);
  if(scenario!=="pc")assert.equal(ctx.passSessionRef.current,null);
 }
});
