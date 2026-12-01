(function(){
 'use strict';
 // Navigation pleine page vers opening.html — plus d'iframe, de dialog ni de postMessage.
 let active=null;
 window.DesignOpening={
  start({lang='FR',reducedMotion=false,onDone=()=>{}}={}){
   active?.();
   const L=['FR','EN','ZH'].includes(lang)?lang:'FR';
   // Si déjà ouvert ou motion réduite : on passe direct au jeu.
   if(new URLSearchParams(location.search).get('ouvert')==='1'||reducedMotion){onDone();return()=>{};}
   // Navigation pleine page vers l'intro.
   let done=false;
   const go=()=>{
    if(done)return;
    const params=new URLSearchParams({atelier:'1',intro:'awakening',lang:L,v:(window.FA_ASSET_V||'579')});
    window.FA_REFERRAL?.withLaunchReferral(params, location.search);
    location.replace('opening.html?'+params);
    // If navigation stalls, keep the direct route to the game usable.
    setTimeout(()=>{if(!done){onDone();done=true;}},20000);
   };
   if(window.FA_PAGE_LOAD) window.FA_PAGE_LOAD.then(go);
   else go();
   return()=>{done=true;};
  }
 };
})();
