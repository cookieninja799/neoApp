#!/usr/bin/env node
// `./wf land <branch>`: land a branch on the trunk, the one way to do it instead of a hand-rolled
// checkout/rebase/merge/push. Run it from the checkout where the trunk is checked out. In order:
//   1. refuse on a dirty tree, a rebase in progress, or a checkout not on the trunk (land-decision.ts, startRefusal);
//   2. fetch the remote (git-remote.mjs, the same credentials as `push`);
//   3. refuse inside a run window, as `push` does (windowDecision in push-decision.ts, shared);
//   4. pick the branch to land (the local one, else <remote>/<branch>), and refuse when <remote>/<branch> has work the
//      local one lacks, when the local trunk has unpushed commits, when a commit to land names another author, or when
//      the branch builds a ticket (its name `<plan>-NN`, or a commit to land `<Plan> NN:` unless every file it lists
//      is under docs/) whose Status on the branch is not done; a branch already on the remote trunk is a no-op;
//   5. rebase it onto the remote trunk on a throwaway local branch `land/<branch>`; the branch and <remote>/<branch>
//      are never moved. A conflict stops with the files and the commands to resume (`./wf land <branch> --continue`)
//      or abandon, except one confined to a spec's ticket-table Status cells, which takes each row's status from its
//      ticket;
//   6. run `./wf check` on the result; on a failure, go back to the trunk unchanged and stop;
//   7. decide the window again (the check takes minutes), fetch again and start over if the remote trunk moved,
//      fast-forward the trunk (--ff-only), push the trunk only, never with force (a failed push moves the trunk
//      back), and delete the throwaway branch.
// It never calls `./wf push`: the trunk is fast-forwarded, never rebased, so the stale-copy trap can't happen.
// Each step prints one line; the last line says what happened. Exit 0 when landed (or nothing to land), 1 when refused
// or failed, 2 on a bad argument.
//
// Flags: --continue resumes a land a conflict stopped, from its throwaway branch. --dry-run says each step it would take
// and changes nothing (it fetches). --force-window lifts only the run-window refusal, as in `push`.
//
// Test hooks (env vars, for tests only): LAND_REPO_ROOT points at a fixture checkout instead of this repo;
// LAND_SKIP_WINDOW=1 skips the run-window check. Either is refused unless the repo root is inside os.tmpdir().

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { authorRefusal } from './author-check.mjs';
import { fetchRemote, remoteGit } from './git-remote.mjs';
import {
  conflictStop,
  isSpecPath,
  planLand,
  resolveSpecTableConflict,
  startRefusal,
  tempBranch,
  ticketFileFor,
  ticketNotDoneRefusal,
  ticketRefs,
} from './land-decision.ts';
import { ticketStatus } from './plan-check.ts';
import { LAST_RUNS_COMMIT_ARGS, formatTime, listFiles, parseRemoteOnly, windowDecision } from './push-decision.ts';
import { readTree } from './push-tree.ts';
import { repoRoot as defaultRepoRoot } from './repo-root.mjs';
import { ORIGIN_TRUNK, PLANS_DIR, REMOTE, TRUNK } from './settings.mjs';
import { isInsideTmpdir } from './test-hooks.mjs';

const FLAGS = ['--continue', '--dry-run', '--force-window'];
const FETCH_TIMEOUT_MS = 20000;
const PUSH_TIMEOUT_MS = 60000;
const MAX_AUTO_RESOLVES = 50;
const HERE = path.dirname(fileURLToPath(import.meta.url));

// A leading `--` (the habit of passing flags after a double dash) is dropped.
const args = process.argv.slice(2).filter((a) => a !== '--');
const targets = args.filter((a) => !a.startsWith('--'));
const unknown = args.filter((a) => a.startsWith('--') && !FLAGS.includes(a));
if (unknown.length || targets.length !== 1) {
  console.error(
    `land: ${unknown.length ? `unknown argument ${unknown.join(' ')}` : 'name one branch'} (usage: ./wf land <branch> ` +
      `[--continue] [--dry-run] [--force-window]; flags: ${FLAGS.join(', ')})`,
  );
  process.exit(2);
}
const target = targets[0];
const continuing = args.includes('--continue');
const dryRun = args.includes('--dry-run');
const forceWindow = args.includes('--force-window');
const temp = tempBranch(target);

