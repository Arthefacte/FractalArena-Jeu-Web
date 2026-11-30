/* Opt-in, local-only measurements. No network calls or saved player data. */
(() => {
  if (!['localhost', '127.0.0.1'].includes(location.hostname) ||
      !new URLSearchParams(location.search).has('profile')) return;
  const intervals = [], tasks = [];
  let previous = 0, started = 0;
  const observer = typeof PerformanceObserver === 'function' ? new PerformanceObserver(list => {
    for (const task of list.getEntries()) if (started && task.startTime >= started) tasks.push(task.duration);
  }) : null;
  try { observer?.observe({type: 'longtask', buffered: false}); } catch (_) {}
  const tick = now => {
    const stage = document.querySelector('[data-opening-stage][data-visual-ready="true"]');
    if (stage && stage.dataset.openingActive !== 'false' && !document.hidden) {
      if (!started) started = now;
      if (previous) intervals.push(now - previous);
      previous = now;
    } else previous = 0;
    if (!started || now - started < 20000) { requestAnimationFrame(tick); return; }
    observer?.disconnect();
    const sorted = [...intervals].sort((a, b) => a - b);
    const percentile = p => Math.round((sorted[Math.floor((sorted.length - 1) * p)] || 0) * 10) / 10;
    const canvas = document.querySelector('.cine-awakening-emblem canvas');
    const gl = canvas?.getContext('webgl2') || canvas?.getContext('webgl');
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    const result = {width: innerWidth, height: innerHeight, dpr: devicePixelRatio, frames: intervals.length,
      medianMs: percentile(.5), p95Ms: percentile(.95), over50Ms: intervals.filter(n => n > 50).length,
      longTasks: tasks.length, longestTaskMs: Math.round(Math.max(0, ...tasks)),
      gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unavailable'};
    document.body.dataset.openingProfile = JSON.stringify(result);
    console.info('Opening profile', result);
  };
  requestAnimationFrame(tick);
})();
