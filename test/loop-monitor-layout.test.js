const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const read=x=>fs.readFileSync(path.join(__dirname,"..",x),"utf8");
const app=read("app.jsx"),css=read("styles.css");
function render(paused,stake,net) {
 const tree=(type,props,...children)=>({type,props:props||{},children});
 const context={window:{FA_I18N:{t:(key,...args)=>[key,...args].join(" ")},FA_DATA:{}},React:{createContext:()=>({}),createElement:tree}};
 vm.runInNewContext(read("build/components.js"),context);
 let stopped=0;
 const root=context.window.LoopMonitor({paused,stake,net,onStop:()=>stopped++});
 const inner=root.children[0],readout=inner.children[1],button=inner.children[2];
 return {root,inner,readout,button,stopped:()=>stopped};
}
test("monitor is in document flow immediately under Header, not the floating sticky status",()=>{
 assert.match(app,/<Header liquidPop=\{liquidPop\} lockedPop=\{lockedPop\} \/>\s*\{mobileLoop.live && g.view!=="fosse" && <window.MobileLoopMonitor mobile=\{mobileLoop\}\/>\}\s*\{!mobileLoop.live && passSession && passEntitled\(\) && g.view!=="fosse" && <LoopMonitor/);
 assert.equal((app.match(/<LoopMonitor/g)||[]).length,1);
 assert.match(app,/onStop=\{\(\)=>passSessionRef\.current\?\.stop\(\)\}/);
 assert.doesNotMatch(css.match(/\.fa-loop-rail \{[\s\S]*?\}/)[0],/position:\s*(fixed|sticky|absolute)/);
 assert.match(css,/\.fa-loop-rail \{[\s\S]*?justify-content:flex-end/);
});
test("real compiled monitor displays live and paused status with full stake and balance",()=>{
 for(const paused of [true,false]){
  const r=render(paused,50,470);
  assert.equal(r.inner.props["data-state"],paused?"paused":"running");
  assert.equal(r.readout.children[0].children[1],paused?"LP_LOOP_PAUSED":"LP_LOOP_RUNNING");
  assert.equal(r.readout.children[1].children[0],"LP_LOOP_STAKE 50 470");
  assert.equal(r.button.props.type,"button");
  r.button.props.onClick();assert.equal(r.stopped(),1);
 }
});
test("small screens reserve the full row and an accessible stop target",()=>{
 assert.match(css,/@media\(max-width:700px\)\s*\{[\s\S]*?\.fa-loop-monitor\s*\{\s*width:100%/);
 assert.match(css,/\.fa-loop-stop \{[\s\S]*?min-height:44px/);
 assert.match(css,/\.fa-loop-stop:focus-visible/);
});