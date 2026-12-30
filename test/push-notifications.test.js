"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict");
const P=require("../push-notifications");
function fixture(){
 const cacheData=new Map(),storage=new Map(),calls=[];let sub=null,remote=false,prefs={loop:false,expedition:false};
 const cache={put:async(k,v)=>{cacheData.set(k,v.clone())},match:async k=>cacheData.get(k)?.clone(),delete:async k=>cacheData.delete(k)};
 const subscription={endpoint:"https://fcm.googleapis.com/fcm/send/fixture",options:{applicationServerKey:new Uint8Array([1,2,3]).buffer},toJSON(){return {endpoint:this.endpoint,keys:{auth:"fixture",p256dh:"fixture"}}},async unsubscribe(){calls.push("unsubscribe");sub=null;return true}};
 const reg={pushManager:{getSubscription:async()=>sub,subscribe:async()=>{calls.push("subscribe");sub=subscription;return sub}},showNotification:async(...a)=>calls.push(["show",...a])};
 const w={isSecureContext:true,PushManager:function(){},Notification:{permission:"default",requestPermission:async()=>{calls.push("permission");w.Notification.permission="granted";return "granted"}},
  navigator:{serviceWorker:{ready:Promise.resolve(reg)}},caches:{open:async()=>cache},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
  Response,AbortController,setTimeout,clearTimeout,atob,FA_API_URL:"https://example.invalid",registration:reg,location:{origin:"https://fractalarena.invalid"},
  fetch:async(url,opt)=>{const path=url.split("/").pop();calls.push(path);let d={ok:true};if(path==="config")d={ok:true,available:true,publicKey:"AQID"};if(path==="status")d={ok:true,registered:remote,preferences:prefs};if(path==="subscribe"){remote=true;prefs=JSON.parse(opt.body).preferences;}if(path==="unsubscribe")remote=false;return new Response(JSON.stringify(d),{status:200});}};
 return {w,calls,reg,subscription,setSub:s=>sub=s};
}
const event=(kind="loop",over={})=>({data:{json:()=>({v:1,kind,title:"Fini",body:"Bilan",tag:"fa-"+kind+"-"+"a".repeat(24),view:kind==="loop"?"fosse":"expeditions",...over})}});
test("feature detection excludes native WebView and insecure page",()=>{
 const {w}=fixture();assert.ok(P.supported(w));assert.equal(P.supported({...w,isSecureContext:false}),false);assert.equal(P.supported({...w,Capacitor:{isNativePlatform:()=>true}}),false);
});
test("no auto permission, explicit subscribe, category gate, disable and re-enable",async()=>{
 const {w,calls}=fixture();const initial=await P.load(w,"token","wallet");
 assert.equal(initial.registered,false);assert.equal(initial.available,true);assert.ok(!calls.includes("permission"));assert.ok(!calls.includes("subscribe"));
 const next=await P.save(w,initial,"token","wallet","FR",{loop:true,expedition:false});assert.equal(next.registered,true);assert.deepEqual(next.preferences,{loop:true,expedition:false});
 assert.ok(calls.includes("permission"));assert.deepEqual(await P.readConsent(w),{loop:true,expedition:false});
 await P.handlePush(w,event());await P.handlePush(w,event("expedition"));await P.handlePush(w,event("loop",{view:"https://example.invalid/"}));await P.handlePush(w,event("loop",{tag:"outside"}));
 assert.equal(calls.filter(c=>Array.isArray(c)&&c[0]==="show").length,1);
 const restored=await P.load(w,"token","wallet");assert.equal(restored.registered,true);assert.equal(restored.preferences.expedition,false);
 await P.disable(w,"token");assert.deepEqual(await P.readConsent(w),{loop:false,expedition:false});await P.handlePush(w,event());assert.equal(calls.filter(c=>Array.isArray(c)&&c[0]==="show").length,1);
 const reload=await P.load(w,"token","wallet");assert.equal(reload.registered,false);
 await P.save(w,reload,"token","wallet","EN",{loop:false,expedition:true});assert.deepEqual(await P.readConsent(w),{loop:false,expedition:true});
});
test("refusal or account change never registers a device",async()=>{
 const {w,calls}=fixture();const first=await P.load(w,"token","wallet");
 w.Notification.requestPermission=async()=>{w.Notification.permission="denied";return "denied"};
 await assert.rejects(P.save(w,first,"token","wallet","FR",{loop:true,expedition:false}),/permission/);
 assert.equal(calls.filter(c=>c==="subscribe").length,0);
 w.Notification.permission="granted";
 await assert.rejects(P.save(w,first,"token","wallet","FR",{loop:true},()=>false),/unavailable/);
 assert.deepEqual(await P.readConsent(w),{loop:false,expedition:false});
});
test("logout or switching accounts clears device gate",async()=>{
 const {w,calls}=fixture();const d=await P.load(w,"token","wallet-a");await P.save(w,d,"token","wallet-a","FR",{loop:true,expedition:true});
 await P.reconcileOwner(w,"wallet-b","token");assert.equal(calls.includes("unsubscribe"),true);
 assert.deepEqual(await P.readConsent(w),{loop:false,expedition:false});
});
test("notification click only opens whitelisted views, never an arbitrary URL",async()=>{
 const {w,calls}=fixture();let focused=0,post;
 w.clients={matchAll:async()=>[{url:"https://outside.invalid/",focus:async()=>assert.fail("wrong origin")},{url:w.location.origin+"/",focus:async()=>focused++,postMessage:p=>{post=p}}],openWindow:async url=>calls.push(url)};
 await P.handleClick(w,{notification:{close(){},data:{view:"fosse"}}});assert.equal(focused,1);assert.deepEqual(post,{type:"FA_PUSH_OPEN",view:"fosse"});
 await P.handleClick(w,{notification:{close(){},data:{view:"https://outside.invalid/"}}});assert.equal(focused,1);
 w.clients.matchAll=async()=>[];await P.handleClick(w,{notification:{close(){},data:{view:"expeditions"}}});assert.ok(calls.includes(w.location.origin+"/?notification=expeditions"));
});
