/* The server owns the clock, lives and points of a ranked run. */
(() => {
  'use strict';
  async function request(path, body) {
    const token = window.FA_ACCOUNT?.readToken();
    if (!token) throw new Error('login');
    const timeout = new AbortController();
    const alarm = setTimeout(() => timeout.abort(), 7000);
    try {
      const response = await fetch(window.FA_API_URL + path, {
        method: body ? 'POST' : 'GET', credentials:'omit', cache:'no-store',
        referrerPolicy:'no-referrer', signal:timeout.signal,
        headers:{Authorization:'Bearer ' + token, ...(body && {'Content-Type':'application/json'})},
        body:body && JSON.stringify(body)
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(response.status === 401 ? 'login' : result?.code || 'unavailable');
      if (!result || typeof result.id !== 'string' || !Number.isInteger(result.version)) throw new Error('unavailable');
      return result;
    } finally { clearTimeout(alarm); }
  }
  const path = run => '/hbit/runs/' + encodeURIComponent(run.id);
  window.HbitRanked = {
    start: runId => request('/hbit/runs', {runId}),
    read: run => request(path(run)),
    async act(run, kind, index) {
      const action = {id:run.id, version:run.version, kind};
      if (kind === 'pick') action.index = index;
      try { return await request(path(run) + '/actions', action); }
      catch (error) {
        if (error.message === 'stale_action') return request(path(run));
        throw error;
      }
    }
  };
})();
