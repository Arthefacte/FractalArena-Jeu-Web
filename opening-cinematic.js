/* Prototype adapter copied from atelier-mobile/source-web/build/cinematique.js v367.
   Local adaptations: authored energy and original master assembly overlap on
   one 13.63s timeline. Their impact/contact meet at 6.38s. Original FA_intro.mp3;
   reducedMotion supplements native preference; Replay/Skip time is monotonic.
   Original source/build untouched. */
/* Généré par tools/precompile.mjs depuis cinematique.jsx — NE PAS ÉDITER. */
(function () {
// Cinématique d'ouverture — portage fidèle du design Claude (Cinematique Ouverture.dc.html).
// Timeline 20 s : fond qui s'éveille, éclairs, lore décrypté, convergence, emblème 3D (Three.js
// + GLB), titre prismatique, CTA. Joue à chaque visite tant que le joueur n'est pas connecté.
// Exposé sur window.Cinematique ; intégré dans app.jsx (branche !g.wallet).
const {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo
} = React;
const I18N = window.FA_I18N;
// Emblème de la cinématique, en URL versionnée (FA_ASSET_URL, data.js). Sans version,
// le CDN a servi un 404 mis en cache pendant un jour après l'ajout du fichier.
// Depuis v217 c'est le JETON À DEUX FACES (avers FA / revers badge FB, un seul GLB
// aux deux vraies faces) : plus besoin de cloner l'emblème dos à dos au chargement.
// Symbole assumé : chaque rachat verrouille FA et FB ensemble dans la LP, à vie.
const EMBLEM_GLB = typeof window !== 'undefined' && window.FA_ASSET_URL ? window.FA_ASSET_URL('assets/jeton.glb') : 'assets/jeton.glb';

// Rend la main au navigateur, le temps qu'il peigne une image. L'initialisation
// 3D s'executait d'une traite : 502 ms mesurees sur un Mali-G68 (sonde v3,
// « 502 ms cinematique.js .import.then »), soit une trentaine d'images sautees
// pile au moment ou le logo apparait. Un setTimeout(0) ne suffirait pas : il ne
// garantit aucun rendu entre deux etapes, requestAnimationFrame si.
function cedeLeThread() {
  return new Promise(r => requestAnimationFrame(() => r()));
}
const CINE_DUR = 20.0;
const OPENING_PRELUDE_DUR = 8.2;
const OPENING_ASSEMBLY_START = 1.63;

// ——— Banc d'essai : ?sans=3d / ?sans=halo / ?sans=fond (cumulables : ?sans=3d,halo)
//
// Le gel mesure le 08/08 sur Mali-G68 dure ~13,4 s et commence 90 ms apres
// l'apparition de l'embleme. Il ne vient NI du script (22 ms sur une image de
// 9279 ms) NI du rendu (13 ms) : les setInterval continuent de tourner pendant
// que l'ecran est fige, donc c'est le compositeur qui ne rend plus la main.
// Trois correctifs cibles ont echoue parce qu'ils visaient le JavaScript.
//
// Trois suspects apparaissent ou changent a t = 8,4 s. Plutot que d'en deviner
// un quatrieme, chaque variante en retire UN, sans toucher au comportement par
// defaut (sans parametre, la cinematique est strictement inchangee) :
//   3d   — pas de canvas WebGL, embleme en image fixe
//   halo — pas de halo en mixBlendMode: screen
//   fond — image de fond sans son filtre anime image par image
const SANS = (() => {
  const m = typeof location !== 'undefined' && /[?&]sans=([a-z0-9,]+)/i.exec(location.search);
  return new Set(m ? m[1].toLowerCase().split(',') : []);
})();

// L'embleme de la CINEMATIQUE est une sequence bakee (assets/emblem-spin.webp),
// plus un canvas WebGL. Mesure du 08/08 sur Mali-G68, meme appareil, meme
// cinematique, seule la 3D changeant :
//
//                        avec canvas WebGL   avec image bakee
//   images > 100 ms                     14                  0
//   pire image                   12 161 ms              84 ms
//   hors JS (rendu/GPU)          14 083 ms             445 ms
//   fin de la cinematique     jamais atteinte          22 492 ms
//
// Composer un canvas WebGL anime est hors budget sur ce GPU ; decoder un WebP
// anime ne l'est pas — c'est une <img>, decodee hors du thread principal, et le
// fondu comme le zoom d'entree restent des proprietes composites.
// Le tableau ci-dessus date d'AVANT le plancher d'opacite (v142) : il explique
// pourquoi le bake a existe et reste la mesure de reference. Verdict du banc
// #114/#115 (09/08, meme Mali-G68) : avec la couche composee des la premiere
// image, la cinematique COMPLETE tient 47 fps, pire image 201 ms, 20,9 s
// vecues pour 20 s — le gel venait de la bascule d'opacite, pas du canvas.
// La 3D est donc redevenue LE RENDU PAR DEFAUT (rotation fluide, teinte
// prismatique vivante, et 397 Ko de WebP en moins au boot). `?cine=bake`
// force la sequence WebP : repli manuel, outil de comparaison, et destination
// du repli automatique si la 3D echoue (WebGL ou GLB — voir troisDKo).
// `?cine=3d` n'est plus lu : le defaut EST la 3D, les URLs des bancs rejouent.
const CINE_3D = !(typeof location !== 'undefined' && /[?&]cine=bake\b/i.test(location.search));
const EMBLEM_SPIN = typeof window !== 'undefined' && window.FA_ASSET_URL ? window.FA_ASSET_URL('assets/emblem-spin.webp') : 'assets/emblem-spin.webp';

// Libère TOUTES les ressources GPU d'une scène Three.js au démontage. Sans ça, le GLB
// (12 Mo, cloné ×2), le render target PMREM et les textures fuient en VRAM, et le contexte
// WebGL reste alloué → sur navigation répétée, perte de contexte (canvas 3D noir) et FPS qui
// s'effondrent, surtout sur mobile/GPU faible. `forceContextLoss` rend le slot de contexte.
function disposeThreeScene({
  scene,
  envTex,
  pmrem,
  renderer
}) {
  try {
    if (scene) scene.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      const mats = o.material ? Array.isArray(o.material) ? o.material : [o.material] : [];
      for (const m of mats) {
        for (const k in m) {
          const v = m[k];
          if (v && v.isTexture) v.dispose();
        }
        if (m.dispose) m.dispose();
      }
    });
    if (envTex) envTex.dispose();
    if (pmrem) pmrem.dispose();
    if (renderer) {
      renderer.forceContextLoss();
      renderer.dispose();
    }
  } catch (e) {/* best-effort cleanup */}
}

// ——— helpers timeline (identiques au design) ———
function seg(t, a, b) {
  return Math.max(0, Math.min(1, (t - a) / (b - a)));
}
function lerp(a, b, p) {
  return a + (b - a) * p;
}
function eOut(p) {
  return 1 - Math.pow(1 - p, 3);
}
function eInOut(p) {
  return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
}
function spike(t, c, w) {
  const d = Math.abs(t - c);
  return d > w ? 0 : 1 - d / w;
}
const SCRAMBLE_POOL = '0123456789ABCDEF<>/\\#$%&{}[]+=';
function scramble(text, p) {
  if (p <= 0) return text.replace(/[^ ]/g, () => SCRAMBLE_POOL[Math.random() * SCRAMBLE_POOL.length | 0]);
  if (p >= 1) return text;
  const n = text.length,
    front = p * (n + 3);
  let out = '';
  for (let i = 0; i < n; i++) {
    const ch = text[i];
    if (ch === ' ') out += ' ';else if (i < front - 2) out += ch;else out += SCRAMBLE_POOL[Math.random() * SCRAMBLE_POOL.length | 0];
  }
  return out;
}

