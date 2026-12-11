import os from 'node:os';
import { describe, it, expect } from './_jest.mjs';
import { machineSettings, type Assignment } from '../assignment.ts';
import {
  DEFAULT_ESTIMATED_PER_AGENT_GIB,
  DEFAULT_MAX_LOAD_PER_CPU,
  DEFAULT_MIN_AVAILABLE_AFTER_START_GIB,
  decideCapacity,
  parseActiveAgentCount,
  parseMemAvailableGiB,
  parseMemoryPressureAvailableGiB,
  readSystemCapacitySnapshot,
  resolveCapacityThresholds,
} from '../capacity-check.ts';
import {
  dispatch,
  isCheckArgs,
  isHelpArgs,
  parseDispatchArgs,
  type CommandCall,
  type ParsedDispatchArgs,
  type CommandRunner,
  type DispatchEnv,
  type Role,
  type RoleConfig,
  type TrustSlotStore,
} from '../dispatch-core.ts';

/** An Assignment with one machine entry, so the tests need no real docs/agents/assignment.json. */
const FIXTURE_ASSIGNMENT: Assignment = {
  families: [],
  retiredModels: [],
  notes: {},
  contexts: {},
  machines: {
    'example-machine': { capacity: { minAvailableAfterStartGiB: 3, maxLoadPerCpu: 0.5 } },
  },
};

/** `memory_pressure -Q` on ai-server (Mac mini, 64 GiB), 2026-12-11, verbatim. */
const MEMORY_PRESSURE_AI_SERVER = [
  'The system has 68719476736 (4194304 pages with a page size of 16384).',
  'System-wide memory free percentage: 94%',
].join('\n');

function startArgs(argv: string[]): ParsedDispatchArgs {
  const parsed = parseDispatchArgs(argv);
  if (isCheckArgs(parsed) || isHelpArgs(parsed)) throw new Error('expected dispatch start arguments');
  return parsed;
}

const TEST_ROLES: Partial<Record<Role, RoleConfig>> = {
  builder: { kind: 'agy', model: 'gemini-4-neon-low', effort: 'low', rung: 'supervised' },
  'runtime-check': { kind: 'grok', model: 'grok-4.7', effort: 'medium', rung: 'supervised' },
};

function makeFakeRunner(calls: CommandCall[]): CommandRunner {
  let getCount = 0;
  return (command, args, options) => {
    calls.push({ command, args, options });
    if (command === 'herdr' && args[0] === 'workspace' && args[1] === 'list') {
      return {
        ok: true,
        stdout: JSON.stringify({ result: { workspaces: [{ workspace_id: 'w5', label: 'example-repo' }] } }),
        stderr: '',
      };
    }
    if (command === 'herdr' && args[0] === 'pane' && args[1] === 'list') {
      return {
        ok: true,
        stdout: JSON.stringify({
          result: { panes: [{ pane_id: 'w5:p1', workspace_id: 'w5', cwd: '/repo', tab_id: 'w5:t1' }] },
        }),
        stderr: '',
      };
    }
    if (command === 'herdr' && args[0] === 'pane' && args[1] === 'split') {
      return { ok: true, stdout: JSON.stringify({ pane_id: 'pane-99' }), stderr: '' };
    }
    if (command === 'herdr' && args[0] === 'agent' && args[1] === 'start') {
      return { ok: true, stdout: JSON.stringify({ ok: true }), stderr: '' };
    }
    if (command === 'herdr' && args[0] === 'pane' && args[1] === 'read') {
      return { ok: true, stdout: JSON.stringify({ content: 'ready >' }), stderr: '' };
    }
    if (command === 'herdr' && args[0] === 'agent' && args[1] === 'send') {
      return { ok: true, stdout: JSON.stringify({ confirmed: true }), stderr: '' };
    }
    if (command === 'herdr' && args[0] === 'agent' && args[1] === 'get') {
      getCount += 1;
      return {
        ok: true,
        stdout: JSON.stringify({ pane_id: 'pane-99', state: 'working', state_change_seq: getCount }),
        stderr: '',
      };
    }
    return { ok: true, stdout: '', stderr: '' };
  };
}

