// Adaptation visuelle uniquement. Les points de vie et les gains viennent du replay serveur.
(() => {
 let module,loading;const running=new Map();
 const load=()=>loading||(loading=import('./assets/25d/combat-player.js?v=441').then(m=>module=m).catch(()=>{loading=null;}));
 const stop=arena=>{running.get(arena)?.cancel();running.delete(arena);};
 window.FA_COMBAT_VISUALS={
  prepare:load,
  attack(arena,ev,attacker,target,speed=1,clock){
   if(!arena||!attacker||!target)return false;
   if(!module){load();return false;}
   stop(arena);
   const name=attacker.closest('[data-entity]')?.dataset.entity||ev.name;
   const effect=module.playAttack({arena,attacker,target,name,right:ev.side==='p2',speed,externalClock:!!clock,reducedMotion:matchMedia('(prefers-reduced-motion:reduce)').matches||document.documentElement.dataset.reducedMotion==='true'});
   if(clock)clock.add(effect);
   running.set(arena,effect);effect.promise.finally(()=>{if(running.get(arena)===effect)running.delete(arena);});return true;
  },stop
 };
 addEventListener('pagehide',()=>{for(const arena of running.keys())stop(arena);});
})();
