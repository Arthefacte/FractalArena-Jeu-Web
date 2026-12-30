'use strict';
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'../..');
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const slice=(code,a,b)=>{const s=code.indexOf(a),e=code.indexOf(b,s);if(s<0||e<=s)throw Error('Missing fixture component');return code.slice(s,e)};
const html=()=>`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'self';script-src 'self';style-src 'self' 'unsafe-inline';img-src 'self' data:;font-src 'self';connect-src 'none'"><title>FA Buyback proof</title>${[...read('index.html').matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(m=>'<link rel="stylesheet" href="/'+m[1]+'">').join('')}</head><body class="design-client"><div id="root"></div><script src="/vendor/react.production.min.js"></script><script src="/vendor/react-dom.production.min.js"></script><script src="/data.js"></script><script src="/i18n.js"></script><script src="/buyback-fixture.js"></script></body></html>`;
function script() {
 const b=read('build/buyback.js'),c=read('build/components.js');
 return `const {useEffect}=React; const cx=(...args)=>args.filter(Boolean).join(" "); const DEX_URL="https://inswap.net/swap?t0=FractalArena&t1=sFB___000";
 ${slice(c,'function Modal(','function SectionHead(')}
 ${slice(b,'function PanneauRachats(','function PanneauPaiements(')}
 const root=ReactDOM.createRoot(document.querySelector('#root'));
 const rows=[14.92,14.95,14,13.74,9.76,7.47,6.40,6.27,6,6.78,6.70,6.55].map((fb,i)=>({id:i,ts:1796083200-i*86400,fa:50000,fb}));
 window.renderProof=(lang="FR",empty=false,partial=false)=>{window.FA_I18N.setLang(lang);root.render(React.createElement(PanneauRachats,{dex:empty?{buyback_totals:null,buybacks:[]}:{buyback_totals:{fa:partial?2550000:1815000,fb:partial?510:237.35,count:partial?51:36},buybacks:partial?Array.from({length:50},(_,i)=>({id:i,ts:1796083200-i*86400,fa:50000,fb:10})):rows,truncated:partial},onClose:()=>root.render(null)}));};window.renderProof(new URLSearchParams(location.search).get("lang")||"FR");`;
}
module.exports={html,script};