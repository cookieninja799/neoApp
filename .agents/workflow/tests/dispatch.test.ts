import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, it, test, expect, jest, beforeEach, afterEach, beforeAll, afterAll } from './_jest.mjs';
import {
  WORKTREE_DEPS_SCRIPT,
  checkAgentQuota,
  classifySettledPane,
  isCheckArgs,
  quotaCheckExit,
  composeBrief,
  createFileTrustSlotStore,
  AGY_SETTINGS_FILE,
  addAgyAllowRules,
  agySettingsForCwd,
  agyWorktreeGitRules,
  readWorktreeGitDir,
  dispatch,
  harnessStartArgs,
  isEscToDismissBanner,
  isOpusOrStronger,
  isQuotaScreen,
  isTrustingWorkspace,
  isWorkspaceTrustDialog,
  laneTabLabel,
  laneTicket,
  matchesLaneTab,
  dispatchHelp,
  isHelpArgs,
  paneLabel,
  paneTail,
  parseDispatchArgs,
  resolveAgySettings,
  ROLE_NAMES,
  selectRoleRow,
  splitLanes,
  type CommandCall,
  type CommandRunner,
  type RoleConfig,
  type RunResult,
  type TrustSlotStore,
} from '../dispatch-core.ts';

// The workspace label dispatch looks for comes from the fixture config (WF_CONFIG), `herdr.workspace`.
const WORKSPACE = 'example-repo';
const FIXTURE_CONFIG = fileURLToPath(new URL('./fixtures/config.json', import.meta.url));

// Role staffing is a fixed set of rows here, so these tests don't depend on any repo's Assignment.
const FIXTURE_ROLES: Record<string, RoleConfig> = {
  builder: { kind: 'cursor', model: 'fixture-grok-medium' },
  'runtime-check': { kind: 'cursor', model: 'grok-fixture-medium' },
  'standards-review': { kind: 'claude', model: 'sonnet' },
  'spec-review': { kind: 'claude', model: 'sonnet' },
  researcher: { kind: 'claude', model: 'sonnet' },
  coordinator: { kind: 'claude', model: 'opus', rung: 'supervised' },
};
// Dispatch refuses cursor rows while `agent`/`cursor-agent` start Grok CLI, so orchestration
// tests use grok rows.
const ROLES: Record<string, RoleConfig> = {
  builder: { kind: 'grok', model: 'fixture-grok', effort: 'medium' },
  'runtime-check': { kind: 'grok', model: 'fixture-grok', effort: 'medium' },
};

describe('dispatch: role staffing and brief composition', () => {
  it('labels the pane with the role and the model of its row', () => {
    expect(paneLabel('billing-15', 'builder', FIXTURE_ROLES.builder.model)).toBe('billing-15: builder (fixture-grok-medium)');
    expect(paneLabel('bc', 'runtime-check', 'm')).toBe('bc: runtime-check (m)');
  });

  it('knows exactly the six roles of the Assignment that dispatch can start', () => {
    expect(ROLE_NAMES).toEqual(['builder', 'runtime-check', 'standards-review', 'spec-review', 'researcher', 'coordinator']);
    expect(Object.keys(FIXTURE_ROLES)).toEqual(ROLE_NAMES);
  });

  it('composes a brief that points at the role card and the brief file, and no rules of its own', () => {
    for (const role of ROLE_NAMES) {
      expect(composeBrief({ role, briefFile: '/tmp/brief-pa16.md' })).toBe(
        `Read your role card at docs/agents/roles/${role}.md and your brief at /tmp/brief-pa16.md, and follow both.`,
      );
    }
  });
});

describe('dispatch: argument parsing', () => {
  it('parses <role> <name> <brief-file> with optional flags', () => {
    expect(parseDispatchArgs(['builder', 'pa-16', 'brief.md'])).toEqual({
      role: 'builder',
      name: 'pa-16',
      briefFile: 'brief.md',
      resume: false,
    });

    expect(
      parseDispatchArgs([
        'runtime-check',
        'bcheck-1',
        '/tmp/brief.md',
        '--cwd',
        '/tmp/repo',
      ]),
    ).toEqual({
      role: 'runtime-check',
      name: 'bcheck-1',
      briefFile: '/tmp/brief.md',
      cwd: '/tmp/repo',
      resume: false,
    });

    expect(
      parseDispatchArgs(['builder', 'pa-16', 'brief.md', '--worktree', 'pa-16']),
    ).toEqual({
      role: 'builder',
      name: 'pa-16',
      briefFile: 'brief.md',
      worktree: 'pa-16',
      resume: false,
    });
  });

  it('parses --check <name> on its own and refuses it beside a start or a resume', () => {
    expect(isCheckArgs(parseDispatchArgs(['--check', 'g59-neon']))).toBe(true);
    expect(isCheckArgs(parseDispatchArgs(['builder', 'pa-16', 'brief.md']))).toBe(false);
    expect(parseDispatchArgs(['--check', 'g59-neon'])).toEqual({ check: 'g59-neon' });
    expect(() => parseDispatchArgs(['--check'])).toThrow(/--check requires/i);
    expect(() => parseDispatchArgs(['--check', 'g59-neon', 'builder', 'brief.md'])).toThrow(/--check/);
    expect(() => parseDispatchArgs(['--resume', 'g59-neon', 'builder', 'brief.md', '--check', 'g59-neon'])).toThrow(/--check/);
  });

  it('parses --resume <name> with either 2 or 3 positional arguments', () => {
    expect(parseDispatchArgs(['--resume', 'pa-16', 'builder', 'brief.md'])).toEqual({
      role: 'builder',
      name: 'pa-16',
      briefFile: 'brief.md',
      resume: true,
    });

    expect(
      parseDispatchArgs(['builder', 'pa-16', 'brief.md', '--resume', 'pa-16']),
    ).toEqual({
      role: 'builder',
      name: 'pa-16',
      briefFile: 'brief.md',
      resume: true,
    });
  });

  it('answers --help with the flag contract and does not parse a start', () => {
    expect(isHelpArgs(parseDispatchArgs(['--help']))).toBe(true);
    expect(parseDispatchArgs(['--help'])).toEqual({ help: true });
    expect(parseDispatchArgs(['builder', 'pa-16', 'brief.md', '--help'])).toEqual({ help: true });
    const help = dispatchHelp();
    expect(help).toContain('0-based');
    expect(help).toContain('--model');
    expect(help).toContain('--force');
    expect(help).toContain('capacity');
    expect(help).toContain('--check');
    expect(help).toContain('limit');
    expect(help).toContain('clear');
    expect(help).not.toContain('--headed');
    expect(help).toContain('./wf dispatch');
    expect(help).not.toMatch(/\bnpm\b/);
    for (const role of ROLE_NAMES) expect(help).toContain(role);
    expect(help).toContain(`labeled ${WORKSPACE}`);
    expect(() => parseDispatchArgs(['builder', 'pa-16', 'brief.md', '--headed'])).toThrow(/unknown flag/i);
    expect(help).toContain('--lane');
    expect(help).toContain('--workspace');
    expect(help).toContain('--resume');
    expect(help).toContain('--worktree');
    expect(help).toContain('trust');
    expect(help).toContain('busy');
    expect(help).toContain('paneTail');
  });

  it('rejects unknown roles, unknown flags, missing values, and conflicting options', () => {
    expect(() => parseDispatchArgs(['reviewer', 'r1', 'brief.md'])).toThrow(/unknown role/i);
    expect(() => parseDispatchArgs(['builder', 'pa-16', 'brief.md', '--bogus'])).toThrow(/unknown flag/i);
    expect(() => parseDispatchArgs(['builder', 'pa-16'])).toThrow(/usage/i);
    expect(() => parseDispatchArgs(['builder', 'pa-16', 'brief.md', '--cwd'])).toThrow(/--cwd requires/i);
    expect(() =>
      parseDispatchArgs(['builder', 'pa-16', 'brief.md', '--cwd', '/a', '--worktree', 'b']),
    ).toThrow(/cannot combine --cwd and --worktree/i);
    expect(() =>
      parseDispatchArgs(['builder', 'other', 'brief.md', '--resume', 'pa-16']),
    ).toThrow(/--resume/i);
  });

  it('parses --row <n> and --model <slug>, and rejects bad indices or combining them', () => {
    expect(parseDispatchArgs(['builder', 'as-16', 'brief.md', '--row', '1'])).toEqual({
      role: 'builder',
      name: 'as-16',
      briefFile: 'brief.md',
      row: 1,
      resume: false,
    });
    expect(parseDispatchArgs(['builder', 'as-16', 'brief.md', '--row', '0'])).toEqual({
      role: 'builder',
      name: 'as-16',
      briefFile: 'brief.md',
      row: 0,
      resume: false,
    });
    expect(parseDispatchArgs(['builder', 'as-16', 'brief.md', '--model', 'opus'])).toEqual({
      role: 'builder',
      name: 'as-16',
      briefFile: 'brief.md',
      model: 'opus',
      resume: false,
    });

    expect(() => parseDispatchArgs(['builder', 'as-16', 'brief.md', '--row'])).toThrow(/--row requires/i);
    expect(() => parseDispatchArgs(['builder', 'as-16', 'brief.md', '--row', '-1'])).toThrow(/--row/i);
    expect(() => parseDispatchArgs(['builder', 'as-16', 'brief.md', '--row', '1.5'])).toThrow(/--row/i);
    expect(() => parseDispatchArgs(['builder', 'as-16', 'brief.md', '--row', 'abc'])).toThrow(/--row/i);
    expect(() => parseDispatchArgs(['builder', 'as-16', 'brief.md', '--model'])).toThrow(/--model requires/i);
    expect(() =>
      parseDispatchArgs(['builder', 'as-16', 'brief.md', '--row', '1', '--model', 'opus']),
    ).toThrow(/cannot combine --row and --model/i);
  });
});

function createFakeRunner(
  handler: (call: CommandCall, index: number) => RunResult,
  options?: { workspaceList?: 'default' | 'handler' },
): { runner: CommandRunner; calls: CommandCall[] } {
  const calls: CommandCall[] = [];
  const workspaceList = options?.workspaceList ?? 'default';
  const runner: CommandRunner = (command, args, options) => {
    const call: CommandCall = { command, args, options };
    calls.push(call);
    // A dispatch with no caller pane resolves the one example-repo workspace before it places a pane.
    // Tests that script their own workspace list opt out with workspaceList: 'handler'.
    if (workspaceList === 'default' && command === 'herdr' && args[0] === 'workspace' && args[1] === 'list') {
      return {
        ok: true,
        stdout: JSON.stringify({ result: { workspaces: [{ workspace_id: 'w5', label: 'example-repo' }] } }),
        stderr: '',
      };
    }
    if (
      workspaceList === 'default' &&
      command === 'herdr' &&
      args[0] === 'pane' &&
      args[1] === 'list' &&
      args[2] === '--workspace' &&
      args[3] === 'w5'
    ) {
      return {
        ok: true,
        stdout: JSON.stringify({
          result: { panes: [{ pane_id: 'w5:p1', workspace_id: 'w5', cwd: '/work/example-repo', tab_id: 'w5:t1' }] },
        }),
        stderr: '',
      };
    }
    return handler(call, calls.length - 1);
  };
  return { runner, calls };
}

