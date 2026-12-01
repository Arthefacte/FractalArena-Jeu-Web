"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
function fixture(){
 const dm={},wm={},sources=[],gains=[];let created=0;
 const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}});
 class AudioContext{
  constructor(){created++;this.sampleRate=22050;this.currentTime=2;this.state="running";}
  createOscillator(){return this.source();}
  createBufferSource(){return this.source();}
  source(){return {frequency:param(),connect(){},disconnect(){},start(t){this.startAt=t;sources.push(this);},stop(t){if(t===undefined)this.cancelled=true;else this.endAt=t;}};}
  createGain(){const gain=param();gains.push(gain);return {gain,connect(){},disconnect(){}};}
  createBiquadFilter(){return {frequency:param(),Q:param(),connect(){},disconnect(){}};}
  createBuffer(ch,n){return {getChannelData:()=>new Float32Array(n)};}
 }
 const document={hidden:false,addEventListener:(k,fn)=>{dm[k]=fn;}};
 const window={AudioContext,addEventListener:(k,fn)=>{wm[k]=fn;}};
 vm.runInNewContext(read("sfx.js"),{window,document});
 return {api:window.FA_SFX,sources,gains,document,dm,wm,count:()=>created};
}
test("Each cue schedules valid Web Audio nodes; legendary adds its chord",()=>{
 const {api,sources}=fixture();
 for(const name of ["click","tab","equip","attack","shield","block","forge_coin","forge_motor","forge_doors","forge_reveal","awaken"]){
  const before=sources.length;api.play(name,name==="attack"?{crit:true,entity:"MINING"}:undefined);
  assert.ok(sources.length>before,name);
 }
 const before=sources.length;api.play("forge_reveal",0);const plain=sources.length-before;
 const at=sources.length;api.play("forge_reveal",3);assert.equal(sources.length-at,plain+6);
 for(const s of sources)assert.ok(Number.isFinite(s.startAt)&&s.endAt>s.startAt);
});
test("Sound off, hidden tab and Forge skip cancel and suppress their cues",()=>{
 const {api,sources,gains,count,wm,dm,document}=fixture();
 api.setEnabled(false);api.play("block");wm.pointerdown();assert.equal(count(),0);
 api.setEnabled(true);wm.keydown();assert.equal(count(),1);
 api.play("equip");const standalone=sources.slice();
 const forge=api.scope();forge.play("forge_reveal",3);const inForge=sources.slice(standalone.length);
 forge.dispose();assert.ok(inForge.every(n=>n.cancelled));assert.ok(standalone.every(n=>!n.cancelled));
 const n=sources.length;forge.play("forge_doors");assert.equal(sources.length,n);
 api.setEnabled(false);assert.equal(gains[0].value,0);assert.ok(standalone.every(n=>n.cancelled));
 api.setEnabled(true);assert.equal(gains[0].value,.22);
 api.play("awaken");const awake=sources.slice(n);document.hidden=true;dm.visibilitychange();assert.ok(awake.every(n=>n.cancelled));
 const last=sources.length;api.play("block");assert.equal(sources.length,last);
});
test("Cues are tied to real event gates and not to rendering or navigation alone",()=>{
 const forge=read("forge-presentation.js");
 assert.match(forge,/onToken:i=>sound\?\.play\('forge_coin',i\)/);
 assert.match(forge,/onReceived:\(\)=>sound\?\.play\('forge_motor'\)/);
 assert.match(forge,/setPhase\('opening'\);sound\?\.play\('forge_doors'\)/);
 assert.match(forge,/setPhase\('reveal'\);sound\?\.play\(/);
 assert.match(forge,/sound\?\.dispose\(\)/);
 assert.match(read("forge-tokens.mjs"),/seconds>=dropSeconds\+landed\*dropGap/);
 assert.match(read("minage.jsx"),/tip\.height > previousTip\.height && next\.newId===tip\.id/);
 for(const p of ["arene-battle.jsx","campaign.jsx","fosse.jsx"])assert.match(read(p),/guardian_core.*?(?:\n.*?)?\.play\("shield"\)/);
 assert.match(read("app.jsx"),/cue\.seen===false && revealed && g\.uiStateLoaded/);
 assert.match(read("app.jsx"),/cue\.pending && g\.view==="lien"/);
 assert.match(read("screens.jsx"),/if \(id\) window\.FA_SFX\?\.play\("equip"\)/);
});
