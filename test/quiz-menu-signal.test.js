const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '..', 'design-layout.jsx'), 'utf8');

test('le menu conserve son pictogramme et utilise un point discret pour le quiz', () => {
  const menu = src.slice(src.indexOf('className="icon-button menu-button"'), src.indexOf('</button></div></header>'));
  assert.match(menu, /masthead-menu-mark/);
  assert.match(menu, /quizReady&&<span className="masthead-quiz-dot" aria-hidden="true"\/>/);
  assert.doesNotMatch(menu, /QuizSignalArt|ALERT_QUIZ_SHORT|data-signal/);
  assert.match(menu, /expCount>0&&<span className="masthead-return-count"/);
  assert.match(src, /data-menu-quiz=[^\n]*\n[^\n]*\n\s*<QuizSignalArt[^\n]*ALERT_QUIZ_READY/);
});
