const { test } = require("node:test");
const assert = require("node:assert/strict");
require("../device-link-ui.js");
const DL = global.window.FA_DEVICE_LINK;
const code = "TWYF87DV278DMH6C";
const canonical = DL.linkUrl("https://fractalarena.com", code);
test("camera accepts the exact QR issued by the game and legacy query form", () => {
  assert.equal(DL.codeFromCamera(canonical), code);
  assert.equal(DL.codeFromCamera(canonical.replace("#link=", "?link=")), code);
  assert.equal(DL.codeFromCamera(canonical.replace(code, "twyf-87dv-278d-mh6c")), code);
});
test("camera rejects other origins, malformed links, wallet data and ambiguous payloads", () => {
  for (const bad of [null, code, "bitcoin:foo", "a ".repeat(12), canonical.replace("https:", "http:"),
    canonical.replace("fractalarena.com", "fractalarena.com.example.test"),
    canonical.replace("fractalarena.com", "x@fractalarena.com"), canonical.replace(".com", ".com:444"),
    canonical.replace("/#", "/another#"), canonical + "&a=2", canonical + "#extra",
    canonical.replace("TWYF", "OOOO"), canonical.replace("/#", "/?#")]) assert.equal(DL.codeFromCamera(bad), null, bad);
});
test("the bundled decoder reads a QR produced by the game's own generator", () => {
  const qr = require("../vendor/qrcode-generator/qrcode.js")(0, "M");
  const decode = require("../vendor/jsqr-1.4.0.js");
  qr.addData(canonical); qr.make();
  const n = qr.getModuleCount(), size = (n + 8) * 5, pixels = new Uint8ClampedArray(size * size * 4).fill(255);
  for (let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const row = Math.floor(y / 5)-4, col = Math.floor(x / 5)-4;
    if (row>=0 && col>=0 && row<n && col<n && qr.isDark(row,col)) {
      const i=(y*size+x)*4; pixels[i]=pixels[i+1]=pixels[i+2]=0;
    }
  }
  assert.equal(DL.codeFromCamera(decode(pixels, size, size, { inversionAttempts:"dontInvert" }).data), code);
});
