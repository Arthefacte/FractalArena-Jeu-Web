/* Shared browser/worker push layer. Opt-in only, no automatic subscription. */
(function(){
"use strict";
const CACHE="fa-push-consent-v1", CONSENT="/__fa-push-consent", OWNER="fa-push-owner-v1";
const VIEWS={loop:"fosse",expedition:"expeditions"};
const off=()=>({loop:false,expedition:false});
const prefs=p=>({loop:p?.loop===true,expedition:p?.expedition===true});
let detachPending=Promise.resolve();
function supported(w){
 return !!(w?.isSecureContext&&w.Notification&&w.PushManager&&w.navigator?.serviceWorker&&!w.Capacitor?.isNativePlatform?.());
}
async function setConsent(w,choice){
 const c=await w.caches.open(CACHE);
 if(!choice.loop&&!choice.expedition){await c.delete(CONSENT);return;}
 await c.put(CONSENT,new w.Response(JSON.stringify(prefs(choice)),{headers:{"Content-Type":"application/json"}}));
}
async function readConsent(w){
 try{const c=await w.caches.open(CACHE),r=await c.match(CONSENT);return r?prefs(await r.json()):off();}catch{return off();}
}
function keyBytes(w,s){
 const pad="=".repeat((4-s.length%4)%4);return Uint8Array.from(w.atob((s+pad).replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
}
async function api(w,path,token,body){
 const ctrl=new w.AbortController(),timer=w.setTimeout(()=>ctrl.abort(),10000);
 try{
  const res=await w.fetch(w.FA_API_URL+"/notifications/"+path,{method:body===undefined?"GET":"POST",cache:"no-store",signal:ctrl.signal,
    headers:{...(token?{Authorization:"Bearer "+token}:{}),...(body===undefined?{}:{"Content-Type":"application/json"})},body:body===undefined?undefined:JSON.stringify(body)});
  const data=await res.json().catch(()=>({}));if(!res.ok||!data.ok)throw Error(data.error||"notification_unavailable");return data;
 }finally{w.clearTimeout(timer);}
}
async function ready(w){
 let timer;
 try{return await Promise.race([w.navigator.serviceWorker.ready,new Promise((_,reject)=>{timer=w.setTimeout(()=>reject(Error("notification_worker_unavailable")),8000)})]);}
 finally{w.clearTimeout(timer);}
}
async function load(w,token,wallet,isCurrent=()=>true){
 if(!supported(w))return {supported:false,available:false,registered:false,preferences:off()};
 await detachPending;
 const [config,reg]=await Promise.all([api(w,"config"),ready(w)]);
 const subscription=await reg.pushManager.getSubscription();
 let status={registered:false,preferences:off()};
 if(subscription&&token)status=await api(w,"status",token,{endpoint:subscription.endpoint});
 if(!isCurrent())throw Error("notification_session_changed");
 const active=status.registered&&w.Notification.permission==="granted";
 // This only mirrors a previously explicit server registration; never prompts or subscribes.
 if(active)w.localStorage.setItem(OWNER,wallet);
 await setConsent(w,active?prefs(status.preferences):off());
 return {supported:true,available:config.available===true,publicKey:config.publicKey,reg,subscription,registered:active,preferences:active?prefs(status.preferences):off(),permission:w.Notification.permission};
}
async function save(w,state,token,wallet,lang,choice,isCurrent=()=>true){
 const p=prefs(choice);
 if(!supported(w)||!state.available||!state.publicKey||!state.reg||!token||(!p.loop&&!p.expedition)||!isCurrent())throw Error("notification_unavailable");
 // Request permission in the explicit click handler; never on startup or page entry.
 let permission=w.Notification.permission;
 if(permission==="default")permission=await w.Notification.requestPermission();
 if(permission!=="granted")throw Error("notification_permission");
 if(!isCurrent())throw Error("notification_session_changed");
 let sub=await state.reg.pushManager.getSubscription();
 let created=false;
 const key=keyBytes(w,state.publicKey);
 if(sub&&sub.options?.applicationServerKey){
  const k=new Uint8Array(sub.options.applicationServerKey);
  if(k.length!==key.length||!k.every((x,i)=>x===key[i])){
   await api(w,"unsubscribe",token,{endpoint:sub.endpoint}).catch(()=>{});
   await sub.unsubscribe();sub=null;
  }
 }
 if(!sub){sub=await state.reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});created=true;}
 if(!isCurrent()){if(created)await sub.unsubscribe().catch(()=>{});throw Error("notification_session_changed");}
 let saved=false;
 try{
  await api(w,"subscribe",token,{subscription:sub.toJSON(),preferences:p,lang});
  saved=true;
  if(!isCurrent())throw Error("notification_session_changed");
  w.localStorage.setItem(OWNER,wallet);
  await setConsent(w,p);
  return {...state,subscription:sub,registered:true,preferences:p,permission};
 }catch(e){
  if(saved)await api(w,"unsubscribe",token,{endpoint:sub.endpoint}).catch(()=>{});
  if(saved||created)await sub.unsubscribe().catch(()=>{});
  if(saved){try{w.localStorage.removeItem(OWNER);}catch{} await setConsent(w,off()).catch(()=>{});}
  throw e;
 }
}
async function disable(w,token){
 // Worker gate is cleared even if the device loses connectivity.
 await setConsent(w,off()).catch(()=>{});
 try{w.localStorage.removeItem(OWNER);}catch{}
 const reg=await ready(w);
 const s=await reg.pushManager.getSubscription();
 if(!s)return {revoked:true};
 let remote=false,local=false;
 if(token)try{await api(w,"unsubscribe",token,{endpoint:s.endpoint});remote=true;}catch{}
 try{local=await s.unsubscribe();}catch{}
 if(!remote&&!local)throw Error("notification_revocation_pending");
 return {revoked:remote||local};
}
function detach(w,token,wallet){
 if(!supported(w))return Promise.resolve();
 try{const owner=w.localStorage.getItem(OWNER);if(wallet&&owner&&owner!==wallet)return Promise.resolve();}catch{}
 // Serialise logout and the next account's status check.
 detachPending=detachPending.catch(()=>{}).then(()=>disable(w,token)).catch(()=>{});
 return detachPending;
}
function reconcileOwner(w,wallet,previousToken){
 if(!supported(w)||!wallet)return Promise.resolve();
 try{const owner=w.localStorage.getItem(OWNER);if(owner&&owner!==wallet)return detach(w,previousToken);}catch{}
 return detachPending;
}
function validatePayload(data){
 if(!data||data.v!==1||!Object.hasOwn(VIEWS,data.kind)||VIEWS[data.kind]!==data.view||
 typeof data.title!=="string"||!data.title||data.title.length>80||typeof data.body!=="string"||!data.body||data.body.length>200||
 typeof data.tag!=="string"||!/^fa-(loop|expedition)-[a-f0-9]{24}$/.test(data.tag)||!data.tag.startsWith("fa-"+data.kind+"-"))return null;
 return {kind:data.kind,title:data.title,body:data.body,tag:data.tag,view:data.view};
}
async function handlePush(w,event){
 let data;try{data=validatePayload(event.data?.json());}catch{return;}
 if(!data||!(await readConsent(w))[data.kind])return;
 await w.registration.showNotification(data.title,{body:data.body,tag:data.tag,renotify:false,icon:"/assets/pwa/icon-192.png",data:{view:data.view}});
}
function viewOf(v){return v==="fosse"||v==="expeditions"?v:null;}
async function handleClick(w,event){
 event.notification.close();
 const v=viewOf(event.notification.data?.view);if(!v)return;
 const list=await w.clients.matchAll({type:"window",includeUncontrolled:true});
 for(const c of list){
  const url=new URL(c.url);
  if(url.origin===w.location.origin&&["/","/index.html"].includes(url.pathname)){
   await c.focus();c.postMessage({type:"FA_PUSH_OPEN",view:v});return;
  }
 }
 await w.clients.openWindow(new URL("/?notification="+v,w.location.origin).href);
}
const apiExport={supported,prefs,load,save,disable,detach,validatePayload,handlePush,handleClick,viewOf,readConsent,setConsent,reconcileOwner};
if(typeof module!=="undefined"&&module.exports)module.exports=apiExport;
if(typeof self!=="undefined")self.FA_PUSH=apiExport;
})();
