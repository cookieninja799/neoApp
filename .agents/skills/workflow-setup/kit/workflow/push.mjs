#!/usr/bin/env node
// `./wf push`: push the current branch to the remote without landing in a run window, forcing or pushing red
// work, so the user can allow this one command and any session (not the routine, which pushes as its handoff
// says) can push. In order:
//   1. refuse on a detached HEAD or a dirty tree (untracked files count, except under the plans and ADR folders
//      when the pushed commits don't touch them: push-tree.ts);
//   2. fetch the remote (git-remote.mjs: prompts off, the borrowed credential helper in WSL, a timeout);
//   3. rebase onto <remote>/<branch> when it exists and has new commits; stop on a conflict, never resolve it;
//      refuse before rebasing when the branch was rebased locally and <remote>/<branch> is its stale copy;
//   4. refuse a commit ahead of the remote by an author other than the user (the message names the amend), when
//      `author` is set in config.json;
//   5. decide the run window (push-decision.ts; the schedule is `runSchedule` in config.json);
//   6. run the plan check against the remote trunk, or the whole `./wf check` when the commits being pushed touch
//      anything outside docs/ but Markdown (new findings against the remote trunk fail, older ones don't);
//   7. push, never with force.
//      The check takes the machine-wide check lock, so pushes and checks run one after the other.
// Each step prints one line; the last line says what happened. Exit 0 when pushed (or nothing to push), 1 when refused
// or failed, 2 on a bad argument.
//
// Flags: --force-window lifts only the run-window refusal (never the author, tree, diverged, rebase or check
// refusals, and it never forces git). --dry-run leaves the branch and the remote as they are: it says whether it
// would rebase instead of rebasing, still runs the checks (which save their log as usual), and ends with
// `git push --dry-run`.
//
// Test hooks (env vars, for tests only): PUSH_REPO_ROOT points at a fixture checkout instead of this repo;
// PUSH_SKIP_WINDOW=1 skips the run-window check; PUSH_SKIP_CHECKS=1 skips running check.mjs / check-plans.mjs
// (the touched-untracked-planning-file check still runs). Any test hook env var is refused unless the resolved
// repo root is inside os.tmpdir().

import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { authorRefusal } from './author-check.mjs';
import { fetchRemote, remoteGit } from './git-remote.mjs';
import { LAST_RUNS_COMMIT_ARGS, codeFiles, decidePush, divergedRefusal, formatTime, listFiles, parseRemoteOnly, treeRefusal } from './push-decision.ts';
import { readTree, touchedPlanningFiles } from './push-tree.ts';
import { repoRoot as defaultRepoRoot } from './repo-root.mjs';
import { ORIGIN_TRUNK, REMOTE } from './settings.mjs';
import { isInsideTmpdir } from './test-hooks.mjs';

const FLAGS = ['--force-window', '--dry-run'];
const FETCH_TIMEOUT_MS = 20000;
const PUSH_TIMEOUT_MS = 60000;
const HERE = path.dirname(fileURLToPath(import.meta.url));

const args = process.argv.slice(2);
const unknown = args.filter((a) => !FLAGS.includes(a));
if (unknown.length) {
  console.error(`push: unknown argument ${unknown.join(' ')} (flags: ${FLAGS.join(', ')}; e.g. ./wf push --dry-run)`);
  process.exit(2);
}
const forceWindow = args.includes('--force-window');
const dryRun = args.includes('--dry-run');
const TEST_HOOK_VARS = ['PUSH_REPO_ROOT', 'PUSH_SKIP_WINDOW', 'PUSH_SKIP_CHECKS'];
const activeTestHooks = TEST_HOOK_VARS.filter((name) => Boolean(process.env[name]));
const skipWindow = process.env.PUSH_SKIP_WINDOW === '1';
const skipChecks = process.env.PUSH_SKIP_CHECKS === '1';

const repoRoot = process.env.PUSH_REPO_ROOT ? path.resolve(process.env.PUSH_REPO_ROOT) : defaultRepoRoot();