const TEST_HOOK_VARS = ['LAND_REPO_ROOT', 'LAND_SKIP_WINDOW'];
const activeTestHooks = TEST_HOOK_VARS.filter((name) => Boolean(process.env[name]));
const skipWindow = process.env.LAND_SKIP_WINDOW === '1';
const repoRoot = process.env.LAND_REPO_ROOT ? path.resolve(process.env.LAND_REPO_ROOT) : defaultRepoRoot();

/** Runs git in the repo; `GIT_EDITOR=true` so a `rebase --continue` here never opens an editor. */
function git(gitArgs) {
  const r = spawnSync('git', gitArgs, {
    cwd: repoRoot,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, GIT_EDITOR: 'true' },
  });
  return { ok: r.status === 0, out: (r.stdout ?? '').trim(), err: (r.stderr ?? '').trim() };
}

const line = (level, name, detail) => console.log(`${level.padEnd(4)}  ${name}: ${detail}`);

function stop(reason) {
  console.log(`Land refused: ${reason}`);
  process.exit(1);
}

/** Runs a git command that must succeed, or stops naming it. */
function must(gitArgs, what) {
  const r = git(gitArgs);
  if (!r.ok) stop(`${what} failed: ${r.err || r.out || `git ${gitArgs.join(' ')}`}`);
  return r.out;
}

/**
 * Back to the trunk with the throwaway branch deleted, after a stop that moved nothing. Returns what to add to the
 * stop message when that failed, so the user isn't left on land/<branch> without a word.
 */
function dropTemp({ checkout = true } = {}) {
  const back = checkout ? git(['checkout', '-q', TRUNK]) : { ok: true };
  const dropped = back.ok ? git(['branch', '-D', temp]) : { ok: false, err: '' };
  if (back.ok && dropped.ok) return '';
  const why = (back.ok ? dropped.err : back.err) || 'git gave no reason';
  return ` Cleaning up failed (${why}): run ${checkout ? `git checkout ${TRUNK} && ` : ''}git branch -D ${temp} yourself.`;
}

