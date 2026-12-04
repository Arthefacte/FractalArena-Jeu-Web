/* The server owns the clock, lives and points of a ranked run. */
(() => {
  'use strict';
  async function request(path, body, {run=false, optional=false}={}) {
    const token = window.FA_ACCOUNT?.readToken();
    if (!token && !optional) throw new Error('login');
    const timeout = new AbortController();
    const alarm = setTimeout(() => timeout.abort(), 7000);
    try {
      const response = await fetch(window.FA_API_URL + path, {
        method: body ? 'POST' : 'GET', credentials:'omit', cache:'no-store',
        referrerPolicy:'no-referrer', signal:timeout.signal,
        headers:{...(token && {Authorization:'Bearer ' + token}), ...(body && {'Content-Type':'application/json'})},
        body:body && JSON.stringify(body)
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(response.status === 401 ? 'login' : result?.code || 'unavailable');
      if (!result || (run && (typeof result.id !== 'string' || !Number.isInteger(result.version)))) throw new Error('unavailable');
      return result;
    } finally { clearTimeout(alarm); }
  }
  const path = run => '/hbit/runs/' + encodeURIComponent(run.id);
  window.HbitRanked = {
    status: (optional=false) => request('/hbit/tournament', undefined, {optional}),
    enroll: endsAt => request('/hbit/tournament/enroll', {endsAt}),
    start: runId => request('/hbit/runs', {runId}, {run:true}),
    read: run => request(path(run), undefined, {run:true}),
    async act(run, kind, index) {
      const action = {id:run.id, version:run.version, kind};
      if (kind === 'pick') action.index = index;
      try { return await request(path(run) + '/actions', action, {run:true}); }
      catch (error) {
        if (error.message === 'stale_action') return request(path(run), undefined, {run:true});
        throw error;
      }
    }
  };
})();
