import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from './_jest.mjs';
import { parseAssignment, type RoleRow } from '../assignment.ts';
import {
  computeBalance,
  decideBalance,
  formatBalanceReport,
  parseHerdrPanes,
  rowMayTakeWork,
} from '../balance-core.ts';
import {
  dispatch,
  dispatchHelp,
  parseDispatchArgs,
  type CommandCall,
  type CommandRunner,
  type DispatchEnv,
  type ParsedDispatchArgs,
  type RunResult,
} from '../dispatch-core.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REAL_PANE_FIXTURE = fs.readFileSync(path.join(HERE, 'fixtures', 'herdr-pane-list.json'), 'utf8');

const LOAD_WEIGHTS: Record<string, number> = {
  haiku: 1,
  'gemini-4-hydrogen-low': 1,
  'gemini-4-hydrogen-medium': 2,
  'gemini-4-neon-low': 2,
  sonnet: 3,
  'gemini-4-neon-medium': 3,
  'grok-4.7': 3,
  opus: 5,
  'claude-fable-5-2': 8,
};

const BUILDER_ROWS: RoleRow[] = [
  { harness: 'agy', model: 'gemini-4-neon-medium', effort: 'medium', rung: 'standard' },
  {
    harness: 'claude',
    model: 'sonnet',
    effort: 'default',
    rung: 'standard',
    chiefMayPick: true,
    when: 'the default builder has no usage left',
  },
  {
    harness: 'grok',
    model: 'grok-4.7',
    effort: 'medium',
    rung: 'supervised',
    when: 'narrow tickets',
    outOfUsageUntil: '2099-01-01',
  },
  {
    harness: 'agy',
    model: 'gemini-4-neon-low',
    effort: 'low',
    rung: 'supervised',
    when: 'small, well-specified tickets',
  },
  {
    harness: 'claude',
    model: 'opus',
    effort: 'medium',
    rung: 'trusted',
    userPick: true,
    when: 'the user picks it for a batch',
  },
];

const STANDARDS_REVIEW_ROWS: RoleRow[] = [
  {
    harness: 'claude',
    model: 'haiku',
    effort: 'default',
    rung: 'trusted',
    reviews: ['google', 'xai', 'openai'],
    when: 'a simple review of a build from another provider',
  },
  {
    harness: 'claude',
    model: 'sonnet',
    effort: 'default',
    rung: 'trusted',
    reviews: ['google', 'xai', 'openai'],
    when: 'a more complicated review',
  },
  {
    harness: 'agy',
    model: 'gemini-4-hydrogen-low',
    effort: 'low',
    rung: 'supervised',
    reviews: ['anthropic', 'xai', 'openai'],
    when: 'a simple review of a build from another provider',
  },
  {
    harness: 'agy',
    model: 'gemini-4-hydrogen-medium',
    effort: 'medium',
    rung: 'supervised',
    reviews: ['anthropic', 'xai', 'openai'],
    when: 'a more complicated review',
  },
  {
    harness: 'grok',
    model: 'grok-4.7',
    effort: 'low',
    rung: 'supervised',
    reviews: ['anthropic', 'google', 'openai'],
    when: 'a lightweight review',
    outOfUsageUntil: '2099-01-01',
  },
];

function makePane(overrides: Record<string, unknown>): Record<string, unknown> {
  return {
    agent: 'claude',
    agent_status: 'working',
    cwd: '/home/cookieninja/Projects/neoApp',
    label: 'cs15: builder (opus, trusted)',
    pane_id: 'w7:p1',
    tab_id: 'w7:t1',
    terminal_title: '',
    workspace_id: 'w7',
    ...overrides,
  };
}

function makeHerdrPayload(panes: Record<string, unknown>[]): string {
  return JSON.stringify({
    id: 'cli:pane:list',
    result: { panes, type: 'pane_list' },
  });
}

/** The 2026-12-07 main PC panes described in ticket 18: 3 Opus builders, 1 Neon builder, 1 Haiku researcher, 1 Sonnet coordinator. */
const MAIN_PC_2026_12_07_STDOUT = makeHerdrPayload([
  makePane({ pane_id: 'w7:p1', agent: 'claude', label: 'cs15: builder (opus, trusted)' }),
  makePane({ pane_id: 'w7:p2', agent: 'claude', label: 'cs16: builder (opus, trusted)' }),
  makePane({ pane_id: 'w7:p3', agent: 'claude', label: 'proto-hud: builder (opus, trusted)' }),
  makePane({ pane_id: 'w7:p4', agent: 'agy', label: 'cs17: builder (gemini-4-neon-medium, standard)' }),
  makePane({ pane_id: 'w7:p5', agent: 'claude', label: 'cs21: researcher (haiku, trusted)' }),
  makePane({ pane_id: 'w7:p6', agent: 'claude', label: 'pc-coord3: coordinator (sonnet)' }),
]);