describe('dispatch: runner orchestration', () => {
  it('splits with --no-focus, labels from role table, starts grok with --model and --effort, prompts without --wait, and confirms via working + state_change_seq', async () => {
    let readCount = 0;
    let getCount = 0;
    const { runner, calls } = createFakeRunner(({ command, args }) => {
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'split') {
        return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: 'w5:p9' } } }), stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'agent' && args[1] === 'get') {
        getCount += 1;
        const seq = getCount === 1 ? 10 : 11;
        return {
          ok: true,
          stdout: JSON.stringify({ result: { agent: { name: 'bcheck-1', pane_id: 'w5:p9', state_change_seq: seq } } }),
          stderr: '',
        };
      }
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'read') {
        readCount += 1;
        const text = readCount === 1 ? GROK_READY_TEXT : `${GROK_READY_TEXT}\nRead your role card at docs/agents/roles/runtime-check.md and your brief at /tmp/brief-pa16.md, and follow both.`;
        return { ok: true, stdout: text, stderr: '' };
      }
      return { ok: true, stdout: JSON.stringify({ ok: true }), stderr: '' };
    });

    const result = await dispatch(
      {
        role: 'runtime-check',
        name: 'bcheck-1',
        briefFile: '/tmp/brief-pa16.md',
        cwd: '/work/example-repo',
        resume: false,
      },
      {
        roles: ROLES,
        repoRoot: '/work/example-repo',
        runner,
        delay: async () => {},
      },
    );

    expect(result).toEqual({
      status: 'prompted',
      paneId: 'w5:p9',
      agent: 'bcheck-1',
      role: 'runtime-check',
      model: 'fixture-grok',
      label: 'bcheck-1: runtime-check (fixture-grok)',
      cwd: '/work/example-repo',
      confirmed: true,
      working: true,
    });

    expect(calls.map((c) => [c.command, ...c.args.slice(0, 2)])).toEqual([
      ['herdr', 'workspace', 'list'],
      ['herdr', 'pane', 'list'],
      ['herdr', 'pane', 'split'],
      ['herdr', 'pane', 'rename'],
      ['herdr', 'agent', 'start'],
      ['herdr', 'pane', 'read'],
      ['herdr', 'agent', 'get'],
      ['herdr', 'agent', 'prompt'],
      ['herdr', 'agent', 'wait'],
      ['herdr', 'pane', 'read'],
      ['herdr', 'agent', 'get'],
    ]);

    expect(calls[8].args).toEqual([
      'agent',
      'wait',
      'bcheck-1',
      '--until',
      'working',
      '--timeout',
      '15000',
    ]);

    expect(calls[2].args).toEqual([
      'pane',
      'split',
      'w5:p1',
      '--direction',
      'right',
      '--cwd',
      '/work/example-repo',
      '--no-focus',
      '--env',
      'GIT_PAGER=cat',
      '--env',
      'CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION=false',
    ]);
    expect(calls[3].args).toEqual(['pane', 'rename', 'w5:p9', 'bcheck-1: runtime-check (fixture-grok)']);
    expect(calls[4].args).toEqual([
      'agent',
      'start',
      'bcheck-1',
      '--kind',
      'grok',
      '--pane',
      'w5:p9',
      '--',
      '--model',
      'fixture-grok',
      '--effort',
      'medium',
    ]);

    const promptArgs = calls[7].args;
    expect(promptArgs[0]).toBe('agent');
    expect(promptArgs[1]).toBe('prompt');
    expect(promptArgs[2]).toBe('bcheck-1');
    expect(promptArgs).not.toContain('--wait');
    expect(promptArgs).not.toContain('--timeout');
    expect(promptArgs[3]).toContain('/tmp/brief-pa16.md');
    expect(promptArgs[3]).toContain('docs/agents/roles/runtime-check.md');
  });

  it('with --worktree, creates the sibling worktree from the trunk, runs the worktree-deps step, and makes no symlink itself before starting the agent', async () => {
    let readCount = 0;
    let getCount = 0;
    const { runner, calls } = createFakeRunner(({ command, args }) => {
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'split') {
        return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: 'w5:p10' } } }), stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'agent' && args[1] === 'get') {
        getCount += 1;
        return {
          ok: true,
          stdout: JSON.stringify({ result: { agent: { pane_id: 'w5:p10', state_change_seq: getCount } } }),
          stderr: '',
        };
      }
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'read') {
        readCount += 1;
        return { ok: true, stdout: readCount === 1 ? 'Cursor ready > ' : 'Working on /tmp/brief-pa16.md', stderr: '' };
      }
      return { ok: true, stdout: JSON.stringify({ ok: true }), stderr: '' };
    });

    const result = await dispatch(
      {
        role: 'builder',
        name: 'builder-pa16',
        briefFile: '/tmp/brief-pa16.md',
        worktree: 'pa-16',
        resume: false,
      },
      {
        roles: ROLES,
        repoRoot: '/work/example-repo',
        runner,
        delay: async () => {},
      },
    );

    expect(result).toEqual({
      status: 'prompted',
      paneId: 'w5:p10',
      agent: 'builder-pa16',
      role: 'builder',
      model: 'fixture-grok',
      label: 'builder-pa16: builder (fixture-grok)',
      cwd: '/work/example-repo-pa-16',
      worktree: '/work/example-repo-pa-16',
      confirmed: true,
      working: true,
    });

    const worktreePath = '/work/example-repo-pa-16';
    expect(calls[0].command).toBe('herdr');
    expect(calls[0].args.slice(0, 2)).toEqual(['workspace', 'list']);
    expect(calls[1]).toEqual({
      command: 'git',
      args: ['worktree', 'add', worktreePath, '-b', 'pa-16', 'main'],
      options: { cwd: '/work/example-repo' },
    });
    // The kit's own worktree-deps.mjs, beside dispatch-core, installs dependencies and links the secrets files.
    expect(calls[2]).toEqual({
      command: 'node',
      args: [WORKTREE_DEPS_SCRIPT],
      options: { cwd: worktreePath },
    });
    expect(path.basename(WORKTREE_DEPS_SCRIPT)).toBe('worktree-deps.mjs');
    expect(path.isAbsolute(WORKTREE_DEPS_SCRIPT)).toBe(true);
    expect(calls.some((c) => c.command === 'ln')).toBe(false);
    expect(calls[4].command).toBe('herdr');
    expect(calls[4].args).toContain(worktreePath);
    expect(calls[6].command).toBe('herdr');
    expect(calls[6].args.slice(0, 2)).toEqual(['agent', 'start']);
  });

  it('runs the deps step the caller passes in place of the default', async () => {
    const { runner, calls } = createFakeRunner(({ command, args }) => {
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'split') {
        return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: 'w5:p10' } } }), stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'read') return { ok: true, stdout: 'ready', stderr: '' };
      return { ok: true, stdout: JSON.stringify({ ok: true }), stderr: '' };
    });
    await dispatch(
      { role: 'builder', name: 'b1', briefFile: '/tmp/brief-pa16.md', worktree: 'pa-16', resume: false },
      { roles: ROLES, repoRoot: '/work/example-repo', runner, delay: async () => {}, depsCommand: { command: 'deps-tool', args: ['--quick'] } },
    );
    expect(calls[2]).toEqual({ command: 'deps-tool', args: ['--quick'], options: { cwd: '/work/example-repo-pa-16' } });
  });

  it('returns trust and skips prompting when the pane shows a Workspace Trust dialog outside a fresh worktree', async () => {
    const { runner, calls } = createFakeRunner(({ command, args }) => {
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'split') {
        return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: 'w5:p11' } } }), stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'read') {
        return {
          ok: true,
          stdout: GROK_TRUST_DIALOG_TEXT,
          stderr: '',
        };
      }
      return { ok: true, stdout: JSON.stringify({ ok: true }), stderr: '' };
    });

    const result = await dispatch(
      {
        role: 'builder',
        name: 'builder-pa16',
        briefFile: '/tmp/brief-pa16.md',
        cwd: '/work/example-repo',
        resume: false,
      },
      {
        roles: ROLES,
        repoRoot: '/work/example-repo',
        runner,
        delay: async () => {},
      },
    );

    expect(result.status).toBe('trust');
    expect(result.paneId).toBe('w5:p11');
    expect(result.agent).toBe('builder-pa16');
    expect(result.message).toMatch(/--resume builder-pa16/);
    expect(calls.some((c) => c.command === 'herdr' && c.args[0] === 'agent' && c.args[1] === 'prompt')).toBe(false);
    expect(calls.some((c) => c.command === 'herdr' && c.args.includes('close'))).toBe(false);
    expect(calls.some((c) => c.command === 'herdr' && c.args.includes('send-keys'))).toBe(false);
  });

  it('with --resume, looks up the existing agent, skips split/start, and sends the brief once trust is cleared', async () => {
    let readCount = 0;
    let getCount = 0;
    const { runner, calls } = createFakeRunner(({ command, args }) => {
      if (command === 'herdr' && args[0] === 'agent' && args[1] === 'get') {
        getCount += 1;
        return {
          ok: true,
          stdout: JSON.stringify({
            result: { agent: { name: 'builder-pa16', pane_id: 'w5:p11', state_change_seq: getCount === 1 ? 5 : 6 } },
          }),
          stderr: '',
        };
      }
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'read') {
        readCount += 1;
        return {
          ok: true,
          stdout: readCount === 1 ? 'Cursor ready > ' : 'Cursor ready > Read your role card at docs/agents/roles/builder.md and your brief at /tmp/brief-pa16.md, and follow both.',
          stderr: '',
        };
      }
      return { ok: true, stdout: JSON.stringify({ ok: true }), stderr: '' };
    });

    const result = await dispatch(
      {
        role: 'builder',
        name: 'builder-pa16',
        briefFile: '/tmp/brief-pa16.md',
        resume: true,
      },
      {
        roles: ROLES,
        repoRoot: '/work/example-repo',
        runner,
        delay: async () => {},
      },
    );

    expect(result).toEqual({
      status: 'prompted',
      paneId: 'w5:p11',
      agent: 'builder-pa16',
      role: 'builder',
      model: 'fixture-grok',
      label: 'builder-pa16: builder (fixture-grok)',
      confirmed: true,
      working: true,
    });

    expect(calls.map((c) => [c.command, ...c.args.slice(0, 2)])).toEqual([
      ['herdr', 'agent', 'get'],
      ['herdr', 'pane', 'read'],
      ['herdr', 'agent', 'prompt'],
      ['herdr', 'agent', 'wait'],
      ['herdr', 'pane', 'read'],
      ['herdr', 'agent', 'get'],
    ]);
    expect(calls[2].args).not.toContain('--wait');
    expect(calls[3].args).toEqual([
      'agent',
      'wait',
      'builder-pa16',
      '--until',
      'working',
      '--timeout',
      '15000',
    ]);
  });

  it('with --resume, still returns trust and skips prompting if the trust dialog is still up', async () => {
    const { runner, calls } = createFakeRunner(({ command, args }) => {
      if (command === 'herdr' && args[0] === 'agent' && args[1] === 'get') {
        return {
          ok: true,
          stdout: JSON.stringify({ result: { pane_id: 'w5:p11', state_change_seq: 2 } }),
          stderr: '',
        };
      }
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'read') {
        return { ok: true, stdout: 'Workspace Trust\n[a] Trust this workspace', stderr: '' };
      }
      return { ok: true, stdout: JSON.stringify({ ok: true }), stderr: '' };
    });

    const result = await dispatch(
      {
        role: 'builder',
        name: 'builder-pa16',
        briefFile: '/tmp/brief-pa16.md',
        resume: true,
      },
      {
        roles: ROLES,
        repoRoot: '/work/example-repo',
        runner,
        delay: async () => {},
      },
    );

    expect(result.status).toBe('trust');
    expect(calls.some((c) => c.command === 'herdr' && c.args[1] === 'prompt')).toBe(false);
  });

  it('confirms prompted on fast working->idle race when wait times out but state_change_seq advanced', async () => {
    let getCount = 0;
    const { runner } = createFakeRunner(({ command, args }) => {
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'split') {
        return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: 'w5:p15' } } }), stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'agent' && args[1] === 'get') {
        getCount += 1;
        return {
          ok: true,
          stdout: JSON.stringify({
            result: { agent: { pane_id: 'w5:p15', agent_status: getCount === 1 ? 'idle' : 'done', state_change_seq: getCount === 1 ? 10 : 12 } },
          }),
          stderr: '',
        };
      }
      if (command === 'herdr' && args[0] === 'agent' && args[1] === 'wait') {
        return {
          ok: false,
          stdout: '',
          stderr: JSON.stringify({ error: { code: 'timeout', message: 'timed out waiting for working' } }),
        };
      }
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'read') {
        return { ok: true, stdout: 'Done.', stderr: '' };
      }
      return { ok: true, stdout: JSON.stringify({ ok: true }), stderr: '' };
    });

    const result = await dispatch(
      {
        role: 'builder',
        name: 'fast-agent',
        briefFile: '/tmp/brief-pa16.md',
        resume: false,
      },
      {
        roles: ROLES,
        repoRoot: '/work/example-repo',
        runner,
        delay: async () => {},
      },
    );

    expect(result.status).toBe('prompted');
    expect(result.confirmed).toBe(true);
    expect(result.working).toBe(false);
  });

  it('returns unconfirmed on timeout when state_change_seq did not advance, without closing panes', async () => {
    const { runner, calls } = createFakeRunner(({ command, args }) => {
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'split') {
        return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: 'w5:p12' } } }), stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'agent' && args[1] === 'get') {
        return {
          ok: true,
          stdout: JSON.stringify({ result: { agent: { pane_id: 'w5:p12', state_change_seq: 10 } } }),
          stderr: '',
        };
      }
      if (command === 'herdr' && args[0] === 'agent' && args[1] === 'wait') {
        return {
          ok: false,
          stdout: '',
          stderr: JSON.stringify({ error: { code: 'timeout', message: 'timed out waiting for working' } }),
        };
      }
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'read') {
        return { ok: true, stdout: 'Cursor ready > ', stderr: '' };
      }
      return { ok: true, stdout: JSON.stringify({ ok: true }), stderr: '' };
    });

    const result = await dispatch(
      {
        role: 'builder',
        name: 'builder-pa16',
        briefFile: '/tmp/brief-pa16.md',
        resume: false,
      },
      {
        roles: ROLES,
        repoRoot: '/work/example-repo',
        runner,
        delay: async () => {},
      },
    );

    expect(result.status).toBe('unconfirmed');
    expect(result.confirmed).toBe(false);
    expect(result.working).toBe(false);
    expect(calls.some((c) => c.command === 'herdr' && c.args.includes('close'))).toBe(false);
  });

  it('returns unconfirmed when --resume hits an already-working agent whose state_change_seq does not advance', async () => {
    const { runner } = createFakeRunner(({ command, args }) => {
      if (command === 'herdr' && args[0] === 'agent' && args[1] === 'get') {
        return {
          ok: true,
          stdout: JSON.stringify({ result: { agent: { pane_id: 'w5:p16', agent_status: 'working', state_change_seq: 20 } } }),
          stderr: '',
        };
      }
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'read') {
        return { ok: true, stdout: 'Already working...', stderr: '' };
      }
      return { ok: true, stdout: JSON.stringify({ ok: true }), stderr: '' };
    });

    const result = await dispatch(
      {
        role: 'builder',
        name: 'busy-agent',
        briefFile: '/tmp/brief-pa16.md',
        resume: true,
      },
      {
        roles: ROLES,
        repoRoot: '/work/example-repo',
        runner,
        delay: async () => {},
      },
    );

    expect(result.status).toBe('unconfirmed');
    expect(result.confirmed).toBe(false);
    expect(result.working).toBe(true);
  });

  it('distinguishes agent_not_found from timeout on herdr agent wait', async () => {
    const { runner } = createFakeRunner(({ command, args }) => {
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'split') {
        return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: 'w5:p17' } } }), stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'agent' && args[1] === 'get') {
        return {
          ok: true,
          stdout: JSON.stringify({ result: { agent: { pane_id: 'w5:p17', state_change_seq: 1 } } }),
          stderr: '',
        };
      }
      if (command === 'herdr' && args[0] === 'agent' && args[1] === 'wait') {
        return {
          ok: false,
          stdout: JSON.stringify({ error: { code: 'agent_not_found', message: 'no such agent' } }),
          stderr: '',
        };
      }
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'read') {
        return { ok: true, stdout: 'Cursor ready > ', stderr: '' };
      }
      return { ok: true, stdout: JSON.stringify({ ok: true }), stderr: '' };
    });

    const result = await dispatch(
      {
        role: 'builder',
        name: 'vanished-agent',
        briefFile: '/tmp/brief-pa16.md',
        resume: false,
      },
      {
        roles: ROLES,
        repoRoot: '/work/example-repo',
        runner,
        delay: async () => {},
      },
    );

    expect(result.status).toBe('agent_not_found');
    expect(result.confirmed).toBe(false);
    expect(result.working).toBe(false);
  });

  it('stops before starting the agent when worktree creation fails, and makes no symlink itself on success', async () => {
    const failing = createFakeRunner(({ command }) => {
      if (command === 'git') {
        return { ok: false, stdout: '', stderr: "fatal: a branch named 'pa-16' already exists" };
      }
      return { ok: true, stdout: '', stderr: '' };
    });

    await expect(
      dispatch(
        {
          role: 'builder',
          name: 'builder-pa16',
          briefFile: '/tmp/brief-pa16.md',
          worktree: 'pa-16',
          resume: false,
        },
        {
          roles: ROLES,
          repoRoot: '/work/example-repo',
          runner: failing.runner,
          delay: async () => {},
        },
      ),
    ).rejects.toThrow(/already exists/);
    expect(failing.calls.map((c) => c.command)).toEqual(['herdr', 'git']);

    let readCount = 0;
    let getCount = 0;
    const noEnv = createFakeRunner(({ command, args }) => {
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'split') {
        return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: 'w5:p13' } } }), stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'agent' && args[1] === 'get') {
        getCount += 1;
        return {
          ok: true,
          stdout: JSON.stringify({ result: { agent: { pane_id: 'w5:p13', state_change_seq: getCount } } }),
          stderr: '',
        };
      }
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'read') {
        readCount += 1;
        return { ok: true, stdout: readCount === 1 ? 'ready' : 'working', stderr: '' };
      }
      return { ok: true, stdout: JSON.stringify({ ok: true }), stderr: '' };
    });

    const result = await dispatch(
      {
        role: 'builder',
        name: 'builder-pa16',
        briefFile: '/tmp/brief-pa16.md',
        worktree: 'pa-16',
        resume: false,
      },
      {
        roles: ROLES,
        repoRoot: '/work/example-repo',
        runner: noEnv.runner,
        delay: async () => {},
      },
    );

    expect(result.status).toBe('prompted');
    expect(noEnv.calls.some((c) => c.command === 'ln')).toBe(false);
  });

  it('waits briefly before reading the pane after start and treats a late trust dialog as trust, not confirmed', async () => {
    const events: string[] = [];
    let readCount = 0;
    let getCount = 0;
    const { runner } = createFakeRunner(({ command, args }) => {
      events.push(`${command}:${args.slice(0, 2).join(':')}`);
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'split') {
        return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: 'w5:p14' } } }), stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'agent' && args[1] === 'get') {
        getCount += 1;
        return {
          ok: true,
          stdout: JSON.stringify({ result: { agent: { pane_id: 'w5:p14', state_change_seq: getCount } } }),
          stderr: '',
        };
      }
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'read') {
        readCount += 1;
        const text =
          readCount === 1
            ? ''
            : 'Do you trust the contents of this directory?\n[a] Trust this workspace';
        return { ok: true, stdout: text, stderr: '' };
      }
      return { ok: true, stdout: JSON.stringify({ ok: true }), stderr: '' };
    });

    const result = await dispatch(
      {
        role: 'builder',
        name: 'builder-pa16',
        briefFile: '/tmp/brief-pa16.md',
        resume: false,
      },
      {
        roles: ROLES,
        repoRoot: '/work/example-repo',
        runner,
        delay: async (ms) => {
          events.push(`delay:${ms}`);
        },
        trustSettleMs: 500,
      },
    );

    expect(result.status).toBe('trust');
    expect(events.indexOf('delay:500')).toBeGreaterThan(events.indexOf('herdr:agent:start'));
    expect(events.indexOf('delay:500')).toBeLessThan(events.indexOf('herdr:pane:read'));
  });
});

// Fake pane text. The live Cursor wording is not checked yet: "Trusting workspace…" is the
// spinner Cursor showed on 2026-11-27 after the dialog was answered.
const TRUST_DIALOG_TEXT = 'Do you trust the contents of this directory?\n[a] Trust this workspace  [q] Quit';
const TRUSTING_TEXT = 'Cursor Agent\n\n  ⠋ Trusting workspace…\n';
const READY_TEXT = 'Cursor ready > ';

function createMemorySlotStore(): TrustSlotStore & { peek: () => string | null } {
  let content: string | null = null;
  return {
    tryCreate(next) {
      if (content !== null) return false;
      content = next;
      return true;
    },
    read: () => content,
    write(next) {
      content = next;
    },
    removeIf(expected) {
      if (content === expected) content = null;
    },
    peek: () => content,
  };
}

/** A runner for one or more Cursor panes whose visible text the test controls per pane. */
function createPaneRunner(paneTexts: Map<string, string[] | string>, splitIds: string[]) {
  let splitIndex = 0;
  const seq = new Map<string, number>();
  const reads = new Map<string, number>();
  const agentPane = new Map<string, string>();
  return createFakeRunner(({ command, args }) => {
    if (command !== 'herdr') return { ok: true, stdout: '', stderr: '' };
    if (args[0] === 'pane' && args[1] === 'split') {
      const id = splitIds[splitIndex++];
      return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: id } } }), stderr: '' };
    }
    if (args[0] === 'agent' && args[1] === 'start') {
      agentPane.set(args[2], args[args.indexOf('--pane') + 1]);
      return { ok: true, stdout: '{}', stderr: '' };
    }
    if (args[0] === 'agent' && args[1] === 'get') {
      const name = args[2];
      const next = (seq.get(name) ?? 0) + 1;
      seq.set(name, next);
      return {
        ok: true,
        stdout: JSON.stringify({ result: { agent: { name, pane_id: agentPane.get(name) ?? [...paneTexts.keys()][0], state_change_seq: next } } }),
        stderr: '',
      };
    }
    if (args[0] === 'pane' && args[1] === 'read') {
      const id = args[2];
      const texts = paneTexts.get(id);
      if (texts === undefined) return { ok: false, stdout: '', stderr: JSON.stringify({ error: { code: 'pane_not_found' } }) };
      if (typeof texts === 'string') return { ok: true, stdout: texts, stderr: '' };
      const n = reads.get(id) ?? 0;
      reads.set(id, n + 1);
      return { ok: true, stdout: texts[Math.min(n, texts.length - 1)], stderr: '' };
    }
    return { ok: true, stdout: '{}', stderr: '' };
  });
}

const flush = () => new Promise<void>((resolve) => setImmediate(resolve));

