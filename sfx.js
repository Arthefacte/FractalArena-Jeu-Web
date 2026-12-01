/* ============================================================
   FRACTAL ARENA — SFX UI procéduraux (Web Audio API).
   Aucun fichier audio : chaque son est synthétisé par code
   (oscillateurs + enveloppes). Léger, sur-thème « numérique »,
   aucune entrée CSP media-src, aucun fetch. Branché sur
   options.sound via window.FA_SFX.setEnabled().
   ============================================================ */
(function () {
  "use strict";
  if (typeof window === "undefined") return;

  let ctx = null, master = null, enabled = true;

  function ensureCtx() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.22;           // discret, jamais agressif
    master.connect(ctx.destination);
    return ctx;
  }

  const live = new Set();
  let voiceGroup = null, noiseTexture = null;
  function schedule(source, t, end, nodes) {
    const group = voiceGroup; live.add(source); group?.add(source);
    source.onended = () => { live.delete(source); group?.delete(source); for (const node of [source,...nodes]) node.disconnect(); };
    source.start(t); source.stop(end);
  }
  function stopVoices(voices) { for (const node of voices) { try { node.stop(); } catch (_) {} } voices.clear(); }
  function metal(t, f, peak, dur=.18) {
    tone(t,{f,dur,peak});
    tone(t,{f:f*1.418,dur:dur*.69,peak:peak*.43});
    tone(t,{f:f*2.09,dur:dur*.44,peak:peak*.18});
  }
  function grit(t, f, dur, peak, f2) {
    if (!noiseTexture) {
      noiseTexture = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const samples=noiseTexture.getChannelData(0);let seed=39642;
      for (let i=0;i<samples.length;i++) samples[i]=(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648-1;
    }
    const source=ctx.createBufferSource(),bp=ctx.createBiquadFilter(),amp=ctx.createGain();
    source.buffer=noiseTexture;source.loop=true;bp.type="bandpass";bp.Q.value=.8;
    bp.frequency.setValueAtTime(f,t);if(f2)bp.frequency.exponentialRampToValueAtTime(f2,t+dur);
    amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(peak,t+.008);
    amp.gain.exponentialRampToValueAtTime(.0001,t+dur);
    source.connect(bp);bp.connect(amp);amp.connect(master);schedule(source,t,t+dur,[bp,amp]);
  }
  const body=(t,f,peak,dur=.17)=>tone(t,{f,f2:48,peak,dur});
  function hitSound(t, f=135) { body(t,f,.51,.18);grit(t,1450,.10,.46,820);metal(t,542,.13,.115); }
  function critSound(t) { body(t,190,.65,.24);grit(t,2650,.15,.65,680);metal(t,1051,.23,.22); }
  function entityAccent(t, entity) {
    if (/min(?:er|ing)/i.test(entity)) { grit(t,540,.115,.35,2900);tone(t,{type:"triangle",f:138,f2:373,dur:.13,peak:.21}); }
    else if (/network/i.test(entity)) { metal(t,1200,.15,.13);metal(t+.045,1680,.12,.12); }
    else if (/block/i.test(entity)) { body(t,205,.38,.16);metal(t,380,.16,.13); }
    else if (/ledger/i.test(entity)) metal(t,655,.19,.12);
    else if (/genesis/i.test(entity)) tone(t,{f:440,f2:222,dur:.17,peak:.20});
    else if (/hash|hbit/i.test(entity)) metal(t,920,.16,.095);
  }

  // Une voix = oscillateur + gain enveloppé (attaque courte, chute expo).
  // Rampes exponentielles → toutes les valeurs restent > 0.
  function tone(t0, o) {
    const type = o.type || "sine";
    const f = o.f || 440;
    const dur = o.dur || 0.12;
    const peak = o.peak == null ? 0.7 : o.peak;
    const a = o.a == null ? 0.004 : o.a;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f, t0);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t0 + dur);
    osc.connect(g); g.connect(master);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    schedule(osc, t0, t0 + dur + 0.01, [g]);
  }

  // Recettes : t = temps de départ (ctx.currentTime).
  const RECIPES = {
    click:   (t) => { metal(t,327,.16,.062);grit(t,3400,.033,.12); },
    tab:     (t) => { metal(t,403,.20,.085);grit(t,2300,.039,.14); },
    open:    (t) => tone(t, { type: "sine", f: 300, f2: 640, dur: 0.15, peak: 0.42 }),
    close:   (t) => tone(t, { type: "sine", f: 640, f2: 260, dur: 0.13, peak: 0.38 }),
    // deux notes montantes, doré
    success: (t) => { tone(t, { type: "triangle", f: 660, dur: 0.11, peak: 0.5 });
                      tone(t + 0.085, { type: "triangle", f: 990, dur: 0.16, peak: 0.5 }); },
    error:   (t) => tone(t, { type: "sawtooth", f: 180, f2: 110, dur: 0.18, peak: 0.4 }),
    // arpège Do majeur montant, triomphant
    victory: (t) => [523, 659, 784, 1047].forEach((f, i) => tone(t + i * 0.10, { type: "triangle", f, dur: 0.22, peak: 0.5 })),
    // descente mate
    defeat:  (t) => [440, 349, 262].forEach((f, i) => tone(t + i * 0.12, { type: "sine", f, dur: 0.28, peak: 0.45 })),
    // --- Combat (courts, calés sous le master 0.22 ; cadence ~165 ms) ---
    hit:     (t) => hitSound(t),
    crit:    (t) => critSound(t),
    special: (t) => { hitSound(t,169);metal(t,895,.30,.15);grit(t,1800,.13,.32,3800); },
    attack:  (t,o={}) => {
      if(o.crit) critSound(t);
      else if(o.special) RECIPES.special(t);
      else hitSound(t);
      if(o.crit||o.special) entityAccent(t,o.entity||"");
    },
    shield:  (t) => { body(t,86,.48,.23);metal(t,378,.18,.27);[175,233,349].forEach(f=>tone(t,{f,peak:.12,dur:.23})); },
    equip:   (t) => { body(t,136,.40,.16);metal(t,725,.30,.21);grit(t,2500,.08,.28); },
    block:   (t) => { metal(t,492,.17,.13);metal(t+.17,581,.17,.13);metal(t+.34,748,.20,.14);body(t+.34,96,.19,.14); },
    forge_coin: (t,i) => { metal(t,642+55*(i||0),.24,.23);metal(t+.028,1360+26*(i||0),.11,.12); },
    forge_motor: (t) => {
      tone(t,{type:"triangle",f:54,f2:156,a:.24,dur:1.55,peak:.46});
      tone(t,{f:109,f2:331,a:.28,dur:1.48,peak:.18});grit(t,440,1.49,.18,3400);
    },
    forge_doors: (t) => { body(t,136,.57,.29);metal(t,423,.21,.38);grit(t+.04,460,.72,.44,2800); },
    forge_reveal: (t,lvl) => {
      body(t,124,.57,.37);metal(t,693,.24,.63);grit(t,4100,.24,.36,810);
      for(let i=0;i<7;i++)metal(t+.06+i*.066,2100+i*239,.11-i*.011,.16);
      if(lvl===3)[130.81,196,261.63,311.13,392,523.25].forEach((f,i)=>tone(t+i*.060,{f,a:.065,dur:1.18,peak:.15}));
    },
    awaken: (t) => {
      for(let i=0;i<5;i++){grit(t+i*.105,920+i*374,.105,.27);metal(t+i*.105,780+i*82,.12,.11);}
      body(t+.98,73,.65,.58);grit(t+.98,640,.52,.36,3200);
      [65.406,98,130.81,155.56,196,233.08,311.13].forEach((f,i)=>tone(t+.98+i*.045,{f,a:.105,dur:1.33,peak:i<3?.24:.12}));
    },
    heal:    (t) => tone(t, { type: "sine", f: 500, f2: 760, dur: 0.13, peak: 0.32 }),
    ko:      (t) => { tone(t, { type: "sawtooth", f: 160, f2: 60, dur: 0.22, peak: 0.44 });
                      tone(t + 0.04, { type: "sine", f: 80, f2: 45, dur: 0.26, peak: 0.34 }); },
    // frappe de forge : impact grave + claquement métallique bref
    forge_strike: (t) => { tone(t, { type: "sine", f: 90, f2: 55, dur: 0.30, peak: 0.8 });
                           tone(t + 0.01, { type: "square", f: 1400, f2: 700, dur: 0.06, peak: 0.2 }); },
    // carillon de naissance : arpège dont la richesse monte avec lvl (0..3)
    forge_born: (t, lvl) => { const notes = [523, 659, 784, 1047, 1319].slice(0, 2 + (Number(lvl) || 0));
                              notes.forEach((f, i) => tone(t + i * 0.09, { type: "triangle", f, dur: 0.20, peak: 0.5 })); },
    // échec de fusion : retombée mate, deux chutes graves
    forge_fizzle: (t) => { tone(t, { type: "sawtooth", f: 220, f2: 70, dur: 0.35, peak: 0.38 });
                           tone(t + 0.12, { type: "sine", f: 160, f2: 60, dur: 0.30, peak: 0.3 }); },
    // « ka-ching » du rachat (#7 header vivant, différé depuis l'étape 1) :
    // deux frappes métalliques brillantes (Sol6 puis Do7 + quinte) sur une
    // assise grave qui retombe — la caisse enregistreuse, version griffe.
    kaching: (t) => { tone(t, { type: "triangle", f: 1568, dur: 0.07, peak: 0.34 });
                      tone(t, { type: "sine", f: 196, f2: 98, dur: 0.20, peak: 0.3 });
                      tone(t + 0.08, { type: "triangle", f: 2093, dur: 0.24, peak: 0.5 });
                      tone(t + 0.08, { type: "sine", f: 3136, dur: 0.16, peak: 0.16 }); },
  };

  function playCue(name, arg, group=null) {
    if (!enabled || document.hidden || !Object.hasOwn(RECIPES,name)) return;
    try {
      const c=ensureCtx(); if(!c) return;
      if(c.state==="suspended") c.resume()?.catch?.(()=>{});
      voiceGroup=group; const fn=RECIPES[name]; fn(c.currentTime + 0.001, arg);
    } catch (_) {} finally { voiceGroup=null; }
  }
  function play(name, arg) { playCue(name,arg); }
  function setEnabled(v) {
    enabled=!!v;
    if(!enabled) stopVoices(live);
    if(master) master.gain.value=enabled ? .22 : 0;
  }
  function scope() {
    const voices=new Set();let closed=false;
    return {play:(name,arg)=>{if(!closed)playCue(name,arg,voices);},stop:()=>stopVoices(voices),
      dispose:()=>{closed=true;stopVoices(voices);}};
  }
  function unlock() {
    if(!enabled) return;
    try { const c=ensureCtx(); if(c && c.state==="suspended") c.resume()?.catch?.(()=>{}); } catch (_) {}
  }
  window.addEventListener("pointerdown",unlock,{capture:true});
  window.addEventListener("keydown",unlock,{capture:true});
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stopVoices(live);});
  // Clic générique : tick doux sur tout <button>, sauf la nav (son « tab » dédié)
  // ou un bouton opt-out via data-sfx="off".
  document.addEventListener("click", (e) => {
    const btn = e.target && e.target.closest && e.target.closest("button");
    if (!btn || btn.disabled) return;
    if (btn.closest(".nav-tab")) return;
    if (btn.dataset && btn.dataset.sfx === "off") return;
    play("click");
  }, true);

  window.FA_SFX = { play, setEnabled, scope, has: (n) => Object.prototype.hasOwnProperty.call(RECIPES, n) };
})();
