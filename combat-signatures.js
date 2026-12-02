/* Visual signatures only: no rolls, turn changes, health writes, or resimulation. */
(function(root){
 const NAMES={
  miner:['Forage profond','Deep Drill','深层钻探'],
  hashbyte:['Paquet fantôme','Ghost Packet','影子数据包'],
  ledger:['Contre-écriture','Counter-Entry','反向记录'],
  block:['Bloc scellé','Sealed Block','封印方块'],
  network:['Relais prioritaire','Priority Relay','优先中继'],
  genesis:['Point de restauration','Restore Point','还原点']
 };
 const COLORS={miner:'#ffa853',hashbyte:'#51dfff',ledger:'#d9a1ff',block:'#7ff7e3',network:'#8fc5ff',genesis:'#ffd387'};
 // Image-space landmarks read from the actual displayed 650px WebP rank cutouts.
 const LANDMARKS={
  miner:{C:[.722,.703],B:[.735,.745],A:[.706,.750],S:[.703,.759],base:[.721,.746]},
  genesis:{C:[.282,.158],B:[.284,.154],A:[.300,.170],S:[.296,.162],base:[.326,.148]}
 };
 function artAnchor(kind,src,side){
  const landmarks=LANDMARKS[kind];
  if(!landmarks||typeof src!=='string')return null;
  const path=src.split(/[?#]/)[0];
  const rank=new RegExp('/'+kind+'-([CBAS])\\.webp$','i').exec(path)?.[1]?.toUpperCase();
  const point=rank?landmarks[rank]:new RegExp('/'+kind+'\\.webp$','i').test(path)?landmarks.base:null;
  if(!point)return null; // No guessed forearm or palm for hybrid art.
  const mirrored=side==='p1';
  return {x:mirrored?1-point[0]:point[0],y:point[1],boreDirection:mirrored?1:-1};
 }
 const DURATIONS={miner:760,hashbyte:820,ledger:620,block:700,network:1280,genesis:860};
 const LANGS=['FR','EN','ZH'];
 const NS='http://www.w3.org/2000/svg';
 const language=()=>Math.max(0,LANGS.indexOf(root.I18N?.getLang?.()));
 const isSignature=ev=>(ev?.t==='signature'||ev?.type==='signature')&&Object.hasOwn(NAMES,ev.signature);
 function name(ev){
  if(!isSignature(ev))return '';
  const cardType=ev.signature==='miner'?'MINING':ev.signature==='hashbyte'?'HASH':ev.signature.toUpperCase();
  const key='ENTITY_SIGNATURE_'+cardType+'_NAME';
  const translated=root.I18N?.t?.(key);
  return translated&&translated!==key?translated:NAMES[ev.signature][language()];
 }
 const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
 const mix=(a,b,t)=>a+(b-a)*t;
 const ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v);};
 const pulse=(p,a,b,c,d)=>ease((p-a)/(b-a))*(1-ease((p-c)/(d-c)));
 function element(doc,tag,attrs,parent){
  const node=doc.createElementNS(NS,tag);
  for(const [k,v] of Object.entries(attrs)) node.setAttribute(k,v);
  parent.appendChild(node);
  return node;
 }
 function position(slot,board){
  const art=slot?.querySelector?.('.ni-fighter-art')||slot;
  const r=art?.getBoundingClientRect?.();
  if(!r?.width||!r.height)return null;
  const x=r.left-board.left, y=r.top-board.top;
  const contact=slot.closest?.('.ni-fighter')?.querySelector('.ni-contact')?.getBoundingClientRect();
  const foot=contact?.height?contact.top-board.top+contact.height*.5:y+r.height*.88;
  return {x:x+r.width*.5,y:y+r.height*.46,foot,diag:Math.min(r.width,r.height),left:x,top:y,w:r.width,h:r.height,art};
 }
 function slot(refs,side,idx){
  return Number.isInteger(idx)&&idx>=0&&idx<3&&['p1','p2'].includes(side)?refs[side]?.[idx]:null;
 }
 function coords(points){return points.map(q=>q.map(v=>v.toFixed(1)).join(',')).join(' ');}
 function arm(doc,svg,anchor,target,kind,ev,refs,board){
  const w=board.width, d=clamp(Math.min(anchor.diag,target.diag)*.265,15,68);
  const x=target.x,y=target.y, ax=anchor.x, ay=anchor.y;
  const line=(parent,points,attrs={})=>element(doc,'polyline',{points:coords(points),fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round',...attrs},parent);
  const circle=(parent,cx,cy,rx,ry,attrs={})=>element(doc,'ellipse',{cx,cy,rx,ry,fill:'none',stroke:'currentColor',...attrs},parent);
  const shape=(parent,points,attrs={})=>element(doc,'polygon',{points:coords(points),fill:'currentColor','fill-opacity':'.11',stroke:'currentColor','stroke-width':'1.8',...attrs},parent);
  const g=element(doc,'g',{class:'sig-glow'},svg);
  const show=(node,opacity)=>node.setAttribute('opacity',clamp(opacity,0,1).toFixed(3));
  if(kind==='miner'){
   // Power traces the existing drill tip's down-left bore line (mirrored by the P1 artwork),
   // reaches the ground first, then the fracture spreads in the floor plane.
   const pose=artAnchor('miner',anchor.art?.currentSrc||anchor.art?.src,ev.side);
   const tip=pose?[anchor.left+anchor.w*pose.x,anchor.top+anchor.h*pose.y]:null;
   const gy=anchor.foot, gx=tip?tip[0]+(gy-tip[1])*.69*pose.boreDirection:ax;
   const drill=tip?line(g,[tip,[gx,gy]],{'stroke-width':'3.0',pathLength:'1','stroke-dasharray':'1','stroke-dashoffset':'1'}):null;
   const touch=circle(g,gx,gy,17,5,{'stroke-width':'2.2'});
   const crack=line(g,Array.from({length:11},(_,i)=>[mix(gx,x,i/10)+(i%2?d*.10:-d*.07),mix(gy,target.foot,i/10)+(i%2?6:-4)]),{'stroke-width':'2.4',pathLength:'1','stroke-dasharray':'1','stroke-dashoffset':'1'});
   const mark=circle(g,x,y,d*.52,d*.52,{'stroke-width':'1.7','stroke-dasharray':'3 4'});
   return p=>{const drop=ease(p/.34);if(drill){drill.setAttribute('stroke-dashoffset',1-drop);show(drill,pulse(p,0,.16,.48,.68));}show(touch,pulse(p,.32,.4,.65,.90));crack.setAttribute('stroke-dashoffset',1-ease((p-.38)/.32));show(crack,pulse(p,.36,.44,.77,.99));show(mark,pulse(p,.65,.77,.90,1));};
  }
  if(kind==='hashbyte'){
   const ghost=element(doc,'g',{},g);
   const streakLayer=element(doc,'g',{transform:x<ax?'scale(-1 1)':'scale(1 1)'},ghost);
   const img=anchor.art?.currentSrc||anchor.art?.src;
   if(img)element(doc,'image',{href:img,x:-anchor.w*.5,y:-anchor.h*.46,width:anchor.w,height:anchor.h},ghost);
   Array.from({length:8},(_,j)=>line(streakLayer,[[-d*(1.55+j*.12),-d*.7+j*d*.19],[-d*.1,-d*.56+j*d*.17]],{'stroke-width':j%3===0?2.5:1.1,'stroke-opacity':.77-j*.073}));
   const flash=Array.from({length:7},(_,j)=>line(g,[[x-d*.75,y+j*d*.18],[x+d*.62,y+(j-2.8)*d*.08]],{'stroke-width':'1.5'}));
   const hit=circle(g,x,y,d*.46,d*.32,{'stroke-width':'2'});
   return p=>{
    const over=x+(x>=ax?1:-1)*d*.75;
    const pass=ease(p/.44),back=ease((p-.44)/.28);
    const fx=p<.44?mix(ax,over,pass):mix(over,x,back);
    const fy=p<.44?mix(ay,y-d*.7,pass)-Math.sin(Math.PI*pass)*d*.6:mix(y-d*.7,y,back);
    ghost.setAttribute('transform','translate('+fx+' '+fy+')');show(ghost,pulse(p,.01,.15,.68,.85));
    show(hit,pulse(p,.67,.73,.81,.95));flash.forEach((v,j)=>show(v,pulse(p,.68+j*.007,.76,.83,.98)));
   };
  }
  if(kind==='ledger'){
   // A narrow reading plane travels over the marked fighter, not a projectile or a wide screen effect.
   const scan=element(doc,'g',{},g);
   shape(scan,[[x-d*.62,y-5],[x+d*.55,y-9],[x+d*.67,y+1],[x-d*.51,y+5]],{'fill-opacity':'.2','stroke-width':'1.4'});
   line(scan,[[x-d*.55,y-9],[x-d*.55,y+8]],{'stroke-width':'1.5'});
   line(scan,[[x+d*.56,y-13],[x+d*.56,y+3]],{'stroke-width':'1.5'});
   return p=>{scan.setAttribute('transform','translate(0 '+mix(-d*.57,d*.55,ease((p-.10)/.74))+')');show(scan,pulse(p,0,.17,.80,1));};
  }
  if(kind==='block'){
   const incoming=position(slot(refs,ev.incomingSide,ev.incomingIndex),board);
   const sourceX=incoming?.x??(ev.tside==='p1'?w*.86:w*.14), sourceY=incoming?.y??y;
   const bx=mix(x,sourceX,.30), by=mix(y,sourceY,.30);
   const wall=element(doc,'g',{},g);
   shape(wall,[[bx,by-d*1.35],[bx+d*.50,by-d*.96],[bx+d*.44,by+d*.76],[bx,by+d*1.22],[bx-d*.48,by+d*.78],[bx-d*.53,by-d*.88]],{'fill-opacity':'.24','stroke-width':'2.4'});
   for(let j=-2;j<=2;j++) {
    const yy=by+j*d*.31;
    shape(wall,[[bx,yy-d*.16],[bx+d*.24,yy],[bx,yy+d*.16],[bx-d*.24,yy]],{'fill-opacity':'.055','stroke-width':'.9'});
   }
   const rebound=line(g,[[bx,by],[mix(bx,ax,.45),mix(by,ay,.5)-d*.2],[ax,ay]],{'stroke-width':'2.2','stroke-dasharray':'4 4'});
   return p=>{show(wall,pulse(p,.02,.22,.82,.99));show(rebound,pulse(p,.34,.49,.79,1));};
  }
  if(kind==='network'){
   const beam=line(g,[[ax,ay],[mix(ax,x,.5),Math.max(5,Math.min(ay,y)-d*.38)],[x,y]],{'stroke-width':'1.2','stroke-dasharray':'4 4'});
   const focus=circle(g,x,target.foot,d,d*.20,{'stroke-width':'2'});
   return p=>{show(beam,pulse(p,.02,.2,.65,.92));show(focus,pulse(p,.44,.55,.89,1));};
  }
  // Genesis: a ground-level gold seal emits rust voxels upward, never a scan.
  const floor=target.foot;
  const palm=artAnchor('genesis',anchor.art?.currentSrc||anchor.art?.src,ev.side);
  const px=palm?anchor.left+anchor.w*palm.x:0,py=palm?anchor.top+anchor.h*palm.y:0;
  const cubes=palm?Array.from({length:3},(_,j)=>{
   const q=d*(j? .13:.18);
   return shape(g,[[px-q,py],[px,py-q*.60],[px+q,py],[px,py+q*.68]],{'fill-opacity':'.45','stroke-width':'1.35'});
  }):[];
  const seal=element(doc,'g',{},g);
  for(const m of [.82,1,1.25])circle(seal,x,floor,d*m,d*m*.32,{'stroke-width':m===1?'2.2':'1','stroke-dasharray':m===.82?'2 3':'none'});
  shape(seal,[[x-d,floor],[x,floor-d*.34],[x+d,floor],[x,floor+d*.34]],{'fill-opacity':'.08'});
  const voxels=Array.from({length:w<500?10:17},(_,j)=>{
   const xx=x+d*.8*Math.sin(j*2.39), yy=floor+d*.17*Math.cos(j*2.39);
   return element(doc,'rect',{x:xx,y:yy,width:2+j%4,height:2+j%4,fill:['#ac6042','#da8b56','#ffd387'][j%3]},g);
  });
  return p=>{cubes.forEach((v,j)=>{const a=ease((p-.025-j*.045)/.32);v.setAttribute('transform','translate('+(j===0?0:(j===1?-1:1)*d*.46*a)+' '+(-a*d*(j===0?.85:.57))+')');show(v,pulse(p,.02+j*.045,.19+j*.045,.39,.60));});show(seal,pulse(p,.10,.34,.75,1));voxels.forEach((v,j)=>{const a=ease((p-.18-j*.016)/.48);v.setAttribute('transform','translate('+a*d*.32*Math.sin(j*1.71)+' '+(-a*d*(.75+j%4*.37))+')');show(v,pulse(p,.12+j*.017,.31+j*.017,.68,.98));});};
 }
 function orderNode(doc,parent,ev){
  if(!Array.isArray(ev.orderBefore)||!Array.isArray(ev.orderAfter))return null;
  const panel=doc.createElement('div');panel.className='fa-signature-order';parent.appendChild(panel);
  const heading=doc.createElement('b');heading.textContent=['Ordre du tour','Turn order','行动顺序'][language()];panel.appendChild(heading);
  const captions=[['Avant','Before','之前'],['Après','After','之后']];
  return [ev.orderBefore,ev.orderAfter].map((order,i)=>{
   const row=doc.createElement('div'); const caption=doc.createElement('b');
   caption.textContent=captions[i][language()]+': ';row.appendChild(caption);
   const applies=x=>x?.side===ev.tside&&x?.idx===ev.tidx;
   const shown=order.filter(x=>typeof x?.name==='string');
   shown.slice(0,6).forEach((item,j)=>{
    if(j)row.appendChild(doc.createTextNode(' › '));
    const label=doc.createElement('span');label.textContent=item.name;
    if(applies(item))label.className='sig-next';
    row.appendChild(label);
   });
   panel.appendChild(row);return row;
  });
 }
 function start(board,ev,refs,speed=1,clock){
  if(!isSignature(ev))return 0;
  const duration=(DURATIONS[ev.signature]||700)/(Math.max(.25,Number(speed)||1));
  if(!board||!clock)return 0;
  const doc=board.ownerDocument;const rect=board.getBoundingClientRect();
  if(!rect.width||!rect.height)return 0;
  const reduced=!!root.matchMedia?.('(prefers-reduced-motion: reduce)').matches||doc.documentElement.dataset.reducedMotion==='true';
  const displayMs=reduced?Math.min(duration,ev.signature==='network'?950:480):duration;
  const overlay=doc.createElement('div');overlay.className='fa-signature';
  overlay.style.setProperty('--signature-color',COLORS[ev.signature]);overlay.setAttribute('aria-hidden','true');
  const label=doc.createElement('strong');label.className='fa-signature-title';label.textContent=name(ev);
  if(ev.signature==='genesis'){
   const caption=doc.createElement('small');
   caption.textContent=(ev.status==='target_mark'?['Balise dissipée','Mark cleared','标记已消除']:['Malus dissipé','Debuff cleared','减益已消除'])[language()];
   label.appendChild(caption);
  }
  overlay.appendChild(label);board.appendChild(overlay);
  const a=position(slot(refs,ev.side,ev.idx),rect),t=position(slot(refs,ev.tside,ev.tidx),rect);
  const rows=ev.signature==='network'?orderNode(doc,overlay,ev):null;
  const svg=!reduced&&a?element(doc,'svg',{viewBox:'0 0 '+rect.width+' '+rect.height,preserveAspectRatio:'none','aria-hidden':'true'},overlay):null;
  const paint=svg?arm(doc,svg,a,t||a,ev.signature,ev,refs,rect):null;
  let ms=0;
  const effect={
   done:false,
   step(seconds){
    if(effect.done)return;
    ms+=Math.max(0,seconds)*1000;
    const p=Math.min(1,ms/displayMs);
    if(p>=1){effect.cancel();return;}
    paint?.(p);
    if(rows&&!reduced){rows[0].style.opacity=p<.38?'1':'.48';rows[1].style.visibility=p<.38?'hidden':'visible';}
   },
   cancel(){if(!effect.done){effect.done=true;overlay.remove();}}
  };
  effect.step(0);clock.add(effect);
  // The actual redirected hit starts while the barrier is still on the field.
  return ev.signature==='block'&&!reduced?displayMs*.68:displayMs;
 }
 const api={isSignature,name,start,artAnchor};
 if(typeof module==='object')module.exports=api;
 else root.FA_SIGNATURES=api;
})(typeof window==='object'?window:globalThis);