describe('dispatch: trust one at a time', () => {
  it('tells the trust dialog, the "Trusting workspace…" spinner and a confirmed prompt apart on fake pane text', () => {
    expect(isWorkspaceTrustDialog(TRUST_DIALOG_TEXT)).toBe(true);
    expect(isTrustingWorkspace(TRUST_DIALOG_TEXT)).toBe(false);
    expect(isTrustingWorkspace(TRUSTING_TEXT)).toBe(true);
    expect(isTrustingWorkspace('Trusting workspace...')).toBe(true);
    expect(isWorkspaceTrustDialog(TRUSTING_TEXT)).toBe(false);
    expect(isTrustingWorkspace(READY_TEXT)).toBe(false);
    expect(isWorkspaceTrustDialog(READY_TEXT)).toBe(false);
  });

  it('paneTail keeps the last non-blank lines', () => {
    expect(paneTail('a\n\nb\n  \nc\nd   \n\n', 3)).toEqual(['b', 'c', 'd']);
  });

  it('waits out a short "Trusting workspace…" and then prompts', async () => {
    const { runner, calls } = createPaneRunner(
      new Map([['w1:p2', [TRUSTING_TEXT, TRUSTING_TEXT, READY_TEXT, `${READY_TEXT} brief-43.md`]]]),
      ['w1:p2'],
    );
    const result = await dispatch(
      { role: 'builder', name: 'b43', briefFile: '/tmp/brief-43.md', cwd: '/r', resume: false },
      { roles: ROLES, repoRoot: '/r', runner, delay: async () => {}, trustingTimeoutMs: 30000, trustingPollMs: 1000 },
    );
    expect(result.status).toBe('prompted');
    expect(calls.filter((c) => c.args[1] === 'prompt')).toHaveLength(1);
  });

  it('reports a pane stuck on "Trusting workspace…" past the timeout in plain words, not unconfirmed, and does not prompt', async () => {
    const { runner, calls } = createPaneRunner(new Map([['w1:p3', TRUSTING_TEXT]]), ['w1:p3']);
    const delays: number[] = [];
    const result = await dispatch(
      { role: 'builder', name: 'b43', briefFile: '/tmp/brief-43.md', cwd: '/work/example-repo-g43', resume: false },
      {
        roles: ROLES,
        repoRoot: '/r',
        runner,
        delay: async (ms) => {
          delays.push(ms);
        },
        trustSettleMs: 0,
        trustingTimeoutMs: 5000,
        trustingPollMs: 1000,
      },
    );
    expect(result.status).toBe('trust_stuck');
    expect(result.message).toMatch(/stuck on "Trusting workspace…"/);
    expect(result.message).toMatch(/close the pane/i);
    expect(result.message).toContain('w1:p3');
    expect(result.message).toContain('--cwd /work/example-repo-g43');
    expect(result.paneTail).toEqual(['Cursor Agent', '⠋ Trusting workspace…']);
    expect(delays.reduce((a, b) => a + b, 0)).toBe(5000);
    expect(calls.some((c) => c.args[1] === 'prompt')).toBe(false);
    expect(calls.some((c) => c.args.includes('close') || c.args.includes('send-keys'))).toBe(false);
  });

  it('reports trust_stuck instead of unconfirmed when "Trusting workspace…" shows up after the prompt', async () => {
    let readCount = 0;
    const { runner } = createFakeRunner(({ command, args }) => {
      if (command === 'herdr' && args[1] === 'split') {
        return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: 'w1:p4' } } }), stderr: '' };
      }
      if (command === 'herdr' && args[1] === 'get') {
        return { ok: true, stdout: JSON.stringify({ result: { agent: { pane_id: 'w1:p4', state_change_seq: 3 } } }), stderr: '' };
      }
      if (command === 'herdr' && args[1] === 'wait') {
        return { ok: false, stdout: '', stderr: JSON.stringify({ error: { code: 'timeout' } }) };
      }
      if (command === 'herdr' && args[1] === 'read') {
        return { ok: true, stdout: (readCount++ === 0 ? READY_TEXT : TRUSTING_TEXT), stderr: '' };
      }
      return { ok: true, stdout: '{}', stderr: '' };
    });
    const result = await dispatch(
      { role: 'builder', name: 'b43', briefFile: '/tmp/brief-43.md', resume: false },
      { roles: ROLES, repoRoot: '/r', runner, delay: async () => {}, trustingTimeoutMs: 2000, trustingPollMs: 1000 },
    );
    expect(result.status).toBe('trust_stuck');
  });

  it('--resume prints the pane\'s last lines when the trust dialog is still up', async () => {
    const { runner } = createFakeRunner(({ command, args }) => {
      if (command === 'herdr' && args[1] === 'get') {
        return { ok: true, stdout: JSON.stringify({ result: { pane_id: 'w1:p5', state_change_seq: 2 } }), stderr: '' };
      }
      if (command === 'herdr' && args[1] === 'read') {
        return { ok: true, stdout: `old output\n${TRUST_DIALOG_TEXT}\n`, stderr: '' };
      }
      return { ok: true, stdout: '{}', stderr: '' };
    });
    const result = await dispatch(
      { role: 'builder', name: 'b43', briefFile: '/tmp/brief-43.md', resume: true },
      { roles: ROLES, repoRoot: '/r', runner, delay: async () => {} },
    );
    expect(result.status).toBe('trust');
    expect(result.paneTail).toEqual([
      'old output',
      'Do you trust the contents of this directory?',
      '[a] Trust this workspace  [q] Quit',
    ]);
    expect(result.message).toMatch(/still up/);
  });

  it('two dispatches started together do not both sit on the dialog: the second waits, then refuses naming the pane still trusting', async () => {
    const slot = createMemorySlotStore();
    const { runner, calls } = createPaneRunner(new Map([['w1:pA', TRUST_DIALOG_TEXT]]), ['w1:pA', 'w1:pB']);
    const common = { roles: ROLES, repoRoot: '/r', runner, slot, isProcessAlive: () => true, slotWaitMs: 6000, slotPollMs: 2000 };
    const logs: string[] = [];

    const [first, second] = await Promise.all([
      dispatch(
        { role: 'builder', name: 'bA', briefFile: '/tmp/a.md', cwd: '/r-a', resume: false },
        { ...common, pid: 101, delay: async () => {} },
      ),
      dispatch(
        { role: 'builder', name: 'bB', briefFile: '/tmp/b.md', cwd: '/r-b', resume: false },
        { ...common, pid: 102, delay: flush, log: (m) => logs.push(m) },
      ),
    ]);

    expect(first.status).toBe('trust');
    expect(second.status).toBe('busy');
    expect(second.message).toContain('w1:pA');
    expect(second.message).toContain('bA');
    expect(second.message).toMatch(/still on a trust dialog/);
    expect(second.paneId).toBeUndefined();
    expect(logs.length).toBeGreaterThan(0);
    // The second never split a pane or started an agent.
    expect(calls.filter((c) => c.args[1] === 'split')).toHaveLength(1);
    expect(calls.filter((c) => c.args[1] === 'start').map((c) => c.args[2])).toEqual(['bA']);
    // The first left the slot to its pane, so a later dispatch judges by the pane.
    expect(JSON.parse(slot.peek() ?? '{}')).toMatchObject({ agent: 'bA', paneId: 'w1:pA' });
  });

  it('a busy refusal after making a worktree says to dispatch again with --cwd into it', async () => {
    const slot = createMemorySlotStore();
    slot.write(JSON.stringify({ agent: 'bA', paneId: 'w1:pA', startedAt: 0 }));
    const { runner, calls } = createPaneRunner(new Map([['w1:pA', TRUST_DIALOG_TEXT]]), ['w1:pB']);
    const result = await dispatch(
      { role: 'builder', name: 'bB', briefFile: '/tmp/b.md', worktree: 'g44', resume: false },
      { roles: ROLES, repoRoot: '/work/example-repo', runner, slot, slotWaitMs: 0, delay: async () => {} },
    );
    expect(result.status).toBe('busy');
    expect(result.worktree).toBe('/work/example-repo-g44');
    expect(result.message).toContain('--cwd /work/example-repo-g44 (not --worktree)');
    expect(result.message).toContain('or close that pane');
    expect(calls.some((c) => c.args[1] === 'split')).toBe(false);
  });

  it('the second dispatch goes ahead once the first pane\'s trust has settled', async () => {
    const slot = createMemorySlotStore();
    const paneTexts = new Map<string, string[] | string>([['w1:pA', TRUST_DIALOG_TEXT]]);
    const { runner, calls } = createPaneRunner(paneTexts, ['w1:pA', 'w1:pB']);
    const common = { roles: ROLES, repoRoot: '/r', runner, slot, isProcessAlive: () => true, slotWaitMs: 60000, slotPollMs: 2000 };

    const first = await dispatch(
      { role: 'builder', name: 'bA', briefFile: '/tmp/a.md', cwd: '/r-a', resume: false },
      { ...common, pid: 101, delay: async () => {} },
    );
    expect(first.status).toBe('trust');

    let polls = 0;
    const second = await dispatch(
      { role: 'builder', name: 'bB', briefFile: '/tmp/b.md', cwd: '/r-b', resume: false },
      {
        ...common,
        pid: 102,
        delay: async () => {
          polls += 1;
          // The user answers the first pane's dialog while the second waits.
          paneTexts.set('w1:pA', READY_TEXT);
          paneTexts.set('w1:pB', [READY_TEXT, `${READY_TEXT} b.md`]);
        },
      },
    );
    expect(polls).toBeGreaterThan(0);
    expect(second.status).toBe('prompted');
    expect(calls.filter((c) => c.args[1] === 'start').map((c) => c.args[2])).toEqual(['bA', 'bB']);
    expect(slot.peek()).toBeNull();
  });

  it('a slot held by a closed pane or by a dispatch that died before splitting is stale and taken over', async () => {
    const slot = createMemorySlotStore();
    slot.write(JSON.stringify({ agent: 'gone', paneId: 'w1:pGone', startedAt: 0 }));
    const { runner } = createPaneRunner(new Map([['w1:pB', [READY_TEXT, `${READY_TEXT} b.md`]]]), ['w1:pB']);
    const result = await dispatch(
      { role: 'builder', name: 'bB', briefFile: '/tmp/b.md', cwd: '/r-b', resume: false },
      { roles: ROLES, repoRoot: '/r', runner, slot, pid: 7, isProcessAlive: () => true, delay: async () => {} },
    );
    expect(result.status).toBe('prompted');
    expect(slot.peek()).toBeNull();

    slot.write(JSON.stringify({ agent: 'dead', pid: 999, startedAt: 0 }));
    const { runner: runner2 } = createPaneRunner(new Map([['w1:pC', [READY_TEXT, `${READY_TEXT} c.md`]]]), ['w1:pC']);
    const again = await dispatch(
      { role: 'builder', name: 'bC', briefFile: '/tmp/c.md', cwd: '/r-c', resume: false },
      { roles: ROLES, repoRoot: '/r', runner: runner2, slot, pid: 8, isProcessAlive: (pid) => pid !== 999, delay: async () => {} },
    );
    expect(again.status).toBe('prompted');
  });

  it('--resume of the agent holding the slot frees it once the prompt is confirmed', async () => {
    const slot = createMemorySlotStore();
    slot.write(JSON.stringify({ agent: 'bA', paneId: 'w1:pA', startedAt: 0 }));
    const { runner } = createPaneRunner(new Map([['w1:pA', [READY_TEXT, `${READY_TEXT} a.md`]]]), []);
    const result = await dispatch(
      { role: 'builder', name: 'bA', briefFile: '/tmp/a.md', resume: true },
      { roles: ROLES, repoRoot: '/r', runner, slot, delay: async () => {} },
    );
    expect(result.status).toBe('prompted');
    expect(slot.peek()).toBeNull();
  });

  it('frees the slot when the dispatch throws after taking it', async () => {
    const slot = createMemorySlotStore();
    const { runner } = createFakeRunner(({ args }) => {
      if (args[1] === 'split') return { ok: false, stdout: '', stderr: 'no such tab' };
      return { ok: true, stdout: '{}', stderr: '' };
    });
    await expect(
      dispatch(
        { role: 'builder', name: 'bA', briefFile: '/tmp/a.md', resume: false },
        { roles: ROLES, repoRoot: '/r', runner, slot, delay: async () => {} },
      ),
    ).rejects.toThrow(/no such tab/);
    expect(slot.peek()).toBeNull();
  });

  it('the file slot store creates exclusively and removes only the content it was given', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dispatch-slot-'));
    try {
      const store = createFileTrustSlotStore(path.join(dir, 'slot.json'));
      expect(store.read()).toBeNull();
      expect(store.tryCreate('one')).toBe(true);
      expect(store.tryCreate('two')).toBe(false);
      store.removeIf('two');
      expect(store.read()).toBe('one');
      store.write('three');
      store.removeIf('three');
      expect(store.read()).toBeNull();
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

// Antigravity's trust dialog as captured on the laptop, 2026-12-01 (docs/research/antigravity-cli.md, section 4).
const AGY_TRUST_TEXT = [
  'Accessing workspace:',
  '',
  '/work/example-repo-as-14',
  '',
  'Do you trust the contents of this project?',
  '',
  'Antigravity CLI requires permission to read, edit, and execute files here.',
  '',
  '> Yes, I trust this folder',
  '  No, exit',
  '',
  '  \u2191/\u2193 Navigate \u00b7 enter Confirm',
  '                        auto \u00b7 Gemini 4 Neon \u00b7 low',
].join('\n');
const AGY_READY_TEXT = '> \n                        auto \u00b7 Gemini 4 Neon \u00b7 low';
// From agy's changelog (1.5.17, an Enterprise account). The personal-plan screen is AGY_INDIVIDUAL_QUOTA_TEXT below.
const AGY_QUOTA_TEXT = 'Error: You have exhausted your quota on this model.\n> ';
const AGY_ROLES = { ...ROLES, builder: { kind: 'agy', model: 'gemini-4-neon-low' } };
const AGY_SETTINGS = '/work/example-repo/.git/dispatch-agy-settings.json';
const AGENT_NOT_READY = {
  ok: false,
  stdout: '',
  stderr: JSON.stringify({ error: { code: 'agent_not_ready', message: 'agent b14 is blocked during startup and is not ready for prompts' } }),
};

/**
 * One agy pane: `herdr agent start` fails with agent_not_ready while the trust dialog is up (observed 2026-12-01,
 * the agent stays registered as blocked), and the pane shows `before` until Enter is sent, then `after`.
 */
function createAgyRunner(options: { before: string; after?: string; startNotReady?: boolean; enterClears?: boolean }) {
  let answered = false;
  let seq = 0;
  return createFakeRunner(({ command, args }) => {
    if (command !== 'herdr') return { ok: true, stdout: '', stderr: '' };
    if (args[1] === 'split') return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: 'w6:p9' } } }), stderr: '' };
    if (args[1] === 'start') return options.startNotReady ? AGENT_NOT_READY : { ok: true, stdout: '{}', stderr: '' };
    if (args[1] === 'send-keys') {
      if (options.enterClears ?? true) answered = true;
      return { ok: true, stdout: '{}', stderr: '' };
    }
    if (args[1] === 'get') {
      seq += 1;
      return { ok: true, stdout: JSON.stringify({ result: { agent: { pane_id: 'w6:p9', state_change_seq: seq } } }), stderr: '' };
    }
    if (args[1] === 'read') {
      return { ok: true, stdout: answered ? (options.after ?? AGY_READY_TEXT) : options.before, stderr: '' };
    }
    return { ok: true, stdout: '{}', stderr: '' };
  });
}

const agyEnv = (runner: CommandRunner) => ({
  roles: AGY_ROLES,
  repoRoot: '/work/example-repo',
  runner,
  agySettingsPath: AGY_SETTINGS,
  delay: async () => {},
});

describe('dispatch: Antigravity (agy) rows', () => {
  it('starts agy with --model <slug>, --mode auto, and --settings <profile>, never --effort', () => {
    expect(harnessStartArgs({ kind: 'agy', model: 'gemini-4-neon-low' }, AGY_SETTINGS)).toEqual([
      '--model',
      'gemini-4-neon-low',
      '--mode',
      'auto',
      '--settings',
      AGY_SETTINGS,
    ]);
    expect(harnessStartArgs({ kind: 'cursor', model: 'grok-4.7-medium' }, AGY_SETTINGS)).toEqual(['--model', 'grok-4.7-medium']);
    expect(() => harnessStartArgs({ kind: 'agy', model: 'gemini-4-neon-low' })).toThrow(/settings profile/);
  });

  it('passes those arguments to herdr agent start with kind agy, then prompts', async () => {
    const { runner, calls } = createAgyRunner({ before: AGY_READY_TEXT, after: `${AGY_READY_TEXT} brief-14.md` });
    const result = await dispatch(
      { role: 'builder', name: 'b14', briefFile: '/tmp/brief-14.md', cwd: '/work/example-repo', resume: false },
      agyEnv(runner),
    );
    expect(result.status).toBe('prompted');
    expect(result.label).toBe('b14: builder (gemini-4-neon-low)');
    const start = calls.find((c) => c.args[1] === 'start');
    expect(start?.args).toEqual([
      'agent', 'start', 'b14', '--kind', 'agy', '--pane', 'w6:p9', '--', '--model', 'gemini-4-neon-low', '--mode', 'auto', '--settings', AGY_SETTINGS,
    ]);
    expect(start?.args).not.toContain('--effort');
  });

  it('detects the trust dialog on the captured screen, and answers it with Enter in a worktree dispatch made', async () => {
    expect(isWorkspaceTrustDialog(AGY_TRUST_TEXT)).toBe(true);
    expect(isTrustingWorkspace(AGY_TRUST_TEXT)).toBe(false);
    const { runner, calls } = createAgyRunner({ before: AGY_TRUST_TEXT, startNotReady: true });
    const result = await dispatch(
      { role: 'builder', name: 'b14', briefFile: '/tmp/brief-14.md', worktree: 'as-14', resume: false },
      agyEnv(runner),
    );
    expect(result.status).toBe('prompted');
    expect(result.worktree).toBe('/work/example-repo-as-14');
    const keys = calls.filter((c) => c.args[1] === 'send-keys');
    expect(keys.map((c) => c.args)).toEqual([['pane', 'send-keys', 'w6:p9', 'enter']]);
    const order = calls.map((c) => c.args[1]);
    expect(order.indexOf('send-keys')).toBeLessThan(order.indexOf('prompt'));
  });

  it('leaves the dialog to the user in a directory dispatch did not make: trust, with the pane\'s last lines', async () => {
    const { runner, calls } = createAgyRunner({ before: AGY_TRUST_TEXT, startNotReady: true });
    const result = await dispatch(
      { role: 'builder', name: 'b14', briefFile: '/tmp/brief-14.md', cwd: '/work/elsewhere', resume: false },
      agyEnv(runner),
    );
    expect(result.status).toBe('trust');
    expect(result.message).toMatch(/Antigravity/);
    expect(result.message).toMatch(/--resume b14/);
    expect(result.paneTail).toContain('Do you trust the contents of this project?');
    expect(calls.some((c) => c.args[1] === 'send-keys')).toBe(false);
    expect(calls.some((c) => c.args[1] === 'prompt')).toBe(false);
  });

  it('--resume never answers the dialog, even for an agent first started in a worktree', async () => {
    const { runner, calls } = createAgyRunner({ before: AGY_TRUST_TEXT });
    const result = await dispatch(
      { role: 'builder', name: 'b14', briefFile: '/tmp/brief-14.md', resume: true },
      agyEnv(runner),
    );
    expect(result.status).toBe('trust');
    expect(calls.some((c) => c.args[1] === 'send-keys')).toBe(false);
  });

  it('answers once only: a dialog still up after Enter comes back as trust, unprompted', async () => {
    const { runner, calls } = createAgyRunner({ before: AGY_TRUST_TEXT, startNotReady: true, enterClears: false });
    const result = await dispatch(
      { role: 'builder', name: 'b14', briefFile: '/tmp/brief-14.md', worktree: 'as-14', resume: false },
      agyEnv(runner),
    );
    expect(result.status).toBe('trust');
    expect(calls.filter((c) => c.args[1] === 'send-keys')).toHaveLength(1);
    expect(calls.some((c) => c.args[1] === 'prompt')).toBe(false);
  });

  it('still throws when agent start fails for another reason, or is not ready on a screen that is no dialog', async () => {
    const other = createFakeRunner(({ args }) => {
      if (args[1] === 'split') return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: 'w6:p9' } } }), stderr: '' };
      if (args[1] === 'start') return { ok: false, stdout: '', stderr: JSON.stringify({ error: { code: 'pane_busy' } }) };
      return { ok: true, stdout: '{}', stderr: '' };
    });
    await expect(
      dispatch({ role: 'builder', name: 'b14', briefFile: '/tmp/b.md', resume: false }, agyEnv(other.runner)),
    ).rejects.toThrow(/pane_busy/);

    const notReady = createAgyRunner({ before: 'agy: something else went wrong', startNotReady: true });
    await expect(
      dispatch({ role: 'builder', name: 'b14', briefFile: '/tmp/b.md', resume: false }, agyEnv(notReady.runner)),
    ).rejects.toThrow(/agent_not_ready/);
  });

  // Copied from the 2026-12-02 afternoon screen, line break included.
  const AGY_INDIVIDUAL_QUOTA_TEXT =
    '⚠ Individual quota reached. Please upgrade your subscription to increase your limits. Resets\n' +
    'in 131h19m26s.\n' +
    'Error ID: d538b8ee-3654-4967-a34b-8fec5da323cc-137';

  it('matches the individual-quota screen and still matches the old exhausted-quota text', () => {
    expect(isQuotaScreen(AGY_INDIVIDUAL_QUOTA_TEXT)).toBe(true);
    expect(isQuotaScreen(AGY_QUOTA_TEXT)).toBe(true);
    expect(isQuotaScreen(AGY_READY_TEXT)).toBe(false);
  });

  it('does not match quota text once a prompt or a working line comes after it', () => {
    expect(isQuotaScreen(`${AGY_INDIVIDUAL_QUOTA_TEXT}\n${AGY_READY_TEXT}`)).toBe(false);
    expect(isQuotaScreen(`${AGY_QUOTA_TEXT}\nworking on scripts/dispatch-core.ts`)).toBe(false);
  });

  it('does not match quota text quoted in a code block or a diff', () => {
    const quoted = [
      '```',
      '⚠ Individual quota reached. Please upgrade your subscription to increase your limits.',
      '```',
      '+ Error: You have exhausted your quota on this model.',
      'diff --git a/scripts/dispatch-core.ts',
    ].join('\n');
    expect(isQuotaScreen(quoted)).toBe(false);
  });

  it('does not match quota text echoed from a brief when the prompt follows', () => {
    const echoed = [
      'Read your brief at /tmp/as30-grok.md, and follow both.',
      'The ticket quotes: ⚠ Individual quota reached. Please upgrade your subscription to increase your limits.',
      '> ',
      'auto · Gemini 4 Neon · low',
    ].join('\n');
    expect(isQuotaScreen(echoed)).toBe(false);
  });

  it('matches a quota screen wrapped at width 20, or with ANSI between the words', () => {
    expect(isQuotaScreen('⚠ Individual\nquota reached. Please upgrade.')).toBe(true);
    expect(isQuotaScreen('⚠ Individual \x1b[31mquota reached.')).toBe(true);
  });

  it('matches the verbatim quota screen wrapped at width 20, and strips a CSI erase between the words', () => {
    // Word wrap at column 20, hard-breaking a word only when it has no space. The captured screen becomes 10 lines.
    const wrapped = AGY_INDIVIDUAL_QUOTA_TEXT.split('\n')
      .flatMap((paragraph) => {
        const rows: string[] = [];
        let rest = paragraph;
        while (rest.length > 20) {
          let cut = rest.lastIndexOf(' ', 20);
          if (cut <= 0) cut = 20;
          rows.push(rest.slice(0, cut));
          rest = rest.slice(cut).replace(/^ /, '');
        }
        rows.push(rest);
        return rows;
      })
      .join('\n');
    expect(wrapped.split('\n').filter((line) => line.trim().length > 0).length).toBeGreaterThan(8);
    const settled = classifySettledPane(wrapped);
    expect(settled.status).toBe('limit');
    expect(settled.resetsIn).toBe('131h19m26s');
    expect(isQuotaScreen('⚠ Individual \x1b[Kquota reached.')).toBe(true);
  });

  it('reads a reset duration across a box-drawing border', () => {
    const settled = classifySettledPane('⚠ Individual quota reached. Resets│ in 5h.');
    expect(settled.status).toBe('limit');
    expect(settled.resetsIn).toBe('5h');
  });

  it.each(['2d4h', '45m', '30s', '5h', '2h 5m 3s'])('parses reset duration %s', (duration) => {
    const settled = classifySettledPane(`Individual quota reached. Resets in ${duration}.`);
    expect(settled.resetsIn).toBe(duration);
  });

  it('--check exits 2 on a lookup or read failure, and 1 only for limit', async () => {
    const missing = createFakeRunner(() => ({
      ok: false,
      stdout: '',
      stderr: JSON.stringify({ error: { code: 'agent_not_found' } }),
    }));
    const lookup = await checkAgentQuota('gone', missing.runner);
    expect(lookup.status).toBe('error');
    expect(quotaCheckExit(lookup.status)).toBe(2);

    const readFails = createFakeRunner(({ args }) => {
      if (args[1] === 'get') {
        return { ok: true, stdout: JSON.stringify({ result: { agent: { pane_id: 'w1:p1' } } }), stderr: '' };
      }
      return { ok: false, stdout: '', stderr: 'pane read failed' };
    });
    const read = await checkAgentQuota('g59-neon', readFails.runner);
    expect(read.status).toBe('error');
    expect(quotaCheckExit(read.status)).toBe(2);
    expect(quotaCheckExit('limit')).toBe(1);
    expect(quotaCheckExit('clear')).toBe(0);
  });

  it('classifies a settled pane as limit, with the reset time, or as not on a quota screen', () => {
    const limit = classifySettledPane(AGY_INDIVIDUAL_QUOTA_TEXT);
    expect(limit).toMatchObject({ status: 'limit', resetsIn: '131h19m26s' });
    expect(limit.paneTail).toContain('Error ID: d538b8ee-3654-4967-a34b-8fec5da323cc-137');

    const old = classifySettledPane(AGY_QUOTA_TEXT);
    expect(old.status).toBe('limit');
    expect(old.resetsIn).toBeUndefined();

    const prompt = classifySettledPane(AGY_READY_TEXT);
    expect(prompt.status).not.toBe('limit');
    expect(prompt.message).toMatch(/not on a quota screen/i);

    const finished = classifySettledPane('DONE builder as-30: committed on as-30-quota-screen\n');
    expect(finished.status).not.toBe('limit');
    expect(finished.message).toMatch(/not on a quota screen/i);
  });

  it('--check reads the named agent\'s pane: limit on the quota screen, otherwise not on one', async () => {
    const quotaRunner = createFakeRunner(({ args }) => {
      if (args[0] === 'agent' && args[1] === 'get') {
        return { ok: true, stdout: JSON.stringify({ result: { agent: { pane_id: 'w6:p9', name: 'g59-neon' } } }), stderr: '' };
      }
      if (args[1] === 'read') return { ok: true, stdout: AGY_INDIVIDUAL_QUOTA_TEXT, stderr: '' };
      return { ok: false, stdout: '', stderr: 'unexpected' };
    });
    const limit = await checkAgentQuota('g59-neon', quotaRunner.runner);
    expect(limit).toMatchObject({ status: 'limit', agent: 'g59-neon', paneId: 'w6:p9', resetsIn: '131h19m26s' });
    expect(quotaRunner.calls.map((c) => c.args)).toEqual([
      ['agent', 'get', 'g59-neon'],
      ['pane', 'read', 'w6:p9', '--source', 'visible'],
    ]);

    const promptRunner = createFakeRunner(({ args }) => {
      if (args[0] === 'agent' && args[1] === 'get') {
        return { ok: true, stdout: JSON.stringify({ result: { agent: { pane_id: 'w2:p3' } } }), stderr: '' };
      }
      if (args[1] === 'read') return { ok: true, stdout: AGY_READY_TEXT, stderr: '' };
      return { ok: false, stdout: '', stderr: 'unexpected' };
    });
    const clear = await checkAgentQuota('cos-agy', promptRunner.runner);
    expect(clear.status).not.toBe('limit');
    expect(clear.message).toMatch(/not on a quota screen/i);
    expect(clear.agent).toBe('cos-agy');
    expect(clear.paneId).toBe('w2:p3');
  });

  it('includes the parsed reset duration when the quota screen states one', async () => {
    const { runner, calls } = createAgyRunner({ before: AGY_INDIVIDUAL_QUOTA_TEXT });
    const result = await dispatch(
      { role: 'builder', name: 'g59-neon', briefFile: '/tmp/brief-30.md', cwd: '/work/example-repo', resume: false },
      agyEnv(runner),
    );
    expect(result.status).toBe('limit');
    expect(result.resetsIn).toBe('131h19m26s');
    expect(result.message).toMatch(/131h19m26s/);
    expect(result.paneTail).toContain('Error ID: d538b8ee-3654-4967-a34b-8fec5da323cc-137');
    expect(calls.some((c) => c.args[1] === 'prompt')).toBe(false);
  });

  it('reports the quota screen as limit, with the pane\'s last lines, and does not prompt', async () => {
    expect(isQuotaScreen(AGY_QUOTA_TEXT)).toBe(true);
    expect(isQuotaScreen(AGY_READY_TEXT)).toBe(false);
    const { runner, calls } = createAgyRunner({ before: AGY_QUOTA_TEXT });
    const result = await dispatch(
      { role: 'builder', name: 'b14', briefFile: '/tmp/brief-14.md', cwd: '/work/example-repo', resume: false },
      agyEnv(runner),
    );
    expect(result.status).toBe('limit');
    expect(result.message).toMatch(/quota/i);
    expect(result.paneTail).toContain('Error: You have exhausted your quota on this model.');
    expect(calls.some((c) => c.args[1] === 'prompt')).toBe(false);
  });

  it('reports limit when the quota screen appears in answer to the prompt', async () => {
    let reads = 0;
    const { runner } = createFakeRunner(({ args }) => {
      if (args[1] === 'split') return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: 'w6:p9' } } }), stderr: '' };
      if (args[1] === 'get') return { ok: true, stdout: JSON.stringify({ result: { agent: { state_change_seq: 4 + reads } } }), stderr: '' };
      if (args[1] === 'read') return { ok: true, stdout: reads++ === 0 ? AGY_READY_TEXT : AGY_QUOTA_TEXT, stderr: '' };
      return { ok: true, stdout: '{}', stderr: '' };
    });
    const result = await dispatch(
      { role: 'builder', name: 'b14', briefFile: '/tmp/brief-14.md', resume: false },
      agyEnv(runner),
    );
    expect(result.status).toBe('limit');
  });

  // Captured in the 2026-12-02 late-night retro: "Introducing Gemini 4 Neon ... esc to dismiss".
  const AGY_BANNER_TEXT = 'Introducing Gemini 4 Neon\nesc to dismiss';

  it('dismisses an "esc to dismiss" promo banner with esc, waits, then delivers the prompt', async () => {
    expect(isEscToDismissBanner(AGY_BANNER_TEXT)).toBe(true);
    expect(isEscToDismissBanner('ESC TO DISMISS')).toBe(true);
    expect(isEscToDismissBanner(AGY_READY_TEXT)).toBe(false);
    const { runner, calls } = createAgyRunner({
      before: AGY_BANNER_TEXT,
      after: `${AGY_READY_TEXT}\nbrief-25.md`,
    });
    const delaysAfterEsc: number[] = [];
    const result = await dispatch(
      { role: 'builder', name: 'b25', briefFile: '/tmp/brief-25.md', cwd: '/work/example-repo', resume: false },
      {
        ...agyEnv(runner),
        delay: async (ms) => {
          if (calls.some((c) => c.args[1] === 'send-keys' && c.args[3] === 'esc')) delaysAfterEsc.push(ms);
        },
      },
    );
    expect(result.status).toBe('prompted');
    expect(result.confirmed).toBe(true);
    const keys = calls.filter((c) => c.args[1] === 'send-keys');
    expect(keys.map((c) => c.args)).toEqual([['pane', 'send-keys', 'w6:p9', 'esc']]);
    const order = calls.map((c) => c.args[1]);
    expect(order.indexOf('send-keys')).toBeLessThan(order.indexOf('prompt'));
    expect(delaysAfterEsc).toEqual([500]);
  });

  it('treats a promo banner that blocks agent start as the banner, not a failed start, and still prompts', async () => {
    const { runner, calls } = createAgyRunner({
      before: AGY_BANNER_TEXT,
      after: `${AGY_READY_TEXT}\nbrief-25.md`,
      startNotReady: true,
    });
    const result = await dispatch(
      { role: 'builder', name: 'b25', briefFile: '/tmp/brief-25.md', cwd: '/work/example-repo', resume: false },
      agyEnv(runner),
    );
    expect(result.status).toBe('prompted');
    expect(result.confirmed).toBe(true);
    expect(calls.filter((c) => c.args[1] === 'send-keys').map((c) => c.args[3])).toEqual(['esc']);
    expect(calls.map((c) => c.args[1]).indexOf('send-keys')).toBeLessThan(calls.map((c) => c.args[1]).indexOf('prompt'));
  });

  it('leaves an "esc to dismiss" banner alone on --resume', async () => {
    const { runner, calls } = createAgyRunner({ before: AGY_BANNER_TEXT });
    const result = await dispatch(
      { role: 'builder', name: 'b25', briefFile: '/tmp/brief-25.md', resume: true },
      agyEnv(runner),
    );
    expect(calls.some((c) => c.args[1] === 'send-keys')).toBe(false);
    expect(calls.some((c) => c.args[1] === 'prompt')).toBe(true);
    expect(result.status).toBe('prompted');
  });

  it('hands back when Esc leaves the promo banner up, and does not deliver the prompt', async () => {
    const { runner, calls } = createAgyRunner({ before: AGY_BANNER_TEXT, enterClears: false });
    const result = await dispatch(
      { role: 'builder', name: 'b25', briefFile: '/tmp/brief-25.md', cwd: '/work/example-repo', resume: false },
      agyEnv(runner),
    );
    expect(result.status).toBe('banner');
    expect(result.message).toBe('The promo banner is still up in pane w6:p9: press Esc there, then use --resume b25.');
    expect(result.paneTail).toContain('esc to dismiss');
    expect(calls.filter((c) => c.args[1] === 'send-keys').map((c) => c.args[3])).toEqual(['esc']);
    expect(calls.some((c) => c.args[1] === 'prompt')).toBe(false);
  });

  it('answers the trust dialog before dismissing a promo banner on the same screen', async () => {
    const both = `${AGY_TRUST_TEXT}\nesc to dismiss`;
    let keys = 0;
    let seq = 0;
    const { runner, calls } = createFakeRunner(({ command, args }) => {
      if (command !== 'herdr') return { ok: true, stdout: '', stderr: '' };
      if (args[1] === 'split') return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: 'w6:p9' } } }), stderr: '' };
      if (args[1] === 'send-keys') {
        keys += 1;
        return { ok: true, stdout: '{}', stderr: '' };
      }
      if (args[1] === 'get') {
        seq += 1;
        return { ok: true, stdout: JSON.stringify({ result: { agent: { pane_id: 'w6:p9', state_change_seq: seq } } }), stderr: '' };
      }
      if (args[1] === 'read') {
        const text = keys === 0 ? both : keys === 1 ? AGY_BANNER_TEXT : `${AGY_READY_TEXT}\nbrief-25.md`;
        return { ok: true, stdout: text, stderr: '' };
      }
      return { ok: true, stdout: '{}', stderr: '' };
    });
    const result = await dispatch(
      { role: 'builder', name: 'b25', briefFile: '/tmp/brief-25.md', worktree: 'as-25', resume: false },
      agyEnv(runner),
    );
    expect(result.status).toBe('prompted');
    expect(calls.filter((c) => c.args[1] === 'send-keys').map((c) => c.args[3])).toEqual(['enter', 'esc']);
    const order = calls.map((c) => c.args[1]);
    expect(order.indexOf('prompt')).toBeGreaterThan(order.lastIndexOf('send-keys'));
  });
});