describe('decideCapacity', () => {
  it('refuses on small-machine 4-CPU / 7.6 GiB numbers with 2 builders already running', () => {
    const decision = decideCapacity(
      {
        availableMemGiB: 2.3,
        totalMemGiB: 7.6,
        loadAvg1m: 0.7,
        cpuCount: 4,
        activeAgents: 2,
        estimatedPerAgentGiB: DEFAULT_ESTIMATED_PER_AGENT_GIB,
      },
      { minAvailableAfterStartGiB: 1.5, maxLoadPerCpu: 1.0 },
    );

    expect(decision.action).toBe('refuse');
    if (decision.action === 'refuse') {
      expect(decision.reason).toContain('2.30');
      expect(decision.reason).toContain('7.60');
      expect(decision.reason).toContain('0.80');
      expect(decision.reason).toContain('1.50');
      expect(decision.reason).toContain('0.70');
      expect(decision.reason).toContain('4 CPUs');
      expect(decision.reason).toContain('activeAgents=2');
    }
  });

  it('starts on large-machine 12-CPU / 15 GiB numbers with 3 builders already running', () => {
    const decision = decideCapacity(
      {
        availableMemGiB: 6.5,
        totalMemGiB: 15.0,
        loadAvg1m: 3.2,
        cpuCount: 12,
        activeAgents: 3,
        estimatedPerAgentGiB: DEFAULT_ESTIMATED_PER_AGENT_GIB,
      },
      { minAvailableAfterStartGiB: 1.5, maxLoadPerCpu: 1.0 },
    );

    expect(decision).toEqual({ action: 'start' });
  });

  it('refuses when 1m load average exceeds CPU count (loadAvg1m / cpuCount > maxLoadPerCpu)', () => {
    const decision = decideCapacity(
      {
        availableMemGiB: 8.0,
        totalMemGiB: 15.0,
        loadAvg1m: 13.2,
        cpuCount: 12,
        activeAgents: 1,
        estimatedPerAgentGiB: DEFAULT_ESTIMATED_PER_AGENT_GIB,
      },
      { minAvailableAfterStartGiB: 1.5, maxLoadPerCpu: 1.0 },
    );

    expect(decision.action).toBe('refuse');
    if (decision.action === 'refuse') {
      expect(decision.reason).toContain('13.20');
      expect(decision.reason).toContain('12 CPUs');
      expect(decision.reason).toContain('1.10/CPU');
      expect(decision.reason).toContain('1.00/CPU');
      expect(decision.reason).toContain('activeAgents=1');
    }
  });

  it('falls back to default thresholds (1.5 GiB / 1.0 load/CPU) when machine config is absent', () => {
    expect(resolveCapacityThresholds(undefined)).toEqual({
      minAvailableAfterStartGiB: DEFAULT_MIN_AVAILABLE_AFTER_START_GIB,
      maxLoadPerCpu: DEFAULT_MAX_LOAD_PER_CPU,
    });
    expect(DEFAULT_MIN_AVAILABLE_AFTER_START_GIB).toBe(1.5);
    expect(DEFAULT_MAX_LOAD_PER_CPU).toBe(1.0);

    expect(resolveCapacityThresholds(machineSettings(FIXTURE_ASSIGNMENT, 'unknown-machine')?.capacity)).toEqual({
      minAvailableAfterStartGiB: 1.5,
      maxLoadPerCpu: 1.0,
    });
    expect(resolveCapacityThresholds(machineSettings(FIXTURE_ASSIGNMENT, 'example-machine')?.capacity)).toEqual({
      minAvailableAfterStartGiB: 3,
      maxLoadPerCpu: 0.5,
    });

    const decision = decideCapacity({
      availableMemGiB: 2.5,
      totalMemGiB: 7.6,
      loadAvg1m: 1.0,
      cpuCount: 4,
      activeAgents: 1,
      estimatedPerAgentGiB: 1.5,
    });
    expect(decision.action).toBe('refuse');
  });

  it('guards against zero or negative cpuCount without producing Infinity/CPU', () => {
    const startDecision = decideCapacity(
      {
        availableMemGiB: 6.0,
        totalMemGiB: 15.0,
        loadAvg1m: 0.5,
        cpuCount: 0,
        activeAgents: 0,
        estimatedPerAgentGiB: 1.5,
      },
      { minAvailableAfterStartGiB: 1.5, maxLoadPerCpu: 1.0 },
    );
    expect(startDecision).toEqual({ action: 'start' });

    const refuseDecision = decideCapacity(
      {
        availableMemGiB: 6.0,
        totalMemGiB: 15.0,
        loadAvg1m: 2.0,
        cpuCount: 0,
        activeAgents: 1,
        estimatedPerAgentGiB: 1.5,
      },
      { minAvailableAfterStartGiB: 1.5, maxLoadPerCpu: 1.0 },
    );
    expect(refuseDecision.action).toBe('refuse');
    if (refuseDecision.action === 'refuse') {
      expect(refuseDecision.reason).not.toContain('Infinity');
      expect(refuseDecision.reason).toContain('1 CPUs');
      expect(refuseDecision.reason).toContain('2.00/CPU');
    }
  });
});

