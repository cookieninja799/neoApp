// The WSL clause on `./wf preflight`'s fetch line. WSL git has no credential helper, so a plain
// git push, pull or fetch cannot reach the remote; `./wf pull` and `./wf push` borrow the Windows
// Git Credential Manager for one command (git-remote.mjs). Pure, so the tests never talk to git.
// Written in erasable TypeScript only, so node runs it without a build step.

/** `credentialSetup`'s label when this command borrowed the Windows helper. */
export const WSL_FETCH_VIA = 'Windows Credential Manager';

const NOTE =
  'only ./wf pull / ./wf push reach the remote (plain git push, pull and fetch have no credentials)';

/** The text after `fetch <remote>:`. Unchanged except on the borrowed-helper path. */
export function fetchOriginDetail(detail: string, via: string): string {
  if (via !== WSL_FETCH_VIA) return detail;
  return `${detail}; ${NOTE}`;
}
