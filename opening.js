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
   location.replace('opening.html?'+new URLSearchParams({atelier:'1',intro:'awakening',lang:L,v:(window.FA_ASSET_V||'579')}));
   let done=false;
   // Sécurité : si la navigation ne se fait pas après 20 s, on affiche le jeu quand même.
   setTimeout(()=>{if(!done){onDone();done=true;}},20000);
   return()=>{done=true;};
  }
 };
})();
