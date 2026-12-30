const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8"),source=read("app.jsx");
const keys=["xp_boost","lucky_strike","momentum","catalyst"];
function fixture(opts={}){
 const requests=[],state={wallet:"fixture",authToken:"fixture-token",totalFights:4,boosts:{xp_boost:2},boostsArmed:{xp_boost:true}};
 const save={total_combat_count:5,arte_liquid:100},payload=Object.fromEntries(keys.map(k=>[k,{charges:k==="xp_boost"?0:1,armed:false}]));
 let result,applied=0;
 const ctx={gRef:{current:state},foregroundBusy:{current:0},fosseRequestRef:{current:null},boostRevision:{current:0},AbortController,clearTimeout,setTimeout,encodeURIComponent,API_URL:"https://fixture.invalid",BOOST_KEYS:keys,
 svOpts:()=>({headers:{Authorization:"Bearer fixture-token"}}),
 mapBoostStatus:bd=>({charges:Object.fromEntries(keys.map(k=>[k,bd[k].charges])),armed:Object.fromEntries(keys.map(k=>[k,bd[k].armed]))}),
 fetch:async(url,options)=>{requests.push({url,options});if(url.includes("/boosts/status")){opts.onBoost?.(ctx);return {ok:!opts.failed, json:async()=>opts.invalid?{xp_boost:{charges:0}}:payload};}return {ok:true,json:async()=>({save:opts.older?{...save,total_combat_count:3}:save})};},
 applySave:(data,addr,token,patch)=>{assert.equal(addr,"fixture");assert.equal(token,"fixture-token");applied++;const next={...state,totalFights:data.total_combat_count};result=patch?patch(next,state):next;}
 };
 const a=source.indexOf("    async resyncSave(options={})"),b=source.indexOf("    // Écran Parrainage",a);assert.ok(a>=0&&b>a);
 const obj=vm.runInNewContext("({"+source.slice(a,b)+"})",ctx);
 return {ctx,requests,call:opt=>obj.resyncSave(opt),result:()=>result,applied:()=>applied};
}
test("mobile sync fetches both authoritative save and boosts and disarms the last XP charge",async()=>{
 const x=fixture();assert.equal(await x.call({includeBoosts:true}),true);assert.equal(x.requests.length,2);
 assert.ok(x.requests[1].url.endsWith("/boosts/status/fixture"));assert.equal(x.requests[1].options.headers.Authorization,"Bearer fixture-token");
 assert.equal(x.result().boosts.xp_boost,0);assert.equal(x.result().boostsArmed.xp_boost,false);assert.equal(x.result().totalFights,5);
 assert.match(source,/useMobileLoopRun\(g,passEntitled\(\),\(\)=>actions.resyncSave\(\{includeBoosts:true\}\)/);
});
test("ordinary balance resync retains previous behavior, no boost request",async()=>{const x=fixture();assert.equal(await x.call(),true);assert.equal(x.requests.length,1);assert.equal(x.result().boosts.xp_boost,2);});
test("failed or malformed boost response does not clear charges, returns false for retry",async()=>{for(const opts of [{failed:true},{invalid:true}]){const x=fixture(opts);assert.equal(await x.call({includeBoosts:true}),false);assert.equal(x.result().boosts.xp_boost,2);assert.equal(x.result().boostsArmed.xp_boost,true);assert.equal(x.result().totalFights,5);}});
test("identity or newer boost mutation prevents a stale response from overwriting",async()=>{
 for(const onBoost of [c=>{c.gRef.current={...c.gRef.current,wallet:"other"}},c=>{c.boostRevision.current++},c=>{c.foregroundBusy.current=1}]){const x=fixture({onBoost});assert.equal(await x.call({includeBoosts:true}),false);assert.equal(x.applied(),0);}
 const x=fixture({older:true});await x.call({includeBoosts:true});assert.equal(x.result().totalFights,4);assert.equal(x.result().boosts.xp_boost,2);
});
