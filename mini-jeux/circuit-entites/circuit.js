(() => {
  'use strict';
  const circuit = window.FractalCircuit;
  const params = new URLSearchParams(location.search);
  const handoff = params.get('fragment');
  let state = circuit.load();
  if (!state && circuit.validFragment(handoff)) {
    state = {id:'ledger', fragment:handoff, mode:'intro'};
    circuit.save(state);
  }
  if (!state) { location.replace('../hbit-la-trace/index.html'); return; }
  if (handoff && circuit.load()) history.replaceState(null, '', location.pathname);
  const el = id => document.getElementById(id);
  const stage = el('stage');
  const selector = el('language');
  let lang = state.lang || params.get('lang') || 'fr';
  if (!['fr','en','zh'].includes(lang)) lang = 'fr';
  const t = (fr, en, zh) => ({fr,en,zh})[lang];
  const chapters = {
    ledger: {
      entity:'Ledger', title:['La mémoire fendue','The fractured memory','破碎的记忆'], color:'#d4a1fa', scenery:'compte',
      text:['Deux souvenirs portent la même date. Ledger entrouvre son registre. Une seule page porte la marque du fragment retrouvé par Hbit.','Two memories bear the same date. Ledger opens the register. Only one page bears the mark of Hbit’s fragment.','两段记忆的日期相同。Ledger 翻开记录，只有一页带着 Hbit 找到的碎片印记。'],
      action:['Ouvrir le registre','Open the register','翻开记录']},
    miner: {
      entity:'Miner',title:['La veine','The vein','矿脉'],color:'#ffc67c',scenery:'fosse',
      text:['Dans la dernière page, Miner revient de la roche les mains vides. Trois coups résonnent sous la reliure. Son bras articulé passe à travers le papier.','On the last page Miner comes back empty-handed. Three knocks sound beneath the binding. An articulated arm breaks through the paper.','最后一页上，Miner 从岩层中空手而归。书脊下响起三声敲击，一只机械臂穿过纸面。'],
      action:['Descendre dans la veine','Descend into the vein','深入矿脉']},
    minerBlock: {
      entity:'Miner – Block',title:['Sous la charge','Under load','承重之下'],color:'#ffb880',scenery:'forge',
      text:['Le cube se dégage. Le poids de la voûte retombe sur le bras de Miner. De l’intérieur du cube, Block lui tend le premier étai.','The cube comes free. The roof settles on Miner’s arm. From inside the cube, Block passes up the first support.','立方体松动了。拱顶的重量落在 Miner 的手臂上。Block 从立方体里递来第一根支柱。'],
      action:['Étayer la galerie','Shore up the gallery','支撑巷道']},
    block: {
      entity:'Block',title:['La portée','The span','跨距'],color:'#8ae0d6',scenery:'forge',
      text:['Au bout de la galerie, Block retire sa main. Une rive entière manque sous tes pieds. Le cube de Miner s’emboîte dans la première assise.','At the end of the gallery, Block takes its hand away. A whole bank is missing beneath you. Miner’s cube fits the first course of stone.','巷道尽头，Block 松开手。脚下的地面中断，Miner 的立方体正好嵌进第一层基石。'],
      action:['Poser la première pierre','Lay the first stone','放下第一块石头']},
    network: {
      entity:'Network',title:['Le relais','The relay','中继'],color:'#8fc8fc',scenery:'expeditions',
      text:['Un trait bleu traverse la dernière pierre. De l’autre côté de l’arche, Network attend le signal, les deux mains ouvertes.','A blue line crosses the last stone. Across the arch, Network waits with both hands open.','一道蓝光穿过最后一块石头。拱门另一端，Network 张开双手等待信号。'],
      action:['Suivre le signal','Follow the signal','追踪信号']},
    networkGenesis: {
      entity:'Network – Genesis',title:['Avant l’écho','Before the echo','回声之前'],color:'#9ae8ec',scenery:'tour',
      text:['Un relais a répondu avant même l’envoi. Deux pulsations se croisent dans le verre. Si elles se rejoignent, leur source apparaîtra.','One relay answered before the signal was sent. Two pulses cross in the glass. Bring them together to reveal their source.','一个中继在信号发出前就回应了。两道脉冲在玻璃中交错，将它们同步就能找到源头。'],
      action:['Accorder les pulsations','Align the pulses','同步脉冲']},
    genesis: {
      entity:'Genesis',title:['Le premier signe','The first sign','第一个印记'],color:'#f5d399',scenery:'genesis',
      text:['De ce côté du verre, tu vois l’œil de Hbit. Le fragment qu’il examine est encore vide. Genesis attend que tu y laisses le premier signe.','From this side of the glass you can see Hbit’s eye. The fragment under the lens is still blank. Genesis waits for you to leave the first sign.','从玻璃的这一面，你看见了 Hbit 的眼睛。放大镜下的碎片仍然空白。Genesis 等你留下第一个印记。'],
      action:['Toucher le fragment','Touch the fragment','触碰碎片']}
  };
  const cleanups = [];
  function save(updates) { Object.assign(state, updates); circuit.save(state); }
  function render() {
    cleanups.splice(0).forEach(fn => fn());
    stage.replaceChildren();
    const {id} = state;
    const chapter = chapters[id];
    const index = circuit.ids.indexOf(id);
    document.documentElement.lang = lang;
    document.documentElement.style.setProperty('--accent', chapter.color);
    el('back').textContent = t('Retour à Hbit','Back to Hbit','返回 Hbit');
    el('counter').textContent = t('Passage ','Passage ','通道 ') + String(index + 1).padStart(2, '0') + ' / 08';
    el('shard-label').textContent = t('Fragment témoin','Reference fragment','参考碎片');
    el('shard').textContent = state.fragment;
    el('name').textContent = chapter.entity;
    document.title = chapter.entity + ' — ' + t(...chapter.title);
    selector.value = lang;
    const trail = el('trail');
    trail.setAttribute('aria-label',t('Progression du circuit','Circuit progress','旅程进度'));
    trail.replaceChildren(...circuit.ids.map((key, i) => {
      const step = document.createElement('li');
      step.className = i < index ? 'passed' : i === index ? 'active' : '';
      if (i === index) step.setAttribute('aria-current','step');
      step.textContent = i <= index ? (chapters[key]?.entity || 'Hbit') : '·';
      return step;
    }));
    if (state.mode === 'intro') {
      const scene = document.createElement('div');
      scene.className = 'threshold';
      const bg = chapter.scenery === 'genesis' ? 'genesis-vault.webp' : '../../assets/backgrounds/' + chapter.scenery + '-desktop.webp';
      scene.style.setProperty('--place', 'url("' + bg + '")');
      scene.innerHTML = '<img class="arrival" alt=""><div class="threshold-copy"><h2></h2><p></p><button class="gate" type="button"></button></div>';
      scene.querySelector('.arrival').src = circuit.art(id);
      scene.querySelector('h2').textContent = t(...chapter.title);
      scene.querySelector('p').textContent = t(...chapter.text);
      const start = scene.querySelector('button');
      start.textContent = t(...chapter.action) + '  →';
      start.onclick = () => {save({mode:'game'}); render(); el('name').focus();};
      stage.append(scene);
    } else {
      const game = window.FractalCircuitGames[id];
      game({stage, lang, t, art:circuit.art, fragment:state.fragment, state,
        save, onCleanup:fn => cleanups.push(fn), done() {
          if (state.id !== id || index + 1 >= circuit.ids.length) return;
          save({id:circuit.ids[index + 1], mode:'intro'}); render(); el('name').focus();
        }});
    }
  }
  selector.onchange = () => {lang = selector.value; save({lang}); render();};
  render();
})();
