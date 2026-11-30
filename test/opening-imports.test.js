const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');

test('les modules 3D des deux entrées utilisent des adresses relatives résolubles', () => {
  for (const file of ['index.html', 'opening.html']) {
    const html = fs.readFileSync(path.join(root, file), 'utf8');
    const match = html.match(/<script type="importmap">([\s\S]*?)<\/script>/);
    assert.ok(match, file + ': importmap absente');
    const imports = JSON.parse(match[1]).imports;
    for (const key of ['three', 'three/addons/']) {
      // An import-map address cannot itself be a bare module specifier.
      assert.ok(imports[key].startsWith('./'), `${file}: ${key} doit être une URL relative explicite`);
      assert.ok(fs.existsSync(path.resolve(root, imports[key])), `${file}: module local absent`);
    }
  }
});
