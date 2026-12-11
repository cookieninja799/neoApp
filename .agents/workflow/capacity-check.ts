// Pure capacity decision check for `./wf dispatch`.
// Written in erasable TypeScript only, so Node runs it directly without a build step.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';

const BYTES_PER_GIB = 1024 ** 3;
const KIB_PER_GIB = 1024 ** 2;

export const DEFAULT_MIN_AVAILABLE_AFTER_START_GIB = 1.5;
export const DEFAULT_MAX_LOAD_PER_CPU = 1.0;
export const DEFAULT_ESTIMATED_PER_AGENT_GIB = 1.5;

export interface CapacitySnapshot {
  availableMemGiB: number;
  totalMemGiB: number;
  loadAvg1m: number;
  cpuCount: number;
  activeAgents: number;
  estimatedPerAgentGiB: number;
}

export interface CapacityThresholds {
  minAvailableAfterStartGiB: number;
  maxLoadPerCpu: number;
}

export type CapacityDecision =
  | { action: 'start' }
  | { action: 'refuse'; reason: string };

/**
 * Resolves capacity thresholds from a machine's Assignment config (`machines.<machine>.capacity`),
 * falling back to named defaults when the machine entry or individual fields are absent.
 */
export function resolveCapacityThresholds(
  capacity?: Partial<CapacityThresholds>,
): CapacityThresholds {
  return {
    minAvailableAfterStartGiB:
      capacity?.minAvailableAfterStartGiB ?? DEFAULT_MIN_AVAILABLE_AFTER_START_GIB,
    maxLoadPerCpu: capacity?.maxLoadPerCpu ?? DEFAULT_MAX_LOAD_PER_CPU,
  };
}

/**
 * Pure capacity decision: returns `{ action: 'start' }` when the machine can hold another agent,
 * or `{ action: 'refuse', reason }` naming the concrete numbers when projected memory or load
 * exceeds the configured thresholds.
 */
export function decideCapacity(
  snapshot: CapacitySnapshot,
  thresholds?: Partial<CapacityThresholds>,
): CapacityDecision {
  const resolved = resolveCapacityThresholds(thresholds);
  const effectiveCpuCount = Math.max(1, snapshot.cpuCount);
  const projectedAvailableGiB = snapshot.availableMemGiB - snapshot.estimatedPerAgentGiB;
  const loadPerCpu = snapshot.loadAvg1m / effectiveCpuCount;

  const memExceeded = projectedAvailableGiB < resolved.minAvailableAfterStartGiB;
  const loadExceeded = loadPerCpu > resolved.maxLoadPerCpu;

  if (!memExceeded && !loadExceeded) {
    return { action: 'start' };
  }

  const reasons: string[] = [];
  if (memExceeded) {
    reasons.push(
      `projected available memory ${projectedAvailableGiB.toFixed(2)} GiB ` +
        `(${snapshot.availableMemGiB.toFixed(2)} GiB available - ${snapshot.estimatedPerAgentGiB.toFixed(2)} GiB per agent) ` +
        `is below minimum ${resolved.minAvailableAfterStartGiB.toFixed(2)} GiB`,
    );
  }
  if (loadExceeded) {
    reasons.push(
      `1m load ${snapshot.loadAvg1m.toFixed(2)} across ${effectiveCpuCount} CPUs ` +
        `(${loadPerCpu.toFixed(2)}/CPU) exceeds max ${resolved.maxLoadPerCpu.toFixed(2)}/CPU`,
    );
  }

  const summary =
    `available=${snapshot.availableMemGiB.toFixed(2)}/${snapshot.totalMemGiB.toFixed(2)} GiB, ` +
    `projected=${projectedAvailableGiB.toFixed(2)} GiB (min ${resolved.minAvailableAfterStartGiB.toFixed(2)} GiB), ` +
    `load=${snapshot.loadAvg1m.toFixed(2)}/${effectiveCpuCount} CPUs (${loadPerCpu.toFixed(2)}/CPU, max ${resolved.maxLoadPerCpu.toFixed(2)}/CPU), ` +
    `activeAgents=${snapshot.activeAgents}`;

  return {
    action: 'refuse',
    reason: `Insufficient capacity: ${reasons.join('; ')} (${summary})`,
  };
}

