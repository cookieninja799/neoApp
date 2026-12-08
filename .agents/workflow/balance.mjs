#!/usr/bin/env node
// `./wf balance [--json] [--workspace <id|label>] [--help]`
// Read-only view of running agent load per provider in this repo's Herdr workspace, and whether the
// next start of each role should steer to a lighter provider.

import { spawnSync } from 'node:child_process';
import path from 'node:path';

import { assignmentPath, loadAssignment } from './assignment.ts';
import {
  computeBalance,
  formatBalanceReport,
  parseHerdrPanes,
  resolveBalanceThresholds,
  roleBalanceGuidance,
} from './balance-core.ts';
import { repoRoot as findRepoRoot } from './repo-root.mjs';
import { BALANCE, WORKSPACE_LABEL } from './settings.mjs';

const USAGE = 'Usage: ./wf balance [--json] [--workspace <id|label>] [--help]';

let asJson = false;
let workspaceFlag;
const argv = process.argv.slice(2);

for (let i = 0; i < argv.length; i++) {
  const arg = argv[i];
  if (arg === '--help' || arg === '-h') {
    console.log(
      [
        USAGE,
        '',
        'Read-only report of running agent panes in this repo\'s Herdr workspace, weighted by model.',
        '  --json                  Print structured JSON.',
        '  --workspace <id|label>  Check this Herdr workspace instead of auto-resolving.',
        '  --help                  Print this and exit 0.',
      ].join('\n'),
    );
    process.exit(0);
  } else if (arg === '--json') {
    asJson = true;
  } else if (arg === '--workspace') {
    const value = argv[++i];
    if (!value || value.startsWith('--')) {
      console.error('balance: --workspace requires a workspace id or label');
      process.exit(2);
    }
    workspaceFlag = value;
  } else {
    console.error(`balance: unknown argument "${arg}". ${USAGE}`);
    process.exit(2);
  }
}

function runHerdr(args) {
  const res = spawnSync('herdr', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  return {
    ok: res.status === 0 && !res.error,
    stdout: res.stdout ?? '',
    stderr: res.error ? res.error.message : (res.stderr ?? ''),
  };
}

function parseList(stdout, key) {
  const data = JSON.parse(stdout);
  const result = data.result ?? data;
  if (!Array.isArray(result[key])) throw new Error(`unexpected herdr ${key} payload`);
  return result[key];
}

function cwdUnderRepo(cwd, repoRoot) {
  const root = path.resolve(repoRoot);
  const dir = path.resolve(cwd);
  return dir === root || dir.startsWith(root + path.sep);
}

function resolveWorkspaceId(repoRoot) {
  if (!workspaceFlag && process.env.HERDR_PANE_ID) {
    const paneRes = runHerdr(['pane', 'get', process.env.HERDR_PANE_ID]);
    if (paneRes.ok) {
      try {
        const wsId = JSON.parse(paneRes.stdout)?.result?.pane?.workspace_id;
        if (typeof wsId === 'string' && wsId.length > 0) return wsId;
      } catch {
        // fall through
      }
    }
  }

  const wsRes = runHerdr(['workspace', 'list']);
  if (!wsRes.ok) {
    throw new Error(`herdr workspace list failed: ${(wsRes.stderr || wsRes.stdout || 'unknown error').trim()}`);
  }
  const workspaces = parseList(wsRes.stdout, 'workspaces')
    .filter((w) => typeof w.workspace_id === 'string' && w.workspace_id.length > 0)
    .map((w) => ({ id: w.workspace_id, label: typeof w.label === 'string' ? w.label : '' }));

  if (workspaceFlag) {
    const matches = workspaces.filter((w) => w.id === workspaceFlag || w.label === workspaceFlag);
    if (matches.length !== 1) {
      throw new Error(`--workspace "${workspaceFlag}" matched ${matches.length} workspaces`);
    }
    return matches[0].id;
  }

  const labeled = workspaces.filter((w) => w.label === WORKSPACE_LABEL);
  if (labeled.length === 1) return labeled[0].id;
  if (labeled.length > 1) {
    throw new Error(`${labeled.length} Herdr workspaces are labeled "${WORKSPACE_LABEL}"; pass --workspace <id>`);
  }

  const byCwd = [];
  for (const ws of workspaces) {
    const panesRes = runHerdr(['pane', 'list', '--workspace', ws.id]);
    if (!panesRes.ok) continue;
    const panes = parseList(panesRes.stdout, 'panes');
    if (panes.some((p) => typeof p.cwd === 'string' && cwdUnderRepo(p.cwd, repoRoot))) byCwd.push(ws);
  }
  if (byCwd.length === 1) return byCwd[0].id;
  throw new Error(
    `could not resolve one Herdr workspace for ${repoRoot} (label "${WORKSPACE_LABEL}"); pass --workspace <id|label>`,
  );
}

try {
  const repoRoot = findRepoRoot();
  const assignment = loadAssignment(assignmentPath(repoRoot));
  const workspaceId = resolveWorkspaceId(repoRoot);
  const panesRes = runHerdr(['pane', 'list', '--workspace', workspaceId]);
  if (!panesRes.ok) {
    throw new Error(`herdr pane list failed: ${(panesRes.stderr || panesRes.stdout || 'unknown error').trim()}`);
  }
  const agents = parseHerdrPanes(panesRes.stdout, {
    workspaceId,
    loadWeights: assignment.loadWeights,
  });
  const thresholds = resolveBalanceThresholds(BALANCE);
  const localRoles = assignment.contexts.local ?? {};
  const summary = computeBalance(agents);
  const guidance = roleBalanceGuidance(agents, {
    roles: localRoles,
    loadWeights: assignment.loadWeights,
    thresholds,
  });

  if (asJson) {
    console.log(
      JSON.stringify(
        {
          workspaceId,
          thresholds,
          ...summary,
          nextStart: guidance,
          knownGaps: [
            'headless reviewers and harness subagents are not panes and are not counted',
            'panes on other machines are not counted',
            'load is agents weighted by model, not tokens',
          ],
        },
        null,
        2,
      ),
    );
  } else {
    console.log(
      formatBalanceReport(agents, {
        roles: localRoles,
        loadWeights: assignment.loadWeights,
        thresholds,
      }),
    );
  }
} catch (error) {
  console.error(`balance: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
