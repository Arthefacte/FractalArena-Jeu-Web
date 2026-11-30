/* Amorce du démarrage. Le nom historique est conservé pour l'ordre des scripts.
   Les textes suivent le catalogue et la langue du jeu ; aucune donnée simulée. */
(function () {
  var boot = document.getElementById('boot');
  if (!boot) return;
  var params = new URLSearchParams(window.location.search);
  var fullQuality = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
    params.get('atelier') === '1';
  var preview = fullQuality && params.get('boot-preview') === '1';
  var enter = document.getElementById('boot-enter');
  if (preview) {
    boot.classList.add('boot-preview');
    if (enter) { enter.hidden = false; enter.disabled = true; }
  }

  var disposed = false;
  function localize() {
    if (disposed || !window.FA_I18N) return;
    var nodes = boot.querySelectorAll('[data-boot-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var text = window.FA_I18N.t(nodes[i].getAttribute('data-boot-i18n'));
      if (nodes[i].textContent !== text) nodes[i].textContent = text;
    }
  }
  var language = new MutationObserver(localize);
  language.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  document.addEventListener('DOMContentLoaded', localize);
  function dispose() {
    if (disposed) return;
    disposed = true;
    language.disconnect();
    document.removeEventListener('DOMContentLoaded', localize);
    if (window.FA_BOOT && window.FA_BOOT.dispose === dispose) delete window.FA_BOOT;
  }
  function markAssetsReady() {
    if (disposed || controller.assetsReady) return;
    controller.assetsReady = true;
    controller.assetsReadyAt = Date.now();
    window.dispatchEvent(new Event('fa:boot-assets-ready'));
  }
  var controller = {
    preview: preview, fullQuality: fullQuality, assetsReady: !fullQuality,
    assetsReadyAt: null, markAssetsReady: markAssetsReady, localize: localize, dispose: dispose
  };
  window.FA_BOOT = controller;
  localize();
})();
