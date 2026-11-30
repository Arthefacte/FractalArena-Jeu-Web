const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const root = path.join(__dirname, '..');
const folder = path.join(root, 'assets/fonts/arthefacte-metal');
const manifest = JSON.parse(fs.readFileSync(path.join(folder, 'coverage.json'), 'utf8'));
const supplemental = JSON.parse(fs.readFileSync(path.join(folder, '../fa-cjk-supplement.json'), 'utf8'));

test('la police couvre les traductions prévues pour les lettres métal FR, EN et ZH', () => {
  const sandbox = { window: {} };
  for (const file of ['i18n.js', 'opening-translations.js', 'forge-translations.js']) {
    vm.runInNewContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox);
  }
  const covered = new Set(manifest.characters);
  const missing = new Set();
  const dictionaries = Object.values(sandbox.window).filter(value => value && typeof value === 'object');
  for (const [key,entry] of Object.entries(Object.assign({}, sandbox.window.FA_I18N.T, ...dictionaries))) {
    // Depuis v449, les descriptions sont en police de lecture. Les récits v455
    // sont entièrement contenus dans EntityLore (Plex/CJK), jamais en titre métal.
    if (key.startsWith('ENTITY_LORE_')) continue;
    for (const lang of ['FR', 'EN', 'ZH']) {
      if (typeof entry[lang] !== 'string') continue;
      for (const variant of [entry[lang], entry[lang].toUpperCase()]) {
        for (const c of variant.normalize('NFC')) {
          if (/[\s\p{Cf}\p{Mn}]/u.test(c)) continue;
          if (!covered.has(c)) missing.add(c);
        }
      }
    }
  }
  // Les nouveaux termes du live n\u0027ont pas de glyphe métal. La chaîne de polices garde le repli CJK et système.
  const designedFallback = new Set("院课厂订≈美修");
  const typography = fs.readFileSync(path.join(root,"arthefacte-typography.css"),"utf8");
  assert.match(typography, /--font-game:[^;]*FA CJK UI[^;]*Microsoft YaHei[^;]*sans-serif/);
  for (const file of supplemental.files) {
    const bytes = fs.readFileSync(path.join(folder, '..', file.file));
    assert.equal(bytes.toString('ascii', 0, 4), 'wOF2');
    assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'), file.sha256);
    assert.ok(typography.includes(file.file));
  }
  for (const c of supplemental.characters) {
    assert.ok(typography.includes('U+' + c.codePointAt(0).toString(16).toUpperCase()));
    missing.delete(c);
  }
  for (const c of designedFallback) missing.delete(c);
  assert.deepEqual([...missing], [], 'Nouveaux caractères à ajouter à la police : ' + [...missing].join(' '));
});

test('les fichiers de police livrés correspondent au répertoire contrôlé', () => {
  const advertised = new Set();
  const css = fs.readFileSync(path.join(folder, 'arthefacte-metal.css'), 'utf8');
  for (const file of manifest.files) {
    const bytes = fs.readFileSync(path.join(folder, file.file));
    assert.equal(bytes.toString('ascii', 0, 4), 'wOF2');
    assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'), file.sha256);
    assert.ok(css.includes(file.file));
    file.characters.forEach(c => advertised.add(c));
  }
  assert.deepEqual([...advertised].sort(), [...manifest.characters].sort());
  assert.ok(manifest.characters.filter(c => /\p{Script=Han}/u.test(c)).length >= 902);
});

test('le jeu réserve les lettres originales lumineuses aux gros titres', () => {
  const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.match(css, /--font-display:\s*'Chakra Petch',\s*sans-serif/);
  assert.match(css, /--font-mono:\s*'JetBrains Mono',\s*monospace/);
  for (const name of ['index.html','opening.html']) {
    const entry = fs.readFileSync(path.join(root, name), 'utf8');
    assert.match(entry, /<link[^>]*arthefacte-metal\/arthefacte-metal\.css/);
    assert.match(entry, /<link[^>]*arthefacte-typography\.css/);
  }
  const presentation = fs.readFileSync(path.join(root, 'arthefacte-typography.css'), 'utf8');
  assert.match(presentation, /--font-game:\s*'Arthefacte Metal'/);
  assert.match(presentation, /font-family:\s*var\(--font-game\)\s*!important/);
  assert.match(presentation, /:is\(h1, \.h1, \.play-section-head h2, \.cine-awakening-title, \.opening-design-line--second\)/);
  assert.match(presentation, /text-shadow:\s*var\(--metal-title-glow\)/);
  assert.doesNotMatch(presentation, /body\s*,\s*body\s*\*\s*\{/);
  assert.doesNotMatch(presentation, /--font-(?:display|mono):\s*var\(--font-game\)/);
  assert.doesNotMatch(fs.readFileSync(path.join(folder, 'arthefacte-metal.css'), 'utf8'), /https?:/);
});
