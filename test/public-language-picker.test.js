const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const test = require('node:test');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('masthead language control identifies the dialog and restores focus', () => {
  const jsx=read('design-layout.jsx');
  assert.match(jsx,/masthead-language"[^\n]+aria-haspopup="dialog" aria-expanded=\{lang\}/);
  assert.match(jsx,/titleId="masthead-language-title"/);
  assert.match(jsx,/aria-pressed=\{selected\} autoFocus=\{selected\}/);
  assert.match(jsx,/languageTrigger\.current\?\.focus/);
});

test('responsive masthead reserves space for the four controls and honors safe areas', () => {
  const css=read('preview-header.css');
  assert.match(css,/grid-template-columns:minmax\(0,1fr\) max-content/);
  assert.match(css,/safe-area-inset-left/);
  assert.match(css,/safe-area-inset-right/);
  assert.match(css,/header-tools \.masthead-language\s*\{[^}]+min-height:44px/);
});
