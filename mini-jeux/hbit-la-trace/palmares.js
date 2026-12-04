(() => {
  'use strict';

  const {lang, t} = window.HbitLanguage;
  const number = new Intl.NumberFormat(lang);
  const date = new Intl.DateTimeFormat(lang, {day:'numeric', month:'short', year:'numeric', timeZone:'UTC'});
  const byId = id => document.getElementById(id);
  const opener = byId('rankings');
  const dialog = byId('ranking-book');
  const tabs = [...dialog.querySelectorAll('[role=tab]')];
  const panel = byId('ranking-panel');
  const period = byId('ranking-period');
  const status = byId('ranking-status');
  const table = dialog.querySelector('.ranking-table-wrap');
  const players = byId('ranking-players');
  const personal = byId('ranking-personal');
  const retry = byId('ranking-retry');
  const podium = byId('tournament-podium');
  const podiumList = byId('tournament-podium-list');
  let scope = 'weekly';
  let results = null;
  let request = null;
  let resetTimer = 0;

  function cell(row, value) {
    const td = row.insertCell();
    td.textContent = value;
    return td;
  }

  function render() {
    for (const tab of tabs) {
      const selected = (tab.id === 'ranking-week') === (scope === 'weekly');
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected) panel.setAttribute('aria-labelledby', tab.id);
    }
    if (!results) return;
    const weekly = scope === 'weekly';
    const entries = results[scope];
    const own = results.personal?.[scope];
    const winners = Array.isArray(results.lastPodium) ? results.lastPodium : [];
    podium.hidden = !weekly || winners.length === 0;
    podiumList.replaceChildren(...winners.map(winner => {
      const row = document.createElement('li');
      const name = document.createElement('bdi');
      name.textContent = winner.name;
      row.append(name, ' · ' + number.format(winner.reward) + t(' FA verrouillés',' locked FA',' 锁定 FA'));
      return row;
    }));
    if (weekly) {
      const start = new Date(results.weekStart);
      const end = new Date(Date.parse(results.weekEnd) - 1);
      period.textContent = date.formatRange(start, end) + ' · ' +
        t('Remise à zéro le lundi à 00:00 UTC.', 'Resets Mondays at 00:00 UTC.', '每周一 00:00 UTC 重置。');
    } else {
      period.textContent = t('Meilleur score en tournoi de chaque joueur depuis le début.',
        'Each player’s highest tournament score to date.', '每位玩家历次排位赛的最高分。');
    }
    status.textContent = entries.length ? '' : weekly
      ? t('Aucun score de tournoi cette semaine.', 'No tournament scores this week.', '本周暂无排位成绩。')
      : t('Aucun record de tournoi pour le moment.', 'No tournament records yet.', '暂时没有排位纪录。');
    players.replaceChildren();
    for (const entry of entries) {
      const row = players.insertRow();
      cell(row, number.format(entry.rank));
      const player = cell(row, entry.name);
      player.dir = 'auto';
      cell(row, number.format(entry.level));
      cell(row, number.format(entry.score));
      if (entry.rank === 1) {
        row.setAttribute('data-leader','');
        const holder = document.createElement('small');
        holder.className = 'ranking-holder';
        holder.textContent = weekly ? t('Record de la semaine','Weekly record','本周纪录') : t('Record permanent','All-time record','历史纪录');
        player.append(holder);
      }
    }
    table.hidden = entries.length === 0;
    if (own) {
      personal.textContent = t('Ton rang','Your rank','你的排名') + ' · #' + number.format(own.rank) +
        ' · ' + number.format(own.score) + t(' pts',' pts',' 分');
    } else {
      personal.textContent = '';
    }
  }

  async function load() {
    request?.abort();
    clearTimeout(resetTimer);
    const controller = new AbortController();
    request = controller;
    const timeout = setTimeout(() => controller.abort(), 10000);
    results = null;
    panel.setAttribute('aria-busy','true');
    table.hidden = true;
    podium.hidden = true;
    retry.hidden = true;
    period.textContent = '';
    personal.textContent = '';
    status.textContent = t('Chargement des scores…','Loading scores…','正在加载成绩…');
    const options = {signal:controller.signal, cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer'};
    try {
      const url = window.FA_API_URL + '/hbit/leaderboard';
      const token = window.FA_ACCOUNT?.readToken();
      let response = await fetch(url, {...options, headers:token ? {Authorization:'Bearer ' + token} : {}});
      if (response.status === 401 && token) response = await fetch(url, options);
      if (!response.ok) throw new Error('Leaderboard unavailable');
      const data = await response.json();
      if (request !== controller || !dialog.open) return;
      const start = Date.parse(data.weekStart);
      const end = Date.parse(data.weekEnd);
      if (!Array.isArray(data.weekly) || !Array.isArray(data.allTime) || !(end > start)) throw new Error('Invalid leaderboard');
      results = data;
      render();
      // A panel left open on Sunday should switch to the new week at the same time as the server.
      const untilReset = end - Date.now();
      if (untilReset > 0) resetTimer = setTimeout(load, untilReset + 100);
    } catch {
      if (request !== controller || !dialog.open) return;
      results = null;
      status.textContent = t('Les scores du serveur sont momentanément indisponibles.',
        'Tournament scores are temporarily unavailable.', '暂时无法读取服务器的排位成绩。');
      retry.hidden = false;
    } finally {
      clearTimeout(timeout);
      if (request === controller) panel.removeAttribute('aria-busy');
    }
  }

  function select(tab) {
    scope = tab.id === 'ranking-week' ? 'weekly' : 'allTime';
    render();
  }
  for (const [index, tab] of tabs.entries()) {
    tab.onclick = () => select(tab);
    tab.onkeydown = event => {
      let next;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') next = tabs[1 - index];
      if (event.key === 'Home') next = tabs[0];
      if (event.key === 'End') next = tabs[1];
      if (!next) return;
      event.preventDefault();
      next.focus();
      select(next);
    };
  }
  opener.onclick = () => {
    if (dialog.open) return;
    dialog.showModal();
    tabs[scope === 'weekly' ? 0 : 1].focus();
    load();
  };
  retry.onclick = load;
  byId('ranking-close').onclick = () => dialog.close();
  dialog.addEventListener('keydown', event => {if (event.key === 'Escape') event.stopPropagation();});
  dialog.addEventListener('close', () => {
    clearTimeout(resetTimer);
    request?.abort();
    request = null;
    results = null;
    opener.focus({preventScroll:true});
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && dialog.open && results && Date.parse(results.weekEnd) <= Date.now()) load();
  });
})();
