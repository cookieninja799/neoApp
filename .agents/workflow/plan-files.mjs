// The plan files the plan check (plan-check.ts) reads, keyed by their path under the plans folder (PLANS_DIR): each
// plan's spec.md, HANDOFF.md, RUNS.md and issues/*.md, plus QUEUE.md and findings/INBOX.md, and the paths (not the
// contents: each has empty text) of the files under each plan's runtime-checks folder. Three
// sources: the working tree (`./wf check-plans`), a git ref (the `--baseline` of `./wf check` and `push`) and the index
// (the pre-commit hook, so it judges what is being committed).

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { ORIGIN_TRUNK, PLANS_DIR } from './settings.mjs';

/** The files the module reads, relative to the plans folder; it ignores any other path. */
const PLAN_FILE = /^(?:QUEUE\.md|findings\/INBOX\.md|[^/]+\/(?:spec\.md|HANDOFF\.md|RUNS\.md|issues\/[^/]+\.md))$/;
/** Files under a plan's runtime-checks folder: listed by path only (empty text), as the evidence a Runtime check box names. */
const EVIDENCE_FILE = /^[^/]+\/runtime-checks\/.+/;

/** Default per-child timeout for git calls Overridable via PLAN_FILES_GIT_TIMEOUT_MS. */
export const DEFAULT_GIT_TIMEOUT_MS = 30_000;

export function parseTimeoutMs(raw, fallbackMs) {
  if (raw === undefined || raw === '') return fallbackMs;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : fallbackMs;
}

export function formatSeconds(ms) {
  return `${Number((ms / 1000).toFixed(2))} s`;
}

function git(repoRoot, args, input, opts) {
  const timeout = opts?.timeoutMs ?? parseTimeoutMs(process.env.PLAN_FILES_GIT_TIMEOUT_MS, DEFAULT_GIT_TIMEOUT_MS);
  // No-input calls get stdin 'ignore' (/dev/null); cat-file --batch feeds an in-memory buffer and closes the pipe.
  const stdio = input === undefined ? ['ignore', 'pipe', 'pipe'] : ['pipe', 'pipe', 'pipe'];
  try {
    return execFileSync('git', args, { cwd: repoRoot, input, stdio, timeout, maxBuffer: 256 * 1024 * 1024 });
  } catch (err) {
    if (err && typeof err === 'object' && err.code === 'ETIMEDOUT') {
      const subcommand = args[0] ? ` ${args[0]}` : '';
      throw Object.assign(new Error(`plan-files: git${subcommand} timed out after ${formatSeconds(timeout)}`), {
        code: 'ETIMEDOUT',
      });
    }
    throw err;
  }
}

export function workingTreeFiles(repoRoot) {
  const plansDir = path.join(repoRoot, ...PLANS_DIR.split('/'));
  const files = {};
  if (!fs.existsSync(plansDir)) return files;
  const queue =path.join(plansDir, 'QUEUE.md');
  if (fs.existsSync(queue)) files['QUEUE.md'] = fs.readFileSync(queue, 'utf8');
  const inbox = path.join(plansDir, 'findings', 'INBOX.md');
  if (fs.existsSync(inbox)) files['findings/INBOX.md'] = fs.readFileSync(inbox, 'utf8');
  for (const plan of fs.readdirSync(plansDir, { withFileTypes: true })) {
    if (!plan.isDirectory()) continue;
    const spec = path.join(plansDir, plan.name, 'spec.md');
    if (fs.existsSync(spec)) files[`${plan.name}/spec.md`] = fs.readFileSync(spec, 'utf8');
    const handoff = path.join(plansDir, plan.name, 'HANDOFF.md');
    if (fs.existsSync(handoff)) files[`${plan.name}/HANDOFF.md`] = fs.readFileSync(handoff, 'utf8');
    const runs = path.join(plansDir, plan.name, 'RUNS.md');
    if (fs.existsSync(runs)) files[`${plan.name}/RUNS.md`] = fs.readFileSync(runs, 'utf8');
    const evidence = path.join(plansDir, plan.name, 'runtime-checks');
    if (fs.existsSync(evidence)) {
      for (const entry of fs.readdirSync(evidence, { recursive: true, withFileTypes: true })) {
        if (!entry.isFile()) continue;
        const rel = path.relative(plansDir, path.join(entry.parentPath, entry.name)).split(path.sep).join('/');
        files[rel] = '';
      }
    }
    const issues = path.join(plansDir, plan.name, 'issues');
    if (!fs.existsSync(issues)) continue;
    for (const name of fs.readdirSync(issues)) {
      if (name.endsWith('.md')) files[`${plan.name}/issues/${name}`] = fs.readFileSync(path.join(issues, name), 'utf8');
    }
  }
  return files;
}

