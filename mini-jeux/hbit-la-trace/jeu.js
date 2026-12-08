(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const {lang, t, tr} = window.HbitLanguage;
  const home = byId('home');
  const play = byId('play');
  const board = byId('board');
  const field = board.parentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const overlay = byId('overlay');
  const advance = byId('continue');
  const startButton = byId('start');
  const status = byId('status');
  const timer = byId('time');
  const rankedStart = byId('ranked-start');
  const rankedNote = byId('ranked-note');

  const phases = [
    { name: 'Acquisition', hint: 'Repère le fragment qui diffère du code témoin.' },
    { name: 'Comparaison', hint: 'Un seul caractère diffère du code témoin.' },
    { name: 'Précision', hint: 'Compare les caractères qui se ressemblent.' },
    { name: 'Le vide', hint: 'Retrouve la case dont le code a été effacé.' },
  ];
  const symbols = '0123456789ABCDEF';
  const closeSymbols = {0:'D', 1:'7', 2:'3', 3:'8', 4:'A', 5:'6', 6:'8', 7:'1',
    8:'B', 9:'8', A:'4', B:'8', C:'E', D:'0', E:'F', F:'E'};
  const roundSeconds = 45;
  const startingLives = 5;
  const scoreKey = 'hbit-la-trace.record.v1';
  const formatPoints = new Intl.NumberFormat(lang);
  let best = 0;
  let state = 'home';
  let frame = 0;
  let nextScan = 0;
  let deadline = 0;
  let remaining = 0;
  let displayedSeconds = -1;
  let level = 1;
  let points = 0;
  let lives = startingLives;
  let attempts = 0;
  let answer = null;
  let rankedRun = null;
  let rankedRequest = null;
  let openingId = null;
  let roundRendered = false;
  let interferenceAt = 0;

  function sound(kind) {
    document.dispatchEvent(new CustomEvent('trace-sound', { detail: kind }));
  }

  function refreshRecord(newScore = 0) {
    best = Math.max(best, newScore);
    try {
      const stored = Number(localStorage.getItem(scoreKey));
      if (Number.isSafeInteger(stored) && stored > 0) best = Math.max(best, stored);
      if (newScore > 0 && best !== stored) localStorage.setItem(scoreKey, String(best));
    } catch {
      // Private browsing and file URLs may only allow an in-memory record.
    }
    byId('home-record').textContent = formatPoints.format(best);
    byId('hud-record').textContent = formatPoints.format(best);
  }

  function showTime() {
    const seconds = Math.ceil(remaining / 1000);
    if (seconds === displayedSeconds) return;
    displayedSeconds = seconds;
    timer.textContent = seconds + ' s';
    timer.dataset.urgent = String(seconds <= 8);
    play.style.setProperty('--time-left', seconds / roundSeconds);
  }

  function showOverlay(nextState, title, copy, action) {
    cancelAnimationFrame(frame);
    clearInterference();
    state = nextState;
    board.inert = true;
    overlay.dataset.state = state;
    byId('overlay-title').textContent = tr(title);
    byId('overlay-copy').textContent = tr(copy);
    advance.textContent = tr(action);
    overlay.hidden = false;
    advance.focus({ preventScroll: true });
  }

  function loseLife(reason) {
    lives--;
    byId('lives').textContent = String(lives);
    play.style.setProperty('--integrity', lives * 100 / startingLives + '%');
    if (lives > 0) { sound('miss'); return; }
    const hits = level - 1;
    const accuracy = attempts ? Math.round(hits / attempts * 100) : 0;
    refreshRecord(points);
    const summary = t('Niveau atteint : ','Level reached: ','到达关卡：') + level +
      ' · ' + formatPoints.format(points) + t(' points · ',' points · ',' 分 · ') + accuracy + t(' % de précision.','% accuracy.','% 准确率。');
    showOverlay('defeat', 'Signal perdu', tr(reason) + ' ' + summary, 'Rejouer');
    sound('lose');
  }

  function readClock() {
    remaining = Math.max(0, deadline - performance.now());
    showTime();
    if (remaining > 0) return true;
    if (rankedRun) {
      rankedAction('expire');
      return false;
    }
    attempts++;
    loseLife('Le temps est écoulé.');
    if (lives > 0) {
      showOverlay('timeout', 'Le temps est écoulé.',
        t('Une vie perdue. Reprends ce niveau avec un nouveau fragment témoin.',
          'One life lost. Retry this level with a new reference fragment.',
          '失去一条生命。请用新的参考碎片重试本关。'), 'Retenter le niveau');
    }
    return false;
  }

  function clearInterference() {
    interferenceAt = 0;
    field.removeAttribute('data-interference');
  }

  function tick() {
    if (state !== 'playing' || !readClock()) return;
    if (interferenceAt && performance.now() >= interferenceAt) {
      const elapsed = performance.now() - interferenceAt;
      interferenceAt = 0;
      // One faint pulse outside the grid. Its position does not depend on the answer.
      if (elapsed < 150 && !document.hidden && !reducedMotion.matches) {
        field.dataset.interference = Math.floor(level / 5) % 2 ? 'right' : 'left';
      }
    }
    frame = requestAnimationFrame(tick);
  }

  function runClock() {
    state = 'playing';
    overlay.hidden = true;
    board.inert = false;
    deadline = performance.now() + remaining;
    showTime();
    frame = requestAnimationFrame(tick);
  }

  function randomIndex(length) {
    return Math.floor(Math.random() * length);
  }

  function trainingProfile(level) {
    // Each size fits in complete rows in both orientations.
    const count = level < 3 ? 6 : level < 7 ? 8 : level < 12 ? 9 : level < 18 ? 10 : 12;
    const digits = 4 + [3, 7, 12, 22].filter(at => level >= at).length;
    const missing = level >= 30 && (level - 30) % 11 === 0;
    return {count, digits, missing};
  }

  function nextCode(length) {
    const digits = Array.from({length}, () => symbols[randomIndex(symbols.length)]);
    digits.splice(Math.ceil(length / 2), 0, '-');
    let code = digits.join('');
    if (code === byId('reference').textContent) {
      code = code.slice(0, -1) + symbols[(symbols.indexOf(code.at(-1)) + 1) % 16];
    }
    return code;
  }

  function alterCode(code) {
    let at = randomIndex(code.length - 1);
    if (at >= code.indexOf('-')) at++;
    const source = code[at];
    // Start with high-contrast substitutions. Similar shapes slowly become more frequent.
    const subtleChance = Math.min(.85, .09 * Math.max(0, level - 2));
    const contrast = ('147AF'.includes(source) ? '0235689BCDE' : '147AF').replace(closeSymbols[source], '');
    const replacement = Math.random() < subtleChance ? closeSymbols[source] : contrast[randomIndex(contrast.length)];
    return code.slice(0, at) + replacement + code.slice(at + 1);
  }

  function drawBoard(reference, codes) {
    const precisionAt = rankedRun ? 14 : 7;
    const comparisonAt = rankedRun ? 7 : 3;
    const phase = phases[codes.includes('') ? 3 : level >= precisionAt ? 2 : level >= comparisonAt ? 1 : 0];
    const cells = [];
    for (const value of codes) {
      const cell = document.createElement('button');
      const code = document.createElement('span');
      cell.type = 'button';
      cell.className = 'fragment';
      code.className = 'fragment-code';
      code.textContent = value;
      if (value !== reference) {
        answer = cell;
        if (value === '') {
          cell.classList.add('fragment-empty');
          cell.setAttribute('aria-label', tr('Fragment manquant'));
        }
      }
      cell.append(code);
      cells.push(cell);
    }
    board.replaceChildren(...cells);
    board.dataset.count = String(codes.length);
    byId('reference').textContent = reference;
    byId('round-number').textContent = String(level).padStart(2, '0');
    byId('phase-name').textContent = tr(phase.name);
    status.dataset.kind = 'hint';
    status.textContent = tr(phase.hint);
    roundRendered = true;
  }

  function beginRound() {
    clearInterference();
    const profile = trainingProfile(level);
    const reference = nextCode(profile.digits);
    const codes = Array(profile.count).fill(reference);
    codes[randomIndex(codes.length)] = profile.missing ? '' : alterCode(reference);
    drawBoard(reference, codes);
    remaining = roundSeconds * 1000;
    displayedSeconds = -1;
    runClock();
    if (level >= 4 && (level % 5 === 4 || level % 5 === 1)) {
      interferenceAt = deadline - remaining + (level % 5 === 4 ? 1850 : 2750);
    }
    board.focus({ preventScroll: true });
  }

  function start() {
    if (rankedRequest) return;
    rankedRun = null;
    openingId = null;
    byId('play-mode').hidden = true;
    clearTimeout(nextScan);
    level = 1;
    points = 0;
    lives = startingLives;
    attempts = 0;
    byId('score').textContent = '0';
    byId('lives').textContent = String(lives);
    play.style.setProperty('--integrity', '100%');
    home.hidden = true;
    play.hidden = false;
    document.body.dataset.screen = 'play';
    beginRound();
    sound('start');
  }

  function select(cell) {
    if (state !== 'playing' || !readClock() || cell.classList.contains('miss')) return;
    if (rankedRun) {
      rankedAction('pick', Array.prototype.indexOf.call(board.children, cell));
      return;
    }
    attempts++;
    if (cell !== answer) {
      status.dataset.kind = 'miss';
      cell.classList.add('miss');
      cell.setAttribute('aria-disabled', 'true');
      loseLife('Les cinq essais sont épuisés.');
      if (lives > 0) {
        status.textContent = t('Fragment intact. ','Intact fragment. ','碎片完好。') + (lives === 1 ? t('Dernier essai.','Last life.','最后一次机会。') : lives + t(' essais restants.',' lives left.',' 次机会。'));
      }
      return;
    }
    const bonus = Math.round(remaining / 1000) * 3;
    const earned = 100 + bonus;
    points += earned;
    byId('score').textContent = formatPoints.format(points);
    refreshRecord(points);
    showHit(cell, earned, bonus);
  }

  function showHit(cell, earned, bonus) {
    cancelAnimationFrame(frame);
    clearInterference();
    state = 'success';
    board.inert = true;
    overlay.hidden = true;
    cell.classList.add('hit');
    const code = cell.textContent;
    if (code) {
      const reference = byId('reference').textContent;
      const at = [...code].findIndex((symbol, index) => symbol !== reference[index]);
      const changed = document.createElement('mark');
      changed.textContent = code[at];
      cell.querySelector('.fragment-code').replaceChildren(code.slice(0, at), changed, code.slice(at + 1));
    }
    status.dataset.kind = 'hit';
    status.textContent = '+' + earned + t(' pts · dont ',' pts · including ',' 分 · 其中 ') +
      bonus + t(' de rapidité',' speed bonus',' 为速度奖励');
    sound('hit');
    clearTimeout(nextScan);
    nextScan = setTimeout(() => rankedRun ? rankedAction('next') : nextLevel(), 700);
  }

  function nextLevel() {
    level++;
    beginRound();
  }

  function rankedError(error) {
    if (error.message === 'login') return t('Connecte-toi à Fractal Arena pour accéder au tournoi.',
      'Sign in to Fractal Arena to access the tournament.', '请登录 Fractal Arena 参加锦标赛。');
    if (error.message === 'run_not_found') return t('Cette partie a expiré. Les scores déjà enregistrés sont conservés.',
      'This run has expired. Scores already recorded are kept.', '本局已过期，已登记的分数仍保留。');
    if (error.message === 'insufficient_liquid') return t('Solde de FA liquides insuffisant. Rien n’a été débité.','Not enough liquid FA. Nothing was charged.','可用 FA 不足，未扣费。');
    if (['not_enrolled','week_changed'].includes(error.message)) return t('La semaine a changé. Inscris-toi au nouveau tournoi.','The week has changed. Join the new tournament.','赛周已更新，请报名参加新一周的锦标赛。');
    return t('Le tournoi est indisponible pour le moment. Tu peux toujours t’entraîner.',
      'The tournament is unavailable right now. You can still train.', '锦标赛暂不可用，你仍可进行训练。');
  }

  function showRankedRun(run) {
    const changedBoard = !roundRendered || run.id !== rankedRun?.id || run.level !== level ||
      run.reference !== rankedRun?.reference || !run.cells.every((code, i) => code === rankedRun?.cells[i]);
    rankedRun = run;
    level = run.level;
    lives = run.lives;
    points = run.score;
    attempts = run.attempts;
    byId('score').textContent = formatPoints.format(points);
    byId('lives').textContent = String(lives);
    byId('round-number').textContent = String(level).padStart(2,'0');
    play.style.setProperty('--integrity', lives * 100 / startingLives + '%');
    refreshRecord(points);

    if (run.status === 'playing' || run.status === 'between') {
      if (changedBoard) drawBoard(run.reference, run.cells);
      for (const index of run.misses) {
        const missed = board.children[index];
        missed.classList.add('miss');
        missed.setAttribute('aria-disabled','true');
      }
      if (run.status === 'between') {
        showHit(answer, run.lastAward.total, run.lastAward.bonus);
        return;
      }
      if (run.reason === 'pick') {
        status.dataset.kind = 'miss';
        status.textContent = t('Fragment intact. Vies restantes : ','Intact fragment. Lives left: ','碎片完好。剩余生命：') + lives;
        sound('miss');
      }
      remaining = run.remainingMs;
      displayedSeconds = -1;
      runClock();
      // Inert controls lose focus while the server validates a pick.
      if (!document.querySelector('dialog[open]')) board.focus({preventScroll:true});
      return;
    }

    roundRendered = false;
    if (run.status === 'paused') {
      // Old paused ranked runs can still be closed, but not resumed.
      showOverlay('legacy-run', t('Ancienne partie', 'Old run', '旧对局'),
        t('La pause n’est plus disponible. Termine cette partie pour en lancer une nouvelle.',
          'Pausing is no longer available. Close this run to start a new one.',
          '暂停功能已移除。请结束这场对局，然后开始新对局。'), 'Accueil');
    } else if (run.status === 'timeout') {
      showOverlay('timeout','Le temps est écoulé.', t('Une vie perdue. Tu peux retenter ce niveau.',
        'One life lost. You can retry this level.', '失去一条生命，可以重试本关。'), 'Retenter le niveau');
    } else if (run.status === 'over') {
      const summary = t('Niveau atteint : ','Level reached: ','到达关卡：') + level + ' · ' +
        formatPoints.format(points) + t(' points en tournoi.',' tournament points.',' 锦标赛积分。');
      showOverlay('defeat', 'Signal perdu', summary, 'Rejouer');
      if (run.reason !== 'quit') sound('lose');
    }
  }

  const enrollment = byId('tournament-enroll');
  function tournamentSummary(info) {
    const date = new Intl.DateTimeFormat(window.HbitLanguage.lang,{dateStyle:'medium',timeStyle:'short'}).format(new Date(info.endsAt));
    const pool = formatPoints.format(info.prizePool) + ' FA';
    const summary = byId('tournament-summary');
    summary.textContent = t('Dotation : ','Prize pool: ','奖池：') + pool +
      t(' verrouillés · Fin : ',' locked · Ends: ',' 锁定 · 截止：') + date;
    summary.hidden = false;
  }
  function confirmEnrollment(info) {
    const fee = formatPoints.format(info.entryFee) + ' FA';
    byId('tournament-cost').textContent =
      t('Inscription pour cette semaine : ','Entry for this week: ','本周报名费用：') + fee +
      t(' liquides, une seule fois. Ensuite, tes essais sont illimités. Ton meilleur score compte. Les gains sont verrouillés.',
        ' in liquid funds, charged once. Then play as often as you like. Your best score counts. Prizes are locked.',
        ' 可用余额，仅扣除一次。报名后可无限挑战，以最高分为准。奖励为锁定余额。');
    const shares = info.split.map(value => new Intl.NumberFormat(window.HbitLanguage.lang,{style:'percent'}).format(value/100)).join(' / ');
    const base = formatPoints.format(info.basePrize) + ' FA';
    const pool = info.poolMode === 'plus_entries'
      ? t('Dotation : ','Prize pool: ','奖池：') + base + t(' + les inscriptions.',' + entry fees.',' ＋报名费。')
      : t('Dotation fixe : ','Fixed prize pool: ','固定奖池：') + base + t('.','.','。');
    byId('tournament-prizes').textContent = pool + t(' Podium : ',' Podium: ',' 前三名：') + shares + '.';
    enrollment.returnValue = 'cancel';
    return new Promise(resolve => {
      enrollment.addEventListener('close',()=>resolve(enrollment.returnValue === 'enroll'),{once:true});
      enrollment.showModal();
    });
  }
  window.HbitRanked.status(true).then(tournamentSummary,()=>{});

  async function enterTournament() {
    const info = await window.HbitRanked.status();
    tournamentSummary(info);
    if (!info.registered) {
      if (!await confirmEnrollment(info)) return null;
      const enrolled = await window.HbitRanked.enroll(info.endsAt);
      tournamentSummary(enrolled);
      // Aucune donnée comptable dans HBIT : invalider le bandeau Fractal Arena.
      if (enrolled.registered) {
        try { localStorage.setItem('fa:hbit-enrolled', String(Date.now())); } catch {}
      }
    }
    openingId ||= crypto.randomUUID();
    return window.HbitRanked.start(openingId);
  }
  async function startRanked() {
    if (rankedRequest) return;
    rankedNote.replaceChildren();
    startButton.disabled = true;
    rankedStart.disabled = true;
    const fromHome = state === 'home';
    try {
      rankedRequest = enterTournament();
      const result = await rankedRequest;
      if (!result) return;
      openingId = null;
      clearTimeout(nextScan);
      roundRendered = false;
      home.hidden = true; play.hidden = false;
      document.body.dataset.screen = 'play';
      byId('play-mode').hidden = false;
      showRankedRun(result);
      sound('start');
    } catch (error) {
      if (['run_not_found','week_changed','not_enrolled'].includes(error.message)) openingId = null;
      if (fromHome) {
        rankedNote.textContent = rankedError(error);
        if (error.message === 'login') {
          const link = document.createElement('a');
          link.href = '../../index.html';
          link.textContent = t('Ouvrir Fractal Arena','Open Fractal Arena','打开 Fractal Arena');
          rankedNote.append(' ', link);
        }
      } else showOverlay('reopen',t('Tournoi hebdomadaire','Weekly tournament','每周锦标赛'),rankedError(error),'Rejouer');
    } finally {
      rankedRequest = null;
      startButton.disabled = false; rankedStart.disabled = false;
    }
  }

  // A retry reads the committed state. It never submits a client score or repeats a pick.
  async function rankedAction(kind, index) {
    if (!rankedRun || rankedRequest) return;
    clearTimeout(nextScan); cancelAnimationFrame(frame);
    state = 'syncing'; board.inert = true;
    byId('quit').disabled = true; advance.disabled = true;
    try {
      rankedRequest = kind === 'read' ? window.HbitRanked.read(rankedRun) : window.HbitRanked.act(rankedRun, kind, index);
      const result = await rankedRequest;
      if (kind === 'quit' && result.status === 'over') {
        rankedRun = null; quit();
      } else showRankedRun(result);
    } catch (error) {
      const expired = ['run_not_found','week_changed','not_enrolled'].includes(error.message);
      showOverlay(expired ? 'reopen' : 'desync',t('Tournoi hebdomadaire','Weekly tournament','每周锦标赛'),
        rankedError(error), expired ? 'Rejouer' : t('Synchroniser','Reconnect','重新连接'));
    } finally {
      rankedRequest = null;
      byId('quit').disabled = false; advance.disabled = false;
      if (!overlay.hidden && !document.querySelector('dialog[open]')) advance.focus({preventScroll:true});
    }
  }

  function quit() {
    if (rankedRun && !['desync','reopen','defeat'].includes(state)) return rankedAction('quit');
    rankedRun = null;
    cancelAnimationFrame(frame);
    clearTimeout(nextScan);
    state = 'home';
    clearInterference();
    overlay.hidden = true;
    play.hidden = true;
    home.hidden = false;
    document.body.dataset.screen = 'home';
    startButton.focus({ preventScroll: true });
  }

  board.tabIndex = -1;
  board.addEventListener('click', event => {
    const cell = event.target.closest('button.fragment');
    if (cell && board.contains(cell)) select(cell);
  });
  board.addEventListener('keydown', event => {
    const keys = ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'];
    if (state !== 'playing' || !keys.includes(event.key)) return;
    event.preventDefault();
    const cells = [...board.children];
    const index = cells.indexOf(document.activeElement);
    const columns = getComputedStyle(board).gridTemplateColumns.split(' ').length;
    const step = [-1, -columns, 1, columns][keys.indexOf(event.key)];
    cells[index < 0 ? 0 : (index + step + cells.length) % cells.length].focus({ preventScroll: true });
  });
  advance.addEventListener('click', () => {
    if (state === 'legacy-run') quit();
    else if (state === 'timeout') rankedRun ? rankedAction('next') : beginRound();
    else if (state === 'desync') rankedAction('read');
    else if (state === 'reopen' || (state === 'defeat' && rankedRun)) startRanked();
    else if (state === 'defeat') start();
  });
  startButton.addEventListener('click', start);
  rankedStart.addEventListener('click', startRanked);
  function refreshResume() {
    const saved = window.FractalCircuit.load();
    byId('resume-circuit').hidden = !saved;
  }
  refreshResume();
  window.addEventListener('pageshow', refreshResume);
  const echoButton = byId('read-echo');
  function displayEcho(message) {
    if (typeof message !== 'string' || !message.trim() || window.FractalCircuit.bytes(message) > 160) return;
    byId('echo-message').textContent = message;
    byId('lens-inscription').textContent = message;
    echoButton.hidden = false;
  }
  const ownEcho = window.FractalCircuit.ownEcho();
  if (ownEcho) displayEcho(ownEcho);
  else if (location.protocol.startsWith('http') && window.FA_API_URL) {
    fetch(window.FA_API_URL + '/genesis/echo', {credentials:'omit', referrerPolicy:'no-referrer'})
      .then(response => response.ok ? response.json() : null)
      .then(data => displayEcho(data?.message)).catch(() => {});
  }
  echoButton.addEventListener('click', () => byId('echo-book').showModal());
  byId('quit').addEventListener('click', quit);
  function refreshClock() {
    if (!document.hidden && state === 'playing') readClock();
  }
  document.addEventListener('visibilitychange', refreshClock);
  window.addEventListener('pageshow', refreshClock);
  window.addEventListener('storage', event => {
    if (event.key === scoreKey) refreshRecord();
  });
  refreshRecord();
})();
