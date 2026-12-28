const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const signatures=require("../combat-signatures");
for(const file of ["fosse.jsx","build/fosse.js"]){
 test(file+" : six signatures served by Fosse replay, both sides, no invented combat",()=>{
  const text=fs.readFileSync(file,"utf8");
  const code=text.slice(text.indexOf("  function stepBattle()"),text.indexOf("  function settleBattle()"));
  assert.ok(code.length>0);
  for(const spd of [1,2])for(const side of ["p1","p2"])for(const signature of ["miner","hashbyte","ledger","block","network","genesis"]){
   const state={p1:[{hp:20}],p2:[{hp:15}]};let calls=[],logs=[],schedules=[],live=[];
   const ev={t:"signature",type:"signature",signature,side,idx:0,tside:side==="p1"?"p2":"p1",tidx:0,state};
   const ctx={battle:{events:[ev]},spd,baseDelay:165,i:0};
   const context={document:{hidden:false},gRef:{current:{view:'fosse'}},window:{FA_SIGNATURES:{...signatures,start:(...args)=>{calls.push(args);return 700;}}},battleRef:{current:ctx},p1Refs:{current:["p1"]},p2Refs:{current:["p2"]},boardRef:{current:"arena"},replay:{current:{schedule:(fn,delay)=>{schedules.push(delay);return 123;}}},stepRef:{},log:(...args)=>logs.push(args),setP1Live:value=>live.push(value),setP2Live:value=>live.push(value)};
   vm.runInNewContext(code+"\nstepBattle();",context);
   assert.equal(ctx.i,1);assert.equal(calls.length,1);assert.equal(calls[0][1],ev);assert.equal(calls[0][3],Math.min(spd,1.5));assert.equal(schedules[0],700);
   assert.equal(logs[0][0],signatures.name(ev));assert.equal(logs[0][2],"special");assert.equal(context.stepRef.current,123);
   assert.deepEqual(live,[state.p1,state.p2]);
  }
 });
}

