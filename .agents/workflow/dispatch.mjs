#!/usr/bin/env node
// `./wf dispatch <role> <name> <brief-file> [--cwd <dir> | --worktree <branch>] [--row <n> | --model <slug>] [--lane <A|B|...>] [--workspace <id|label>] [--force]`
// `./wf dispatch --resume <name> <role> <brief-file> [--row <n> | --model <slug>]`
// `./wf dispatch --check <name>`
//
// Starts a labeled, correctly staffed agent (Grok Build, Antigravity, ...) in a sibling Herdr pane with a prompt that points
// at the role's card and the brief, checks for the harness's trust dialog before prompting, sends it without --wait, and
// confirms it landed. A newly started agy pane showing "esc to dismiss" gets Esc first, then the prompt.
// An Antigravity (agy) row starts with `--mode auto --settings`, the checked-in profile
// .agents/agy-settings.json with `~/` resolved to this machine's home (written to the git common dir), and dispatch
// answers agy's trust dialog only in a worktree it made this run. A pane on an out-of-quota screen comes back as `limit`.
// `--check <name>` reads a running agent's pane and prints that same `limit` JSON (exit 1), or `status: 'clear'`
// (exit 0) when it is not on a quota screen. A lookup or read failure exits 2.
// Starts agents one at a time: a trust slot in the git common dir (shared by all worktrees) makes a second
// dispatch wait for the first pane's trust to settle, then refuse (`busy`) naming that pane. A pane stuck on
// "Trusting workspace…" comes back as `trust_stuck`. A builder with `--lane A` gets its pane in the tab
// 'Lane A builders' of this pane's workspace (made if missing). A coordinator goes in the workspace's first tab that is
// not a lane, wherever dispatch runs from. A builder without --lane, and any other role, splits right of this pane.
// Never closes panes or answers approval cards. Prints JSON to stdout.
// Each role's harness and model come from the Assignment (docs/agents/assignment.json, context `local`), and the
// trust timeouts from its section for this machine (the machine key is the host's name; ASSIGNMENT_MACHINE
// overrides). A machine with no section there gets the defaults and a WARN line.
// A row with `pausedUntil` is paused before that local date: the default skips it and --row/--model refuses it (exit 2).
// A review of a build from the row's own provider (--builder-provider) is refused unless the row is marked
// sameProviderWhenOthersPaused and every other provider's row of the role is paused or out of usage.
// `--dry-run` picks and checks the row, prints it as JSON (status dry-run) and starts nothing.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { assignmentPath, dispatchRoleRows, loadAssignment, machineSettings } from './assignment.ts';
import { decideBalance, parseHerdrPanes } from './balance-core.ts';
import {
  decideCapacity,
  parseActiveAgentCount,
  readSystemCapacitySnapshot,
  resolveCapacityThresholds,
} from './capacity-check.ts';
import {
  AGY_SETTINGS_FILE,
  WORKTREE_DEPS_SCRIPT,
  agySettingsForCwd,
  checkAgentQuota,
  quotaCheckExit,
  createFileTrustSlotStore,
  dispatch,
  dispatchHelp,
  parseDispatchArgs,
  resolveAgySettings,
  selectRoleRow,
} from './dispatch-core.ts';
import { repoRoot as findRepoRoot } from './repo-root.mjs';
import { BALANCE, machineKey, PLANS_DIR } from './settings.mjs';

// A row's pausedUntil and outOfUsageUntil are read against now: a date in this machine's local time zone, a date-time
// with an offset as that instant.
const today = new Date();

let parsed;
try {
  parsed = parseDispatchArgs(process.argv.slice(2));
} catch (error) {
  console.error(`dispatch: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(2);
}

if (parsed.help) {
  // The help also lists the Assignment's rows with the paused ones marked; without a readable Assignment, the flags alone.
  let listing;
  try {
    listing = { roles: dispatchRoleRows(loadAssignment(assignmentPath(findRepoRoot()))), today };
  } catch (error) {
    console.error(`dispatch: the row listing is left out: ${error instanceof Error ? error.message : String(error)}`);
  }
  console.log(dispatchHelp(listing));
  process.exit(0);
}

if (parsed.check) {
  try {
    const result = await checkAgentQuota(parsed.check, runner);
    console.log(JSON.stringify(result, null, 2));
    if (result.paneTail?.length) {
      console.error(`dispatch: ${result.status}: pane ${result.paneId} shows now:`);
      for (const line of result.paneTail) console.error(`  | ${line}`);
    }
    process.exit(quotaCheckExit(result.status));
  } catch (error) {
    console.error(`dispatch: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(2);
  }
}

const briefFile = path.resolve(parsed.briefFile);
if (!fs.existsSync(briefFile)) {
  console.error(`dispatch: brief file not found: ${briefFile}`);
  process.exit(2);
}

const repoRoot = findRepoRoot();