describe('balance-core', () => {
  it('parses the real captured herdr pane list fixture', () => {
    const agents = parseHerdrPanes(REAL_PANE_FIXTURE, {
      workspaceId: 'w7',
      loadWeights: LOAD_WEIGHTS,
    });
    expect(agents).toHaveLength(2);
    expect(agents[0]).toMatchObject({
      paneId: 'w7:p1',
      harness: 'claude',
      role: 'chief-of-staff',
      model: 'claude-fable-5-2',
      provider: 'anthropic',
      weight: 8,
      state: 'idle',
    });
    expect(agents[1]).toMatchObject({
      paneId: 'w7:p1H',
      harness: 'agy',
      name: 'wt18',
      role: 'builder',
      model: 'gemini-4-neon-medium',
      provider: 'google',
      weight: 3,
      state: 'working',
    });
  });

  it('does not count panes in another repo workspace or plain shell panes without an agent', () => {
    const payload = makeHerdrPayload([
      makePane({ pane_id: 'w7:p1', workspace_id: 'w7', agent: 'claude', label: 'cs15: builder (opus, trusted)' }),
      makePane({ pane_id: 'w7:p2', workspace_id: 'w7', agent: null, label: 'zsh' }),
      makePane({
        pane_id: 'w8:p1',
        workspace_id: 'w8',
        agent: 'claude',
        cwd: '/home/cookieninja/Projects/otherRepo',
        label: 'other: builder (opus, trusted)',
      }),
    ]);
    const agents = parseHerdrPanes(payload, { workspaceId: 'w7', loadWeights: LOAD_WEIGHTS });
    expect(agents).toHaveLength(1);
    expect(agents[0].paneId).toBe('w7:p1');
  });

  it('gives Anthropic the largest share on the 2026-12-07 main PC panes', () => {
    const agents = parseHerdrPanes(MAIN_PC_2026_12_07_STDOUT, {
      workspaceId: 'w7',
      loadWeights: LOAD_WEIGHTS,
    });
    const summary = computeBalance(agents);
    expect(summary.totalAgents).toBe(6);
    expect(summary.totalWeight).toBe(22);
    expect(summary.heaviest?.provider).toBe('anthropic');
    expect(summary.heaviest?.weight).toBe(19);
    expect(summary.heaviest?.share).toBeCloseTo(19 / 22, 4);
    expect(summary.providers.find((p) => p.provider === 'google')?.weight).toBe(3);
  });

  it('refuses a fourth builder on Opus and names the Neon row', () => {
    const agents = parseHerdrPanes(MAIN_PC_2026_12_07_STDOUT, {
      workspaceId: 'w7',
      loadWeights: LOAD_WEIGHTS,
    });
    const decision = decideBalance({
      agents,
      role: 'builder',
      selectedRowIndex: 4, // opus
      roleRows: BUILDER_ROWS,
      loadWeights: LOAD_WEIGHTS,
      thresholds: { maxShare: 0.6, minAgents: 3 },
    });
    expect(decision.action).toBe('refuse');
    if (decision.action === 'refuse') {
      expect(decision.reason).toContain('anthropic');
      expect(decision.reason).toContain('--row 0');
      expect(decision.reason).toContain('--model gemini-4-neon-medium');
      expect(decision.suggestedRow).toBe(0);
      expect(decision.suggestedModel).toBe('gemini-4-neon-medium');
      expect(
        decideBalance({
          agents,
          role: 'builder',
          selectedRowIndex: decision.suggestedRow,
          roleRows: BUILDER_ROWS,
          loadWeights: LOAD_WEIGHTS,
          thresholds: { maxShare: 0.6, minAgents: 3 },
        }),
      ).toEqual({ action: 'start' });
    }
  });

  it('allows the same builder start on the Neon row', () => {
    const agents = parseHerdrPanes(MAIN_PC_2026_12_07_STDOUT, {
      workspaceId: 'w7',
      loadWeights: LOAD_WEIGHTS,
    });
    const decision = decideBalance({
      agents,
      role: 'builder',
      selectedRowIndex: 0, // gemini-4-neon-medium
      roleRows: BUILDER_ROWS,
      loadWeights: LOAD_WEIGHTS,
      thresholds: { maxShare: 0.6, minAgents: 3 },
    });
    expect(decision).toEqual({ action: 'start' });
  });

  it('allows a Claude review of a Neon build when the only lighter review row is on Google', () => {
    const agents = parseHerdrPanes(MAIN_PC_2026_12_07_STDOUT, {
      workspaceId: 'w7',
      loadWeights: LOAD_WEIGHTS,
    });
    const decision = decideBalance({
      agents,
      role: 'standards-review',
      selectedRowIndex: 0, // claude haiku
      roleRows: STANDARDS_REVIEW_ROWS,
      loadWeights: LOAD_WEIGHTS,
      thresholds: { maxShare: 0.6, minAgents: 3 },
      builderProvider: 'google',
    });
    expect(decision).toEqual({ action: 'start' });
  });

  it('refuses a Claude review of an xAI build when a lighter Google review row may review xAI', () => {
    const agents = parseHerdrPanes(MAIN_PC_2026_12_07_STDOUT, {
      workspaceId: 'w7',
      loadWeights: LOAD_WEIGHTS,
    });
    const decision = decideBalance({
      agents,
      role: 'standards-review',
      selectedRowIndex: 0, // claude haiku
      roleRows: STANDARDS_REVIEW_ROWS,
      loadWeights: LOAD_WEIGHTS,
      thresholds: { maxShare: 0.6, minAgents: 3 },
      builderProvider: 'xai',
    });
    expect(decision.action).toBe('refuse');
    if (decision.action === 'refuse') {
      expect(decision.suggestedRow).toBe(2);
      expect(decision.suggestedModel).toBe('gemini-4-hydrogen-low');
    }
  });

  it('refuses nothing when fewer than minAgents are running', () => {
    const twoAgents = parseHerdrPanes(
      makeHerdrPayload([
        makePane({ pane_id: 'w7:p1', agent: 'claude', label: 'cs15: builder (opus, trusted)' }),
        makePane({ pane_id: 'w7:p2', agent: 'claude', label: 'cs16: builder (opus, trusted)' }),
      ]),
      { workspaceId: 'w7', loadWeights: LOAD_WEIGHTS },
    );
    const decision = decideBalance({
      agents: twoAgents,
      role: 'builder',
      selectedRowIndex: 4, // opus
      roleRows: BUILDER_ROWS,
      loadWeights: LOAD_WEIGHTS,
      thresholds: { maxShare: 0.6, minAgents: 3 },
    });
    expect(decision).toEqual({ action: 'start' });
  });

  it('evaluates rowMayTakeWork for userPick, out-of-usage, and review providers', () => {
    expect(rowMayTakeWork(BUILDER_ROWS[0], 'builder')).toBe(true); // neon-medium
    expect(rowMayTakeWork(BUILDER_ROWS[2], 'builder')).toBe(false); // grok out of usage
    expect(rowMayTakeWork(BUILDER_ROWS[4], 'builder')).toBe(false); // opus userPick
    expect(rowMayTakeWork(STANDARDS_REVIEW_ROWS[2], 'standards-review', { builderProvider: 'anthropic' })).toBe(true);
    expect(rowMayTakeWork(STANDARDS_REVIEW_ROWS[2], 'standards-review', { builderProvider: 'google' })).toBe(false);
    expect(rowMayTakeWork(STANDARDS_REVIEW_ROWS[4], 'standards-review', { builderProvider: 'anthropic' })).toBe(false);
  });

  it('formats a readable balance report with per-provider lines and role steering', () => {
    const agents = parseHerdrPanes(MAIN_PC_2026_12_07_STDOUT, {
      workspaceId: 'w7',
      loadWeights: LOAD_WEIGHTS,
    });
    const text = formatBalanceReport(agents, {
      roles: { builder: BUILDER_ROWS, 'standards-review': STANDARDS_REVIEW_ROWS },
      loadWeights: LOAD_WEIGHTS,
      thresholds: { maxShare: 0.6, minAgents: 3 },
    });
    expect(text).toContain('anthropic');
    expect(text).toContain('google');
    expect(text).toContain('cs15');
    expect(text).toContain('heaviest: anthropic');
    expect(text).toContain('builder');
  });
});

