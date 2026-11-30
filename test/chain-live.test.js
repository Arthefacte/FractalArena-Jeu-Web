const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../chain-live.js");
const id = h => h.toString(16).padStart(64, "0");
const block = (height, p) => ({ height, id: id(height), previousblockhash: p && id(p), timestamp: 1795780000 });
test("reject malformed heights, hashes and timestamps", () => {
  for (const payload of [null, { ...block(1), id: [id(1)] }, block(-1), { ...block(1), timestamp: 0 },
    { ...block(1), height: "1" }, { ...block(1), id: "<img>" }]) assert.equal(C.normalize(payload), null);
});
test("snapshot drops duplicates and retains only the six latest contiguous blocks", () => {
  const blocks = Array.from({length: 8}, (_, i) => block(i + 20, i + 19));
  assert.deepEqual(C.snapshot([block(25, 24), ...blocks.reverse(), block(4)]).map(b => b.height), [22, 23, 24, 25, 26, 27]);
});
test("don't draw a link across a missed block or a known mismatching parent", () => {
  assert.deepEqual(C.snapshot([block(1), block(2, 1), block(4, 3), block(5, 4), block(6, 1)]).map(b => b.height), [6]);
});
