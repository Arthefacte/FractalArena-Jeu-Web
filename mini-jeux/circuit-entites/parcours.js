(() => {
  'use strict';
  const key = 'fa.circuit-entites.v1';
  const echoKey = 'fa.circuit-echo.v1';
  const ids = ['hbit', 'ledger', 'miner', 'minerBlock', 'block', 'network', 'networkGenesis', 'genesis'];
  const title = 'Fractal Arena — La trace';
  const validFragment = value => typeof value === 'string' && /^[A-F0-9]{4}-[A-F0-9]{4}$/.test(value);
  const normalize = value => value.normalize('NFC').trim();
  const bytes = value => new TextEncoder().encode(title + '\n' + normalize(value)).length;
  const maxBytes = 160;
  function read(item) {
    try { return JSON.parse(sessionStorage.getItem(item)); } catch { return null; }
  }
  function write(item, value) {
    try { sessionStorage.setItem(item, JSON.stringify(value)); } catch { /* Storage may be unavailable. */ }
  }
  function load() {
    const state = read(key);
    return state && ids.slice(1).includes(state.id) && validFragment(state.fragment) ? state : null;
  }
  const artFiles = {
    hbit:'HashByte.webp', ledger:'LEDGER.webp', miner:'miner-articulated/Miner.webp',
    minerBlock:'fusions/miner-block-C.webp', block:'Block.webp', network:'Network.webp',
    networkGenesis:'fusions/network-genesis-C.webp', genesis:'Genesis.webp'
  };
  window.FractalCircuit = {
    ids, title, bytes, maxBytes, normalize, validFragment, load,
    save: state => write(key, state),
    art: id => '../../assets/entities/' + artFiles[id],
    ownEcho: () => read(echoKey),
    keepEcho: message => write(echoKey, message)
  };
})();
