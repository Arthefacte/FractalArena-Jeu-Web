'use strict';
const fs=require("node:fs"),path=require("node:path");
const ROOT=path.resolve(__dirname,"../..");
const read=f=>fs.readFileSync(path.join(ROOT,f),"utf8");
function html({library=true}={}) {
 const styles=[...read("index.html").matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(m=>'<link rel="stylesheet" href="/'+m[1]+'">').join("");
 return '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'self\';script-src \'self\';style-src \'self\' \'unsafe-inline\';img-src \'self\' data:;font-src \'self\';connect-src \'none\'"><title>FA Arène Dnd</title>'+styles+'<link rel="stylesheet" href="/arena-reorder-dnd.css"><link rel="stylesheet" href="/arene-dnd-fixture.css"></head><body class="design-client"><div id="root"></div><script src="/vendor/react.production.min.js"></script><script src="/vendor/react-dom.production.min.js"></script><script src="/data.js"></script><script src="/i18n.js"></script><script src="/expeditions-ui.js"></script><script src="/arene-ui.js"></script>'+(library?'<script src="/vendor/arena-reorder-dnd/arena-reorder-dnd.js"></script>':'')+'<script src="/arene-dnd-fixture.js"></script></body></html>';
}
function actionOf(name) {
 const src=read("app.jsx"),start=src.indexOf("    "+name+"("),end=src.indexOf("\n    },",start)+"\n    }".length;
 if(start<0||end<=start)throw Error("Missing actual store action "+name);
 return src.slice(start,end);
}
function script(){
 const compiled=process.env.FA_DND_USE_BUILD==="1"?read("build/arene.js"):require("@babel/standalone").transform(read("arene.jsx"),{presets:["react"],sourceType:"script",filename:"arene.jsx"}).code;
 const rawActions=["pvpReorderDefense","replaceSelected","toggleSelect","selectTopThree"].map(actionOf).join(",\n");
 return `(function(){
 const C=React.createContext(null), params=new URLSearchParams(location.search);
 const lang=params.get("lang")||"FR";window.FA_I18N.setLang(lang);
 if(params.get("reduced")==="1")document.documentElement.dataset.reducedMotion="true";
 localStorage.setItem("fractal_arena_arene_help_v1","true");
 window.useFA=()=>React.useContext(C);
 window.cx=(...a)=>a.filter(Boolean).join(" ");window.fmt=n=>String(n);
 window.rarityLabel=n=>window.FA_I18N.t(n);
 window.presetLabel=n=>String(n);window.FaText=({text})=>React.createElement("span",null,text);
 window.PostureSelect=()=>React.createElement("span",null,"Posture");
 window.IllustratedMark=()=>React.createElement("i");
 const TicketIcon=()=>React.createElement("i");
 (function(){${compiled}})();
 const types=[["a","GENESIS","Genesis","A","Epic"],["b","MINING","Miner","A","Epic"],["c","LEDGER","Ledger","B","Rare"],["d","NETWORK","Network","B","Common"]];
 const roster=types.map(([id,type,name,rank,rarity])=>({id,name,level:48,type,rank,rarity,image_key:name,base_hp:100,base_atk:50,base_def:50,base_spd:30,base_mag:30}));
 const initial={selected:params.get("incomplete")==="1"?["a","b"]:["a","b","c"],roster,pvp:{},wallet:"fixture-wallet",publicId:"fixture-player",uiState:{arene_help_seen:true},options:{reducedMotion:params.get("reduced")==="1"},lang};
 const calls=[];
 function Harness(){const [g,setG]=React.useState(initial);
 const actual={${rawActions}};
 const actions={pvpDefenseOf:async()=>({status:404,error:"pas_de_fantome"}),pvpRefresh:async()=>{},pvpAttacksSeen:async()=>{},pvpPrizesHistory:async()=>{},towerPrizesHistory:async()=>{}};
 for(const [name,fn] of Object.entries(actual))actions[name]=(...args)=>{calls.push([name,...args]);return fn(...args)};
 actions.pvpSetDefense=()=>{calls.push(["UNEXPECTED_SUBMIT"]);return Promise.resolve({ok:false})};
 window.areneFixture={get selected(){return g.selected.slice()},calls,setSelected:ids=>setG(old=>({...old,selected:ids}))};
 return React.createElement(C.Provider,{value:{g,actions,toast:()=>{}}},React.createElement(window.Arene));
 }
 ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(Harness));
 })();`;
}
module.exports={html,script,css:"body{margin:0;padding:8px;min-width:0}#root{width:min(100%,1080px);margin:auto} .design-arena-content{min-width:0}"};