describe('the Antigravity profiles', () => {
  // In the kit these sit at kit/agents/; installed in a repo they are at <repo>/.agents/.
  const readProfile = (name: string) => {
    const here = path.dirname(fileURLToPath(import.meta.url));
    const inKit = path.join(here, '..', '..', 'agents', name);
    const installed = path.join(here, '..', '..', '..', '.agents', name);
    return fs.readFileSync(fs.existsSync(inKit) ? inKit : installed, 'utf8');
  };
  const profileText = readProfile(path.basename(AGY_SETTINGS_FILE));
  const reviewerText = readProfile('agy-reviewer-settings.json');

  it('builder profile runs Auto mode with the terminal sandbox on, no command(*), and denies reading agy\'s OAuth token', () => {
    const profile = JSON.parse(profileText);
    expect(profile.agentMode).toBe('auto');
    expect(profile.enableTerminalSandbox).toBe(true);
    expect(profile.permissions.allow).toBeUndefined();
    expect(profile.permissions.deny).toEqual(['read_file(~/.gemini/antigravity-cli/antigravity-oauth-token)']);
  });

  it('resolves ~/ to this machine\'s home, because agy matches only absolute paths (observed 2026-12-01)', () => {
    const resolved = JSON.parse(resolveAgySettings(profileText, '/users/someone'));
    expect(resolved.permissions.deny).toEqual(['read_file(/users/someone/.gemini/antigravity-cli/antigravity-oauth-token)']);
    expect(resolved.agentMode).toBe('auto');
    expect(resolved.enableTerminalSandbox).toBe(true);
  });

  it('reviewer profile denies file writes and allows only read-only shell commands', () => {
    const profile = JSON.parse(reviewerText);
    expect(profile.agentMode).toBe('plan');
    expect(profile.enableTerminalSandbox).toBe(false);
    expect(profile.permissions.deny).toContain('write_file(*)');
    expect(profile.permissions.deny).toContain('command(regex:^git (diff|log|show) .*--output.*$)');
    expect(profile.permissions.deny).toContain('command(regex:^rg .*--pre.*$)');
    expect(profile.permissions.allow).not.toContain('command(*)');
    for (const cmd of ['command(git diff)', 'command(git log)', 'command(git show)', 'command(cat)', 'command(rg)']) {
      expect(profile.permissions.allow).toContain(cmd);
    }
  });

  it('installs the builder profile at .agents/agy-settings.json', () => {
    expect(AGY_SETTINGS_FILE).toBe('.agents/agy-settings.json');
  });

  it('refuses a profile that is not JSON', () => {
    expect(() => resolveAgySettings('{ nope', '/h')).toThrow(/agy-settings/);
  });
});

describe('dispatch: git access for an agy agent in a linked worktree', () => {
  const COMMON = '/home/u/Projects/repo/.git';
  const WT = '/home/u/Projects/repo-ticket-01';
  const GITDIR = `${COMMON}/worktrees/repo-ticket-01`;
  const resolved = resolveAgySettings(
    JSON.stringify({ enableTerminalSandbox: true, permissions: { deny: ['read_file(~/x)'] } }),
    '/home/u',
  );

  it('allows read-only the worktree .git file and the common git dir, and read-write only what a commit or fetch writes', () => {
    expect(agyWorktreeGitRules(WT, GITDIR, COMMON)).toEqual([
      `read_file(${WT}/.git)`,
      `read_file(${COMMON})`,
      `write_file(${GITDIR})`,
      `write_file(${COMMON}/objects)`,
      `write_file(${COMMON}/refs/heads)`,
      `write_file(${COMMON}/refs/remotes)`,
      `write_file(${COMMON}/logs/refs/heads)`,
      `write_file(${COMMON}/logs/refs/remotes)`,
    ]);
  });

  it('never allows writing the common git dir itself (config, hooks), the home directory, or a glob', () => {
    const allow = agyWorktreeGitRules(WT, GITDIR, COMMON);
    expect(allow).not.toContain(`write_file(${COMMON})`);
    expect(allow).not.toContain(`write_file(${COMMON}/hooks)`);
    for (const rule of allow) {
      expect(rule).not.toMatch(/[*~]/);
      expect(rule).toMatch(/^(read|write)_file\(\//);
    }
  });

  it('appends the rules and keeps the deny rules and the sandbox switch', () => {
    const out = JSON.parse(addAgyAllowRules(resolved, [`read_file(${COMMON})`]));
    expect(out.permissions.allow).toEqual([`read_file(${COMMON})`]);
    expect(out.permissions.deny).toEqual(['read_file(/home/u/x)']);
    expect(out.enableTerminalSandbox).toBe(true);
  });

  describe('against a real worktree layout', () => {
    let dir: string;
    let common: string;
    let realCommon: string;
    const wt = (n: string) => path.join(dir, n);
    const mkWt = (name: string, gitFileText: string) => {
      fs.mkdirSync(wt(name));
      fs.writeFileSync(path.join(wt(name), '.git'), gitFileText);
    };
    beforeAll(() => {
      dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-wt-'));
      common = path.join(dir, 'main', '.git');
      for (const sub of ['worktrees/wt', 'worktrees/other', 'objects', 'refs/heads', 'refs/remotes']) {
        fs.mkdirSync(path.join(common, sub), { recursive: true });
      }
      realCommon = fs.realpathSync(common);
      mkWt('wt', `gitdir: ${common}/worktrees/wt\n`);
      mkWt('relative', 'gitdir: ../main/.git/worktrees/other\n');
      fs.mkdirSync(path.join(wt('plain'), '.git'), { recursive: true });
      fs.mkdirSync(path.join(dir, 'outside', 'worktrees', 'x'), { recursive: true });
      mkWt('outside-abs', `gitdir: ${dir}/outside\n`);
      mkWt('dotdot', `gitdir: ${common}/worktrees/../../outside\n`);
      mkWt('ssh', 'gitdir: /home/user/.ssh\n');
      // a child of worktrees/ that is a symlink to somewhere outside
      fs.symlinkSync(path.join(dir, 'outside', 'worktrees', 'x'), path.join(common, 'worktrees', 'linked'));
      mkWt('symlinked-gitdir', `gitdir: ${common}/worktrees/linked\n`);
      // a .git that is a symlink to a good .git file
      fs.mkdirSync(wt('symlinked-dotgit'));
      fs.symlinkSync(path.join(wt('wt'), '.git'), path.join(wt('symlinked-dotgit'), '.git'));
    });
    afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

    it('reads and validates the gitdir, and returns nothing for a normal checkout or no .git', () => {
      expect(readWorktreeGitDir(wt('wt'))).toEqual({ gitDir: path.join(realCommon, 'worktrees', 'wt'), commonDir: realCommon });
      expect(readWorktreeGitDir(wt('relative'))).toEqual({ gitDir: path.join(realCommon, 'worktrees', 'other'), commonDir: realCommon });
      expect(readWorktreeGitDir(wt('plain'))).toBeUndefined();
      expect(readWorktreeGitDir(wt('missing'))).toBeUndefined();
    });

    for (const name of ['outside-abs', 'dotdot', 'ssh', 'symlinked-gitdir', 'symlinked-dotgit']) {
      it(`refuses ${name}: a reason, no rules, one warning`, () => {
        const r = readWorktreeGitDir(wt(name));
        expect(r).toEqual({ reason: expect.any(String) });
        const warnings: string[] = [];
        expect(agySettingsForCwd(resolved, wt(name), realCommon, (m) => warnings.push(m))).toBeUndefined();
        expect(warnings).toHaveLength(1);
        expect(warnings[0]).toContain((r as { reason: string }).reason);
      });
    }

    it('adds the rules for a worktree, names the file by the gitdir, creates the missing git dirs, and leaves a normal checkout alone', () => {
      const warnings: string[] = [];
      const out = agySettingsForCwd(resolved, wt('wt'), realCommon, (m) => warnings.push(m));
      const profile = JSON.parse(out!.settings);
      expect(out!.name).toBe('wt');
      expect(profile.permissions.allow).toContain(`read_file(${wt('wt')}/.git)`);
      expect(profile.permissions.allow).toContain(`write_file(${realCommon}/worktrees/wt)`);
      expect(profile.permissions.allow).toContain(`write_file(${realCommon}/logs/refs/heads)`);
      expect(profile.permissions.allow).toContain(`write_file(${realCommon}/logs/refs/remotes)`);
      expect(profile.permissions.deny).toEqual(['read_file(/home/u/x)']);
      expect(fs.statSync(path.join(realCommon, 'logs', 'refs', 'heads')).isDirectory()).toBe(true);
      expect(warnings).toEqual([]);
      expect(agySettingsForCwd(resolved, wt('plain'), realCommon)).toBeUndefined();
    });

    it('refuses a valid worktree of another repository: no rules, one warning naming it', () => {
      mkWt('other-repo', `gitdir: ${dir}/outside/worktrees/x\n`);
      const warnings: string[] = [];
      expect(agySettingsForCwd(resolved, wt('other-repo'), realCommon, (m) => warnings.push(m))).toBeUndefined();
      expect(warnings).toHaveLength(1);
      expect(warnings[0]).toContain('belongs to another repository');
      expect(fs.existsSync(path.join(dir, 'outside', 'logs'))).toBe(false);
    });

    it('creates nothing outside the common git dir', () => {
      expect(fs.existsSync(path.join(dir, 'outside', 'logs'))).toBe(false);
      expect(fs.existsSync(path.join(dir, 'logs'))).toBe(false);
    });

    it('two worktrees with the same directory name get different file names', () => {
      fs.mkdirSync(path.join(common, 'worktrees', 'app'), { recursive: true });
      fs.mkdirSync(path.join(common, 'worktrees', 'app1'), { recursive: true });
      for (const [parent, g] of [['a', 'app'], ['b', 'app1']]) {
        fs.mkdirSync(path.join(dir, parent, 'app'), { recursive: true });
        fs.writeFileSync(path.join(dir, parent, 'app', '.git'), `gitdir: ${common}/worktrees/${g}\n`);
      }
      const a = agySettingsForCwd(resolved, path.join(dir, 'a', 'app'), realCommon);
      const b = agySettingsForCwd(resolved, path.join(dir, 'b', 'app'), realCommon);
      expect(a!.name).toBe('app');
      expect(b!.name).toBe('app1');
    });
  });

  it('dispatch passes the per-worktree profile to --settings for an agy row, not the shared one', async () => {
    const { runner, calls } = createAgyRunner({ before: AGY_READY_TEXT, after: `${AGY_READY_TEXT} brief-14.md` });
    const asked: string[] = [];
    await dispatch(
      { role: 'builder', name: 'b14', briefFile: '/tmp/brief-14.md', cwd: '/work/example-repo-wt', resume: false },
      {
        ...agyEnv(runner),
        agySettingsFor: (cwd) => {
          asked.push(cwd);
          return '/work/example-repo/.git/dispatch-agy-settings-example-repo-wt.json';
        },
      },
    );
    expect(asked).toEqual(['/work/example-repo-wt']);
    const start = calls.find((c) => c.args[1] === 'start');
    expect(start?.args.slice(-2)).toEqual(['--settings', '/work/example-repo/.git/dispatch-agy-settings-example-repo-wt.json']);
  });
});

describe('dispatch: selecting a non-default row', () => {
  const MULTI_ROLES: Record<'builder' | 'runtime-check', RoleConfig[]> = {
    builder: [
      { kind: 'agy', model: 'fixture-neon-medium' },
      { kind: 'claude', model: 'fixture-opus', when: 'fallback: Neon out of quota' },
      { kind: 'cursor', model: 'fixture-neon-medium', when: 'Cursor chosen for a build' },
      { kind: 'grok', model: 'fixture-grok-low', effort: 'low', when: 'a small ticket' },
    ],
    'runtime-check': [{ kind: 'grok', model: 'fixture-grok', effort: 'medium' }],
  };

  function createReadyRunner() {
    let reads = 0;
    let gets = 0;
    return createFakeRunner(({ command, args }) => {
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'split') {
        return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: 'w7:p2' } } }), stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'agent' && args[1] === 'get') {
        gets += 1;
        return {
          ok: true,
          stdout: JSON.stringify({ result: { agent: { name: args[2], pane_id: 'w7:p2', state_change_seq: gets } } }),
          stderr: '',
        };
      }
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'read') {
        reads += 1;
        return { ok: true, stdout: reads === 1 ? 'ready > ' : 'ready > brief-16.md', stderr: '' };
      }
      return { ok: true, stdout: '{}', stderr: '' };
    });
  }

  it('--row 1 starts the second row\'s harness and model and names its `when` in the result', async () => {
    const { runner, calls } = createReadyRunner();
    const result = await dispatch(
      { role: 'builder', name: 'as-16', briefFile: '/tmp/brief-16.md', cwd: '/work/example-repo', row: 1, resume: false },
      { roles: MULTI_ROLES, repoRoot: '/work/example-repo', runner, delay: async () => {} },
    );

    expect(result).toEqual({
      status: 'prompted',
      paneId: 'w7:p2',
      agent: 'as-16',
      role: 'builder',
      model: 'fixture-opus',
      when: 'fallback: Neon out of quota',
      label: 'as-16: builder (fixture-opus)',
      cwd: '/work/example-repo',
      confirmed: true,
      working: true,
    });
    const start = calls.find((c) => c.args[1] === 'start');
    expect(start?.args).toEqual([
      'agent', 'start', 'as-16', '--kind', 'claude', '--pane', 'w7:p2', '--', '--model', 'fixture-opus',
    ]);
  });

  it('--model starts the uniquely matching row and names its `when` in the result', async () => {
    const { runner, calls } = createReadyRunner();
    const result = await dispatch(
      { role: 'builder', name: 'as-16', briefFile: '/tmp/brief-16.md', cwd: '/work/example-repo', model: 'fixture-grok-low', resume: false },
      { roles: MULTI_ROLES, repoRoot: '/work/example-repo', runner, delay: async () => {} },
    );

    expect(result.status).toBe('prompted');
    expect(result.model).toBe('fixture-grok-low');
    expect(result.when).toBe('a small ticket');
    expect(result.label).toBe('as-16: builder (fixture-grok-low)');
    const start = calls.find((c) => c.args[1] === 'start');
    expect(start?.args).toEqual([
      'agent', 'start', 'as-16', '--kind', 'grok', '--pane', 'w7:p2', '--', '--model', 'fixture-grok', '--effort', 'low',
    ]);
  });

  it('errors with the role\'s row list when --row is out of range, or --model has no match or two matches', async () => {
    const { runner } = createReadyRunner();
    const env = { roles: MULTI_ROLES, repoRoot: '/work/example-repo', runner, delay: async () => {} };

    await expect(
      dispatch({ role: 'builder', name: 'as-16', briefFile: '/tmp/brief-16.md', row: 4, resume: false }, env),
    ).rejects.toThrow(/\[0\] agy fixture-neon-medium[\s\S]*\[1\] claude fixture-opus[\s\S]*\[3\] grok fixture-grok-low/);

    await expect(
      dispatch({ role: 'builder', name: 'as-16', briefFile: '/tmp/brief-16.md', model: 'no-such-model', resume: false }, env),
    ).rejects.toThrow(/no row[\s\S]*\[0\] agy fixture-neon-medium[\s\S]*\[1\] claude fixture-opus/);

    await expect(
      dispatch({ role: 'builder', name: 'as-16', briefFile: '/tmp/brief-16.md', model: 'fixture-neon-medium', resume: false }, env),
    ).rejects.toThrow(/matches 2 rows[\s\S]*--row[\s\S]*\[0\] agy fixture-neon-medium[\s\S]*\[2\] cursor fixture-neon-medium/);
  });

  it('refuses a selected row whose harness is human', () => {
    expect(() =>
      selectRoleRow('builder', [{ kind: 'agy', model: 'm' }, { kind: 'human', model: 'none', when: 'manual' }], { row: 1 }),
    ).toThrow(/human/);
  });
});

