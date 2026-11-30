// test/boot-demarrage-css.test.js
// L'ancien écran « MINING GENESIS » est retiré de l'ouverture le 18/11/2026.
// Les ressources historiques restent sur disque : conserver leur intégrité,
// sans imposer leur affichage ni leur téléchargement par le client courant.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const lire = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const HTML = lire("index.html");
const META = JSON.parse(lire("assets/boot-strip.json"));

// Dimensions réelles du WebP, lues dans l'en-tête : une bande de 31 images avec
// une animation de 32 pas doit échouer ici, pas sur le téléphone du joueur.
function tailleWebp(buf) {
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WEBP") return null;
  let o = 12;
  while (o + 8 <= buf.length) {
    const type = buf.toString("ascii", o, o + 4);
    const taille = buf.readUInt32LE(o + 4);
    const corps = o + 8;
    if (type === "VP8X") return { l: 1 + buf.readUIntLE(corps + 4, 3), h: 1 + buf.readUIntLE(corps + 7, 3) };
    if (type === "VP8L") { const b = buf.readUInt32LE(corps + 1); return { l: 1 + (b & 0x3fff), h: 1 + ((b >> 14) & 0x3fff) }; }
    if (type === "VP8 ") return { l: buf.readUInt16LE(corps + 6) & 0x3fff, h: buf.readUInt16LE(corps + 8) & 0x3fff };
    o = corps + taille + (taille % 2);
  }
  return null;
}

const BANDE = fs.readFileSync(path.join(__dirname, "..", "assets", "boot-strip.webp"));
const TAILLE = tailleWebp(BANDE);

test("la bande d'assemblage historique conserve ses dimensions et son artwork", () => {
  assert.ok(TAILLE, "assets/boot-strip.webp illisible ou pas un WebP");
  assert.strictEqual(TAILLE.l, META.largeur, "largeur de la bande ≠ annoncée dans boot-strip.json");
  assert.strictEqual(TAILLE.h, META.hauteur, "hauteur de la bande ≠ annoncée dans boot-strip.json");
  assert.strictEqual(META.hauteur, META.cellule * META.images,
    "la hauteur doit valoir exactement une cellule par image : sinon le pas de l'animation montre une bande oblique");
  assert.strictEqual(BANDE.length, META.octets, "le fichier livré ne correspond pas à boot-strip.json");
  assert.ok(META.perteMax <= 2, `l'image s'est dégradée (écart ${META.perteMax}/255) : la bande doit reprendre l'artwork existant`);
});

test("l'ouverture ne présente plus l'ancien écran MINING GENESIS", () => {
  assert.doesNotMatch(HTML, /id=["']boot["']|MINING GENESIS/,
    "l'ancien écran de chargement ne doit plus apparaître avant l'introduction");
  assert.match(HTML, /<script src="opening\.js\?v=\d+"><\/script>/,
    "la nouvelle introduction doit rester disponible");
});

test("plus aucun assemblage piloté par JS", () => {
  assert.ok(!/boot-anim\.js/.test(HTML), "assets/boot-anim.js ne doit plus être chargé : c'est le mécanisme qui se figeait");
  assert.ok(!fs.existsSync(path.join(__dirname, "..", "assets", "boot-anim.js")), "assets/boot-anim.js doit être supprimé");
  assert.ok(!/__BOOT_FRAMES/.test(HTML), "index.html ne doit plus contenir de frames en base64 (333 Ko à parser au démarrage)");
  // Le halo portait un blur(10px) : une convolution à chaque image, sur mobile.
  assert.ok(!/\.halo\s*\{[^}]*filter:\s*blur/.test(HTML), "le halo ne doit plus être flouté (convolution pendant l'assemblage)");
});

test("les ressources de l'ancien écran ne sont plus demandées à l'ouverture", () => {
  assert.doesNotMatch(HTML, /(?:src|href)=["'][^"']*(?:boot-strip(?:-hd)?\.webp|boot-(?:hash|splash|emblem-hd)\.js)/,
    "le client courant ne doit plus charger les ressources de l'écran retiré");
});
