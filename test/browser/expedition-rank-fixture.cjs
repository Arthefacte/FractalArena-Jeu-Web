// Isolated UI fixture: real compiled roster card, local artwork, no accounts or SDK calls.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'../..');
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const slice=(code,a,b)=>{const start=code.indexOf(a),end=code.indexOf(b,start);if(start<0||end<=start)throw Error('Missing fixture component');return code.slice(start,end);};
const html=()=>`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'self';script-src 'self';style-src 'self' 'unsafe-inline';img-src 'self' data:;font-src 'self';connect-src 'none'"><title>FA Expedition roster</title>${[...read('index.html').matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(m=>'<link rel="stylesheet" href="/'+m[1]+'">').join('')}</head><body class="design-client"><div id="root" style="padding:16px;max-width:900px;margin:auto"><h2 style="margin:0 0 12px;font-size:23px">Le Cœur</h2><p style="color:#edbb8e;font-size:11px">1 · CHOISIS 3 ENTITÉS DISPONIBLES</p><div class="design-exp-layout"><div class="design-exp-settings"><div id="roster" class="exq-roster"></div></div></div></div><script src="/vendor/react.production.min.js"></script><script src="/vendor/react-dom.production.min.js"></script><script src="/data.js"></script><script src="/i18n.js"></script><script src="/expeditions-ui.js"></script><script src="/fixture-expedition-card.js"></script></body></html>`;
function script() {
 const e=read('build/expeditions.js'),i=read('build/interface.js');
 return `const D=window.FA_DATA,I18N=window.FA_I18N,XU=window.FA_EXPEDITIONS_UI;
 ${slice(i,'const CUTOUT =','// BEGIN COMBAT SOLES')}
 window.NewInterface={entityArt,entityCardArt};
 window.rarityLabel=r=>I18N.t(r);
 ${slice(e,'function typeMeta(','function fmtClock(')}
 const roster=[
 ['Ledger','LEDGER','LEDGER','A','Epic',55],['Network #132','NETWORK','NETWORK','B','Common',34],['Block #001','BLOCK','BLOCK','A','Epic',55],
 ['Genesis #699','GENESIS','Genesis','B','Epic',41],['Miner #512','MINING','Miner','B','Common',12],['Block #930','BLOCK','BLOCK','A','Common',13],
 ['Network #883','NETWORK','NETWORK','S','Legendary',13],['Block #634','BLOCK','BLOCK','C','Rare',5],['Ledger #936','LEDGER','LEDGER','B','Common',5]
 ].map(([name,type,image_key,rank,rarity,level],id)=>({name,type,image_key,rank,rarity,level,id}));
 const root=ReactDOM.createRoot(document.querySelector('#roster'));
 window.renderRoster=(lang='FR',chosen=3)=>{I18N.setLang(lang);root.render(React.createElement(React.Fragment,null,...roster.map((b,i)=>React.createElement(ExpeditionRosterCard,{key:b.id,b,isTired:i===7,isBusy:i===7,selected:i===chosen,activeTeam:i===4,loopReserved:i===1||i===2,loopPaused:i===2,citadelle:false,ready3:false,toggle:()=>{window.clicks=(window.clicks||0)+1;}}))));};
 window.renderRoster();`;
}
function measure() {
 return [...document.querySelectorAll('.exq-beast')].map(card=>{
 const rank=card.querySelector('.exq-rank'),art=card.querySelector('.exq-beastart'),img=art.querySelector('img'),label=rank.querySelector('.exq-rank-label'),rarity=card.querySelector('.exq-rarity'),r=rank.getBoundingClientRect(),a=art.getBoundingClientRect(),c=card.getBoundingClientRect();
 return {rank:rank.textContent,rarity:rarity.textContent,position:getComputedStyle(rank).position,rankTop:r.top,rankBottom:r.bottom,artTop:a.top,artHeight:a.height,artWidth:a.width,inside:r.left>=c.left-1&&r.right<=c.right+1&&r.top>=c.top-1&&r.bottom<=c.bottom+1,visibleLabel:label.scrollWidth<=label.clientWidth+1,labelSize:parseFloat(getComputedStyle(label).fontSize),rankHeight:r.height,imgWidth:img.getBoundingClientRect().width,imgHeight:img.getBoundingClientRect().height,levelClear:card.querySelector(".exq-lvl").getBoundingClientRect().top>=img.getBoundingClientRect().bottom-1,columns:getComputedStyle(card.parentElement).gridTemplateColumns.split(" ").length,imgLoaded:img.complete&&img.naturalWidth>0,fit:getComputedStyle(img).objectFit,selected:card.getAttribute('aria-pressed'),disabled:card.disabled,reserved:card.querySelector(".exq-loop-reserved")?.textContent||null,reservedBelow:!card.querySelector(".exq-loop-reserved")||card.querySelector(".exq-loop-reserved").getBoundingClientRect().top>=rarity.getBoundingClientRect().bottom-.5};
 });
}
module.exports={html,script,measure};