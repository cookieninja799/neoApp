// The repo a command works on. Normally the repo these scripts are installed in (REPO_ROOT). Tests aim the
// commands at a fixture repo with WF_REPO_ROOT, honoured only when that repo is inside os.tmpdir() so the
// variable can never point a real command at another checkout.
import { REPO_ROOT } from './settings.mjs';
import { isInsideTmpdir } from './test-hooks.mjs';

export function repoRoot() {
  const override = process.env.WF_REPO_ROOT;
  return override && isInsideTmpdir(override) ? override : REPO_ROOT;
}
