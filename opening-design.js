/* Authored opening scene for the new interface, 2026-11-01.
   A single arena background spans the invitation, energy and master assembly.
   The 8.2s energy movement settles into the same shot for the final title.
   This module owns no animation loop, media, or WebGL resources. */
(function (root) {
  'use strict';
  const duration = 8.2;
  const clamp = value => Math.max(0, Math.min(1, value));
  const ramp = (time, start, end) => {
    const p = clamp((time - start) / (end - start));
    return p * p * (3 - 2 * p);
  };
  const particles = Object.freeze([
    [19, 76, 1.8, .8], [30, 82, 1.2, 1.7], [39, 72, 1.5, 2.5],
    [75, 77, 1.4, 1.2], [65, 85, 1.7, 2.2], [83, 66, 1.1, 3.0],
    [24, 54, 1.2, 2.8], [72, 53, 1.5, 3.5], [43, 66, 1.1, 1.4],
    [57, 73, 1.3, 3.1], [34, 62, 1.0, 3.8], [64, 61, 1.0, 4.0]
  ].map(([x, y, size, delay], id) => Object.freeze({id, x, y, size, delay, cyan: id % 4 === 1})));

  // Small spectator glints, placed on the seating in each original artwork.
  const standFlashes = Object.freeze([
    [560, 250, 337, 452], [584, 233, 350, 431], [612, 249, 374, 450], [637, 211, 374, 417],
    [666, 239, 389, 440], [685, 216, 426, 420], [766, 206, 432, 407], [778, 235, 436, 440],
    [899, 228, 518, 438], [913, 205, 520, 409], [994, 213, 576, 420], [1010, 245, 569, 448],
    [1046, 220, 590, 426], [1068, 252, 610, 459], [1105, 236, 628, 445], [1126, 263, 643, 472]
  ].map(([x, y, mobileX, mobileY], id) => Object.freeze({
    id, x: x / 1672 * 100, y: y / 941 * 100,
    mobileX: mobileX / 941 * 100, mobileY: mobileY / 1672 * 100,
    period: 6.2 + id * .39, delay: -id * .53
  })));

  // Both tracks run from the near end of the bridge towards the arena gate.
  // Coordinates follow the paving in each artwork, not the viewport edges.
  const bridgeTracks = Object.freeze([
    Object.freeze({id: 'desktop', viewBox: '0 0 1672 941', paths: Object.freeze([
      'M 730 650 L 808 357', 'M 944 650 L 865 357'
    ])}),
    Object.freeze({id: 'mobile', viewBox: '0 0 941 1672', paths: Object.freeze([
      'M 398 878 L 454 556', 'M 548 878 L 495 556'
    ])})
  ]);

  function sample(time, {reducedMotion = false} = {}) {
    const t = reducedMotion ? duration : Math.max(0, Math.min(duration, Number.isFinite(time) ? time : 0));
    const handoff = ramp(t, 6.9, duration);
    const firstIn = ramp(t, .85, 1.8), firstOut = ramp(t, 5.5, 6.2);
    const secondIn = ramp(t, 2, 3.15), secondOut = ramp(t, 5.7, 6.5);
    const converge = ramp(t, 3.3, 6.8);
    return {
      time: t,
      phase: reducedMotion || t >= duration ? 'complete' : t < .85 ? 'approach'
        : t < 5.5 ? 'invitation' : t < 6.9 ? 'convergence' : 'handoff',
      sceneOpacity: 1,
      cameraScale: 1.11 - .06 * ramp(t, .1, 2.7) + .16 * ramp(t, 4.5, 7.8),
      cameraY: 1.2 * (1 - ramp(t, 0, 4.8)) - .65 * ramp(t, 5.4, 7.8),
      imageOpacity: .75 + .14 * ramp(t, .3, 2.5) + .06 * ramp(t, 5.3, 6.6),
      mistOpacity: .14 + .22 * ramp(t, .4, 4.5),
      standsOpacity: ramp(t, 6.65, duration),
      pathsOpacity: .37 * ramp(t, 1.4, 3.7) * (1 - ramp(t, 6.45, 7.6)),
      pathProgress: ramp(t, 1.9, 6.8),
      coreOpacity: .5 * ramp(t, 2.8, 6) * (1 - ramp(t, 6.6, 7.75)),
      coreScale: 1.25 - .65 * converge,
      firstOpacity: firstIn * (1 - firstOut),
      firstY: 9 * (1 - firstIn) - 3 * firstOut,
      secondOpacity: secondIn * (1 - secondOut),
      secondY: 12 * (1 - secondIn) - 4 * secondOut,
      particles: particles.map(p => {
        const progress = ramp(t, p.delay, 7.3);
        return {
          ...p,
          x: p.x + (50 - p.x) * progress * .76,
          y: p.y + (30 - p.y) * progress,
          opacity: Math.sin(Math.PI * progress) * .48 * (1 - handoff)
        };
      })
    };
  }
  const api = Object.freeze({duration, sample, particles, standFlashes, bridgeTracks});
  if (root) root.DesignOpeningScene = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : null);