// Captured from Grok Build 2.0.6/2.0.7 [unified] in Herdr on the PC (2026-12-01).
const GROK_TRUST_DIALOG_TEXT = [
  '  /tmp/grok-trust-probe',
  '  Do you trust the contents of this directory?',
  '              /tmp/grok-trust-probe',
  'Grok Build may run or modify contents in this dir',
  '             posing security risks.',
  '          Yes, proceed                 y',
  '          No, quit                     n',
  '                    Grok Build  2.0.6 [unified]',
].join('\n');

const GROK_READY_TEXT = [
  '  Welcome to the new Grok Build!',
  '  ╭───────────────────────────────────────────╮',
  '  │ ❯                                         │',
  '  ╰──────────── Grok 4.7 (low) · auto-review ─╯',
  '                    Grok Build  2.0.7 [unified]',
].join('\n');

const GROK_WORKING_TEXT = [
  '   ⠦ Thinking…                      3.0s [stop]',
  '  ╭───────────────────────────────────────────╮',
  '  │ ❯                                         │',
  '  ╰──────────── Grok 4.7 (low) · auto-review ─╯',
  '  Shift+Tab:mode  │  Ctrl+c:cancel    [unified]',
].join('\n');

describe('dispatch: Grok Build (grok) harness and cursor refusal', () => {
  it('refuses a cursor row before starting anything, naming cursor-agent and the grok channel', async () => {
    expect(() => selectRoleRow('runtime-check', { kind: 'cursor', model: 'grok-4.7-medium' })).toThrow(
      /cursor-agent[\s\S]*grok channel/i,
    );

    const { runner, calls } = createFakeRunner(() => ({ ok: true, stdout: '{}', stderr: '' }));
    await expect(
      dispatch(
        { role: 'runtime-check', name: 'bc-1', briefFile: '/tmp/b.md', cwd: '/r', resume: false },
        {
          roles: {
            builder: { kind: 'agy', model: 'gemini-4-neon-medium' },
            'runtime-check': { kind: 'cursor', model: 'grok-4.7-medium' },
          },
          repoRoot: '/r',
          runner,
          delay: async () => {},
        },
      ),
    ).rejects.toThrow(/cursor-agent[\s\S]*grok channel/i);
    expect(calls).toHaveLength(0);
  });

  it('passes bare model slug and --effort for grok, splits any effort suffix, and never passes --trust', () => {
    expect(harnessStartArgs({ kind: 'grok', model: 'grok-4.7', effort: 'medium' })).toEqual([
      '--model', 'grok-4.7', '--effort', 'medium',
    ]);
    expect(harnessStartArgs({ kind: 'grok', model: 'grok-4.7', effort: 'default' })).toEqual([
      '--model', 'grok-4.7',
    ]);
    expect(harnessStartArgs({ kind: 'grok', model: 'grok-4.7-low' })).toEqual([
      '--model', 'grok-4.7', '--effort', 'low',
    ]);
    expect(harnessStartArgs({ kind: 'grok', model: 'grok-4.7', effort: 'medium' })).not.toContain('--trust');
  });

  it('matches captured Grok Build trust dialog text and does not false-match ready or working screens', () => {
    expect(isWorkspaceTrustDialog(GROK_TRUST_DIALOG_TEXT)).toBe(true);
    expect(isWorkspaceTrustDialog(GROK_READY_TEXT)).toBe(false);
    expect(isWorkspaceTrustDialog(GROK_WORKING_TEXT)).toBe(false);
  });

  it('does not send Esc when a grok pane shows "esc to dismiss"', async () => {
    let reads = 0;
    let gets = 0;
    const { runner, calls } = createFakeRunner(({ command, args }) => {
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'split') {
        return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: 'w9:p3' } } }), stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'read') {
        reads += 1;
        const text = reads === 1 ? `esc to dismiss\n${GROK_READY_TEXT}` : `${GROK_READY_TEXT}\nbrief-25.md`;
        return { ok: true, stdout: text, stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'agent' && args[1] === 'get') {
        gets += 1;
        return { ok: true, stdout: JSON.stringify({ result: { agent: { pane_id: 'w9:p3', state_change_seq: gets } } }), stderr: '' };
      }
      return { ok: true, stdout: '{}', stderr: '' };
    });
    const result = await dispatch(
      { role: 'builder', name: 'b25', briefFile: '/tmp/brief-25.md', cwd: '/work/example-repo', resume: false },
      { roles: ROLES, repoRoot: '/work/example-repo', runner, delay: async () => {} },
    );
    expect(result.status).toBe('prompted');
    expect(calls.some((c) => c.args[1] === 'send-keys' || c.args.includes('esc'))).toBe(false);
  });

  it('answers Grok Build trust dialog with y in a worktree dispatch made, then prompts', async () => {
    let reads = 0;
    let gets = 0;
    const { runner, calls } = createFakeRunner(({ command, args }) => {
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'split') {
        return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: 'w9:p1' } } }), stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'read') {
        reads += 1;
        const text = reads === 1 ? GROK_TRUST_DIALOG_TEXT : reads === 2 ? GROK_READY_TEXT : `${GROK_WORKING_TEXT}\nbrief-17.md`;
        return { ok: true, stdout: text, stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'agent' && args[1] === 'get') {
        gets += 1;
        return {
          ok: true,
          stdout: JSON.stringify({ result: { agent: { name: 'bc-wt', pane_id: 'w9:p1', state_change_seq: gets } } }),
          stderr: '',
        };
      }
      return { ok: true, stdout: '{}', stderr: '' };
    });

    const result = await dispatch(
      { role: 'runtime-check', name: 'bc-wt', briefFile: '/tmp/brief-17.md', worktree: 'as-17-check', resume: false },
      { roles: ROLES, repoRoot: '/work/example-repo', runner, delay: async () => {} },
    );

    expect(result.status).toBe('prompted');
    expect(calls.find((c) => c.args[0] === 'pane' && c.args[1] === 'send-keys')?.args).toEqual([
      'pane', 'send-keys', 'w9:p1', 'y',
    ]);
    expect(calls.some((c) => c.args[0] === 'agent' && c.args[1] === 'prompt')).toBe(true);
  });

  it('handles Herdr agent_not_ready for grok: hands back trust on the trust dialog, throws on an unrecognised screen', async () => {
    const startNotReady = {
      ok: false,
      stdout: '',
      stderr: JSON.stringify({ error: { code: 'agent_not_ready', message: 'agent did not become ready' } }),
    };

    const trustRunner = createFakeRunner(({ command, args }) => {
      if (command === 'herdr' && args[1] === 'split') {
        return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: 'w9:p2' } } }), stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'agent' && args[1] === 'start') return startNotReady;
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'read') {
        return { ok: true, stdout: GROK_TRUST_DIALOG_TEXT, stderr: '' };
      }
      return { ok: true, stdout: '{}', stderr: '' };
    });

    const trustRes = await dispatch(
      { role: 'runtime-check', name: 'bc-nr', briefFile: '/tmp/brief-17.md', cwd: '/work/example-repo', resume: false },
      { roles: ROLES, repoRoot: '/work/example-repo', runner: trustRunner.runner, delay: async () => {} },
    );
    expect(trustRes.status).toBe('trust');
    expect(trustRes.message).toMatch(/Grok Build's trust dialog is up in pane w9:p2/);
    expect(trustRes.paneTail).toContain('Yes, proceed                 y');

    const failRunner = createFakeRunner(({ command, args }) => {
      if (command === 'herdr' && args[1] === 'split') {
        return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: 'w9:p3' } } }), stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'agent' && args[1] === 'start') return startNotReady;
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'read') {
        return { ok: true, stdout: 'Error: authentication failed', stderr: '' };
      }
      return { ok: true, stdout: '{}', stderr: '' };
    });

    await expect(
      dispatch(
        { role: 'runtime-check', name: 'bc-fail', briefFile: '/tmp/brief-17.md', cwd: '/work/example-repo', resume: false },
        { roles: ROLES, repoRoot: '/work/example-repo', runner: failRunner.runner, delay: async () => {} },
      ),
    ).rejects.toThrow(/herdr agent start failed/);
  });
});

describe('dispatch: trust-ladder rung in pane label and result', () => {
  it('formats paneLabel with the rung when present and keeps today\'s form when absent (Cursor row)', () => {
    expect(paneLabel('as-15', 'builder', 'gemini-4-neon-medium', 'standard')).toBe(
      'as-15: builder (gemini-4-neon-medium, standard)',
    );
    expect(paneLabel('as-15', 'builder', 'gemini-4-neon-medium')).toBe('as-15: builder (gemini-4-neon-medium)');
  });

  it('renames the pane with the rung and returns it in the JSON result for a rated row', async () => {
    let reads = 0;
    let gets = 0;
    const { runner, calls } = createFakeRunner(({ command, args }) => {
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'split') {
        return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: 'w9:p4' } } }), stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'read') {
        reads += 1;
        return { ok: true, stdout: reads === 1 ? 'ready' : 'working on brief-tl02.md', stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'agent' && args[1] === 'get') {
        gets += 1;
        return {
          ok: true,
          stdout: JSON.stringify({ result: { agent: { name: 'as-15', pane_id: 'w9:p4', state_change_seq: gets } } }),
          stderr: '',
        };
      }
      return { ok: true, stdout: '{}', stderr: '' };
    });

    const result = await dispatch(
      { role: 'builder', name: 'as-15', briefFile: '/tmp/brief-tl02.md', cwd: '/work/example-repo', resume: false },
      {
        roles: {
          builder: { kind: 'agy', model: 'gemini-4-neon-medium', rung: 'standard' },
          'runtime-check': { kind: 'grok', model: 'grok-4.7', effort: 'medium', rung: 'supervised' },
        },
        agySettingsPath: '/tmp/agy-settings.json',
        repoRoot: '/work/example-repo',
        runner,
        delay: async () => {},
      },
    );

    expect(result.status).toBe('prompted');
    expect(result.rung).toBe('standard');
    expect(result.label).toBe('as-15: builder (gemini-4-neon-medium, standard)');
    expect(calls.find((c) => c.command === 'herdr' && c.args[0] === 'pane' && c.args[1] === 'rename')?.args).toEqual([
      'pane',
      'rename',
      'w9:p4',
      'as-15: builder (gemini-4-neon-medium, standard)',
    ]);
  });

  it('keeps the unrated pane label and omits rung from the result when a row has no rung', async () => {
    let reads = 0;
    let gets = 0;
    const { runner, calls } = createFakeRunner(({ command, args }) => {
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'split') {
        return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: 'w9:p5' } } }), stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'read') {
        reads += 1;
        return { ok: true, stdout: reads === 1 ? 'ready' : 'working on brief-tl02.md', stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'agent' && args[1] === 'get') {
        gets += 1;
        return {
          ok: true,
          stdout: JSON.stringify({ result: { agent: { name: 'unrated-1', pane_id: 'w9:p5', state_change_seq: gets } } }),
          stderr: '',
        };
      }
      return { ok: true, stdout: '{}', stderr: '' };
    });

    const result = await dispatch(
      { role: 'builder', name: 'unrated-1', briefFile: '/tmp/brief-tl02.md', cwd: '/work/example-repo', resume: false },
      { roles: ROLES, repoRoot: '/work/example-repo', runner, delay: async () => {} },
    );

    expect(result.status).toBe('prompted');
    expect(result.rung).toBeUndefined();
    expect('rung' in result).toBe(false);
    expect(result.label).toBe('unrated-1: builder (fixture-grok)');
    expect(calls.find((c) => c.command === 'herdr' && c.args[0] === 'pane' && c.args[1] === 'rename')?.args).toEqual([
      'pane',
      'rename',
      'w9:p5',
      'unrated-1: builder (fixture-grok)',
    ]);
  });
});

describe('dispatch: a builder pane in its lane\'s builders tab', () => {
  it('parses --lane for a builder, upper-cases a letter, and refuses it for other roles, with --resume, or malformed', () => {
    expect(parseDispatchArgs(['builder', 'as-21', 'brief.md', '--lane', 'a'])).toEqual({
      role: 'builder',
      name: 'as-21',
      briefFile: 'brief.md',
      lane: 'A',
      resume: false,
    });
    expect(() => parseDispatchArgs(['runtime-check', 'bc', 'brief.md', '--lane', 'A'])).toThrow(/chiefs' tab/);
    expect(() => parseDispatchArgs(['--resume', 'as-21', 'builder', 'brief.md', '--lane', 'A'])).toThrow(/--resume/);
    expect(() => parseDispatchArgs(['builder', 'as-21', 'brief.md', '--lane'])).toThrow(/--lane requires/);
    expect(() => parseDispatchArgs(['builder', 'as-21', 'brief.md', '--lane', 'A builders'])).toThrow(/--lane/);
    const withWorkspace = parseDispatchArgs(['builder', 'as-42', 'brief.md', '--workspace', 'example-repo']);
    expect(isCheckArgs(withWorkspace)).toBe(false);
    expect(isHelpArgs(withWorkspace)).toBe(false);
    if (!isCheckArgs(withWorkspace) && !isHelpArgs(withWorkspace)) {
      expect(withWorkspace.workspace).toBe('example-repo');
    }
    expect(() => parseDispatchArgs(['builder', 'as-42', 'brief.md', '--workspace'])).toThrow(/--workspace requires/);
    expect(laneTabLabel('A')).toBe('Lane A builders');
  });

  const TABS = {
    result: {
      tabs: [
        { label: 'cos-agy', tab_id: 'wF:t8', workspace_id: 'wF' },
        { label: 'Lane A builders', tab_id: 'wF:tF', workspace_id: 'wF' },
        { label: 'Lane B builders', tab_id: 'wF:tG', workspace_id: 'wF' },
      ],
    },
  };
  const PANES = {
    result: {
      panes: [
        { pane_id: 'wF:pX', tab_id: 'wF:t8', workspace_id: 'wF' },
        { pane_id: 'wF:p21', tab_id: 'wF:tF', workspace_id: 'wF' },
        { pane_id: 'wF:p22', tab_id: 'wF:tF', workspace_id: 'wF' },
        { pane_id: 'wF:p10', tab_id: 'wF:tG', workspace_id: 'wF' },
      ],
    },
  };

  function laneRunner(tabs: unknown, newPane: string) {
    let reads = 0;
    let gets = 0;
    return createFakeRunner(({ command, args }) => {
      if (command !== 'herdr') return { ok: true, stdout: '', stderr: '' };
      const [noun, verb] = args;
      if (noun === 'pane' && verb === 'get') {
        return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: args[2], tab_id: 'wF:t8', workspace_id: 'wF' } } }), stderr: '' };
      }
      if (noun === 'tab' && verb === 'list') return { ok: true, stdout: JSON.stringify(tabs), stderr: '' };
      if (noun === 'pane' && verb === 'list') return { ok: true, stdout: JSON.stringify(PANES), stderr: '' };
      if (noun === 'tab' && verb === 'create') {
        return { ok: true, stdout: JSON.stringify({ result: { tab: { tab_id: 'wF:tH' }, root_pane: { pane_id: newPane } } }), stderr: '' };
      }
      if (noun === 'pane' && verb === 'split') {
        return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: newPane } } }), stderr: '' };
      }
      if (noun === 'pane' && verb === 'read') {
        reads += 1;
        return { ok: true, stdout: reads === 1 ? 'ready' : 'working on brief.md', stderr: '' };
      }
      if (noun === 'agent' && verb === 'get') {
        gets += 1;
        return { ok: true, stdout: JSON.stringify({ result: { agent: { pane_id: newPane, state_change_seq: gets } } }), stderr: '' };
      }
      return { ok: true, stdout: '{}', stderr: '' };
    });
  }

  const laneArgs = (lane: string) => ({
    role: 'builder' as const,
    name: 'as-21',
    briefFile: '/tmp/brief.md',
    cwd: '/work/example-repo-as-21',
    lane,
    resume: false,
  });

  it('splits the last pane of the existing lane tab in the caller\'s workspace, never the caller\'s own tab', async () => {
    const { runner, calls } = laneRunner(TABS, 'wF:p23');
    const result = await dispatch(laneArgs('A'), {
      roles: ROLES,
      repoRoot: '/work/example-repo',
      runner,
      callerPaneId: 'wF:pX',
      delay: async () => {},
    });

    expect(result.status).toBe('prompted');
    expect(result.paneId).toBe('wF:p23');
    expect(result.tab).toBe('Lane A builders');
    const herdr = calls.filter((c) => c.command === 'herdr').map((c) => c.args);
    expect(herdr.slice(0, 6)).toEqual([
      ['pane', 'get', 'wF:pX'],
      ['tab', 'list', '--workspace', 'wF'],
      ['pane', 'list', '--workspace', 'wF'],
      ['pane', 'split', 'wF:p22', '--direction', 'right', '--cwd', '/work/example-repo-as-21', '--no-focus', '--env', 'GIT_PAGER=cat', '--env', 'CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION=false'],
      ['tab', 'rename', 'wF:tF', 'Lane A builders'],
      ['pane', 'rename', 'wF:p23', 'as-21: builder (fixture-grok)'],
    ]);
    expect(herdr.some((a) => a.includes('--current'))).toBe(false);
    expect(herdr.find((a) => a[0] === 'agent' && a[1] === 'start')).toContain('wF:p23');
  });

  it('creates the lane tab, unfocused, when it is missing, and starts the agent in its root pane', async () => {
    const { runner, calls } = laneRunner({ result: { tabs: [TABS.result.tabs[0]] } }, 'wF:p30');
    const result = await dispatch(laneArgs('B'), {
      roles: ROLES,
      repoRoot: '/work/example-repo',
      runner,
      callerPaneId: 'wF:pX',
      delay: async () => {},
    });

    expect(result.status).toBe('prompted');
    expect(result.paneId).toBe('wF:p30');
    const herdr = calls.filter((c) => c.command === 'herdr').map((c) => c.args);
    expect(herdr.slice(0, 5)).toEqual([
      ['pane', 'get', 'wF:pX'],
      ['tab', 'list', '--workspace', 'wF'],
      ['tab', 'create', '--workspace', 'wF', '--cwd', '/work/example-repo-as-21', '--label', 'Lane B builders', '--no-focus', '--env', 'GIT_PAGER=cat', '--env', 'CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION=false'],
      ['tab', 'rename', 'wF:tH', 'Lane B builders'],
      ['pane', 'rename', 'wF:p30', 'as-21: builder (fixture-grok)'],
    ]);
    expect(herdr.some((a) => a[0] === 'pane' && a[1] === 'split')).toBe(false);
  });

  it('joins a hand-made tab whose label differs only in case, instead of making a second one', async () => {
    const tabs = { result: { tabs: [{ label: 'lane a Builders', tab_id: 'wF:tF', workspace_id: 'wF' }] } };
    const { runner, calls } = laneRunner(tabs, 'wF:p23');
    await dispatch(laneArgs('A'), { roles: ROLES, repoRoot: '/work/example-repo', runner, callerPaneId: 'wF:pX', delay: async () => {} });
    const herdr = calls.filter((c) => c.command === 'herdr').map((c) => c.args);
    expect(herdr.some((a) => a[0] === 'tab' && a[1] === 'create')).toBe(false);
    expect(herdr).toContainEqual(['pane', 'split', 'wF:p22', '--direction', 'right', '--cwd', '/work/example-repo-as-21', '--no-focus', '--env', 'GIT_PAGER=cat', '--env', 'CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION=false']);
  });

  it('records the lane pane in the trust slot, so a parallel dispatch waits on it', async () => {
    let content: string | null = null;
    const slot: TrustSlotStore = {
      tryCreate: (c) => (content === null ? ((content = c), true) : false),
      read: () => content,
      write: (c) => {
        content = c;
      },
      removeIf: (c) => {
        if (content === c) content = null;
      },
    };
    const writes: string[] = [];
    const watched: TrustSlotStore = { ...slot, write: (c) => (writes.push(c), slot.write(c)) };
    const { runner } = laneRunner(TABS, 'wF:p23');
    await dispatch(laneArgs('A'), {
      roles: ROLES,
      repoRoot: '/work/example-repo',
      runner,
      callerPaneId: 'wF:pX',
      slot: watched,
      pid: 1,
      isProcessAlive: () => true,
      delay: async () => {},
    });
    expect(writes.map((w) => JSON.parse(w).paneId)).toContain('wF:p23');
  });
});

