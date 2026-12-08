/* Capture the actual resource events, early enough to include cached assets.
   The first paint uses only the inline shell; the game keeps its own CSS order.
   Preview keeps the local server's separate, byte-counted resource loader. */
(function () {
  'use strict';
  const online = !window.FA_LOCAL_CONNECTED && !window.FA_LOCAL_PREVIEW;
  const warmEnabled = online && document.currentScript?.hasAttribute("data-full-preload");
  const params = new URLSearchParams(location.search);
  const scope = params.get("preload") === "full" ? "full" : "opening";
  const langs = {
    FR: ['Chargement du jeu', 'Le chargement est interrompu.', 'Réessayer', 'Préparation de la cinématique', 'Chargement complet du jeu', 'Tout précharger'],
    EN: ['Loading the game', 'Loading was interrupted.', 'Try again', 'Preparing the cinematic', 'Downloading all game assets', 'Preload all assets'],
    ZH: ['正在加载游戏', '加载已中断。', '重试', '正在准备开场动画', '正在加载全部游戏资源', '预载全部资源']
  };
  const displayLang = new URLSearchParams(location.search).get('lang');
  // A QR code is a short-lived sign-in, not the normal cinematic path.
  const signInLink = /(?:^|[?#&])link=/.test(location.search + location.hash);
  const directEntry = signInLink || params.get('ouvert') === '1';
  let warming = false, downloaded = 0, bytesTotal = 0;
  const browserLang = String(navigator.language || 'fr').slice(0, 2).toUpperCase();
  const lang = (displayLang || browserLang).toUpperCase();
  const labels = Object.hasOwn(langs, lang) ? langs[lang] : langs.FR;
  const seen = new WeakSet();
  let resolve, finishing = false, ready = false, ended = false, completed = 0, failed = false;
  let shell, value, progress, error, retry, fullOption, title;
  let timer;
  if (online) window.FA_PAGE_LOAD = new Promise(done => { resolve = done; });

  function bind() {
    if (shell) return;
    shell = document.getElementById('fa-startup');
    if (!shell) return;
    if (!online) { shell.remove(); return; }
    shell.lang = Object.hasOwn(langs, lang) ? lang.toLowerCase() : 'fr';
    title = shell.querySelector('h1');
    title.textContent = labels[0];
    value = shell.querySelector('output');
    progress = shell.querySelector('progress');
    error = shell.querySelector('[data-fa-boot-error]');
    retry = shell.querySelector('button');
    error.textContent = labels[1];
    retry.textContent = labels[2];
    retry.addEventListener('click', () => location.reload());
    fullOption = shell.querySelector('[data-fa-full-preload]');
    if (fullOption && warmEnabled && scope==='opening' && !directEntry) {
      fullOption.hidden = false;
      fullOption.textContent = labels[5];
      fullOption.addEventListener('click', () => {
        const url = new URL(location.href);
        url.searchParams.set('preload', 'full');
        location.assign(url.href);
      });
    }
  }

  function showError() {
    bind();
    if (error && !ended) { error.hidden = false; retry.hidden = false; }
  }

  function inspect() {
    if (ended) return;
    bind();
    if (!progress) {
      if (!online && shell) observer.disconnect();
      return;
    }
    const total = Number(shell.dataset.total);
    const first = document.getElementById('root')?.firstElementChild;
    const pendingOpening = first?.hasAttribute('data-fa-opening-pending');
    const pct = finishing ? 100 : warmEnabled && !directEntry
      ? Math.min(99, Math.floor(20 * Math.min(completed / total, 1) + (bytesTotal ? 80 * downloaded / bytesTotal : 0)))
      : Math.floor(Math.min(completed / total, 1) * 100);
    if (progress.value !== pct) {
      progress.value = pct;
      value.textContent = pct + ' %';
    }
    if (failed) showError();
    const finish = () => {
      finishing = true;
      if (fullOption) fullOption.hidden = true;
      inspect();
      // Paint the completed state before handing off to the intro.
      setTimeout(() => { ready = true; resolve(); inspect(); }, 230);
    };
    if (!warming && !finishing && completed === total && !failed) {
      // A loaded script is not necessarily a mounted React shell yet.
      if (warmEnabled && !directEntry && !first) return;
      if (!warmEnabled || directEntry || (scope==='opening' && !pendingOpening)) finish();
      else {
        const preloader = window.FA_RUNTIME_PRELOAD;
        // The cinematic still has its own visual-ready barrier on WebViews
        // without offline storage. Only the optional full download requires it.
        if (scope==='opening' && preloader?.available?.()===false) { finish(); return; }
        if (!preloader?.warm) { failed = true; showError(); return; }
        warming = true;
        title.textContent = labels[scope==='full' ? 4 : 3];
        clearTimeout(timer);
        preloader.warm((n, full) => { downloaded = n; bytesTotal = full; inspect(); }, {scope}).then(finish, e => {
          console.warn("[Fractal Arena] Static preparation failed:", e?.message);
          failed = true; showError();
        });
      }
    }
    if (ready && first && !pendingOpening) {
      ended = true;
      clearTimeout(timer);
      shell.remove();
      observer.disconnect();
      document.removeEventListener('load', onResource, true);
      document.removeEventListener('error', onResource, true);
    }
  }

  function onResource(event) {
    const resource = event.target;
    const stylesheet = resource?.tagName === 'LINK' && resource.hasAttribute('data-fa-load');
    const script = resource?.tagName === 'SCRIPT' && resource.parentNode === document.body && resource.src
      && !/(?:^|\/)(?:preview-guard|frame-guard|app-mode|startup-progress|preview-preload|sw-register)\.js(?:\?|$)/.test(resource.src);
    if ((!stylesheet && !script) || seen.has(resource)) return;
    seen.add(resource);
    if (stylesheet && event.type === 'load') resource.media = 'all';
    if (!online) return;
    if (event.type === 'load') completed++;
    else failed = true;
    inspect();
  }

  document.addEventListener('load', onResource, true);
  document.addEventListener('error', onResource, true);
  const observer = new MutationObserver(inspect);
  observer.observe(document.documentElement, {childList:true, subtree:true});
  if (online) timer = setTimeout(showError, 45000);
})();
