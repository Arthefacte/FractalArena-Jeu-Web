/* Mise en scène déterministe de « L’arène s’éveille ».
   Le temps est partagé par la caméra, les deux faces et les éléments d’interface. */
(function (root) {
  'use strict';
  const duration = 12;
  const idleAngularSpeed = 2 * Math.PI / 14;
  const clamp = value => Math.max(0, Math.min(1, value));
  const progress = (time, start, end) => clamp((time - start) / (end - start));
  const smooth = value => value * value * (3 - 2 * value);
  const blend = (from, to, value) => from + (to - from) * value;
  const ramp = (time, start, end) => smooth(progress(time, start, end));

  function sample(time, { reducedMotion = false } = {}) {
    const t = reducedMotion ? duration : Math.max(0, Number.isFinite(time) ? time : 0);
    const flip = ramp(t, 1.6, 3.3);
    const align = ramp(t, 3.3, 4);
    const dock = ramp(t, 4, 4.75);
    const settle = ramp(t, 9.2, 9.7);
    const after = Math.max(0, t - duration);
    const arc = .035 + .065 * Math.sin(Math.PI * flip);
    const bounce = progress(t, 4.75, 5);
    // Le rebond agit exclusivement sur le parent après le contact des dos.
    const recoil = Math.sin(2 * Math.PI * bounce) * Math.pow(1 - bounce, 2);
    // D'abord l'alignement des axes, ensuite seulement le contact des dos.
    // Une fois joints, les objets gardent leur pose locale et tournent ensemble.
    let rotationY = -.7 * align;
    rotationY -= (Math.PI - .7) * ramp(t, 5, 7);
    // Retour FA raccordé en position et vitesse à la rotation d'attente.
    // L'angle continue sans remise à zéro, y compris après la fin des titres.
    const returnProgress = progress(t, 7.35, 9.2);
    const returnTangent = returnProgress * returnProgress * (returnProgress - 1);
    rotationY -= Math.PI * smooth(returnProgress) + returnTangent * (9.2 - 7.35) * idleAngularSpeed;
    rotationY -= Math.max(0, t - 9.2) * idleAngularSpeed;
    const lightSweep = ramp(t, 0, .6);
    const pulse = progress(t, .15, 1.3);
    const contactGlow = .38 * ramp(t, 4.75, 4.83) * (1 - ramp(t, 4.83, 5.1));

    return {
      cityOpacity: blend(.36, .52, ramp(t, 0, .6))
        - .14 * ramp(t, .6, 1.6) + .10 * ramp(t, 9.2, 10.6),
      cityScale: blend(1.055, 1.1, ramp(t, 0, 1.6)) - .025 * ramp(t, 1.6, 4.75),
      pulseOpacity: pulse > 0 && pulse < 1 ? .28 * Math.pow(Math.sin(Math.PI * pulse), 2) : 0,
      // Le plancher maintient le canvas composé avant sa révélation (Mali).
      emblemOpacity: Math.max(.015, ramp(t, 0, .6)),
      modelScale: 2.6,
      cameraZ: 6,
      lookX: 0,
      lookY: 0,
      rotationY: reducedMotion ? -2 * Math.PI : rotationY || 0,
      rotationX: .04 * recoil || 0,
      rotationZ: .025 * Math.sin(Math.PI * flip) * (1 - align) || 0,
      modelY: reducedMotion ? 0 : .018 * Math.sin(after * .7) * ramp(after, 0, 2),
      modelZ: .03 * recoil || 0,
      liftProgress: ramp(t, 2.9, 5.7),
      // Offsets de la pose assemblée des masters ; angles locaux absolus.
      faX: -.62 * (1 - align) || 0,
      faY: arc * (1 - align),
      faZ: .45 * flip * (1 - dock),
      faRotationY: .12 * (1 - flip),
      fbX: .62 * (1 - align),
      fbY: -arc * (1 - align) || 0,
      fbZ: -.55 * flip * (1 - dock) || 0,
      // Le master FB porte son inscription sur -Z, à l'inverse du master FA.
      fbRotationY: blend(Math.PI - .12, 2 * Math.PI, flip),
      assemblyProgress: ramp(t, 3.3, 4.75),
      // Lueur après le contact, sans masquer l'arrivée des deux dos.
      contactGlow,
      keyIntensity: blend(.2, 3.1, lightSweep) - .25 * settle + .3 * contactGlow,
      rimIntensity: blend(.55, 2.1, ramp(t, .1, .8)) - .35 * settle + .65 * contactGlow,
      amberIntensity: blend(.35, 2.3, ramp(t, .15, .9)) - .45 * settle + .4 * contactGlow,
      titleOpacity: ramp(t, 9.2, 10.2),
      taglineOpacity: ramp(t, 9.9, 10.6),
      ctaOpacity: ramp(t, 10.5, duration),
      phase: t < .6 ? 'city' : t < 1.6 ? 'pieces' : t < 3.3 ? 'align'
        : t < 4.75 ? 'assembly' : t < 5 ? 'contact' : t < 9.2 ? 'faces'
        : t < duration ? 'reveal' : 'ready'
    };
  }

  const api = Object.freeze({ duration, sample });
  if (root) root.FA_CINE_AWAKENING = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : null);
