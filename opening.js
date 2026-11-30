(function(){
 'use strict';
 // The original opening runs in its own document, then hands over to this UI.
 // Its styles, audio and React lifecycle stay isolated from the new interface.
 let active=null;
 window.DesignOpening={
  start({lang='FR',reducedMotion=false,onDone=()=>{}}={}){
   active?.();
   const language=['FR','EN','ZH'].includes(lang)?lang:'FR';
   const labels={FR:['Démarrage de Fractal Arena','Le démarrage ne répond pas.','Réessayer','Ouvrir l’interface'],EN:['Fractal Arena opening','The opening is not responding.','Try again','Open the interface'],ZH:['Fractal Arena 开场','开场暂时无法响应。','重试','打开界面']}[language];
   const host=document.createElement('dialog');host.id='game-opening';host.setAttribute('aria-label',labels[0]);
   const frame=document.createElement('iframe');frame.title=labels[0];frame.id='opening-frame';
   frame.src='opening.html?'+new URLSearchParams({atelier:'1',intro:'awakening',lang:language,...(reducedMotion?{reduced:'1'}:{})});
   const fallback=document.createElement('div');fallback.className='opening-failure';fallback.hidden=true;
   const message=document.createElement('p');message.textContent=labels[1];
   const retry=document.createElement('button');retry.className='button';retry.textContent=labels[2];
   const proceed=document.createElement('button');proceed.className='button button-primary';proceed.textContent=labels[3];
   fallback.append(message,retry,proceed);host.append(frame,fallback);
   let disposed=false;
   const timer=setTimeout(()=>{fallback.hidden=false;},90000);
   const cleanup=()=>{
    if(disposed)return;disposed=true;clearTimeout(timer);
    window.removeEventListener('message',receive);
    window.removeEventListener('pagehide',cleanup);
    frame.contentWindow?.postMessage({type:'fa:opening-dispose'},location.origin);
    host.close();host.remove();document.body.classList.remove('opening-active');
    if(active===cleanup)active=null;
   };
   const finish=()=>{cleanup();onDone();};
   function receive(event){
    if(disposed||event.origin!==location.origin||event.source!==frame.contentWindow)return;
    if(event.data?.type==='fa:opening-complete')finish();
    if(event.data?.type==='fa:opening-ready'){clearTimeout(timer);host.dataset.ready='true';fallback.hidden=true;}
    if(event.data?.type==='fa:opening-error'){clearTimeout(timer);fallback.hidden=false;}
   }
   retry.addEventListener('click',()=>{cleanup();window.DesignOpening.start({lang:language,reducedMotion,onDone});});
   proceed.addEventListener('click',finish);
   host.addEventListener('cancel',event=>event.preventDefault());
   window.addEventListener('message',receive);window.addEventListener('pagehide',cleanup);
   document.body.append(host);document.body.classList.add('opening-active');host.showModal();frame.focus();active=cleanup;
   return cleanup;
  }
 };
})();
