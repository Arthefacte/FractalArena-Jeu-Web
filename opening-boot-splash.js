/* Retrait après préparation de la cinématique et décryptage du chargement 2D.
   L'aperçu local attend son bouton ; la réduction des animations supprime
   l'attente décorative et le fondu. Aucune boucle ne survit au splash. */
(function () {
  var boot = document.getElementById('boot');
  var controller = window.FA_BOOT;
  if (!boot) { if (controller) controller.dispose(); return; }
  var root = document.getElementById('root');
  var enter = document.getElementById('boot-enter');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var started = Date.now(), minimum = 2400, maximum = 15000, preparedAt = null, delay = null, fade = null, ceiling = null;
  var ready = false, leaving = false, disposed = false;
  var preview = !!(controller && controller.preview);
  var ETAPES = Object.freeze(['react', 'three', 'glb', 'environnement', 'shaders', 'textures', 'images', 'audio', 'polices']);
  var faites = Object.create(null);
  var prep = document.querySelector('#boot .boot-prep');
  function actualiserPrep() {
    var nombre = ETAPES.filter(function (etape) { return faites[etape]; }).length;
    if (!prep) return;
    prep.textContent = nombre === ETAPES.length
      ? 'MINING GENESIS'
      : window.FA_I18N.t('BOOT_PREPARATION') + ' ' + Math.round(100 * nombre / ETAPES.length) + ' %';
  }
  window.FA_PREP = {
    ETAPES: ETAPES,
    etape: function (nom) {
      if (ETAPES.indexOf(nom) < 0 || faites[nom]) return;
      faites[nom] = true;
      actualiserPrep();
      window.dispatchEvent(new Event('fa:prep-change'));
    },
    pret: function () { return ETAPES.every(function (etape) { return faites[etape]; }); },
    actualiser: actualiserPrep
  };
  actualiserPrep();
  if (controller) controller.localize();

  function cleanup() {
    if (disposed) return;
    disposed = true;
    clearTimeout(delay);
    clearTimeout(fade);
    clearTimeout(ceiling);
    observer.disconnect();
    if (enter) enter.removeEventListener('click', leave);
    if (reduced.removeEventListener) reduced.removeEventListener('change', motionChanged);
    window.removeEventListener('pagehide', pageHidden);
    window.removeEventListener('fa:boot-visual-ready', inspect);
    window.removeEventListener('fa:prep-change', inspect);
    if (controller) controller.dispose();
  }
  function remove() {
    if (disposed) return;
    cleanup();
    boot.remove();
    window.dispatchEvent(new Event('fa:boot-complete'));
  }
  function leave(forced) {
    if ((!ready || !window.FA_PREP.pret()) && !forced || disposed || leaving) return;
    leaving = true;
    clearTimeout(delay);
    if (enter) enter.disabled = true;
    if (reduced.matches || document.documentElement.dataset.openingReduced === 'true') { remove(); return; }
    boot.style.transition = 'opacity .35s ease';
    boot.style.opacity = '0';
    fade = setTimeout(remove, 350);
  }
  function schedule() {
    if (!ready || !window.FA_PREP.pret() || preview || disposed || leaving) return;
    clearTimeout(delay);
    var until = started + minimum;
    if (preparedAt !== null) until = Math.max(until, preparedAt + 1600);
    var remaining = reduced.matches || document.documentElement.dataset.openingReduced === 'true' ? 0 : until - Date.now();
    if (remaining > 0) delay = setTimeout(leave, remaining);
    else leave();
  }
  function inspect() {
    if (!document.getElementById('boot')) { cleanup(); return; }
    if (!ready && root && root.children.length && boot.dataset.visualReady === 'true') {
      ready = true;
      preparedAt = Date.now();
      boot.setAttribute('aria-busy', 'false');
      if (enter) enter.disabled = false;
      if (controller) controller.localize();
    }
    if (ready && window.FA_PREP.pret()) {
      if (preparedAt === null) preparedAt = Date.now();
      schedule();
    }
  }
  function motionChanged() {
    if (reduced.matches && leaving && !disposed) remove();
    else schedule();
  }
  function pageHidden(event) {
    // Le cache de navigation suspend la page puis la reprend avec ses observers.
    if (!event.persisted) cleanup();
  }
  var observer = new MutationObserver(inspect);
  if (root) observer.observe(root, { childList: true });
  if (boot.parentNode) observer.observe(boot.parentNode, { childList: true });
  if (enter) enter.addEventListener('click', leave);
  if (reduced.addEventListener) reduced.addEventListener('change', motionChanged);
  window.addEventListener('pagehide', pageHidden);
  window.addEventListener('fa:boot-visual-ready', inspect);
  window.addEventListener('fa:prep-change', inspect);
  ceiling = setTimeout(function () { leave(true); }, maximum);
  inspect();
})();
