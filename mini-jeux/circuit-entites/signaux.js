/* Three playable chambers of the entity circuit. No network access or persistent state. */
(() => {
  "use strict";
  const games = window.FractalCircuitGames ||= {};

  function element(tag, className, parent, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value != null) node.textContent = value;
    if (parent) parent.append(node);
    return node;
  }

  function button(parent, className, label, click) {
    const node = element("button", className, parent, label);
    node.type = "button";
    node.addEventListener("click", click);
    return node;
  }

  function station(ctx, name, instructions) {
    const root = element("section", "sig-station sig-" + name, ctx.stage);
    element("p", "sig-instruction", root, instructions);
    const board = element("div", "sig-board", root);
    const controls = element("div", "sig-controls", root);
    const status = element("p", "sig-status", root);
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    return { root, board, controls, status };
  }

  // The masonry follows two concentric elliptical arcs. Each click target shares
  // the centreline of its own voussoir with the load diagram on the canvas.
  function archPoint(angle, radiusX, radiusY) {
    return [360 + radiusX * Math.cos(angle), 280 - radiusY * Math.sin(angle)];
  }

  function paintArch(canvas, stones) {
    const pen = canvas.getContext("2d");
    if (!pen) return;
    pen.setTransform(2, 0, 0, 2, 0, 0);
    pen.clearRect(0, 0, 720, 320);
    const filled = stones.every(Boolean);

    // The temporary timber centring holds both sides while the arch is assembled.
    pen.lineCap = "round";
    pen.strokeStyle = "#92765b";
    pen.lineWidth = 6;
    pen.beginPath();
    pen.moveTo(360, 314); pen.lineTo(360, 141);
    pen.moveTo(310, 312); pen.lineTo(360, 224); pen.lineTo(410, 312);
    pen.stroke();
    pen.lineWidth = 3;
    pen.strokeStyle = "#bc956a";
    pen.beginPath();
    pen.ellipse(360, 280, 189, 135, 0, Math.PI, Math.PI * 2);
    pen.stroke();
    for (const x of [89, 556]) {
      const gradient = pen.createLinearGradient(x, 279, x + 77, 309);
      gradient.addColorStop(0, "#9a8168"); gradient.addColorStop(0.35, "#514b47");
      gradient.addColorStop(1, "#272b31");
      pen.fillStyle = gradient;
      pen.fillRect(x, 280, 75, 27);
      pen.fillStyle = "#baa580"; pen.fillRect(x - 4, 278, 83, 4);
    }
    for (let index = 0; index < 5; index++) {
      const start = Math.PI * (1 - index / 5) - 0.009;
      const end = Math.PI * (1 - (index + 1) / 5) + 0.009;
      const shape = new Path2D();
      for (let step = 0; step <= 20; step++) {
        const [x, y] = archPoint(start + (end - start) * step / 20, 270, 215);
        if (step === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
      }
      for (let step = 20; step >= 0; step--) {
        const [x, y] = archPoint(start + (end - start) * step / 20, 195, 143);
        shape.lineTo(x, y);
      }
      shape.closePath();
      const [centreX, centreY] = archPoint((start + end) / 2, 232, 179);
      if (stones[index]) {
        const gradient = pen.createLinearGradient(centreX - 38, centreY - 42, centreX + 34, centreY + 35);
        gradient.addColorStop(0, "#dad5b9"); gradient.addColorStop(0.15, "#77878c");
        gradient.addColorStop(0.62, "#384b54"); gradient.addColorStop(1, "#273338");
        pen.fillStyle = gradient; pen.fill(shape);
        pen.save(); pen.clip(shape);
        pen.strokeStyle = "#c9dccd4a"; pen.lineWidth = 1;
        for (let crack = 0; crack < 5; crack++) {
          const x = centreX - 80 + crack * 34;
          pen.beginPath();
          pen.moveTo(x, centreY - 56); pen.lineTo(x + 13, centreY - 19);
          pen.lineTo(x + 4, centreY - 5); pen.lineTo(x + 30, centreY + 55);
          pen.stroke();
        }
        pen.restore();
      } else {
        pen.fillStyle = "#171e22a8"; pen.fill(shape);
      }
      pen.lineWidth = stones[index] ? 3 : 1.7;
      pen.setLineDash(stones[index] ? [] : [5, 5]);
      pen.strokeStyle = filled ? "#a6fff6" : stones[index] ? "#f2d29a" : "#e4ce9d";
      pen.stroke(shape);
      pen.setLineDash([]);
    }
  }

  games.block = (ctx) => {
    const { t } = ctx;
    const ui = station(ctx, "block", t(
      "Choisis une pierre, puis sa place sur l’arche. Prends appui sur chaque pilier avant de poser la clé.",
      "Choose a stone, then a place on the arch. Build up from each pier before fitting the keystone.",
      "先选择石块，再选择拱上的位置。从两侧拱脚往上砌，最后安装拱顶石。"));
    const canvas = element("canvas", "sig-arch-drawing", ui.board);
    canvas.width = 1440; canvas.height = 640; canvas.setAttribute("aria-hidden", "true");
    const names = [t("Pierre gauche", "Left stone", "左拱石"), t("Clé de voûte", "Keystone", "拱顶石"), t("Pierre droite", "Right stone", "右拱石")];
    const positions = [t("Pied gauche", "Left foot", "左拱脚"), t("Épaule gauche", "Left shoulder", "左拱肩"), names[1], t("Épaule droite", "Right shoulder", "右拱肩"), t("Pied droit", "Right foot", "右拱脚")];
    const stones = [false, false, false, false, false];
    const stock = [2, 1, 2];
    let selected = 0;
    let finished = false;
    const tray = element("div", "sig-tray", ui.controls);
    tray.setAttribute("role", "group");
    tray.setAttribute("aria-label", t("Pierres disponibles", "Available stones", "可选石块"));
    const supply = names.map((name, type) => {
      const choice = button(tray, "sig-stone-choice", "", () => { selected = type; update(); });
      element("i", "sig-stone-shape sig-shape-" + type, choice).setAttribute("aria-hidden", "true");
      element("span", "", choice, name);
      const count = element("small", "", choice);
      return { choice, count };
    });
    const sockets = positions.map((label, index) => {
      const slot = button(ui.board, "sig-socket", "", () => place(index));
      const midpoint = Math.PI * (1 - (index + 0.5) / 5);
      const [x, y] = archPoint(midpoint, 232, 179);
      slot.style.left = (x / 7.2) + "%";
      slot.style.top = (y / 3.2) + "%";
      slot.setAttribute("aria-label", label);
      return slot;
    });
    const release = button(ui.controls, "sig-commit", t("Retirer l’étai", "Remove the support", "撤去支架"), () => {
      if (finished || !stones.every(Boolean)) return;
      finished = true;
      ctx.done();
    });
    release.hidden = true;

    function update() {
      supply.forEach(({ choice, count }, index) => {
        choice.disabled = stock[index] === 0;
        choice.setAttribute("aria-pressed", String(index === selected && !choice.disabled));
        count.textContent = "×" + stock[index];
      });
      sockets.forEach((slot, index) => {
        slot.disabled = stones[index];
        slot.textContent = stones[index] ? "✓" : String(index + 1);
      });
      paintArch(canvas, stones);
    }
    function place(index) {
      if (stones[index] || finished) return;
      const needed = index < 2 ? 0 : index === 2 ? 1 : 2;
      if (needed !== selected) {
        ui.status.textContent = t("Cette taille ne convient pas ici.", "That cut does not fit here.", "这块石头的切面不合适。") + " " + names[needed] + ".";
        return;
      }
      if ((index === 1 && !stones[0]) || (index === 3 && !stones[4]) || (index === 2 && !(stones[1] && stones[3]))) {
        ui.status.textContent = index === 2
          ? t("La clé a besoin des deux épaules de l’arche.", "The keystone needs both shoulders in place.", "拱顶石需要两侧拱肩支撑。")
          : t("Il manque une pierre d’appui au pied de l’arche.", "Build the foot on this side first.", "请先砌好这一侧的拱脚。");
        return;
      }
      stones[index] = true;
      stock[needed]--;
      if (!stock[selected]) selected = [0, 2, 1].find(type => stock[type] > 0);
      update();
      if (stones.every(Boolean)) {
        release.hidden = false;
        ui.status.textContent = t("La clé tient. Retire l’étai pour libérer le passage.", "The keystone holds. Remove the support to open the way.", "拱顶石已就位。撤去支架，让信号通过。");
        release.focus();
      } else {
        ui.status.textContent = positions[index] + " · " + stones.filter(Boolean).length + " / 5";
        const next = index === 0 ? 1 : index === 4 ? 3 : index === 1 ? 4 : 0;
        if (!stones[next]) sockets[next].focus(); else supply[selected].choice.focus();
      }
    }
    update();
  };

  // Openings of a relay occupy N/E/S/W bits. Only reciprocal openings carry current.
  const directions = [{ bit: 1, back: 4, x: 0, y: -1 }, { bit: 2, back: 8, x: 1, y: 0 },
    { bit: 4, back: 1, x: 0, y: 1 }, { bit: 8, back: 2, x: -1, y: 0 }];
  const turn = ports => ((ports << 1) & 15) | (ports >> 3);
  function powered(tiles) {
    const lit = new Set();
    if (!(tiles[0] & 8)) return lit;
    const queue = [0];
    lit.add(0);
    while (queue.length) {
      const index = queue.pop();
      for (const path of directions) {
        if (!(tiles[index] & path.bit)) continue;
        const x = index % 3 + path.x, y = Math.floor(index / 3) + path.y;
        if (x < 0 || x > 2 || y < 0 || y > 2) continue;
        const other = y * 3 + x;
        if (!lit.has(other) && (tiles[other] & path.back)) { lit.add(other); queue.push(other); }
      }
    }
    return lit;
  }
  games.network = (ctx) => {
    const { t } = ctx;
    const ui = station(ctx, "net", t(
      "Tourne les relais pour conduire le signal de l’entrée à la sortie. Le courant doit traverser les neuf relais.",
      "Turn the relays to carry the signal from the inlet to the outlet. The current must pass through all nine relays.",
      "旋转中继器，让信号从入口流向出口。电流必须经过全部九个中继器。"));
    const panel = element("div", "sig-net-panel", ui.board);
    element("span", "sig-terminal sig-inlet", panel, t("Entrée", "Inlet", "入口") + " →");
    const mesh = element("div", "sig-mesh", panel);
    element("span", "sig-terminal sig-outlet", panel, "→ " + t("Sortie", "Outlet", "出口"));
    const dirs = [t("nord", "north", "北"), t("est", "east", "东"), t("sud", "south", "南"), t("ouest", "west", "西")];
    const tiles = [9, 12, 3, 10, 10, 10, 6, 3, 6];
    let finished = false;
    const nodes = tiles.map((mask, index) => {
      const node = button(mesh, "sig-relay", "", () => {
        if (finished) return;
        tiles[index] = turn(tiles[index]);
        render();
      });
      for (const path of directions) element("i", "sig-wire sig-wire-" + path.bit, node).setAttribute("aria-hidden", "true");
      element("span", "sig-relay-id", node, String(index + 1));
      return node;
    });
    const transmit = button(ui.controls, "sig-commit", t("Transmettre", "Transmit", "发送信号"), () => {
      if (finished || transmit.disabled) return;
      finished = true; ctx.done();
    });
    function render() {
      const lit = powered(tiles);
      const linked = lit.size === 9 && Boolean(tiles[8] & 2);
      nodes.forEach((node, index) => {
        node.classList.toggle("sig-lit", lit.has(index));
        const open = [];
        directions.forEach((direction, d) => {
          const visible = Boolean(tiles[index] & direction.bit);
          node.children[d].hidden = !visible;
          if (visible) open.push(dirs[d]);
        });
        node.setAttribute("aria-label", t("Relais ", "Relay ", "中继器 ") + (index + 1) + " · " + open.join(" / ") + " · " +
          (lit.has(index) ? t("alimenté", "powered", "已通电") : t("éteint", "unpowered", "未通电")));
      });
      transmit.disabled = !linked;
      ui.status.textContent = linked
        ? t("Les neuf relais répondent. Une autre pulsation arrive de la sortie…", "All nine relays answer. Another pulse is coming from the outlet…", "九个中继器全部响应。出口传来了另一束脉冲……")
        : lit.size + " / 9 " + t("relais alimentés", "relays powered", "个中继器已通电");
    }
    render();
  };

  games.networkGenesis = (ctx) => {
    const { t } = ctx;
    const ui = station(ctx, "pulse", t(
      "Accorde les trois pulsations. Pour chacune, appuie sur son nom quand sa lumière traverse la bande centrale.",
      "Tune the three pulses. Press each pulse’s name as its light crosses the centre band.",
      "让三道脉冲同步。当光点进入中央光带时，按下该脉冲的名称。"));
    const names = [t("Pierre", "Stone", "岩石"), t("Écho", "Echo", "回声"), t("Étincelle", "Spark", "火花")];
    const rows = [];
    const locked = [false, false, false];
    // Phase is a whole cycle in [0,1). The passband matches the CSS capture band (38%–62%).
    const phase = [0.04, 0.73, 0.21];
    const periods = [2550, 2150, 1800];
    let manual = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let previous = null, frame = null, stopped = false;
    const scope = element("div", "sig-scope", ui.board);
    function pos(index) { return locked[index] ? 0.5 : (1 - Math.cos(phase[index] * 2 * Math.PI)) / 2; }
    for (let index = 0; index < names.length; index++) {
      const row = element("div", "sig-channel sig-channel-" + index, scope);
      const capture = button(row, "sig-capture", names[index], () => sample(index));
      const track = element("div", "sig-track", row);
      track.setAttribute("aria-hidden", "true");
      element("i", "sig-band", track);
      element("i", "sig-baseline", track);
      const head = element("i", "sig-pulse-head", track);
      rows.push({ row, capture, head });
    }
    const mode = button(ui.controls, "sig-mode", "", () => setMode(!manual));
    const step = button(ui.controls, "sig-mode sig-step", t("Avancer d’un cran", "Advance one tick", "步进一拍"), () => {
      phase.forEach((_, index) => { phase[index] = (phase[index] + 1 / 24) % 1; });
      draw(); manualClue();
    });
    const send = button(ui.controls, "sig-commit", t("Émettre le premier signal", "Send the first signal", "送出第一束信号"), () => {
      if (stopped || !locked.every(Boolean)) return;
      stopped = true; ctx.done();
    });
    send.hidden = true;
    function draw() {
      rows.forEach(({ row, head }, index) => {
        const x = pos(index);
        head.style.left = (x * 100).toFixed(2) + "%";
        row.classList.toggle("sig-centred", x >= 0.38 && x <= 0.62);
      });
    }
    function tick(now) {
      frame = null;
      if (stopped || manual || locked.every(Boolean)) return;
      const elapsed = previous == null ? 0 : Math.min(100, now - previous);
      previous = now;
      phase.forEach((_, index) => { phase[index] = (phase[index] + elapsed / periods[index]) % 1; });
      draw();
      frame = requestAnimationFrame(tick);
    }
    function manualClue() {
      const ready = names.filter((_, index) => !locked[index] && pos(index) >= 0.38 && pos(index) <= 0.62);
      ui.status.textContent = ready.length ? t("Dans la bande", "In the band", "光带内") + " · " + ready.join(", ") :
        t("Avance jusqu’à ce qu’une lumière entre dans la bande.", "Advance until a light reaches the band.", "请步进，直到有光点进入光带。");
    }
    function setMode(value) {
      manual = value; previous = null;
      if (frame != null) cancelAnimationFrame(frame);
      mode.textContent = t("Pas à pas", "Step by step", "逐拍模式");
      mode.setAttribute("aria-pressed", String(manual));
      step.hidden = !manual;
      draw();
      if (manual) manualClue(); else {
        ui.status.textContent = t("Chaque lumière repasse dans la bande.", "Each light will cross the band again.", "每个光点都会再次经过中央光带。");
        frame = requestAnimationFrame(tick);
      }
    }
    function sample(index) {
      if (locked[index] || stopped) return;
      const x = pos(index);
      if (x < 0.38 || x > 0.62) {
        ui.status.textContent = names[index] + " · " + t("hors de la bande. Essaie au passage suivant.", "outside the band. Try the next pass.", "未进入光带。请在下次经过时重试。");
        return;
      }
      locked[index] = true;
      rows[index].row.classList.add("sig-locked");
      rows[index].capture.textContent = "✓ " + names[index];
      rows[index].capture.disabled = true;
      draw();
      if (locked.every(Boolean)) {
        if (frame != null) cancelAnimationFrame(frame);
        mode.hidden = true; step.hidden = true; send.hidden = false;
        ui.status.textContent = t("Les trois voix battent ensemble.", "All three voices beat as one.", "三道脉冲现在同频共振。");
        send.focus();
      } else {
        ui.status.textContent = names[index] + " · " + t("accordée", "in tune", "已同步") + " · " + locked.filter(Boolean).length + " / 3";
        rows[locked.findIndex(item => !item)].capture.focus();
      }
    }
    ctx.onCleanup(() => { stopped = true; if (frame != null) cancelAnimationFrame(frame); });
    setMode(manual);
  };
})();