describe('dispatch balance safeguard', () => {
  const makeDispatchEnv = (
    calls: CommandCall[],
    agentsStdout: string,
  ): DispatchEnv => {
    const runner: CommandRunner = (command, args, options) => {
      calls.push({ command, args, options });
      if (command === 'herdr' && args[0] === 'workspace' && args[1] === 'list') {
        return {
          ok: true,
          stdout: JSON.stringify({ result: { workspaces: [{ workspace_id: 'w7', label: 'example-repo' }] } }),
          stderr: '',
        };
      }
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'list') {
        return { ok: true, stdout: agentsStdout, stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'split') {
        return { ok: true, stdout: JSON.stringify({ result: { pane_id: 'w7:p99' } }), stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'pane' && args[1] === 'read') {
        return { ok: true, stdout: JSON.stringify({ result: { text: '> ready' } }), stderr: '' };
      }
      if (command === 'herdr' && args[0] === 'agent' && args[1] === 'get') {
        return { ok: true, stdout: JSON.stringify({ result: { pane_id: 'w7:p99', state_change_seq: 1 } }), stderr: '' };
      }
      const res: RunResult = { ok: true, stdout: '{}', stderr: '' };
      return res;
    };
    const agents = parseHerdrPanes(agentsStdout, { workspaceId: 'w7', loadWeights: LOAD_WEIGHTS });
    return {
      repoRoot: '/tmp/example-repo',
      roles: {
        builder: BUILDER_ROWS.map((r) => ({ kind: r.harness, model: r.model, rung: r.rung, when: r.when })),
        'standards-review': STANDARDS_REVIEW_ROWS.map((r) => ({
          kind: r.harness,
          model: r.model,
          rung: r.rung,
          when: r.when,
        })),
      },
      runner,
      trustSettleMs: 0,
      readBalanceAgents: () => agents,
      balanceRoleRows: { builder: BUILDER_ROWS, 'standards-review': STANDARDS_REVIEW_ROWS },
      balanceLoadWeights: LOAD_WEIGHTS,
      balanceThresholds: { maxShare: 0.6, minAgents: 3 },
      decideBalance,
    };
  };

  it('refuses with status balance before making a worktree or pane, even with --force', async () => {
    const calls: CommandCall[] = [];
    const env = makeDispatchEnv(calls, MAIN_PC_2026_12_07_STDOUT);
    const args = parseDispatchArgs([
      'builder',
      'cs18',
      '/tmp/brief.md',
      '--worktree',
      'feat-18',
      '--row',
      '4',
      '--force',
    ]) as ParsedDispatchArgs;

    const result = await dispatch(args, env);
    expect(result.status).toBe('balance');
    expect(result.paneId).toBeUndefined();
    expect(result.message).toContain('--row 0');
    expect(result.message).toContain('--model gemini-4-neon-medium');
    expect(calls.some((c) => c.command === 'git' && c.args[0] === 'worktree')).toBe(false);
    expect(calls.some((c) => c.command === 'herdr' && c.args[1] === 'split')).toBe(false);
  });

  it('passes with --balance-ok and carries its reason in the result', async () => {
    const calls: CommandCall[] = [];
    const env = makeDispatchEnv(calls, MAIN_PC_2026_12_07_STDOUT);
    const args = parseDispatchArgs([
      'builder',
      'cs18',
      '/tmp/brief.md',
      '--row',
      '4',
      '--balance-ok',
      'one-way door needs Opus',
    ]) as ParsedDispatchArgs;

    const result = await dispatch(args, env);
    expect(result.status).not.toBe('balance');
    expect(result.balanceOk).toBe('one-way door needs Opus');
  });

  it('logs a stderr line when a review dispatch omits --builder-provider', async () => {
    const calls: CommandCall[] = [];
    const logs: string[] = [];
    const env = makeDispatchEnv(calls, MAIN_PC_2026_12_07_STDOUT);
    env.log = (message) => logs.push(message);
    const args = parseDispatchArgs(['standards-review', 'rev18', '/tmp/brief.md']) as ParsedDispatchArgs;

    const result = await dispatch(args, env);
    expect(result.status).not.toBe('balance');
    expect(logs.some((line) => line.includes('balance check did not apply') && line.includes('--builder-provider'))).toBe(
      true,
    );
  });

  it('documents balance status and --balance-ok in dispatchHelp', () => {
    const help = dispatchHelp();
    expect(help).toContain('--balance-ok');
    expect(help).toContain('balance');
  });
});

describe('Assignment loadWeights validation', () => {
  const fixturePath = path.join(HERE, 'fixtures', 'assignment.json');
  const fixtureData = () => JSON.parse(fs.readFileSync(fixturePath, 'utf8'));

  it('accepts positive numbers in loadWeights and rejects zero, negative, or non-number values', () => {
    const good = fixtureData();
    good.loadWeights = { haiku: 1, opus: 5, 'claude-fable-5-2': 8 };
    const parsed = parseAssignment(good);
    expect(parsed.loadWeights).toEqual({ haiku: 1, opus: 5, 'claude-fable-5-2': 8 });

    for (const badValue of [0, -1, '5', null]) {
      const bad = fixtureData();
      bad.loadWeights = { opus: badValue };
      expect(() => parseAssignment(bad)).toThrow(/loadWeights\.opus.*positive number/);
    }
  });
});