describe('dispatch: the workspace is resolved before a pane is placed', () => {
  const repo = '/work/example-repo';

  function placeRunner(script: {
    workspaces: { workspace_id: string; label: string }[];
    panes?: Record<string, { pane_id: string; cwd?: string; tab_id?: string; workspace_id?: string }[]>;
    /** When set, every `herdr pane list` returns this instead of `panes`. */
    paneList?: RunResult;
    tabs?: Record<string, { label: string; tab_id: string; workspace_id: string }[]>;
    newPane?: string;
    paneGet?: RunResult;
  }) {
    let reads = 0;
    let gets = 0;
    const newPane = script.newPane ?? 'wJ:p30';
    return createFakeRunner(({ command, args }) => {
      if (command !== 'herdr') return { ok: true, stdout: '', stderr: '' };
      const [noun, verb] = args;
      if (noun === 'pane' && verb === 'get') return script.paneGet ?? { ok: false, stdout: '', stderr: 'pane_not_found' };
      if (noun === 'workspace' && verb === 'list') {
        return { ok: true, stdout: JSON.stringify({ result: { workspaces: script.workspaces } }), stderr: '' };
      }
      if (noun === 'pane' && verb === 'list') {
        if (script.paneList) return script.paneList;
        return { ok: true, stdout: JSON.stringify({ result: { panes: script.panes?.[args[3]] ?? [] } }), stderr: '' };
      }
      if (noun === 'tab' && verb === 'list') {
        return { ok: true, stdout: JSON.stringify({ result: { tabs: script.tabs?.[args[3]] ?? [] } }), stderr: '' };
      }
      if (noun === 'tab' && verb === 'create') {
        return {
          ok: true,
          stdout: JSON.stringify({ result: { tab: { tab_id: `${args[3]}:tH` }, root_pane: { pane_id: newPane } } }),
          stderr: '',
        };
      }
      if (noun === 'pane' && verb === 'split') {
        return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: newPane } } }), stderr: '' };
      }
      if (noun === 'pane' && verb === 'read') {
        reads += 1;
        return { ok: true, stdout: reads === 1 ? 'ready' : 'working on brief.md', stderr: '' };
      }
      if (noun === 'agent' && verb === 'get') {
        gets += 1;
        return { ok: true, stdout: JSON.stringify({ result: { agent: { pane_id: newPane, state_change_seq: gets } } }), stderr: '' };
      }
      return { ok: true, stdout: '{}', stderr: '' };
    }, { workspaceList: 'handler' });
  }

  const laneStart = (extra: { workspace?: string; worktree?: string; cwd?: string } = {}) => ({
    role: 'builder' as const,
    name: 'as-42',
    briefFile: '/tmp/brief.md',
    cwd: extra.cwd ?? '/work/example-repo-as-42',
    lane: 'A',
    resume: false,
    ...(extra.workspace !== undefined ? { workspace: extra.workspace } : {}),
    ...(extra.worktree !== undefined ? { worktree: extra.worktree, cwd: undefined } : {}),
  });

  function herdrOf(calls: CommandCall[]): string[][] {
    return calls.filter((c) => c.command === 'herdr').map((c) => c.args);
  }

  function assertPlacementsScoped(argsList: string[][], workspace: string) {
    const placements = argsList.filter(
      (a) => (a[0] === 'tab' && a[1] === 'create') || (a[0] === 'pane' && a[1] === 'split'),
    );
    expect(placements.length).toBeGreaterThan(0);
    for (const args of placements) {
      if (args[0] === 'tab' && args[1] === 'create') {
        expect(args[args.indexOf('--workspace') + 1]).toBe(workspace);
      }
      if (args[0] === 'pane' && args[1] === 'split') {
        expect(args[2].startsWith(`${workspace}:`)).toBe(true);
        expect(args).not.toContain('--current');
      }
    }
  }

  it('with no caller pane and no flag, puts the lane tab in the one example-repo workspace', async () => {
    const { runner, calls } = placeRunner({
      workspaces: [
        { workspace_id: 'wG', label: 'herdr-nakama' },
        { workspace_id: 'wJ', label: 'example-repo' },
      ],
      panes: { wG: [{ pane_id: 'wG:p1', cwd: '/tmp/nakama', workspace_id: 'wG' }] },
      tabs: { wG: [{ label: 'Lane A builders', tab_id: 'wG:tF', workspace_id: 'wG' }] },
    });
    const result = await dispatch(
      { ...laneStart({ worktree: 'billing-42' }), cwd: undefined },
      { roles: ROLES, repoRoot: repo, runner, delay: async () => {} },
    );
    expect(result.status).toBe('prompted');
    const listAt = calls.findIndex((c) => c.command === 'herdr' && c.args[0] === 'workspace');
    const gitAt = calls.findIndex((c) => c.command === 'git');
    expect(listAt).toBeGreaterThanOrEqual(0);
    expect(gitAt).toBeGreaterThan(listAt);
    const herdr = herdrOf(calls);
    expect(herdr.some((a) => a[0] === 'pane' && a[1] === 'list' && a[3] === 'wG')).toBe(false);
    expect(herdr).toContainEqual(['tab', 'list', '--workspace', 'wJ']);
    expect(herdr.some((a) => a[0] === 'tab' && a[1] === 'list' && a[3] !== 'wJ')).toBe(false);
    expect(herdr.some((a) => a[0] === 'pane' && a[1] === 'split')).toBe(false);
    assertPlacementsScoped(herdr, 'wJ');
  });

  it('refuses before any git command when no workspace matches, naming the workspaces it saw', async () => {
    const { runner, calls } = placeRunner({
      workspaces: [
        { workspace_id: 'wG', label: 'herdr-nakama' },
        { workspace_id: 'wH', label: 'other' },
      ],
      panes: {
        wG: [{ pane_id: 'wG:p1', cwd: '/tmp/nakama', workspace_id: 'wG' }],
        wH: [{ pane_id: 'wH:p1', cwd: '/work/example-repo-as-42', workspace_id: 'wH' }],
      },
    });
    const result = await dispatch(laneStart({ worktree: 'billing-42' }), {
      roles: ROLES,
      repoRoot: repo,
      runner,
      delay: async () => {},
    });
    expect(result.status).toBe('error');
    expect(result.message).toContain('wG "herdr-nakama"');
    expect(result.message).toContain('wH "other"');
    expect(result.message).toContain('--workspace');
    expect(calls.some((c) => c.command === 'git')).toBe(false);
  });

  it('refuses before any git command when more than one workspace matches', async () => {
    const { runner, calls } = placeRunner({
      workspaces: [
        { workspace_id: 'wJ', label: 'example-repo' },
        { workspace_id: 'wK', label: 'example-repo' },
      ],
    });
    const result = await dispatch(laneStart({ worktree: 'billing-42' }), {
      roles: ROLES,
      repoRoot: repo,
      runner,
      delay: async () => {},
    });
    expect(result.status).toBe('error');
    expect(result.message).toContain('wJ "example-repo"');
    expect(result.message).toContain('wK "example-repo"');
    expect(result.message).toContain('--workspace');
    expect(calls.some((c) => c.command === 'git')).toBe(false);
  });

  it('uses the one workspace whose pane cwd is under the repo when none is labeled example-repo', async () => {
    const { runner, calls } = placeRunner({
      workspaces: [{ workspace_id: 'wN', label: 'notes' }],
      panes: { wN: [{ pane_id: 'wN:p1', cwd: '/work/example-repo/docs', workspace_id: 'wN' }] },
    });
    const result = await dispatch(laneStart(), {
      roles: ROLES,
      repoRoot: repo,
      runner,
      delay: async () => {},
    });
    expect(result.status).toBe('prompted');
    assertPlacementsScoped(herdrOf(calls), 'wN');
  });

  it('a --workspace label selects that workspace and does not join a lane tab in another', async () => {
    const { runner, calls } = placeRunner({
      workspaces: [
        { workspace_id: 'wG', label: 'herdr-nakama' },
        { workspace_id: 'wJ', label: 'example-repo' },
      ],
      tabs: { wG: [{ label: 'Lane A builders', tab_id: 'wG:tF', workspace_id: 'wG' }] },
    });
    const result = await dispatch(laneStart({ workspace: 'example-repo' }), {
      roles: ROLES,
      repoRoot: repo,
      runner,
      delay: async () => {},
    });
    expect(result.status).toBe('prompted');
    const herdr = herdrOf(calls);
    expect(herdr.some((a) => a[0] === 'pane' && a[1] === 'list')).toBe(false);
    expect(herdr.some((a) => a[0] === 'pane' && a[1] === 'split')).toBe(false);
    assertPlacementsScoped(herdr, 'wJ');
  });

  it('refuses when the caller pane and --workspace name different workspaces, naming both', async () => {
    const { runner, calls } = placeRunner({
      workspaces: [{ workspace_id: 'wJ', label: 'example-repo' }],
      paneGet: {
        ok: true,
        stdout: JSON.stringify({ result: { pane: { pane_id: 'wF:pX', workspace_id: 'wF' } } }),
        stderr: '',
      },
    });
    const result = await dispatch(laneStart({ workspace: 'example-repo', worktree: 'billing-42' }), {
      roles: ROLES,
      repoRoot: repo,
      runner,
      callerPaneId: 'wF:pX',
      delay: async () => {},
    });
    expect(result.status).toBe('error');
    expect(result.message).toContain('wF');
    expect(result.message).toContain('wJ "example-repo"');
    expect(result.message).toContain('--workspace');
    expect(calls.some((c) => c.command === 'git')).toBe(false);
    expect(herdrOf(calls).some((a) => a[0] === 'tab' && a[1] === 'create')).toBe(false);
    expect(herdrOf(calls).some((a) => a[0] === 'pane' && a[1] === 'split')).toBe(false);
  });

  it('proceeds when the caller pane and --workspace name the same workspace', async () => {
    const { runner, calls } = placeRunner({
      workspaces: [{ workspace_id: 'wJ', label: 'example-repo' }],
      paneGet: {
        ok: true,
        stdout: JSON.stringify({ result: { pane: { pane_id: 'wJ:pX', workspace_id: 'wJ' } } }),
        stderr: '',
      },
      tabs: { wJ: [{ label: 'Lane A builders', tab_id: 'wJ:tF', workspace_id: 'wJ' }] },
      panes: { wJ: [{ pane_id: 'wJ:p22', tab_id: 'wJ:tF', workspace_id: 'wJ', cwd: repo }] },
      newPane: 'wJ:p23',
    });
    const result = await dispatch(laneStart({ workspace: 'example-repo' }), {
      roles: ROLES,
      repoRoot: repo,
      runner,
      callerPaneId: 'wJ:pX',
      delay: async () => {},
    });
    expect(result.status).toBe('prompted');
    const herdr = herdrOf(calls);
    expect(herdr).toContainEqual(['tab', 'list', '--workspace', 'wJ']);
    expect(herdr).toContainEqual([
      'pane',
      'split',
      'wJ:p22',
      '--direction',
      'right',
      '--cwd',
      '/work/example-repo-as-42',
      '--no-focus',
      '--env',
      'GIT_PAGER=cat',
      '--env',
      'CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION=false',
    ]);
  });

  it('refuses when --workspace matches no workspace, before any git command', async () => {
    const { runner, calls } = placeRunner({
      workspaces: [{ workspace_id: 'wJ', label: 'example-repo' }],
    });
    const result = await dispatch(laneStart({ workspace: 'missing', worktree: 'billing-42' }), {
      roles: ROLES,
      repoRoot: repo,
      runner,
      delay: async () => {},
    });
    expect(result.status).toBe('error');
    expect(result.message).toContain('missing');
    expect(result.message).toContain('wJ "example-repo"');
    expect(result.message).toContain('--workspace');
    expect(calls.some((c) => c.command === 'git')).toBe(false);
  });

  it('refuses when --workspace matches more than one workspace, before any git command', async () => {
    const { runner, calls } = placeRunner({
      workspaces: [
        { workspace_id: 'wJ', label: 'example-repo' },
        { workspace_id: 'wK', label: 'example-repo' },
      ],
    });
    const result = await dispatch(laneStart({ workspace: 'example-repo', worktree: 'billing-42' }), {
      roles: ROLES,
      repoRoot: repo,
      runner,
      delay: async () => {},
    });
    expect(result.status).toBe('error');
    expect(result.message).toContain('wJ "example-repo"');
    expect(result.message).toContain('wK "example-repo"');
    expect(result.message).toContain('--workspace');
    expect(calls.some((c) => c.command === 'git')).toBe(false);
  });

  it('with no caller pane and no lane, splits the last pane in the resolved workspace', async () => {
    const { runner, calls } = placeRunner({
      workspaces: [{ workspace_id: 'wJ', label: 'example-repo' }],
      panes: {
        wJ: [
          { pane_id: 'wJ:p1', cwd: repo, workspace_id: 'wJ' },
          { pane_id: 'wJ:p22', cwd: repo, workspace_id: 'wJ' },
        ],
      },
      newPane: 'wJ:p23',
    });
    const result = await dispatch(
      {
        role: 'builder',
        name: 'as-42',
        briefFile: '/tmp/brief.md',
        cwd: '/work/example-repo-as-42',
        resume: false,
      },
      { roles: ROLES, repoRoot: repo, runner, delay: async () => {} },
    );
    expect(result.status).toBe('prompted');
    const herdr = herdrOf(calls);
    expect(herdr).toContainEqual([
      'pane',
      'split',
      'wJ:p22',
      '--direction',
      'right',
      '--cwd',
      '/work/example-repo-as-42',
      '--no-focus',
      '--env',
      'GIT_PAGER=cat',
      '--env',
      'CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION=false',
    ]);
    expect(herdr.some((a) => a.includes('--current'))).toBe(false);
    assertPlacementsScoped(herdr, 'wJ');
  });

  it('returns a workspace refusal when a pane list fails during resolution', async () => {
    const { runner, calls } = placeRunner({
      workspaces: [{ workspace_id: 'wH', label: 'other' }],
      paneList: { ok: false, stdout: '', stderr: 'herdr down' },
    });
    const result = await dispatch(laneStart({ worktree: 'billing-42' }), {
      roles: ROLES,
      repoRoot: repo,
      runner,
      delay: async () => {},
    });
    expect(result.status).toBe('error');
    expect(result.message).toContain('wH "other"');
    expect(result.message).toContain('--workspace');
    expect(calls.some((c) => c.command === 'git')).toBe(false);
  });

  it('a example-repo label wins over another workspace with a pane under the repo', async () => {
    const { runner, calls } = placeRunner({
      workspaces: [
        { workspace_id: 'wH', label: 'notes' },
        { workspace_id: 'wJ', label: 'example-repo' },
      ],
      panes: { wH: [{ pane_id: 'wH:p1', cwd: repo, workspace_id: 'wH' }] },
    });
    const result = await dispatch(laneStart(), {
      roles: ROLES,
      repoRoot: repo,
      runner,
      delay: async () => {},
    });
    expect(result.status).toBe('prompted');
    const herdr = herdrOf(calls);
    expect(herdr.some((a) => a[0] === 'pane' && a[1] === 'list' && a[3] === 'wH')).toBe(false);
    assertPlacementsScoped(herdr, 'wJ');
  });

  it('when the caller pane has no workspace, logs it and uses the one example-repo workspace', async () => {
    const { runner, calls } = placeRunner({
      workspaces: [{ workspace_id: 'wJ', label: 'example-repo' }],
      paneGet: { ok: false, stdout: '', stderr: 'pane_not_found' },
    });
    const logs: string[] = [];
    const result = await dispatch(laneStart(), {
      roles: ROLES,
      repoRoot: repo,
      runner,
      callerPaneId: 'wF:gone',
      log: (m) => logs.push(m),
      delay: async () => {},
    });
    expect(result.status).toBe('prompted');
    expect(logs.some((m) => m.includes('no workspace for pane wF:gone'))).toBe(true);
    expect(herdrOf(calls)).toContainEqual(['tab', 'list', '--workspace', 'wJ']);
    expect(logs.some((m) => m.includes('every workspace'))).toBe(false);
  });

  it('joins a lane tab only in the resolved workspace, and scopes every tab create and pane split', async () => {
    const { runner, calls } = placeRunner({
      workspaces: [
        { workspace_id: 'wG', label: 'herdr-nakama' },
        { workspace_id: 'wJ', label: 'example-repo' },
      ],
      panes: {
        wG: [{ pane_id: 'wG:p9', cwd: '/tmp/nakama', tab_id: 'wG:tF', workspace_id: 'wG' }],
        wJ: [{ pane_id: 'wJ:p22', cwd: repo, tab_id: 'wJ:tF', workspace_id: 'wJ' }],
      },
      tabs: {
        wG: [{ label: 'Lane A builders', tab_id: 'wG:tF', workspace_id: 'wG' }],
        wJ: [{ label: 'Lane A builders', tab_id: 'wJ:tF', workspace_id: 'wJ' }],
      },
      newPane: 'wJ:p23',
    });
    const result = await dispatch(laneStart(), {
      roles: ROLES,
      repoRoot: repo,
      runner,
      delay: async () => {},
    });
    expect(result.status).toBe('prompted');
    expect(result.paneId).toBe('wJ:p23');
    const herdr = herdrOf(calls);
    expect(herdr).toContainEqual(['tab', 'list', '--workspace', 'wJ']);
    expect(herdr.some((a) => a[0] === 'tab' && a[1] === 'list' && !a.includes('--workspace'))).toBe(false);
    expect(herdr.some((a) => a.includes('wG:p9'))).toBe(false);
    expect(herdr).toContainEqual([
      'pane',
      'split',
      'wJ:p22',
      '--direction',
      'right',
      '--cwd',
      '/work/example-repo-as-42',
      '--no-focus',
      '--env',
      'GIT_PAGER=cat',
      '--env',
      'CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION=false',
    ]);
    assertPlacementsScoped(herdr, 'wJ');
  });
});

