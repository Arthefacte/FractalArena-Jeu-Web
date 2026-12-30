const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
test("durable PC/mobile panel requires server entitlement and explicit unchecked confirmation; browser mode remains Silver/Gold",()=>{
 const f=read("fosse.jsx");assert.match(f,/\[mobileConsent,setMobileConsent\]=useState\(false\)/);
 assert.match(f,/showMobile=surfaces.durable/);
 assert.match(f,/mobileBlocking=!!\(mobile\?\.live\|\|mobile\?\.pending\)/);
 assert.match(f,/checked=\{mobileConsent\}/);assert.match(f,/confirm:mobileConsent,selected:gRef.current.selected.slice\(\)/);
 assert.match(f,/\[mobileFunding,setMobileFunding\]=useState\("liquid"\)/);assert.match(f,/funding:mobileFunding/);assert.doesNotMatch(f,/funding:gRef.current.useLocked/);
 assert.match(f,/surfaces.legacy && !mobileBlocking/);assert.match(f,/origin:desktop\?"pc":"mobile"/);assert.match(f,/if\(pcMode&&betTier!=="silver"&&betTier!=="gold"\)return/);
});
test("hook never starts or resumes on mount, retries with the same id, and controls are session scoped",()=>{
 const c=read("components.jsx");assert.match(c,/if\(!config\?\.confirm\)return/);
 assert.match(c,/pendingRef.current=\{\.\.\.config,run_id:id\}/);assert.match(c,/await request\("start",pendingRef.current\)/);
 assert.match(c,/return request\(action,\{run_id:run.run_id\}\)/);assert.doesNotMatch(c,/control\("pause"\)/);assert.match(read("app.jsx"),/LOOP.needsStoppedLoop\(name\)/);assert.match(read("screens.jsx"),/if\(loopBlocking\)\{toast\(I18N.t\("LP_LOOP_STOP_WITHDRAW"\)/);
 assert.doesNotMatch(c,/pagehide.*request\("stop"/);
});
test("three languages explicitly disclose that the background mobile session survives closing",()=>{
 const s=read("i18n.js"),ctx={window:{},localStorage:{getItem:()=>null,setItem(){}},navigator:{language:"fr"},document:{documentElement:{},body:{classList:{add(){},remove(){}}}}};vm.runInNewContext(s,ctx);
 for(const lang of ["FR","EN","ZH"]){ctx.window.FA_I18N.setLang(lang);assert.notEqual(ctx.window.FA_I18N.t("LP_MOBILE_CONFIRM"),"LP_MOBILE_CONFIRM");assert.notEqual(ctx.window.FA_I18N.t("LP_MOBILE_HELP"),"LP_MOBILE_HELP");for(const key of ["LP_MOBILE_FUND_TITLE","LP_MOBILE_FUND_LIQUID_SHORT","LP_MOBILE_FUND_LOCKED_SHORT","LP_MOBILE_FUND_RULE","LP_MOBILE_FUND_PENDING"])assert.notEqual(ctx.window.FA_I18N.t(key),key);}
});
test("10 FA only, duration and gross budget mathematically coupled",()=>{const L=require("../loop");assert.deepEqual(L.mobileLoopLimit(10),{budget:10,fights:1,durationSeconds:20,display:"00:00:20"});assert.deepEqual(L.mobileLoopLimit(3600),{budget:3600,fights:360,durationSeconds:7200,display:"02:00:00"});for(const n of [0,5,11,3610,Infinity,NaN])assert.equal(L.mobileLoopLimit(n),null);const f=read("fosse.jsx");assert.match(f,/betTier!=="bronze"/);assert.match(f,/bet_tier:"bronze",budget:mobilePlan.budget,duration_seconds:mobilePlan.durationSeconds/);});

test("both device types use one server session; Silver/Gold legacy only on PC; live and pending remain visible",()=>{const L=require("../loop");const base={desktop:true,passActive:true,serverEntitled:true,live:false,pending:false,tier:"bronze"};assert.deepEqual(L.backgroundSurfaces(base),{durable:true,legacy:false});assert.deepEqual(L.backgroundSurfaces({...base,desktop:false}),{durable:true,legacy:false});for(const tier of ["silver","gold"]){assert.deepEqual(L.backgroundSurfaces({...base,tier}),{durable:false,legacy:true});assert.deepEqual(L.backgroundSurfaces({...base,tier,desktop:false}),{durable:true,legacy:false});assert.deepEqual(L.backgroundSurfaces({...base,tier,live:true}),{durable:true,legacy:false});assert.deepEqual(L.backgroundSurfaces({...base,tier,pending:true}),{durable:true,legacy:false});}assert.deepEqual(L.backgroundSurfaces({...base,passActive:false,serverEntitled:false}),{durable:false,legacy:false});});

test("funding is independent, consent resets on explicit choice and new run, pending config stays authoritative",()=>{const f=read("fosse.jsx"),c=read("components.jsx");assert.match(f,/setMobileFunding\("liquid"\);setMobileConsent\(false\);\},\[g.wallet,g.authToken,mobile\?\.run\?\.run_id\]/);assert.match(f,/type="radio" name="pit-mobile-funding"/);assert.match(f,/setMobileFunding\(funding\);setMobileConsent\(false\)/);assert.match(f,/mobile.pendingConfig.funding/);assert.match(c,/pendingConfig:pending&&current&&pendingRef.current\?\{funding:pendingRef.current.funding,budget:pendingRef.current.budget\}/);assert.match(c,/fa-loop-funding" data-funding=\{r.funding\}/);});
