const test = require("node:test");
const assert = require("node:assert/strict");
const { focusLayout } = require("../guide-ui.js");

for (const [width, height, cardHeight] of [[851, 990, 240], [390, 844, 270], [320, 640, 290], [844, 390, 220]]) {
  test(`guide focus ${width}×${height} : l'action reste sous la carte et au-dessus de la navigation`, () => {
    const viewport = { width, height };
    const initial = focusLayout(null, viewport, cardHeight);
    const rect = { left: width / 2 - 80, top: initial.targetY - 20, width: 160, height: 40 };
    const { card, hole, targetY } = focusLayout(rect, viewport, cardHeight);
    assert.ok(card.left >= 0 && card.left + card.width <= width);
    assert.equal(card.width, Math.min(440, width - (width <= 640 ? 24 : 32)));
    assert.ok(hole, "la cible à sa position idéale doit être éclairée");
    assert.ok(hole.top >= card.top + cardHeight + 24, "la découpe ne touche jamais la carte-guide");
    assert.ok(hole.top + hole.height <= height - (width <= 640 ? 84 : 20), "la découpe reste au-dessus de la navigation");
    assert.ok(targetY >= hole.top && targetY <= hole.top + hole.height);
  });
}

test("une cible hors écran ou derrière la carte-guide ne laisse aucun trou", () => {
  const viewport = { width: 390, height: 844 };
  for (const rect of [
    { left: 20, top: -80, width: 160, height: 40 },
    { left: 20, top: 900, width: 160, height: 40 },
    { left: -180, top: 450, width: 160, height: 40 },
    { left: 400, top: 450, width: 160, height: 40 },
    { left: 20, top: 80, width: 160, height: 40 },
  ]) assert.equal(focusLayout(rect, viewport, 260).hole, null);
});

test("une grande cible est découpée aux limites utilisables de l'écran", () => {
  const { hole } = focusLayout({ left: -20, top: 260, width: 500, height: 800 }, { width: 390, height: 844 }, 260);
  assert.deepEqual(hole, { left: 12, top: 296, width: 366, height: 464 });
});

test("une carte trop haute laisse le recentrage disponible sans éclairer sous elle", () => {
  const { card, hole, targetY } = focusLayout({ left: 20, top: 250, width: 200, height: 100 }, { width: 844, height: 390 }, 400);
  assert.equal(card.width, 440);
  assert.equal(hole, null);
  assert.equal(targetY, 370);
});

test("dimensions absentes ou invalides : aucun NaN ni rectangle fantôme", () => {
  for (const viewport of [null, {}, { width: NaN, height: Infinity }, { width: 0, height: 0 }]) {
    const result = focusLayout(null, viewport, null);
    assert.equal(result.hole, null);
    assert.ok(Object.values(result.card).every(Number.isFinite));
    assert.ok(Number.isFinite(result.targetY));
  }
  for (const rect of [null, {}, { left: 20, top: 400, width: 0, height: 40 }, { left: NaN, top: 400, width: 200, height: 40 }]) {
    assert.equal(focusLayout(rect, { width: 390, height: 844 }, 260).hole, null);
  }
});
