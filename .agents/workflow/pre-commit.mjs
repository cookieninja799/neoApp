#!/usr/bin/env node
// The pre-commit hook's checks, started by .githooks/pre-commit (or `./wf pre-commit`). Runs the agent files check
// always (any finding refuses the commit, read from the working tree). Runs the plan check always, over the plan
// files as staged: a finding refuses the commit only when its plan's spec or a ticket of it is staged, and findings
// in other plans print as warnings. The repo steps marked `preCommit` in config.json (`check.steps`) run only when
// something outside docs/ is staged (pre-commit-steps.ts decides both). Runs every step even when one fails,
// prints how long each took and one last line, and exits 1 to refuse the commit. An author other than the user
// refuses the commit, and the message names the amend; with no `author` in config.json that guardrail is off.
//
// The repo steps read the working tree, as `./wf check` does: a file staged in part is checked as it is on disk.

import { spawnSync } from 'node:child_process';

import { checkAgentFiles } from './agent-files-check.ts';
import { ALLOWED_FILE, readAgentFiles, readAllowed } from './agent-files.mjs';
import { authorRefusal } from './author-check.mjs';
import { checkPlans } from './plan-check.ts';
import { stagedFiles } from './plan-files.mjs';
import { parseNameStatus, preCommitSteps, splitByStagedPlans } from './pre-commit-steps.ts';
import { repoRoot as defaultRepoRoot } from './repo-root.mjs';
import { CHECK_STEPS, USER_AUTHOR } from './settings.mjs';

const repoRoot = defaultRepoRoot();
const started = Date.now();

// GIT_INDEX_FILE (set by git for `commit -a` and `commit <paths>`) is kept, so this lists what the commit will hold.
const diff = spawnSync('git', ['diff', '--cached', '--name-status', '--no-renames', '-z'], { cwd: repoRoot, encoding: 'utf8' });
if (diff.status !== 0) {
  console.error(`pre-commit: couldn't list the staged files: ${diff.error?.message ?? diff.stderr.trim()}`);
  process.exit(1);
}
const staged = parseNameStatus(diff.stdout);
const { steps } = preCommitSteps(staged, CHECK_STEPS);

const seconds = (ms) => `${(ms / 1000).toFixed(1)}s`;
const failed = [];

// ---- the plan check, in this process ----

const planStarted = Date.now();
let planFiles;
try {
  planFiles = stagedFiles(repoRoot);
} catch (err) {
  console.error(`pre-commit: couldn't read the staged plan files: ${err.message}`);
  process.exit(1);
}
const { refuse, warn } = splitByStagedPlans(checkPlans(planFiles), staged);
const print = (f, prefix) => console.log(`${prefix}${f.plan} ${f.ticket} ${f.kind}: ${f.message}`);
for (const f of refuse) print(f, '');
for (const f of warn) print(f, 'warning (plan not in this commit): ');
if (refuse.length) failed.push('plans');
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const planParts = [
  ...(refuse.length ? [plural(refuse.length, 'finding')] : []),
  ...(warn.length ? [`${plural(warn.length, 'warning')} in plans not in this commit`] : []),
  seconds(Date.now() - planStarted),
];
console.log(`pre-commit: plans ${refuse.length ? 'FAILED' : 'OK'} (${planParts.join(', ')})`);

// ---- the agent files check, in this process (the working tree; agent-files.mjs) ----

const agentsStarted = Date.now();
const allowed = readAllowed(repoRoot);
const agentFindings = allowed.errors.length
  ? allowed.errors.map((e) => `${ALLOWED_FILE}: ${e}`)
  : checkAgentFiles(readAgentFiles(repoRoot), allowed.entries).map((f) => `${f.kind} ${f.path}: ${f.message}`);
for (const line of agentFindings) console.log(line);
if (agentFindings.length) failed.push('agents');
const agentsTime = seconds(Date.now() - agentsStarted);
console.log(
  agentFindings.length
    ? `pre-commit: agents FAILED (${plural(agentFindings.length, 'finding')}, ${agentsTime}); ./wf check:agents shows them again`
    : `pre-commit: agents OK (${agentsTime})`,
);

// ---- the repo steps marked preCommit, each through the shell at the repo root ----

for (const step of steps) {
  const t = Date.now();
  console.log(`pre-commit: ${step.name}...`);
  const r = spawnSync(step.cmd, {
    cwd: repoRoot,
    shell: true,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: (step.timeoutMinutes ?? 30) * 60_000,
  });
  const ok = r.status === 0;
  if (!ok) {
    failed.push(step.name);
    process.stdout.write(`${r.stdout ?? ''}${r.stderr ?? ''}`);
  }
  console.log(`pre-commit: ${step.name} ${ok ? 'OK' : `FAILED${r.error ? `: ${r.error.message}` : ''}`} (${seconds(Date.now() - t)})`);
}

// ---- the author of the commit being made (it will be ahead of the remote until it is pushed) ----

if (USER_AUTHOR) {
  const ident = spawnSync('git', ['var', 'GIT_AUTHOR_IDENT'], { cwd: repoRoot, encoding: 'utf8' });
  const authorReason = authorRefusal([ident.status === 0 ? ident.stdout : '']);
  if (authorReason) {
    console.log(`pre-commit: ${authorReason}`);
    failed.push('author');
  }
} else {
  console.log('pre-commit: the author guardrail is off until `author` is set in .agents/workflow/config.json');
}

const what = staged.some((f) => !f.path.startsWith('docs/'))
  ? ['plans', 'agents', ...steps.map((s) => s.name)].join(', ')
  : 'plans and agents only (nothing outside docs/ staged)';
if (failed.length) {
  console.log(`pre-commit refused the commit: ${failed.join(', ')} failed (${seconds(Date.now() - started)}). Fix it and commit again; never skip it with --no-verify.`);
  process.exitCode = 1;
} else {
  console.log(`pre-commit OK: ${what} (${seconds(Date.now() - started)})`);
}