describe('readSystemCapacitySnapshot', () => {
  it('parses MemAvailable from /proc/meminfo when present', () => {
    const sample = [
      'MemTotal:       15728640 kB',
      'MemFree:         1048576 kB',
      'MemAvailable:    4194304 kB',
    ].join('\n');

    expect(parseMemAvailableGiB(sample)).toBeCloseTo(4.0, 5);

    let memoryPressureReads = 0;
    const snapshot = readSystemCapacitySnapshot({
      activeAgents: 2,
      platform: 'linux',
      readMeminfo: () => sample,
      readMemoryPressure: () => {
        memoryPressureReads += 1;
        return MEMORY_PRESSURE_AI_SERVER;
      },
    });
    expect(snapshot.availableMemGiB).toBeCloseTo(4.0, 5);
    expect(memoryPressureReads).toBe(0);
    expect(snapshot.activeAgents).toBe(2);
    expect(snapshot.cpuCount).toBeGreaterThan(0);
    expect(snapshot.totalMemGiB).toBeGreaterThan(0);
  });

  it('parses the system-wide free percentage of memory_pressure -Q output from a real Mac into GiB', () => {
    // 94% of the 68719476736 bytes (64 GiB) the header names, not the ~32 GiB of free pages alone.
    expect(parseMemoryPressureAvailableGiB(MEMORY_PRESSURE_AI_SERVER)).toBeCloseTo(60.16, 5);
    // The day the bug was seen: 58% free while free pages gave about 2 GiB.
    expect(
      parseMemoryPressureAvailableGiB(
        MEMORY_PRESSURE_AI_SERVER.replace('percentage: 94%', 'percentage: 58%'),
      ),
    ).toBeCloseTo(37.12, 5);
  });

  it('returns null for memory_pressure output missing the total or the free percentage', () => {
    const [header, percentage] = MEMORY_PRESSURE_AI_SERVER.split('\n');
    expect(parseMemoryPressureAvailableGiB(header)).toBeNull();
    expect(parseMemoryPressureAvailableGiB(percentage)).toBeNull();
    expect(parseMemoryPressureAvailableGiB('')).toBeNull();
  });

  it('on darwin reads memory_pressure, not /proc/meminfo', () => {
    let meminfoReads = 0;
    const snapshot = readSystemCapacitySnapshot({
      platform: 'darwin',
      readMeminfo: () => {
        meminfoReads += 1;
        return 'MemAvailable:    1048576 kB\n';
      },
      readMemoryPressure: () => MEMORY_PRESSURE_AI_SERVER,
    });
    expect(snapshot.availableMemGiB).toBeCloseTo(60.16, 5);
    expect(meminfoReads).toBe(0);
  });

  it('on darwin falls back to os.freemem() when memory_pressure output cannot be read or parsed', () => {
    for (const readMemoryPressure of [() => null, () => 'System-wide memory free percentage: 94%\n']) {
      const snapshot = readSystemCapacitySnapshot({ platform: 'darwin', readMemoryPressure });
      expect(snapshot.availableMemGiB).toBeCloseTo(os.freemem() / 1024 ** 3, 0);
    }
  });

  it('falls back to os.freemem() when /proc/meminfo is absent', () => {
    const snapshot = readSystemCapacitySnapshot({
      platform: 'linux',
      readMeminfo: () => null,
    });
    expect(snapshot.availableMemGiB).toBeGreaterThan(0);
    expect(snapshot.totalMemGiB).toBeGreaterThan(0);
    expect(snapshot.cpuCount).toBeGreaterThanOrEqual(1);
  });

  it('parses active agent counts from herdr agent list output and propagates activeAgents', () => {
    expect(parseActiveAgentCount(JSON.stringify({ agents: [{ name: 'a' }, { name: 'b' }] }))).toBe(2);
    expect(
      parseActiveAgentCount(JSON.stringify({ result: { agents: [{ name: 'a' }, { name: 'b' }, { name: 'c' }] } })),
    ).toBe(3);
    expect(parseActiveAgentCount(JSON.stringify([{ name: 'a' }]))).toBe(1);
    expect(parseActiveAgentCount('not json')).toBe(0);

    const snapshot = readSystemCapacitySnapshot({
      activeAgents: 3,
      platform: 'linux',
      readMeminfo: () => 'MemAvailable:    1048576 kB\n',
    });
    expect(snapshot.activeAgents).toBe(3);
    const decision = decideCapacity(snapshot, { minAvailableAfterStartGiB: 1.5, maxLoadPerCpu: 1.0 });
    expect(decision.action).toBe('refuse');
    if (decision.action === 'refuse') {
      expect(decision.reason).toContain('activeAgents=3');
    }
  });
});

