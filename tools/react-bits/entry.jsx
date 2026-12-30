// React Bits integration: only the selected Prism Matrix catalogue detail.
// Keep the original catalogue markup functional when this optional bundle is absent.
import React from "react";
import SpotlightCard from "./SpotlightCard.jsx";
import ShinyText from "./ShinyText.jsx";
import "./market-detail.css";

const query = "(prefers-reduced-motion: reduce)";
const unsupported = () => !window.matchMedia || !window.MutationObserver ||
  !window.IntersectionObserver || !window.requestAnimationFrame || !window.CSS?.supports?.("color", "color-mix(in srgb, white 50%, transparent)");
const reduced = () => unsupported() ||
  window.matchMedia(query).matches ||
  document.documentElement.dataset.reducedMotion === "true";
function subscribe(notify) {
  if (unsupported()) return () => {};
  const m = window.matchMedia(query);
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-reduced-motion"] });
  if (m.addEventListener) m.addEventListener("change", notify);
  else m.addListener?.(notify);
  return () => {
    observer.disconnect();
    if (m.removeEventListener) m.removeEventListener("change", notify);
    else m.removeListener?.(notify);
  };
}
function useReduced() {
  return React.useSyncExternalStore(subscribe, reduced, () => true);
}
function SelectionSpotlight() {
  // A bounded entrance highlight, then the official component settles until touch/pointer.
  // Never run an ambient loop indefinitely, nor capture touch gestures / block scroll.
  const [intro, setIntro] = React.useState(true);
  React.useEffect(() => {
    const timeout = setTimeout(() => setIntro(false), 1200);
    return () => clearTimeout(timeout);
  }, []);
  return <SpotlightCard className="fa-rb-market-spotlight"
    style={{"--spotlight-card-surface":"transparent","--spotlight-card-border":"transparent","--spotlight-card-shadow":"none"}}
    spotlightColor="#dfad78" spotlightSize={240} intensity={0.38} borderGlow={0.6}
    softness={0.75} ambient={intro} proximity={2} flare={false} aria-hidden="true"/>;
}
function MarketDetail({ className, children }) {
  const reduce = useReduced();
  // Decoration is independent of the actual catalogue children: it never catches
  // taps, nor wraps the WebGL viewer or navigation, nor replaces their DOM.
  return <div className={className+(reduce?"":" fa-rb-market-detail")}>
    {!reduce&&<SelectionSpotlight/>}{children}
  </div>;
}
function MarketTitle({ children }) {
  const reduce = useReduced();
  if (reduce) return <>{children}</>;
  return <ShinyText text={children} color="#f5eddf" shineColor="#ffd078"
    speed={1.2} angle={115} shineWidth={48} trigger="view" glow={0.16}/>;
}
if (window.React && typeof React.useSyncExternalStore === "function") {
  Object.defineProperty(window, "FA_REACT_BITS", {
    value: Object.freeze({ MarketDetail, MarketTitle }), configurable: true
  });
}