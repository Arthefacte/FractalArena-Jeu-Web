/* Three chambers of the entity circuit. The host owns navigation and persistence. */
(() => {
  'use strict';
  const games = window.FractalCircuitGames ||= {};

  function node(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text != null) el.textContent = text;
    return el;
  }

  function button(className, text, onClick) {
    const el = node('button', className, text);
    el.type = 'button';
    el.addEventListener('click', onClick);
    return el;
  }

  function room(ctx, slug, instructions) {
    const root = node('section', 'deep-room deep-' + slug);
    const instruction = node('p', 'deep-instruction', instructions);
    const scene = node('div', 'deep-scene');
    const portrait = node('div', 'deep-portrait');
    const actor = node('img', 'deep-actor');
    actor.src = ctx.art(slug);
    actor.alt = '';
    actor.draggable = false;
    portrait.append(actor);
    const panel = node('div', 'deep-panel');
    scene.append(portrait, panel);
    const status = node('p', 'deep-status');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-atomic', 'true');
    root.append(instruction, scene, status);
    ctx.stage.append(root);
    return {root, panel, status, portrait};
  }

  function shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }

  games.ledger = function ledger(ctx) {
    const {t} = ctx;
    const {panel, status} = room(ctx, 'ledger', t(
      'Raccorde trois souvenirs. Le sceau d’entrée de chaque éclat doit correspondre au dernier sceau retrouvé.',
      'Piece together three memories. The incoming seal on each shard must match the last seal you recovered.',
      '拼起三段记忆。每块碎片的入口印记必须与刚刚找回的印记相同。'));
    const trace = String(ctx.fragment || '7A3F-9C1E');
    // Only the opening seal comes from Hbit. The remaining seals belong to Ledger.
    const seals = ['L·24', 'M·73', 'B·08'].map(value => value === trace ? value + '·' : value);
    const tarnished = (trace[0] === 'F' ? 'E' : 'F') + trace.slice(1);
    const shards = [
      {from: trace, to: seals[0], scene: t('Le bras de Miner soulève la dalle.', 'Miner lifts the slab with its arm.', 'Miner 用机械臂抬起石板。')},
      {from: seals[0], to: seals[1], scene: t('Un cube roule dans la cavité.', 'A cube rolls into the hollow.', '一个方块滚入空洞。')},
      {from: seals[1], to: seals[2], scene: t('La dalle retombe. Trois coups résonnent.', 'The slab drops. Three knocks echo.', '石板落下，响起三声敲击。')},
      {from: tarnished, to: 'X·44', scene: t('Miner repart avec le cube.', 'Miner carries the cube away.', 'Miner 带着方块走了。')},
      {from: 'L·42', to: 'X·12', scene: t('La cavité est déjà vide.', 'The hollow is already empty.', '空洞里早已空无一物。')}
    ];
    if (shards[4].from === trace) shards[4].from += '·';
    const header = node('div', 'deep-ledger-header');
    const seal = node('strong', 'deep-code', trace);
    const steps = node('span', 'deep-count');
    header.append(node('span', '', t('Sceau à suivre', 'Seal to follow', '当前印记')), seal, steps);
    const shelf = node('div', 'deep-shelf');
    let solved = 0;
    function progress() {
      steps.textContent = solved + ' / 3';
    }
    function select(shard, control) {
      if (solved >= 3 || control.disabled) return;
      if (shard !== shards[solved]) {
        status.textContent = t('Ce sceau rompt la chaîne. Retrouve ', 'This seal breaks the chain. Look for ', '印记不相符。请找 ') + seal.textContent + '.';
        return;
      }
      control.disabled = true;
      control.classList.add('deep-recovered');
      solved++;
      seal.textContent = shard.to;
      progress();
      if (solved === 3) { ctx.done(); return; }
      status.textContent = t('Souvenir raccordé. Sceau suivant ', 'Memory joined. Next seal ', '记忆已拼合。下一个印记 ') + shard.to + '.';
      shelf.querySelector('button:not(:disabled)').focus({preventScroll: true});
    }
    shuffle([...shards]).forEach(shard => {
      const control = button('deep-shard', null, () => select(shard, control));
      control.append(node('span', 'deep-shard-codes', shard.from + '  →  ' + shard.to),
        node('span', 'deep-shard-copy', shard.scene));
      shelf.append(control);
    });
    progress();
    panel.append(header, shelf);
  };

  games.miner = function miner(ctx) {
    const {t} = ctx;
    const {panel, portrait, status} = room(ctx, 'miner', t(
      'Sonde la paroi. Le chiffre donne la distance au cube en cases horizontales ou verticales. À zéro, utilise le bras articulé.',
      'Probe the wall. The reading gives the distance to the cube in horizontal or vertical steps. At zero, use the articulated arm.',
      '探测岩壁，读数表示与方块相隔的横向和纵向格数。读数为零时，使用机械臂。'));
    const cols = 4;
    const rows = 3;
    const target = Math.floor(Math.random() * cols * rows);
    const grid = node('div', 'deep-survey');
    const probes = [];
    const echoes = node('div', 'deep-echo');
    echoes.setAttribute('aria-hidden', 'true');
    portrait.append(echoes);
    const panelHead = node('div', 'deep-label', t('Coupe du filon', 'Vein cross-section', '矿脉剖面'));
    let discovered = false;
    let extracted = false;
    panel.append(panelHead, grid);

    function grip() {
      const bandStart = 30 + Math.floor(Math.random() * 28);
      const bandEnd = bandStart + 12;
      const unit = t(' %', '%', '%');
      const band = bandStart + '–' + bandEnd + unit;
      const clamp = node('div', 'deep-clamp');
      const label = node('label', 'deep-pressure');
      const title = node('span', '', t('Pression du bras', 'Arm pressure', '机械臂压力'));
      const readout = node('b', '', '0' + unit);
      const slider = node('input', '');
      slider.type = 'range';
      slider.min = '0'; slider.max = '100'; slider.step = '1'; slider.value = '0';
      slider.style.setProperty('--deep-band-start', bandStart + '%');
      slider.style.setProperty('--deep-band-end', bandEnd + '%');
      slider.setAttribute('aria-label', title.textContent);
      function update() {
        readout.textContent = slider.value + unit;
        slider.setAttribute('aria-valuetext', readout.textContent);
      }
      slider.addEventListener('input', update);
      update();
      label.append(title, readout, slider);
      const targetLabel = node('span', 'deep-pressure-target', t('Prise stable à ', 'Stable grip at ', '稳定夹持范围 ') + band);
      const extract = button('deep-action', t('Extraire le cube', 'Extract the cube', '取出方块'), () => {
        if (extracted) return;
        const value = Number(slider.value);
        if (value < bandStart || value > bandEnd) {
          status.textContent = value < bandStart
            ? t('Le cube glisse. Augmente la pression.', 'The cube slips. Increase the pressure.', '方块滑脱了。请提高压力。')
            : t('La roche craque. Relâche la pince.', 'The rock cracks. Loosen the grip.', '岩石开裂。请降低压力。');
          slider.focus({preventScroll: true});
          return;
        }
        extracted = true;
        ctx.done();
      });
      clamp.append(label, targetLabel, extract);
      panel.append(clamp);
      slider.focus({preventScroll: true});
    }

    for (let index = 0; index < rows * cols; index++) {
      const x = index % cols;
      const y = Math.floor(index / cols);
      const coord = String.fromCharCode(65 + x) + (y + 1);
      const reading = node('b', 'deep-reading', '·');
      const cell = button('deep-probe', null, () => {
        if (discovered) return;
        const distance = Math.abs(x - target % cols) + Math.abs(y - Math.floor(target / cols));
        cell.classList.add('deep-probed');
        reading.textContent = String(distance);
        cell.setAttribute('aria-label', coord + ' · ' + t('distance ', 'distance ', '距离 ') + distance);
        echoes.style.setProperty('--deep-echo-strength', (5 - distance) / 5);
        status.textContent = coord + ' · ' + t('Distance au cube ', 'Distance to cube ', '距方块 ') + distance + '.';
        if (!distance) {
          discovered = true;
          cell.classList.add('deep-core');
          probes.forEach(probe => { probe.disabled = true; });
          status.textContent = t('Contact. Règle la pression pour soulever le cube intact.', 'Contact. Set the pressure to lift the cube intact.', '已发现方块。调整机械臂压力，完整取出方块。');
          grip();
        }
      });
      cell.setAttribute('aria-label', t('Sonder ', 'Probe ', '探测 ') + coord);
      cell.append(node('small', '', coord), reading);
      probes.push(cell); grid.append(cell);
    }
  };

  games.minerBlock = function minerBlock(ctx) {
    const {t} = ctx;
    const {panel, status} = room(ctx, 'minerBlock', t(
      'Creuse de proche en proche jusqu’à la sortie. Franchir une fissure consomme une poutre. Tu en as deux.',
      'Dig one adjacent section at a time to reach the exit. Crossing a crack uses a beam. You have two.',
      '逐格开凿，抵达出口。通过每处裂隙要消耗一根支撑梁。你有两根。'));
    // Two possible layouts mirror the same solvable gallery. The direct route costs three beams.
    const rows = ['.#.#.', '.###.', '#.##.'];
    if (Math.random() < .5) rows.reverse();
    const cols = rows[0].length;
    const start = cols;
    const exit = cols * 2 - 1;
    const path = [start];
    const cells = [];
    const names = [];
    const header = node('div', 'deep-tunnel-header');
    const stock = node('strong', '');
    header.append(node('span', '', t('Poutres restantes', 'Beams left', '剩余支撑梁')), stock);
    const tunnel = node('div', 'deep-tunnel');
    const undo = button('deep-action deep-back', t('Reculer et récupérer la poutre', 'Step back and reclaim the beam', '退回并回收支撑梁'), () => {
      if (path.length === 1 || complete) return;
      path.pop();
      redraw();
      status.textContent = t('Dernière section rebouchée.', 'Last section filled back in.', '已回填上一格。');
    });
    let complete = false;
    function cracked(index) { return rows[Math.floor(index / cols)][index % cols] === '#'; }
    function supports() { return 2 - path.filter(cracked).length; }
    function neighbor(a, b) { return Math.abs(a % cols - b % cols) + Math.abs(Math.floor(a / cols) - Math.floor(b / cols)) === 1; }
    function redraw() {
      const current = path[path.length - 1];
      stock.textContent = supports() + ' / 2';
      undo.disabled = path.length < 2;
      cells.forEach((cell, index) => {
        const reached = path.includes(index);
        const near = !reached && neighbor(current, index);
        cell.classList.toggle('deep-crossed', reached);
        cell.classList.toggle('deep-here', index === current);
        cell.classList.toggle('deep-near', near);
        cell.disabled = !near;
        const state = index === current ? t('Position actuelle', 'Current position', '当前位置') : '';
        cell.setAttribute('aria-label', [names[index], state].filter(Boolean).join(' · '));
      });
    }
    for (let i = 0; i < rows.length * cols; i++) {
      const coord = String.fromCharCode(65 + i % cols) + (Math.floor(i / cols) + 1);
      let symbol = '·';
      let terrain = t('Roche stable', 'Stable rock', '稳定岩层');
      if (cracked(i)) { symbol = 'ϟ'; terrain = t('Fissure', 'Crack', '裂隙'); }
      if (i === start) { symbol = '●'; terrain = t('Entrée', 'Entrance', '入口'); }
      if (i === exit) { symbol = '➜'; terrain = t('Sortie', 'Exit', '出口'); }
      const cell = button('deep-section', null, () => {
        if (cell.disabled || complete) return;
        if (cracked(i) && !supports()) {
          status.textContent = t('Plus de poutres. Recule pour changer de galerie.', 'No beams left. Step back to try another passage.', '支撑梁已用尽。请退回，改走另一条通道。');
          return;
        }
        path.push(i);
        if (i === exit) { complete = true; ctx.done(); return; }
        redraw();
        const next = cells.find(control => !control.disabled);
        (next || undo).focus({preventScroll: true});
        status.textContent = cracked(i)
          ? t('Une poutre soutient cette section.', 'A beam now supports this section.', '一根支撑梁已撑起这段通道。')
          : t('La galerie tient.', 'The passage is stable.', '这段通道很稳固。');
      });
      if (cracked(i)) cell.classList.add('deep-fracture');
      if (i === exit) cell.classList.add('deep-exit');
      cell.append(node('small', '', coord), node('b', '', symbol));
      names.push(coord + ' · ' + terrain);
      cells.push(cell);
      tunnel.append(cell);
    }
    const key = node('div', 'deep-map-key', t('· Roche stable    ϟ Fissure    ➜ Sortie', '· Stable rock    ϟ Crack    ➜ Exit', '· 稳定岩层　ϟ 裂隙　➜ 出口'));
    panel.append(header, tunnel, key, undo);
    redraw();
  };
})();
