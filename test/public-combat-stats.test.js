const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const test = require('node:test');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('public combat telemetry labels the two teams and keeps stats behind its toggle', () => {
  const panel = read('interface.jsx').split("ni-combat-rosters ni-roster-panel")[1];
  assert.match(panel, /aria-expanded=\{details\}/);
  assert.match(panel, /ni-roster-side p1" aria-label=\{ownLabel\}/);
  assert.match(panel, /ni-roster-side p2" aria-label=\{enemyLabel\}/);
  assert.ok(panel.includes('{cards1}') && panel.includes('{cards2}'));
});

test('each combat stat stacks the label and number in a bounded 2 by 2 grid', () => {
  const css = read('combat-plan.css');
  assert.match(css, /\.ni-roster-panel\.ni-details \.ni-roster \.stat-row\s*\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(css, /\.ni-roster-panel\.ni-details \.ni-roster \.stat-row \.stat\s*\{[^}]*display:grid;[^}]*min-width:0/);
  assert.match(css, /\.ni-roster-panel \.ni-roster \.stat \.v\s*\{[^}]*max-width:100%;[^}]*overflow-wrap:anywhere/);
});