// Calcule toutes les valeurs/styles animés pour un instant t donné (port de renderVals()).
function cineVals(t, opts) {
  const {
    accent,
    loreAnim,
    titleText,
    ctaText,
    tagline,
    loreLine1,
    loreLine2,
    ended,
    leaving,
    loading
  } = opts;
  const S = (a, b) => seg(t, a, b),
    L = lerp,
    eO = eOut,
    eI = eInOut,
    SP = (c, w) => spike(t, c, w);
  const isPrism = accent === 'prisme';
  const acc = {
    elec: '#00F0FF',
    forge: '#B026FF',
    fire: '#F7931A',
    gold: '#FFE600'
  }[accent] || '#00F0FF';
  const titleGradient = isPrism ? 'linear-gradient(90deg, #F7931A, #00F0FF, #FFE600, #F7931A)' : `linear-gradient(90deg, #F7931A, #ffffff 52%, ${acc})`;
  const ar = parseInt(acc.slice(1, 3), 16),
    ag = parseInt(acc.slice(3, 5), 16),
    ab = parseInt(acc.slice(5, 7), 16);
  const rgba = a => `rgba(${ar},${ag},${ab},${a})`;
  const bgScale = t < 4 ? L(1.18, 1.08, eI(S(0, 4))) : t < 8 ? L(1.08, 1.30, eI(S(4, 8))) : t < 11.5 ? L(1.30, 1.12, eI(S(8, 11.5))) : L(1.12, 1.2, S(11.5, 15.5));
  const lightning = SP(1.35, 0.07) * 1.3 + SP(1.5, 0.05) * 0.9 + SP(2.45, 0.08) * 1.0 + SP(3.2, 0.06) * 1.5 + SP(3.32, 0.05) * 1.1;
  let bright = t < 4 ? 0.13 : t < 7 ? L(0.13, 0.62, eO(S(4, 7))) : t < 8 ? 0.62 : t < 11.5 ? L(0.62, 0.32, S(8, 11.5)) : 0.34;
  bright += lightning * 1.6 + SP(4.7, 0.16) * 0.8 + SP(5.6, 0.13) * 0.6 + SP(6.8, 0.15) * 1.0 + SP(7.5, 0.3) * 2.0;
  const lightningStyle = {
    position: 'absolute',
    inset: 0,
    pointerEvents: 'none',
    mixBlendMode: 'screen',
    background: 'radial-gradient(140% 95% at 50% -5%, rgba(150,210,255,0.95), rgba(0,240,255,0.28) 32%, transparent 62%)',
    opacity: Math.min(1, lightning * 1.1)
  };
  const sat = t < 4 ? 0.45 : L(0.45, 1.12, S(4, 7));
  const bgStyle = {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    transformOrigin: '50% 36%',
    transform: `translate(${Math.sin(t * 0.3) * 0.4}%, 0) scale(${bgScale})`,
    filter: SANS.has('fond') ? 'none' : `brightness(${bright}) saturate(${sat}) contrast(1.06)`,
    willChange: SANS.has('fond') ? 'transform' : 'transform,filter'
  };
  const dark = t < 4 ? 0.8 : t < 7 ? L(0.8, 0.4, S(4, 7)) : t < 8 ? 0.4 : t < 11.5 ? L(0.4, 0.62, S(8, 11.5)) : 0.62;
  const darkStyle = {
    position: 'absolute',
    inset: 0,
    background: '#05070f',
    opacity: dark,
    pointerEvents: 'none'
  };
  const scanStyle = {
    position: 'absolute',
    inset: 0,
    pointerEvents: 'none',
    mixBlendMode: 'screen',
    backgroundImage: 'repeating-linear-gradient(0deg, rgba(0,240,255,0.06) 0px, rgba(0,240,255,0.06) 1px, transparent 2px, transparent 4px)',
    opacity: S(4, 5) * (1 - S(7.8, 8.6)) * 0.6
  };
  const sweepStyle = {
    position: 'absolute',
    left: 0,
    right: 0,
    height: '70px',
    top: L(-12, 112, S(4.6, 7.4)) + '%',
    opacity: S(4.6, 4.9) * (1 - S(7.1, 7.5)),
    background: `linear-gradient(180deg, transparent, ${rgba(0.85)} 50%, transparent)`,
    boxShadow: `0 0 40px 6px ${rgba(0.5)}`,
    mixBlendMode: 'screen',
    pointerEvents: 'none'
  };
  const burstStyle = {
    position: 'absolute',
    inset: 0,
    pointerEvents: 'none',
    mixBlendMode: 'screen',
    background: `radial-gradient(circle at 50% 40%, #ffffff, ${rgba(0.85)} 22%, transparent 62%)`,
    opacity: Math.min(1, SP(7.5, 0.5) * 1.5)
  };
  const cP = S(7.9, 9.6);
  const convergeStyle = {
    position: 'absolute',
    left: '50%',
    top: 'calc(44% - 3cm)',
    transform: `translate(-50%,-50%) scale(${L(3.4, 0.05, eO(cP))}) rotate(${L(0, 120, cP)}deg)`,
    opacity: Math.sin(Math.min(1, cP) * Math.PI) * 0.9,
    pointerEvents: 'none',
    mixBlendMode: 'screen'
  };
  const convergeLines = Array.from({
    length: 16
  }, (_, i) => ({
    id: i,
    style: {
      position: 'absolute',
      left: '50%',
      top: '50%',
      width: '2px',
      height: '80vmin',
      marginLeft: '-1px',
      transformOrigin: '50% 0%',
      transform: `rotate(${i * 22.5}deg)`,
      background: `linear-gradient(to bottom, transparent, ${rgba(0.9)} 55%, ${acc})`
    }
  }));
  const inP = S(8.2, 10.4),
    opP = S(8.4, 9.7);
  const scaleE = L(2.5, 1.0, eO(inP));
  const settleY = L(0, -5, S(11.0, 12.2)) + (t > 11 ? Math.sin(t * 1.4) * 0.7 : 0);
  // AUCUN `filter` ici, et surtout pas anime : ce conteneur porte un canvas
  // WebGL. Un filtre CSS force le compositeur a rapatrier le canvas depuis le
  // GPU, appliquer le flou puis reconstruire une ombre depuis le canal alpha,
  // a chaque image. Mesure du 08/08 sur Mali-G68 (dpr 3) : `blur(18px→0)` +
  // `drop-shadow` posait UNE image de 13 931 ms — treize secondes d'ecran gele
  // a l'instant exact ou l'embleme apparait — dont 220 ms seulement de script.
  // Le drop-shadow survivait en plus a la fin du flou et plombait tout le reste
  // de la cinematique (44 img/s au lieu de 60). L'entree garde son fondu
  // (`opacity`) et son zoom (`scale`), qui eux sont composites gratuitement.
  // Banc d'essai du CONTENEUR (?sans=nu|perspective|zoom|fondu, avec ?cine=3d).
  // Le canvas WebGL de l'ecran de connexion tourne a 60 fps ; celui d'ici gele
  // 11 s, alors qu'ils font la meme taille, executent le meme code et rendent le
  // meme modele. Retirer le fond filtre et le halo n'y change rien (mesure du
  // 08/08). La seule difference restante est ce conteneur : l'embleme de
  // l'onboarding est pose dans un div nu, celui-ci vit dans un contexte 3D CSS
  // (`perspective`) avec une echelle et une opacite recalculees a chaque image.
  // Un canvas WebGL peut y perdre son accélération et se faire recopier image
  // par image — d'ou un cout qui n'apparait ni dans le script ni dans le rendu.
  const nu = SANS.has('nu');
  const emblemStyle = {
    position: 'absolute',
    left: '50%',
    top: 'calc(44% - 3cm)',
    width: 'min(50vmin,540px)',
    height: 'min(50vmin,540px)',
    ...(nu || SANS.has('perspective') ? {} : {
      perspective: '1600px'
    }),
    transform: nu || SANS.has('zoom') ? 'translate(-50%,-50%)' : `translate(-50%,-50%) translateY(${settleY}%) scale(${scaleE})`,
    // `apparition` : visible DES LE DEBUT, sans jamais basculer de 0 a 1.
    // Mesure du 08/08 : le gel demarre exactement a l'instant de cette bascule
    // (t = 8,2 s), et `nu`/`fondu` la conservaient tous les deux — je n'avais
    // donc jamais teste ce cas, qui est pourtant celui de l'ecran de connexion,
    // ou le canvas est visible des son montage. Un canvas WebGL laisse invisible
    // huit secondes puis reintegre par le compositeur est le suspect restant.
    // Verdict du banc #114 (09/08, meme Mali-G68) : canvas compose des t0 avec
    // TOUT le decor = 54 fps, pire image 401 ms, cinematique 20,9 s / 20 s ;
    // decor entierement retire mais bascule 0 -> 1 conservee = 0 image pendant
    // 6 s, pire image 7 451 ms, 8 214 ms hors JS. Le compositeur ignore une
    // couche a `opacity: 0` et s'effondre quand il doit la reintegrer huit
    // secondes plus tard. Le plancher 0.015 garde le canvas compose des la
    // premiere image — invisible a l'oeil sur fond sombre — et le fondu vers 1
    // reste une propriete composite, gratuite sur une couche deja vivante.
    // L'<img> du bake ne souffre pas de cette pathologie : elle garde son 0 -> 1.
    opacity: SANS.has('apparition') ? 1 : nu || SANS.has('fondu') ? t >= 8.2 ? 1 : 0 : CINE_3D ? Math.max(0.015, opP) : opP,
    pointerEvents: 'none',
    ...(nu ? {} : {
      willChange: 'transform'
    })
  };
  const glowStyle = {
    position: 'absolute',
    left: '50%',
    top: 'calc(44% - 3cm)',
    width: 'min(78vmin,820px)',
    height: 'min(78vmin,820px)',
    transform: `translate(-50%,-50%) translateY(${settleY}%) scale(${L(0.5, 1.2, S(8.4, 10.6)) + 0.05 * Math.sin(t * 2.2)})`,
    background: `radial-gradient(circle, ${rgba(0.5)} 0%, ${rgba(0.12)} 38%, transparent 68%)`,
    opacity: S(8.4, 9.8) * (0.65 + 0.35 * Math.sin(t * 2.0)),
    mixBlendMode: 'screen',
    pointerEvents: 'none'
  };
  const loreOut = 1 - S(4.3, 5.1);
  const loreStyle = {
    position: 'absolute',
    left: '50%',
    top: '45%',
    transform: 'translate(-50%,-50%)',
    width: 'min(88vw,840px)',
    textAlign: 'center',
    pointerEvents: 'none'
  };
  const mkLore = (op, mo, o2) => {
    o2 = o2 || {};
    const sec = o2.sec;
    const fz = sec ? 'clamp(11px,1.7vmin,18px)' : 'clamp(15px,2.5vmin,27px)';
    const col = sec ? '#9FB0CF' : '#EAF1FF';
    const ff = "'JetBrains Mono',monospace";
    const dim = sec ? 0.72 : 1;
    const mt = o2.mt || 0;
    const base = {
      fontFamily: ff,
      fontSize: fz,
      letterSpacing: o2.zh ? '0.12em' : '0.04em',
      color: col,
      lineHeight: 1.7,
      marginTop: mt,
      textShadow: '0 0 18px rgba(0,240,255,0.25)',
      display: 'block',
      willChange: 'transform,opacity,filter'
    };
    const o = op * loreOut * dim;
    if (loreAnim === 'decrypt') return {
      ...base,
      opacity: Math.min(1, op * 3) * loreOut * dim,
      letterSpacing: o2.zh ? '0.16em' : '0.08em',
      textShadow: `0 0 16px ${rgba(0.45)}`
    };
    if (loreAnim === 'fade') return {
      ...base,
      opacity: o,
      transform: `translateY(${L(12, 0, mo)}px)`
    };
    if (loreAnim === 'blur') return {
      ...base,
      opacity: o,
      filter: `blur(${L(14, 0, mo)}px)`,
      letterSpacing: L(0.55, 0.04, mo) + 'em'
    };
    if (loreAnim === 'reveal') return {
      ...base,
      opacity: Math.min(1, op * 2.2) * loreOut * dim,
      clipPath: `inset(0 ${L(100, 0, mo)}% 0 0)`
    };
    if (loreAnim === 'scale') return {
      ...base,
      opacity: o,
      transform: `scale(${L(1.18, 1, mo)})`,
      filter: `blur(${L(6, 0, mo)}px)`
    };
    return {
      ...base,
      opacity: o,
      filter: `blur(${L(8, 0, mo)}px)`,
      transform: `translateY(${L(24, 0, mo)}px)`
    };
  };
  const lore1Style = mkLore(S(0.7, 1.8), eO(S(0.7, 3.0)));
  const lore2Style = mkLore(S(1.0, 2.1), eO(S(1.0, 3.3)));
  const isDecrypt = loreAnim === 'decrypt';
  const lore1Text = isDecrypt ? scramble(loreLine1, S(0.7, 3.0)) : loreLine1;
  const lore2Text = isDecrypt ? scramble(loreLine2, S(1.0, 3.3)) : loreLine2;
  const titleTextOut = isDecrypt ? scramble(titleText, S(11.3, 15.8)) : titleText;
  const ctaTextOut = isDecrypt ? scramble(ctaText, S(14.8, 18.8)) : ctaText;
  const taglineTextOut = isDecrypt ? scramble(tagline, S(13.4, 17.4)) : tagline;
  const tP = S(11.4, 13.6);
  const titleStyle = {
    position: 'absolute',
    left: '50%',
    top: '63%',
    transform: `translate(-50%, calc(-50% + ${L(12, 0, eO(tP))}px))`,
    margin: 0,
    fontFamily: "'Chakra Petch',sans-serif",
    fontWeight: 700,
    fontSize: 'clamp(32px,8.2vmin,92px)',
    textTransform: 'uppercase',
    letterSpacing: L(0.5, 0.16, eO(tP)) + 'em',
    backgroundImage: titleGradient,
    backgroundSize: isPrism ? '220% 100%' : '100% 100%',
    WebkitBackgroundClip: 'text',
    backgroundClip: 'text',
    color: 'transparent',
    whiteSpace: 'nowrap',
    opacity: tP,
    clipPath: isDecrypt ? 'none' : `inset(0 ${L(50, 0, eO(tP))}% 0 ${L(50, 0, eO(tP))}%)`,
    filter: `drop-shadow(0 2px 20px ${rgba(0.35)})`,
    pointerEvents: 'none'
  };
  const taglineStyle = {
    position: 'absolute',
    left: '50%',
    top: '71.5%',
    transform: 'translate(-50%,-50%)',
    fontFamily: "'JetBrains Mono',monospace",
    fontSize: 'clamp(10px,1.5vmin,15px)',
    letterSpacing: '0.42em',
    color: '#7F8DAD',
    textTransform: 'uppercase',
    opacity: S(13.6, 14.8),
    whiteSpace: 'nowrap',
    pointerEvents: 'none'
  };
  const btnP = S(15.0, 16.4);
  const btnStyle = {
    position: 'absolute',
    left: '50%',
    top: '81%',
    transform: `translate(-50%,-50%) translateY(${L(14, 0, eO(btnP))}px)`,
    opacity: btnP,
    '--cta': rgba(0.5),
    fontFamily: "'Chakra Petch',sans-serif",
    fontWeight: 700,
    letterSpacing: '0.18em',
    textTransform: 'uppercase',
    fontSize: 'clamp(13px,1.8vmin,17px)',
    color: '#EAF1FF',
    padding: '15px 30px',
    border: `1px solid ${rgba(0.7)}`,
    background: `linear-gradient(180deg, ${rgba(0.16)}, rgba(10,15,30,0.6))`,
    clipPath: 'polygon(10px 0,calc(100% - 10px) 0,100% 10px,100% calc(100% - 10px),calc(100% - 10px) 100%,10px 100%,0 calc(100% - 10px),0 10px)',
    cursor: 'pointer',
    animation: btnP > 0.95 ? 'ctaPulse 1.9s ease-in-out infinite' + (isPrism ? ', ctaHue 5s linear infinite' : '') : 'none',
    pointerEvents: btnP > 0.9 ? 'auto' : 'none'
  };
  const btnHover = {
    ...btnStyle,
    background: `linear-gradient(180deg, ${rgba(0.3)}, rgba(10,15,30,0.6))`,
    transform: 'translate(-50%,-50%) translateY(-2px)',
    boxShadow: `0 8px 30px ${rgba(0.4)}`
  };
  const skipStyle = {
    position: 'absolute',
    top: '22px',
    right: '24px',
    padding: '8px 14px',
    fontFamily: "'JetBrains Mono',monospace",
    fontSize: '12px',
    letterSpacing: '0.18em',
    color: '#7F8DAD',
    background: 'rgba(10,15,30,0.5)',
    border: '1px solid #1d2740',
    cursor: 'pointer',
    textTransform: 'uppercase',
    opacity: 1 - S(14.6, 15.4),
    pointerEvents: t < 14.9 ? 'auto' : 'none'
  };
  // Discret : fond transparent, bordure/couleur atténuées, petit ; révélé au survol (cf. render).
  const replayStyle = {
    position: 'absolute',
    bottom: '20px',
    left: '22px',
    padding: '6px 10px',
    fontFamily: "'JetBrains Mono',monospace",
    fontSize: '11px',
    letterSpacing: '0.16em',
    color: '#566380',
    background: 'transparent',
    border: '1px solid rgba(29,39,64,0.5)',
    borderRadius: '2px',
    cursor: 'pointer',
    textTransform: 'uppercase',
    opacity: ended ? 0.38 : 0,
    transition: 'opacity .35s ease, color .2s ease, border-color .2s ease',
    pointerEvents: ended ? 'auto' : 'none'
  };
  const vignetteStyle = {
    position: 'absolute',
    inset: 0,
    pointerEvents: 'none',
    background: 'radial-gradient(125% 125% at 50% 44%, transparent 48%, rgba(3,5,11,0.88) 100%)'
  };
  const leaveStyle = {
    position: 'absolute',
    inset: 0,
    background: '#05070f',
    display: 'grid',
    placeItems: 'center',
    opacity: leaving ? 1 : 0,
    transition: 'opacity .6s ease',
    pointerEvents: leaving ? 'auto' : 'none',
    zIndex: 60
  };
  const loadStyle = {
    fontFamily: "'JetBrains Mono',monospace",
    fontSize: '13px',
    letterSpacing: '0.32em',
    color: acc,
    textTransform: 'uppercase',
    opacity: loading ? 1 : 0,
    transition: 'opacity .4s ease'
  };
  return {
    bgStyle,
    darkStyle,
    scanStyle,
    sweepStyle,
    lightningStyle,
    burstStyle,
    convergeStyle,
    convergeLines,
    emblemStyle,
    glowStyle,
    loreStyle,
    lore1Style,
    lore2Style,
    lore1Text,
    lore2Text,
    titleStyle,
    taglineStyle,
    titleText: titleTextOut,
    ctaText: ctaTextOut,
    taglineText: taglineTextOut,
    btnStyle,
    btnHover,
    skipStyle,
    replayStyle,
    vignetteStyle,
    leaveStyle,
    loadStyle,
    titleClass: isPrism ? 'title-shift' : '',
    glowClass: isPrism ? 'glow-shift' : ''
  };
}

