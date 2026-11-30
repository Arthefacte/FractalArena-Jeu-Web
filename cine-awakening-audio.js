/* Partition discrète de l'ouverture et de l'assemblage de 12 s. Aucun fichier ni préchargement.
   create() est inerte ; start(t) tente l'activation audio et renvoie son succès.
   seek(t) recale une partition déjà activée, mute() garde son horloge,
   dispose() arrête les voix et ferme le contexte. Aucun intervalle persistant. */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;

  const DURATION = 12, MASTER_GAIN = .15;
  const SCORE = [
    { at: 0, end: 9.6, type: 'sine', f: 44, to: 39, continuous: true,
      envelope: [[0, 0], [.8, .18], [2.2, .2], [4.5, .22], [4.75, .13], [8.7, .1], [9.6, 0]] },
    { at: 0, end: 9.5, type: 'sine', f: 62, to: 58, continuous: true,
      envelope: [[0, 0], [1, .055], [4.5, .07], [4.75, .04], [8.7, .025], [9.5, 0]] },
    { at: 1.2, end: 2.25, type: 'sine', f: 180, to: 118,
      envelope: [[1.2, 0], [1.28, .17], [1.65, .06], [2.25, 0]] },
    { at: 1.2, end: 2, type: 'sine', f: 360, to: 235,
      envelope: [[1.2, 0], [1.3, .035], [2, 0]] },
    { at: 1.6, end: 4.75, type: 'triangle', f: 90, to: 145, continuous: true,
      envelope: [[1.6, 0], [3.2, .025], [4.3, .055], [4.75, 0]] },
    // Contact précis des deux dos : attaque courte, sans augmenter le volume.
    { at: 4.75, end: 5.04, type: 'sine', f: 130, to: 65,
      envelope: [[4.75, 0], [4.77, .11], [4.85, .045], [5.04, 0]] },
    { at: 4.75, end: 4.91, type: 'sine', f: 760, to: 520,
      envelope: [[4.75, 0], [4.77, .025], [4.8, .009], [4.91, 0]] },
    { at: 5, end: 9.2, type: 'sine', f: 90, to: 64, continuous: true,
      envelope: [[5, 0], [6, .05], [8.4, .035], [9.2, 0]] },
    { at: 9.2, end: 11.7, type: 'sine', f: 64, to: 34,
      envelope: [[9.2, 0], [9.235, .32], [9.55, .19], [10.5, .055], [11.7, 0]] },
    { at: 9.2, end: 11.8, type: 'air',
      envelope: [[9.2, 0], [9.34, .075], [10, .035], [11.8, 0]] }
  ];
  const clampTime = value => Math.max(0, Math.min(DURATION, Number.isFinite(Number(value)) ? Number(value) : 0));
  const wallTime = () => typeof performance !== 'undefined' ? performance.now() / 1000 : Date.now() / 1000;
  function levelAt(points, time) {
    if (time <= points[0][0]) return points[0][1];
    for (let i = 1; i < points.length; i++) {
      if (time > points[i][0]) continue;
      const [a, av] = points[i - 1], [b, bv] = points[i];
      return av + (bv - av) * (time - a) / (b - a);
    }
    return points[points.length - 1][1];
  }

  function create() {
    let context = null, master = null, muted = false, disposed = false, operation = 0;
    const voices = new Set();
    function disconnect(voice) {
      voice.source.onended = null;
      for (const node of voice.nodes) { try { node.disconnect(); } catch (_) {} }
      voices.delete(voice);
    }
    function clearVoices() {
      for (const voice of [...voices]) {
        try { voice.source.stop(); } catch (_) {}
        disconnect(voice);
      }
    }
    function schedule(time) {
      clearVoices();
      if (time >= DURATION) return;
      const base = context.currentTime + .025;
      for (const event of SCORE) {
        // Ne pas rejouer une pulsation ou un impact dont l'instant est passé.
        if (event.end <= time || (!event.continuous && event.at < time)) continue;
        const from = Math.max(time, event.at), when = base + from - time;
        const until = base + event.end - time;
        const envelope = context.createGain();
        let source, filter;
        if (event.type === 'air') {
          source = context.createBufferSource();
          const buffer = context.createBuffer(1, Math.ceil((event.end - event.at) * context.sampleRate), context.sampleRate);
          const data = buffer.getChannelData(0);
          for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
          source.buffer = buffer;
          filter = context.createBiquadFilter(); filter.type = 'lowpass';
          filter.frequency.setValueAtTime(950, when); filter.Q.value = .5;
          source.connect(filter); filter.connect(envelope);
        } else {
          source = context.createOscillator(); source.type = event.type;
          const progress = (from - event.at) / (event.end - event.at);
          const frequency = event.f * Math.pow(event.to / event.f, progress);
          source.frequency.setValueAtTime(frequency, when);
          source.frequency.exponentialRampToValueAtTime(event.to, until);
          source.connect(envelope);
        }
        envelope.connect(master);
        // Un recadrage au milieu du grondement entre sans clic en 20 ms.
        envelope.gain.setValueAtTime(0, when);
        const fadeIn = Math.min(from + .02, event.end);
        envelope.gain.linearRampToValueAtTime(levelAt(event.envelope, fadeIn), base + fadeIn - time);
        for (const [point, value] of event.envelope) {
          if (point > fadeIn) envelope.gain.linearRampToValueAtTime(value, base + point - time);
        }
        const voice = { source, nodes: filter ? [source, filter, envelope] : [source, envelope] };
        voices.add(voice); source.onended = () => disconnect(voice);
        source.start(when); source.stop(until + .03);
      }
    }
    async function start(time = 0) {
      if (disposed) return false;
      const stamp = ++operation, requestedAt = wallTime(), requestedTime = clampTime(time);
      try {
        if (!context) {
          const Audio = window.AudioContext || window.webkitAudioContext;
          if (!Audio) return false;
          context = new Audio(); master = context.createGain();
          master.gain.value = muted ? 0 : MASTER_GAIN; master.connect(context.destination);
        }
        if (context.state === 'suspended') await context.resume();
        if (disposed || stamp !== operation || context.state !== 'running') return false;
        schedule(clampTime(requestedTime + wallTime() - requestedAt));
        return true;
      } catch (_) {
        // Une ancienne tentative d'autoplay ne doit pas couper une activation
        // plus récente si sa promesse de reprise échoue après le geste.
        if (stamp === operation) clearVoices();
        return false;
      }
    }
    function seek(time = 0) {
      operation++;
      if (disposed) return false;
      clearVoices();
      if (!context || context.state !== 'running') return false;
      try { schedule(clampTime(time)); return true; } catch (_) { clearVoices(); return false; }
    }
    function mute(value) {
      muted = !!value;
      if (!master || disposed) return;
      const now = context.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(muted ? 0 : MASTER_GAIN, now, .025);
    }
    function dispose() {
      if (disposed) return;
      disposed = true; operation++; clearVoices();
      if (master) { try { master.disconnect(); } catch (_) {} }
      if (context && context.state !== 'closed') {
        try { const closing = context.close(); if (closing?.catch) closing.catch(() => {}); } catch (_) {}
      }
    }
    return { start, seek, mute, dispose };
  }
  window.FA_CINE_AWAKENING_AUDIO = { create };
})();
