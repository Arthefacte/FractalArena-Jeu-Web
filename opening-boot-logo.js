/* Prototype copy of source-web/boot-logo-3d.js v367. Warm the original masters
   completely before publishing readiness; the coordinator reveals both scenes. */
/* Chargement local des masters FA/FB, puis transmission à la cinématique. */
const boot = document.getElementById('boot');
const controller = window.FA_BOOT;
if (boot && controller && controller.fullQuality) {
  const wrap = boot.querySelector('.boot-emblem-wrap');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const forcedReduced = new URLSearchParams(location.search).get('reduced') === '1';
  let disposed = false, renderer, scene, pivot, camera, environment, pmrem;
  let resize, raf = 0, previous = 0, angle = 0, paused = forcedReduced || reduce.matches, loaded = false;
  let visualReady = boot.dataset.visualReady === 'true', warmFrame = 0, warmResolve = null;
  let button, canvas, lease;
  function stopFrame() { cancelAnimationFrame(raf); raf = 0; previous = 0; }
  function settleFrame() {
    return new Promise(resolve => {
      warmResolve = resolve;
      warmFrame = requestAnimationFrame(() => { warmFrame = 0; warmResolve = null; resolve(); });
    });
  }
  function cleanup() {
    if (disposed) return;
    disposed = true; stopFrame(); removal.disconnect(); resize?.disconnect();
    cancelAnimationFrame(warmFrame); warmFrame = 0;
    if (warmResolve) { const resolve = warmResolve; warmResolve = null; resolve(); }
    document.removeEventListener('visibilitychange', visibility);
    window.removeEventListener('pagehide', pageHidden);
    window.removeEventListener('pageshow', visibility);
    window.removeEventListener('fa:boot-visual-ready', reveal);
    reduce.removeEventListener('change', motionPreference);
    button?.removeEventListener('click', toggle);
    canvas?.removeEventListener('webglcontextlost', contextLost);
    if (lease) { lease.root.removeFromParent(); lease.release({ handoff: !boot.isConnected }); lease = null; }
    environment?.dispose(); pmrem?.dispose(); renderer?.dispose();
    renderer?.forceContextLoss();
    canvas?.remove(); button?.remove(); boot.classList.remove('boot-has-3d');
  }
  function label() {
    if (!button) return;
    const key = paused ? 'BOOT_SPIN_RESUME' : 'BOOT_SPIN_PAUSE';
    button.setAttribute('data-boot-i18n', key);
    button.textContent = window.FA_I18N.t(key);
    button.setAttribute('aria-pressed', String(paused));
  }
  function draw() {
    if (!loaded || disposed) return;
    pivot.rotation.set(.065, angle, 0);
    renderer.render(scene, camera);
  }
  function frame(now) {
    raf = 0;
    if (disposed || document.hidden || paused || !loaded || !visualReady) { previous = 0; return; }
    if (previous) angle -= (now - previous) / 1000 * (Math.PI * 2 / 16);
    previous = now; draw(); raf = requestAnimationFrame(frame);
  }
  function run() {
    if (!raf && loaded && visualReady && !disposed && !document.hidden && !paused) raf = requestAnimationFrame(frame);
  }
  function toggle() { paused = !paused; label(); stopFrame(); run(); }
  function visibility() { stopFrame(); if (!document.hidden && visualReady) { draw(); run(); } }
  function motionPreference() { paused = forcedReduced || reduce.matches; label(); stopFrame(); if (visualReady) draw(); run(); }
  function reveal() {
    if (disposed) return;
    visualReady = true; previous = 0; run();
  }
  function publishPrepared() {
    if (!boot.isConnected) return;
    boot.dataset.modelPrepared = 'true';
    window.dispatchEvent(new Event('fa:boot-model-prepared'));
  }
  function fallback() {
    cleanup();
    if (!boot.isConnected) return;
    boot.classList.add('boot-model-fallback');
    boot.dataset.modelQuality = 'image-fallback';
    publishPrepared();
  }
  function pageHidden(event) { if (event.persisted) stopFrame(); else cleanup(); }
  function contextLost(event) { event.preventDefault(); fallback(); }
  const removal = new MutationObserver(() => { if (!boot.isConnected) cleanup(); });
  removal.observe(boot.parentNode, { childList: true });
  document.addEventListener('visibilitychange', visibility);
  window.addEventListener('pagehide', pageHidden);
  window.addEventListener('pageshow', visibility);
  window.addEventListener('fa:boot-visual-ready', reveal);
  reduce.addEventListener('change', motionPreference);
  (async () => {
    try {
      const [THREE, { GLTFLoader }, { RoomEnvironment }] = await Promise.all([
        import('three'), import('three/addons/loaders/GLTFLoader.js'), import('three/addons/environments/RoomEnvironment.js')
      ]);
      if (disposed || !boot.isConnected) return;
      canvas = document.createElement('canvas'); canvas.className = 'boot-logo-canvas';
      canvas.setAttribute('aria-hidden', 'true'); canvas.addEventListener('webglcontextlost', contextLost);
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2;
      scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(30, 1, .1, 30);
      camera.position.set(0, 0, 6); pivot = new THREE.Group(); scene.add(pivot);
      scene.add(new THREE.HemisphereLight(0xddefff, 0x5d4130, 1.2));
      for (const [color, strength, position] of [
        [0xfff2df, 3, [-3, 4, 5]], [0x5bddeb, 1.8, [3, 1, 3]],
        [0xffbc77, 2.5, [-3, 0, -4]], [0xeaf7ff, 2, [2, 3, -5]]
      ]) { const light = new THREE.DirectionalLight(color, strength); light.position.set(...position); scene.add(light); }
      pmrem = new THREE.PMREMGenerator(renderer);
      const room = new RoomEnvironment();
      try { environment = pmrem.fromScene(room, .04); }
      finally { room.dispose(); }
      scene.environment = environment.texture;
      const moduleUrl = new URL('brand-model.js', document.baseURI);
      moduleUrl.searchParams.set('v', window.FA_ASSET_V || '365');
      const { acquireBrandModel } = await import(moduleUrl.href);
      const acquired = await acquireBrandModel(THREE, GLTFLoader);
      if (disposed || !boot.isConnected) { acquired.release(); return; }
      lease = acquired; pivot.add(lease.root); pivot.scale.setScalar(2.6);
      wrap.append(canvas);
      let fittedWidth = 0, fittedHeight = 0;
      function fit() {
        if (disposed) return;
        const w = wrap.clientWidth, h = wrap.clientHeight;
        if (!w || !h || w === fittedWidth && h === fittedHeight) return;
        fittedWidth = w; fittedHeight = h;
        renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); draw();
      }
      fit();
      pivot.rotation.set(.065, angle, 0);
      // Parsing/decoding is shared by brand-model.js; GPU upload is per renderer.
      // Upload each texture once while the presentation remains static/hidden.
      const textures = new Set();
      lease.root.traverse(node => {
        for (const material of [node.material].flat().filter(Boolean)) {
          for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
        }
      });
      for (const texture of textures) {
        if (disposed || !boot.isConnected) return;
        renderer.initTexture(texture);
        await settleFrame();
      }
      if (disposed || !boot.isConnected) return;
      if (renderer.compileAsync) await renderer.compileAsync(scene, camera);
      else renderer.compile(scene, camera);
      if (disposed || !boot.isConnected) return;
      loaded = true;
      draw(); // The first actual upload/draw finishes before any visible motion.
      await settleFrame();
      if (disposed || !boot.isConnected) return;
      await settleFrame();
      if (disposed || !boot.isConnected) return;
      resize = new ResizeObserver(fit); resize.observe(wrap);
      boot.classList.add('boot-has-3d');
      boot.dataset.modelQuality = 'original-2k-4k';
      if (controller.preview) {
        button = document.createElement('button'); button.type = 'button'; button.className = 'boot-spin-control';
        label(); button.addEventListener('click', toggle); boot.querySelector('.boot-loading').before(button);
      }
      publishPrepared();
      if (boot.dataset.visualReady === 'true') reveal();
    } catch (error) {
      if (disposed || !boot.isConnected) return;
      fallback();
      console.warn('Modèles originaux indisponibles ; image de repli conservée.', error);
    }
  })();
}
