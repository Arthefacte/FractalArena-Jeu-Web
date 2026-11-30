/* Local 8136 choreography: the original faces approach inside one rotating
   assembly, join once, then brake into an uninterrupted, quiet rotation.
   The model and the atelier's original timeline stay untouched. */
(function (root, factory) {
  'use strict';
  const base = typeof module !== 'undefined' && module.exports
    ? require('../atelier-mobile/source-web/cine-awakening.js')
    : root.FA_CINE_AWAKENING;
  const api = factory(base);
  if (root) root.DesignOpeningAssembly = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : null, function (base) {
  'use strict';
  const TAU = Math.PI * 2;
  const duration = base.duration;
  const contactTime = 4.75;
  const accelerationEnd = 3.2;
  const decelerationEnd = contactTime + 1.15;
  const initialAngularSpeed = TAU * 1.3;
  const fastAngularSpeed = TAU * 2.4;
  const idleAngularSpeed = TAU / 14;
  const clamp = value => Math.max(0, Math.min(1, value));
  const smooth = value => value * value * (3 - 2 * value);
  const ramp = (time, start, end) => smooth(clamp((time - start) / (end - start)));
  // Exact integral of smoothstep. Integrating speed, rather than blending
  // angles, keeps the turn continuous at contact and throughout the braking.
  const integral = value => value ** 3 - value ** 4 / 2;
  const acceleratedAngle = accelerationEnd * (initialAngularSpeed + fastAngularSpeed) / 2;
  const contactAngle = acceleratedAngle + fastAngularSpeed * (contactTime - accelerationEnd);
  const brakingDuration = decelerationEnd - contactTime;
  const settledAngle = contactAngle + brakingDuration * (fastAngularSpeed + idleAngularSpeed) / 2;
  const finiteTime = value => Math.max(0, Number.isFinite(value) ? value : 0);

  function angleAt(time) {
    const t = finiteTime(time);
    if (t < accelerationEnd) {
      const u = t / accelerationEnd;
      return initialAngularSpeed * t
        + (fastAngularSpeed - initialAngularSpeed) * accelerationEnd * integral(u);
    }
    if (t < contactTime) return acceleratedAngle + fastAngularSpeed * (t - accelerationEnd);
    if (t < decelerationEnd) {
      const elapsed = t - contactTime, u = elapsed / brakingDuration;
      return contactAngle + fastAngularSpeed * elapsed
        + (idleAngularSpeed - fastAngularSpeed) * brakingDuration * integral(u);
    }
    return settledAngle + idleAngularSpeed * (t - decelerationEnd);
  }

  function angularSpeedAt(time) {
    const t = finiteTime(time);
    if (t < accelerationEnd)
      return initialAngularSpeed + (fastAngularSpeed - initialAngularSpeed) * ramp(t, 0, accelerationEnd);
    if (t < contactTime) return fastAngularSpeed;
    if (t < decelerationEnd)
      return fastAngularSpeed + (idleAngularSpeed - fastAngularSpeed) * ramp(t, contactTime, decelerationEnd);
    return idleAngularSpeed;
  }

  // Choose the initial phase once, so the FA face is front-on when Jouer
  // finishes appearing. Never reset or wrap the angle during the animation.
  const finalAngle = TAU * Math.ceil(angleAt(duration) / TAU);
  const initialAngle = finalAngle - angleAt(duration);

  function sample(time, options = {}) {
    const reducedMotion = !!options.reducedMotion;
    const t = reducedMotion ? duration : finiteTime(time);
    const original = base.sample(t, options);
    const align = ramp(t, 0, 3.35);
    const dock = ramp(t, 3.35, contactTime);
    const lateral = .62 * (1 - align);
    const vertical = .035 * (1 - align);
    // Align the axes while the two solid faces remain separated in depth.
    // Their local orientations are already the exact final ones: only the
    // common parent spins, so the pieces cannot sweep through each other.
    const depth = (.62 - .24 * align) * (1 - dock);
    const contactElapsed = t - contactTime;
    const contactGlow = reducedMotion || contactElapsed <= 0 ? 0
      : .92 * ramp(contactElapsed, 0, .075) * (1 - ramp(contactElapsed, .075, .56));

    return {
      ...original,
      rotationY: -(initialAngle + angleAt(t)),
      rotationX: 0,
      rotationZ: 0,
      angularSpeed: reducedMotion ? 0 : angularSpeedAt(t),
      modelY: 0,
      modelZ: 0,
      faX: -lateral || 0,
      faY: vertical,
      faZ: depth,
      faRotationY: 0,
      fbX: lateral,
      fbY: -vertical || 0,
      fbZ: -depth || 0,
      fbRotationY: TAU,
      assemblyProgress: ramp(t, 0, contactTime),
      // Add this to the actual joined-model bound for an angle-independent
      // framing envelope. It closes monotonically instead of breathing on
      // every fast turn; rendering can keep a still larger fixed envelope.
      framingExtraWidth: 2 * Math.hypot(lateral, depth),
      pulseOpacity: 0,
      contactGlow,
      keyIntensity: original.keyIntensity - .3 * original.contactGlow + 1.7 * contactGlow,
      rimIntensity: original.rimIntensity - .65 * original.contactGlow + 2.2 * contactGlow,
      amberIntensity: original.amberIntensity - .4 * original.contactGlow + 1.1 * contactGlow,
      spinPhase: reducedMotion ? 'still' : t < accelerationEnd ? 'accelerating'
        : t < contactTime ? 'fast' : t < decelerationEnd ? 'braking' : 'idle'
    };
  }

  return Object.freeze({duration, contactTime, accelerationEnd, decelerationEnd,
    initialAngularSpeed, fastAngularSpeed, idleAngularSpeed, sample});
});
