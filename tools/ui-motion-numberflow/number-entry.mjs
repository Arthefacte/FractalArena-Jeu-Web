import React from "react";
import NumberFlow,{useCanAnimate} from "@number-flow/react";

// Use authoritative integers exclusively. No financial or payout animation.
function subscribe(cb){
 const obs=new MutationObserver(cb);
 obs.observe(document.documentElement,{attributes:true,attributeFilter:["data-reduced-motion"]});
 document.addEventListener("visibilitychange",cb);
 return ()=>{obs.disconnect();document.removeEventListener("visibilitychange",cb)};
}
function reduce(){return document.hidden||document.documentElement.dataset.reducedMotion==="true";}
export function Counter({value,locale}){
 const canAnimate=useCanAnimate();
 const gameReduced=React.useSyncExternalStore(subscribe,reduce,()=>true);
 if(!Number.isSafeInteger(value)||value<0)return String(value);
 const exact=new Intl.NumberFormat(locale,{maximumFractionDigits:0}).format(value);
 if(!canAnimate||gameReduced)return exact;
 return React.createElement("span",{className:"fa-flow-counter"},
 React.createElement("span",{className:"fa-flow-sr-only"},exact),
 React.createElement("span",{"aria-hidden":true},React.createElement(NumberFlow,{value,locales:locale,format:{maximumFractionDigits:0},respectMotionPreference:true,spinTiming:{duration:250,easing:"ease-out"},transformTiming:{duration:250,easing:"ease-out"},opacityTiming:{duration:150,easing:"ease-out"}})));
}