describe('dispatch: a lane tab names its ticket', () => {
  it('names the ticket from a --worktree branch ending in -NN, before the brief', () => {
    expect(laneTicket({ worktree: 'billing-35', brief: 'Ticket: docs/plans/search/issues/12-x.md' })).toBe(
      'billing 35',
    );
    expect(laneTicket({ worktree: 'billing-02' })).toBe('billing 02');
  });

  it('falls back to the brief\'s first ticket path, then to none', () => {
    const brief =
      'You are the Builder.\nTicket: docs/plans/billing/issues/02-invoice-totals.md, and see docs/plans/search/issues/12-x.md';
    expect(laneTicket({ worktree: 'scratch', brief })).toBe('billing 02');
    expect(laneTicket({ brief })).toBe('billing 02');
    expect(laneTicket({ worktree: 'scratch', brief: 'no ticket here, see docs/plans/search.md' })).toBeUndefined();
    expect(laneTicket({})).toBeUndefined();
  });

  it('labels the tab with the ticket and the model, or keeps "Lane <X> builders" without a ticket', () => {
    expect(laneTabLabel('A', { ticket: 'billing 02', model: 'grok-4.7' })).toBe(
      'Lane A: billing 02 (grok-4.7)',
    );
    expect(laneTabLabel('A', { model: 'grok-4.7' })).toBe('Lane A builders');
    expect(laneTabLabel('A')).toBe('Lane A builders');
  });

  it('matches a lane\'s tab by the prefix "Lane <X>" then " builders", ":" or the end, in any case', () => {
    expect(matchesLaneTab('Lane B builders', 'B')).toBe(true);
    expect(matchesLaneTab('Lane B: x (y)', 'B')).toBe(true);
    expect(matchesLaneTab('lane b', 'B')).toBe(true);
    expect(matchesLaneTab('LANE b BUILDERS', 'B')).toBe(true);
    expect(matchesLaneTab('Lane BB builders', 'B')).toBe(false);
    expect(matchesLaneTab('Lane BB: x', 'B')).toBe(false);
    expect(matchesLaneTab('Lane C: billing 35 (y)', 'B')).toBe(false);
    expect(matchesLaneTab('Lane B extra', 'B')).toBe(false);
  });

  const PANES = {
    result: {
      panes: [
        { pane_id: 'wF:pX', tab_id: 'wF:t8', workspace_id: 'wF' },
        { pane_id: 'wF:p21', tab_id: 'wF:tF', workspace_id: 'wF' },
        { pane_id: 'wF:p10', tab_id: 'wF:tG', workspace_id: 'wF' },
      ],
    },
  };

  function renameRunner(tabs: unknown[], newPane: string, renameFails = false) {
    let reads = 0;
    let gets = 0;
    return createFakeRunner(({ command, args }) => {
      if (command !== 'herdr') return { ok: true, stdout: '', stderr: '' };
      const [noun, verb] = args;
      if (noun === 'pane' && verb === 'get') {
        return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: args[2], workspace_id: 'wF' } } }), stderr: '' };
      }
      if (noun === 'tab' && verb === 'list') return { ok: true, stdout: JSON.stringify({ result: { tabs } }), stderr: '' };
      if (noun === 'tab' && verb === 'rename' && renameFails) return { ok: false, stdout: '', stderr: 'tab_not_found' };
      if (noun === 'pane' && verb === 'list') return { ok: true, stdout: JSON.stringify(PANES), stderr: '' };
      if (noun === 'tab' && verb === 'create') {
        return { ok: true, stdout: JSON.stringify({ result: { tab: { tab_id: 'wF:tH' }, root_pane: { pane_id: newPane } } }), stderr: '' };
      }
      if (noun === 'pane' && verb === 'split') {
        return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: newPane } } }), stderr: '' };
      }
      if (noun === 'pane' && verb === 'read') {
        reads += 1;
        return { ok: true, stdout: reads === 1 ? 'ready' : 'working on brief.md', stderr: '' };
      }
      if (noun === 'agent' && verb === 'get') {
        gets += 1;
        return { ok: true, stdout: JSON.stringify({ result: { agent: { pane_id: newPane, state_change_seq: gets } } }), stderr: '' };
      }
      return { ok: true, stdout: '{}', stderr: '' };
    });
  }

  const args = (lane: string) => ({
    role: 'builder' as const,
    name: 'as-35',
    briefFile: '/tmp/as35.md',
    worktree: 'billing-35',
    lane,
    resume: false,
  });
  const base = (runner: CommandRunner, logs: string[] = []) => ({
    roles: ROLES,
    repoRoot: '/work/example-repo',
    runner,
    callerPaneId: 'wF:pX',
    log: (m: string) => logs.push(m),
    delay: async () => {},
  });
  const LABEL = 'Lane B: billing 35 (fixture-grok)';

  it('renames a joined tab to the new label, and reports it as the tab', async () => {
    const { runner, calls } = renameRunner([{ label: 'Lane B builders', tab_id: 'wF:tG', workspace_id: 'wF' }], 'wF:p11');
    const result = await dispatch(args('B'), base(runner));
    const herdr = calls.filter((c) => c.command === 'herdr').map((c) => c.args);
    const split = herdr.findIndex((a) => a[0] === 'pane' && a[1] === 'split');
    expect(herdr[split + 1]).toEqual(['tab', 'rename', 'wF:tG', LABEL]);
    expect(result.status).toBe('prompted');
    expect(result.tab).toBe(LABEL);
  });

  it('makes a missing tab with the new label and renames it', async () => {
    const { runner, calls } = renameRunner([], 'wF:p30');
    const result = await dispatch(args('B'), base(runner));
    const herdr = calls.filter((c) => c.command === 'herdr').map((c) => c.args);
    const create = herdr.findIndex((a) => a[0] === 'tab' && a[1] === 'create');
    expect(herdr[create]).toContain(LABEL);
    expect(herdr[create + 1]).toEqual(['tab', 'rename', 'wF:tH', LABEL]);
    expect(result.tab).toBe(LABEL);
  });

  it('joins a hand-renamed tab of the lane instead of making a second one', async () => {
    const { runner, calls } = renameRunner(
      [{ label: 'Lane B: billing 34 (Opus/agy)', tab_id: 'wF:tG', workspace_id: 'wF' }],
      'wF:p11',
    );
    await dispatch(args('B'), base(runner));
    const herdr = calls.filter((c) => c.command === 'herdr').map((c) => c.args);
    expect(herdr.some((a) => a[0] === 'tab' && a[1] === 'create')).toBe(false);
    expect(herdr).toContainEqual(['tab', 'rename', 'wF:tG', LABEL]);
  });

  it('with two tabs for one lane, joins the first and says so in the log', async () => {
    const { runner, calls } = renameRunner(
      [
        { label: 'Lane BB builders', tab_id: 'wF:tZ', workspace_id: 'wF' },
        { label: 'Lane B builders', tab_id: 'wF:tG', workspace_id: 'wF' },
        { label: 'lane b', tab_id: 'wF:tF', workspace_id: 'wF' },
      ],
      'wF:p11',
    );
    const logs: string[] = [];
    await dispatch(args('B'), base(runner, logs));
    const herdr = calls.filter((c) => c.command === 'herdr').map((c) => c.args);
    expect(herdr).toContainEqual(['pane', 'split', 'wF:p10', '--direction', 'right', '--cwd', '/work/example-repo-billing-35', '--no-focus', '--env', 'GIT_PAGER=cat', '--env', 'CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION=false']);
    expect(herdr).toContainEqual(['tab', 'rename', 'wF:tG', LABEL]);
    expect(logs.some((m) => m.includes('2 tabs') && m.includes('Lane B builders') && m.includes('lane b'))).toBe(true);
  });

  it('reads the ticket from the brief when the branch has no number', async () => {
    const { runner, calls } = renameRunner([], 'wF:p30');
    const result = await dispatch(
      { ...args('A'), worktree: undefined, cwd: '/work/wt' },
      { ...base(runner), readBrief: () => 'Ticket: docs/plans/billing/issues/02-which.md' },
    );
    expect(result.tab).toBe('Lane A: billing 02 (fixture-grok)');
    expect(calls.map((c) => c.args)).toContainEqual(['tab', 'rename', 'wF:tH', 'Lane A: billing 02 (fixture-grok)']);
  });

  it('logs a failed rename, still starts the agent and returns the pane, and reports the tab\'s old label', async () => {
    const { runner, calls } = renameRunner([{ label: 'Lane B builders', tab_id: 'wF:tG', workspace_id: 'wF' }], 'wF:p11', true);
    const logs: string[] = [];
    const result = await dispatch(args('B'), base(runner, logs));
    expect(result.status).toBe('prompted');
    expect(result.paneId).toBe('wF:p11');
    expect(result.tab).toBe('Lane B builders');
    expect(calls.some((c) => c.args[0] === 'agent' && c.args[1] === 'start')).toBe(true);
    expect(logs.some((m) => m.includes('could not rename') && m.includes('tab_not_found'))).toBe(true);
  });

  it('leaves the tab alone on --resume', async () => {
    const { runner, calls } = renameRunner([{ label: 'Lane B builders', tab_id: 'wF:tG', workspace_id: 'wF' }], 'wF:p11');
    await dispatch({ role: 'builder', name: 'as-35', briefFile: '/tmp/as35.md', resume: true }, base(runner));
    expect(calls.some((c) => c.args[0] === 'tab')).toBe(false);
  });
});

describe('dispatch: every role of the Assignment, and the workspace label from the config', () => {
  it.each([['builder'], ['runtime-check'], ['standards-review'], ['spec-review'], ['researcher']])(
    'starts a %s pane with the role card of that role in the prompt',
    async (role) => {
      const roles = Object.fromEntries(ROLE_NAMES.map((r) => [r, { kind: 'grok', model: 'fixture-grok', effort: 'medium' }]));
      const { runner, calls } = createFakeRunner(({ command, args }, index) => {
        if (command === 'herdr' && args[0] === 'pane' && args[1] === 'split') {
          return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: 'w5:p9' } } }), stderr: '' };
        }
        if (command === 'herdr' && args[0] === 'agent' && args[1] === 'get') {
          return { ok: true, stdout: JSON.stringify({ result: { agent: { pane_id: 'w5:p9', state_change_seq: index } } }), stderr: '' };
        }
        if (command === 'herdr' && args[0] === 'pane' && args[1] === 'read') return { ok: true, stdout: 'ready', stderr: '' };
        return { ok: true, stdout: '{}', stderr: '' };
      });
      const result = await dispatch(
        { role, name: 'r1', briefFile: '/tmp/brief.md', cwd: '/work/example-repo', resume: false, builderProvider: 'anthropic' },
        { roles, repoRoot: '/work/example-repo', runner, delay: async () => {} },
      );
      expect(result.role).toBe(role);
      const prompt = calls.find((c) => c.args[0] === 'agent' && c.args[1] === 'prompt');
      expect(prompt?.args[3]).toBe(`Read your role card at docs/agents/roles/${role}.md and your brief at /tmp/brief.md, and follow both.`);
    },
  );

  it('refuses a role the Assignment has no local row for, naming the role', async () => {
    const { runner } = createFakeRunner(() => ({ ok: true, stdout: '{}', stderr: '' }));
    await expect(
      dispatch(
        { role: 'researcher', name: 'r1', briefFile: '/tmp/brief.md', cwd: '/work/example-repo', resume: false },
        { roles: { builder: ROLES.builder }, repoRoot: '/work/example-repo', runner, delay: async () => {} },
      ),
    ).rejects.toThrow(/role "researcher" has no rows/);
  });

  it('keeps --lane builder-only', () => {
    for (const role of ['runtime-check', 'standards-review', 'spec-review', 'researcher']) {
      expect(() => parseDispatchArgs([role, 'r1', 'brief.md', '--lane', 'A'])).toThrow(/--lane places builder panes only/);
    }
    expect(parseDispatchArgs(['builder', 'b1', 'brief.md', '--lane', 'a'])).toMatchObject({ lane: 'A' });
  });

  it('looks for the workspace labeled in the config, and refuses before making a worktree when it is not there', async () => {
    const { runner, calls } = createFakeRunner(
      ({ command, args }) => {
        if (command === 'herdr' && args[0] === 'workspace') {
          return { ok: true, stdout: JSON.stringify({ result: { workspaces: [{ workspace_id: 'wX', label: 'another-project' }] } }), stderr: '' };
        }
        if (command === 'herdr' && args[0] === 'pane' && args[1] === 'list') {
          return { ok: true, stdout: JSON.stringify({ result: { panes: [{ pane_id: 'wX:p1', cwd: '/work/another-project' }] } }), stderr: '' };
        }
        return { ok: true, stdout: '{}', stderr: '' };
      },
      { workspaceList: 'handler' },
    );
    const result = await dispatch(
      { role: 'builder', name: 'b1', briefFile: '/tmp/brief.md', worktree: 'billing-01', resume: false },
      { roles: ROLES, repoRoot: '/work/example-repo', runner, delay: async () => {} },
    );
    expect(result.status).toBe('error');
    expect(result.message).toContain(`labeled ${WORKSPACE}`);
    expect(result.message).toContain('wX "another-project"');
    expect(calls.some((c) => c.command === 'git')).toBe(false);
  });
});

describe('dispatch.mjs (CLI)', () => {
  const SCRIPT = fileURLToPath(new URL('../dispatch.mjs', import.meta.url));
  let repo: string;
  let bin: string;

  beforeAll(() => {
    repo = fs.mkdtempSync(path.join(os.tmpdir(), 'dispatch-cli-'));
    fs.mkdirSync(path.join(repo, 'docs', 'agents'), { recursive: true });
    fs.writeFileSync(
      path.join(repo, 'docs', 'agents', 'assignment.json'),
      JSON.stringify({
        families: ['opus'],
        retiredModels: ['old-model'],
        notes: {},
        contexts: {
          local: {
            'chief-of-staff': { harness: 'claude', model: 'opus', effort: 'default', rung: 'trusted' },
            builder: { harness: 'grok', model: 'grok-4.7', effort: 'medium', rung: 'standard' },
          },
        },
        machines: { 'known-machine': { dispatch: { trustSlotWaitMs: 1000 } } },
      }),
    );
    fs.writeFileSync(path.join(repo, 'brief.md'), 'brief\n');
    spawnSync('git', ['init', '-q'], { cwd: repo });
    // A herdr that always fails keeps the run from touching any real pane.
    bin = fs.mkdtempSync(path.join(os.tmpdir(), 'dispatch-bin-'));
    fs.writeFileSync(path.join(bin, 'herdr'), '#!/bin/sh\necho "herdr is not available in this test" >&2\nexit 1\n', { mode: 0o755 });
  });

  afterAll(() => {
    fs.rmSync(repo, { recursive: true, force: true });
    fs.rmSync(bin, { recursive: true, force: true });
  });

  const run = (args: string[], machine?: string) =>
    spawnSync(process.execPath, [SCRIPT, ...args], {
      cwd: repo,
      encoding: 'utf8',
      env: {
        ...process.env,
        PATH: `${bin}:${process.env.PATH}`,
        WF_CONFIG: FIXTURE_CONFIG,
        WF_REPO_ROOT: repo,
        HERDR_PANE_ID: '',
        ...(machine ? { ASSIGNMENT_MACHINE: machine } : {}),
      },
    });

  it('prints the help text for ./wf dispatch and exits 0', () => {
    const r = run(['--help']);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('Usage: ./wf dispatch');
  });

  it('warns once, naming the machine key, when the Assignment has no entry for it', () => {
    const r = run(['builder', 'b1', path.join(repo, 'brief.md'), '--cwd', repo], 'no-such-machine');
    const warns = r.stderr.split('\n').filter((l) => l.startsWith('dispatch: WARN: '));
    expect(warns).toHaveLength(1);
    expect(warns[0]).toContain('no-such-machine');
    expect(warns[0]).toContain('machines in docs/agents/assignment.json');
  });

  it('does not warn when the machine has an entry', () => {
    const r = run(['builder', 'b1', path.join(repo, 'brief.md'), '--cwd', repo], 'known-machine');
    expect(r.stderr).not.toContain('dispatch: WARN: ');
  });

  it('refuses a missing brief file with exit 2', () => {
    const r = run(['builder', 'b1', path.join(repo, 'nope.md')]);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('brief file not found');
  });
});

// Claude Code's own trust dialog (docs/agents/wiki/retro-2026-12-06-fourth-cos-session.md, item 1), and the
// worktree variant, which says that answering yes trusts the whole repository.
const CLAUDE_TRUST_TEXT = [
  ' Accessing workspace:',
  '',
  ' /work/example-repo',
  '',
  ' Is this a project you created or one you trust?',
  '',
  ' ❯ 1. Yes, I trust this folder',
  '   2. No, exit',
].join('\n');
const CLAUDE_WORKTREE_TRUST_TEXT = [
  ' Accessing workspace:',
  '',
  ' /work/example-repo-ct-1',
  '',
  ' This folder is part of the repository /work/example-repo. Saying yes trusts that whole repository.',
  '',
  ' Is this a project you created or one you trust?',
  '',
  ' ❯ 1. Yes, I trust this folder',
  '   2. No, exit',
].join('\n');
const CLAUDE_READY_TEXT = ' ╭────╮\n │ > │\n ╰────╯\n  ? for shortcuts';
const CLAUDE_ROLES = { ...ROLES, 'standards-review': { kind: 'claude', model: 'sonnet' } };

/**
 * One Claude pane that shows `text`. Models the branch list so a retry of `--worktree <branch>` fails on
 * "already exists" exactly when the first try left its branch behind.
 */
function createClaudeRunner(options: { text: string; startNotReady?: boolean }) {
  const branches = new Set<string>();
  const worktrees = new Set<string>();
  let seq = 0;
  const made = createFakeRunner(({ command, args }) => {
    if (command === 'git' && args[0] === 'worktree' && args[1] === 'add') {
      if (branches.has(args[4])) {
        return { ok: false, stdout: '', stderr: `fatal: a branch named '${args[4]}' already exists` };
      }
      branches.add(args[4]);
      worktrees.add(args[2]);
      return { ok: true, stdout: '', stderr: '' };
    }
    if (command === 'git' && args[0] === 'worktree' && args[1] === 'remove') {
      const target = args.find((a) => a.startsWith('/work/'));
      if (target) worktrees.delete(target);
      return { ok: true, stdout: '', stderr: '' };
    }
    if (command === 'git' && args[0] === 'branch' && args[1] === '-D') {
      branches.delete(args[2]);
      return { ok: true, stdout: '', stderr: '' };
    }
    if (command !== 'herdr') return { ok: true, stdout: '', stderr: '' };
    if (args[1] === 'split') return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: 'w6:p9' } } }), stderr: '' };
    if (args[1] === 'start') return options.startNotReady ? AGENT_NOT_READY : { ok: true, stdout: '{}', stderr: '' };
    if (args[1] === 'get') {
      seq += 1;
      return { ok: true, stdout: JSON.stringify({ result: { agent: { pane_id: 'w6:p9', state_change_seq: seq } } }), stderr: '' };
    }
    if (args[1] === 'read') return { ok: true, stdout: options.text, stderr: '' };
    return { ok: true, stdout: '{}', stderr: '' };
  });
  return { ...made, branches, worktrees };
}

const claudeEnv = (runner: CommandRunner) => ({
  roles: CLAUDE_ROLES,
  repoRoot: '/work/example-repo',
  runner,
  delay: async () => {},
});
const claudeArgs = { role: 'standards-review', name: 'sr1', briefFile: '/tmp/brief.md', resume: false, builderProvider: 'google' };