function git(gitArgs) {
  const r = spawnSync('git', gitArgs, { cwd: repoRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  return { ok: r.status === 0, out: (r.stdout ?? '').trim(), err: (r.stderr ?? '').trim() };
}

const line = (level, name, detail) => console.log(`${level.padEnd(4)}  ${name}: ${detail}`);

function stop(reason) {
  console.log(`Push refused: ${reason}`);
  process.exit(1);
}

if (activeTestHooks.length && !isInsideTmpdir(repoRoot)) {
  stop(`test hook env var(s) (${activeTestHooks.join(', ')}) are only allowed when the repo root is inside ${os.tmpdir()} (got ${repoRoot}).`);
}

// ---- 1. branch and tree ----

const branch = git(['branch', '--show-current']).out || undefined;
// Untracked files under the plans and ADR folders don't count: a planning session's uncommitted spec in a
// shared checkout. Everything else, untracked or not, does.
let tree;
try {
  tree = readTree(repoRoot);
} catch (e) {
  stop(`couldn't read the working tree: ${e.message}`);
}
const clean = tree.blocking.length === 0;
const refused = treeRefusal({ branch, clean, blocking: tree.blocking });
if (refused) stop(refused.reason);
line('OK', 'branch', `${branch}, clean${tree.ignored.length ? ` (leaving ${tree.ignored.length} untracked planning file(s) under the plans or ADR folder alone)` : ''}`);

// ---- 2. fetch ----

const fetched = await fetchRemote(repoRoot, REMOTE, FETCH_TIMEOUT_MS);
line(fetched.ok ? 'OK' : 'FAIL', `fetch ${REMOTE}`, fetched.detail);
if (!fetched.ok) stop('the fetch failed, so the remote state is unknown.');

// ---- 3. rebase ----

const remoteRef = `${REMOTE}/${branch}`;
const onRemote = git(['rev-parse', '--verify', '--quiet', `${remoteRef}^{commit}`]).ok;
/** [ahead, behind] against <remote>/<branch>; stops the push when git can't count them. */
function counts() {
  const r = git(['rev-list', '--left-right', '--count', `HEAD...${remoteRef}`]);
  const n = r.out.split(/\s+/).map(Number);
  if (!r.ok || n.length !== 2 || n.some((x) => !Number.isInteger(x))) stop(`couldn't compare HEAD with ${remoteRef}: ${r.err || r.out}`);
  return n;
}
/**
 * The commits on <remote>/<branch> that HEAD lacks, each with whether its patch is already on HEAD (`git cherry`) and
 * whether it is on the remote trunk: what `divergedRefusal` needs. Stops the push when git can't list them.
 */
function remoteOnlyCommits() {
  const cherry = git(['cherry', '-v', 'HEAD', remoteRef]);
  if (!cherry.ok) stop(`couldn't compare HEAD with ${remoteRef} by patch: ${cherry.err}`);
  const offTrunk = git(['rev-list', remoteRef, '--not', 'HEAD', ORIGIN_TRUNK]);
  // No remote trunk (a fixture without one): nothing counts as on it.
  return parseRemoteOnly(cherry.out, offTrunk.ok ? offTrunk.out.split('\n').filter(Boolean) : undefined);
}

let behind = 0;
if (!onRemote) {
  line('OK', 'rebase', `${remoteRef} doesn't exist yet: nothing to rebase onto, the push creates it`);
} else {
  [, behind] = counts();
  if (behind > 0) {
    const diverged = divergedRefusal({ branch, remoteOnly: remoteOnlyCommits() });
    if (diverged) {
      line('FAIL', 'rebase', `${branch} was rebased locally: ${remoteRef} is its stale copy`);
      stop(diverged.reason);
    }
  }
  if (behind === 0) {
    line('OK', 'rebase', `up to date with ${remoteRef}`);
  } else if (dryRun) {
    line('OK', 'rebase', `would rebase onto ${remoteRef} (${behind} new there); a dry run doesn't`);
    behind = 0;
  } else {
    const r = spawnSync('git', ['rebase', remoteRef], { cwd: repoRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    if (r.status !== 0 && (r.stdout + r.stderr).includes('untracked working tree files would be overwritten')) {
      // An untracked planning file push left alone, which the remote has since committed. git refused before
      // starting, so there is no rebase to continue or abort.
      line('FAIL', 'rebase', `onto ${remoteRef} refused by git: an untracked file is in the way`);
      stop(
        `${remoteRef} adds a file that is untracked here (git status lists it; often a planning file under the plans or ` +
          'ADR folder). Commit, move or delete it, then run ./wf push again. Nothing was rebased.',
      );
    }
    if (r.status !== 0) {
      line('FAIL', 'rebase', `onto ${remoteRef} stopped${(r.stdout + r.stderr).includes('CONFLICT') ? ' on a conflict' : ''}`);
      stop(
        `the rebase onto ${remoteRef} stopped and is left as it is (git status shows where). Resolve it and ` +
          '`git rebase --continue`, or `git rebase --abort`, then run ./wf push again. push never resolves a conflict.',
      );
    }
    [, behind] = counts();
    line('OK', 'rebase', `onto ${remoteRef}`);
  }
}

// The commits being pushed: those on HEAD not on <remote>/<branch>, or not on any remote branch for a new branch.
const pushRange = onRemote ? [`${remoteRef}..HEAD`] : ['HEAD', '--not', `--remotes=${REMOTE}`];
const aheadCount = git(['rev-list', '--count', ...pushRange]);
if (!aheadCount.ok) stop(`couldn't count the commits to push: ${aheadCount.err}`);
const ahead = Number(aheadCount.out);
const authorLog = git(['log', '--format=%an <%ae>', ...pushRange]);
if (!authorLog.ok) stop(`couldn't read the authors to push: ${authorLog.err}`);
const authors = authorLog.out.split('\n').filter(Boolean);

// ---- 4. author, then the run window ----

let decide;
let decision;
if (skipWindow) {
  const author = ahead > 0 ? authorRefusal(authors.length ? authors : ['']) : null;
  if (author) stop(author);
  decide = () => ({ action: ahead > 0 ? 'push' : 'nothing', warnings: [] });
  decision = decide();
  line('OK', 'run window', 'skipped (PUSH_SKIP_WINDOW=1)');
} else {
  const runsCommit = git(LAST_RUNS_COMMIT_ARGS).out;
  const lastRunsCommit = runsCommit ? new Date(runsCommit) : undefined;
  decide = () => decidePush({ now: new Date(), lastRunsCommit, branch, clean, ahead, behind, forceWindow, authors });
  decision = decide();
  if (decision.action === 'refuse') {
    if (decision.refusal === 'window') line('FAIL', 'run window', `refused (next safe: ${formatTime(decision.nextSafe)})`);
    stop(decision.reason);
  }
  for (const w of decision.warnings) line('WARN', 'run window', w);
  if (!decision.warnings.length) {
    line('OK', 'run window', `clear (last RUNS.md commit on ${ORIGIN_TRUNK}: ${lastRunsCommit ? formatTime(lastRunsCommit) : 'none'})`);
  }
}
if (decision.action === 'nothing') {
  console.log(`Nothing to push: ${branch} has no commits that ${onRemote ? remoteRef : REMOTE} lacks.`);
  process.exit(0);
}

// ---- 6. checks ----

const touched = git(['log', '--format=', '--name-only', ...pushRange]).out.split('\n').filter(Boolean);
const touchedIgnored = touchedPlanningFiles(tree.ignored, touched);
if (touchedIgnored.length) {
  stop(`the commits being pushed touch untracked planning file(s) in the working tree (${listFiles(touchedIgnored)}): commit or move them first.`);
}
if (skipChecks) {
  line('OK', 'checks', 'skipped (PUSH_SKIP_CHECKS=1)');
} else {
  const code = codeFiles(touched);
  // The sibling scripts, found by this file's own location; WF_REPO_ROOT makes them check the same repo.
  const node = (script, scriptArgs) =>
    spawnSync(process.execPath, [path.join(HERE, script), ...scriptArgs], {
      cwd: repoRoot,
      env: { ...process.env, WF_REPO_ROOT: repoRoot },
      stdio: ['ignore', 'inherit', 'inherit'],
    });
  const checkName = code.length ? './wf check' : 'plan check';
  line('OK', 'checks', code.length
    ? `${ahead} commit(s) touch ${code.length} non-Markdown file(s) outside docs/ (e.g. ${code[0]}): running ./wf check`
    : `${ahead} commit(s) touch only docs/ and Markdown: running the plan check against ${ORIGIN_TRUNK}`);
  const checked = code.length ? node('check.mjs', ['--no-cache']) : node('check-plans.mjs', ['--baseline', ORIGIN_TRUNK]);
  if (checked.status !== 0) stop(`${checkName} failed (see above); nothing was pushed.`);
  line('OK', 'checks', `${checkName} passed`);
}

// The checks can take minutes: decide the window again with the time as it is now.
decision = decide();
if (decision.action === 'refuse') stop(`${decision.reason} (a run window began while the checks ran)`);

// ---- 7. push ----

const pushArgs = ['push', ...(dryRun ? ['--dry-run'] : []), REMOTE, `refs/heads/${branch}:refs/heads/${branch}`];
const pushed = await remoteGit(repoRoot, pushArgs, PUSH_TIMEOUT_MS);
const pushOutput = `${pushed.stdout}${pushed.stderr}`.trim();
if (pushed.timedOut) stop(`git push gave no answer after ${PUSH_TIMEOUT_MS / 1000}s (probably a hidden login prompt).`);
if (!pushed.ok) {
  stop(`git push failed: ${pushOutput.split('\n').pop() || 'no output'}. If ${remoteRef} moved meanwhile, run ./wf push again.`);
}
if (pushOutput) console.log(pushOutput);
console.log(`${dryRun ? 'Dry run OK: would push' : 'Pushed'} ${ahead} commit(s) on ${branch} to ${REMOTE} via ${pushed.via}.`);