let assignment;
let roles;
let selectedRole;
let machineDispatch;
let machineCapacity;
try {
  assignment = loadAssignment(assignmentPath(repoRoot));
  roles = dispatchRoleRows(assignment);
  selectedRole = selectRoleRow(parsed.role, roles[parsed.role], parsed, {
    today,
    builderProvider: parsed.builderProvider,
  });
  const machine = process.env.ASSIGNMENT_MACHINE || machineKey(os.hostname());
  const settings = machineSettings(assignment, machine);
  if (!settings) {
    console.error(
      `dispatch: WARN: no entry for machine "${machine}" in the Assignment, so the default dispatch and capacity settings apply. Add it under machines in docs/agents/assignment.json.`,
    );
  }
  machineDispatch = settings?.dispatch ?? {};
  machineCapacity = resolveCapacityThresholds(settings?.capacity);
} catch (error) {
  console.error(`dispatch: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(2);
}

function gitCommonDir() {
  const result = spawnSync('git', ['rev-parse', '--git-common-dir'], { cwd: repoRoot, encoding: 'utf8' });
  if (result.status !== 0 || !result.stdout.trim()) {
    console.error(`dispatch: cannot find the git common dir: ${(result.stderr || '').trim()}`);
    process.exit(1);
  }
  return path.resolve(repoRoot, result.stdout.trim());
}

const commonDir = gitCommonDir();
const slot = createFileTrustSlotStore(path.join(commonDir, 'dispatch-trust-slot.json'));

// agy matches only absolute paths in permission rules, so the checked-in profile's `~/` is resolved per machine.
// In a linked worktree (a `.git` file), the profile also gets allow rules for that worktree's git data (`agySettingsFor`),
// written beside it per worktree so two dispatches do not overwrite each other.
let agySettingsPath;
let agySettingsFor;
if (selectedRole.kind === 'agy' && !parsed.resume && !parsed.dryRun) {
  try {
    const profile = fs.readFileSync(path.join(repoRoot, AGY_SETTINGS_FILE), 'utf8');
    const resolved = resolveAgySettings(profile, os.homedir());
    agySettingsPath = path.join(commonDir, 'dispatch-agy-settings.json');
    fs.writeFileSync(agySettingsPath, resolved);
    agySettingsFor = (cwd) => {
      const found = agySettingsForCwd(resolved, cwd, commonDir);
      if (!found) return agySettingsPath;
      const file = path.join(commonDir, `dispatch-agy-settings-${found.name}.json`);
      fs.writeFileSync(file, found.settings);
      return file;
    };
  } catch (error) {
    console.error(`dispatch: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(2);
  }
}

function runner(command, args, options) {
  const result = spawnSync(command, args, {
    cwd: options?.cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return {
    ok: result.status === 0 && !result.error,
    stdout: result.stdout ?? '',
    stderr: result.error ? result.error.message : (result.stderr ?? ''),
  };
}

try {
  const result = await dispatch(
    {
      ...parsed,
      briefFile,
      ...(parsed.cwd ? { cwd: path.resolve(parsed.cwd) } : {}),
    },
    {
      repoRoot,
      roles,
      runner,
      depsCommand: { command: 'node', args: [WORKTREE_DEPS_SCRIPT] },
      ...(process.env.HERDR_PANE_ID ? { callerPaneId: process.env.HERDR_PANE_ID } : {}),
      readBrief: (file) => fs.readFileSync(file, 'utf8'),
      readSplit: (feature) => {
        const file = path.join(repoRoot, PLANS_DIR, feature, 'split.md');
        return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : undefined;
      },
      slot,
      ...(agySettingsPath ? { agySettingsPath, agySettingsFor } : {}),
      ...(machineDispatch.trustSlotWaitMs !== undefined ? { slotWaitMs: machineDispatch.trustSlotWaitMs } : {}),
      ...(machineDispatch.trustingTimeoutMs !== undefined ? { trustingTimeoutMs: machineDispatch.trustingTimeoutMs } : {}),
      capacityThresholds: machineCapacity,
      readCapacitySnapshot: () => {
        const listRes = runner('herdr', ['agent', 'list']);
        const activeAgents = listRes.ok ? parseActiveAgentCount(listRes.stdout) : 0;
        return readSystemCapacitySnapshot({ activeAgents });
      },
      decideCapacity,
      readBalanceAgents: (workspaceId) => {
        const listRes = runner('herdr', ['pane', 'list', '--workspace', workspaceId]);
        if (!listRes.ok) {
          console.error(
            `dispatch: WARN: could not list panes in workspace ${workspaceId} for balance check (${(listRes.stderr || listRes.stdout || 'unknown error').trim()}); skipping balance refusal`,
          );
          return [];
        }
        return parseHerdrPanes(listRes.stdout, { workspaceId, loadWeights: assignment.loadWeights });
      },
      balanceRoleRows: assignment.contexts.local,
      balanceLoadWeights: assignment.loadWeights,
      balanceThresholds: BALANCE,
      decideBalance,
      today,
      log: (message) => console.error(message),
    },
  );
  console.log(JSON.stringify(result, null, 2));
  if (result.paneTail?.length) {
    console.error(`dispatch: ${result.status}: pane ${result.paneId} shows now:`);
    for (const line of result.paneTail) console.error(`  | ${line}`);
  }
  process.exit(result.status === 'prompted' || result.status === 'trust' || result.status === 'dry-run' ? 0 : 1);
} catch (error) {
  console.error(`dispatch: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
