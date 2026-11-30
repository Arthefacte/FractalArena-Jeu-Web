/* Minage simulé : lecture du renderer uniquement, aucun benchmark ni minage. */
(function () {
  "use strict";

  function detectGpu() {
    let gl = null;
    try {
      if (typeof document === "undefined") return null;
      const canvas = document.createElement("canvas");
      gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
      const info = gl && gl.getExtension("WEBGL_debug_renderer_info");
      const raw = info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL);
      return typeof raw === "string" && raw.trim() ? raw : null;
    } catch (e) {
      return null; // Renderer masqué ou WebGL refusé : aucune estimation disponible.
    } finally {
      // Ne pas garder un contexte GPU juste pour lire son nom.
      try { const ext = gl && gl.getExtension("WEBGL_lose_context"); if (ext) ext.loseContext(); } catch (e) {}
    }
  }

  function normalizeGpuName(raw) {
    if (typeof raw !== "string" || !raw.trim()) return "";
    let name = raw.trim().replace(/^ANGLE\s*\(\s*/i, "")
      .replace(/\((?:R|TM)\)/gi, "").replace(/\bCorporation\b/gi, "")
      .replace(/\s+/g, " ");
    // ANGLE répète souvent la marque dans un premier champ séparé par une virgule.
    name = name.replace(/^(?:NVIDIA|AMD|ATI|Intel|Apple)\s*,\s*/i, "")
      .replace(/^ANGLE Metal Renderer:\s*/i, "")
      .replace(/\s*(?:Direct3D\w*|D3D\d+|OpenGL(?: Engine)?|, Unspecified Version)[\s\S]*$/i, "")
      .replace(/\s*\(0x[\da-f]+\)/gi, "")
      .replace(/^[\s,]*(?:(?:NVIDIA|GeForce|AMD|ATI|Radeon|Apple)\s+)+/i, "")
      .replace(/^Intel\s+(?=Arc\b)/i, "")
      .replace(/[\s,)]+$/, "").trim();
    return name;
  }

  // Débit SHA-256d par carte, en GH/s — clocks stock, sans overclock.
  //
  // `mesure: true` : sortie de benchmark hashcat mode 1400 (SHA2-256) relevée pour CE
  // modèle précis, protocole unique (github.com/its5Q/hashcat-benchmarks).
  //
  // `mesure: false` : estimation. Le débit vient du score PassMark G3D public
  // (videocardbenchmark.net) via la loi gh = exp(A + B * ln(score)), calibree sur les
  // 30 debits mesures ci-dessus : A = -14.357, B = 1.622, erreur mediane 11.2 %.
  // Aucune valeur n'est tiree au hasard, mais rien n'est mesure non plus : l'ecran
  // affiche « Debit estime » pour ces lignes, jamais « mesure ». Les generations
  // anciennes (avant Pascal) restent les plus incertaines, faute de releves publics.
  const GPU_TABLE = [
    { nom: "RTX 5090", gh: 26.8, mesure: true, detect: "RTX 5090" },
    { nom: "RTX 4090", gh: 22, mesure: true, detect: "RTX 4090" },
    { nom: "RTX 5080", gh: 13.6, mesure: true, detect: "RTX 5080" },
    { nom: "RTX 4080 Super", gh: 13.3, mesure: true, detect: "RTX 4080 Super" },
    { nom: "RTX 4080", gh: 13.1, mesure: true, detect: "RTX 4080" },
    { nom: "RX 7900 XTX", gh: 12.6, mesure: true, detect: "RX 7900 XTX" },
    { nom: "RTX 4070 Ti Super", gh: 11.3, mesure: true, detect: "RTX 4070 Ti Super" },
    { nom: "RTX 3090", gh: 9.6, mesure: true, detect: "RTX 3090" },
    { nom: "RTX 4070 Super", gh: 9.3, mesure: true, detect: "RTX 4070 Super" },
    { nom: "RTX 3080 Ti", gh: 9.3, mesure: true, detect: "RTX 3080 Ti" },
    { nom: "RX 6800 XT", gh: 8.6, mesure: true, detect: "RX 6800 XT" },
    { nom: "RTX 4070", gh: 7.9, mesure: true, detect: "RTX 4070" },
    { nom: "RTX 2080 Ti", gh: 7.3, mesure: true, detect: "RTX 2080 Ti" },
    { nom: "RTX 3080", gh: 6.9, mesure: true, detect: "RTX 3080" },
    { nom: "RTX 4060 Ti", gh: 5.7, mesure: true, detect: "RTX 4060 Ti" },
    { nom: "RX 6700 XT", gh: 5.2, mesure: true, detect: "RX 6700 XT" },
    { nom: "RTX 3070", gh: 4.8, mesure: true, detect: "RTX 3070" },
    { nom: "RTX 3060 Ti", gh: 4.7, mesure: true, detect: "RTX 3060 Ti" },
    { nom: "RTX 4060", gh: 4, mesure: true, detect: "RTX 4060" },
    { nom: "RTX 2060 Super", gh: 3.9, mesure: true, detect: "RTX 2060 Super" },
    { nom: "RTX 2060", gh: 3.6, mesure: true, detect: "RTX 2060" },
    { nom: "RTX 3060", gh: 3.4, mesure: true, detect: "RTX 3060" },
    { nom: "GTX 1080", gh: 3.1, mesure: true, detect: "GTX 1080" },
    { nom: "GTX 1070 Ti", gh: 3, mesure: true, detect: "GTX 1070 Ti" },
    { nom: "GTX 1660 Super", gh: 2.6, mesure: true, detect: "GTX 1660 Super" },
    { nom: "GTX 1070", gh: 2.5, mesure: true, detect: "GTX 1070" },
    { nom: "GTX 1660", gh: 2.4, mesure: true, detect: "GTX 1660" },
    { nom: "Titan X", gh: 2.2, mesure: true, detect: "Titan X" },
    { nom: "GTX 1650", gh: 1.7, mesure: true, detect: "GTX 1650" },
    { nom: "GTX 1060 6GB", gh: 1.7, mesure: true, detect: "GTX 1060 6GB" },
    { nom: "GTX 1060 3GB", gh: 1.1, mesure: true, detect: "GTX 1060 3GB" },
    { nom: "M1 Pro", gh: 0.87, mesure: true, detect: "M1 Pro" },
    { nom: "M2", gh: 0.67, mesure: true, detect: "M2" },
    { nom: "M1", gh: 1, mesure: false, detect: "M1" },
    { nom: "M1 Max", gh: 1.4, mesure: false, detect: "M1 Max" },
    { nom: "M1 Ultra", gh: 2.3, mesure: false, detect: "M1 Ultra" },
    { nom: "M2 Pro", gh: 1, mesure: false, detect: "M2 Pro" },
    { nom: "M2 Max", gh: 1.6, mesure: false, detect: "M2 Max" },
    { nom: "M2 Ultra", gh: 2.9, mesure: false, detect: "M2 Ultra" },
    { nom: "M3", gh: 0.9, mesure: false, detect: "M3" },
    { nom: "M3 Pro", gh: 1.3, mesure: false, detect: "M3 Pro" },
    { nom: "M3 Max", gh: 2, mesure: false, detect: "M3 Max" },
    { nom: "M3 Ultra", gh: 3.4, mesure: false, detect: "M3 Ultra" },
    { nom: "M4", gh: 1.1, mesure: false, detect: "M4" },
    { nom: "M4 Pro", gh: 1.7, mesure: false, detect: "M4 Pro" },
    { nom: "M4 Max", gh: 2.6, mesure: false, detect: "M4 Max" },
    { nom: "RTX 5090 D", gh: 18.6, mesure: false, detect: "RTX 5090 D" },
    { nom: "RTX 5090 D v2", gh: 13.8, mesure: false, detect: "RTX 5090 D v2" },
    { nom: "RTX 5070 Ti", gh: 12, mesure: false, detect: "RTX 5070 Ti" },
    { nom: "RTX 4070 Ti", gh: 11.5, mesure: false, detect: "RTX 4070 Ti" },
    { nom: "RTX 4090 D", gh: 11, mesure: false, detect: "RTX 4090 D" },
    { nom: "RTX 3090 Ti", gh: 10.2, mesure: false, detect: "RTX 3090 Ti" },
    { nom: "RX 7900 XT", gh: 10.1, mesure: false, detect: "RX 7900 XT" },
    { nom: "RTX 5070", gh: 9.9, mesure: false, detect: "RTX 5070" },
    { nom: "RTX 5090 Laptop GPU", gh: 9.7, mesure: false, detect: "RTX 5090 Laptop GPU" },
    { nom: "RX 6950 XT", gh: 9.5, mesure: false, detect: "RX 6950 XT" },
    { nom: "RX 7900 GRE", gh: 9.2, mesure: false, detect: "RX 7900 GRE" },
    { nom: "RTX 4090 Laptop GPU", gh: 9, mesure: false, detect: "RTX 4090 Laptop GPU" },
    { nom: "RX 9070 XT", gh: 8.9, mesure: false, detect: "RX 9070 XT" },
    { nom: "RX 6900 XT", gh: 8.8, mesure: false, detect: "RX 6900 XT" },
    { nom: "RTX 5080 Laptop GPU", gh: 8.6, mesure: false, detect: "RTX 5080 Laptop GPU" },
    { nom: "RX 9070", gh: 8.1, mesure: false, detect: "RX 9070" },
    { nom: "RTX 4080 Laptop GPU", gh: 7.8, mesure: false, detect: "RTX 4080 Laptop GPU" },
    { nom: "RX 7800 XT", gh: 7.6, mesure: false, detect: "RX 7800 XT" },
    { nom: "RX 9070 GRE", gh: 7, mesure: false, detect: "RX 9070 GRE" },
    { nom: "RTX 3070 Ti", gh: 7, mesure: false, detect: "RTX 3070 Ti" },
    { nom: "RX 7700 XT", gh: 6.8, mesure: false, detect: "RX 7700 XT" },
    { nom: "RTX 5060 Ti", gh: 6.7, mesure: false, detect: "RTX 5060 Ti" },
    { nom: "RTX 5070 Ti Laptop GPU", gh: 6.7, mesure: false, detect: "RTX 5070 Ti Laptop GPU" },
    { nom: "RX 7900M", gh: 6.5, mesure: false, detect: "RX 7900M" },
    { nom: "RX 6800", gh: 6.4, mesure: false, detect: "RX 6800" },
    { nom: "RX 6750 XT", gh: 5.8, mesure: false, detect: "RX 6750 XT" },
    { nom: "RTX 5060", gh: 5.8, mesure: false, detect: "RTX 5060" },
    { nom: "RX 7700", gh: 5.8, mesure: false, detect: "RX 7700" },
    { nom: "RX 6750 GRE", gh: 5.7, mesure: false, detect: "RX 6750 GRE" },
    { nom: "RX 9060 XT", gh: 5.6, mesure: false, detect: "RX 9060 XT" },
    { nom: "RTX 4070 Laptop GPU", gh: 5.3, mesure: false, detect: "RTX 4070 Laptop GPU" },
    { nom: "RTX 2080 Super", gh: 5.2, mesure: false, detect: "RTX 2080 Super" },
    { nom: "RTX 5070 Laptop GPU", gh: 5.1, mesure: false, detect: "RTX 5070 Laptop GPU" },
    { nom: "RX 9060 XT LP", gh: 5.1, mesure: false, detect: "RX 9060 XT LP" },
    { nom: "RX 6700", gh: 5, mesure: false, detect: "RX 6700" },
    { nom: "RTX 3080 Ti Laptop GPU", gh: 5, mesure: false, detect: "RTX 3080 Ti Laptop GPU" },
    { nom: "GTX 1080 Ti", gh: 4.9, mesure: false, detect: "GTX 1080 Ti" },
    { nom: "RTX 2080", gh: 4.9, mesure: false, detect: "RTX 2080" },
    { nom: "RTX 2070 Super", gh: 4.7, mesure: false, detect: "RTX 2070 Super" },
    { nom: "RX 7650 GRE", gh: 4.6, mesure: false, detect: "RX 7650 GRE" },
    { nom: "RX 9060", gh: 4.5, mesure: false, detect: "RX 9060" },
    { nom: "RX 7800M", gh: 4.5, mesure: false, detect: "RX 7800M" },
    { nom: "RX 6850M XT", gh: 4.4, mesure: false, detect: "RX 6850M XT" },
    { nom: "RX 7600 XT", gh: 4.4, mesure: false, detect: "RX 7600 XT" },
    { nom: "RTX 4060 Laptop GPU", gh: 4.4, mesure: false, detect: "RTX 4060 Laptop GPU" },
    { nom: "RTX 3070 Ti Laptop GPU", gh: 4.3, mesure: false, detect: "RTX 3070 Ti Laptop GPU" },
    { nom: "RX 6650 XT", gh: 4.3, mesure: false, detect: "RX 6650 XT" },
    { nom: "RTX 5060 Laptop GPU", gh: 4.1, mesure: false, detect: "RTX 5060 Laptop GPU" },
    { nom: "RTX 5050", gh: 4.1, mesure: false, detect: "RTX 5050" },
    { nom: "RX 5700 XT 50th Anniversary", gh: 4.1, mesure: false, detect: "RX 5700 XT 50th Anniversary" },
    { nom: "RX 6600 XT", gh: 4, mesure: false, detect: "RX 6600 XT" },
    { nom: "RX 7600", gh: 4, mesure: false, detect: "RX 7600" },
    { nom: "VII", gh: 3.9, mesure: false, detect: "VII" },
    { nom: "Arc B580", gh: 3.9, mesure: false, detect: "Arc B580" },
    { nom: "RX 6650M XT", gh: 3.9, mesure: false, detect: "RX 6650M XT" },
    { nom: "RTX 2070", gh: 3.9, mesure: false, detect: "RTX 2070" },
    { nom: "RTX 3080 Laptop GPU", gh: 3.8, mesure: false, detect: "RTX 3080 Laptop GPU" },
    { nom: "RX 5700 XT", gh: 3.8, mesure: false, detect: "RX 5700 XT" },
    { nom: "RX 7600S", gh: 3.7, mesure: false, detect: "RX 7600S" },
    { nom: "RX 6800S", gh: 3.7, mesure: false, detect: "RX 6800S" },
    { nom: "RX 7700S", gh: 3.6, mesure: false, detect: "RX 7700S" },
    { nom: "RX 6650M", gh: 3.5, mesure: false, detect: "RX 6650M" },
    { nom: "RX 6600", gh: 3.5, mesure: false, detect: "RX 6600" },
    { nom: "RTX 3070 Laptop GPU", gh: 3.5, mesure: false, detect: "RTX 3070 Laptop GPU" },
    { nom: "RX 6700S", gh: 3.4, mesure: false, detect: "RX 6700S" },
    { nom: "RX 7600M XT", gh: 3.4, mesure: false, detect: "RX 7600M XT" },
    { nom: "RTX 4050 Laptop GPU", gh: 3.2, mesure: false, detect: "RTX 4050 Laptop GPU" },
    { nom: "RX 5700", gh: 3.2, mesure: false, detect: "RX 5700" },
    { nom: "Arc B570", gh: 3.2, mesure: false, detect: "Arc B570" },
    { nom: "RTX 5050 Laptop GPU", gh: 3.1, mesure: false, detect: "RTX 5050 Laptop GPU" },
    { nom: "RX 6600 LE", gh: 3, mesure: false, detect: "RX 6600 LE" },
    { nom: "RX Vega 64", gh: 3, mesure: false, detect: "RX Vega 64" },
    { nom: "RX 6600M", gh: 3, mesure: false, detect: "RX 6600M" },
    { nom: "RX 6700M", gh: 3, mesure: false, detect: "RX 6700M" },
    { nom: "GTX 980 Ti", gh: 2.9, mesure: false, detect: "GTX 980 Ti" },
    { nom: "RX 6600S", gh: 2.9, mesure: false, detect: "RX 6600S" },
    { nom: "RTX 2080 Super with Max-Q Design", gh: 2.9, mesure: false, detect: "RTX 2080 Super with Max-Q Design" },
    { nom: "Arc A770", gh: 2.9, mesure: false, detect: "Arc A770" },
    { nom: "RX 5600 XT", gh: 2.9, mesure: false, detect: "RX 5600 XT" },
    { nom: "RX 6800M", gh: 2.8, mesure: false, detect: "RX 6800M" },
    { nom: "RTX 2070 Super with Max-Q Design", gh: 2.8, mesure: false, detect: "RTX 2070 Super with Max-Q Design" },
    { nom: "RTX 3060 Laptop GPU", gh: 2.8, mesure: false, detect: "RTX 3060 Laptop GPU" },
    { nom: "RX Vega 56", gh: 2.7, mesure: false, detect: "RX Vega 56" },
    { nom: "Vega Frontier Edition", gh: 2.6, mesure: false, detect: "Vega Frontier Edition" },
    { nom: "Arc A750", gh: 2.6, mesure: false, detect: "Arc A750" },
    { nom: "GTX 1660 Ti", gh: 2.6, mesure: false, detect: "GTX 1660 Ti" },
    { nom: "GTX TITAN X", gh: 2.6, mesure: false, detect: "GTX TITAN X" },
    { nom: "RTX 2080 with Max-Q Design", gh: 2.6, mesure: false, detect: "RTX 2080 with Max-Q Design" },
    { nom: "RTX 3050", gh: 2.6, mesure: false, detect: "RTX 3050" },
    { nom: "RX 5600 OEM", gh: 2.5, mesure: false, detect: "RX 5600 OEM" },
    { nom: "RX 6850M", gh: 2.5, mesure: false, detect: "RX 6850M" },
    { nom: "Arc A580", gh: 2.4, mesure: false, detect: "Arc A580" },
    { nom: "Arc A770M", gh: 2.4, mesure: false, detect: "Arc A770M" },
    { nom: "RX 7400", gh: 2.4, mesure: false, detect: "RX 7400" },
    { nom: "RTX 3050 OEM", gh: 2.4, mesure: false, detect: "RTX 3050 OEM" },
    { nom: "GTX 1080 with Max-Q Design", gh: 2.4, mesure: false, detect: "GTX 1080 with Max-Q Design" },
    { nom: "RX 9050", gh: 2.4, mesure: false, detect: "RX 9050" },
    { nom: "RTX 3050 Laptop GPU", gh: 2.3, mesure: false, detect: "RTX 3050 Laptop GPU" },
    { nom: "RX 5600", gh: 2.3, mesure: false, detect: "RX 5600" },
    { nom: "RTX 2070 with Max-Q Design", gh: 2.2, mesure: false, detect: "RTX 2070 with Max-Q Design" },
    { nom: "GTX 980", gh: 2.1, mesure: false, detect: "GTX 980" },
    { nom: "RX 7600M", gh: 2.1, mesure: false, detect: "RX 7600M" },
    { nom: "RTX 3050 A Laptop GPU", gh: 2, mesure: false, detect: "RTX 3050 A Laptop GPU" },
    { nom: "GTX 1650 Super", gh: 1.8, mesure: false, detect: "GTX 1650 Super" },
    { nom: "RTX 3050 Ti Laptop GPU", gh: 1.8, mesure: false, detect: "RTX 3050 Ti Laptop GPU" },
    { nom: "GTX 1060", gh: 1.8, mesure: false, detect: "GTX 1060" },
    { nom: "Arc A730M", gh: 1.7, mesure: false, detect: "Arc A730M" },
    { nom: "GTX 1070 with Max-Q Design", gh: 1.7, mesure: false, detect: "GTX 1070 with Max-Q Design" },
    { nom: "RX 6550M", gh: 1.7, mesure: false, detect: "RX 6550M" },
    { nom: "GTX 970", gh: 1.7, mesure: false, detect: "GTX 970" },
    { nom: "RX 6500 XT", gh: 1.7, mesure: false, detect: "RX 6500 XT" },
    { nom: "RTX 2060 with Max-Q Design", gh: 1.7, mesure: false, detect: "RTX 2060 with Max-Q Design" },
    { nom: "RX Vega Ryzen 5 5600GT", gh: 1.7, mesure: false, detect: "RX Vega Ryzen 5 5600GT" },
    { nom: "R9 Fury", gh: 1.7, mesure: false, detect: "R9 Fury" },
    { nom: "GTX 780 Ti", gh: 1.6, mesure: false, detect: "GTX 780 Ti" },
    { nom: "R9 Fury X", gh: 1.6, mesure: false, detect: "R9 Fury X" },
    { nom: "RX 590", gh: 1.6, mesure: false, detect: "RX 590" },
    { nom: "R9 390X", gh: 1.6, mesure: false, detect: "R9 390X" },
    { nom: "GTX TITAN Black", gh: 1.6, mesure: false, detect: "GTX TITAN Black" },
    { nom: "RX 5500 XT", gh: 1.5, mesure: false, detect: "RX 5500 XT" },
    { nom: "Arc B390 GPU", gh: 1.5, mesure: false, detect: "Arc B390 GPU" },
    { nom: "GTX TITAN Z", gh: 1.5, mesure: false, detect: "GTX TITAN Z" },
    { nom: "RX 5500", gh: 1.5, mesure: false, detect: "RX 5500" },
    { nom: "RX 5600M", gh: 1.5, mesure: false, detect: "RX 5600M" },
    { nom: "R9 295X2", gh: 1.5, mesure: false, detect: "R9 295X2" },
    { nom: "RX 580", gh: 1.4, mesure: false, detect: "RX 580" },
    { nom: "R9 390", gh: 1.4, mesure: false, detect: "R9 390" },
    { nom: "GTX 1660 Ti with Max-Q Design", gh: 1.4, mesure: false, detect: "GTX 1660 Ti with Max-Q Design" },
    { nom: "RX 480", gh: 1.4, mesure: false, detect: "RX 480" },
    { nom: "Arc B370 GPU", gh: 1.4, mesure: false, detect: "Arc B370 GPU" },
    { nom: "R9 290X", gh: 1.4, mesure: false, detect: "R9 290X" },
    { nom: "R9 290X / 390X", gh: 1.3, mesure: false, detect: "R9 290X / 390X" },
    { nom: "GTX Titan", gh: 1.3, mesure: false, detect: "GTX Titan" },
    { nom: "R9 290 / 390", gh: 1.3, mesure: false, detect: "R9 290 / 390" },
    { nom: "R9 290", gh: 1.3, mesure: false, detect: "R9 290" },
    { nom: "Arc A530M", gh: 1.2, mesure: false, detect: "Arc A530M" },
    { nom: "GTX 780", gh: 1.2, mesure: false, detect: "GTX 780" },
    { nom: "RX 470/570", gh: 1.2, mesure: false, detect: "RX 470/570" },
    { nom: "GTX 1060 with Max-Q Design", gh: 1.2, mesure: false, detect: "GTX 1060 with Max-Q Design" },
    { nom: "RX 6400", gh: 1.2, mesure: false, detect: "RX 6400" },
    { nom: "RTX 2050", gh: 1.2, mesure: false, detect: "RTX 2050" },
    { nom: "RX 6500", gh: 1.2, mesure: false, detect: "RX 6500" },
    { nom: "RX 780", gh: 1.2, mesure: false, detect: "RX 780" },
    { nom: "RX 580 2048SP", gh: 1.1, mesure: false, detect: "RX 580 2048SP" },
    { nom: "RX 5300", gh: 1.1, mesure: false, detect: "RX 5300" },
    { nom: "GTX 1650 Ti", gh: 1.1, mesure: false, detect: "GTX 1650 Ti" },
    { nom: "RX 580X", gh: 1.1, mesure: false, detect: "RX 580X" },
    { nom: "GTX 980M", gh: 1.1, mesure: false, detect: "GTX 980M" },
    { nom: "RX 6500M", gh: 1.1, mesure: false, detect: "RX 6500M" },
    { nom: "GTX 970XM FORCE", gh: 0.94, mesure: false, detect: "GTX 970XM FORCE" },
    { nom: "GTX 1650 Ti with Max-Q Design", gh: 0.92, mesure: false, detect: "GTX 1650 Ti with Max-Q Design" },
    { nom: "RX 6450M", gh: 0.91, mesure: false, detect: "RX 6450M" },
    { nom: "RX Vega M GH", gh: 0.9, mesure: false, detect: "RX Vega M GH" },
    { nom: "GTX 1650 with Max-Q Design", gh: 0.86, mesure: false, detect: "GTX 1650 with Max-Q Design" },
    { nom: "GTX 1050 Ti", gh: 0.86, mesure: false, detect: "GTX 1050 Ti" },
    { nom: "Arc A380", gh: 0.85, mesure: false, detect: "Arc A380" },
    { nom: "Arc A380E", gh: 0.84, mesure: false, detect: "Arc A380E" },
    { nom: "GTX 960", gh: 0.81, mesure: false, detect: "GTX 960" },
    { nom: "R9 380X", gh: 0.81, mesure: false, detect: "R9 380X" },
    { nom: "RX 5500M", gh: 0.8, mesure: false, detect: "RX 5500M" },
    { nom: "R9 280X", gh: 0.8, mesure: false, detect: "R9 280X" },
    { nom: "GTX 770", gh: 0.77, mesure: false, detect: "GTX 770" },
    { nom: "R9 380", gh: 0.77, mesure: false, detect: "R9 380" },
    { nom: "GTX 970M", gh: 0.72, mesure: false, detect: "GTX 970M" },
    { nom: "GTX 680", gh: 0.7, mesure: false, detect: "GTX 680" },
    { nom: "HD 7990", gh: 0.69, mesure: false, detect: "HD 7990" },
    { nom: "R9 285 / 380", gh: 0.69, mesure: false, detect: "R9 285 / 380" },
    { nom: "R9 280", gh: 0.69, mesure: false, detect: "R9 280" },
    { nom: "GTX 690", gh: 0.68, mesure: false, detect: "GTX 690" },
    { nom: "GTX 760 Ti OEM", gh: 0.67, mesure: false, detect: "GTX 760 Ti OEM" },
    { nom: "Arc A310", gh: 0.67, mesure: false, detect: "Arc A310" },
    { nom: "RX 6300", gh: 0.66, mesure: false, detect: "RX 6300" },
    { nom: "RX 5300M", gh: 0.66, mesure: false, detect: "RX 5300M" },
    { nom: "GTX 670", gh: 0.65, mesure: false, detect: "GTX 670" },
    { nom: "RX 6300M", gh: 0.65, mesure: false, detect: "RX 6300M" },
    { nom: "GTX 950", gh: 0.65, mesure: false, detect: "GTX 950" },
    { nom: "GTX 1050 Ti with Max-Q Design", gh: 0.64, mesure: false, detect: "GTX 1050 Ti with Max-Q Design" },
    { nom: "GTX 760 Ti", gh: 0.64, mesure: false, detect: "GTX 760 Ti" },
    { nom: "HD 7970 / R9 280X", gh: 0.63, mesure: false, detect: "HD 7970 / R9 280X" },
    { nom: "HD 8990", gh: 0.62, mesure: false, detect: "HD 8990" },
    { nom: "R9 M295X", gh: 0.61, mesure: false, detect: "R9 M295X" },
    { nom: "R9 M395X", gh: 0.6, mesure: false, detect: "R9 M395X" },
    { nom: "GTX 1050", gh: 0.6, mesure: false, detect: "GTX 1050" },
    { nom: "Arc A370M", gh: 0.6, mesure: false, detect: "Arc A370M" },
    { nom: "GTX 1630", gh: 0.58, mesure: false, detect: "GTX 1630" },
    { nom: "R9 M395", gh: 0.56, mesure: false, detect: "R9 M395" },
    { nom: "Arc A310 LP", gh: 0.56, mesure: false, detect: "Arc A310 LP" },
    { nom: "R9 270X", gh: 0.56, mesure: false, detect: "R9 270X" },
    { nom: "GTX 760", gh: 0.55, mesure: false, detect: "GTX 760" },
    { nom: "HD 7950 / R9 280", gh: 0.54, mesure: false, detect: "HD 7950 / R9 280" },
    { nom: "R9 370", gh: 0.53, mesure: false, detect: "R9 370" },
    { nom: "GTX 580", gh: 0.51, mesure: false, detect: "GTX 580" },
    { nom: "HD 7870", gh: 0.5, mesure: false, detect: "HD 7870" },
    { nom: "R7 370", gh: 0.49, mesure: false, detect: "R7 370" },
    { nom: "GTX 660 Ti", gh: 0.48, mesure: false, detect: "GTX 660 Ti" },
    { nom: "R9 270", gh: 0.46, mesure: false, detect: "R9 270" },
    { nom: "R9 270 / R7 370", gh: 0.45, mesure: false, detect: "R9 270 / R7 370" },
    { nom: "RX 460", gh: 0.42, mesure: false, detect: "RX 460" },
    { nom: "HD 7870 XT", gh: 0.42, mesure: false, detect: "HD 7870 XT" },
    { nom: "GTX 480", gh: 0.42, mesure: false, detect: "GTX 480" },
    { nom: "GTX 660", gh: 0.41, mesure: false, detect: "GTX 660" },
    { nom: "HD 7800-serie", gh: 0.41, mesure: false, detect: "HD 7800-serie" },
    { nom: "GTX 775M", gh: 0.41, mesure: false, detect: "GTX 775M" },
    { nom: "RX Vega M GL", gh: 0.4, mesure: false, detect: "RX Vega M GL" },
    { nom: "GTX 570", gh: 0.4, mesure: false, detect: "GTX 570" },
    { nom: "GTX 780M", gh: 0.39, mesure: false, detect: "GTX 780M" },
    { nom: "R9 M390X", gh: 0.39, mesure: false, detect: "R9 M390X" },
    { nom: "HD 7850", gh: 0.39, mesure: false, detect: "HD 7850" },
    { nom: "GTX 1050 with Max-Q Design", gh: 0.39, mesure: false, detect: "GTX 1050 with Max-Q Design" },
    { nom: "GTX 750 Ti", gh: 0.39, mesure: false, detect: "GTX 750 Ti" },
    { nom: "GTX 965M", gh: 0.39, mesure: false, detect: "GTX 965M" },
    { nom: "GTX 880M", gh: 0.39, mesure: false, detect: "GTX 880M" },
    { nom: "HD 8970M", gh: 0.38, mesure: false, detect: "HD 8970M" },
    { nom: "R9 M485X", gh: 0.37, mesure: false, detect: "R9 M485X" },
    { nom: "GTX 680MX", gh: 0.37, mesure: false, detect: "GTX 680MX" },
    { nom: "RX 560", gh: 0.35, mesure: false, detect: "RX 560" },
    { nom: "RX 560X", gh: 0.35, mesure: false, detect: "RX 560X" },
    { nom: "GTX 870M", gh: 0.34, mesure: false, detect: "GTX 870M" },
    { nom: "GTX 680M KY_Bullet Edition", gh: 0.34, mesure: false, detect: "GTX 680M KY_Bullet Edition" },
    { nom: "GTX 960A", gh: 0.32, mesure: false, detect: "GTX 960A" },
    { nom: "GTX 650 Ti BOOST", gh: 0.31, mesure: false, detect: "GTX 650 Ti BOOST" },
    { nom: "GTX 960M", gh: 0.31, mesure: false, detect: "GTX 960M" },
    { nom: "HD 7970M", gh: 0.3, mesure: false, detect: "HD 7970M" },
    { nom: "GTX 590", gh: 0.3, mesure: false, detect: "GTX 590" },
    { nom: "GTX 750", gh: 0.29, mesure: false, detect: "GTX 750" },
    { nom: "GTX 680M", gh: 0.29, mesure: false, detect: "GTX 680M" },
    { nom: "R7 260X", gh: 0.28, mesure: false, detect: "R7 260X" },
    { nom: "R9 M290X", gh: 0.28, mesure: false, detect: "R9 M290X" },
    { nom: "GTX 470", gh: 0.28, mesure: false, detect: "GTX 470" },
    { nom: "R9 M470X", gh: 0.28, mesure: false, detect: "R9 M470X" },
    { nom: "GTX 675MX", gh: 0.28, mesure: false, detect: "GTX 675MX" },
    { nom: "R7 360", gh: 0.27, mesure: false, detect: "R7 360" },
    { nom: "HD 6990", gh: 0.27, mesure: false, detect: "HD 6990" },
    { nom: "HD 7790", gh: 0.27, mesure: false, detect: "HD 7790" },
    { nom: "GTX 860M", gh: 0.27, mesure: false, detect: "GTX 860M" },
    { nom: "GTX 560 Ti", gh: 0.27, mesure: false, detect: "GTX 560 Ti" },
    { nom: "R9 260", gh: 0.26, mesure: false, detect: "R9 260" },
    { nom: "RX 670", gh: 0.26, mesure: false, detect: "RX 670" },
    { nom: "R9 360", gh: 0.26, mesure: false, detect: "R9 360" },
    { nom: "RX Vega Ryzen 7 5825U", gh: 0.24, mesure: false, detect: "RX Vega Ryzen 7 5825U" },
    { nom: "R7 260", gh: 0.24, mesure: false, detect: "R7 260" },
    { nom: "HD 8950", gh: 0.23, mesure: false, detect: "HD 8950" },
    { nom: "HD 6970", gh: 0.23, mesure: false, detect: "HD 6970" },
    { nom: "GTX 770M", gh: 0.23, mesure: false, detect: "GTX 770M" },
    { nom: "GTX 560", gh: 0.22, mesure: false, detect: "GTX 560" },
    { nom: "R9 M380", gh: 0.22, mesure: false, detect: "R9 M380" },
    { nom: "RX 550", gh: 0.21, mesure: false, detect: "RX 550" },
    { nom: "GTX 465", gh: 0.21, mesure: false, detect: "GTX 465" },
    { nom: "GTX 950A", gh: 0.2, mesure: false, detect: "GTX 950A" },
    { nom: "HD 6950", gh: 0.2, mesure: false, detect: "HD 6950" },
    { nom: "GTX 950M", gh: 0.2, mesure: false, detect: "GTX 950M" },
    { nom: "Iris Xe", gh: 0.2, mesure: false, detect: "Iris Xe" },
    { nom: "GTX 650 Ti", gh: 0.19, mesure: false, detect: "GTX 650 Ti" },
    { nom: "HD 6850 X2", gh: 0.19, mesure: false, detect: "HD 6850 X2" },
    { nom: "GTX 850M", gh: 0.19, mesure: false, detect: "GTX 850M" },
    { nom: "RX Vega 10 Ryzen 3 3200G", gh: 0.19, mesure: false, detect: "RX Vega 10 Ryzen 3 3200G" },
    { nom: "RX Vega 11 PRD", gh: 0.18, mesure: false, detect: "RX Vega 11 PRD" },
    { nom: "GTX 485M", gh: 0.17, mesure: false, detect: "GTX 485M" },
    { nom: "R9 M470", gh: 0.17, mesure: false, detect: "R9 M470" },
    { nom: "RX Vega Ryzen 3 5300U", gh: 0.17, mesure: false, detect: "RX Vega Ryzen 3 5300U" },
    { nom: "RX 550X", gh: 0.17, mesure: false, detect: "RX 550X" },
    { nom: "RX Vega Ryzen 5 5500U", gh: 0.17, mesure: false, detect: "RX Vega Ryzen 5 5500U" },
    { nom: "RX Vega - Renoir Ryzen 3 5300U", gh: 0.17, mesure: false, detect: "RX Vega - Renoir Ryzen 3 5300U" },
    { nom: "HD 5970", gh: 0.16, mesure: false, detect: "HD 5970" },
    { nom: "RX 640", gh: 0.16, mesure: false, detect: "RX 640" },
    { nom: "HD 6970M", gh: 0.16, mesure: false, detect: "HD 6970M" },
    { nom: "R7 250X", gh: 0.16, mesure: false, detect: "R7 250X" },
    { nom: "GTX 460", gh: 0.16, mesure: false, detect: "GTX 460" },
    { nom: "HD 6870", gh: 0.15, mesure: false, detect: "HD 6870" },
    { nom: "HD 5870", gh: 0.15, mesure: false, detect: "HD 5870" },
    { nom: "HD 7770", gh: 0.15, mesure: false, detect: "HD 7770" },
    { nom: "RX 540", gh: 0.15, mesure: false, detect: "RX 540" },
    { nom: "GTX 745", gh: 0.14, mesure: false, detect: "GTX 745" },
    { nom: "Vega 11 Ryzen 5 PRO 3350G", gh: 0.14, mesure: false, detect: "Vega 11 Ryzen 5 PRO 3350G" },
    { nom: "RX Vega 11 Ryzen 5 3400G", gh: 0.14, mesure: false, detect: "RX Vega 11 Ryzen 5 3400G" },
    { nom: "RX Vega 11", gh: 0.14, mesure: false, detect: "RX Vega 11" },
    { nom: "R9 M385", gh: 0.14, mesure: false, detect: "R9 M385" },
    { nom: "GTX 460 v2", gh: 0.14, mesure: false, detect: "GTX 460 v2" },
    { nom: "R9 350", gh: 0.13, mesure: false, detect: "R9 350" },
    { nom: "GTX 765M", gh: 0.13, mesure: false, detect: "GTX 765M" },
    { nom: "RX Vega 11 Ryzen 5 3350GE", gh: 0.13, mesure: false, detect: "RX Vega 11 Ryzen 5 3350GE" },
    { nom: "R9 M385X", gh: 0.13, mesure: false, detect: "R9 M385X" },
    { nom: "Vega 11 Ryzen 5 PRO 3400G", gh: 0.13, mesure: false, detect: "Vega 11 Ryzen 5 PRO 3400G" },
    { nom: "GTX 460 SE", gh: 0.13, mesure: false, detect: "GTX 460 SE" },
    { nom: "GTX 670MX", gh: 0.13, mesure: false, detect: "GTX 670MX" },
    { nom: "GTX 470M", gh: 0.13, mesure: false, detect: "GTX 470M" },
    { nom: "HD 5850", gh: 0.13, mesure: false, detect: "HD 5850" },
    { nom: "HD 6850", gh: 0.12, mesure: false, detect: "HD 6850" },
    { nom: "RX Vega 11 Ryzen 5 3400GE", gh: 0.12, mesure: false, detect: "RX Vega 11 Ryzen 5 3400GE" },
    { nom: "RX 570X", gh: 0.12, mesure: false, detect: "RX 570X" },
    { nom: "Vega 8 Ryzen 3 3200GE", gh: 0.12, mesure: false, detect: "Vega 8 Ryzen 3 3200GE" },
    { nom: "UHD Graphics 770", gh: 0.12, mesure: false, detect: "UHD Graphics 770" },
    { nom: "HD 7700-serie", gh: 0.12, mesure: false, detect: "HD 7700-serie" },
    { nom: "R7 450", gh: 0.12, mesure: false, detect: "R7 450" },
    { nom: "GTX 560 SE", gh: 0.12, mesure: false, detect: "GTX 560 SE" },
    { nom: "GTX 645", gh: 0.12, mesure: false, detect: "GTX 645" },
    { nom: "Vega 11", gh: 0.12, mesure: false, detect: "Vega 11" },
    { nom: "Iris Xe MAX 100", gh: 0.12, mesure: false, detect: "Iris Xe MAX 100" },
    { nom: "RX Vega 11 Ryzen 5 3350G", gh: 0.12, mesure: false, detect: "RX Vega 11 Ryzen 5 3350G" },
    { nom: "GTX 580M", gh: 0.12, mesure: false, detect: "GTX 580M" },
    { nom: "GTX 570M", gh: 0.12, mesure: false, detect: "GTX 570M" },
    { nom: "Vega 8 Ryzen 5 3550H", gh: 0.11, mesure: false, detect: "Vega 8 Ryzen 5 3550H" },
    { nom: "GTX 675M", gh: 0.11, mesure: false, detect: "GTX 675M" },
    { nom: "R9 M360", gh: 0.11, mesure: false, detect: "R9 M360" },
    { nom: "Vega 11 Ryzen 5 PRO 3350GE", gh: 0.11, mesure: false, detect: "Vega 11 Ryzen 5 PRO 3350GE" },
    { nom: "RX Vega 10 Ryzen 7 3750H", gh: 0.11, mesure: false, detect: "RX Vega 10 Ryzen 7 3750H" },
    { nom: "HD 8870M / R9 M270X / M370X", gh: 0.11, mesure: false, detect: "HD 8870M / R9 M270X / M370X" },
    { nom: "R7 M465X", gh: 0.11, mesure: false, detect: "R7 M465X" },
    { nom: "RX Vega 11 Processor", gh: 0.11, mesure: false, detect: "RX Vega 11 Processor" },
    { nom: "Iris Xe MAX", gh: 0.11, mesure: false, detect: "Iris Xe MAX" },
    { nom: "GTX 650", gh: 0.11, mesure: false, detect: "GTX 650" },
    { nom: "GTX 760M", gh: 0.11, mesure: false, detect: "GTX 760M" },
    { nom: "R9 M375X", gh: 0.11, mesure: false, detect: "R9 M375X" },
    { nom: "HD 5830", gh: 0.1, mesure: false, detect: "HD 5830" },
    { nom: "UHD Graphics P630", gh: 0.1, mesure: false, detect: "UHD Graphics P630" },
    { nom: "GTX 670M", gh: 0.1, mesure: false, detect: "GTX 670M" },
    { nom: "HD 7750", gh: 0.1, mesure: false, detect: "HD 7750" },
    { nom: "HD 6900M", gh: 0.1, mesure: false, detect: "HD 6900M" },
    { nom: "Vega 8 Ryzen 3 3200G", gh: 0.1, mesure: false, detect: "Vega 8 Ryzen 3 3200G" },
    { nom: "UHD Graphics 750", gh: 0.099, mesure: false, detect: "UHD Graphics 750" },
    { nom: "UHD Graphics P750", gh: 0.098, mesure: false, detect: "UHD Graphics P750" },
    { nom: "R7 M380", gh: 0.097, mesure: false, detect: "R7 M380" },
    { nom: "GTX 480M", gh: 0.097, mesure: false, detect: "GTX 480M" },
    { nom: "HD 8870M", gh: 0.095, mesure: false, detect: "HD 8870M" },
    { nom: "RX Vega 10", gh: 0.094, mesure: false, detect: "RX Vega 10" },
    { nom: "Vega 8 Ryzen 5 3580U", gh: 0.094, mesure: false, detect: "Vega 8 Ryzen 5 3580U" },
    { nom: "RX Vega11 Ryzen 7 3750H", gh: 0.092, mesure: false, detect: "RX Vega11 Ryzen 7 3750H" },
    { nom: "RX Vega11", gh: 0.092, mesure: false, detect: "RX Vega11" },
    { nom: "GTX 555", gh: 0.092, mesure: false, detect: "GTX 555" },
    { nom: "R9 M275X", gh: 0.091, mesure: false, detect: "R9 M275X" },
    { nom: "Vega 9", gh: 0.091, mesure: false, detect: "Vega 9" },
    { nom: "HD 6790", gh: 0.091, mesure: false, detect: "HD 6790" },
    { nom: "R9 M275X / M375", gh: 0.089, mesure: false, detect: "R9 M275X / M375" },
    { nom: "Vega 9 Ryzen 5 3550H", gh: 0.089, mesure: false, detect: "Vega 9 Ryzen 5 3550H" },
    { nom: "R9 M370X", gh: 0.088, mesure: false, detect: "R9 M370X" },
    { nom: "Vega 8", gh: 0.088, mesure: false, detect: "Vega 8" },
    { nom: "GTX 550 Ti", gh: 0.088, mesure: false, detect: "GTX 550 Ti" },
    { nom: "Vega 9 Ryzen 5 Microsoft Surface Edition", gh: 0.087, mesure: false, detect: "Vega 9 Ryzen 5 Microsoft Surface Edition" },
    { nom: "UHD Graphics 730", gh: 0.086, mesure: false, detect: "UHD Graphics 730" },
    { nom: "HD 4890", gh: 0.086, mesure: false, detect: "HD 4890" },
    { nom: "Vega 10 Mobile", gh: 0.086, mesure: false, detect: "Vega 10 Mobile" },
    { nom: "RX Vega 8", gh: 0.085, mesure: false, detect: "RX Vega 8" },
    { nom: "HD 7870M", gh: 0.083, mesure: false, detect: "HD 7870M" },
    { nom: "Vega 8 Ryzen 5 3500C", gh: 0.082, mesure: false, detect: "Vega 8 Ryzen 5 3500C" },
    { nom: "RX Vega 6", gh: 0.082, mesure: false, detect: "RX Vega 6" },
    { nom: "R9 M365X", gh: 0.081, mesure: false, detect: "R9 M365X" },
    { nom: "Vega 8 Ryzen 3 PRO 3200G", gh: 0.081, mesure: false, detect: "Vega 8 Ryzen 3 PRO 3200G" },
    { nom: "Vega 10", gh: 0.08, mesure: false, detect: "Vega 10" },
    { nom: "RX Vega 10 Ryzen 7 3700U", gh: 0.079, mesure: false, detect: "RX Vega 10 Ryzen 7 3700U" },
    { nom: "GTX 285", gh: 0.078, mesure: false, detect: "GTX 285" },
    { nom: "GTX 660M", gh: 0.077, mesure: false, detect: "GTX 660M" },
    { nom: "RX Vega11 Ryzen 7 Microsoft Surface Edition", gh: 0.077, mesure: false, detect: "RX Vega11 Ryzen 7 Microsoft Surface Edition" },
    { nom: "Vega 8 Mobile", gh: 0.076, mesure: false, detect: "Vega 8 Mobile" },
    { nom: "R7 M370", gh: 0.075, mesure: false, detect: "R7 M370" },
    { nom: "R9 255", gh: 0.073, mesure: false, detect: "R9 255" },
    { nom: "HD 4870", gh: 0.073, mesure: false, detect: "HD 4870" },
    { nom: "Vega 6 Ryzen 3 3350U", gh: 0.072, mesure: false, detect: "Vega 6 Ryzen 3 3350U" },
    { nom: "HD 7850M", gh: 0.071, mesure: false, detect: "HD 7850M" },
    { nom: "Vega 8 Ryzen 5 3500U", gh: 0.069, mesure: false, detect: "Vega 8 Ryzen 5 3500U" },
    { nom: "HD 5770", gh: 0.069, mesure: false, detect: "HD 5770" },
    { nom: "GTX 275", gh: 0.069, mesure: false, detect: "GTX 275" },
    { nom: "Vega 8 Ryzen 5 3501U", gh: 0.068, mesure: false, detect: "Vega 8 Ryzen 5 3501U" },
    { nom: "Vega 6 Ryzen 3 3300U", gh: 0.067, mesure: false, detect: "Vega 6 Ryzen 3 3300U" },
    { nom: "Vega 3 Athlon Silver PRO 3125GE with", gh: 0.066, mesure: false, detect: "Vega 3 Athlon Silver PRO 3125GE with" },
    { nom: "R7 FX-9830P RADEON", gh: 0.066, mesure: false, detect: "R7 FX-9830P RADEON" },
    { nom: "HD 4870 X2", gh: 0.066, mesure: false, detect: "HD 4870 X2" },
    { nom: "Vega 6", gh: 0.066, mesure: false, detect: "Vega 6" },
    { nom: "HD 8790M", gh: 0.066, mesure: false, detect: "HD 8790M" },
    { nom: "Vega 8 Ryzen 5 3450U", gh: 0.066, mesure: false, detect: "Vega 8 Ryzen 5 3450U" },
    { nom: "GTX 560M", gh: 0.065, mesure: false, detect: "GTX 560M" },
    { nom: "GTX 280", gh: 0.065, mesure: false, detect: "GTX 280" },
    { nom: "R7 A370", gh: 0.064, mesure: false, detect: "R7 A370" },
    { nom: "HD 6770", gh: 0.063, mesure: false, detect: "HD 6770" },
    { nom: "GTX 460M", gh: 0.059, mesure: false, detect: "GTX 460M" },
    { nom: "UHD Graphics 630", gh: 0.059, mesure: false, detect: "UHD Graphics 630" },
    { nom: "GTX 295", gh: 0.059, mesure: false, detect: "GTX 295" },
    { nom: "HD 8790M / R9 M290X", gh: 0.058, mesure: false, detect: "HD 8790M / R9 M290X" },
    { nom: "R9 M265X", gh: 0.058, mesure: false, detect: "R9 M265X" },
    { nom: "R9 M270X", gh: 0.058, mesure: false, detect: "R9 M270X" },
    { nom: "GTX 260", gh: 0.057, mesure: false, detect: "GTX 260" },
    { nom: "HD 7750M", gh: 0.057, mesure: false, detect: "HD 7750M" },
    { nom: "HD 7730", gh: 0.056, mesure: false, detect: "HD 7730" },
    { nom: "HD 5750", gh: 0.055, mesure: false, detect: "HD 5750" },
    { nom: "RX Vega 10 Ryzen 7 3700C", gh: 0.055, mesure: false, detect: "RX Vega 10 Ryzen 7 3700C" },
    { nom: "HD 8850M / R9 M265X", gh: 0.053, mesure: false, detect: "HD 8850M / R9 M265X" },
    { nom: "HD 4850 X2", gh: 0.052, mesure: false, detect: "HD 4850 X2" },
    { nom: "R9 M275", gh: 0.051, mesure: false, detect: "R9 M275" },
    { nom: "R7 Opteron X3421", gh: 0.05, mesure: false, detect: "R7 Opteron X3421" },
    { nom: "GTX 850M - MODDED", gh: 0.049, mesure: false, detect: "GTX 850M - MODDED" },
    { nom: "R7 430", gh: 0.049, mesure: false, detect: "R7 430" },
    { nom: "Vega 3 Athlon Gold 3150G", gh: 0.049, mesure: false, detect: "Vega 3 Athlon Gold 3150G" },
    { nom: "HD 8750M", gh: 0.049, mesure: false, detect: "HD 8750M" },
    { nom: "R7 M465", gh: 0.049, mesure: false, detect: "R7 M465" },
    { nom: "R7 M350", gh: 0.048, mesure: false, detect: "R7 M350" },
    { nom: "R7 A12-9800", gh: 0.048, mesure: false, detect: "R7 A12-9800" },
    { nom: "GTX 760A", gh: 0.048, mesure: false, detect: "GTX 760A" },
    { nom: "R7 M460", gh: 0.047, mesure: false, detect: "R7 M460" },
    { nom: "R7 A10-7870K", gh: 0.047, mesure: false, detect: "R7 A10-7870K" },
    { nom: "R7 250", gh: 0.046, mesure: false, detect: "R7 250" },
    { nom: "Vega 3 Mobile", gh: 0.046, mesure: false, detect: "Vega 3 Mobile" },
    { nom: "HD 7670A", gh: 0.046, mesure: false, detect: "HD 7670A" },
    { nom: "UHD Graphics 710", gh: 0.046, mesure: false, detect: "UHD Graphics 710" },
    { nom: "UHD Graphics 620", gh: 0.045, mesure: false, detect: "UHD Graphics 620" },
    { nom: "HD 6750", gh: 0.045, mesure: false, detect: "HD 6750" },
    { nom: "HD 8600/8700M", gh: 0.045, mesure: false, detect: "HD 8600/8700M" },
    { nom: "HD 6700M", gh: 0.044, mesure: false, detect: "HD 6700M" },
    { nom: "R7 M260X", gh: 0.044, mesure: false, detect: "R7 M260X" },
    { nom: "HD 7690M XT", gh: 0.043, mesure: false, detect: "HD 7690M XT" },
    { nom: "R9 M375", gh: 0.043, mesure: false, detect: "R9 M375" },
    { nom: "R7 A10-7890K", gh: 0.042, mesure: false, detect: "R7 A10-7890K" },
    { nom: "R7 PRO A12-8870", gh: 0.042, mesure: false, detect: "R7 PRO A12-8870" },
    { nom: "R7 PRO A12-9800", gh: 0.042, mesure: false, detect: "R7 PRO A12-9800" },
    { nom: "HD 8690M", gh: 0.042, mesure: false, detect: "HD 8690M" },
    { nom: "R7 PRO A8-8670E", gh: 0.041, mesure: false, detect: "R7 PRO A8-8670E" },
    { nom: "R7 A265", gh: 0.041, mesure: false, detect: "R7 A265" },
    { nom: "HD 8850M", gh: 0.041, mesure: false, detect: "HD 8850M" },
    { nom: "HD 6770M", gh: 0.04, mesure: false, detect: "HD 6770M" },
    { nom: "Vega 3 Athlon 3000G", gh: 0.04, mesure: false, detect: "Vega 3 Athlon 3000G" },
    { nom: "R7 340", gh: 0.039, mesure: false, detect: "R7 340" },
    { nom: "HD 4850", gh: 0.039, mesure: false, detect: "HD 4850" },
    { nom: "HD 6670/7670", gh: 0.039, mesure: false, detect: "HD 6670/7670" },
    { nom: "R7 PRO A10-8850B", gh: 0.039, mesure: false, detect: "R7 PRO A10-8850B" },
    { nom: "R7 A12-9800E", gh: 0.039, mesure: false, detect: "R7 A12-9800E" },
    { nom: "R7 M445", gh: 0.039, mesure: false, detect: "R7 M445" },
    { nom: "HD 8570", gh: 0.039, mesure: false, detect: "HD 8570" },
    { nom: "R7 A12-9730P RADEON", gh: 0.039, mesure: false, detect: "R7 A12-9730P RADEON" },
    { nom: "HD 6750M", gh: 0.038, mesure: false, detect: "HD 6750M" },
    { nom: "R7 PRO A12-9800E", gh: 0.037, mesure: false, detect: "R7 PRO A12-9800E" },
    { nom: "R7 PRO A10-9700E", gh: 0.037, mesure: false, detect: "R7 PRO A10-9700E" },
    { nom: "HD Graphics 620", gh: 0.037, mesure: false, detect: "HD Graphics 620" },
    { nom: "R7 A10-7850K", gh: 0.037, mesure: false, detect: "R7 A10-7850K" },
    { nom: "R7 M440", gh: 0.037, mesure: false, detect: "R7 M440" },
    { nom: "HD 4770", gh: 0.037, mesure: false, detect: "HD 4770" },
    { nom: "RX Vega 6 Ryzen 3 3200U", gh: 0.036, mesure: false, detect: "RX Vega 6 Ryzen 3 3200U" },
    { nom: "R7 PRO A10-8770", gh: 0.036, mesure: false, detect: "R7 PRO A10-8770" },
    { nom: "Vega 3 Athlon 300GE", gh: 0.036, mesure: false, detect: "Vega 3 Athlon 300GE" },
  ];

  // Repli : familles sans modèle identifiable dans le renderer (iGPU génériques).
  const FALLBACKS = [
    { nom: "Radeon Graphics", gh: 0.03, match: /^Graphics$/i },
    { nom: "Intel", gh: 0.04, match: /^(?:Intel\s+)?(?:Iris|UHD|HD Graphics)\b/i },
  ];

  // Correspondance par sous-chaîne, la plus spécifique d'abord : « RTX 4070 Ti Super »
  // doit gagner contre « RTX 4070 », et « RTX 4060 Laptop GPU » contre « RTX 4060 ».
  const INDEX = GPU_TABLE
    .filter((e) => e.detect)
    .map((e) => ({ entry: e, d: e.detect.toLowerCase(), len: e.detect.length }));


  // Identification only: specifications confirm these names, not their SHA-256 throughput.
  // AMD ROCm Linux compatibility matrix; Intel Arc laptop specs; Apple M5 family;
  // NVIDIA Workstation product literature. No mapping from generic PCI/architecture
  // names to a particular SKU: multiple real devices can report the same family.
  function identifyWithoutRate(raw, name) {
    const amd = name.match(/^(8065S|8060S|8050S|8040S|890M|880M|860M|840M|820M|780M|760M|740M)(?![a-z0-9])/i);
    if (amd && /\b(?:AMD|Radeon)\b/i.test(raw)) return "Radeon " + amd[1].toUpperCase();
    const intel = name.match(/^Arc(?:\s+Graphics)?\s+(140V|130V|140T|130T)(?![a-z0-9])/i);
    if (intel) return "Intel Arc " + intel[1].toUpperCase();
    const apple = name.match(/^M5(?:\s+(Pro|Max))?(?![a-z0-9])/i);
    if (apple && /\bApple\b/i.test(raw)) return "Apple M5" + (apple[1] ? " " + (apple[1].toLowerCase() === "pro" ? "Pro" : "Max") : "");
    const pro = name.match(/^RTX\s+PRO\s+(6000|5000|4500|4000|3000|2000|1000|500)\s+Blackwell(?![a-z0-9])/i);
    if (pro) return "RTX PRO " + pro[1] + " Blackwell" + (/\bLaptop\b/i.test(name) ? " Laptop GPU" : "");
    return "";
  }


  // Legacy identification only; archived driver docs confirm the names, not SHA-256 rates.
  function identifyLegacy(raw, name) {
    const legacy = raw.replace(/\((?:R|TM)\)/gi, "").replace(/\s+/g, " ");
    const nvidia = legacy.match(/\bGeForce\s*([234])\s+(MX|Ti|GTS|Ultra|Pro)(?:\s*-?\s*(100|200|400|420|440|460|4200|4400|4600|4800)(?!\d))?(?:\s*-?\s*(SE))?\b/i);
    if (nvidia) {
      const [, gen, tier, number, suffix] = nvidia;
      const series = { mx: "MX", ti: "Ti", gts: "GTS", ultra: "Ultra", pro: "Pro" }[tier.toLowerCase()];
      return ["GeForce" + gen, series, number, suffix?.toUpperCase()].filter(Boolean).join(" ");
    }
    const fx = name.match(/^FX\s*(Go\s*)?(5100|5200|5250|5500|5600|5650|5700|5800|5900|5950)(?:[\s-]*(Ultra|LE|XT|VE|ZT))?(?![a-z0-9])/i);
    if (fx && /\b(?:GeForce|NVIDIA)\b/i.test(legacy)) {
      const [, go, model, suffix] = fx;
      return "GeForce FX " + (go ? "Go" : "") + model + (suffix ? " " + (suffix.toLowerCase() === "ultra" ? "Ultra" : suffix.toUpperCase()) : "");
    }
    const radeon = legacy.match(/\b(Mobility\s+)?Radeon\s+(7000|7200|7500|8500|9000|9100|9200|9250|9500|9550|9600|9700|9800|X300|X550|X600|X700|X800|X850|X1050|X1300|X1550|X1600|X1650|X1800|X1900|X1950)(?:[\s-]*(SE|LE|PRO|XT|XL|GT|IGP))?(?![a-z0-9])/i);
    if (radeon) {
      const [, mobility, model, suffix] = radeon;
      return (mobility ? "Mobility " : "") + "Radeon " + model.toUpperCase() + (suffix ? " " + (suffix.toLowerCase() === "pro" ? "Pro" : suffix.toUpperCase()) : "");
    }
    const gma = legacy.match(/\b(?:GMA|Graphics Media Accelerator)\s*(950|900|3000|3100|X3000|X3100|X3500|4500MHD|4500M|4500)(?![a-z0-9])/i);
    if (gma) return "Intel GMA " + gma[1].toUpperCase();
    return "";
  }

  // WebGL does not report VRAM capacity here. Only surface an explicit, unambiguous
  // size embedded in the driver's renderer string, not a guessed card specification.
  function rendererMemory(raw) {
    if (typeof raw !== "string") return null;
    const sizes = [...raw.matchAll(/\b([1-9]\d{0,5})\s*(MB|GB)\b/gi)]
      .map(m => ({ value: Number(m[1]), unit: m[2].toUpperCase() }));
    if (!sizes.length || sizes.some(s => s.value !== sizes[0].value || s.unit !== sizes[0].unit)) return null;
    return sizes[0];
  }

  function resolveGpu(raw) {
    const nom = normalizeGpuName(raw);
    if (!nom || /\b(?:SwiftShader|llvmpipe|softpipe|Microsoft Basic (?:Render|Display)|WARP)\b/i.test(raw)) return { nom: "", gh: null, mesure: false, connu: false };
    // Intel documents 8086:9A78 as Tiger Lake UHD 48 EU; it is not unique to one CPU.
    const tigerLake48 = /\bIntel\b/i.test(raw) && /\b(?:0x0*9a78|8086:0*9a78)\b/i.test(raw);
    if (tigerLake48) return { nom: "Intel UHD Graphics (Tiger Lake, 48 EU)", gh: null, mesure: false, connu: true };
    const identity = identifyWithoutRate(raw, nom) || identifyLegacy(raw, nom);
    if (identity) return { nom: identity, gh: null, mesure: false, connu: true };
    const bas = nom.toLowerCase().replace(/^(arc (?:b390|b370))$/i, "$1 gpu").replace(/(rtx \d{4}(?: ti)? laptop)$/i, "$1 gpu");
    // Le renderer porte souvent la taille mémoire (« RTX 3050 6GB Laptop GPU ») alors que
    // la table ne distingue que quelques modèles par mémoire : on cherche sur les deux
    // formes et on garde la correspondance la plus longue.
    const sansMemoire = bas.replace(/\b\d+\s*(?:GB|MB)\b/gi, " ").replace(/\s+/g, " ").trim();
    let best = null;
    let bestLen = -1;
    for (const item of INDEX) {
      if (item.len > bestLen && (bas.indexOf(item.d) !== -1 || sansMemoire.indexOf(item.d) !== -1)) {
        best = item.entry;
        bestLen = item.len;
      }
    }
    if (best) {
      return { nom: best.nom, gh: best.gh, mesure: best.mesure, connu: true };
    }
    // Generic Intel UHD is a brand covering multiple generations, not a benchmark model.
    if (/^Intel\s+UHD Graphics(?:\s*\(PCI ID[^)]*\)?)?$/i.test(nom)) return { nom: "Intel UHD Graphics", gh: null, mesure: false, connu: true };
    const fb = FALLBACKS.find((f) => f.match.test(nom));
    if (fb) return { nom: fb.nom, gh: fb.gh, mesure: false, connu: true };
    return { nom, gh: null, mesure: false, connu: false };
  }

  const api = { detectGpu, normalizeGpuName, GPU_TABLE, FALLBACKS, resolveGpu, rendererMemory };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.FA_GPU_HASHRATE = api;
})();
