// Test hooks (env vars that point a script at a fixture repo or skip a step) are only honoured for a repo inside
// os.tmpdir(), so they can never aim `./wf push` or `./wf land` at a real checkout. Shared by both.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function realOrResolved(p) {
  const resolved = path.resolve(p);
  try { return fs.realpathSync(resolved); } catch { return resolved; }
}

/** Whether `target` is strictly inside os.tmpdir(), symlinks resolved. */
export function isInsideTmpdir(target) {
  const tmp = realOrResolved(os.tmpdir());
  const resolved = realOrResolved(target);
  const rel = path.relative(tmp, resolved);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}
