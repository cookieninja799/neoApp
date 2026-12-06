// The git identity check of `./wf preflight` (preflight.mjs). The reader returns whatever
// `git config --get` would for that key in this repo (every scope, so a repo-local setting counts).
// Pure aside from the injected reader, so the tests never touch git config.
// Written in erasable TypeScript only, so node runs it without a build step.

export type GitConfigReader = (key: 'user.name' | 'user.email') => string;

const SET_COMMANDS =
  'git config --global user.name "Your Name"; git config --global user.email "you@example.com"';

/** One preflight line. Local sessions FAIL without both keys (no commit can be made). A cloud session
 *  WARNs: commits there pass the author with `-c`. OK names the author and never the email. */
export function gitIdentityLine(
  read: GitConfigReader,
  envKind: string,
): { level: 'OK' | 'WARN' | 'FAIL'; detail: string } {
  const name = read('user.name').trim();
  const email = read('user.email').trim();
  if (name && email) return { level: 'OK', detail: name };

  const missing: string[] = [];
  if (!name) missing.push('user.name');
  if (!email) missing.push('user.email');
  const what = missing.length === 2 ? `${missing[0]} and ${missing[1]} are unset` : `${missing[0]} is unset`;
  if (envKind === 'cloud') {
    return {
      level: 'WARN',
      detail: `${what}: pass the author on each commit with -c user.name and -c user.email`,
    };
  }
  return { level: 'FAIL', detail: `${what}: ${SET_COMMANDS}` };
}
