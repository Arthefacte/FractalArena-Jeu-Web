(() => {
  'use strict';
  const requested = new URLSearchParams(location.search).get('lang')?.toLowerCase();
  const preferred = requested || window.FractalCircuit.load()?.lang || 'fr';
  const lang = ['fr','en','zh'].includes(preferred) ? preferred : 'fr';
  const t = (fr,en,zh) => ({fr,en,zh})[lang];
  const entries = [
    ['Son coupé','Sound off','声音已关闭'],['Son activé','Sound on','声音已开启'],
    ['Entraînement sans fin','Endless training','无尽训练'],['La trace','The trace','印记'],
    ['Compare les fragments au code témoin. Plus vite tu trouves l’altération, plus tu marques de points.','Compare the fragments with the reference code. The faster you find the change, the more points you earn.','对照参考代码检查碎片。越快找出改动，得分越高。'],
    ['S’entraîner','Train','开始训练'],['Règles du jeu','How to play','游戏规则'],
    ['Partie classée','Ranked game','排位赛'],['Classée','Ranked','排位'],
    ['Classements','Rankings','排行榜'],['Classements Hbit','Hbit rankings','Hbit 排行榜'],
    ['Cette semaine','This week','本周'],['Tous les temps','All time','历史总榜'],['Fermer','Close','关闭'],
    ['Rang','Rank','排名'],['Joueur','Player','玩家'],['Réessayer','Retry','重试'],
    ['Période du classement','Ranking period','排行榜周期'],
    ['Chaque altération trouvée vaut 100 points, plus 3 points par seconde restante, arrondie à la seconde la plus proche. Le bonus de rapidité peut atteindre 135 points.',
      'Each correct pick earns 100 points plus 3 points per second left, rounded to the nearest second. The speed bonus can reach 135 points.',
      '每次找对可得 100 分，剩余时间四舍五入至整秒后，每秒另加 3 分，速度奖励最高为 135 分。'],
    ['Reprendre le circuit →','Resume the circuit →','继续旅程 →'],['Lire sous la loupe','Read through the lens','用放大镜阅读'],
    ['Par niveau','Per level','每关时限'],['s','s','秒'],['Intégrité','Integrity','完整度'],['vies','lives','条生命'],['Record local','Device best','本机纪录'],['pts','pts','分'],
    ['Pause','Pause','暂停'],['Accueil','Home','主页'],['Niveau','Level','关卡'],['Fragment de référence','Reference fragment','参考碎片'],['Vies','Lives','生命'],['Score','Score','分数'],['Record','Best','纪录'],
    ['Flux en lecture','Reading stream','读取中'],['Repère la copie altérée.','Find the altered copy.','找出被篡改的副本。'],
    ['Hbit / La trace','Hbit / The trace','Hbit / 印记'],
    ['Compare chaque fragment au code de référence et sélectionne la copie altérée. Chaque réussite rapporte des points et ouvre le niveau suivant.','Compare each fragment with the reference and select the altered copy. Each correct pick earns points and opens the next level.','将每块碎片与参考代码对照，选出被篡改的副本。每次答对都能得分并进入下一关。'],
    ['Référence','Reference','参考'],['Copie altérée','Altered copy','篡改副本'],
    ['Tu disposes de cinq vies et de 45 secondes par niveau. Chaque erreur coûte une vie. Si le temps s’écoule, tu perds une vie et tu peux retenter le niveau avec celles qui te restent.','You start with five lives and get 45 seconds per level. A wrong pick or a timeout costs one life. If time runs out and you still have a life left, you can retry the same level.','开局有五条生命，每关限时 45 秒。选错或超时都会扣一条生命。超时后，只要还剩生命，就可以重试当前关卡。'],
    ['L’entraînement et les parties classées comptent pour ton record sur cet appareil. Les classements comparent les meilleurs scores obtenus en partie classée.',
      'Training and ranked games both count towards your best score on this device. Rankings use each player’s best ranked score.',
      '训练和排位赛的成绩均计入本机纪录。排行榜比较每位玩家在排位赛中取得的最高分。'],
    ['Au clavier, parcours les fragments avec les flèches et valide avec Entrée.','Use the arrow keys to move and Enter to select.','使用方向键选择碎片，按回车确认。'],
    ['Compris','Got it','明白'],['Sous la loupe','Through the lens','放大镜下'],['Refermer','Close','关闭'],
    ['Acquisition','Acquisition','采集'],['Comparaison','Comparison','比对'],['Précision','Precision','精辨'],['Le vide','The void','空缺'],
    ['Repère le fragment qui diffère du code témoin.','Find the fragment that differs from the reference.','找出与参考代码不同的碎片。'],
    ['Un seul caractère diffère du code témoin.','Just one character differs from the reference.','只有一个字符和参考代码不同。'],
    ['Compare les caractères qui se ressemblent.','Look closely at characters with similar shapes.','仔细比对形状相似的字符。'],
    ['Retrouve la case dont le code a été effacé.','Find the tile whose code has been erased.','找出代码被擦除的方格。'],
    ['Signal perdu','Signal lost','信号丢失'],['Rejouer','Play again','重玩'],['Altération identifiée','Alteration identified','已识别篡改'],
    ['Niveau suivant','Next level','下一关'],['Retenter le niveau','Retry level','重试本关'],['Flux en pause','Stream paused','数据流已暂停'],['Le chronomètre est suspendu.','The timer is paused.','计时已暂停。'],['Reprendre','Resume','继续'],
    ['Fragment manquant','Missing fragment','缺失碎片'],['Le temps est écoulé.','Time ran out.','时间到。'],['Les cinq essais sont épuisés.','All five lives are gone.','五条生命已用尽。'],
    ['Fragments du flux','Stream fragments','数据流碎片'],['Partie de Hbit — La trace','Playing Hbit — The trace','正在游玩 Hbit — 印记'],
    ['Hbit, silhouette de code bleu, examine entre ses doigts un éclat de verre traversé d’une lueur ambrée.','Hbit, a figure of blue code, holds a glass shard lit by an amber glow.','由蓝色代码构成的 Hbit 用指尖捏着一片泛着琥珀色微光的玻璃。']
  ];
  const dict = new Map(entries.map(e => [e[0],t(...e)]));
  const tr = value => dict.get(value) || value;
  document.documentElement.lang = lang;
  document.title = 'Hbit — ' + tr('La trace');
  if (lang !== 'fr') {
    const nodes = document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    while (nodes.nextNode()) {
      const n = nodes.currentNode; const s = n.nodeValue.trim();
      if (dict.has(s)) n.nodeValue = n.nodeValue.replace(s, tr(s));
    }
    document.querySelectorAll('[alt],[aria-label]').forEach(el => {
      for (const key of ['alt','aria-label']) if (el.hasAttribute(key)) el.setAttribute(key, tr(el.getAttribute(key)));
    });
  }
  window.HbitLanguage = {lang, t, tr};
})();
