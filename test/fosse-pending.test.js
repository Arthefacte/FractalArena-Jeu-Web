"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const fs=require("node:fs");
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}}
for(const file of ["app.jsx","build/app.js"])test(file+" : a second wager cannot enter before settlement; stale React state uses server proof",async()=>{
 const src=fs.readFileSync(file,"utf8");
 const from=src.indexOf("async callFight("),to=src.indexOf("async buyBoost(",from);
 assert.ok(from>=0&&to>from);
 const gate=deferred(),updates=[];let calls=0;
 const initial={authToken:"fixture",wallet:"fixture",selected:["a","b","c"],freeFights:3,loopSilverToday:0,loopGoldToday:0,useLocked:false,liquid:100,locked:0,totalFights:1,ticketsSilver:0,ticketsGold:0,session:{wins:0,losses:0,net:0},boosts:{},roster:[],serverFight:null};
 const ctx={passEntitled:()=>false,gRef:{current:initial},fosseRequestRef:{current:null},I18N:{t:k=>k},D:{ECON:{BET:{bronze:10},PAYOUT_MULT:1.7}},API_URL:"/fixture",window:{FA_POT_REFRESH(){}},fetch:(url)=>{if(url.endsWith("/fight")){calls++;return gate.promise}return Promise.resolve({json:async()=>({})})},setG:fn=>updates.push(fn),BOOST_KEYS:[],mapBoostStatus:()=>({charges:{},armed:{}}),reveilDiffere:{current:false},toast(){},console};
 const actions=vm.runInNewContext("({"+src.slice(from,to)+"})",ctx);ctx.actions=actions;
 const first=actions.callFight({free:false,betTier:"bronze",isLoop:false});
 const duplicate=await actions.callFight({free:false,betTier:"bronze",isLoop:false});
 assert.equal(duplicate.ok,false);assert.equal(calls,1);
 const result={won:true,payout:17,new_liquid:107,new_locked:0,total_combat_count:2,events:[],enemy:[]};
 gate.resolve({ok:true,status:200,json:async()=>result});
 const bet=await first;assert.equal(bet.ok,true);assert.ok(bet.fightRequest);
 assert.equal((await actions.callFight({free:false,betTier:"bronze",isLoop:false})).ok,false);
 const args={win:true,free:false,betTier:"bronze",betAmount:10,fromLocked:false,isLoop:false,fightRequest:bet.fightRequest};
 const summary=actions.resolveFight(args);
 // React deliberately has not rendered any setG updater.
 assert.equal(summary.payout,17);assert.equal(summary.net,7);
 assert.equal(actions.resolveFight(args),null);
 assert.equal(ctx.fosseRequestRef.current,null);
 let final=initial;for(const fn of updates)final=fn(final);
 assert.equal(final.liquid,107);assert.equal(final.session.wins,1);
 assert.equal(final.totalFights,2);assert.equal(final.serverFight,null);assert.equal(calls,1);
});
for(const file of ["fosse.jsx","build/fosse.js"])test(file+" : request disables button immediately, and unmount settles without replay",async()=>{
 const src=fs.readFileSync(file,"utf8");
 const from=src.indexOf("async function playFight("),to=src.indexOf("function stepBattle(",from);
 assert.ok(from>=0&&to>from);
 const gate=deferred(),playing=[],settled=[];let requests=0,schedules=0;
 const token={serverFight:{won:true}};
 const context={requestPendingRef:{current:false},battleRef:{current:null},runIdRef:{current:0},ready:true,g:{wallet:"fixture",freeFights:3},gRef:{current:{wallet:'fixture',view:'fosse',freeFights:3,selected:['a','b','c']}},livePass:{current:null},betTier:"bronze",tutorialFirstWin:false,I18N:{t:k=>k},toast(){},setPlaying:v=>playing.push(v),actions:{callFight:()=>{requests++;return gate.promise},resolveFight:arg=>{settled.push(arg);return {}}},window:{FA_COMBAT_VU(){}},replay:{current:{schedule(){schedules++}}}};
 const play=vm.runInNewContext(src.slice(from,to)+"\nplayFight",context);
 const first=play(false);
 await play(false);
 assert.equal(requests,1);assert.deepEqual(playing,[true]);
 context.runIdRef.current++; // actual component unmount invalidates run
 gate.resolve({ok:true,won:true,betTier:"bronze",betAmount:10,fightRequest:token});
 await first;
 assert.equal(settled.length,1);assert.equal(settled[0].fightRequest,token);assert.equal(schedules,0);
 assert.equal(context.requestPendingRef.current,false);
});