// Emblème 3D réutilisable (même GLB + rotation que la cinématique). Remplit son conteneur.
// Utilisé tel quel sur l'écran de connexion (Onboarding) via window.Emblem3D.
function Emblem3D(props) {
  const accent = props.accent || 'prisme';
  const spin = props.spin != null ? props.spin : Math.PI * 2 / 11;
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false,
      raf = 0,
      renderer = null,
      group = null,
      rim = null,
      scene = null,
      pmrem = null,
      envTex = null;
    (async () => {
      try {
        // import() natif, résolu par l'<importmap> d'index.html (cf. plus bas :
        // le détour par `new Function` n'a plus lieu d'être et coûtait 'unsafe-eval').
        const THREE = await import('three');
        const {
          GLTFLoader
        } = await import('three/addons/loaders/GLTFLoader.js');
        const {
          RoomEnvironment
        } = await import('three/addons/environments/RoomEnvironment.js');
        if (disposed) return;
        window.FA_DIAG && window.FA_DIAG.marque('three-importe');
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        renderer = new THREE.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: true
        });
        renderer.setPixelRatio(dpr);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.15;
        window.FA_DIAG && window.FA_DIAG.marque('renderer-cree');
        await cedeLeThread();
        if (disposed) return;
        scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
        camera.position.set(0, 0, 6);

        // Les lumieres d'abord : elles coutent quelques microsecondes et suffisent
        // a afficher l'embleme. L'environnement PMREM, lui, attend la premiere image.
        const key = new THREE.DirectionalLight(0xffffff, 2.4);
        key.position.set(2.5, 3, 4);
        scene.add(key);
        rim = new THREE.DirectionalLight(0x00f0ff, 1.4);
        rim.position.set(-3, 1.5, -2.5);
        scene.add(rim);
        scene.add(new THREE.AmbientLight(0xbfd8ff, 0.5));
        group = new THREE.Group();
        scene.add(group);
        await cedeLeThread();
        if (disposed) return;
        const loader = new GLTFLoader();
        loader.load(EMBLEM_GLB, gltf => {
          if (disposed) return;
          // Le jeton porte déjà ses deux faces (FA/FB) : centrage et échelle suffisent.
          const m1 = gltf.scene;
          const box = new THREE.Box3().setFromObject(m1);
          const size = box.getSize(new THREE.Vector3());
          const center = box.getCenter(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z) || 1;
          m1.position.sub(center);
          group.add(m1);
          group.scale.setScalar(2.9 / maxDim);
          window.FA_DIAG && window.FA_DIAG.marque('emblème-charge');
        }, undefined, err => {
          console.warn('GLB load error', err);
        });
        const clock = new THREE.Clock();
        const render = () => {
          raf = requestAnimationFrame(render);
          window.FA_DIAG && window.FA_DIAG.marque('1re-image');
          const w = canvas.clientWidth,
            h = canvas.clientHeight;
          if (w && h && (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr))) {
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
          }
          if (group) group.rotation.y = -clock.getElapsedTime() * spin;
          if (accent === 'prisme' && rim) {
            const tri = Math.abs(clock.getElapsedTime() / 5 % 1 * 2 - 1);
            rim.color.setHSL(0.092 + (0.511 - 0.092) * tri, 1, 0.62);
          }
          renderer.render(scene, camera);
        };
        render();

        // L'environnement d'eclairage arrive maintenant que quelque chose est a
        // l'ecran : c'est l'etape la plus chere de l'init (+366 ms mesurees) et
        // elle n'apporte que des reflets, dont l'absence pendant une image ne se
        // voit pas. La construire avant, c'etait retarder le premier rendu d'autant.
        await cedeLeThread();
        if (disposed || !scene) return;
        pmrem = new THREE.PMREMGenerator(renderer);
        envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        scene.environment = envTex;
        window.FA_DIAG && window.FA_DIAG.marque('pmrem-pret');
      } catch (e) {
        console.warn('three init failed', e);
      }
    })();
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      disposeThreeScene({
        scene,
        envTex,
        pmrem,
        renderer
      });
    };
  }, [accent, spin]);
  return /*#__PURE__*/React.createElement("canvas", {
    ref: canvasRef,
    draggable: false,
    style: {
      width: '100%',
      height: '100%',
      display: 'block',
      ...(props.style || {})
    }
  });
}
// BEGIN opening soundtrack
// One original MP3 spans the authored arena prelude and existing master assembly.
// This controller owns media events and pending play promises, not the timeline.
function createOpeningSoundtrack(audio, {getTime, onState, isHidden}) {
  let disposed = false, pending = false, generation = 0, resumeOnVisible = false;
  let pendingSeek = null, finished = false, fadeStart = null, fadeVolume = 1;
  const publish = () => {
    if (!disposed) onState({playing: !audio.paused && !audio.ended, muted: audio.muted});
  };
  const applySeek = () => {
    if (pendingSeek === null || disposed) return;
    try {
      const limit = Number.isFinite(audio.duration) ? Math.max(0, audio.duration - .001) : Infinity;
      audio.currentTime = Math.min(pendingSeek, limit);
      if (audio.readyState > 0) pendingSeek = null;
    } catch (error) { /* Metadata may not be available until loadedmetadata. */ }
  };
  const seek = time => {
    if (disposed) return;
    pendingSeek = Math.max(0, time);
    finished = false;
    fadeStart = null;
    applySeek();
  };
  const play = ({sync = true} = {}) => {
    if (disposed || isHidden() || pending || finished || fadeStart !== null) return;
    if (!audio.paused && !audio.ended) { publish(); return; }
    if (sync) seek(getTime());
    const request = ++generation;
    pending = true;
    try {
      Promise.resolve(audio.play()).then(() => {
        if (disposed || isHidden()) { audio.pause(); return; }
        if (request !== generation) return;
        pending = false;
        publish();
      }, () => {
        if (disposed || request !== generation) return;
        pending = false;
        publish(); // Autoplay rejection never becomes a false sound-on state.
      });
    } catch (error) { pending = false; publish(); }
  };
  const playing = () => {
    if (disposed || isHidden()) { audio.pause(); return; }
    publish();
  };
  const ended = () => { finished = true; publish(); };
  const events = {playing, pause: publish, ended, volumechange: publish, error: publish, loadedmetadata: applySeek};
  for (const [name, handler] of Object.entries(events)) audio.addEventListener(name, handler);
  audio.loop = false;
  audio.volume = 0;
  publish();
  return {
    seek, play,
    setMuted(value) { if (!disposed) { audio.muted = value; publish(); } },
    visibility() {
      if (disposed) return;
      if (isHidden()) {
        resumeOnVisible = !audio.paused || pending;
        ++generation;
        pending = false;
        audio.pause();
      } else if (resumeOnVisible) {
        resumeOnVisible = false;
        play({sync: false});
      }
    },
    fadeOut() {
      if (disposed) return;
      fadeStart = performance.now();
      fadeVolume = audio.volume;
    },
    tick() {
      if (disposed) return;
      if (fadeStart !== null) {
        const remaining = Math.max(0, 1 - (performance.now() - fadeStart) / 2200);
        audio.volume = fadeVolume * remaining;
        if (!remaining && !audio.paused) audio.pause();
      } else {
        const entry = Math.min(1, audio.currentTime / 2.2);
        const exit = Number.isFinite(audio.duration) ? Math.min(1, (audio.duration - audio.currentTime) / 2.2) : 1;
        audio.volume = Math.max(0, Math.min(entry, exit));
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      ++generation;
      for (const [name, handler] of Object.entries(events)) audio.removeEventListener(name, handler);
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
  };
}
// END opening soundtrack

// Layout and accessible names always contain the exact localized text. The
// changing visual layer is decorative, so screen readers never spell cipher.
const openingTextSegmenter = typeof Intl !== 'undefined' && Intl.Segmenter
  ? new Intl.Segmenter(undefined, {granularity: 'grapheme'}) : null;
const openingTextLayoutCache = new Map();
function openingTextColor(position) {
  const stops = [[.12, 213, 149, 83], [.43, 243, 232, 214], [.62, 227, 243, 237], [.88, 129, 220, 225]];
  let left = stops[0], right = stops[stops.length - 1];
  for (let index = 1; index < stops.length; index++) {
    if (position <= stops[index][0]) { left = stops[index - 1]; right = stops[index]; break; }
  }
  const mix = Math.max(0, Math.min(1, (position - left[0]) / (right[0] - left[0])));
  return `rgb(${left.slice(1).map((value, index) => Math.round(value + (right[index + 1] - value) * mix)).join(' ')})`;
}
function openingTextGraphemes(text) {
  return openingTextSegmenter ? Array.from(openingTextSegmenter.segment(text), part => part.segment)
    : text.match(/(?:\P{M}\p{M}*(?:\u200d\P{M}\p{M}*)*|\p{M}+)/gu) || [];
}
function openingTextLayout(text) {
  if (openingTextLayoutCache.has(text)) return openingTextLayoutCache.get(text);
  const parts = openingTextGraphemes(text), groups = [];
  parts.forEach((value, index) => {
    const previous = groups[groups.length - 1];
    if (/^\s+$/u.test(value)) groups.push({kind: 'space', indices: [index]});
    else if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(value)) {
      // CJK may wrap between characters. Opening punctuation stays with its
      // following character; closing punctuation stays with the previous one.
      if (previous?.kind === 'word' && previous.indices.every(i => /^[（《「『【〔〈(]$/u.test(parts[i]))) {
        previous.kind = 'cjk'; previous.indices.push(index);
      } else groups.push({kind: 'cjk', indices: [index]});
    } else if (previous?.kind === 'cjk' && /^[，。！？、；：）》」』】〕〉,.!?;:)]$/u.test(value)) previous.indices.push(index);
    else if (previous?.kind === 'word') previous.indices.push(index);
    else groups.push({kind: 'word', indices: [index]});
  });
  const result = {parts, groups, colors: parts.map((_, index) => openingTextColor((index + .5) / parts.length))};
  if (openingTextLayoutCache.size >= 128) openingTextLayoutCache.delete(openingTextLayoutCache.keys().next().value);
  openingTextLayoutCache.set(text, result);
  return result;
}
function OpeningDecryptText({text, progress, tick = 0, reducedMotion = false}) {
  const original = String(text ?? '');
  const visual = window.OpeningDecrypt.sample(original, progress, tick, reducedMotion);
  const active = !reducedMotion && progress < 1;
  const effectTick = active ? tick : 0;
  const {parts, groups, colors} = openingTextLayout(original);
  const cipher = visual === original ? parts : openingTextGraphemes(visual);
  const words = groups.map((group, groupIndex) => group.kind === 'space' ? parts[group.indices[0]]
    : React.createElement("span", {className: `opening-decrypt-word opening-decrypt-word--${group.kind}`, key: groupIndex},
      group.indices.map(index => React.createElement("span", {
        className: "opening-decrypt-cell", key: index, "data-original": parts[index]
      }, React.createElement("span", {
        className: `opening-decrypt-glyph${cipher[index] === parts[index] ? active && /[\p{L}\p{N}]/u.test(parts[index]) ? ' is-candidate' : '' : ' is-cipher'}`,
        style: {'--opening-glyph-color': colors[index],
          '--decrypt-dx': `${active ? ((effectTick * 7 + index * 3) % 5 - 2) * .22 : 0}px`,
          '--decrypt-dy': `${active ? ((effectTick * 3 + index * 7) % 3 - 1) * .18 : 0}px`}
      }, cipher[index])))));
  return React.createElement("span", {
    className: "opening-decrypt", "data-decrypt-phase": active ? progress < .72 ? 'search' : 'locking' : 'complete',
    style: {'--decrypt-grain-offset': `${effectTick % 3}px`}
  },
    React.createElement("span", {className: "opening-decrypt-visual", "aria-hidden": "true"}, words),
    React.createElement("span", {className: "opening-decrypt-source"}, original));
}

// Revoir and the entry protocol appear after the global timeline stops writing
// React state. Their short text clock pauses when hidden and releases its RAF.
function useOpeningTextClock(active, instant, duration) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!active) { setElapsed(0); return; }
    if (instant) { setElapsed(duration); return; }
    let disposed = false, frame = 0, time = 0, bucket = -1, last = performance.now();
    setElapsed(0);
    const visibility = () => { last = performance.now(); };
    const step = now => {
      if (disposed) return;
      const stamp = Math.max(now, last);
      if (!document.hidden) time += (stamp - last) / 1000;
      last = stamp;
      const nextBucket = Math.floor(time * 60);
      if (time >= duration) { setElapsed(duration); return; }
      if (nextBucket !== bucket) { bucket = nextBucket; setElapsed(bucket / 60); }
      frame = requestAnimationFrame(step);
    };
    document.addEventListener('visibilitychange', visibility);
    frame = requestAnimationFrame(step);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [active, instant, duration]);
  return instant && active ? duration : elapsed;
}

