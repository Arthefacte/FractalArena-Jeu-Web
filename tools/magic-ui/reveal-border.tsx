import React from "react";
import { BorderBeam } from "./border-beam";

const QUERY = "(prefers-reduced-motion: reduce)";
const DISPLAY_MS = 4000;
function shouldUseStatic(gameReduced: boolean) {
  return gameReduced || document.documentElement.dataset.reducedMotion === "true"
    || window.matchMedia(QUERY).matches || document.hidden
    || !window.CSS?.supports("mask-composite", "exclude")
    || !window.CSS?.supports("offset-path", "rect(0 auto auto 0 round 185px)");
}

/** Mounted only on a newly forged rank-S 2D result (after the existing cinema).
 * A preference change or hidden document cancels immediately; never restart
 * during the same result. No pointer/focus/financial interactions. */
function RevealBorder({ reducedMotion = false }: {reducedMotion?: boolean}) {
  const [phase, setPhase] = React.useState(() => shouldUseStatic(reducedMotion) ? "static" : "active");
  React.useEffect(() => {
    if (phase !== "active") return;
    if (shouldUseStatic(reducedMotion)) { setPhase("static"); return; }
    const media = window.matchMedia(QUERY);
    const cancelWhenReduced = () => {
      if (shouldUseStatic(reducedMotion)) setPhase("static");
    };
    const observer = new MutationObserver(cancelWhenReduced);
    observer.observe(document.documentElement, { attributes:true, attributeFilter:["data-reduced-motion"] });
    media.addEventListener("change", cancelWhenReduced);
    document.addEventListener("visibilitychange", cancelWhenReduced);
    const timeout = window.setTimeout(() => setPhase("done"), DISPLAY_MS);
    return () => {
      window.clearTimeout(timeout);
      observer.disconnect();
      media.removeEventListener("change", cancelWhenReduced);
      document.removeEventListener("visibilitychange", cancelWhenReduced);
    };
  }, [phase, reducedMotion]);
  if (phase === "done") return null;
  if (phase === "static" || reducedMotion) return <div className="fa-magic-beam-static" aria-hidden="true"/>;
  return <div className="fa-magic-beam-overlay" aria-hidden="true"><BorderBeam
    size={185} borderWidth={4} colorFrom="#ffffff" colorTo="#54eee3"
    duration={3.8} transition={{ repeat:0 }}
  /></div>;
}

(window as any).FA_MAGIC_UI = Object.freeze({ RevealBorder });
