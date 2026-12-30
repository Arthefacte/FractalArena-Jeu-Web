import {animate} from "motion/mini";

// The approved v2 lab entrance. Only the plain buyback dialog is eligible.
// Existing WebGL/video modals retain the original compositor-safe CSS fade.
export function openDialog(node){
 if(!node?.classList.contains("bb-proof") || node.querySelector("canvas,video") || document.hidden || document.documentElement.dataset.reducedMotion==="true" || matchMedia("(prefers-reduced-motion: reduce)").matches || typeof node.animate!=="function")return;
 const media=matchMedia("(prefers-reduced-motion: reduce)");
 const oldAnimation=node.style.animation;
 const oldOpacity=node.style.opacity;
 const oldTransform=node.style.transform;
 let animation;
 try{
  node.style.animation="none";
  animation=animate(node,{opacity:[.48,1],transform:["translateY(50px) scale(.86)","translateY(32px) scale(.91)","translateY(-3px) scale(1.007)","translateY(0px) scale(1)"]},{duration:.58,times:[0,.3,.78,1],ease:["easeOut","easeInOut","easeOut"],opacity:{duration:.17,times:[0,1],ease:"easeOut"}});
 }catch(err){
  node.style.animation=oldAnimation;node.style.opacity=oldOpacity;node.style.transform=oldTransform;
  return;
 }
 const clear=()=>{node.style.opacity=oldOpacity;node.style.transform=oldTransform;};
 const stop=()=>{animation.stop();clear();};
 const onSystemChange=()=>{if(media.matches)stop();};
 media.addEventListener?.("change",onSystemChange);
 const observer=new MutationObserver(()=>{if(document.documentElement.dataset.reducedMotion==="true")stop()});observer.observe(document.documentElement,{attributes:true,attributeFilter:["data-reduced-motion"]});
 const onHidden=()=>{if(document.hidden)stop();};document.addEventListener("visibilitychange",onHidden);
 const watchdog=setTimeout(stop,850);
 animation.then(()=>{clearTimeout(watchdog);clear();},()=>{});
 return ()=>{clearTimeout(watchdog);observer.disconnect();media.removeEventListener?.("change",onSystemChange);document.removeEventListener("visibilitychange",onHidden);stop();};
}