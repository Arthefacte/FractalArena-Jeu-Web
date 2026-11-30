// Adapter for the supplied Combat-25D visual study. Never computes damage.
import { attacks, extraEffect } from './combat-effects.js?v=367';
export function playAttack({ arena, attacker, target, name, right, speed = 1, onImpact = () => {}, externalClock = false, support = false, reducedMotion }) {
  const cfg = attacks[name] || attacks.Block;
  const canvas = document.createElement('canvas');
  canvas.className = 'duel-fx'; arena.append(canvas);
  const ctx = canvas.getContext('2d');
  const reduced = reducedMotion ?? matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf = 0, elapsed = 0, last = 0, hit = false, done = false, resolve;
  const promise = new Promise(r => { resolve = r; });
  const smooth = (a,b,t) => { const p=Math.max(0,Math.min(1,(t-a)/(b-a))); return p*p*(3-2*p); };
  function finish(cancelled = false) {
    if (done) return; done = true; cancelAnimationFrame(raf);
    attacker.style.transform = ''; target.style.transform = '';
    canvas.remove(); document.removeEventListener('visibilitychange', visibility); resolve(!cancelled);
  }
  function visibility() { last=0; if(document.hidden) cancelAnimationFrame(raf); else if(!done&&!externalClock) raf=requestAnimationFrame(frame); }
  function line(a,b,p,color,width) { ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(a.x+(b.x-a.x)*p,a.y+(b.y-a.y)*p);ctx.stroke(); }
  function cube(x,y,s,rot,alpha) { ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.globalAlpha=alpha;ctx.fillStyle='#567b86';ctx.strokeStyle='#9eeefa';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,-s);ctx.lineTo(s,-s*.4);ctx.lineTo(s,s*.6);ctx.lineTo(0,s);ctx.lineTo(-s,s*.4);ctx.lineTo(-s,-s*.6);ctx.closePath();ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(-s,-s*.6);ctx.lineTo(0,0);ctx.lineTo(s,-s*.4);ctx.moveTo(0,0);ctx.lineTo(0,s);ctx.stroke();ctx.restore(); }
  function frame(now) {
    const dt=(now-(last||now))/1000; last=now;
    step(dt);
    if(!done)raf=requestAnimationFrame(frame);
  }
  function step(dt) {
    if(done) return;
    if(!arena.isConnected) { finish(true); return; }
    // Visible elapsed time: a slow render must not lengthen every attack.
    // visibility() resets the clock so hidden time never advances an impact.
    elapsed += Math.max(0,dt) * Math.max(.25,Math.min(typeof speed==='function'?speed():speed,4));
    const t=elapsed*1.95/cfg.duration, dir=right?-1:1;
    const wind=smooth(0,.42,t)*(1-smooth(.42,.64,t));
    const thrust=smooth(.55,.86,t)*(1-smooth(1.04,1.65,t));
    const knock=smooth(.88,.95,t)*(1-smooth(1.07,1.6,t));
    const size=attacker.clientWidth;
    const x=(-.025*wind+cfg.travel*thrust)*size*dir;
    if(!reduced) {
      const shake=name==='Miner'&&t<.78?Math.sin(t*95)*1.2*wind:0;
      attacker.style.transform=`translate(${x+shake}px,${name==='LEDGER'?-12*thrust:wind*5}px) rotate(${dir*(-2*wind+2.5*thrust)}deg)`;
      if(!support)target.style.transform=`translate(${dir*knock*size*.047}px,${-knock*5}px) rotate(${dir*knock*3}deg)`;
    }
    const a=arena.getBoundingClientRect(),b=attacker.getBoundingClientRect(),c=target.getBoundingClientRect();
    const dpr=Math.min(devicePixelRatio,2);
    if(canvas.width!==Math.round(a.width*dpr)||canvas.height!==Math.round(a.height*dpr)) {canvas.width=Math.round(a.width*dpr);canvas.height=Math.round(a.height*dpr);}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,a.width,a.height);
    const source={x:b.left-a.left+(right?1-cfg.origin[0]:cfg.origin[0])*b.width,y:b.top-a.top+cfg.origin[1]*b.height};
    const dest={x:c.left-a.left+(right?.65:.35)*c.width,y:c.top-a.top+.52*c.height};
    const scale=Math.min(1,size/350),color=cfg.color;
    if(!reduced) {
      extraEffect({ctx,name,t,source,target:dest,color,scale,line,cube});
      if(t>.57&&t<1.05&&(name==='Block'||name==='Miner')) {
        const p=smooth(.57,.88,t);ctx.save();ctx.globalAlpha=Math.min(1,(1.05-t)*6);
        line(source,dest,p,color+'55',20*scale);
        for(let k=0;k<9;k++){ const q=Math.max(0,p-k*.065),x=source.x+(dest.x-source.x)*q,y=source.y+(dest.y-source.y)*q;
          if(name==='Block')cube(x,y+Math.sin(k*2.1)*12*scale,(4+k%3*2)*scale,t*4+k,.75);
          else {ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(x,y,(4+q*5)*scale,(9+q*7)*scale,-.35,0,Math.PI*2);ctx.stroke();}
        }ctx.restore();
      }
    }
    if(t>=.88&&!hit){hit=true;onImpact();}
    if(t>=.88&&t<1.3){const p=(t-.88)/.42;ctx.save();ctx.globalAlpha=1-p;ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(dest.x,dest.y,(12+p*(reduced?12:65))*scale,0,Math.PI*2);ctx.stroke();ctx.restore();}
    if(t>=1.95)finish();
  }
  if(!ctx){onImpact();finish();return {promise,cancel:()=>{},step:()=>{},get done(){return true;}};}
  document.addEventListener('visibilitychange',visibility);
  if(!document.hidden&&!externalClock)raf=requestAnimationFrame(frame);
  return { promise, cancel:()=>finish(true), step, get done(){return done;} };
}
