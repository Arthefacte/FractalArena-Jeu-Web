const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const css=read('arena-field.css');
const additions=css.slice(css.indexOf('/* Mobile : le menu fixe'));
test('la réserve vise exactement la classe dynamique de la vue Arène',()=>{
  assert.match(read('design-layout.jsx'),/className=\{'view-content design-view design-'\+g\.view\}/);
  assert.match(additions,/\.design-client \.design-view\.design-arene\s*\{/);
});
test('même seuil que la navigation mobile fixe, réserve couvrant sa hauteur connue',()=>{
  assert.match(read('styles.css'),/@media\(max-width:700px\)\{[^\n]*\.design-client \.mobile-nav\{display:flex\}/);
  assert.match(read('styles.css'),/\.mobile-nav\{display:flex;position:fixed;left:0;right:0;bottom:0;height:64px;/);
  assert.match(additions,/@media \(max-width:700px\)/);
  assert.match(additions,/padding-block-end:calc\(84px \+ env\(safe-area-inset-bottom, 0px\)\)/);
});
test('synergies réellement calculées, aucune information supprimée ni tronquée',()=>{
  assert.match(read('arene.jsx'),/const syns = AU\.computeSynergiesLabels\(selTeam\)/);
  assert.match(read('arene.jsx'),/className="arene-defense-synergies"\s*>\s*\{syns\.map\(\(s\) => <span key=\{s\.key\} className="pill">\{s\.label\} · \{s\.effect\}<\/span>\)\}/);
  assert.match(additions,/\.arene-defense-synergies \.pill\s*\{[^}]*max-width:100%;[^}]*white-space:normal;/);
});
test('la réserve reste limitée au mobile, et les éléments focusables ont leur marge',()=>{
  assert.match(additions,/\.arene-defense-console :where\(button, \[tabindex\]\)\s*\{[^}]*scroll-margin-block-end:calc\(84px \+ env\(safe-area-inset-bottom, 0px\)\)/);
  assert.equal((additions.match(/@media/g)||[]).length,1);
});
