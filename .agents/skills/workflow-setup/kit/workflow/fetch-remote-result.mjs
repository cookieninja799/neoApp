// What `fetchRemote` (git-remote.mjs) returns after a fetch attempt. Pure, so tests never run git.
// Every path keeps `via`: preflight uses it to decide whether to append the WSL note.

/**
 * @typedef {object} RemoteFetch
 * @property {boolean} ok
 * @property {boolean} [timedOut]
 * @property {string} [stderr]
 * @property {string} via
 * @property {number} [ms]
 */

/**
 * @param {string} text
 * @returns {string}
 */
function firstLine(text) {
  return (text.split(/\r?\n/).find((line) => line.trim()) ?? '').trim();
}

/**
 * { ok, via, detail } for one fetch. `detail` is the fetch result alone, with no WSL note.
 * @param {RemoteFetch} fetched
 * @param {{ timeoutMs: number, fetchHeadMtime: number, fetchStart: number }} ctx
 * @returns {{ ok: boolean, via: string, detail: string }}
 */
export function fetchRemoteResult(fetched, ctx) {
  const via = fetched.via;
  if (fetched.timedOut) {
    return {
      ok: false,
      via,
      detail: `no answer after ${ctx.timeoutMs / 1000}s (probably a hidden login prompt); origin/* refs are stale`,
    };
  }
  if (!fetched.ok) {
    return {
      ok: false,
      via,
      detail: `${firstLine(fetched.stderr ?? '') || 'git fetch exited with an error'}; origin/* refs are stale`,
    };
  }
  // FETCH_HEAD is rewritten by every real fetch.
  if (ctx.fetchHeadMtime + 2000 < ctx.fetchStart) {
    return { ok: false, via, detail: 'git reported success but FETCH_HEAD was not updated; treat origin/* as stale' };
  }
  return { ok: true, via, detail: `${((fetched.ms ?? 0) / 1000).toFixed(1)}s via ${via}` };
}