// Visible symbols remain separate from the animated, localized labels.
function openingControlIcon(kind) {
  const speaker = 'M11 5 6 9H3v6h3l5 4V5Z';
  const d = kind === 'replay'
    ? 'M3 11a9 9 0 1 1 2.4 7.4M3 5v6h6'
    : kind === 'skip' ? 'm5 6 8 6-8 6V6Zm12 0v12'
    : speaker + (kind === 'mute' ? 'm5 5 5 5m0-5-5 5' : 'M15 8a5.5 5.5 0 0 1 0 8m2.5-10.5a9 9 0 0 1 0 13');
  return React.createElement('span', {className:'cine-control-icon','aria-hidden':true},
    React.createElement('svg', {viewBox:'0 0 24 24',width:18,height:18,fill:'none',stroke:'currentColor',strokeWidth:1.6,strokeLinecap:'round',strokeLinejoin:'round',focusable:'false'},
      React.createElement('path', {d})));
}
function Cinematique(props) {
  const active = props.active !== false;
  const activeRef = useRef(active);
  activeRef.current = active;
  const resumeRenderRef = useRef(null);
  useEffect(() => { if (active) resumeRenderRef.current?.(); }, [active]);
  const awakening = props.variant === 'awakening' && !!window.FA_CINE_AWAKENING;
  const duration = awakening ? OPENING_ASSEMBLY_START + window.DesignOpeningAssembly.duration : CINE_DUR;
  const [reducedMotion, setReducedMotion] = useState(() => awakening && (props.reducedMotion === true || window.matchMedia('(prefers-reduced-motion: reduce)').matches));
  const accent = props.accent || 'prisme';
  const fullQuality = !!props.fullQuality;
  const loreAnim = props.loreAnim || 'decrypt';
  const titleText = props.titleText || 'FRACTAL ARENA';
  const ctaText = props.ctaText || I18N.t('CINE_CTA');
  const tagline = props.tagline || I18N.t('CINE_TAGLINE');
  const loreLine1 = props.loreLine1 || I18N.t('CINE_LORE1');
  const loreLine2 = props.loreLine2 || I18N.t('CINE_LORE2');
  const [t, setT] = useState(0);
  const [ended, setEnded] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [audioStarted, setAudioStarted] = useState(false);
  const [audioMuted, setAudioMuted] = useState(false);
  const [hover, setHover] = useState(false);
  const [replayHover, setReplayHover] = useState(false);
  // Repli : si la 3D echoue (contexte WebGL refuse, GLB introuvable), on bascule
  // sur la sequence bakee plutot que de laisser un trou noir a la place de
  // l'embleme. Meme regle que tout window.FA_* : un echec doit avoir un repli.
  const [troisDKo, setTroisDKo] = useState(false);
  const [visualReady, setVisualReady] = useState(!awakening);
  const [preludeReady, setPreludeReady] = useState(!awakening);
  const tRef = useRef(0);
  const rafRef = useRef(0);
  const lastRef = useRef(0);
  const audioFadeRef = useRef(0);
  const canvasRef = useRef(null);
  const energyFrameRef = useRef(null);
  const logoFlowRef = useRef(null);
  const leftPillarEnergyRef = useRef(null);
  const rightPillarEnergyRef = useRef(null);
  const leftPillarLogoRef = useRef(null);
  const rightPillarLogoRef = useRef(null);
  const audioRef = useRef(null);
  const soundtrackRef = useRef(null);
  const openingRootRef = useRef(null);
  const enterT1 = useRef(0);
  const enterT2 = useRef(0);
  const onEnterRef = useRef(props.onEnter);
  onEnterRef.current = props.onEnter;
  const audioStartedRef = useRef(false);
  const audioMutedRef = useRef(false);
  audioMutedRef.current = audioMuted;
  const skipDecryptRef = useRef(false);
  const instantText = reducedMotion || skipDecryptRef.current;
  const replayTextTime = useOpeningTextClock(awakening && ended && !leaving, instantText, .6);
  const protocolTextTime = useOpeningTextClock(awakening && loading, instantText, .65);

  // ——— boucle timeline ———
  const start = useCallback((from = 0) => {
    cancelAnimationFrame(rafRef.current);
    const initial = reducedMotion ? duration : from;
    skipDecryptRef.current = reducedMotion || from >= duration;
    let endReached = initial >= duration;
    let lastUiFrame = -1;
    tRef.current = initial;
    setT(initial);
    setEnded(endReached);
    setLeaving(false);
    setLoading(false);
    if (awakening) soundtrackRef.current?.seek(initial);
    if (reducedMotion) return;
    lastRef.current = performance.now();
    if (window.FA_DIAG) window.FA_DIAG.dureeCine = duration;
    window.FA_DIAG && window.FA_DIAG.marque('cine-t0');
    const loop = now => {
      // A RAF timestamp describes frame start, which can precede the click's
      // performance.now(). Never rewind a just-skipped ending below duration:
      // endReached is already true, so a sub-duration UI would stay disabled.
      const stamp = Math.max(lastRef.current, now);
      const delta = (stamp - lastRef.current) / 1000;
      const dt = awakening ? document.hidden ? 0 : delta : Math.min(0.05, delta);
      lastRef.current = stamp;
      const nt = tRef.current + dt;
      // Une seule horloge visible pour la cinématique et la rotation d'attente.
      // L'interface reste finale après duration ; le rendu 3D continue sans reset.
      if (nt >= (awakening ? OPENING_ASSEMBLY_START + .6 : 8.4)) window.FA_DIAG && window.FA_DIAG.marque('cine-embleme');
      if (nt >= duration) {
        tRef.current = awakening ? nt : duration;
        if (!endReached) {
          endReached = true;
          setT(duration);
          setEnded(true);
          window.FA_DIAG && window.FA_DIAG.marque('cine-fin');
        }
        if (!awakening) return;
        if (!document.hidden) energyFrameRef.current?.(nt);
      } else {
        tRef.current = nt;
        // The text/camera state does not need a React commit at 144/240 Hz.
        const uiFrame = Math.floor(nt * 60);
        if (uiFrame !== lastUiFrame) { lastUiFrame = uiFrame; setT(nt); }
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
  }, [awakening, duration, reducedMotion]);
  const skip = useCallback(() => {
    if (awakening) {
      start(duration);
      return;
    }
    cancelAnimationFrame(rafRef.current);
    tRef.current = duration;
    setT(duration);
    setEnded(true);
  }, [awakening, duration, start]);
  const replay = useCallback(() => {
    start();
    if (awakening) {
      if (!audioMutedRef.current) soundtrackRef.current?.play();
      return;
    }
    const a = audioRef.current;
    if (a && audioStartedRef.current) {
      try {
        a.currentTime = 0;
        a.play().catch(() => {});
      } catch (e) {}
    }
  }, [start, awakening]);
  const enter = useCallback(() => {
    if (awakening) cancelAnimationFrame(rafRef.current);
    if (awakening) soundtrackRef.current?.fadeOut();
    setLeaving(true);
    clearTimeout(enterT1.current);
    clearTimeout(enterT2.current);
    enterT1.current = setTimeout(() => setLoading(true), 650);
    enterT2.current = setTimeout(() => {
      if (onEnterRef.current) onEnterRef.current();
    }, 2200);
  }, [awakening]);

  // ——— audio (démarre au premier geste, fondu entrée/sortie) ———
  const startAudio = useCallback(() => {
    if (awakening) {
      if (!audioMutedRef.current) soundtrackRef.current?.play();
      return;
    }
    const a = audioRef.current;
    if (!a) return;
    if (audioStartedRef.current) return; // déjà démarré
    a.loop = false;
    a.muted = audioMutedRef.current;
    a.volume = 0;
    const p = a.play();
    if (p && p.then) p.then(() => {
      if (!audioStartedRef.current) {
        audioStartedRef.current = true;
        setAudioStarted(true);
      }
    }).catch(() => {});
  }, [awakening]);
  const toggleSound = useCallback(() => {
    const a = audioRef.current;
    const m = awakening && !audioStartedRef.current ? false : !audioMutedRef.current;
    audioMutedRef.current = m;
    setAudioMuted(m);
    if (awakening) soundtrackRef.current?.setMuted(m);
    if (a) a.muted = m;
    if (!m && !audioStartedRef.current) startAudio(); // on réactive → (re)tente le démarrage
  }, [startAudio, awakening]);

  // démarrage timeline + listeners audio
  useEffect(() => {
    if (!awakening) return;
    const audio = audioRef.current;
    if (!audio) return;
    const ready = () => window.FA_PREP && window.FA_PREP.etape('audio');
    if (audio.readyState >= 4) ready();
    else audio.addEventListener('canplaythrough', ready, {once: true});
    try { audio.load(); } catch (_) { /* Le plafond du splash libère le joueur si le média échoue. */ }
    return () => audio.removeEventListener('canplaythrough', ready);
  }, [awakening]);

  useEffect(() => {
    if (!awakening || !document.fonts || !document.fonts.ready) return;
    document.fonts.ready.then(() => window.FA_PREP && window.FA_PREP.etape('polices'));
  }, [awakening]);

  useEffect(() => {
    if (!active) return;
    if (awakening && (!visualReady || !preludeReady)) return;
    const audio = audioRef.current;
    if (awakening && audio) {
      // An effect restart (native reduced-motion change) restores the media URL
      // removed by the previous controller's complete resource cleanup.
      if (!audio.getAttribute('src')) audio.setAttribute('src', 'assets/FA_intro.mp3');
      soundtrackRef.current = createOpeningSoundtrack(audio, {
        getTime: () => tRef.current,
        isHidden: () => document.hidden,
        onState: state => {
          audioStartedRef.current = state.playing;
          audioMutedRef.current = state.muted;
          setAudioStarted(state.playing);
          setAudioMuted(state.muted);
        }
      });
    }
    start();
    if (!awakening || !reducedMotion) startAudio(); // Browser permission still controls autoplay.
    const onGesture = event => {
      if (awakening && event.target?.closest?.('.cine-awakening-control--sound')) return;
      startAudio();
    };
    // Only interactions inside this cinematic may unlock its original music.
    const gestureTarget = awakening ? openingRootRef.current : window;
    gestureTarget?.addEventListener('pointerdown', onGesture);
    gestureTarget?.addEventListener('keydown', onGesture);
    const fade = () => {
      const a = audioRef.current;
      if (awakening) soundtrackRef.current?.tick();
      else if (a && !a.paused && a.duration) {
        const fd = 2.2,
          ct = a.currentTime,
          d = a.duration;
        let v = 1;
        if (ct < fd) v = ct / fd;else if (ct > d - fd) v = Math.max(0, (d - ct) / fd);
        a.volume = Math.max(0, Math.min(1, v));
      }
      audioFadeRef.current = requestAnimationFrame(fade);
    };
    audioFadeRef.current = requestAnimationFrame(fade);
    const visibility = () => {
      lastRef.current = performance.now();
      soundtrackRef.current?.visibility();
    };
    if (awakening) document.addEventListener('visibilitychange', visibility);
    return () => {
      cancelAnimationFrame(rafRef.current);
      cancelAnimationFrame(audioFadeRef.current);
      clearTimeout(enterT1.current);
      clearTimeout(enterT2.current);
      gestureTarget?.removeEventListener('pointerdown', onGesture);
      gestureTarget?.removeEventListener('keydown', onGesture);
      document.removeEventListener('visibilitychange', visibility);
      soundtrackRef.current?.dispose();
      soundtrackRef.current = null;
      audioStartedRef.current = false;
    };
  }, [start, startAudio, awakening, visualReady, preludeReady, reducedMotion, active]);
  useEffect(() => {
    if (!awakening) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReducedMotion(props.reducedMotion === true || media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, [awakening]);

  // ——— emblème 3D (Three.js + GLB) ———
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.removeAttribute('data-model-quality');
    const logoMirrors = awakening ? [leftPillarLogoRef, rightPillarLogoRef].map(ref => {
      const node = ref.current, context = node && node.getContext('2d', {alpha: true});
      return context ? {canvas: node, context} : null;
    }).filter(Boolean) : [];
    let disposed = false;
    let raf = 0,
      settleReady = 0,
      renderer = null,
      group = null,
      rim = null,
      scene = null,
      pmrem = null,
      envTex = null;
    let brandLease = null;
    const litMaterials = new Set();
    let resizeObserver = null, sizeDirty = true, stageWidth = 0, stageHeight = 0;
    const invalidateSize = () => { sizeDirty = true; };
    let assemblyMotion = null;
    let joinedFramingWidth = 1, assemblyOffsetScale = 1;
    let environmentReady = false,
      visualReported = false;
    const contextLost = event => {
      event.preventDefault();
      if (!disposed) {
        cancelAnimationFrame(raf);
        setTroisDKo(true);
        if (awakening) setVisualReady(true);
      }
    };
    canvas.addEventListener('webglcontextlost', contextLost);
    (async () => {
      try {
        // import() natif, résolu par l'<importmap> d'index.html. Il passait autrefois
        // par un `new Function` pour être masqué au Babel du navigateur, qui le
        // réécrivait en require() ; ce transformeur ne tourne plus (build/), et le
        // détour coûtait 'unsafe-eval' dans la CSP.
        const THREE = await import('three');
        const {
          GLTFLoader
        } = await import('three/addons/loaders/GLTFLoader.js');
        const {
          RoomEnvironment
        } = await import('three/addons/environments/RoomEnvironment.js');
        if (disposed) return;
        window.FA_DIAG && window.FA_DIAG.marque('three-importe');
        window.FA_PREP && window.FA_PREP.etape('three');
        const dpr = Math.min(1.5, window.devicePixelRatio || 1);
        renderer = new THREE.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: true
        });
        renderer.setPixelRatio(dpr);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = awakening ? 1.4 : 1.15;
        window.FA_DIAG && window.FA_DIAG.marque('renderer-cree');
        await cedeLeThread();
        if (disposed) return;
        scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
        camera.position.set(0, 0, 6);

        // Les lumieres d'abord : elles coutent quelques microsecondes et suffisent
        // a afficher l'embleme. L'environnement PMREM, lui, attend la premiere image.
        const key = new THREE.DirectionalLight(0xffffff, 2.4);
        key.position.set(2.5, 3, 4);
        scene.add(key);
        rim = new THREE.DirectionalLight(0x00f0ff, 1.4);
        rim.position.set(-3, 1.5, -2.5);
        scene.add(rim);
        scene.add(new THREE.AmbientLight(0xbfd8ff, 0.5));
        if (awakening) {
          // A broad frontal fill keeps the dark metal inscription readable as
          // the token turns, while the original amber/cyan accents stay intact.
          const fill = new THREE.DirectionalLight(0xe8f1ff, 4);
          fill.position.set(0, 1, 6);
          scene.add(fill);
        }
        let amber = null;
        if (awakening) {
          amber = new THREE.DirectionalLight(0xffb46e, 1.2);
          amber.position.set(-3, 1, 4);
          scene.add(amber);
        }
        group = new THREE.Group();
        scene.add(group);
        await cedeLeThread();
        if (disposed) return;
        if (fullQuality) {
          const moduleUrl = new URL('brand-model.js', document.baseURI);
          moduleUrl.searchParams.set('v', window.FA_ASSET_V || '365');
          const {
            acquireBrandModel,
            createBrandAssembly
          } = await import(moduleUrl.href);
          if (disposed) return;
          const lease = await acquireBrandModel(THREE, GLTFLoader);
          if (disposed) {
            lease.release();
            return;
          }
          window.FA_PREP && window.FA_PREP.etape('glb');
          brandLease = lease;
          if (awakening) {
            const copies = new Map();
            brandLease.root.traverse(node => {
              if (!node.material) return;
              const lightMaterial = source => {
                if (!copies.has(source)) {
                  const material = source.clone();
                  material.envMapIntensity = 2.4;
                  copies.set(source, material); litMaterials.add(material);
                }
                return copies.get(source);
              };
              node.material = Array.isArray(node.material) ? node.material.map(lightMaterial) : lightMaterial(node.material);
            });
            assemblyMotion = createBrandAssembly(brandLease.root);
            const size = new THREE.Box3().setFromObject(brandLease.root).getSize(new THREE.Vector3());
            // Measure the real joined masters once, before animating their poses.
            joinedFramingWidth = Math.hypot(size.x, size.z);
            assemblyOffsetScale = brandLease.root.scale.x;
          }
          // Les maîtres sont déjà centrés, normalisés et assemblés dos à dos.
          group.add(brandLease.root);
          group.scale.setScalar(2.9);
          window.FA_DIAG && window.FA_DIAG.marque('emblème-charge');
        } else {
          const loader = new GLTFLoader();
          loader.load(EMBLEM_GLB, gltf => {
            if (disposed) {
              disposeThreeScene({
                scene: gltf.scene
              });
              return;
            }
            // Le jeton porte déjà ses deux faces (FA/FB) : centrage et échelle suffisent.
            const m1 = gltf.scene;
            const box = new THREE.Box3().setFromObject(m1);
            const size = box.getSize(new THREE.Vector3());
            const center = box.getCenter(new THREE.Vector3());
            const maxDim = Math.max(size.x, size.y, size.z) || 1;
            m1.position.sub(center);
            group.add(m1);
            group.scale.setScalar(2.9 / maxDim);
            window.FA_DIAG && window.FA_DIAG.marque('emblème-charge');
          }, undefined, err => {
            console.warn('GLB load error', err);
            // Sans modele il n'y aura jamais rien a montrer : repli sur le bake.
            if (!disposed) {
              cancelAnimationFrame(raf);
              setTroisDKo(true);
              if (awakening) setVisualReady(true);
            }
          });
        }
        const clock = new THREE.Clock();
        let lastRenderFrame = -1;
        if (window.ResizeObserver) {
          resizeObserver = new ResizeObserver(invalidateSize);
          resizeObserver.observe(canvas);
          logoMirrors.forEach(mirror => resizeObserver.observe(mirror.canvas));
        } else window.addEventListener('resize', invalidateSize);
        const render = (now = performance.now()) => {
          raf = 0;
          if (disposed) return;
          if (awakening && document.hidden) { raf = requestAnimationFrame(render); return; }
          const renderFrame = Math.floor(now * 60 / 1000);
          if (renderFrame === lastRenderFrame) { raf = requestAnimationFrame(render); return; }
          lastRenderFrame = renderFrame;
          window.FA_DIAG && window.FA_DIAG.marque('1re-image');
          if (sizeDirty) {
            sizeDirty = false;
            stageWidth = canvas.clientWidth; stageHeight = canvas.clientHeight;
            if (stageWidth && stageHeight) {
              // Three floors the physical size. Comparing to a rounded size
              // previously reallocated the drawing buffer on fractional DPRs.
              renderer.setSize(stageWidth, stageHeight, false);
              camera.aspect = stageWidth / stageHeight;
              camera.updateProjectionMatrix();
              for (const mirror of logoMirrors) {
                const node = mirror.canvas;
                node.style.aspectRatio = `${stageWidth} / ${stageHeight}`;
                const height = Math.max(1, Math.floor(node.clientHeight * dpr));
                const width = Math.max(1, Math.floor(height * stageWidth / stageHeight));
                if (node.width !== width) node.width = width;
                if (node.height !== height) node.height = height;
              }
            }
          }
          const w = stageWidth, h = stageHeight;
          if (awakening) {
            const p = window.DesignOpeningAssembly.sample(Math.max(0, tRef.current - OPENING_ASSEMBLY_START), {
              reducedMotion
            });
            const aspect = w > 0 && h > 0 ? w / h : 1;
            // Les deux pièces restent dans le cadre, même ouvertes sur mobile.
            if (assemblyMotion) assemblyMotion.apply(p);
            // Add the choreography's separation to the measured joined bound.
            // This envelope closes smoothly, without following each rotation.
            const framingWidth = joinedFramingWidth + p.framingExtraWidth * assemblyOffsetScale;
            const framing = Math.max(1.15, framingWidth * p.modelScale / (2 * Math.tan(Math.PI / 12) * aspect * .84 * p.cameraZ));
            const distance = p.cameraZ * framing;
            camera.position.set(0, 0, distance);
            camera.lookAt(p.lookX, p.lookY, 0);
            group.scale.setScalar(p.modelScale);
            group.rotation.set(p.rotationX, p.rotationY, p.rotationZ || 0);
            // One centred stage between the pillars, above the title.
            group.position.set(0, p.modelY, p.modelZ || 0);
            key.intensity = p.keyIntensity;
            rim.intensity = p.rimIntensity;
            if (amber) amber.intensity = p.amberIntensity;
          } else {
            if (group) group.rotation.y = -clock.getElapsedTime() * (Math.PI * 2 / 11);
            if (accent === 'prisme' && rim) {
              const tri = Math.abs(clock.getElapsedTime() / 5 % 1 * 2 - 1);
              rim.color.setHSL(0.092 + (0.511 - 0.092) * tri, 1, 0.62);
            }
          }
          renderer.render(scene, camera);
          // Copy immediately while the WebGL frame is available. Each pillar
          // shows the same original masters, without another 3D scene/upload.
          if (w > 0 && h > 0) for (const mirror of logoMirrors) {
            const node = mirror.canvas, width = node.width, height = node.height;
            mirror.context.clearRect(0, 0, width, height);
            mirror.context.drawImage(canvas, 0, 0, width, height);
            node.dataset.logoTime = tRef.current.toFixed(3);
            if (brandLease) node.dataset.modelQuality = 'original-2k-4k';
          }
          // Le même temps zéro reste affiché pendant l'upload et la compilation GPU.
          // La séquence démarre seulement après un rendu du modèle éclairé.
          if (awakening && environmentReady && group.children.length && !visualReported) {
            visualReported = true;
            // Give the GPU/compositor two presentation frames after its first
            // fully lit draw before allowing visible text animation to start.
            settleReady = requestAnimationFrame(() => {
              if (disposed) return;
              settleReady = requestAnimationFrame(() => { if (!disposed) setVisualReady(true); });
            });
          }
          if (brandLease && !canvas.hasAttribute('data-model-quality')) canvas.setAttribute('data-model-quality', 'original-2k-4k');
          // While the boot logo is visible, leave this prepared renderer idle.
          // Activating the cinematic resumes it without a new context/upload.
          if (!awakening || !visualReported || activeRef.current) raf = requestAnimationFrame(render);
        };
        resumeRenderRef.current = () => { if (!disposed && !raf) raf = requestAnimationFrame(render); };
        if (!awakening || activeRef.current) render();

        // In the isolated opening this work happens behind the loading screen,
        // before either logo rotation or decryption becomes visible.
        await cedeLeThread();
        if (disposed || !scene) return;
        pmrem = new THREE.PMREMGenerator(renderer);
        const room = new RoomEnvironment();
        try {
          envTex = pmrem.fromScene(room, 0.04).texture;
        } finally {
          room.dispose();
        }
        scene.environment = envTex;
        window.FA_PREP && window.FA_PREP.etape('environnement');
        if (awakening && !activeRef.current) {
          const textures = new Set();
          group.traverse(node => {
            for (const material of [node.material].flat().filter(Boolean)) {
              for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
            }
          });
          for (const texture of textures) {
            if (disposed) return;
            renderer.initTexture(texture);
            await cedeLeThread();
          }
          if (disposed) return;
          window.FA_PREP && window.FA_PREP.etape('textures');
          if (renderer.compileAsync) await renderer.compileAsync(scene, camera);
          else renderer.compile(scene, camera);
          if (disposed) return;
          window.FA_PREP && window.FA_PREP.etape('shaders');
        }
        environmentReady = true;
        if (!raf) render();
        window.FA_DIAG && window.FA_DIAG.marque('pmrem-pret');
      } catch (e) {
        console.warn('three init failed', e);
        // Contexte WebGL refuse, import three en echec… : repli sur le bake.
        if (!disposed) {
          cancelAnimationFrame(raf);
          setTroisDKo(true);
          if (awakening) setVisualReady(true);
        }
      }
    })();
    return () => {
      disposed = true;
      resumeRenderRef.current = null;
      cancelAnimationFrame(raf);
      cancelAnimationFrame(settleReady);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', invalidateSize);
      canvas.removeEventListener('webglcontextlost', contextLost);
      logoMirrors.forEach(mirror => { mirror.canvas.width = 1; mirror.canvas.height = 1; });
      if (brandLease) {
        group.remove(brandLease.root);
        brandLease.release();
        brandLease = null;
      }
      litMaterials.forEach(material => material.dispose());
      disposeThreeScene({
        scene,
        envTex,
        pmrem,
        renderer
      });
    };
  }, [accent, fullQuality, troisDKo, awakening, reducedMotion, duration]);
  const v = useMemo(() => cineVals(t, {
    accent,
    loreAnim,
    titleText,
    ctaText,
    tagline,
    loreLine1,
    loreLine2,
    ended,
    leaving,
    loading
  }), [t, accent, loreAnim, titleText, ctaText, tagline, loreLine1, loreLine2, ended, leaving, loading]);
  const soundOn = !audioMuted && (!awakening || audioStarted);
  const soundLabel = `${I18N.t('CINE_SOUND')} ${soundOn ? '◉' : '○'}`;
  const accColor = {
    elec: '#00F0FF',
    forge: '#B026FF',
    fire: '#F7931A',
    gold: '#FFE600'
  }[accent] || '#00F0FF';
  const ar = parseInt(accColor.slice(1, 3), 16),
    ag = parseInt(accColor.slice(3, 5), 16),
    ab = parseInt(accColor.slice(5, 7), 16);
  const soundBtnStyle = {
    position: 'absolute',
    top: '22px',
    left: '24px',
    padding: '8px 14px',
    fontFamily: "'JetBrains Mono',monospace",
    fontSize: '12px',
    letterSpacing: '0.18em',
    color: soundOn ? accColor : '#7F8DAD',
    background: 'rgba(10,15,30,0.5)',
    border: `1px solid ${soundOn ? `rgba(${ar},${ag},${ab},0.5)` : '#1d2740'}`,
    cursor: 'pointer',
    textTransform: 'uppercase'
  };

  // embers (générés une fois, comme dans le design)
  const embers = useMemo(() => Array.from({
    length: 30
  }, (_, i) => {
    const cy = Math.random() < 0.42;
    const s = 2 + Math.random() * 3.2;
    const left = Math.random() * 100;
    const dur = 6 + Math.random() * 7;
    const delay = -Math.random() * 12;
    const drift = (Math.random() * 2 - 1) * 60;
    return {
      id: i,
      style: {
        position: 'absolute',
        left: left + '%',
        bottom: '-12px',
        width: s + 'px',
        height: s + 'px',
        borderRadius: '50%',
        background: cy ? '#00F0FF' : '#F7931A',
        boxShadow: `0 0 ${s * 2.2}px ${s * 0.7}px ${cy ? 'rgba(0,240,255,.55)' : 'rgba(247,147,26,.7)'}`,
        animation: `cineRise ${dur}s linear ${delay}s infinite`,
        '--drift': drift + 'px',
        pointerEvents: 'none'
      }
    };
  }), []);
  if (awakening) {
    const assemblyTime = Math.max(0, t - OPENING_ASSEMBLY_START);
    const prelude = !reducedMotion && t < OPENING_PRELUDE_DUR;
    const ready = visualReady && preludeReady;
    const designed = window.DesignOpeningScene.sample(t, {reducedMotion});
    const p = window.DesignOpeningAssembly.sample(assemblyTime, {
      reducedMotion
    });
    const textTick = Math.floor(t * 60), textTime = textTick / 60;
    const textAssemblyTime = Math.max(0, textTime - OPENING_ASSEMBLY_START);
    const decrypt = (text, progress, tick = textTick) => React.createElement(OpeningDecryptText, {
      text, progress, tick, reducedMotion: instantText
    });
    return /*#__PURE__*/React.createElement("div", {
      ref: openingRootRef,
      className: "cine-awakening opening-unified",
      "data-screen-label": "cinematique-ouverture",
      "data-opening-stage": loading ? 'protocol' : ended ? 'play' : 'cinematic',
      "data-opening-segment": prelude ? (t < OPENING_ASSEMBLY_START ? 'approach' : 'convergence') : 'reveal',
      "data-cine-phase": t < OPENING_ASSEMBLY_START ? 'approach' : p.phase,
      "data-cine-time": t.toFixed(2),
      "data-assembly-time": assemblyTime.toFixed(2),
      "data-visual-ready": ready,
      "data-opening-active": String(active),
      style: {
        '--cine-city-opacity': p.cityOpacity,
        '--cine-city-scale': p.cityScale,
        '--cine-pulse-opacity': p.pulseOpacity,
        '--cine-contact-opacity': p.contactGlow,
        '--cine-emblem-opacity': t < OPENING_ASSEMBLY_START && !reducedMotion ? .015 : p.emblemOpacity,
        '--cine-title-opacity': p.titleOpacity,
        '--cine-tagline-opacity': p.taglineOpacity,
        '--cine-cta-opacity': p.ctaOpacity,
        '--opening-logo-camera-scale': reducedMotion ? 1 : designed.cameraScale,
        '--opening-logo-camera-y': reducedMotion ? 0 : designed.cameraY,
        '--opening-first-opacity': designed.firstOpacity,
        '--opening-first-y': designed.firstY,
        '--opening-second-opacity': designed.secondOpacity,
        '--opening-second-y': designed.secondY
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "opening-design-scene",
      "data-design-phase": designed.phase,
      style: {
        '--opening-scene-opacity': designed.sceneOpacity,
        '--opening-camera-scale': designed.cameraScale,
        '--opening-camera-y': designed.cameraY,
        '--opening-image-opacity': designed.imageOpacity,
        '--opening-mist-opacity': designed.mistOpacity,
        '--opening-stands-opacity': designed.standsOpacity,
        '--opening-paths-opacity': designed.pathsOpacity,
        '--opening-path-progress': designed.pathProgress,
        '--opening-core-opacity': designed.coreOpacity,
        '--opening-core-scale': designed.coreScale,
        '--opening-first-opacity': designed.firstOpacity,
        '--opening-first-y': designed.firstY,
        '--opening-second-opacity': designed.secondOpacity,
        '--opening-second-y': designed.secondY
      }
    }, /*#__PURE__*/React.createElement("picture", null, /*#__PURE__*/React.createElement("source", {
      media: "(max-width: 640px)",
      srcSet: "/assets/opening-design-20261101/arena-awakening-mobile.webp"
    }), /*#__PURE__*/React.createElement("img", {
      className: "opening-design-image",
      src: "/assets/opening-design-20261101/arena-awakening.webp",
      alt: "", draggable: false, fetchPriority: "high",
      onLoad: event => {
        const img = event.currentTarget;
        window.FA_PREP && window.FA_PREP.etape('images');
        // Finish image decoding while the loader still covers the scene.
        Promise.resolve(img.decode ? img.decode() : undefined).catch(() => {}).then(() => {
          if (img.isConnected) setPreludeReady(true);
        });
      }, onError: () => setPreludeReady(true)
    })), /*#__PURE__*/React.createElement("div", {className: "opening-design-shade"}),
    /*#__PURE__*/React.createElement("div", {className: "opening-design-mist"}),
    !reducedMotion && /*#__PURE__*/React.createElement("div", {className: "opening-stand-camera", "aria-hidden": "true"},
      /*#__PURE__*/React.createElement("div", {className: "opening-stand-map"},
        window.DesignOpeningScene.bridgeTracks.map(track => /*#__PURE__*/React.createElement("svg", {
          key: track.id, className: "opening-bridge-lights opening-bridge-lights--" + track.id,
          viewBox: track.viewBox, preserveAspectRatio: "none", "aria-hidden": "true", focusable: "false"
        }, track.paths.map((path, side) => /*#__PURE__*/React.createElement("g", {
          key: side, className: side ? "opening-bridge-lane is-cyan" : "opening-bridge-lane is-amber"
        }, ['trail', 'glow', 'core'].map(layer => /*#__PURE__*/React.createElement("path", {
          key: layer, d: path, pathLength: 100,
          className: "opening-bridge-pulse opening-bridge-pulse--" + layer
        })))))),
        window.DesignOpeningScene.standFlashes.map(flash => /*#__PURE__*/React.createElement("i", {
          key: flash.id, className: "opening-stand-flash",
          style: {
            '--stand-x': flash.x + '%', '--stand-y': flash.y + '%',
            '--stand-mobile-x': flash.mobileX + '%', '--stand-mobile-y': flash.mobileY + '%',
            '--stand-period': flash.period + 's', '--stand-delay': flash.delay + 's'
          }
        }))))),
    !reducedMotion && window.OpeningEnergy && /*#__PURE__*/React.createElement("svg", {
      ref: logoFlowRef, className: "opening-logo-flow", "aria-hidden": "true", focusable: "false"
    }, ['amber', 'cyan'].map((color, side) => /*#__PURE__*/React.createElement("g", {
      key: color, className: "opening-logo-flow-lane is-" + color, "data-flow-side": side
    }, ['mist', 'thread', 'trail', 'glow', 'pulse'].map(layer => /*#__PURE__*/React.createElement("path", {
      key: layer, pathLength: 100, className: "opening-logo-flow-" + layer
    }))))),
    !reducedMotion && window.OpeningEnergy && /*#__PURE__*/React.createElement("div", {
      className: "opening-pillar-energy-camera", "aria-hidden": "true"
    }, /*#__PURE__*/React.createElement("div", {className: "opening-stand-map"},
      /*#__PURE__*/React.createElement("canvas", {ref: leftPillarEnergyRef,
        className: "opening-energy opening-pillar-energy opening-pillar-energy--left", "aria-hidden": "true", role: "presentation"}),
      /*#__PURE__*/React.createElement("canvas", {ref: rightPillarEnergyRef,
        className: "opening-energy opening-pillar-energy opening-pillar-energy--right", "aria-hidden": "true", role: "presentation"}))),
    !reducedMotion && window.OpeningEnergy && /*#__PURE__*/React.createElement(window.OpeningEnergy, {
      time: t, reducedMotion, frameRef: energyFrameRef, mirrorRefs: [leftPillarEnergyRef, rightPillarEnergyRef], flowRef: logoFlowRef
    }),
    /*#__PURE__*/React.createElement("div", {className: "opening-pillar-logo-camera", "aria-hidden": "true"},
      /*#__PURE__*/React.createElement("div", {className: "opening-stand-map"},
        [leftPillarLogoRef, rightPillarLogoRef].map((ref, index) => CINE_3D && !troisDKo
          ? /*#__PURE__*/React.createElement("canvas", {key: index, ref,
              className: "opening-pillar-logo opening-pillar-energy--" + (index ? "right" : "left"),
              "aria-hidden": "true", role: "presentation"})
          : /*#__PURE__*/React.createElement("img", {key: index, src: EMBLEM_SPIN, alt: "", draggable: false,
              className: "opening-pillar-logo opening-pillar-logo--fallback opening-pillar-energy--" + (index ? "right" : "left")})))),
    prelude && /*#__PURE__*/React.createElement("div", {className: "opening-design-copy"},
      /*#__PURE__*/React.createElement("p", {className: "opening-design-line opening-design-line--first"}, decrypt(loreLine1, seg(textTime, .85, 2))),
      /*#__PURE__*/React.createElement("p", {className: "opening-design-line opening-design-line--second"}, decrypt(loreLine2, seg(textTime, 1.95, 3.08)))),
    /*#__PURE__*/React.createElement("audio", {ref: audioRef, src: "assets/FA_intro.mp3", preload: "auto"}),
    /*#__PURE__*/React.createElement("div", {
      className: "cine-awakening-pulse"
    }), /*#__PURE__*/React.createElement("div", {
      className: "cine-awakening-contact"
    }), /*#__PURE__*/React.createElement("div", {
      className: "cine-awakening-emblem"
    }, CINE_3D && !troisDKo ? /*#__PURE__*/React.createElement("canvas", {
      ref: canvasRef,
      draggable: false,
      "aria-hidden": "true"
    }) : /*#__PURE__*/React.createElement("img", {
      src: EMBLEM_SPIN,
      alt: "",
      draggable: false
    })), /*#__PURE__*/React.createElement("h1", {
      className: "cine-awakening-title"
    }, decrypt(titleText, ended ? 1 : seg(textAssemblyTime, 9.2, 10.8))), /*#__PURE__*/React.createElement("div", {
      className: "cine-awakening-tagline"
    }, decrypt(I18N.t('BOOT_KICKER'), ended ? 1 : seg(textAssemblyTime, 9.9, 11.2))), /*#__PURE__*/React.createElement("button", {
      className: "cine-awakening-cta",
      onClick: enter,
      "aria-label": ctaText,
      disabled: p.ctaOpacity < 1 || leaving || !ready,
      "aria-hidden": p.ctaOpacity < 1 || !ready
    }, decrypt(ctaText, ended ? 1 : seg(textAssemblyTime, 10.5, 12))), /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "cine-awakening-control cine-awakening-control--sound",
      onClick: toggleSound,
      disabled: leaving || !ready,
      "aria-label": I18N.t('CINE_SOUND'),
      "aria-pressed": soundOn
    }, openingControlIcon(soundOn ? 'sound' : 'mute'), /*#__PURE__*/React.createElement("span", {
      className: "cine-control-label"
    }, decrypt(I18N.t('CINE_SOUND'), seg(textTime, 0, .6))), /*#__PURE__*/React.createElement("span", {
      className: "cine-control-state", "aria-hidden": true
    }, I18N.t(soundOn ? 'CINE_SOUND_ON' : 'CINE_SOUND_OFF'))), !ended && /*#__PURE__*/React.createElement("button", {
      className: "cine-awakening-control cine-awakening-control--skip",
      onClick: skip,
      type: "button",
      "aria-label": I18N.t('CINE_SKIP').replace(/\s*▸$/, ''),
      disabled: leaving || !ready
    }, /*#__PURE__*/React.createElement("span", { className: "cine-control-label" },
      decrypt(I18N.t('CINE_SKIP').replace(/\s*▸$/, ''), seg(textTime, 0, .6))),
      openingControlIcon('skip')), ended && /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "cine-awakening-control cine-awakening-control--replay",
      onClick: replay,
      "aria-label": I18N.t('NI_OPENING'),
      disabled: leaving
    }, openingControlIcon('replay'), /*#__PURE__*/React.createElement("span", {
      className: "cine-control-label"
    }, decrypt(I18N.t('CINE_REPLAY').replace(/^⟳\s*/, ''), leaving ? 1 : replayTextTime / .6, Math.floor(replayTextTime * 60)))), /*#__PURE__*/React.createElement("div", {
      className: "cine-awakening-protocol",
      style: v.leaveStyle,
      "aria-hidden": !loading
    }, loading && /*#__PURE__*/React.createElement("div", {
      className: "cine-awakening-protocol-content",
      role: "status"
    }, /*#__PURE__*/React.createElement("div", {
      className: "cine-awakening-protocol-seal",
      "aria-hidden": "true"
    }, /*#__PURE__*/React.createElement("img", {
      src: "assets/LOGO_cut.webp",
      alt: ""
    })), /*#__PURE__*/React.createElement("p", null, decrypt(I18N.t('CINE_LOADING'), protocolTextTime / .65, Math.floor(protocolTextTime * 60))), /*#__PURE__*/React.createElement("div", {
      className: "cine-awakening-protocol-line",
      "aria-hidden": "true"
    }, /*#__PURE__*/React.createElement("span", null)))));
  }
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "cinematique-ouverture",
    "data-opening-stage": loading ? 'protocol' : ended ? 'play' : 'cinematic',
    onContextMenu: e => e.preventDefault(),
    onDragStart: e => e.preventDefault(),
    style: {
      position: 'fixed',
      inset: 0,
      overflow: 'hidden',
      background: '#05070f',
      fontFamily: "'Chakra Petch',sans-serif",
      color: '#EAF1FF',
      zIndex: 1000,
      userSelect: 'none',
      WebkitUserSelect: 'none',
      WebkitTouchCallout: 'none'
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/BACKGROUND.webp",
    alt: "",
    draggable: false,
    style: v.bgStyle
  }), /*#__PURE__*/React.createElement("div", {
    style: v.darkStyle
  }), !SANS.has('deco') && /*#__PURE__*/React.createElement("div", {
    style: v.scanStyle
  }), !SANS.has('deco') && /*#__PURE__*/React.createElement("div", {
    style: v.sweepStyle
  }), !SANS.has('deco') && /*#__PURE__*/React.createElement("div", {
    style: v.lightningStyle
  }), !SANS.has('deco') && /*#__PURE__*/React.createElement("div", {
    style: v.convergeStyle
  }, v.convergeLines.map(ln => /*#__PURE__*/React.createElement("span", {
    key: ln.id,
    style: ln.style
  }))), !SANS.has('halo') && /*#__PURE__*/React.createElement("div", {
    className: v.glowClass,
    style: v.glowStyle
  }), /*#__PURE__*/React.createElement("div", {
    style: v.emblemStyle
  }, CINE_3D && !troisDKo ? /*#__PURE__*/React.createElement("canvas", {
    ref: canvasRef,
    draggable: false,
    style: {
      width: '100%',
      height: '100%',
      display: 'block'
    }
  }) : /*#__PURE__*/React.createElement("img", {
    src: EMBLEM_SPIN,
    alt: "",
    draggable: false,
    style: {
      width: '100%',
      height: '100%',
      objectFit: 'contain',
      display: 'block'
    }
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      inset: 0,
      overflow: 'hidden',
      pointerEvents: 'none'
    }
  }, !SANS.has('deco') && embers.map(e => /*#__PURE__*/React.createElement("span", {
    key: e.id,
    style: e.style
  }))), /*#__PURE__*/React.createElement("div", {
    style: v.burstStyle
  }), /*#__PURE__*/React.createElement("div", {
    style: v.loreStyle
  }, /*#__PURE__*/React.createElement("div", {
    style: v.lore1Style
  }, v.lore1Text), /*#__PURE__*/React.createElement("div", {
    style: v.lore2Style
  }, v.lore2Text)), /*#__PURE__*/React.createElement("h1", {
    className: v.titleClass,
    style: v.titleStyle
  }, v.titleText), /*#__PURE__*/React.createElement("div", {
    style: v.taglineStyle
  }, v.taglineText), /*#__PURE__*/React.createElement("button", {
    style: hover ? v.btnHover : v.btnStyle,
    onMouseEnter: () => setHover(true),
    onMouseLeave: () => setHover(false),
    onClick: enter
  }, v.ctaText), /*#__PURE__*/React.createElement("audio", {
    ref: audioRef,
    src: "assets/FA_intro.mp3",
    preload: "auto"
  }), /*#__PURE__*/React.createElement("button", {
    style: soundBtnStyle,
    onClick: toggleSound
  }, soundLabel), /*#__PURE__*/React.createElement("button", {
    style: v.skipStyle,
    onClick: skip
  }, I18N.t('CINE_SKIP')), /*#__PURE__*/React.createElement("button", {
    style: replayHover && v.replayStyle.pointerEvents === 'auto' ? {
      ...v.replayStyle,
      opacity: 0.92,
      color: '#9FB0CF',
      borderColor: 'rgba(0,240,255,0.28)'
    } : v.replayStyle,
    onMouseEnter: () => setReplayHover(true),
    onMouseLeave: () => setReplayHover(false),
    onClick: replay
  }, I18N.t('CINE_REPLAY')), /*#__PURE__*/React.createElement("div", {
    style: v.vignetteStyle
  }), /*#__PURE__*/React.createElement("div", {
    style: v.leaveStyle
  }, /*#__PURE__*/React.createElement("span", {
    style: v.loadStyle
  }, I18N.t('CINE_LOADING'))));
}
window.Cinematique = Cinematique;
window.Emblem3D = Emblem3D;
})();
