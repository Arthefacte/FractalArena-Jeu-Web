/* Read-only Fractal Mempool feed. Neither a wallet nor a game token is sent. */
(function () {
  "use strict";
  const origin = "https://mempool.fractalbitcoin.io";
  const socketUrl = "wss://mempool.fractalbitcoin.io/api/v1/ws";
  const restUrl = origin + "/api/v1/blocks";
  const limit = 6;
  const hash = /^[a-f0-9]{64}$/i;

  function normalize(b) {
    if (!b || !Number.isSafeInteger(b.height) || b.height < 0 || typeof b.id !== "string" || !hash.test(b.id) ||
        !Number.isSafeInteger(b.timestamp) || b.timestamp <= 0 || b.timestamp > 8640000000000) return null;
    return { id: b.id.toLowerCase(), height: b.height, timestamp: b.timestamp,
      prev: typeof b.previousblockhash === "string" && hash.test(b.previousblockhash) ? b.previousblockhash.toLowerCase() : null };
  }
  function follows(a, b) { return b.height === a.height + 1 && (!b.prev || b.prev === a.id); }
  function snapshot(raw) {
    if (!Array.isArray(raw)) return [];
    const sorted = raw.slice(0, 100).map(normalize).filter(Boolean).sort((a, b) => a.height - b.height);
    const chain = [];
    for (const b of sorted) {
      const prev = chain.at(-1);
      if (prev && b.height === prev.height) continue;
      if (prev && !follows(prev, b)) chain.length = 0;
      chain.push(b);
    }
    return chain.slice(-limit);
  }

  function subscribe(onUpdate) {
    let stopped = false, ws, retry, poll, heartbeat, deadline, pending;
    const startedAt = Date.now();
    let attempts = 0, revision = 0, synced = false, updatedAt = 0, blocks = [];
    const emit = (status, newId = null) => onUpdate({ status, newId, updatedAt, blocks });
    function accept(next, status) {
      if (!next.length) return false;
      const before = blocks.at(-1), after = next.at(-1);
      blocks = next; updatedAt = Date.now();
      emit(status, before && before.id !== after.id && after.height >= before.height ? after.id : null);
      return true;
    }
    function abortPoll() { clearTimeout(poll); poll = null; pending?.abort(); }
    function schedulePoll() {
      if (stopped || synced) return;
      clearTimeout(poll); poll = setTimeout(readRest, 5000);
    }
    async function readRest() {
      if (stopped || synced || pending) return;
      const controller = new AbortController(), version = revision;
      pending = controller;
      const timer = setTimeout(() => controller.abort(), 5500);
      try {
        const url = typeof window !== "undefined" && window.FA_LOCAL_CONNECTED ? "/api/fractal/blocks" : restUrl;
        const response = await fetch(url, { credentials: "omit", cache: "no-store", redirect: "error", referrerPolicy: "no-referrer", signal: controller.signal });
        if (!response.ok) throw new Error("HTTP " + response.status);
        const data = snapshot(await response.json());
        if (!stopped && !synced && revision === version && !accept(data, "polling")) throw new Error("Invalid blocks");
      } catch (_) {
        if (!stopped && !synced && revision === version && (!ws || blocks.length || Date.now() - startedAt > 6500)) emit("offline");
      } finally { clearTimeout(timer); pending = null; schedulePoll(); }
    }
    function disconnected(socket) {
      if (stopped || ws !== socket) return;
      ws = null; synced = false; revision++;
      clearTimeout(deadline); clearInterval(heartbeat);
      try { socket?.close(); } catch (_) {}
      emit(blocks.length ? "offline" : "loading");
      readRest();
      clearTimeout(retry);
      retry = setTimeout(connect, Math.min(30000, 2000 * 2 ** (Math.min(4, attempts++))));
    }
    function connect() {
      if (stopped) return;
      let socket;
      try { socket = new WebSocket(socketUrl); } catch (_) { disconnected(ws); return; }
      ws = socket;
      let lastMessage = Date.now(), buffered = [];
      const send = data => { try { socket.send(JSON.stringify(data)); } catch (_) { disconnected(socket); } };
      deadline = setTimeout(() => disconnected(socket), 6500);
      socket.addEventListener("open", () => {
        if (stopped || ws !== socket) return;
        clearTimeout(deadline);
        send({ action: "want", data: ["blocks"] }); send({ action: "init" });
        if (ws !== socket) return;
        heartbeat = setInterval(() => {
          if (Date.now() - lastMessage > 35000) disconnected(socket);
          else send({ action: "ping" });
        }, 18000);
      });
      socket.addEventListener("message", event => {
        if (stopped || ws !== socket || typeof event.data !== "string") return;
        let msg; try { msg = JSON.parse(event.data); } catch (_) { return; }
        if (!msg || typeof msg !== "object") return;
        lastMessage = Date.now();
        const full = snapshot(msg.blocks), latest = normalize(msg.block);
        if (full.length) {
          if (latest) buffered.push(latest);
          for (const b of buffered) if (follows(full.at(-1), b)) full.push(b);
          buffered = [];
          synced = true; revision++; attempts = 0;
          clearTimeout(deadline); abortPoll();
          accept(full.slice(-limit), "live");
          return;
        }
        if (!latest) return;
        if (blocks.at(-1)?.id === latest.id) {
          if (!synced) {
            synced = true; revision++; attempts = 0; buffered = [];
            clearTimeout(deadline); abortPoll();
            accept(blocks, "live");
          }
          return;
        }
        if (!synced && blocks.length && follows(blocks.at(-1), latest)) {
          synced = true; revision++; attempts = 0; buffered = [];
          clearTimeout(deadline); abortPoll();
          accept([...blocks, latest].slice(-limit), "live");
          return;
        }
        if (synced && follows(blocks.at(-1), latest)) {
          revision++;
          accept([...blocks, latest].slice(-limit), "live");
          return;
        }
        buffered = [...buffered.slice(-limit + 1), latest];
        if (!synced) return;
        // Same-height replacement or a missed event: refresh the canonical snapshot.
        synced = false; revision++; emit("loading");
        deadline = setTimeout(() => disconnected(socket), 6500);
        send({ action: "init" });
      });
      socket.addEventListener("error", () => disconnected(socket));
      socket.addEventListener("close", () => disconnected(socket));
    }
    connect();
    readRest();
    return () => {
      stopped = true;
      clearTimeout(retry); clearTimeout(deadline); clearInterval(heartbeat); abortPoll();
      try { ws?.close(); } catch (_) {}
    };
  }
  const api = { origin, socketUrl, restUrl, normalize, snapshot, subscribe };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.FA_CHAIN_LIVE = api;
})();