/**
 * Reads the plan files among `listed` (NUL-separated paths from the repo root) with one `git cat-file --batch`, each as
 * `<prefix><PLANS_DIR>/<path>` (`<ref>:` for a commit, `:` for the index).
 */
function readListed(repoRoot, listed, prefix, opts) {
  // -z listings: NUL-separated and unquoted, so a path with unusual characters isn't C-quoted into a name cat-file can't find.
  const all = listed.split('\0').map((p) => p.slice(PLANS_DIR.length + 1));
  const paths = all.filter((p) => PLAN_FILE.test(p));
  const out = git(repoRoot, ['cat-file', '--batch'], paths.map((p) => `${prefix}${PLANS_DIR}/${p}\n`).join(''), opts);
  // Each object is `<sha> blob <size>\n<contents>\n`, in the order asked.
  const files = {};
  let at = 0;
  for (const p of paths) {
    const headerEnd = out.indexOf(0x0a, at);
    const size = Number(out.subarray(at, headerEnd).toString('utf8').split(' ')[2]);
    files[p] = out.subarray(headerEnd + 1, headerEnd + 1 + size).toString('utf8');
    at = headerEnd + 1 + size + 1;
  }
  for (const p of all) if (EVIDENCE_FILE.test(p)) files[p] = '';
  return files;
}

/** The plan files as they are at `ref`, or undefined when the ref doesn't exist. */
export function filesAt(repoRoot, ref, opts) {
  try {
    git(repoRoot, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`], undefined, opts);
  } catch (err) {
    if (err && typeof err === 'object' && err.code === 'ETIMEDOUT') throw err;
    return undefined;
  }
  return readListed(
    repoRoot,
    git(repoRoot, ['ls-tree', '-r', '-z', '--name-only', ref, '--', PLANS_DIR], undefined, opts).toString('utf8'),
    `${ref}:`,
    opts,
  );
}

/**
 * The branches origin has as last fetched (`refs/remotes/origin/*` without the prefix, `HEAD` left out), for the plan
 * check's gone-branch finding. Never fetches. Undefined when git can't list them or there are none
 * (nothing fetched yet), so the caller skips that check rather than flag every branch.
 */
export function originBranches(repoRoot, opts) {
  let out;
  try {
    out = git(repoRoot, ['for-each-ref', '--format=%(refname)', 'refs/remotes/origin'], undefined, opts).toString('utf8');
  } catch (err) {
    if (err && typeof err === 'object' && err.code === 'ETIMEDOUT') throw err;
    return undefined;
  }
  const branches = new Set(
    out
      .split('\n')
      .filter(Boolean)
      .map((ref) => ref.slice('refs/remotes/origin/'.length))
      .filter((name) => name !== 'HEAD'),
  );
  return branches.size === 0 ? undefined : branches;
}

/**
 * The commits on the remote trunk as last fetched (full hashes), for the plan check's done-commit-not-on-trunk
 * finding. Never fetches. Undefined when the remote trunk hasn't been fetched, so the caller skips that check.
 */
export function trunkCommits(repoRoot, opts) {
  let out;
  try {
    out = git(repoRoot, ['rev-list', `${ORIGIN_TRUNK}^{commit}`, '--'], undefined, opts).toString('utf8');
  } catch (err) {
    if (err && typeof err === 'object' && err.code === 'ETIMEDOUT') throw err;
    return undefined;
  }
  return new Set(out.split('\n').filter(Boolean));
}

/** The plan files as they are in the index (GIT_INDEX_FILE when git sets it for `commit -a` or `commit <paths>`). */
export function stagedFiles(repoRoot, opts) {
  return readListed(
    repoRoot,
    git(repoRoot, ['ls-files', '-z', '--cached', '--', PLANS_DIR], undefined, opts).toString('utf8'),
    ':',
    opts,
  );
}
