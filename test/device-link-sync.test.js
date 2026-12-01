"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const app = fs.readFileSync(path.join(__dirname, "..", "app.jsx"), "utf8");
const start = app.indexOf("async claimDeviceLink(code)");
const end = app.indexOf("// Historique des mouvements", start);
const claim = app.slice(start, end).trim().replace(/,$/, "");
function response(status, data) { return {status,ok:status>=200 && status<300,json:async()=>data}; }
function harness(saveResult) {
  let state = {wallet:"previous",authToken:"old",options:{},lang:"FR",roster:[{id:"stale"}]};
  const gRef = {current:state};
  const calls = [];
  const installed = [];
  const deviceClaimPending = {current:false};
  const sandbox = {gRef, deviceClaimPending, newPlayerRef:{current:true}, knownDeviceRevision:{current:""},
    API_URL:"https://api.test.invalid",
    window:{FA_DEVICE_LINK:{isLinkCode:()=>true,normalizeLinkCode:x=>x}},
    ACC:{KIND_GENERATED:"generated",KIND_UNISAT:"unisat",markDeviceLinked:()=>installed.push("linked"),announceDeviceSession:()=> "new-revision"},
    writeToken:(token,kind)=>installed.push([token,kind]),
    setG:(f)=>{state=gRef.current=f(state);},
    serverToState:(save,wallet,prev)=>({...prev,wallet,roster:save.creatures}),
    freshState:()=>({wallet:null,authToken:"",roster:[]}),
    fetch:async(url,init)=>{
      calls.push({url,init});
      if(url.endsWith("/auth/device-claim")) return response(200,{wallet:"verified",token:"new",kind:"wallet"});
      if(url.endsWith("/save/verified")) return saveResult();
      throw Error("optional request unavailable");
    }
  };
  return {run:vm.runInNewContext("({"+claim+"}).claimDeviceLink",sandbox), gRef,calls,installed,deviceClaimPending,get state(){return state;}};
}
test("a QR links only after freshly loading the server roster, even if optional requests fail", async()=>{
  const h=harness(()=>response(200,{save:{creatures:[{id:"server"}]}}));
  assert.equal((await h.run("sample")).ok,true);
  assert.equal(h.calls[1].init.cache,"no-store");
  assert.equal(h.calls[1].init.headers.Authorization,"Bearer new");
  assert.deepEqual(h.installed,["linked",["new","unisat"]]);
  assert.equal(h.state.wallet,"verified");
  assert.equal(h.state.authToken,"new");
  assert.equal(h.state.roster[0].id,"server");
});
for(const [status,reason] of [[401,"session"],[403,"session"],[404,"sync"],[503,"sync"],[200,"sync"]]){
 test("save rejection "+status+" cannot install the claimed session", async()=>{
  const h=harness(()=>response(status,{}));
  assert.equal((await h.run("sample")).reason,reason);
  assert.equal(h.state.wallet,"previous");
  assert.equal(h.state.authToken,"old");
  assert.deepEqual(h.installed,[]);
  assert.equal(h.deviceClaimPending.current,false);
 });
}
test("a late save cannot switch the account after another session becomes active", async()=>{
 let resolveSave; const h=harness(()=>new Promise(r=>{resolveSave=r;}));
 const claim=h.run("sample");
 await new Promise(setImmediate);
 h.gRef.current={...h.gRef.current,authToken:"other"};
 resolveSave(response(200,{save:{creatures:[]}}));
 assert.equal((await claim).reason,"sync");
 assert.deepEqual(h.installed,[]);
});
test("an autosave for an older session cannot report an auth failure after switching",()=>{
 const section=app.slice(app.indexOf("// server save debounced"),app.indexOf("// daily reset"));
 assert.match(section,/let r = await doSave\(\);\s*if \(!sameSaveSession\(\)\) return;\s*\/\/ E5/);
 assert.match(section,/gRef\.current\.wallet === s\.wallet && gRef\.current\.authToken === sentToken/);
});