describe('dispatch: Claude Code trust dialog', () => {
  it('matches Claude Code\'s dialog and its worktree variant, keeps the other harnesses\' wording, and ignores ordinary Claude text', () => {
    expect(isWorkspaceTrustDialog(CLAUDE_TRUST_TEXT)).toBe(true);
    expect(isWorkspaceTrustDialog(CLAUDE_WORKTREE_TRUST_TEXT)).toBe(true);
    expect(isWorkspaceTrustDialog(TRUST_DIALOG_TEXT)).toBe(true);
    expect(isWorkspaceTrustDialog(AGY_TRUST_TEXT)).toBe(true);
    expect(isWorkspaceTrustDialog(GROK_TRUST_DIALOG_TEXT)).toBe(true);
    expect(isWorkspaceTrustDialog(CLAUDE_READY_TEXT)).toBe(false);
    expect(isWorkspaceTrustDialog('I read the spec.\nWe trust this folder layout, so I kept it.\nYes, the tests pass.')).toBe(false);
    expect(isWorkspaceTrustDialog('Is this a project you created or one you trust? is the question Claude Code asks.')).toBe(false);
  });

  it('a claude row in a worktree this run made comes back trust, with no key and no prompt sent', async () => {
    const { runner, calls } = createClaudeRunner({ text: CLAUDE_WORKTREE_TRUST_TEXT });
    const result = await dispatch({ ...claudeArgs, worktree: 'ct-1' }, claudeEnv(runner));
    expect(result.status).toBe('trust');
    expect(result.paneTail).toContain('Is this a project you created or one you trust?');
    expect(result.message).toMatch(/the user's to answer/);
    expect(result.message).toMatch(/trusts the whole repository/);
    expect(calls.some((c) => c.args[1] === 'send-keys')).toBe(false);
    expect(calls.some((c) => c.args[1] === 'prompt')).toBe(false);
  });

  it('the same when herdr agent start fails with agent_not_ready: a named status, not a thrown error', async () => {
    const { runner, calls } = createClaudeRunner({ text: CLAUDE_WORKTREE_TRUST_TEXT, startNotReady: true });
    const result = await dispatch({ ...claudeArgs, worktree: 'ct-1' }, claudeEnv(runner));
    expect(result.status).toBe('trust');
    expect(result.paneTail).toContain('Is this a project you created or one you trust?');
    expect(calls.some((c) => c.args[1] === 'send-keys')).toBe(false);
    expect(calls.some((c) => c.args[1] === 'prompt')).toBe(false);
  });

  it('removes the worktree and branch it made, closes its pane, says so, and a retry of the same --worktree does not fail', async () => {
    const { runner, calls, branches, worktrees } = createClaudeRunner({ text: CLAUDE_WORKTREE_TRUST_TEXT, startNotReady: true });
    const first = await dispatch({ ...claudeArgs, worktree: 'ct-1' }, claudeEnv(runner));
    expect(first.status).toBe('trust');
    expect(first.message).toMatch(/worktree .* was removed/);
    expect(first.message).toMatch(/dispatch again/);
    expect(calls.some((c) => c.command === 'git' && c.args[0] === 'worktree' && c.args[1] === 'remove' && c.args.includes('/work/example-repo-ct-1'))).toBe(true);
    expect(calls.some((c) => c.command === 'git' && c.args[0] === 'branch' && c.args[1] === '-D' && c.args[2] === 'ct-1')).toBe(true);
    expect(calls.some((c) => c.command === 'herdr' && c.args[0] === 'pane' && c.args[1] === 'close' && c.args[2] === 'w6:p9')).toBe(true);
    expect(branches.size).toBe(0);
    expect(worktrees.size).toBe(0);
    const retry = await dispatch({ ...claudeArgs, worktree: 'ct-1' }, claudeEnv(runner));
    expect(retry.status).toBe('trust');
  });

  it('removes nothing, and keeps the pane, with --cwd or --resume; the message names --resume', async () => {
    const cwd = createClaudeRunner({ text: CLAUDE_TRUST_TEXT });
    const viaCwd = await dispatch({ ...claudeArgs, cwd: '/work/elsewhere' }, claudeEnv(cwd.runner));
    expect(viaCwd.status).toBe('trust');
    expect(viaCwd.message).toMatch(/--resume sr1/);
    expect(cwd.calls.some((c) => c.args.includes('remove') || c.args[1] === 'close' || c.args[0] === 'branch')).toBe(false);

    const resumed = createClaudeRunner({ text: CLAUDE_WORKTREE_TRUST_TEXT });
    const viaResume = await dispatch({ ...claudeArgs, resume: true, worktree: 'ct-1' }, claudeEnv(resumed.runner));
    expect(viaResume.status).toBe('trust');
    expect(resumed.calls.some((c) => c.args.includes('remove') || c.args[1] === 'close' || c.args[0] === 'branch')).toBe(false);
    expect(resumed.calls.some((c) => c.args[1] === 'send-keys')).toBe(false);
  });

  it('never sends a trust key to a claude row, in a fresh worktree or with --cwd', async () => {
    for (const where of [{ worktree: 'ct-2' }, { cwd: '/work/elsewhere' }]) {
      const { runner, calls } = createClaudeRunner({ text: CLAUDE_TRUST_TEXT });
      await dispatch({ ...claudeArgs, ...where }, claudeEnv(runner));
      expect(calls.some((c) => c.args[1] === 'send-keys')).toBe(false);
    }
  });

  it('a claude row on a ready prompt is prompted as before, and keeps its worktree', async () => {
    const { runner, calls, worktrees } = createClaudeRunner({ text: CLAUDE_READY_TEXT });
    const result = await dispatch({ ...claudeArgs, worktree: 'ct-3' }, claudeEnv(runner));
    expect(result.status).not.toBe('trust');
    expect(calls.some((c) => c.args[1] === 'prompt')).toBe(true);
    expect(worktrees.size).toBe(1);
  });
});

describe('dispatch: lanes, the pager and the builder provider', () => {
  const GROK = { kind: 'grok', model: 'fixture-grok', effort: 'medium' };
  const roles = Object.fromEntries(ROLE_NAMES.map((r) => [r, GROK]));
  const SPLIT = '# Split\n\n| Wave | Lane A | Lane B | Starts when |\n|---|---|---|---|\n| 1 | 01 | 02 | now |\n';
  const runner = () =>
    createFakeRunner(({ command, args }, index) => {
      if (command !== 'herdr') return { ok: true, stdout: '', stderr: '' };
      if (args[0] === 'pane' && args[1] === 'split') return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: 'w5:p9' } } }), stderr: '' };
      if (args[0] === 'tab' && args[1] === 'list') return { ok: true, stdout: JSON.stringify({ result: { tabs: [] } }), stderr: '' };
      if (args[0] === 'tab' && args[1] === 'create') {
        return { ok: true, stdout: JSON.stringify({ result: { tab: { tab_id: 'w5:t2' }, root_pane: { pane_id: 'w5:p9' } } }), stderr: '' };
      }
      if (args[0] === 'agent' && args[1] === 'get') {
        return { ok: true, stdout: JSON.stringify({ result: { agent: { pane_id: 'w5:p9', state_change_seq: index } } }), stderr: '' };
      }
      if (args[0] === 'pane' && args[1] === 'read') return { ok: true, stdout: 'ready', stderr: '' };
      return { ok: true, stdout: '{}', stderr: '' };
    });
  const env = (r: ReturnType<typeof runner>['runner'], split?: string) => ({
    roles,
    repoRoot: '/work/example-repo',
    runner: r,
    delay: async () => {},
    readSplit: (feature: string) => (feature === 'guided-tour' ? split : undefined),
    readBrief: () => 'Build docs/plans/guided-tour/issues/04-the-beat.md.',
  });
  const builder = { role: 'builder' as const, name: 'gt-04', briefFile: '/tmp/b.md', cwd: '/work/example-repo', resume: false };

  it('splitLanes reads the lane columns of a split file', () => {
    expect(splitLanes(SPLIT)).toEqual(['A', 'B']);
    expect(splitLanes('| Wave | Lane A | Lane B | Lane C | Lane D |\n')).toEqual(['A', 'B', 'C', 'D']);
    expect(splitLanes('# Split\n\nOne builder at a time.\n')).toEqual([]);
  });

  it('refuses a builder without --lane when its feature has a split file with lanes, before making anything', async () => {
    const { runner: r, calls } = runner();
    await expect(dispatch(builder, env(r, SPLIT))).rejects.toThrow(/docs\/plans\/guided-tour\/split\.md has lanes A, B: pass --lane/);
    expect(calls).toEqual([]);
    const fromBranch = runner();
    await expect(
      dispatch({ ...builder, cwd: undefined, worktree: 'guided-tour-04' }, { ...env(fromBranch.runner, SPLIT), readBrief: () => '' }),
    ).rejects.toThrow(/pass --lane/);
  });

  it('refuses a lane the split file does not have, and starts one it has', async () => {
    await expect(dispatch({ ...builder, lane: 'C' }, env(runner().runner, SPLIT))).rejects.toThrow(/lane C is not one of A, B/);
    const result = await dispatch({ ...builder, lane: 'B' }, env(runner().runner, SPLIT));
    expect(result.status).toBe('prompted');
  });

  it('needs no --lane when the feature has no split file, or one without lanes', async () => {
    expect((await dispatch(builder, env(runner().runner, undefined))).status).toBe('prompted');
    expect((await dispatch(builder, env(runner().runner, '# Split\n\nOne at a time.\n'))).status).toBe('prompted');
  });

  it('sets GIT_PAGER=cat in every pane it makes', async () => {
    const split = runner();
    await dispatch(builder, env(split.runner, undefined));
    const tab = runner();
    await dispatch({ ...builder, lane: 'A' }, env(tab.runner, SPLIT));
    const made = [...split.calls, ...tab.calls]
      .map((c) => c.args)
      .filter((a) => (a[0] === 'pane' && a[1] === 'split') || (a[0] === 'tab' && a[1] === 'create'));
    expect(made.length).toBe(2);
    for (const args of made) {
      expect(args.join(' ')).toContain('--env GIT_PAGER=cat');
      expect(args.join(' ')).toContain('--env CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION=false');
    }
  });

  it('refuses a review without --builder-provider, even a dry run, and not a resume', async () => {
    for (const role of ['standards-review', 'spec-review'] as const) {
      const args = { role, name: 'r1', briefFile: '/tmp/b.md', cwd: '/work/example-repo', resume: false };
      await expect(dispatch(args, env(runner().runner))).rejects.toThrow(/needs --builder-provider/);
      await expect(dispatch({ ...args, dryRun: true }, env(runner().runner))).rejects.toThrow(/needs --builder-provider/);
      expect((await dispatch({ ...args, builderProvider: 'anthropic' }, env(runner().runner))).status).toBe('prompted');
    }
  });
});

describe('dispatch: a coordinator on Opus or stronger, in the chiefs\' tab', () => {
  const COORDINATOR_ROLES: Record<string, RoleConfig> = {
    ...ROLES,
    coordinator: { kind: 'claude', model: 'opus', rung: 'supervised' },
  };

  // The chiefs' tab (w5:t1) first; a lane tab may follow it, its pane last in Herdr's pane list.
  const CHIEFS_ONLY = {
    tabs: [{ tab_id: 'w5:t1', label: 'chiefs', workspace_id: 'w5' }],
    panes: [{ pane_id: 'w5:p1', tab_id: 'w5:t1', workspace_id: 'w5', cwd: '/work/example-repo' }],
  };
  const WITH_LANE_TAB = {
    tabs: [...CHIEFS_ONLY.tabs, { tab_id: 'w5:t2', label: 'Lane A: workflow-tooling 30 (opus)', workspace_id: 'w5' }],
    panes: [
      ...CHIEFS_ONLY.panes,
      { pane_id: 'w5:p2', tab_id: 'w5:t1', workspace_id: 'w5', cwd: '/work/example-repo' },
      { pane_id: 'w5:p3', tab_id: 'w5:t2', workspace_id: 'w5', cwd: '/work/example-repo-wt30' },
    ],
  };

  function coordinatorRunner(layout: { tabs: unknown[]; panes: unknown[] } = CHIEFS_ONLY) {
    let reads = 0;
    let gets = 0;
    return createFakeRunner(({ command, args }) => {
      if (command === 'herdr' && args[0] === 'workspace' && args[1] === 'list') {
        return { ok: true, stdout: JSON.stringify({ result: { workspaces: [{ workspace_id: 'w5', label: 'example-repo' }] } }), stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'list') {
        return { ok: true, stdout: JSON.stringify({ result: { panes: layout.panes } }), stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'tab' && args[1] === 'list') {
        return { ok: true, stdout: JSON.stringify({ result: { tabs: layout.tabs } }), stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'get') {
        const pane = (layout.panes as { pane_id: string }[]).find((p) => p.pane_id === args[2]);
        return { ok: true, stdout: JSON.stringify({ result: { pane } }), stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'split') {
        return { ok: true, stdout: JSON.stringify({ result: { pane: { pane_id: 'w5:p7' } } }), stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'read') {
        reads += 1;
        return { ok: true, stdout: reads === 1 ? 'ready' : 'working on brief-coord.md', stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'agent' && args[1] === 'get') {
        gets += 1;
        return {
          ok: true,
          stdout: JSON.stringify({ result: { agent: { name: 'mac-coord9', pane_id: 'w5:p7', state_change_seq: gets } } }),
          stderr: '',
        };
      }
      return { ok: true, stdout: '{}', stderr: '' };
    }, { workspaceList: 'handler' });
  }

  const splitTarget = (calls: CommandCall[]) =>
    calls.find((c) => c.command === 'herdr' && c.args[0] === 'pane' && c.args[1] === 'split')?.args[2];

  const coordinatorArgs =(extra: Partial<Parameters<typeof dispatch>[0]> = {}) => ({
    role: 'coordinator' as const,
    name: 'mac-coord9',
    briefFile: '/tmp/brief-coord.md',
    cwd: '/work/example-repo',
    resume: false,
    ...extra,
  });

  const env = (runner: CommandRunner, roles: Record<string, RoleConfig | RoleConfig[]> = COORDINATOR_ROLES) => ({
    roles,
    repoRoot: '/work/example-repo',
    runner,
    delay: async () => {},
  });

  it('parses a coordinator start and refuses --lane for it', () => {
    expect(parseDispatchArgs(['coordinator', 'mac-coord9', 'brief.md'])).toEqual({
      role: 'coordinator',
      name: 'mac-coord9',
      briefFile: 'brief.md',
      resume: false,
    });
    expect(() => parseDispatchArgs(['coordinator', 'mac-coord9', 'brief.md', '--lane', 'A'])).toThrow(
      /a coordinator pane goes in the chiefs' tab, the workspace's first tab that is not a lane, wherever dispatch runs from/,
    );
    expect(() => parseDispatchArgs(['coordinator', 'mac-coord9', 'brief.md', '--lane', 'A'])).not.toThrow(/the one dispatch runs from/);
  });

  it('skips a lane tab that has become the lowest-numbered, and refuses when every tab is a lane', async () => {
    const laneFirst = {
      tabs: [
        { tab_id: 'w5:t2', label: 'Lane A: workflow-tooling 30 (opus)', number: 2, workspace_id: 'w5' },
        { tab_id: 'w5:t3', label: 'Lane B builders', number: 3, workspace_id: 'w5' },
        { tab_id: 'w5:t1', label: 'chiefs', number: 4, workspace_id: 'w5' },
      ],
      panes: [
        { pane_id: 'w5:p3', tab_id: 'w5:t2', workspace_id: 'w5', cwd: '/work/example-repo-wt30' },
        { pane_id: 'w5:p4', tab_id: 'w5:t3', workspace_id: 'w5', cwd: '/work/example-repo' },
        { pane_id: 'w5:p1', tab_id: 'w5:t1', workspace_id: 'w5', cwd: '/work/example-repo' },
      ],
    };
    const first = coordinatorRunner(laneFirst);
    await dispatch(coordinatorArgs(), env(first.runner));
    expect(splitTarget(first.calls)).toBe('w5:p1');

    const lanesOnly = { tabs: laneFirst.tabs.slice(0, 2), panes: laneFirst.panes.slice(0, 2) };
    const none = coordinatorRunner(lanesOnly);
    await expect(dispatch(coordinatorArgs(), env(none.runner))).rejects.toThrow(
      /every tab in workspace w5 is a lane tab.*no chiefs' tab for a coordinator/,
    );
    expect(splitTarget(none.calls)).toBeUndefined();
  });

  it('with no caller pane, splits the chiefs\' (first) tab even when a lane tab\'s pane is last', async () => {
    const { runner, calls } = coordinatorRunner(WITH_LANE_TAB);
    const result = await dispatch(coordinatorArgs(), env(runner));
    expect(result.status).toBe('prompted');
    expect(splitTarget(calls)).toBe('w5:p2');
    expect(calls.some((c) => c.args[0] === 'tab' && (c.args[1] === 'create' || c.args[1] === 'rename'))).toBe(false);
  });

  it('takes the lowest-numbered tab as the chiefs\' tab, whatever order Herdr lists them in', async () => {
    const layout = {
      tabs: [
        { tab_id: 'w5:t2', label: 'Lane A: workflow-tooling 30 (opus)', number: 5, workspace_id: 'w5' },
        { tab_id: 'w5:t1', label: '1', number: 1, workspace_id: 'w5' },
      ],
      panes: WITH_LANE_TAB.panes,
    };
    const { runner, calls } = coordinatorRunner(layout);
    await dispatch(coordinatorArgs(), env(runner));
    expect(splitTarget(calls)).toBe('w5:p2');
  });

  it('beside a caller pane in the chiefs\' tab, splits right of the caller', async () => {
    const { runner, calls } = coordinatorRunner(WITH_LANE_TAB);
    await dispatch(coordinatorArgs(), { ...env(runner), callerPaneId: 'w5:p1' });
    expect(splitTarget(calls)).toBe('w5:p1');
  });

  it('from a caller pane in a lane tab, still goes in the chiefs\' tab', async () => {
    const { runner, calls } = coordinatorRunner(WITH_LANE_TAB);
    await dispatch(coordinatorArgs(), { ...env(runner), callerPaneId: 'w5:p3' });
    expect(splitTarget(calls)).toBe('w5:p2');
  });

  it('starts claude with --model opus in a pane split beside the caller, labeled with role, model and rung, with the pane env', async () => {
    const { runner, calls } = coordinatorRunner();
    const result = await dispatch(coordinatorArgs(), env(runner));

    expect(result.status).toBe('prompted');
    expect(result.label).toBe('mac-coord9: coordinator (opus, supervised)');
    expect(result.rung).toBe('supervised');
    const split = calls.find((c) => c.command === 'herdr' && c.args[0] === 'pane' && c.args[1] === 'split');
    expect(split?.args).toEqual([
      'pane', 'split', 'w5:p1', '--direction', 'right', '--cwd', '/work/example-repo', '--no-focus',
      '--env', 'GIT_PAGER=cat', '--env', 'CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION=false',
    ]);
    expect(calls.some((c) => c.args[0] === 'tab' && (c.args[1] === 'create' || c.args[1] === 'rename'))).toBe(false);
    expect(calls.find((c) => c.args[0] === 'pane' && c.args[1] === 'rename')?.args).toEqual([
      'pane', 'rename', 'w5:p7', 'mac-coord9: coordinator (opus, supervised)',
    ]);
    expect(calls.find((c) => c.args[0] === 'agent' && c.args[1] === 'start')?.args).toEqual([
      'agent', 'start', 'mac-coord9', '--kind', 'claude', '--pane', 'w5:p7', '--', '--model', 'opus',
    ]);
    const prompt = calls.find((c) => c.args[0] === 'agent' && c.args[1] === 'prompt');
    expect(prompt?.args[3]).toContain('docs/agents/roles/coordinator.md');
  });

  it('holds the floor at Opus 5 and up, and Fable, by name', () => {
    for (const model of ['opus', 'opus[1m]', 'claude-opus-5-5', 'claude-opus-5', 'claude-opus-6-0', 'claude-fable-5-2', 'fable']) {
      expect([model, isOpusOrStronger(model)]).toEqual([model, true]);
    }
    for (const model of ['opus-mini', 'claude-opus-55', 'claude-opus-3', 'claude-opus-4-1', 'claude-sonnet-5-5', 'sonnet', 'haiku', 'claude-fable', 'fable-lite']) {
      expect([model, isOpusOrStronger(model)]).toEqual([model, false]);
    }
  });

  it('accepts a Fable row as stronger than Opus', async () => {
    const roles = { ...COORDINATOR_ROLES, coordinator: { kind: 'claude', model: 'claude-fable-5-2', rung: 'supervised' as const } };
    const result = await dispatch(coordinatorArgs({ dryRun: true }), env(coordinatorRunner().runner, roles));
    expect(result.status).toBe('dry-run');
    expect(result.model).toBe('claude-fable-5-2');
  });

  it.each(['sonnet', 'haiku'])('refuses --model %s for a coordinator, naming the grant, and starts nothing', async (model) => {
    const { runner, calls } = coordinatorRunner();
    await expect(dispatch(coordinatorArgs({ model }), env(runner))).rejects.toThrow(
      /coordinator runs on Claude Opus or stronger.*permissions\.md.*2026-12-08/,
    );
    expect(calls).toEqual([]);
  });

  it.each([
    { kind: 'claude', model: 'sonnet' },
    { kind: 'claude', model: 'haiku' },
    { kind: 'agy', model: 'gemini-4-neon-low' },
    { kind: 'grok', model: 'grok-4.7' },
  ])('refuses a coordinator row (or --row) on $model, naming the grant', async (row) => {
    const weak: RoleConfig = { ...row, rung: 'supervised' };
    const { runner, calls } = coordinatorRunner();
    await expect(
      dispatch(coordinatorArgs({ row: 1 }), env(runner, { ...COORDINATOR_ROLES, coordinator: [COORDINATOR_ROLES.coordinator, weak] })),
    ).rejects.toThrow(/coordinator runs on Claude Opus or stronger.*permissions\.md.*2026-12-08/);
    await expect(dispatch(coordinatorArgs(), env(runner, { ...COORDINATOR_ROLES, coordinator: weak }))).rejects.toThrow(
      /Opus or stronger/,
    );
    expect(calls).toEqual([]);
  });

  it('leaves a builder on a Sonnet row alone', async () => {
    const roles = { ...COORDINATOR_ROLES, builder: { kind: 'claude', model: 'sonnet', rung: 'standard' as const } };
    const { runner, calls } = coordinatorRunner();
    const result = await dispatch({ ...coordinatorArgs(), role: 'builder', name: 'b-1' }, env(runner, roles));
    expect(result.status).toBe('prompted');
    expect(calls.find((c) => c.args[0] === 'agent' && c.args[1] === 'start')?.args.slice(-2)).toEqual(['--model', 'sonnet']);
  });

  it('--help lists the coordinator role and the Opus-or-stronger rule', () => {
    const help = dispatchHelp();
    expect(help).toContain('coordinator');
    expect(help).toMatch(/coordinator.*Opus or stronger/s);
  });
});
