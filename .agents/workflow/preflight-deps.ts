// The deps check of `./wf preflight` (preflight.mjs): package-lock.json and npm's hidden lockfile
// (node_modules/.package-lock.json, rewritten on every install) in; whether node_modules is behind the lockfile out.
// Pure, so the tests cover it; the preflight only reads the two files.
// Written in erasable TypeScript only, so node runs it without a build step.

export type LockfileEntry = { version?: string; optional?: boolean };
export type Lockfile = { packages?: Record<string, LockfileEntry> };

export type DepsComparison = {
  /** Lockfile keys (`node_modules/…`) absent from the install. */
  missing: string[];
  otherVersion: { key: string; installed: string | undefined; locked: string | undefined }[];
  /** Lockfile entries compared: all but the root and the optional ones. */
  checked: number;
};

export function compareLockfiles(lock: Lockfile, hidden: Lockfile): DepsComparison {
  const installed = hidden.packages ?? {};
  const missing: string[] = [];
  const otherVersion: DepsComparison['otherVersion'] = [];
  let checked = 0;
  for (const [key, entry] of Object.entries(lock.packages ?? {})) {
    // Optional entries are mostly other platforms' builds: in the lockfile, never installed here.
    if (key === '' || entry.optional) continue;
    checked += 1;
    const have = installed[key];
    if (!have) missing.push(key);
    else if (have.version !== entry.version) otherVersion.push({ key, installed: have.version, locked: entry.version });
  }
  return { missing, otherVersion, checked };
}

/** `node_modules/left-pad/node_modules/semver` → `semver`. */
const packageName = (key: string) => key.slice(key.lastIndexOf('node_modules/') + 'node_modules/'.length);

/** Up to 6 items, then `+N more`, as the preflight's working-tree line lists files. */
const list = (items: string[], sep = ', ') =>
  items.length > 6 ? `${items.slice(0, 6).join(sep)} +${items.length - 6} more` : items.join(sep);

/** `hidden` is undefined when node_modules or its hidden lockfile is missing: no install, or one npm never finished. */
export function depsLine(lock: Lockfile, hidden: Lockfile | undefined): { level: 'OK' | 'WARN'; detail: string } {
  if (!hidden) return { level: 'WARN', detail: 'no node_modules: run npm install' };
  const { missing, otherVersion, checked } = compareLockfiles(lock, hidden);
  if (!missing.length && !otherVersion.length) {
    return { level: 'OK', detail: `node_modules matches package-lock.json (${checked} packages)` };
  }
  const behind: string[] = [];
  if (missing.length) behind.push(`${missing.length} missing (${list(missing.map(packageName))})`);
  if (otherVersion.length) {
    const versions = otherVersion.map((p) => `${packageName(p.key)} ${p.installed}, lockfile ${p.locked}`);
    behind.push(`${otherVersion.length} at another version (${list(versions, '; ')})`);
  }
  return { level: 'WARN', detail: `node_modules is behind package-lock.json: ${behind.join(', ')}: run npm install` };
}