describe('dispatch capacity gate', () => {
  it('refuses before creating any worktree or Herdr pane', async () => {
    const calls: CommandCall[] = [];
    const logs: string[] = [];
    const env: DispatchEnv = {
      repoRoot: '/repo',
      roles: TEST_ROLES,
      runner: makeFakeRunner(calls),
      agySettingsPath: '/repo/.git/dispatch-agy-settings.json',
      delay: async () => {},
      readCapacitySnapshot: () => ({
        availableMemGiB: 2.3,
        totalMemGiB: 7.6,
        loadAvg1m: 0.7,
        cpuCount: 4,
        activeAgents: 2,
        estimatedPerAgentGiB: 1.5,
      }),
      capacityThresholds: { minAvailableAfterStartGiB: 1.5, maxLoadPerCpu: 1.0 },
      decideCapacity,
      log: (msg) => logs.push(msg),
    };

    const args = startArgs([
      'builder',
      'billing-26',
      'brief.md',
      '--worktree',
      'billing-26',
    ]);
    const result = await dispatch(args, env);

    expect(result.status).toBe('capacity');
    expect(result.paneId).toBeUndefined();
    expect(result.worktree).toBeUndefined();
    expect(result.message).toContain('Insufficient capacity');
    expect(result.message).not.toContain('--cwd');
    expect(calls).toEqual([]);
    expect(logs.some((line) => line.includes('Insufficient capacity'))).toBe(true);
  });

  it('bypasses capacity refusal with a clear warning when --force is passed', async () => {
    const calls: CommandCall[] = [];
    const logs: string[] = [];
    const env: DispatchEnv = {
      repoRoot: '/repo',
      roles: TEST_ROLES,
      runner: makeFakeRunner(calls),
      agySettingsPath: '/repo/.git/dispatch-agy-settings.json',
      delay: async () => {},
      readCapacitySnapshot: () => ({
        availableMemGiB: 2.3,
        totalMemGiB: 7.6,
        loadAvg1m: 0.7,
        cpuCount: 4,
        activeAgents: 2,
        estimatedPerAgentGiB: 1.5,
      }),
      capacityThresholds: { minAvailableAfterStartGiB: 1.5, maxLoadPerCpu: 1.0 },
      decideCapacity,
      log: (msg) => logs.push(msg),
    };

    const args = startArgs(['builder', 'billing-26', 'brief.md', '--force']);
    expect(args.force).toBe(true);

    const result = await dispatch(args, env);

    expect(result.status).toBe('prompted');
    expect(result.paneId).toBe('pane-99');
    expect(logs.some((line) => line.includes('WARNING') && line.includes('--force'))).toBe(true);
    expect(calls.some((call) => call.command === 'herdr' && call.args[0] === 'pane' && call.args[1] === 'split')).toBe(
      true,
    );
  });

  it('re-checks capacity after acquiring the trust slot, releasing the slot and splitting no pane on refusal', async () => {
    const calls: CommandCall[] = [];
    const logs: string[] = [];
    let slotValue: string | null = null;
    const slot: TrustSlotStore = {
      tryCreate(content) {
        if (slotValue !== null) return false;
        slotValue = content;
        return true;
      },
      read: () => slotValue,
      write(content) {
        slotValue = content;
      },
      removeIf(expected) {
        if (slotValue === expected) slotValue = null;
      },
    };

    let probeCount = 0;
    const env: DispatchEnv = {
      repoRoot: '/repo',
      roles: TEST_ROLES,
      runner: makeFakeRunner(calls),
      agySettingsPath: '/repo/.git/dispatch-agy-settings.json',
      delay: async () => {},
      slot,
      readCapacitySnapshot: () => {
        probeCount += 1;
        // First check (before trust slot) passes; second check (after acquiring slot) refuses.
        return probeCount === 1
          ? {
              availableMemGiB: 6.5,
              totalMemGiB: 15.0,
              loadAvg1m: 2.0,
              cpuCount: 12,
              activeAgents: 1,
              estimatedPerAgentGiB: 1.5,
            }
          : {
              availableMemGiB: 2.0,
              totalMemGiB: 15.0,
              loadAvg1m: 2.5,
              cpuCount: 12,
              activeAgents: 2,
              estimatedPerAgentGiB: 1.5,
            };
      },
      capacityThresholds: { minAvailableAfterStartGiB: 1.5, maxLoadPerCpu: 1.0 },
      decideCapacity,
      log: (msg) => logs.push(msg),
    };

    const args = startArgs(['builder', 'billing-26', 'brief.md']);
    const result = await dispatch(args, env);

    expect(probeCount).toBe(2);
    expect(result.status).toBe('capacity');
    expect(result.paneId).toBeUndefined();
    expect(result.message).toContain('activeAgents=2');
    expect(slot.read()).toBeNull();
    expect(calls.some((call) => call.command === 'herdr' && call.args[0] === 'pane' && call.args[1] === 'split')).toBe(
      false,
    );
  });

  it('a post-slot capacity refusal after --worktree names --cwd into the worktree it already made', async () => {
    const calls: CommandCall[] = [];
    const logs: string[] = [];
    let slotValue: string | null = null;
    const slot: TrustSlotStore = {
      tryCreate(content) {
        if (slotValue !== null) return false;
        slotValue = content;
        return true;
      },
      read: () => slotValue,
      write(content) {
        slotValue = content;
      },
      removeIf(expected) {
        if (slotValue === expected) slotValue = null;
      },
    };

    let decisions = 0;
    const worktreePath = '/work/example-repo-billing-28';
    const env: DispatchEnv = {
      repoRoot: '/work/example-repo',
      roles: TEST_ROLES,
      runner: makeFakeRunner(calls),
      agySettingsPath: '/repo/.git/dispatch-agy-settings.json',
      delay: async () => {},
      slot,
      readCapacitySnapshot: () => ({
        availableMemGiB: 6.5,
        totalMemGiB: 15.0,
        loadAvg1m: 2.0,
        cpuCount: 12,
        activeAgents: 0,
        estimatedPerAgentGiB: 1.5,
      }),
      decideCapacity: () => {
        decisions += 1;
        return decisions === 1
          ? { action: 'start' }
          : { action: 'refuse', reason: 'machine is full' };
      },
      log: (msg) => logs.push(msg),
    };

    const args = startArgs(['builder', 'billing-28', 'brief.md', '--worktree', 'billing-28']);
    const result = await dispatch(args, env);

    const message =
      `machine is full. worktree ${worktreePath} is ready; once capacity frees, ` +
      `dispatch again with --cwd ${worktreePath} (not --worktree).`;
    expect(decisions).toBe(2);
    expect(result.status).toBe('capacity');
    expect(result.paneId).toBeUndefined();
    expect(result.worktree).toBe(worktreePath);
    expect(result.message).toBe(message);
    expect(logs).toEqual([`dispatch: ${message}`]);
    expect(calls.some((call) => call.command === 'git' && call.args[0] === 'worktree' && call.args[1] === 'add')).toBe(
      true,
    );
    expect(calls.some((call) => call.command === 'git' && call.args[0] === 'worktree' && call.args[1] === 'remove')).toBe(
      false,
    );
    expect(calls.some((call) => call.command === 'herdr' && call.args[0] === 'pane' && call.args[1] === 'split')).toBe(
      false,
    );
    expect(slot.read()).toBeNull();
  });
});
