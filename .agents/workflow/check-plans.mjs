#!/usr/bin/env node
// `./wf check-plans`: runs the plan check (plan-check.ts) over the plans folder. Prints one line per finding,
// then `Plans OK` or `Plans: N findings`, and exits 1 on any finding. Reads each plan's spec.md, HANDOFF.md, RUNS.md
// and issues/*.md plus QUEUE.md and findings/INBOX.md, and the origin/* branch names; the module decides what they
// mean.
//
// `--baseline <ref>` (what `./wf check` passes, with the trunk on origin): also runs the check over the plans as they are
// at <ref> and fails only on findings that are new against it. Findings already at <ref> are printed with
// "already on <ref>:" and don't fail. The ref is read as last fetched;
// nothing here fetches. If the ref doesn't exist, every finding counts as new.
//
// The gone-branch finding compares notes against the origin/* branches as last fetched; both the
// working tree and the baseline are checked against the same list, so a note on <ref> that went stale is "already on".
// The done-commit-not-on-trunk finding compares each done ticket's landed-as sha with the commits on the remote trunk
// as last fetched, the same way.

import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { checkPlans, splitByBaseline } from './plan-check.ts';
import { filesAt, formatSeconds, originBranches, parseTimeoutMs, trunkCommits, workingTreeFiles } from './plan-files.mjs';
import { ORIGIN_TRUNK, REPO_ROOT } from './settings.mjs';

const DEFAULT_WATCHDOG_MS = 60_000;
const selfPath = fileURLToPath(import.meta.url);
const repoRoot = REPO_ROOT;

const print = (f, prefix = '') => console.log(`${prefix}${f.plan} ${f.ticket} ${f.kind}: ${f.message}`);
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const baselineArg = process.argv.indexOf('--baseline');
const baselineRef = baselineArg < 0 ? undefined : process.argv[baselineArg + 1];
if (baselineArg >= 0 && !baselineRef) {
  console.error(`check-plans: --baseline needs a ref, e.g. --baseline ${ORIGIN_TRUNK}`);
  process.exit(2);
}

// Overall watchdog: run the actual check in a child with stdin 'ignore' and a hard spawnSync timeout so
// synchronous fs/checkPlans/git work on either the plain path or --baseline path cannot outlive the watchdog.
if (process.env.CHECK_PLANS_WORKER !== '1') {
  const watchdogMs = parseTimeoutMs(process.env.CHECK_PLANS_TIMEOUT_MS, DEFAULT_WATCHDOG_MS);
  const res = spawnSync(
    process.execPath,
    [selfPath, ...process.argv.slice(2)],
    {
      env: { ...process.env, CHECK_PLANS_WORKER: '1' },
      stdio: ['ignore', 'inherit', 'inherit'],
      timeout: watchdogMs,
    },
  );
  if (res.error) {
    if (res.error.code === 'ETIMEDOUT') {
      console.error(`check-plans timed out after ${formatSeconds(watchdogMs)}`);
    } else {
      console.error(`check-plans: ${res.error.message}`);
    }
    process.exit(1);
  }
  process.exit(res.status ?? (res.signal ? 1 : 0));
}

let checkOptions;
try {
  checkOptions = { originBranches: originBranches(repoRoot), trunkCommits: trunkCommits(repoRoot) };
} catch (err) {
  // A git timeout: say so and fail, as for the baseline below.
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}
if (!checkOptions.originBranches) console.log('no origin/* branches found (fetch first?): gone-branch not checked');
if (!checkOptions.trunkCommits) console.log(`${ORIGIN_TRUNK} not found (fetch first?): done-commit-not-on-trunk not checked`);
const findings = checkPlans(workingTreeFiles(repoRoot), checkOptions);

if (baselineRef === undefined) {
  for (const f of findings) print(f);
  console.log(findings.length === 0 ? 'Plans OK' : `Plans: ${count(findings.length, 'finding')}`);
  process.exitCode = findings.length === 0 ? 0 : 1;
} else {
  let baselineFiles;
  try {
    baselineFiles = filesAt(repoRoot, baselineRef);
  } catch (err) {
    if (err && typeof err === 'object' && err.code === 'ETIMEDOUT') {
      console.error(err.message);
      process.exit(1);
    }
    throw err;
  }
  if (!baselineFiles) console.log(`${baselineRef} not found (fetch it?): every finding counts as new`);
  const { fresh, old } = splitByBaseline(findings, baselineFiles ? checkPlans(baselineFiles, checkOptions) : []);
  for (const f of fresh) print(f);
  for (const f of old) print(f, `already on ${baselineRef}: `);
  const oldPart = old.length > 0 ? `, ${old.length} already on ${baselineRef}` : '';
  console.log(fresh.length === 0 ? `Plans OK${oldPart}` : `Plans: ${count(fresh.length, 'new finding')}${oldPart}`);
  process.exitCode = fresh.length === 0 ? 0 : 1;
}
