(() => {
  'use strict';
  const games = window.FractalCircuitGames ||= {};
  games.genesis = function ({stage, t, art, state, save, fragment, onCleanup}) {
    const circuit = window.FractalCircuit;
    let active = true;
    let timer = 0;
    const controller = new AbortController();
    onCleanup(() => {active = false; controller.abort(); clearTimeout(timer);});
    const shell = document.createElement('div');
    shell.className = 'origin-workshop';
    shell.innerHTML = '<div class="origin-glass"><img alt=""></div><div class="origin-form"></div>';
    shell.querySelector('img').src = art('genesis');
    const form = shell.querySelector('.origin-form');
    stage.append(shell);
    function add(parent, tag, value, css) {
      const node = document.createElement(tag);
      if (value) node.textContent = value;
      if (css) node.className = css;
      parent.append(node);
      return node;
    }
    function button(parent, text, css, click) {
      const btn = add(parent,'button',text,css);
      btn.type = 'button'; btn.onclick = click;
      return btn;
    }
    function puzzle() {
      add(form,'h2',t('Retourne le fragment','Turn the fragment over','翻转碎片'));
      add(form,'p',t('Sur le revers, les signes sont inversés. Recompose ton fragment témoin de gauche à droite.','The signs on the reverse are mirrored. Rebuild your reference fragment from left to right.','背面的符号顺序相反。请从左到右重新拼出你的参考碎片。'));
      const [first, second] = fragment.split('-');
      const picked = [];
      const choices = add(form,'div','','origin-chips');
      const feedback = add(form,'p'); feedback.setAttribute('role','status');
      const decoy = first.slice(0,-1) + ((parseInt(first.at(-1),16) + 1) % 16).toString(16).toUpperCase();
      [second, decoy, first].forEach(value => {
        const chip = button(choices, value, '', () => {
          if (value !== [first,second][picked.length]) {
            picked.length = 0;
            choices.querySelectorAll('button').forEach(b => b.disabled = false);
            feedback.textContent = t('Le reflet se trouble. Repars du premier groupe.','The reflection clouds. Start with the first group.','倒影模糊了，请从第一组重新开始。');
            return;
          }
          picked.push(value); chip.disabled = true;
          feedback.textContent = value + ' — …';
          if (picked.length === 2) {save({assembled:true}); compose(); form.querySelector('textarea')?.focus();}
        });
      });
    }
    function compose() {
      form.replaceChildren();
      add(form,'h2',t('Que veux-tu laisser à celui qui passera après toi ?','What will you leave for the next traveller?','你想给下一位到来的人留下什么？'));
      const label = add(form,'label',t('Ta phrase','Your message','你的留言'));
      const input = add(label,'textarea');
      input.rows = 2; input.dir = 'auto'; input.value = state.draft || '';
      const meter = add(form,'p','','bytes'); meter.id = 'origin-bytes'; input.setAttribute('aria-describedby',meter.id);
      const preview = add(form,'blockquote','','receipt'); preview.dir = 'auto';
      const actions = add(form,'div','','trace-actions');
      const keep = button(actions,t('Garder dans cet onglet','Keep in this tab','仅保存在此标签页'),'quiet',() => {
        circuit.keepEcho(circuit.normalize(input.value)); save({privateEnd:true}); ending();
      });
      const net = add(form,'section');
      const note = add(net,'p','','network-note'); note.setAttribute('role','status');
      const account = add(net,'a',t('Ouvrir Fractal Arena dans cet onglet','Open Fractal Arena in this tab','在本标签页打开 Fractal Arena'));
      account.href = '../../index.html'; account.hidden = true;
      const opts = add(net,'div'); opts.hidden = true;
      function check(labelText) {
        const label = add(opts,'label','','check'); const box = add(label,'input'); box.type = 'checkbox';
        add(label,'span',labelText); return box;
      }
      const consent = check(t('Je veux inscrire ces mots publiquement sur Fractal Bitcoin. Ils resteront lisibles et ne pourront pas être effacés.','I want to publish these words on Fractal Bitcoin. They will remain readable and cannot be erased.','我同意将这些文字公开铭刻在 Fractal Bitcoin 上。内容将持续可读，无法删除。'));
      const share = check(t('Permettre à Hbit de montrer ma phrase aux autres joueurs.','Allow Hbit to show my message to other players.','允许 Hbit 向其他玩家展示我的留言。'));
      const send = button(opts,t('Inscrire et recevoir dans mon wallet','Inscribe and receive in my wallet','铭刻并接收到我的钱包'),'gate', publish);
      const retry = button(net,t('Vérifier la réception','Check delivery','检查接收状态'),'quiet', refresh);
      let recipient = '', sending = false, checking = false, enabled = false;
      const message = () => circuit.normalize(input.value);
      function valid() {return message().length > 0 && circuit.bytes(input.value) <= circuit.maxBytes && !/[\p{Cc}\p{Cs}\p{Zl}\p{Zp}\u202a-\u202e\u2066-\u2069]/u.test(message());}
      function controls() {
        const size = circuit.bytes(input.value);
        meter.textContent = size + ' / ' + circuit.maxBytes + t(' octets · titre inclus',' bytes · title included',' 字节 · 含标题');
        meter.classList.toggle('invalid',!valid() && Boolean(message()));
        preview.textContent = circuit.title + '\n' + message();
        keep.disabled = !valid() || sending;
        send.disabled = !valid() || !consent.checked || !enabled || sending || checking;
        retry.disabled = checking || sending; input.disabled = sending;
        consent.disabled = sending; share.disabled = sending;
      }
      input.oninput = () => {save({draft:input.value}); consent.checked = false; controls();};
      consent.onchange = controls;
      controls();
      async function api(method, body) {
        const token = window.FA_ACCOUNT?.readToken();
        if (!token) throw new Error('login');
        const response = await fetch(window.FA_API_URL + '/genesis/trace', {
          method, headers:{Authorization:'Bearer ' + token, ...(body ? {'Content-Type':'application/json'} : {})},
          body: body ? JSON.stringify(body) : undefined, cache:'no-store', credentials:'omit',
          referrerPolicy:'no-referrer', signal:controller.signal
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(response.status === 401 ? 'login' : data.code || 'unavailable');
        return data;
      }
      function explain(code) {
        const codes = {
          login:t('Pour recevoir une inscription, connecte ton compte dans Fractal Arena, puis reviens ici.','To receive an inscription, sign in to Fractal Arena and return here.','请先登录 Fractal Arena，再返回这里接收铭文。'),
          wallet_required:t('Lie une adresse Fractal Bitcoin à ton compte pour recevoir la trace.','Link a Fractal Bitcoin address to your account to receive the trace.','请绑定 Fractal Bitcoin 地址以接收印记。'),
          publication_disabled:t('L’envoi sponsorisé est fermé. Ta phrase peut rester dans cet onglet.','Sponsored publication is closed. You can keep your message in this tab.','赞助铭刻尚未开放，你可以将留言保存在此标签页。'),
          quota_reached:t('Le budget d’inscriptions est atteint pour le moment.','The inscription budget has been reached for now.','目前的铭刻预算已用完。'),
          recipient_changed:t('Le wallet a changé. Vérifie de nouveau le destinataire.','Your wallet changed. Check the recipient again.','钱包已变更，请重新核实接收地址。'),
          trace_exists:t('Une demande existe déjà. Vérifie son état.','A request already exists. Check its status.','已有申请，请查询其状态。')
        };
        return codes[code] || t('Service d’inscription indisponible. Vérifie la réception avant un nouvel envoi.','Inscription service unavailable. Check delivery before submitting again.','铭刻服务暂不可用。再次提交前请先查询接收状态。');
      }
      function received(data) {
        if (!active || !form.contains(input)) return;
        if (data.trace) {receipt(data.trace); return;}
        enabled = data.enabled === true && Boolean(data.recipient);
        if (recipient !== data.recipient) {consent.checked = false; share.checked = false;}
        recipient = data.recipient;
        account.hidden = Boolean(recipient);
        opts.hidden = !enabled;
        note.textContent = enabled
          ? t('Frais payés par le Reward Pool. Wallet destinataire : ','Fees paid by the Reward Pool. Receiving wallet: ','费用由 Reward Pool 承担。接收地址：') + recipient
          : explain(!data.enabled ? 'publication_disabled' : 'wallet_required');
      }
      async function refresh() {
        if (sending || checking) return;
        checking = true; controls();
        try {received(await api('GET'));}
        catch (error) {if (active) {enabled = false; opts.hidden = true; account.hidden = error.message !== 'login'; note.textContent = explain(error.message);}}
        finally {checking = false; if (active) controls();}
      }
      async function publish() {
        if (send.disabled || !recipient || sending) return;
        sending = true; controls();
        try {
          const result = await api('POST',{message:message(),recipient,consent:true,share:share.checked});
          received(result);
        } catch (error) {
          if (active) {note.textContent = explain(error.message); enabled = false; opts.hidden = true; consent.checked = false;}
        } finally {sending = false; if (active) controls();}
      }
      function receipt(trace) {
        clearTimeout(timer);
        form.replaceChildren(); add(form,'h2',t('Ta trace','Your trace','你的印记'));
        const quote = add(form,'blockquote',circuit.title + '\n' + trace.message,'receipt'); quote.dir = 'auto';
        add(form,'p',t('Destinataire · ','Recipient · ','接收地址 · ') + trace.recipient,'network-note');
        const confirmed = trace.state === 'confirmed';
        const status = add(form,'p', confirmed
          ? t('Inscription confirmée dans le bloc ','Inscription confirmed in block ','铭文已在区块中确认 ') + trace.blockHeight
          : trace.state === 'review'
            ? t('Le studio vérifie la demande. La réception reste à confirmer.','The studio is reviewing the request. Delivery is unconfirmed.','工作室正在核查申请，接收尚未确认。')
            : t('Demande enregistrée. En attente de confirmation dans un bloc.','Request recorded. Awaiting confirmation in a block.','申请已登记，正在等待区块确认。'));
        status.setAttribute('role','status');
        if (confirmed && typeof trace.inscriptionId === 'string' && /^[0-9a-f]{64}i\d+$/i.test(trace.inscriptionId)) {
          const link = add(form,'a',t('Voir la transaction d’inscription','View the inscription transaction','查看铭刻交易'));
          link.href = 'https://mempool.fractalbitcoin.io/tx/' + trace.inscriptionId.split('i')[0];
          link.target = '_blank'; link.rel = 'noopener noreferrer';
        }
        const row = add(form,'div','','trace-actions');
        const home = add(row,'a',t('Retrouver Hbit →','Return to Hbit →','返回 Hbit →')); home.href = '../hbit-la-trace/index.html';
        if (!confirmed) {
          const refreshReceipt = async () => {
            clearTimeout(timer);
            try {
              const data = await api('GET');
              if (active && data.trace) receipt(data.trace);
              else if (active) compose();
            } catch (error) {if (active) status.textContent = explain(error.message);}
          };
          button(row,t('Actualiser','Refresh','刷新'),'quiet',refreshReceipt);
          timer = setTimeout(refreshReceipt, 20000);
        }
      }
      refresh();
    }
    function ending() {
      form.replaceChildren();
      add(form,'h2',t('De l’autre côté du verre','On the other side of the glass','玻璃的另一侧'));
      const quote = add(form,'blockquote',state.draft || '','receipt'); quote.dir = 'auto';
      add(form,'p',t('Ta phrase reste dans cet onglet. Hbit pourra la lire sous sa loupe.','Your words stay in this tab. Hbit can read them through the lens.','你的文字保存在此标签页。Hbit 可以用放大镜读到它。'));
      const row = add(form,'div','','trace-actions');
      const home = add(row,'a',t('Revenir sous la loupe →','Return to the lens →','返回放大镜 →')); home.href = '../hbit-la-trace/index.html';
      button(row,t('Revoir ma phrase','Revisit my message','重新查看留言'),'quiet',() => {save({privateEnd:false}); compose();});
    }
    if (state.privateEnd) ending();
    else if (state.assembled) compose();
    else puzzle();
  };
})();
