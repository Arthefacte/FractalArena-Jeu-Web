'use strict';
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'../..');
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const slice=(code,a,b)=>{const s=code.indexOf(a),e=code.indexOf(b,s);if(s<0||e<=s)throw Error('Missing fixture component');return code.slice(s,e)};
function html(fallback=false){return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'self';script-src 'self';style-src 'self' 'unsafe-inline';img-src 'self' data:;font-src 'self';connect-src 'none'"><title>FA Motion and NumberFlow</title>${[...read('index.html').matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(m=>'<link rel="stylesheet" href="/'+m[1]+'">').join('')}<link rel="stylesheet" href="/ui-motion-numberflow.css"></head><body class="design-client"><div id="root" style="padding:12px;max-width:760px;margin:auto"></div><script src="/vendor/react.production.min.js"></script><script src="/vendor/react-dom.production.min.js"></script>${fallback?'':'<script src="/vendor/fa-ui-motion.min.js"></script><script src="/vendor/fa-ui-numberflow.min.js"></script>'}<script src="/data.js"></script><script src="/i18n.js"></script><script src="/fixture-ui-motion-numberflow.js"></script></body></html>`;}
function script(){
 const b=read('build/buyback.js'),c=read('build/components.js'),f=read('build/fosse.js');
 return `const {useEffect}=React; const D=window.FA_DATA,I18N=window.FA_I18N; const cx=(...a)=>a.filter(Boolean).join(" "); const DEX_URL="#test";
 ${slice(c,'function TicketIcon(','function TicketInventory(')}
 ${slice(c,'function Modal(','function SectionHead(')}
 ${slice(f,'function PitReport(','function Fosse(')}
 ${slice(b,'function PanneauRachats(','function PanneauPaiements(')}
 const root=ReactDOM.createRoot(document.querySelector('#root')),e=React.createElement;
 const initial={lang:"FR",session:{wins:62,losses:38},totalFights:100,loopSilverToday:20,loopGoldToday:10,ticketsSilver:30,ticketsGold:12};
 const rows=[14.92,14.95,14,13.74,9.76,7.47].map((fb,i)=>({id:i,ts:1796083200-i*86400,fa:50000,fb}));
 function Fixture(){const [g,setG]=React.useState(initial),[show,setShow]=React.useState(false);
   window.fixture={set:(w,l)=>setG(v=>({...v,session:{wins:w,losses:l},totalFights:w+l})),open:()=>setShow(true),close:()=>setShow(false),locale:l=>{I18N.setLang(l);setG(v=>({...v,lang:l}));}};
   return e(React.Fragment,null,e("aside",{className:"play-command-column pit-console"},e(PitReport,{g})),e("button",{id:"open-proof",className:"btn",onClick:()=>setShow(true)},"Ouvrir"),show?e(PanneauRachats,{dex:{buyback_totals:{fa:1815000,fb:237.35,count:36},buybacks:rows},onClose:()=>setShow(false)}):null);}
 root.render(e(Fixture));`;
}
module.exports={html,script};