const refExists = (ref) => git(['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]).ok;

/**
 * The file names in a plan's issues folder as it is at `ref`, or undefined when git confirms the folder is not there.
 * Stops on any other answer (a git failure, an empty listing of a folder git says exists), so a lookup that went wrong
 * never passes for "no ticket".
 */
function issuesOnBranch(ref, issues) {
  const cantCheck = `the Status of the ticket ${target} builds can't be checked`;
  const type = git(['cat-file', '-t', `${ref}:${issues}`]);
  if (!type.ok) {
    if (/does not exist in|exists on disk, but not in/.test(type.err)) return undefined;
    stop(`reading ${issues} on ${ref} failed (${type.err || type.out || 'git gave no reason'}): ${cantCheck}.`);
  }
  if (type.out !== 'tree') stop(`${issues} on ${ref} is a ${type.out || 'nothing'}, not a folder: ${cantCheck}.`);
  const listed = git(['ls-tree', '--name-only', `${ref}:${issues}`]);
  const names = nonEmptyLines(listed.out);
  if (!listed.ok || names.length === 0) {
    stop(`listing ${issues} on ${ref} failed (${listed.err || 'git listed nothing in a folder it has'}): ${cantCheck}.`);
  }
  return names;
}
const isAncestor = (a, b) => git(['merge-base', '--is-ancestor', a, b]).ok;
const nonEmptyLines = (text) => text.split('\n').filter(Boolean);

if (activeTestHooks.length && !isInsideTmpdir(repoRoot)) {
  stop(`test hook env var(s) (${activeTestHooks.join(', ')}) are only allowed when the repo root is inside ${os.tmpdir()} (got ${repoRoot}).`);
}

// ---- 1. checkout ----

const current = git(['branch', '--show-current']).out || undefined;
const gitDir = must(['rev-parse', '--absolute-git-dir'], 'finding the git directory');
const rebasing = ['rebase-merge', 'rebase-apply'].some((d) => fs.existsSync(path.join(gitDir, d)));
let tree;
try {
  tree = readTree(repoRoot);
} catch (e) {
  stop(`couldn't read the working tree: ${e.message}`);
}
const refusedAtStart = startRefusal({ target, current, blocking: listFiles(tree.blocking), rebasing, continuing });
if (refusedAtStart) stop(refusedAtStart.reason);
line('OK', 'checkout', `on ${current}, clean${continuing ? ': continuing the stopped land' : ''}`);

// ---- 2. fetch ----

const fetched = await fetchRemote(repoRoot, REMOTE, FETCH_TIMEOUT_MS);
line(fetched.ok ? 'OK' : 'FAIL', `fetch ${REMOTE}`, fetched.detail);
if (!fetched.ok) stop('the fetch failed, so the remote state is unknown.');

// ---- 3. run window ----

/** The run-window decision now; stops on a refusal. `again` marks the second look, after the check. */
function checkWindow(again = false) {
  if (skipWindow) {
    if (!again) line('OK', 'run window', 'skipped (LAND_SKIP_WINDOW=1)');
    return;
  }
  const runsCommit = git(LAST_RUNS_COMMIT_ARGS).out;
  const lastRunsCommit = runsCommit ? new Date(runsCommit) : undefined;
  const decision = windowDecision({ now: new Date(), lastRunsCommit, forceWindow });
  if (decision.action === 'refuse') {
    line('FAIL', 'run window', `refused (next safe: ${formatTime(decision.nextSafe)})`);
    if (again) {
      // Nothing was moved yet: the trunk and the remote are as they were.
      const cleanup = dropTemp();
      stop(`${decision.reason} (a run window began while the check ran; nothing was landed)${cleanup}`);
    }
    stop(decision.reason);
  }
  for (const w of decision.warnings) line('WARN', 'run window', w);
  if (!again && !decision.warnings.length) {
    line('OK', 'run window', `clear (last RUNS.md commit on ${ORIGIN_TRUNK}: ${lastRunsCommit ? formatTime(lastRunsCommit) : 'none'})`);
  }
}
checkWindow();

// ---- 4. what to land ----

/** Commits on the local trunk that the remote trunk lacks, as `hash subject`. */
const trunkAhead = () => nonEmptyLines(must(['log', '--format=%h %s', `${ORIGIN_TRUNK}..${TRUNK}`], `comparing ${TRUNK} with ${ORIGIN_TRUNK}`));

if (!continuing) {
  const hasLocal = refExists(`refs/heads/${target}`);
  const remoteRef = `${REMOTE}/${target}`;
  const hasRemote = refExists(`refs/remotes/${remoteRef}`);
  let remoteOnly = [];
  if (hasLocal && hasRemote) {
    // As push does: the remote copy's commits the local branch lacks, by patch and against the remote trunk.
    const cherry = must(['cherry', '-v', target, remoteRef], `comparing ${target} with ${remoteRef}`);
    const offTrunk = nonEmptyLines(must(['rev-list', remoteRef, '--not', target, ORIGIN_TRUNK], `listing ${remoteRef}`));
    remoteOnly = parseRemoteOnly(cherry, offTrunk);
  }
  const source = hasLocal ? target : remoteRef;
  const exists = hasLocal || hasRemote;
  const toLandLines = exists
    ? nonEmptyLines(must(['cherry', ORIGIN_TRUNK, source], `comparing ${source} with ${ORIGIN_TRUNK}`)).filter((r) => r.startsWith('+'))
    : [];
  const commits = toLandLines.map((row) => {
    const hash = row.slice(1).trim().split(/\s+/)[0];
    const [author, ...subject] = must(['log', '-1', '--format=%an <%ae>%n%s', hash], `reading the author of ${hash}`).split('\n');
    // -z: paths as they are, NUL-separated, so git does not quote a non-ASCII one (`"docs/caf\303\251.md"`).
    const listed = must(['diff-tree', '-z', '--no-commit-id', '--name-only', '-r', '--root', hash], `listing the files of ${hash}`);
    const files = listed.split('\0').filter(Boolean);
    return { author, subject: subject.join('\n'), files };
  });
  const authors = commits.map((c) => c.author);
  const plan = planLand({
    target,
    hasLocal,
    hasRemote,
    remoteOnly,
    trunkAhead: trunkAhead(),
    toLand: toLandLines.length,
    onOriginTrunk: exists && isAncestor(ORIGIN_TRUNK, source),
    authors,
  });
  if (plan.action === 'refuse') stop(plan.reason);
  if (plan.action === 'nothing') {
    console.log(`Nothing to land: ${plan.reason}`);
    process.exit(0);
  }
  line('OK', 'branch', `${plan.source}: ${plan.toLand} commit(s) to land${plan.rebase ? `, behind ${ORIGIN_TRUNK}` : ''}`);

  // The tickets the branch builds, read as they are on the branch. A ticket is skipped only when git confirms its plan's
  // issues folder, or its file in that folder, is not on the branch; any other git answer stops the land.
  const tickets = ticketRefs(target, commits).flatMap((ref) => {
    const issues = `${PLANS_DIR}/${ref.plan}/issues`;
    const names = issuesOnBranch(plan.source, issues);
    const file = names === undefined ? undefined : ticketFileFor(ref.number, names);
    if (file === undefined) {
      line('OK', 'ticket', `${target} names ${ref.plan} ${ref.number}, and ${issues}/${ref.number}-*.md is not on ${plan.source}: no ticket to check`);
      return [];
    }
    const ticketPath = `${issues}/${file}`;
    return [{ path: ticketPath, text: must(['show', `${plan.source}:${ticketPath}`], `reading ${ticketPath}`) }];
  });
  const notDone = ticketNotDoneRefusal(target, tickets);
  if (notDone) {
    line('FAIL', 'ticket', 'not done');
    stop(notDone.reason);
  }
  if (tickets.length) line('OK', 'ticket', `${tickets.map((t) => t.path).join(', ')}: done`);

  if (dryRun) {
    const steps = [
      `would create ${temp} at ${plan.source}`,
      plan.rebase ? `would rebase ${temp} onto ${ORIGIN_TRUNK} (stopping on a conflict)` : `would not rebase: ${plan.source} is on ${ORIGIN_TRUNK} already`,
      `would run ./wf check on ${temp}`,
      `would fast-forward ${TRUNK} to ${temp}`,
      `would push ${TRUNK} only, without force`,
      `would delete ${temp}`,
    ];
    for (const s of steps) line('OK', 'dry run', s);
    console.log(`Dry run OK: would land ${plan.toLand} commit(s) of ${plan.source} on ${TRUNK}. Nothing was changed.`);
    process.exit(0);
  }

  must(['checkout', '-q', '-B', temp, plan.source], `creating ${temp}`);
  line('OK', 'branch', `${temp} created at ${plan.source}`);
} else {
  const ahead = trunkAhead();
  if (ahead.length) stop(`the local ${TRUNK} has ${ahead.length} commit(s) ${ORIGIN_TRUNK} lacks: push them with ./wf push first.`);
  const author = authorRefusal(nonEmptyLines(must(['log', '--format=%an <%ae>', `${ORIGIN_TRUNK}..HEAD`], 'reading authors')));
  if (author) stop(author);
  if (dryRun) {
    line('OK', 'dry run', `would rebase ${temp} onto ${ORIGIN_TRUNK} if it moved, run ./wf check, fast-forward ${TRUNK}, push it and delete ${temp}`);
    console.log('Dry run OK: nothing was changed.');
    process.exit(0);
  }
}

// ---- 5. rebase ----

/** Resolves the spec-table Status conflicts git stopped on, if that is all they are; false when anything else conflicts. */
function resolveTableConflicts() {
  const files = nonEmptyLines(git(['diff', '--name-only', '--diff-filter=U']).out);
  if (!files.length || !files.every(isSpecPath)) return { resolved: false, files };
  for (const file of files) {
    const full = path.join(repoRoot, file);
    const planDir = path.dirname(full);
    const statusOf = (ticket) => {
      try { return ticketStatus(fs.readFileSync(path.join(planDir, ticket), 'utf8')); } catch { return undefined; }
    };
    const text = resolveSpecTableConflict(fs.readFileSync(full, 'utf8'), statusOf);
    if (text === undefined) return { resolved: false, files };
    fs.writeFileSync(full, text);
    must(['add', file], `staging ${file}`);
  }
  line('OK', 'rebase', `resolved ${files.join(', ')}: only ticket-table Status cells conflicted; each row took its ticket's status`);
  return { resolved: true, files };
}

if (isAncestor(ORIGIN_TRUNK, 'HEAD')) {
  line('OK', 'rebase', `${temp} is on ${ORIGIN_TRUNK} already`);
} else {
  let r = git(['rebase', ORIGIN_TRUNK]);
  for (let i = 0; !r.ok && i < MAX_AUTO_RESOLVES; i++) {
    const { resolved, files } = resolveTableConflicts();
    if (!resolved) {
      line('FAIL', 'rebase', `onto ${ORIGIN_TRUNK} stopped${files.length ? ' on a conflict' : ''}`);
      if (!files.length) console.log(r.err || r.out);
      stop(conflictStop(target, files));
    }
    r = git(['rebase', '--continue']);
  }
  if (!r.ok) stop(conflictStop(target, nonEmptyLines(git(['diff', '--name-only', '--diff-filter=U']).out)));
  line('OK', 'rebase', `${temp} onto ${ORIGIN_TRUNK}`);
}

// ---- 6. check ----

line('OK', 'check', `running ./wf check on ${temp}`);
// The sibling script, found by this file's own location; WF_REPO_ROOT makes it check the same repo.
const checked = spawnSync(process.execPath, [path.join(HERE, 'check.mjs'), '--no-cache'], {
  cwd: repoRoot,
  env: { ...process.env, WF_REPO_ROOT: repoRoot },
  stdio: ['ignore', 'inherit', 'inherit'],
});
if (checked.status !== 0) {
  const cleanup = dropTemp();
  stop(`./wf check failed on ${target} rebased onto ${ORIGIN_TRUNK} (see above): nothing was landed or pushed, ${TRUNK} is as it was. Fix it on ${target}, then run ./wf land ${target} again.${cleanup}`);
}
line('OK', 'check', './wf check passed');

// ---- 7. fast-forward, push, clean up ----

checkWindow(true);
// The remote trunk may have moved while the check ran: then the checked result isn't what the trunk would become.
// Look again before the trunk moves, and start over rather than push unchecked commits.
const refetched = await fetchRemote(repoRoot, REMOTE, FETCH_TIMEOUT_MS);
if (!refetched.ok) stop(`the fetch after the check failed (${refetched.detail}), so the remote state is unknown; nothing was landed.${dropTemp()}`);
if (!isAncestor(ORIGIN_TRUNK, temp)) {
  line('FAIL', `fetch ${REMOTE}`, `${ORIGIN_TRUNK} moved while the check ran`);
  stop(`${ORIGIN_TRUNK} moved while the check ran, so the checked result is out of date: nothing was landed. Run ./wf land ${target} again.${dropTemp()}`);
}
line('OK', `fetch ${REMOTE}`, `${ORIGIN_TRUNK} unchanged since the rebase`);

must(['checkout', '-q', TRUNK], `switching to ${TRUNK}`);
const before = must(['rev-parse', 'HEAD'], `reading ${TRUNK}`);
const ff = git(['merge', '--ff-only', '-q', temp]);
if (!ff.ok) stop(`${TRUNK} can't fast-forward to ${temp}: ${ff.err}. ${temp} is kept; delete it with git branch -D ${temp}.`);
line('OK', 'fast-forward', `${TRUNK} to ${must(['rev-parse', '--short', 'HEAD'], 'reading HEAD')}`);

const pushed = await remoteGit(repoRoot, ['push', REMOTE, `refs/heads/${TRUNK}:refs/heads/${TRUNK}`], PUSH_TIMEOUT_MS);
const pushOutput = `${pushed.stdout}${pushed.stderr}`.trim();
if (!pushed.ok) {
  // Undo this run's own fast-forward, so the trunk never holds landed commits the remote lacks (and that no check saw
  // on whatever the remote trunk now is). The branch still has them.
  const reset = git(['reset', '-q', '--keep', before]);
  const cleanup = dropTemp({ checkout: false });
  stop(
    `${pushed.timedOut ? `git push gave no answer after ${PUSH_TIMEOUT_MS / 1000}s` : `git push failed: ${pushOutput.split('\n').pop() || 'no output'}`}. ` +
      (reset.ok
        ? `${TRUNK} is back where it was; run ./wf land ${target} again (if the push did go through, ./wf pull brings ${TRUNK} up to date).`
        : `Moving ${TRUNK} back failed (${reset.err}): it holds the landed commits; git reset --keep ${before.slice(0, 7)} undoes that.`) +
      cleanup,
  );
}
if (pushOutput) console.log(pushOutput);
const cleanup = dropTemp({ checkout: false });
console.log(`Landed ${target} on ${TRUNK} and pushed ${TRUNK} to ${REMOTE} via ${pushed.via}. ${target} and ${REMOTE}/${target} are untouched.${cleanup}`);
