/* Reveal the loading decoration only after both opening renderers are ready.
   The actual loading message remains canonical throughout network/GPU work. */
(function () {
  'use strict';
  const boot = document.getElementById('boot');
  if (!boot || !window.OpeningDecrypt) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const entries = [];
  let elapsed = 0, previous = null, raf = 0, disposed = false, lastTick = -1, started = false;
  const reduced = () => motion.matches || document.documentElement.dataset.openingReduced === 'true';
  const localize = entry => entry.key && window.FA_I18N ? window.FA_I18N.t(entry.key) : entry.original;

  function decorate(node, delay) {
    if (!node) return;
    const key = node.getAttribute('data-boot-i18n');
    // FA_BOOT.localize replaces textContent: this adapter owns these text nodes.
    if (key) { node.removeAttribute('data-boot-i18n'); node.dataset.openingI18n = key; }
    const entry = {node, key, original: node.textContent, delay};
    node.classList.add('boot-decrypt');
    entry.layout = document.createElement('b');
    entry.layout.className = 'boot-decrypt-layout';
    entry.layout.setAttribute('aria-hidden', 'true');
    entry.visual = document.createElement('b');
    entry.visual.className = 'boot-decrypt-visual';
    entry.visual.setAttribute('aria-hidden', 'true');
    entry.source = document.createElement('b');
    entry.source.className = 'boot-decrypt-source';
    node.replaceChildren(entry.layout, entry.visual, entry.source);
    entries.push(entry);
  }
  decorate(boot.querySelector('.boot-kicker'), 0);
  boot.querySelectorAll('.boot-title > span').forEach((node, index) => decorate(node, .15 + index * .12));
  // Leave #boot-status and its data-boot-i18n untouched: FA_BOOT owns the real,
  // readable loading status, including language changes, until handoff.
  const enter = document.getElementById('boot-enter');
  if (enter && !enter.hidden) decorate(enter, .3);
  const signature = boot.querySelector('.boot-signature');
  if (signature) {
    for (const child of Array.from(signature.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE && child.textContent.trim()) {
        const label = document.createElement('b');
        label.textContent = child.textContent;
        child.replaceWith(label);
        decorate(label, .2);
      }
    }
  }
  function render() {
    const tick = Math.floor(elapsed * 60);
    for (const entry of entries) {
      const text = localize(entry);
      if (entry.source.textContent !== text) {
        entry.layout.textContent = text;
        entry.source.textContent = text;
      }
      const progress = (tick / 60 - entry.delay) / 1.05;
      const visible = started ? window.OpeningDecrypt.sample(text, progress, tick, reduced()) : text;
      if (entry.visual.textContent !== visible) entry.visual.textContent = visible;
      const resolved = !started || reduced() || progress >= 1;
      entry.node.dataset.decryptState = !started ? 'waiting' : resolved ? 'resolved' : 'decoding';
      entry.node.style.setProperty('--decrypt-grain-offset', `${resolved ? 0 : tick % 3}px`);
      entry.node.style.setProperty('--decrypt-dx', `${resolved ? 0 : (tick % 5 - 2) * .18}px`);
    }
    lastTick = tick;
  }
  function step(now) {
    raf = 0;
    if (disposed || !boot.isConnected) { dispose(); return; }
    if (!started || document.hidden) { previous = null; return; }
    if (previous !== null) elapsed += Math.max(0, now - previous) / 1000;
    previous = now;
    if (Math.floor(elapsed * 60) !== lastTick) render();
    if (elapsed < 1.5 && !reduced() && !document.hidden) raf = requestAnimationFrame(step);
  }
  function resume() {
    if (disposed) return;
    cancelAnimationFrame(raf); raf = 0; previous = null;
    if (started && reduced()) elapsed = 1.5;
    render();
    if (started && !document.hidden && !reduced() && elapsed < 1.5) raf = requestAnimationFrame(step);
  }
  function begin() {
    if (disposed || started || !boot.isConnected) return;
    started = true;
    elapsed = 0;
    previous = null;
    lastTick = -1;
    // Populate the first frame before exposing the decoration. No frozen
    // cipher is shown during asset decoding or shader compilation.
    render();
    boot.classList.add('boot-visual-ready');
    resume();
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    language.disconnect(); removal.disconnect(); readiness.disconnect();
    motion.removeEventListener('change', resume);
    document.removeEventListener('visibilitychange', resume);
    window.removeEventListener('fa:boot-complete', dispose);
    window.removeEventListener('fa:boot-visual-ready', begin);
    window.removeEventListener('pagehide', onPageHide);
  }
  function onPageHide(event) { if (!event.persisted) dispose(); }
  const language = new MutationObserver(render);
  language.observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
  const removal = new MutationObserver(() => { if (!boot.isConnected) dispose(); });
  removal.observe(boot.parentNode, {childList: true});
  const readiness = new MutationObserver(() => { if (boot.dataset.visualReady === 'true') begin(); });
  readiness.observe(boot, {attributes: true, attributeFilter: ['data-visual-ready']});
  motion.addEventListener('change', resume);
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('fa:boot-complete', dispose);
  window.addEventListener('fa:boot-visual-ready', begin);
  window.addEventListener('pagehide', onPageHide);
  if (boot.dataset.visualReady === 'true') begin();
  else resume();
})();
