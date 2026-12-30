const fs=require("fs"),path=require("path");
module.exports=function buildMobileLoopFixture(rootPath){const read=f=>fs.readFileSync(path.join(rootPath,f),"utf8");
const root=read("index.html");
const css=[...root.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(m=>'<link rel="stylesheet" href="'+m[1]+'">').join("");
let html=read("test/browser/loop-pass-fixture.html").replace('</head>',css+'<style>body{margin:0;background:#12242b;padding:12px;}#root{width:100%;max-width:560px;margin:auto;min-width:0}body .play-command-column{display:grid!important;max-width:100%;min-width:0}body .play-main{display:none}body .play-combat-layout{display:block!important}#fixture-fosse{display:none}.play-command-column>:not(.pit-deck){display:none!important}.pit-deck{width:100%;min-width:0;}/* isolated fixture */</style></head>').replace("<body>","<body class=\"design-client\">").replaceAll('src="/','src="').replace('<script src="loop.js"></script>','<script src="loop.js"></script><script src="i18n.js"></script>').replace('window.FA_I18N={t:(k,...args)=>k+(args.length?" "+args.join(" "):""),localizeServerError:x=>x};','window.FA_I18N.setLang(new URLSearchParams(location.search).get("lang")||"FR");').replace('const {useState,useEffect}=React;','const {useState,useEffect,useRef}=React;').replace('React.useState(pcMock&&!location.search.includes("no-pass"))','React.useState(!location.search.includes("no-pass"))').replace('window.TokenIcon=()=>React.createElement("span",null,"FA");','window.TokenIcon=()=>React.createElement("img",{src:"assets/fa-badge.webp",width:12,height:12,alt:""});');
const mock=`let savedRun=location.search.includes("restored")?{run_id:"fixture-existing-mobile-run",state:location.search.includes("paused")?"paused":"running",stake:10,bet_tier:"bronze",funding:"liquid",budget:20,spent:10,remaining:10,fights:1,wins:1,net:7,deadline:new Date(Date.now()+60000).toISOString()}:null;window.mobilePosts=[];window.mockRun=()=>savedRun;let failOnce=location.search.includes("uncertain");
window.fetch=async (url,options={})=>{
 if(String(url).includes("/fosse/mobile-loop")){
   const p=String(url).split("/fosse/mobile-loop")[1],active=!location.search.includes("no-pass");
   if(!p)return new Response(JSON.stringify({ok:true,active,run:savedRun}),{status:200});
   const b=JSON.parse(options.body);window.mobilePosts.push({p,b});
   if(p==="/start"){
     if(!active||!b.confirm)throw Error("bad start");
     if(failOnce){failOnce=false;throw Error("fixture uncertain response");}
     savedRun={run_id:b.run_id,state:"running",stake:10,bet_tier:b.bet_tier,funding:b.funding,budget:b.budget,spent:0,remaining:b.budget,fights:0,wins:0,net:0,deadline:new Date(Date.now()+60000).toISOString()};
   }else if(p==="/stop")savedRun={...savedRun,state:"stopped",reason:"user"};
   else if(p==="/pause")savedRun={...savedRun,state:"paused"};
   else if(p==="/resume")savedRun={...savedRun,state:"running"};
   return new Response(JSON.stringify({ok:true,run:savedRun}),{status:200});
 }`;
html=html.replace('window.fetch=async (url,options={})=>{',mock);
html=html.replace(' const loopPass={status:', ' const mobile=window.useMobileLoopRun(g,active,async()=>true,()=>true);\n const loopPass={mobile,status:');
html=html.replace('g.view!=="fosse"&&React.createElement("div",{id:"current-view"},g.view),','g.view!=="fosse"&&React.createElement("div",{id:"current-view"},g.view),g.view!=="fosse"&&React.createElement(window.MobileLoopMonitor,{mobile}),');
const components=read("build/components.js"),a=components.indexOf("function useMobileLoopRun("),b=components.indexOf("Object.assign(window,",a);if(a<0||b<a)throw Error("hook not found");
const code=components.slice(a,b);html=html.replace('<script src="fixture-loop-monitor.js"></script>','<script>'+code+'\nwindow.useMobileLoopRun=useMobileLoopRun;window.MobileLoopMonitor=MobileLoopMonitor;</script>').replace('<script src="fixture-shop.js"></script>','<script>window.FixtureFbShop=()=>null;window.FixtureLoopMonitor=()=>null;</script>');
return html;
};