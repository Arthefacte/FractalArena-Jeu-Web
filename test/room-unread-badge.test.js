"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const room = read("roomchat.jsx");
const app = read("app.jsx");
const header = read("design-layout.jsx");
const css = read("preview-header.css");
const context = vm.createContext({ Date, localStorage: { getItem: (key) => key.endsWith(":one") ? "11" : null } });
vm.runInContext([
  room.match(/const ROOM_FIRST_LOOKBACK_MS = [^;]+;/)[0],
  room.slice(room.indexOf("function seenKey("), room.indexOf("function mutedKey(")),
  room.slice(room.indexOf("function idDe("), room.indexOf("// Nom sûr")),
  room.slice(room.indexOf("function msgCursor("), room.indexOf("function roomUnreadLabel(")),
].join("\n"), context);
const now = Date.parse("2026-12-02T18:00:00Z");
const message = (seq, player, hoursAgo = 0, extra = {}) => ({
  seq, player_id: player, created_at: new Date(now - hoursAgo * 3600000).toISOString(), ...extra
});
const count = (rows, seen = 0) => context.roomUnreadMessages(rows, seen, ["muted"], "self", "wallet", now).length;

test("no cursor: the first closed-room poll shows recent activity and ignores old history", () => {
  assert.equal(count([message(1,"other",26), message(2,"other",1), message(3,"other")]), 2);
  const closed = room.slice(room.indexOf("  useEffect(() => {\n    const cursor"), room.indexOf("// Phase 2 : les sourdines"));
  assert.match(closed, /setUnread\(nonVus.length\)/);
  assert.doesNotMatch(closed, /saveSeenId|pushUiState/);
});

test("shared seq counts only unseen messages, including distinct agents", () => {
  assert.equal(count([message(11,"other"), message(12,"other",26), message(13,"muted"), message(14,"self"),
    message(15,undefined,0,{kind:"agent",agent_id:"x"}), message(16,undefined,0,{kind:"agent",mine:true})],11),2);
});

test("trust the server cursor only after account hydration; never use the old room id", () => {
  assert.equal(context.seenIdDepuis({wallet:"one",uiStateLoaded:false,uiState:{room_seen_seq:30}}),11);
  assert.equal(context.seenIdDepuis({wallet:"one",uiStateLoaded:true,uiState:{room_seen_seq:30}}),30);
  assert.equal(context.seenIdDepuis({wallet:"two",uiStateLoaded:true,uiState:{room_seen_id:9999}}),0);
  assert.match(app, /<RoomFab key=\{g.wallet/);
  assert.match(room, /generation !== pollGeneration.current/);
});

test("only a foreground view at the bottom confirms receipt; muted messages are excluded", () => {
  assert.match(room, /enBasRef.current && tabVisible\) onReadLatest/);
  assert.match(room, /if \(!tabVisible \|\| document.hidden/);
  assert.match(room, /estMute\(m, muted\) \? mx/);
  assert.match(room, /pushUiState\(\{ room_seen_seq: maxSeq \}\)/);
  assert.match(room, /document.addEventListener\("visibilitychange", resume\)/);
  assert.match(room, /window.addEventListener\("online", resume\)/);
});

test("the default layout has a legible numeric badge and a named destination", () => {
  assert.match(header,/community-utility-button[^\n]*room-header-unread[^\n]*"9\+"/);
  assert.doesNotMatch(header.slice(header.indexOf('function DesignMenu'),header.indexOf('function DesignHeader')), /fa:open-room/);
  assert.match(css,/\.room-header-unread \{[^}]*min-width:20px;height:20px/s);
});
