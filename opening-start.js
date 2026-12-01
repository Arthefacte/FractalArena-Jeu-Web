/* Isolated adapter for the existing v367 opening, served as /game/opening.html.
   No old app, account, backend, or replacement cinematic is loaded here. */
(function () {
  'use strict';
  const params = new URLSearchParams(location.search);
  const requested = (params.get('lang') || 'FR').toUpperCase();
  const lang = ['FR', 'EN', 'ZH'].includes(requested) ? requested : 'FR';
  const forcedReduced = params.get('reduced') === '1';
  const nativeReduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.FA_ASSET_V = document.documentElement.dataset.openingSourceVersion;
  window.FA_ASSET_URL = p => p + '?v=' + (window.FA_ASSET_HASHES?.[p] || window.FA_ASSET_V);
  document.documentElement.lang = lang.toLowerCase();
  document.documentElement.dataset.openingReduced = String(forcedReduced);
  Object.assign(window.FA_I18N.T, window.DesignTexts);
  window.FA_I18N?.setLang(lang);

  let reactRoot = null, disposed = false, started = false, readyReported = false;
  let observer = null, reportedStage = '', errorReported = false;
  const root = document.getElementById('root');
  const notify = (type, detail = {}) => {
    if (parent !== window) parent.postMessage({type, lang, source: 'atelier-opening-v367', ...detail}, location.origin);
  };
  const observeStage = () => {
    if (disposed) return;
    const screen = root.querySelector('[data-opening-stage]');
    const boot = document.getElementById('boot');
    // The static 2D logo stays visible while the one cinematic renderer warms.
    // Its ready signal includes images and GPU work; only then decrypt the boot.
    if (boot && screen?.dataset.visualReady === 'true' && boot.dataset.visualReady !== 'true') {
      boot.dataset.visualReady = 'true';
      window.FA_BOOT?.markAssetsReady();
      window.dispatchEvent(new Event('fa:boot-visual-ready'));
    }
    const stage = boot ? 'boot' : screen?.dataset.openingStage || 'loading';
    if (stage !== reportedStage) {
      reportedStage = stage;
      notify('fa:opening-stage', {stage});
    }
    if (!boot && !readyReported && screen?.dataset.visualReady === 'true') {
      readyReported = true;
      const quality = screen.querySelector('canvas[data-model-quality]')?.dataset.modelQuality;
      notify('fa:opening-ready', {stage, modelQuality: quality || 'image-fallback',
        reducedMotion: forcedReduced || nativeReduced});
    }
  };
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    document.removeEventListener('DOMContentLoaded', initialize);
    window.removeEventListener('fa:boot-complete', beginCinematic);
    window.removeEventListener('fa:boot-assets-ready', onAssets);
    window.removeEventListener('message', onMessage);
    window.removeEventListener('pagehide', onPageHide);
    window.removeEventListener('error', onError, true);
    window.removeEventListener('unhandledrejection', onRejection);
    observer?.disconnect();
    // React unmount calls the exact component cleanup: audio, RAF, timers,
    // master lease and renderer. The original boot scripts listen to pagehide.
    reactRoot?.unmount();
    reactRoot = null;
    window.dispatchEvent(new PageTransitionEvent('pagehide', {persisted: false}));
    document.getElementById('boot')?.remove();
  };
  const allerAuJeu = () => {
    const gameParams = new URLSearchParams({ouvert:'1',lang});
    window.FA_REFERRAL?.withLaunchReferral(gameParams, location.search);
    const cible = '/?' + gameParams;
    try { location.assign(cible); } catch (e) {}
    /* Relance : sur le domaine public, une navigation lancee en meme temps que
       le demontage de React peut etre perdue — le joueur restait sur une page
       blanche. Ce second passage ne part que si la premiere n'a pas abouti. */
    setTimeout(() => { if (!document.hidden) location.href = cible; }, 1500);
  };
  const complete = () => {
    if (disposed) return;
    clearTimeout(secours);
    const sortie = parent === window;
    if (sortie) allerAuJeu();
    try {
      dispose();
    } catch (e) {
      notify('fa:opening-error', {reason: 'dispose', message: String(e)});
    }
    if (!sortie) notify('fa:opening-complete', {stage: 'complete'});
  };
  function onMessage(event) {
    if (event.origin !== location.origin || event.source !== parent) return;
    if (event.data?.type !== 'fa:opening-dispose') return;
    dispose();
    notify('fa:opening-disposed');
  }
  function onPageHide(event) { if (!event.persisted) dispose(); }
  function reportError(reason, message) {
    if (disposed || errorReported) return;
    errorReported = true;
    notify('fa:opening-error', {reason, message: String(message || '').slice(0, 240)});
  }
  function onError(event) {
    if (event.target?.tagName === 'SCRIPT') {
      reportError('opening-script-unavailable', event.target.getAttribute('src'));
    } else if (typeof event.message === 'string' && event.message) {
      reportError('opening-script-error', event.message);
    }
    // GLB/image failures have the original explicit visual fallback; their
    // resource events are not misreported as a broken application script.
  }
  function onRejection(event) {
    reportError('opening-promise-error', event.reason?.message || event.reason);
  }
  function onAssets() {
    notify('fa:opening-assets-ready', {
      modelQuality: root.querySelector('canvas[data-model-quality]')?.dataset.modelQuality || 'image-fallback',
      bootPresentation: 'image-2d'
    });
  }
  function beginCinematic() {
    if (disposed || started || !reactRoot || document.getElementById('boot')) return;
    started = true;
    renderCinematic(true);
    observeStage();
  }
  function renderCinematic(active) {
    root.inert = !active;
    root.setAttribute('aria-hidden', String(!active));
    reactRoot.render(React.createElement(window.Cinematique, {
      variant: 'awakening', fullQuality: matchMedia('(min-width: 800px) and (hover: hover) and (pointer: fine)').matches, reducedMotion: forcedReduced, active,
      loreLine1: window.FA_I18N.t('DS_OPENING_LORE1'), loreLine2: window.FA_I18N.t('DS_OPENING_LORE2'),
      ctaText: window.FA_I18N.t('DS_OPENING_CTA'), onEnter: complete
    }));
  }
  function initialize() {
    if (disposed) return;
    if (!root || !window.React || !window.ReactDOM || !window.Cinematique || !window.FA_I18N) {
      notify('fa:opening-error', {reason: 'opening-dependency-unavailable'});
      dispose();
      return;
    }
    window.FA_I18N.setLang(lang);
    window.FA_PREP?.actualiser();
    window.FA_BOOT?.localize();
    observer = new MutationObserver(observeStage);
    observer.observe(root, {childList: true, subtree: true, attributes: true,
      attributeFilter: ['data-opening-stage', 'data-visual-ready', 'data-model-quality']});
    reactRoot = ReactDOM.createRoot(root);
    // Keep this same component and renderer through the handoff. Preparation
    // may upload large textures; none of the visible decryption runs yet.
    ReactDOM.flushSync(() => renderCinematic(false));
    window.FA_PREP && window.FA_PREP.etape('react');
    notify('fa:opening-loaded', {stage: 'boot', reducedMotion: forcedReduced || nativeReduced});
    beginCinematic(); // also handles a splash already removed before initialization
  }
  window.addEventListener('fa:boot-complete', beginCinematic);
  window.addEventListener('fa:boot-assets-ready', onAssets);
  window.addEventListener('message', onMessage);
  window.addEventListener('pagehide', onPageHide);
  window.addEventListener('error', onError, true);
  window.addEventListener('unhandledrejection', onRejection);
  // Garde-fou : si l'ouverture n'a pas abouti après 60 s, forcer la sortie.
  const secours = setTimeout(complete, 60000);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize, {once: true});
  else initialize();
})();
