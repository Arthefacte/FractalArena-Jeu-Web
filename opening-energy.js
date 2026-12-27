/* Arena awakening. Authored light, one impact and a continuing orbital glow.
   The parent cinematic owns time. No RAF, timer, random state or media here. */
(function (root) {
  'use strict';
  const duration = 8.2, TAU = Math.PI * 2;
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = (t, a, b) => { const p = clamp((t - a) / (b - a)); return p * p * (3 - 2 * p); };
  const fract = x => x - Math.floor(x);
  const hash = n => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453123);
  const amber = '255,166,63', cyan = '68,218,235';
  const lanes = Object.freeze(Array.from({length: 10}, (_, id) => Object.freeze({
    id, angle: TAU * id / 10 + .24, twist: (id % 2 ? -1 : 1) * (1.12 + hash(id + 12) * .65),
    phase: hash(id + 31), speed: .12 + hash(id + 52) * .035,
    color: id % 3 === 1 ? cyan : amber, width: .7 + hash(id + 67) * .65
  })));
  const motes = Object.freeze(Array.from({length: 460}, (_, id) => Object.freeze({
    id, lane: id % lanes.length, phase: hash(id + 100), speed: .12 + hash(id + 510) * .22,
    spread: hash(id + 920) - .5, size: .5 + hash(id + 1400) * 1.8,
    depth: hash(id + 1930), color: id % 3 === 1 ? cyan : amber
  })));

  function sample(time, {reducedMotion = false, mobile = false} = {}) {
    const t = Math.max(0, Number.isFinite(time) ? time : 0);
    const enter = smooth(t, .35, 1.35), charge = smooth(t, 4.3, 6.35);
    const release = smooth(t, 6.38, 6.82), exit = 1 - smooth(t, 7.25, duration);
    const impactProgress = clamp((t - 6.38) / 1.02);
    return {
      time: t, reducedMotion: !!reducedMotion, mobile: !!mobile,
      active: !reducedMotion && t > .35,
      phase: reducedMotion ? 'complete' : t >= duration ? 'ambient' : t < .35 ? 'still' : t < 4.3 ? 'gather'
        : t < 6.38 ? 'charge' : t < 7.4 ? 'impact' : 'handoff',
      originX: .5, originY: .36, enter, charge, release, exit,
      ambient: reducedMotion ? 0 : smooth(t, 6.65, duration),
      flow: enter * (1 - smooth(t, 6.35, 6.95)),
      speed: t * .12 + t * t * .013 + charge * .34,
      ring: smooth(t, 1.15, 2.65) * (1 - smooth(t, 6.4, 7.05)),
      impactProgress,
      impact: t >= 6.38 && t < 7.4 ? Math.pow(1 - impactProgress, .7) : 0,
      flash: Math.exp(-Math.pow((t - 6.43) / .16, 2)) * .33,
      particleCount: mobile ? 260 : 460,
      ribbonCount: mobile ? 8 : 10,
      ringCount: mobile ? 4 : 5
    };
  }

  // Curves enter from the lower edges and converge behind the assembled token.
  // The flatter projection concentrates the original streams below the central copy.
  function point(u, lane, state, w, h, spread = 0) {
    const p = clamp(u), remaining = Math.pow(1 - p, 1.24);
    const angle = lane.angle + lane.twist * p + state.time * .045 * (lane.id % 2 ? -1 : 1);
    const rx = w * (.77 + spread * .14), ry = h * (.42 + spread * .07);
    const ribbonLift = Math.sin(p * Math.PI) * Math.sin(p * 5.5 + lane.phase * TAU + state.time * .55);
    return {
      x: w * state.originX + Math.cos(angle) * rx * remaining + ribbonLift * w * .045,
      y: h * state.originY + Math.sin(angle) * ry * remaining + Math.pow(remaining, 2) * h * .16
        + Math.sin(p * Math.PI) * spread * h * .085
    };
  }
  function path(ctx, points) {
    ctx.beginPath();
    points.forEach((p, index) => index ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
  }
  function stroke(ctx, color, alpha, width) {
    if (alpha <= 0) return;
    ctx.strokeStyle = `rgba(${color},${Math.max(0, Math.min(1, alpha))})`;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function halo(ctx, x, y, radius, color, alpha, squash = 1) {
    if (alpha <= .001 || radius <= 0) return;
    ctx.save();ctx.translate(x, y);ctx.scale(1, squash);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    g.addColorStop(0, `rgba(${color},${alpha})`);
    g.addColorStop(.18, `rgba(${color},${alpha * .62})`);
    g.addColorStop(.52, `rgba(${color},${alpha * .17})`);
    g.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = g;ctx.fillRect(-radius, -radius, radius * 2, radius * 2);ctx.restore();
  }

  function drawAmbient(ctx, cx, cy, unit, state) {
    if (state.ambient <= .001) return;
    const t = state.time - 6.65;
    ctx.save();ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = state.ambient;ctx.lineCap = 'round';
    halo(ctx, cx, cy, unit * .29, amber, .15 + .025 * Math.sin(t * .8), .72);
    halo(ctx, cx, cy, unit * .21, cyan, .11 + .02 * Math.cos(t * .65), .9);

    // Three moving, broken orbits keep the token alive without another flash.
    for (let ring = 0; ring < 3; ring++) {
      const radius = unit * (.12 + ring * .043);
      const rotation = t * (.22 + ring * .07) * (ring % 2 ? -1 : 1) + ring * 1.3;
      const color = ring % 2 ? cyan : amber;
      ctx.save();ctx.translate(cx, cy);ctx.rotate((ring - 1) * .22);
      for (let arc = 0; arc < 3; arc++) {
        const angle = rotation + arc * TAU / 3;
        ctx.beginPath();ctx.ellipse(0, 0, radius, radius * (.48 + ring * .1), 0, angle, angle + 1.08);
        stroke(ctx, color, .055, unit * .025);
        stroke(ctx, color, .17, unit * .008);
        stroke(ctx, color, .65, Math.max(1, unit * .0017));
      }
      ctx.restore();
    }

    // Sparks follow continuous orbits rather than restarting the opening burst.
    const count = state.mobile ? 52 : 86;
    for (let i = 0; i < count; i++) {
      const p = motes[i], radius = unit * (.13 + p.depth * .22);
      const angle = p.phase * TAU + t * (.12 + p.speed * .65) * (i % 2 ? -1 : 1);
      const squash = .45 + p.depth * .25, trail = .025 + p.depth * .065;
      const x = cx + Math.cos(angle) * radius, y = cy + Math.sin(angle) * radius * squash;
      const alpha = (.32 + p.depth * .48) * (.8 + .2 * Math.sin(t * .8 + p.phase * TAU));
      ctx.beginPath();ctx.moveTo(cx + Math.cos(angle - trail) * radius, cy + Math.sin(angle - trail) * radius * squash);
      ctx.lineTo(x, y);
      stroke(ctx, p.color, alpha * .18, p.size * 3);
      stroke(ctx, p.color, alpha, Math.max(.7, p.size * .65));
      if (p.depth > .82) halo(ctx, x, y, unit * .012, p.color, alpha * .35);
    }
    ctx.restore();
  }

  function draw(ctx, width, height, time, options = {}) {
    const w = Number.isFinite(width) ? Math.max(0, width) : 0;
    const h = Number.isFinite(height) ? Math.max(0, height) : 0;
    const s = sample(time, options);
    ctx.clearRect(0, 0, w, h);
    if (!s.active || !w || !h) return s;
    const cx = w * s.originX, cy = h * s.originY, unit = Math.min(w, h);
    if (s.exit > 0) {
    ctx.save();ctx.globalCompositeOperation = 'lighter';ctx.lineCap = 'round';ctx.lineJoin = 'round';
    ctx.globalAlpha = s.exit;

    // Air has volume; light spills along the arena, while the corners stay dark.
    halo(ctx, cx, cy + unit * .04, unit * (.3 + s.charge * .12), amber,
      s.enter * (.12 + s.charge * .2) * (1 - s.release), .56);
    halo(ctx, cx - unit * .05, cy - unit * .025, unit * .22, cyan,
      s.enter * (.07 + s.charge * .09) * (1 - s.release), .8);

    // Wide, layered ribbons: broad translucent body, luminous spine and moving crest.
    for (let i = 0; s.flow > 0 && i < s.ribbonCount; i++) {
      const lane = lanes[i];
      const head = fract(s.speed + lane.phase);
      const length = .26 + s.charge * .2;
      const tail = Math.max(0, head - length), points = [];
      const envelope = Math.sin(Math.PI * clamp(head * 1.08)) * s.flow;
      for (let k = 0; k <= 34; k++) points.push(point(tail + (head - tail) * k / 34, lane, s, w, h));
      const broad = unit * .014 * lane.width * (1 + s.charge * .5);
      path(ctx, points);stroke(ctx, lane.color, envelope * .07, broad * 4.8);
      stroke(ctx, lane.color, envelope * .13, broad * 2.6);
      stroke(ctx, lane.color, envelope * .38, broad);
      stroke(ctx, lane.color, envelope * .83, Math.max(1.4, broad * .23));
      // A second stream winds near the main ribbon, giving it depth and turbulence.
      const inner = points.map((p, k) => ({x: p.x + Math.sin(k * .28 + s.time * 2 + i) * broad * .48,
        y: p.y + Math.cos(k * .23 + i) * broad * .38}));
      path(ctx, inner);stroke(ctx, lane.color, envelope * .28, Math.max(1, broad * .15));
      const tip = points[points.length - 1];
      halo(ctx, tip.x, tip.y, broad * 3.5, lane.color, envelope * .22);
    }

    // Hundreds of deterministic sparks travel with trails, in separate depth planes.
    for (let i = 0; s.flow > 0 && i < s.particleCount; i++) {
      const p = motes[i], lane = lanes[p.lane];
      const progress = fract(p.phase + s.time * p.speed + s.charge * .43);
      const opacity = Math.sin(Math.PI * progress) * s.flow * (.24 + p.depth * .6);
      if (opacity <= .005) continue;
      const pos = point(progress, lane, s, w, h, p.spread);
      const trail = point(Math.max(0, progress - (.006 + p.depth * .026) * (1 + s.charge * 1.8)), lane, s, w, h, p.spread);
      ctx.beginPath();ctx.moveTo(trail.x, trail.y);ctx.lineTo(pos.x, pos.y);
      stroke(ctx, p.color, opacity * .27, p.size * (2.8 + p.depth * 2));
      stroke(ctx, p.color, opacity, Math.max(.65, p.size * (.55 + p.depth * .45)));
      if (p.depth > .86) {
        ctx.fillStyle = `rgba(${p.color},${opacity})`;
        ctx.fillRect(pos.x - p.size * .65, pos.y - p.size * .65, p.size * 1.3, p.size * 1.3);
      }
    }

    // Broken rings rotate around the actual arena, tightening under the charge.
    for (let ring = 0; s.ring > 0 && ring < s.ringCount; ring++) {
      const r = unit * (.08 + ring * .038) * (1.12 - s.charge * .22);
      const rotation = s.time * (.38 + ring * .14) * (ring % 2 ? -1 : 1) + ring * .72;
      const color = ring % 2 ? cyan : amber;
      const alpha = s.ring * (.38 + s.charge * .42) * (1 - ring * .09);
      ctx.save();ctx.translate(cx, cy);ctx.rotate((ring - 2) * .055);
      for (let arc = 0; arc < 4; arc++) {
        const a = rotation + arc * TAU / 4;
        ctx.beginPath();ctx.ellipse(0, (ring - 2) * unit * .007, r, r * (.36 + ring * .025), 0, a, a + .78 + s.charge * .21);
        stroke(ctx, color, alpha * .13, unit * .023);
        stroke(ctx, color, alpha * .35, unit * .007);
        stroke(ctx, color, alpha, Math.max(1.2, unit * .0022));
      }
      ctx.restore();
    }

    // Charged aperture: two vertical, curved flares and a warm heart, never white.
    const charged = smooth(s.time, 4.45, 6.24) * (1 - smooth(s.time, 6.36, 6.72));
    halo(ctx, cx, cy, unit * (.1 + charged * .15), amber, charged * .43, .72);
    if (charged > .001) {
      ctx.save();ctx.translate(cx, cy);
      for (let side = -1; side <= 1; side += 2) {
        ctx.beginPath();ctx.moveTo(side * unit * .015, unit * .09);
        ctx.bezierCurveTo(side * unit * .13, unit * .015, side * unit * .045, -unit * .13,
          side * unit * .012, -unit * .2 * charged);
        stroke(ctx, side < 0 ? amber : cyan, charged * .08, unit * .06);
        stroke(ctx, side < 0 ? amber : cyan, charged * .28, unit * .018);
        stroke(ctx, side < 0 ? amber : cyan, charged * .7, unit * .003);
      }
      ctx.restore();
    }

    // One expanding pressure front. A thick annulus and debris share one radius.
    if (s.impact > 0) {
      const p = s.impactProgress, travel = 1 - Math.pow(1 - p, 2.7);
      const radius = unit * .045 + Math.hypot(w, h) * .94 * travel;
      const band = unit * (.017 + (1 - p) * .042);
      ctx.save();ctx.translate(cx, cy);ctx.scale(1, .63);
      const g = ctx.createRadialGradient(0, 0, Math.max(0, radius - band * 2.8), 0, 0, radius + band);
      g.addColorStop(0, `rgba(${cyan},0)`);
      g.addColorStop(.35, `rgba(${cyan},${s.impact * .08})`);
      g.addColorStop(.71, `rgba(${amber},${s.impact * .38})`);
      g.addColorStop(.83, `rgba(${amber},${s.impact * .88})`);
      g.addColorStop(.9, `rgba(${cyan},${s.impact * .42})`);
      g.addColorStop(1, `rgba(${cyan},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();ctx.arc(0, 0, radius + band, 0, TAU);ctx.fill();ctx.restore();
      const shards = s.mobile ? 65 : 110;
      for (let i = 0; i < shards; i++) {
        const a = TAU * hash(i + 3330), reach = radius * (.66 + hash(i + 3400) * .55);
        const length = unit * (.025 + hash(i + 3580) * .075) * Math.sin(Math.PI * p);
        const x = Math.cos(a), y = Math.sin(a) * .63;
        ctx.beginPath();ctx.moveTo(cx + x * (reach - length), cy + y * (reach - length));
        ctx.lineTo(cx + x * reach, cy + y * reach);
        stroke(ctx, i % 3 ? amber : cyan, s.impact * (.3 + hash(i + 3620) * .55), .8 + hash(i + 3700) * 2.2);
      }
    }
    halo(ctx, cx, cy, unit * .5, amber, s.flash, .66);
    ctx.restore();
    }
    drawAmbient(ctx, cx, cy, unit, s);
    return s;
  }

  function fit(width, height, deviceRatio = 1) {
    const w = Math.max(0, Number.isFinite(width) ? width : 0);
    const h = Math.max(0, Number.isFinite(height) ? height : 0);
    const mobile = w <= 640, budget = mobile ? 750000 : 2000000;
    const dpr = Math.min(1.5, Math.max(.1, Number.isFinite(deviceRatio) ? deviceRatio : 1), Math.sqrt(budget / Math.max(1, w * h)));
    return {width: w, height: h, mobile, dpr, pixelWidth: Math.max(1, Math.floor(w * dpr)), pixelHeight: Math.max(1, Math.floor(h * dpr))};
  }

  const api = Object.freeze({duration, sample, draw, fit, lanes, motes});
  if (root) {
    root.OpeningEnergyScene = api;
    root.OpeningEnergy = function OpeningEnergy({time = 0, reducedMotion = false, frameRef, mirrorRefs = [], flowRef}) {
      const {useRef, useLayoutEffect, createElement} = root.React;
      const canvasRef = useRef(null), renderer = useRef(null), latest = useRef({time, reducedMotion});
      latest.current = {time, reducedMotion};
      useLayoutEffect(() => {
        const canvas = canvasRef.current, ctx = canvas && canvas.getContext('2d', {alpha: true});
        if (!ctx) return undefined;
        // Reuse the exact rendered logo frame on the two foreground pillars.
        // Two small raster copies add no particle simulation or animation clock.
        const mirrors = mirrorRefs.map(ref => {
          const node = ref.current, context = node && node.getContext('2d', {alpha: true});
          return context ? {canvas: node, ctx: context, dimensions: fit(0, 0)} : null;
        }).filter(Boolean);
        const flow = flowRef?.current;
        const flowLanes = flow ? Array.from(flow.querySelectorAll('[data-flow-side]'), lane => ({
          side: Number(lane.dataset.flowSide), paths: Array.from(lane.querySelectorAll('path'))
        })) : [];
        let flowLayoutDirty = true;
        const placeFlow = () => {
          const box = flow.getBoundingClientRect(), origin = canvas.getBoundingClientRect();
          if (!box.width || !box.height) return;
          flow.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
          const end = {x: origin.left + origin.width * .5 - box.left,
            y: origin.top + origin.height * .36 - box.top};
          for (const lane of flowLanes) {
            const anchor = mirrors[lane.side]?.canvas.getBoundingClientRect();
            if (!anchor) continue;
            const start = {x: anchor.left + anchor.width * .5 - box.left,
              y: anchor.top + anchor.height * .36 - box.top};
            const rise = start.y - end.y;
            const path = `M ${start.x} ${start.y} C ${start.x} ${start.y - rise * .46} `
              + `${end.x + (start.x - end.x) * .65} ${end.y + rise * .28} ${end.x} ${end.y}`;
            lane.paths.forEach(node => node.setAttribute('d', path));
          }
          flowLayoutDirty = false;
        };
        let disposed = false, dimensions = fit(0, 0), observer = null, paintTime = latest.current.time;
        let mirrorClear = false;
        const paint = (nextTime = paintTime) => {
          if (disposed) return;
          paintTime = nextTime;
          ctx.setTransform(dimensions.dpr, 0, 0, dimensions.dpr, 0, 0);
          const state = draw(ctx, dimensions.width, dimensions.height, paintTime,
            {reducedMotion: latest.current.reducedMotion, mobile: dimensions.mobile});
          canvas.dataset.energyPhase = state.phase;
          canvas.dataset.energyTime = state.time.toFixed(3);
          canvas.dataset.energyQuality = dimensions.mobile ? 'mobile' : 'desktop';
          canvas.dataset.energyDpr = dimensions.dpr.toFixed(3);
          for (const mirror of mirrors) {
            const size = mirror.dimensions, target = mirror.ctx;
            target.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
            if (state.active || !mirrorClear) target.clearRect(0, 0, size.width, size.height);
            const unit = Math.min(dimensions.width, dimensions.height);
            if (state.active && unit > 0 && size.width > 0 && size.height > 0) {
              const scale = Math.min(size.width, size.height) / unit;
              const width = dimensions.width * scale, height = dimensions.height * scale;
              target.drawImage(canvas, size.width * state.originX - width * state.originX,
                size.height * state.originY - height * state.originY, width, height);
            }
            mirror.canvas.dataset.energyPhase = state.phase;
            mirror.canvas.dataset.energyTime = state.time.toFixed(3);
          }
          mirrorClear = !state.active;
          if (flow) {
            // Follow the moving composition during the approach, then only
            // remeasure on resize. Pulses share the existing 30 Hz idle clock.
            if (state.ambient > 0 && (flowLayoutDirty || paintTime <= duration)) placeFlow();
            flow.style.opacity = String(state.ambient);
            flow.style.setProperty('--flow-travel', `${-(paintTime - 6.65) * 14}px`);
            flow.dataset.flowTime = state.time.toFixed(3);
          }
        };
        const resize = () => {
          if (disposed) return;
          flowLayoutDirty = true;
          mirrorClear = false;
          const box = canvas.getBoundingClientRect();
          dimensions = fit(box.width, box.height, root.devicePixelRatio || 1);
          if (canvas.width !== dimensions.pixelWidth) canvas.width = dimensions.pixelWidth;
          if (canvas.height !== dimensions.pixelHeight) canvas.height = dimensions.pixelHeight;
          for (const mirror of mirrors) {
            const box = mirror.canvas.getBoundingClientRect();
            const size = mirror.dimensions = fit(box.width, box.height, root.devicePixelRatio || 1);
            if (mirror.canvas.width !== size.pixelWidth) mirror.canvas.width = size.pixelWidth;
            if (mirror.canvas.height !== size.pixelHeight) mirror.canvas.height = size.pixelHeight;
          }
          paint();
        };
        // The existing parent clock continues after React's final title settles.
        // Limit the ambient canvas to 30 fps without adding a RAF or timer.
        const tick = nextTime => {
          if (Math.floor(nextTime * 30) !== Math.floor(paintTime * 30)) paint(nextTime);
        };
        renderer.current = () => tick(latest.current.time);
        if (frameRef) frameRef.current = tick;
        if (root.ResizeObserver) {
          observer = new root.ResizeObserver(resize); observer.observe(canvas);
          mirrors.forEach(mirror => observer.observe(mirror.canvas));
        }
        else root.addEventListener('resize', resize);
        resize();
        return () => {
          disposed = true;renderer.current = null;
          if (frameRef?.current === tick) frameRef.current = null;
          if (observer) observer.disconnect();else root.removeEventListener('resize', resize);
          ctx.setTransform(1, 0, 0, 1, 0, 0);ctx.clearRect(0, 0, canvas.width, canvas.height);
          canvas.width = 1;canvas.height = 1;
          mirrors.forEach(mirror => { mirror.canvas.width = 1; mirror.canvas.height = 1; });
          if (flow) flow.style.opacity = '0';
        };
      }, [frameRef]);
      useLayoutEffect(() => { if (renderer.current) renderer.current(); }, [time, reducedMotion]);
      return createElement('canvas', {ref: canvasRef, className: 'opening-energy', 'aria-hidden': 'true',
        'data-energy-reduced': String(!!reducedMotion), role: 'presentation'});
    };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : null);
