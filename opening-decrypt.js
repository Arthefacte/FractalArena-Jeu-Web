/* Shared deterministic text reveal for the isolated opening.
   tick is an integer animation bucket: Math.floor(seconds * 60).
   Callers quantize their progress to the same cadence; this module has no clock. */
(function (root) {
  'use strict';
  const cadence = 60;
  const pool = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&*+=?/<>[]{}~^|';
  const cache = new Map();
  const segmenter = typeof Intl !== 'undefined' && Intl.Segmenter
    ? new Intl.Segmenter(undefined, {granularity: 'grapheme'}) : null;
  const mutable = /[\p{L}\p{N}]/u;
  function hash(value) {
    value = Math.imul(value ^ value >>> 16, 0x45d9f3b);
    return (Math.imul(value ^ value >>> 16, 0x45d9f3b) ^ value >>> 16) >>> 0;
  }
  function describe(text) {
    if (cache.has(text)) return cache.get(text);
    // Fallback keeps combining marks and joiner sequences with their base.
    const graphemes = segmenter ? Array.from(segmenter.segment(text), part => part.segment)
      : text.match(/(?:\P{M}\p{M}*(?:\u200d\P{M}\p{M}*)*|\p{M}+)/gu) || [];
    let seed = 2166136261, count = 0;
    for (const character of text) seed = Math.imul(seed ^ character.codePointAt(0), 16777619);
    const parts = graphemes.map(value => ({value, index: mutable.test(value) ? count++ : -1}));
    // A fixed, text-specific permutation gives dispersed permanent locks. It
    // never shifts with the frame, so a solved character stays solved.
    const order = Array.from({length: count}, (_, index) => ({index, score: hash(seed ^ Math.imul(index + 1, 0x9e3779b1))}))
      .sort((a, b) => a.score - b.score || a.index - b.index);
    const ranks = new Array(count);
    order.forEach((entry, rank) => { ranks[entry.index] = rank; });
    const result = {parts, count, seed, ranks};
    if (cache.size >= 256) cache.delete(cache.keys().next().value);
    cache.set(text, result);
    return result;
  }
  function sample(text, progress, tick = 0, reducedMotion = false) {
    const original = String(text ?? '');
    if (reducedMotion || progress >= 1 || !original) return original;
    const p = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
    const bucket = Number.isFinite(tick) ? Math.floor(tick) : 0;
    const {parts, count, seed, ranks} = describe(original);
    // Several candidate sweeps precede a late, accelerating solve. At 60 Hz a
    // 20-character line changes hundreds of glyphs each second without flashes.
    const lockProgress = Math.max(0, (p - .48) / .52);
    const locked = Math.floor(Math.pow(lockProgress, 1.7) * count);
    const pass = Math.floor(p * 7.5);
    return parts.map(part => {
      if (part.index < 0 || ranks[part.index] < locked) return part.value;
      const candidate = hash(seed ^ Math.imul(part.index + 1, 0x45d9f3b)
        ^ Math.imul(bucket + 1, 0x27d4eb2d) ^ Math.imul(pass + 1, 0x165667b1));
      // Brief plausible candidates are tested and discarded before locking.
      if (p > .08 && (candidate >>> 8) % 13 === 0) return part.value;
      return pool[candidate % pool.length];
    }).join('');
  }
  const api = Object.freeze({sample, cadence});
  if (root) root.OpeningDecrypt = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : null);
