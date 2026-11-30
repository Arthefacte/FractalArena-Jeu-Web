/* Horloge de lecture : ne produit aucun événement de combat. */
(function(root){
 function createReplayClock(env={}){
  const raf=env.raf||requestAnimationFrame,caf=env.caf||cancelAnimationFrame;
  const doc=env.document||document;
  let task=null,frame=0,last=0,paused=false,rate=1,disposed=false;
  const effects=new Set();
  function wake(){if(!disposed&&!paused&&!doc.hidden&&!frame&&(task||effects.size))frame=raf(tick);}
  function advance(ms){if(disposed||paused||doc.hidden)return;const elapsed=Math.max(0,ms)*rate;
   for(const effect of effects){effect.step(elapsed/1000);if(effect.done)effects.delete(effect);}
   if(task){task.left-=elapsed;if(task.left<=0){const fn=task.fn;task=null;fn();}}
  }
  function tick(now){frame=0;advance(last?Math.max(0,now-last):0);last=now;wake();}
  function visibility(){last=0;if(doc.hidden&&frame){caf(frame);frame=0;}else wake();}
  doc.addEventListener('visibilitychange',visibility);
  const api={
   schedule(fn,ms){task={fn,left:Math.max(0,ms)};last=0;wake();return api;},
   cancel(){task=null;for(const effect of effects)effect.cancel();effects.clear();if(frame)caf(frame);frame=0;last=0;},
   add(effect){effects.add(effect);wake();},
   setPaused(v){paused=!!v;last=0;if(paused&&frame){caf(frame);frame=0;}else wake();},
   setRate(v){rate=Math.max(.25,Math.min(4,Number(v)||1));last=0;},
   dispose(){api.cancel();disposed=true;doc.removeEventListener('visibilitychange',visibility);},
   advance,get paused(){return paused;},get rate(){return rate;}
  };return api;
 }
 if(typeof module==='object')module.exports={createReplayClock};
 else root.FA_REPLAY={createReplayClock};
})(typeof window==='object'?window:globalThis);
