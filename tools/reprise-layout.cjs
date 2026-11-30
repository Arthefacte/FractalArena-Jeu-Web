const fs=require('fs'),{parser,traverse}=require('@babel/standalone').packages;
function source(file){const s=fs.readFileSync(file,'utf8'),ast=parser.parse(s,{sourceType:'script',plugins:['jsx']});return {s,ast,changes:[]};}
function fn(x,name){let result;traverse.default(x.ast,{FunctionDeclaration(p){if(p.node.id?.name===name)result=p.node;}});if(!result)throw Error(name);return result;}
function ret(f){return f.body.body.find(n=>n.type==='ReturnStatement'&&n.argument?.type==='JSXElement')?.argument;}
function replace(x,node,text){x.changes.push([node.start,node.end,text]);}
function save(x,file){for(const [a,b,t] of x.changes.sort((a,b)=>b[0]-a[0]))x.s=x.s.slice(0,a)+t+x.s.slice(b);parser.parse(x.s,{sourceType:'script',plugins:['jsx']});fs.writeFileSync(file,x.s);}
function raw(x,n){return x.s.slice(n.start,n.end);}
function kids(n){return n.children.filter(n=>n.type==='JSXElement'||(n.type==='JSXExpressionContainer'&&n.expression.type!=='JSXEmptyExpression'));}
function name(n){return n.openingElement?.name?.name;}
function cls(n){return n.openingElement?.attributes.find(a=>a.name?.name==='className')?.value?.value;}
// Le rendu du prototype reçoit les réponses serveur existantes.
let x=source('quests.jsx');replace(x,ret(fn(x,'Quests')),`<window.DesignQuests {...{st,disc,showDisc,etapeCrypto,finish,setFinish,loadDisc,claiming,claimingDisc,onClaim,onClaimDisc,reset,resetW}}/>`);save(x,'quests.jsx');
x=source('screens.jsx');replace(x,ret(fn(x,'BoostsPane')),`<window.DesignBoosts {...{items,buy,arm,buyingKey,togglingKey}}/>`);save(x,'screens.jsx');
// En-têtes désormais portés par DesignFrame. Les titres de sous-sections restent.
for(const [file,names] of Object.entries({'screens.jsx':['Boutique','Wallet','Perso','Options'],'market.jsx':['Market'],'leaderboard.jsx':['Leaderboard'],'tour.jsx':['Tour']})){
 x=source(file);for(const id of names){const root=ret(fn(x,id));if(!root)continue;for(const n of kids(root))if(name(n)==='SectionHead')replace(x,n,'');}save(x,file);
}
// Personnalisation : identité à gauche, commandes réelles à droite.
x=source('screens.jsx');let root=ret(fn(x,'Perso'));replace(x,root,`<div className="account-profile-layout"><window.DesignIdentity/><section className="card account-personalize">${root.children.map(n=>raw(x,n)).join('')}</section></div>`);save(x,'screens.jsx');
// Le classement garde le polling, la LP et la détection des lignes mises à jour.
x=source('leaderboard.jsx');root=ret(fn(x,'Leaderboard'));let children=kids(root);const content=children.filter(n=>!(cls(n)==='lb-tabs'||raw(x,n).startsWith('{section !== "lp" && (\r\n        <div className="lb-tabs"')));
const navigation=`<aside className="account-ranking-nav">{Object.entries(SECTIONS).flatMap(([sectionId,boards])=>boards.map(([id,key])=><button key={id} className={'account-ranking-category '+(board===id?'active':'')} aria-pressed={board===id} onClick={()=>{setSection(sectionId);setBoard(id);}}>{I18N.t(key)}</button>))}<div className="card account-my-rank"><div className="stat"><span>{I18N.t('LB_PREVIEW_PERSONAL_RANK')}</span><strong>{st.you?.rank??'—'}</strong></div></div></aside>`;
// Repérer explicitement l'expression des sous-onglets, sans dépendre des fins de ligne.
replace(x,root,`<div className="account-ranking-layout">${navigation}<section className="card account-ranking-table"><h2>{I18N.t(Object.values(SECTIONS).flat().find(([id])=>id===board)?.[1]||'LB_TITLE')}</h2>${content.filter(n=>!raw(x,n).includes('SECTIONS[section].map')).map(n=>raw(x,n)).join('\n')}</section></div>`);save(x,'leaderboard.jsx');
// Marché : transactions au-dessus, catalogue et fiche 3D au-dessous.
x=source('market.jsx');root=ret(fn(x,'Market'));replace(x,root,`<div className="account-market"><section className="card account-offers">${root.children.map(n=>raw(x,n)).join('')}</section><window.DesignModels kind={kind}/></div>`);save(x,'market.jsx');
// Paramètres : grille lisible du projet Design, mêmes réglages et garde de récupération.
x=source('screens.jsx');root=ret(fn(x,'Options'));let body=raw(x,root).replace('<div className="container">','<div className="account-settings-grid design-settings">');replace(x,root,body);save(x,'screens.jsx');
// Chargement avant le montage React.
let s=fs.readFileSync('index.html','utf8');s=s.replace('<script src="build/app.js?v=441">','<script src="build/design-progress.js?v=441"></script>\n  <script src="build/app.js?v=441">');fs.writeFileSync('index.html',s);
console.log('Compositions quêtes, boutique, personnalisation, classement, marché et paramètres reprises.');
