#!/usr/bin/env node
// `./wf plan-next`: prints the routine's next ticket and the RUNS.md skip lines (dated in the run schedule's time
// zone) and writes the one mechanical table fix. The decision is plan-next.ts. This command reads the plans folder and
// asks git which branches are merged; it does not commit.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { checkPlans } from './plan-check.ts';
import { doneOnBranch, formatPlanNext, planNext } from './plan-next.ts';
import { filesAt, workingTreeFiles } from './plan-files.mjs';
import { ORIGIN_TRUNK, PLANS_DIR, REPO_ROOT } from './settings.mjs';

const GIT_TIMEOUT_MS = 30_000;
const repoRoot = REPO_ROOT;

function git(args) {
  return spawnSync('git', args, {
    cwd: repoRoot,
    encoding: 'utf8',
    timeout: GIT_TIMEOUT_MS,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

const files = workingTreeFiles(repoRoot);
const merged = [];
for (const item of doneOnBranch(files)) {
  if (item.branches.some((branch) => git(['merge-base', '--is-ancestor', branch, ORIGIN_TRUNK]).status === 0)) {
    merged.push(item.key);
  }
}

let baselineFindings = [];
try {
  const baseline = filesAt(repoRoot, ORIGIN_TRUNK);
  if (baseline) baselineFindings = checkPlans(baseline);
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}

const result = planNext({
  files,
  merged,
  baselineFindings,
  now: new Date(),
});

const plansDir = path.join(repoRoot, ...PLANS_DIR.split('/'));
for (const [rel, text] of Object.entries(result.files)) {
  if (!rel.endsWith('/spec.md') || text === files[rel]) continue;
  fs.writeFileSync(path.join(plansDir, rel), text);
}

process.stdout.write(formatPlanNext(result));
