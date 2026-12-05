(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const dialog = byId('rulebook');
  const board = byId('board');
  byId('rules').addEventListener('click', () => dialog.showModal());
  byId('close-rules').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Tab' || event.key.startsWith('Arrow')) board.classList.add('keyboard');
  });
  document.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse' && !event.buttons) board.classList.remove('keyboard');
  });
  byId('start').addEventListener('pointerdown', () => board.classList.remove('keyboard'));

  const soundButton = byId('sound');
  let enabled = false;
  let audio;
  const tones = {
    start: [247, 370, 494], hit: [494, 740], miss: [155, 110],
    win: [370, 494, 622, 740], lose: [247, 196, 123], pause: [330, 247]
  };
  function chime(name) {
    if (!enabled || !audio || audio.state !== 'running') return;
    tones[name].forEach((frequency, index) => {
      const time = audio.currentTime + index * .083;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'sine';
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(.0001, time);
      gain.gain.exponentialRampToValueAtTime(.07, time + .012);
      gain.gain.exponentialRampToValueAtTime(.0001, time + .155);
      osc.connect(gain).connect(audio.destination);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
      osc.start(time);
      osc.stop(time + .165);
    });
  }
  soundButton.addEventListener('click', async () => {
    enabled = !enabled;
    if (enabled) {
      try {
        const Audio = window.AudioContext || window.webkitAudioContext;
        audio ??= new Audio();
        await audio.resume();
        chime('hit');
      } catch { enabled = false; }
    }
    soundButton.setAttribute('aria-pressed', String(enabled));
    soundButton.querySelector('span').textContent = window.HbitLanguage.tr(enabled ? 'Son activé' : 'Son coupé');
  });
  document.addEventListener('trace-sound', event => {
    if (tones[event.detail]) chime(event.detail);
  });

  // Le viseur suit l'inclusion ambrée dans le verre, même après recadrage.
  const canvas = byId('optics');
  const chamber = byId('chamber');
  const cover = chamber.closest('.cover');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const fullTurn = 2 * Math.PI;
  let width = 0, height = 0, scale = 1, offsetX = 0, offsetY = 0;
  let pointer = null, frame = 0, inView = false, lastDraw = 0;

  const sceneCaption = byId('trace-scene-caption');
  const sceneStatus = byId('trace-scene-status');
  const wording = window.HbitLanguage.t;
  const foundLabel = wording('Altération repérée','Alteration detected','发现改动');
  const travelMs = 2620;
  const fadeMs = 660;
  let sceneBeginning = null;
  let sceneConsumed = false;
  let sceneFound = false;

  function stopScene() {
    sceneBeginning = null;
    sceneFound = false;
    pointer = null;
    sceneCaption.hidden = true;
    sceneStatus.textContent = '';
    cover.dataset.traceScene = 'settled';
    ctx.clearRect(0, 0, width, height);
  }

  function drawScene(time, flaw) {
    if (sceneBeginning === null || time < sceneBeginning) return null;
    const elapsed = time - sceneBeginning;
    if (elapsed >= travelMs + fadeMs) {
      stopScene();
      return null;
    }
    const t = Math.min(1, elapsed / travelMs);
    if (!sceneFound && t >= .79) {
      sceneFound = true;
      cover.dataset.traceScene = 'revealed';
      sceneCaption.textContent = foundLabel;
      sceneCaption.hidden = false;
      sceneStatus.textContent = foundLabel;
    }
    if (elapsed >= travelMs && cover.dataset.traceScene !== 'fading') {
      cover.dataset.traceScene = 'fading';
    }
    const u = Math.max(0, Math.min(1, (t - .05) / .64));
    const eased = u*u*(3-2*u);
    const start = scenePoint(.803,.556);
    const x = start.x + (flaw.x - start.x) * eased;
    const y = start.y + (flaw.y - start.y) * eased;
    const radius = Math.max(35, Math.min(82, width * .126)) * (.68 + .32 * eased);
    return {t,x,y,radius};
  }

  function sceneEffects(lens, flaw) {
    const {t,x,y,radius} = lens;
    const amber = Math.max(0, Math.min(1, (t-.59)/.34));
    // No beam or painted crack in the glass: the zoom shows the original pixels.
    const glow = ctx.createRadialGradient(x,y,0,x,y,radius*1.5);
    glow.addColorStop(0, amber > .73 ? '#ffa55650' : '#40bde842');
    glow.addColorStop(1,'#00000000');
    ctx.fillStyle = glow;
    ctx.fillRect(x-radius*1.5,y-radius*1.5,radius*3,radius*3);
    ring(x,y,radius+8,-2.8,-2.8+(1.75+2.65*amber),amber>.6?'#ffd293':'#91ebff',2.2);
    ring(x,y,radius+8,.62,1.48+amber,'#bbeeffa0',1.8);
    if (sceneFound) {
      const room = sceneCaption.offsetWidth/2+12;
      sceneCaption.style.left = `${Math.max(room,Math.min(width-room,flaw.x))}px`;
      sceneCaption.style.top = `${Math.max(4,Math.min(height-26,flaw.y+radius+13))}px`;
    }
  }

  function scenePoint(x, y) {
    return {
      x: offsetX + chamber.naturalWidth * scale * x,
      y: offsetY + chamber.naturalHeight * scale * y
    };
  }

  function measure() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height || !chamber.naturalWidth) return;
    width = rect.width;
    height = rect.height;
    const pixelRatio = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    scale = Math.max(width / chamber.naturalWidth, height / chamber.naturalHeight);
    const [alignX, alignY] = getComputedStyle(chamber).objectPosition.split(' ').map(parseFloat);
    offsetX = (width - chamber.naturalWidth * scale) * alignX / 100;
    offsetY = (height - chamber.naturalHeight * scale) * alignY / 100;
    pointer = null;
    draw(performance.now());
  }

  function ring(x, y, radius, from, to, color, stroke = 1) {
    ctx.beginPath();
    ctx.arc(x, y, radius, from, to);
    ctx.strokeStyle = color;
    ctx.lineWidth = stroke;
    ctx.stroke();
  }

  function draw(time) {
    if (!width || !height || !chamber.complete || !chamber.naturalWidth) return;
    ctx.clearRect(0, 0, width, height);
    const flaw = scenePoint(.846, .452);
    const scene = drawScene(time, flaw);
    const lens = scene ?? pointer;
    if (!lens) return;
    const x = lens?.x ?? flaw.x, y = lens?.y ?? flaw.y;
    const radius = scene?.radius ?? (pointer ? Math.min(69, width * .087) : Math.max(16, Math.min(31, width * .04)));
    const turn = sceneFound ? .3 : time * .00013;
    if (lens) {
      // La loupe échantillonne le même master que l'image de fond, au point visé.
      const zoom = scale * 1.82;
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, fullTurn);
      ctx.clip();
      ctx.drawImage(chamber, x - (x - offsetX) / scale * zoom,
        y - (y - offsetY) / scale * zoom, chamber.naturalWidth * zoom, chamber.naturalHeight * zoom);
      ctx.restore();
      ring(x, y, radius, 0, fullTurn, '#09141ad0', 4);
    }
    ring(x, y, radius, 0, fullTurn, lens ? '#a9eafd9e' : '#b2f1fb5c');
    for (let i = 0; i < 3; i++) {
      const angle = turn + i * fullTurn / 3;
      ring(x, y, radius + 3, angle, angle + .58, i === 1 ? '#f1c78fc7' : '#c4f5ffbb', 1.5);
    }
    if (lens) {
      for (let i = 0; i < 32; i++) {
        const angle = i * fullTurn / 32;
        const len = i % 4 === 0 ? 5 : 2;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(angle) * (radius + 6), y + Math.sin(angle) * (radius + 6));
        ctx.lineTo(x + Math.cos(angle) * (radius + 6 + len), y + Math.sin(angle) * (radius + 6 + len));
        ctx.strokeStyle = i % 4 === 0 ? '#e2c49a' : '#8dd6e799';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    if (scene) sceneEffects(scene, flaw);
    // Reflets du viseur manuel uniquement, pas de tracé ajouté dans la scène d'accueil.
    for (let i = 0; !scene && i < 3; i++) {
      const t = (time * .00016 + i / 3) % 1;
      const point = scenePoint(.822 + t * .057, .526 - t * .176);
      ctx.globalAlpha = .52 * Math.sin(Math.PI * t);
      ctx.fillStyle = '#ffe2aa';
      ctx.fillRect(point.x, point.y, 2, 1.4);
    }
    ctx.globalAlpha = 1;
  }

  function animate(time) {
    if (time - lastDraw >= 1000 / 30) {
      draw(time);
      lastDraw = time;
    }
    if (sceneBeginning !== null) frame = requestAnimationFrame(animate);
  }
  function sync() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (!inView || document.hidden || byId('home').hidden) {
      if (sceneBeginning !== null) stopScene();
      return;
    }
    if (!width || !height || !chamber.complete || !chamber.naturalWidth) return;
    if (reducedMotion.matches) {
      sceneConsumed = true;
      stopScene();
      return;
    }
    if (!sceneConsumed) {
      sceneConsumed = true;
      pointer = null;
      sceneBeginning = performance.now() + 260;
      cover.dataset.traceScene = 'running';
    }
    draw(performance.now());
    if (sceneBeginning !== null) frame = requestAnimationFrame(animate);
  }
  function pointLens(event) {
    if (sceneBeginning !== null) return;
    const inscription = byId('lens-inscription');
    if (event.target.closest('.cover-copy')) {
      pointer = null;
      inscription.hidden = true;
      draw(performance.now());
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    const flaw = scenePoint(.846, .452);
    const near = Math.hypot(x - flaw.x, y - flaw.y) < Math.max(40, Math.min(82, width * .10));
    inscription.hidden = !near || !inscription.textContent;
    if (reducedMotion.matches) return;
    pointer = x >= 0 && x < width && y >= 0 && y < height ? { x, y } : null;
    draw(performance.now());
  }
  new MutationObserver(() => {
    if (byId('home').hidden) sceneConsumed = false;
    sync();
  }).observe(byId('home'), {attributes:true,attributeFilter:['hidden']});
  cover.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse' || event.buttons) pointLens(event);
  });
  cover.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse') pointLens(event);
  });
  cover.addEventListener('pointerup', event => {
    if (event.pointerType !== 'mouse') { pointer = null; draw(performance.now()); }
  });
  function leaveGlass() {
    pointer = null;
    byId('lens-inscription').hidden = true;
    if (sceneBeginning === null) draw(performance.now());
  }
  cover.addEventListener('pointercancel', leaveGlass);
  cover.addEventListener('pointerleave', leaveGlass);
  new ResizeObserver(measure).observe(chamber);
  new IntersectionObserver(entries => {
    inView = entries[0].isIntersecting;
    sync();
  }).observe(cover);
  reducedMotion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  if (chamber.complete) { measure(); sync(); }
  else chamber.addEventListener('load', () => { measure(); sync(); }, { once:true });
})();
