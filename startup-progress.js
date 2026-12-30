/* Capture the actual resource events, early enough to include cached assets.
   The first paint uses only the inline shell; the game keeps its own CSS order.
   Preview keeps the local server's separate, byte-counted resource loader. */
(function () {
  'use strict';
  const online = !window.FA_LOCAL_CONNECTED && !window.FA_LOCAL_PREVIEW;
  const warmEnabled = online && document.currentScript?.hasAttribute("data-full-preload");
  const scope = "full";
  const langs = {
    FR: ['Chargement du jeu', 'Le chargement est interrompu.', 'Réessayer', 'Préparation de la cinématique', 'Chargement complet du jeu', 'Préparation des visuels'],
    EN: ['Loading the game', 'Loading was interrupted.', 'Try again', 'Preparing the cinematic', 'Downloading all game assets', 'Preparing visuals'],
    ZH: ['正在加载游戏', '加载已中断。', '重试', '正在准备开场动画', '正在加载全部游戏资源', '正在准备画面']
  };
  const displayLang = new URLSearchParams(location.search).get('lang');
  // Let the QR confirmation modal appear above the loading screen; the
  // game underneath remains covered while the full asset set is prepared.
  const signInLink = /(?:^|[?#&])link=/.test(location.search + location.hash);
  let warming = false, downloaded = 0, bytesTotal = 0;
  const browserLang = String(navigator.language || 'fr').slice(0, 2).toUpperCase();
  const lang = (displayLang || browserLang).toUpperCase();
  const labels = Object.hasOwn(langs, lang) ? langs[lang] : langs.FR;
  const seen = new WeakSet();
  let resolve, finishing = false, ready = false, ended = false, completed = 0, failed = false;
  let shell, value, progress, error, retry, title, detail;
  let timer;
  if (online) window.FA_PAGE_LOAD = new Promise(done => { resolve = done; });

  function bind() {
    if (shell) return;
    const candidate = document.getElementById('fa-startup');
    if (!candidate) return;
    if (!online) { shell = candidate; shell.remove(); return; }
    // CSS load events and MutationObserver delivery can happen while the HTML
    // parser has inserted the section but not its children (notably WebView
    // on a warm-cache navigation). Bind atomically, only to the complete shell.
    const parts = ['h1', 'output', 'progress', '[data-fa-boot-error]',
      '[data-fa-byte-detail]', 'button'].map(selector => candidate.querySelector(selector));
    if (parts.some(part => !part)) return;
    shell = candidate;
    [title, value, progress, error, detail, retry] = parts;
    shell.lang = Object.hasOwn(langs, lang) ? lang.toLowerCase() : 'fr';
    title.textContent = labels[0];
    error.textContent = labels[1];
    retry.textContent = labels[2];
    retry.addEventListener('click', () => location.reload());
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
    const root = document.getElementById('root');
    const first = root?.firstElementChild;
    if (root) root.inert = !signInLink || !root.querySelector('.fa-device-link-claim');
    const pendingOpening = first?.hasAttribute('data-fa-opening-pending');
    const pct = finishing ? 100 : warmEnabled
      ? Math.min(99, Math.floor(20 * Math.min(completed / total, 1) + (bytesTotal ? 80 * downloaded / bytesTotal : 0)))
      : Math.floor(Math.min(completed / total, 1) * 100);
    if (progress.value !== pct) {
      progress.value = pct;
      value.textContent = pct + ' %';
    }
    if (detail && bytesTotal) {
      const format = new Intl.NumberFormat(lang==='FR'?'fr-FR':lang==='ZH'?'zh-CN':'en', {maximumFractionDigits:1});
      const next = format.format(downloaded/1e6)+' / '+format.format(bytesTotal/1e6)+' '+(lang==='FR'?'Mo':'MB');
      if (detail.textContent!==next) detail.textContent=next;
      detail.hidden=false;
    }
    if (failed) showError();
    const finish = () => {
      finishing = true;
      error.hidden = true; retry.hidden = true;
      inspect();
      // Paint the completed state before handing off to the intro.
      setTimeout(() => { ready = true; resolve(); inspect(); }, 230);
    };
    if (!warming && !finishing && completed === total && !failed) {
      // A loaded script is not necessarily a mounted React shell yet.
      if (warmEnabled && !first) return;
      if (!warmEnabled) finish();
      else {
        const preloader = window.FA_RUNTIME_PRELOAD;
        if (!preloader?.warm) { failed = true; showError(); return; }
        warming = true;
        title.textContent = labels[4];
        clearTimeout(timer);
        preloader.warm((n, full) => { downloaded = n; bytesTotal = full; inspect(); }, {scope}).then(async () => {
          // The separate intro has its own live GPU readiness gate. Do not warm
          // pixels in a document that is about to be discarded on navigation.
          if (!root?.firstElementChild?.hasAttribute('data-fa-opening-pending')) {
            title.textContent = labels[5];
            await preloader.prepareVisuals(root);
          }
          finish();
        }).catch(e => {
          console.warn("[Fractal Arena] Static preparation failed:", e?.message);
          failed = true; showError();
        });
      }
    }
    if (ready && first && !pendingOpening) {
      ended = true;
      clearTimeout(timer);
      if (root) root.inert = false;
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
