const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const jsx = fs.readFileSync(path.join(root, "design-layout.jsx"), "utf8");
const css = fs.readFileSync(path.join(root, "preview-header.css"), "utf8");

test("support and chat shortcuts opt into their header utility styling", () => {
  assert.match(jsx, /className="icon-button header-utility-button" title=\{I\.t\('CHAT_FAB_LABEL'\)\}/);
  assert.match(jsx, /className="icon-button header-utility-button community-utility-button" title=\{I\.t\('ROOM_FAB_LABEL'\)\}/);
});

test("communication glyphs are decorative, backed by the shipped WebP sprite", () => {
  assert.match(jsx, /header-utility-glyph--help" aria-hidden="true"/);
  assert.match(jsx, /header-utility-glyph--chat" aria-hidden="true"/);
  assert.match(css, /background-image:url\('assets\/header-communication-icons\.webp\?v=584'\)/);
  assert.ok(fs.existsSync(path.join(root, "assets/header-communication-icons.webp")));
  assert.ok(fs.statSync(path.join(root, "assets/header-communication-icons.webp")).size <= 400 * 1024);
});
