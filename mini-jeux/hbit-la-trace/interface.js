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
    draw(0);
  }

  function ring(x, y, radius, from, to, color, stroke = 1) {
    ctx.beginPath();
    ctx.arc(x, y, radius, from, to);
    ctx.strokeStyle = color;
    ctx.lineWidth = stroke;
    ctx.stroke();
  }

  function draw(time) {
    if (!width || !height || !chamber.complete) return;
    ctx.clearRect(0, 0, width, height);
    const flaw = scenePoint(.846, .452);
    const x = pointer?.x ?? flaw.x, y = pointer?.y ?? flaw.y;
    const radius = pointer ? Math.min(69, width * .087) : Math.max(16, Math.min(31, width * .04));
    const turn = time * .00013;
    if (pointer) {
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
    ring(x, y, radius, 0, fullTurn, pointer ? '#a9eafd9e' : '#b2f1fb5c');
    for (let i = 0; i < 3; i++) {
      const angle = turn + i * fullTurn / 3;
      ring(x, y, radius + 3, angle, angle + .58, i === 1 ? '#f1c78fc7' : '#c4f5ffbb', 1.5);
    }
    if (pointer) {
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
    // Les reflets remontent la fracture entre les deux pointes de l'éclat.
    for (let i = 0; i < 3; i++) {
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
    frame = requestAnimationFrame(animate);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (!inView || document.hidden) return;
    if (reducedMotion.matches) { pointer = null; draw(0); }
    else frame = requestAnimationFrame(animate);
  }
  function pointLens(event) {
    const inscription = byId('lens-inscription');
    if (event.target.closest('.cover-copy')) {
      pointer = null;
      inscription.hidden = true;
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    const flaw = scenePoint(.846, .452);
    const near = Math.hypot(x - flaw.x, y - flaw.y) < Math.max(40, Math.min(82, width * .10));
    inscription.hidden = !near || !inscription.textContent;
    if (reducedMotion.matches) return;
    pointer = x >= 0 && x < width && y >= 0 && y < height ? { x, y } : null;
  }
  cover.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse' || event.buttons) pointLens(event);
  });
  cover.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse') pointLens(event);
  });
  cover.addEventListener('pointerup', event => {
    if (event.pointerType !== 'mouse') pointer = null;
  });
  function leaveGlass() { pointer = null; byId('lens-inscription').hidden = true; }
  cover.addEventListener('pointercancel', leaveGlass);
  cover.addEventListener('pointerleave', leaveGlass);
  new ResizeObserver(measure).observe(chamber);
  new IntersectionObserver(entries => {
    inView = entries[0].isIntersecting;
    sync();
  }).observe(cover);
  reducedMotion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  if (chamber.complete) measure();
  else chamber.addEventListener('load', measure, { once:true });
})();