/**
 * Extracts `MemAvailable` in GiB from Linux `/proc/meminfo` content, or null if absent.
 */
export function parseMemAvailableGiB(meminfoText: string): number | null {
  const match = /^MemAvailable:\s+(\d+)\s+kB$/m.exec(meminfoText);
  if (!match) return null;
  const kib = Number(match[1]);
  if (!Number.isFinite(kib)) return null;
  return kib / KIB_PER_GIB;
}

/**
 * Extracts available memory in GiB from macOS `memory_pressure -Q` output: its
 * "System-wide memory free percentage" times the byte total its header names, or null if either is absent.
 * That percentage is the kernel's own count of memory it can hand out at once (free pages plus
 * reclaimable ones), where `os.freemem()` on macOS counts free pages only.
 */
export function parseMemoryPressureAvailableGiB(memoryPressureText: string): number | null {
  const total = /^The system has (\d+) /m.exec(memoryPressureText);
  const percent = /^System-wide memory free percentage:\s*(\d+)%/m.exec(memoryPressureText);
  if (!total || !percent) return null;
  const totalBytes = Number(total[1]);
  const freePercent = Number(percent[1]);
  if (!Number.isFinite(totalBytes) || totalBytes <= 0 || !Number.isFinite(freePercent)) return null;
  return (totalBytes * (freePercent / 100)) / BYTES_PER_GIB;
}

function defaultReadMeminfo(): string | null {
  try {
    return fs.readFileSync('/proc/meminfo', 'utf8');
  } catch {
    return null;
  }
}

function defaultReadMemoryPressure(): string | null {
  try {
    return execFileSync('/usr/bin/memory_pressure', ['-Q'], {
      encoding: 'utf8',
      timeout: 5000,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch {
    return null;
  }
}

export interface SystemSnapshotOptions {
  activeAgents?: number;
  estimatedPerAgentGiB?: number;
  platform?: NodeJS.Platform;
  readMeminfo?: () => string | null;
  readMemoryPressure?: () => string | null;
}

function readAvailableMemGiB(options: SystemSnapshotOptions): number | null {
  if ((options.platform ?? process.platform) === 'darwin') {
    const text = (options.readMemoryPressure ?? defaultReadMemoryPressure)();
    return text !== null ? parseMemoryPressureAvailableGiB(text) : null;
  }
  const meminfo = (options.readMeminfo ?? defaultReadMeminfo)();
  return meminfo !== null ? parseMemAvailableGiB(meminfo) : null;
}

/**
 * Reads the current machine's capacity snapshot. Available memory comes from `memory_pressure -Q`
 * on macOS and from `/proc/meminfo` `MemAvailable` elsewhere, falling back to `os.freemem()` when
 * neither can be read; with `os.totalmem()`, `os.loadavg()`, and `os.cpus()`.
 */
export function readSystemCapacitySnapshot(options: SystemSnapshotOptions = {}): CapacitySnapshot {
  const parsedAvailable = readAvailableMemGiB(options);
  const availableMemGiB = parsedAvailable ?? os.freemem() / BYTES_PER_GIB;
  const totalMemGiB = os.totalmem() / BYTES_PER_GIB;
  const loadAvg1m = os.loadavg()[0] ?? 0;
  const cpuCount = Math.max(
    1,
    (typeof os.availableParallelism === 'function' ? os.availableParallelism() : 0) ||
      os.cpus().length,
  );

  return {
    availableMemGiB,
    totalMemGiB,
    loadAvg1m,
    cpuCount,
    activeAgents: options.activeAgents ?? 0,
    estimatedPerAgentGiB: options.estimatedPerAgentGiB ?? DEFAULT_ESTIMATED_PER_AGENT_GIB,
  };
}

/**
 * Counts active agents from `herdr agent list` JSON stdout, falling back to 0 on parse failure.
 */
export function parseActiveAgentCount(stdout: string): number {
  try {
    const data = JSON.parse(stdout) as unknown;
    if (Array.isArray(data)) return data.length;
    if (data && typeof data === 'object') {
      const obj = data as Record<string, unknown>;
      const nested = (obj.result ?? obj) as Record<string, unknown>;
      if (Array.isArray(nested.agents)) return nested.agents.length;
    }
  } catch {
    // fall through
  }
  return 0;
}
