// Pure provider-balance calculation and dispatch safeguard for `./wf balance` and `./wf dispatch`.
// Written in erasable TypeScript only, so Node runs it directly without a build step.

import { isReviewRole, modelProvider, rowModel, type Provider, type RoleRow } from './assignment.ts';
import { isOutOfUsageOn, isPausedOn, type Clock } from './row-state.ts';

export const DEFAULT_MAX_SHARE = 0.6;
export const DEFAULT_MIN_AGENTS = 3;
export const DEFAULT_MODEL_WEIGHT = 1;

export interface BalanceThresholds {
  maxShare: number;
  minAgents: number;
}

export interface AgentPane {
  paneId: string;
  workspaceId: string;
  harness: string;
  name: string;
  role: string;
  model: string;
  provider: Provider;
  weight: number;
  state: string;
  label?: string;
}

export interface ProviderLoad {
  provider: Provider;
  agents: AgentPane[];
  weight: number;
  share: number;
}

export interface BalanceSummary {
  providers: ProviderLoad[];
  totalAgents: number;
  totalWeight: number;
  heaviest: ProviderLoad | null;
}

export type BalanceDecision =
  | { action: 'start' }
  | {
      action: 'refuse';
      reason: string;
      provider: Provider;
      currentWeight: number;
      totalWeight: number;
      currentShare: number;
      projectedShare: number;
      maxShare: number;
      runningAgents: number;
      suggestedRow: number;
      suggestedModel: string;
      suggestedProvider: Provider;
    };

export interface DecideBalanceParams {
  agents: readonly AgentPane[];
  role: string;
  selectedRowIndex: number;
  roleRows: readonly RoleRow[];
  loadWeights?: Record<string, number>;
  thresholds?: Partial<BalanceThresholds>;
  builderProvider?: Provider;
  /** The clock for `pausedUntil` and `outOfUsageUntil` (a Date, or a local `YYYY-MM-DD`); defaults to now. */
  today?: Clock;
}

function formatPct(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export function resolveBalanceThresholds(thresholds?: Partial<BalanceThresholds>): BalanceThresholds {
  return {
    maxShare: thresholds?.maxShare ?? DEFAULT_MAX_SHARE,
    minAgents: thresholds?.minAgents ?? DEFAULT_MIN_AGENTS,
  };
}

/** Normalizes human-written model names in pane labels (e.g. "Fable 5.2") to Assignment slugs. */
export function normalizeModelSlug(raw: string): string {
  const trimmed = raw.trim();
  const lower = trimmed.toLowerCase();
  if (/^(?:claude[-\s]+)?fable[-\s]+5[.-]2$/.test(lower)) return 'claude-fable-5-2';
  if (/^opus(?:\s+[\d.]+)?$/.test(lower)) return 'opus';
  if (/^sonnet(?:\s+[\d.]+)?$/.test(lower)) return 'sonnet';
  if (/^haiku(?:\s+[\d.]+)?$/.test(lower)) return 'haiku';
  return trimmed;
}

/** Derives the model's provider via assignment.ts's `modelProvider`, falling back to the harness's default provider. */
export function providerForAgent(harness: string, model: string): Provider | undefined {
  const fromModel = modelProvider(model);
  if (fromModel) return fromModel;
  if (harness === 'claude') return 'anthropic';
  if (harness === 'agy') return 'google';
  if (harness === 'grok') return 'xai';
  if (harness === 'codex') return 'openai';
  return undefined;
}

export function weightForModel(model: string, loadWeights?: Record<string, number>): number {
  const weight = loadWeights?.[model];
  return typeof weight === 'number' && Number.isFinite(weight) && weight > 0 ? weight : DEFAULT_MODEL_WEIGHT;
}

function parseLabel(label: string): { name?: string; role?: string; model?: string } {
  const trimmed = label.trim();
  if (!trimmed) return {};
  // Dispatch label: "<name>: <role> (<model>, <rung>)" or "<name>: <role> (<model>)"
  const dispatched = /^([^:]+):\s*([a-z0-9-]+)\s*\(([^,)]+)(?:,\s*[^)]+)?\)$/i.exec(trimmed);
  if (dispatched) {
    return {
      name: dispatched[1].trim(),
      role: dispatched[2].trim().toLowerCase(),
      model: normalizeModelSlug(dispatched[3]),
    };
  }
  // Hand-labeled pane: "chief-of-staff (Fable 5.2)" or "coordinator (sonnet)"
  const simple = /^([a-z0-9_-]+)\s*\(([^,)]+)(?:,\s*[^)]+)?\)$/i.exec(trimmed);
  if (simple) {
    const token = simple[1].trim();
    return {
      name: token,
      role: token.toLowerCase(),
      model: normalizeModelSlug(simple[2]),
    };
  }
  return { name: trimmed };
}

function modelFromTerminalTitle(title: string): string | undefined {
  const match = /--model\s+(\S+)/.exec(title);
  return match ? normalizeModelSlug(match[1]) : undefined;
}

/**
 * Extracts running agent panes from raw Herdr pane objects.
 * Skips plain shell panes (no `agent`) and panes outside `workspaceId` when specified.
 */
export function extractAgentPanes(
  rawPanes: readonly Record<string, unknown>[],
  options: { workspaceId?: string; loadWeights?: Record<string, number> } = {},
): AgentPane[] {
  const out: AgentPane[] = [];
  for (const pane of rawPanes) {
    const workspaceId = typeof pane.workspace_id === 'string' ? pane.workspace_id : '';
    if (options.workspaceId !== undefined && workspaceId !== options.workspaceId) continue;

    const harness = typeof pane.agent === 'string' && pane.agent.trim() !== '' ? pane.agent.trim() : undefined;
    if (!harness) continue;

    const paneId = typeof pane.pane_id === 'string' ? pane.pane_id : '';
    const label = typeof pane.label === 'string' ? pane.label : '';
    const terminalTitle =
      typeof pane.terminal_title_stripped === 'string'
        ? pane.terminal_title_stripped
        : typeof pane.terminal_title === 'string'
          ? pane.terminal_title
          : '';
    const state = typeof pane.agent_status === 'string' && pane.agent_status ? pane.agent_status : 'unknown';

    const parsed = parseLabel(label);
    const model = parsed.model ?? modelFromTerminalTitle(terminalTitle) ?? harness;
    const provider = providerForAgent(harness, model);
    if (!provider) continue;

    const agent: AgentPane = {
      paneId,
      workspaceId,
      harness,
      name: parsed.name || paneId || harness,
      role: parsed.role || 'agent',
      model,
      provider,
      weight: weightForModel(model, options.loadWeights),
      state,
    };
    if (label) agent.label = label;
    out.push(agent);
  }
  return out;
}

/** Parses `herdr pane list` JSON stdout into running agent panes. */
export function parseHerdrPanes(
  stdout: string,
  options: { workspaceId?: string; loadWeights?: Record<string, number> } = {},
): AgentPane[] {
  let data: unknown;
  try {
    data = JSON.parse(stdout);
  } catch {
    throw new Error(`could not parse panes from herdr output: ${stdout.trim()}`);
  }
  const root = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
  const result = (root.result && typeof root.result === 'object' ? root.result : root) as Record<string, unknown>;
  if (!Array.isArray(result.panes)) {
    throw new Error(`could not parse panes from herdr output: ${stdout.trim()}`);
  }
  return extractAgentPanes(result.panes as Record<string, unknown>[], options);
}

/** Computes weighted load and share per provider from the running agent panes. */
export function computeBalance(agents: readonly AgentPane[]): BalanceSummary {
  const byProvider = new Map<Provider, AgentPane[]>();
  let totalWeight = 0;
  for (const agent of agents) {
    totalWeight += agent.weight;
    const list = byProvider.get(agent.provider);
    if (list) list.push(agent);
    else byProvider.set(agent.provider, [agent]);
  }

  const providers: ProviderLoad[] = [];
  for (const [provider, list] of byProvider.entries()) {
    const weight = list.reduce((sum, a) => sum + a.weight, 0);
    providers.push({
      provider,
      agents: list,
      weight,
      share: totalWeight > 0 ? weight / totalWeight : 0,
    });
  }
  providers.sort((a, b) => b.weight - a.weight || a.provider.localeCompare(b.provider));

  return {
    providers,
    totalAgents: agents.length,
    totalWeight,
    heaviest: providers[0] ?? null,
  };
}

/**
 * Pure check for whether an Assignment row may take work as a lighter-provider alternative:
 * never `human`/`cursor`, never `userPick`, never a row paused (`pausedUntil`) or out of usage (`outOfUsageUntil`)
 * today, and for a review role its `reviews` list must include `builderProvider` and the row must be from another
 * provider (a same-provider review is dispatch's call, made only when named).
 */
export function rowMayTakeWork(
  row: RoleRow,
  role: string,
  options: { builderProvider?: Provider; today?: Clock } = {},
): boolean {
  if (row.harness === 'human' || row.harness === 'cursor') return false;
  if (row.userPick === true) return false;
  const today = options.today ?? new Date();
  if (isPausedOn(row.pausedUntil, today)) return false;
  if (isOutOfUsageOn(row.outOfUsageUntil, today)) return false;
  if (isReviewRole(role)) {
    if (options.builderProvider === undefined) return false;
    if (providerForAgent(row.harness, rowModel(row)) === options.builderProvider) return false;
    return Boolean(row.reviews?.includes(options.builderProvider));
  }
  return true;
}

/**
 * Pure balance safeguard decision for `./wf dispatch`.
 * Refuses when all four hold:
 * 1. The selected row is on the provider with the largest share.
 * 2. That share, counting the new agent, exceeds `maxShare`.
 * 3. At least `minAgents` agents are already running.
 * 4. The role has another row on a strictly lighter provider that `rowMayTakeWork`.
 */
export function decideBalance(params: DecideBalanceParams): BalanceDecision {
  const thresholds = resolveBalanceThresholds(params.thresholds);
  if (params.agents.length < thresholds.minAgents) {
    return { action: 'start' };
  }

  const summary = computeBalance(params.agents);
  if (!summary.heaviest || summary.totalWeight <= 0) {
    return { action: 'start' };
  }

  const selectedRow = params.roleRows[params.selectedRowIndex];
  if (!selectedRow) return { action: 'start' };

  const selectedModel = rowModel(selectedRow);
  const selectedProvider = providerForAgent(selectedRow.harness, selectedModel);
  if (!selectedProvider) return { action: 'start' };

  const weightByProvider = new Map<Provider, number>();
  for (const p of summary.providers) weightByProvider.set(p.provider, p.weight);

  const currentWeight = weightByProvider.get(selectedProvider) ?? 0;
  if (currentWeight <= 0 || currentWeight < summary.heaviest.weight) {
    return { action: 'start' };
  }

  const addedWeight = weightForModel(selectedModel, params.loadWeights);
  const projectedWeight = currentWeight + addedWeight;
  const projectedTotal = summary.totalWeight + addedWeight;
  const currentShare = currentWeight / summary.totalWeight;
  const projectedShare = projectedWeight / projectedTotal;

  if (projectedShare <= thresholds.maxShare) {
    return { action: 'start' };
  }

  const alternatives: { index: number; model: string; provider: Provider; providerWeight: number }[] = [];
  params.roleRows.forEach((row, index) => {
    if (index === params.selectedRowIndex) return;
    if (!rowMayTakeWork(row, params.role, { builderProvider: params.builderProvider, today: params.today })) return;
    const model = rowModel(row);
    const provider = providerForAgent(row.harness, model);
    if (!provider || provider === selectedProvider) return;
    const providerWeight = weightByProvider.get(provider) ?? 0;
    if (providerWeight >= currentWeight) return;
    alternatives.push({ index, model, provider, providerWeight });
  });

  if (alternatives.length === 0) {
    return { action: 'start' };
  }

  // Prefer the lightest provider, breaking ties by Assignment row order.
  alternatives.sort((a, b) => a.providerWeight - b.providerWeight || a.index - b.index);
  const best = alternatives[0];

  const reason =
    `Provider balance: ${selectedProvider} carries ${currentWeight}/${summary.totalWeight} (${formatPct(currentShare)}) ` +
    `across ${params.agents.length} agents; adding ${params.role} on ${selectedModel} (weight ${addedWeight}) ` +
    `would make ${projectedWeight}/${projectedTotal} (${formatPct(projectedShare)}), over the ${formatPct(thresholds.maxShare)} limit. ` +
    `Use --row ${best.index} or --model ${best.model} (${best.provider}, current weight ${best.providerWeight}) instead, ` +
    `or pass --balance-ok "<reason>" if this ticket needs ${selectedModel}.`;

  return {
    action: 'refuse',
    reason,
    provider: selectedProvider,
    currentWeight,
    totalWeight: summary.totalWeight,
    currentShare,
    projectedShare,
    maxShare: thresholds.maxShare,
    runningAgents: params.agents.length,
    suggestedRow: best.index,
    suggestedModel: best.model,
    suggestedProvider: best.provider,
  };
}

export interface RoleGuidance {
  role: string;
  steerElsewhere: boolean;
  note: string;
  suggestedRow?: number;
  suggestedModel?: string;
}

export interface BalanceReportOptions {
  roles: Record<string, readonly RoleRow[]>;
  loadWeights?: Record<string, number>;
  thresholds?: Partial<BalanceThresholds>;
  /** The clock for `pausedUntil` (a Date, or a local `YYYY-MM-DD`); defaults to now. */
  today?: Clock;
}

/**
 * Computes per-role next-start guidance for `./wf balance`. A role's default is its first row not paused today,
 * as `./wf dispatch` picks it; the note names the paused rows skipped to reach it.
 */
export function roleBalanceGuidance(agents: readonly AgentPane[], options: BalanceReportOptions): RoleGuidance[] {
  const today = options.today ?? new Date();
  const guidance: RoleGuidance[] = [];
  for (const [role, rows] of Object.entries(options.roles)) {
    if (role === 'chief-of-staff' || rows.length === 0) continue;
    if (isReviewRole(role)) {
      const summary = computeBalance(agents);
      const thresholds = resolveBalanceThresholds(options.thresholds);
      if (agents.length < thresholds.minAgents || !summary.heaviest) {
        guidance.push({ role, steerElsewhere: false, note: 'ok (below minAgents)' });
        continue;
      }
      guidance.push({
        role,
        steerElsewhere: false,
        note: `depends on --builder-provider (heaviest: ${summary.heaviest.provider})`,
      });
      continue;
    }
    const firstLive = rows.findIndex((row) => !isPausedOn(row.pausedUntil, today));
    if (firstLive < 0) {
      const dates = [...new Set(rows.map((row) => row.pausedUntil))].join(', ');
      guidance.push({ role, steerElsewhere: false, note: `every row paused (until ${dates})` });
      continue;
    }
    const skipped = rows
      .slice(0, firstLive)
      .map((row, i) => `row ${i} paused until ${row.pausedUntil}`)
      .join(', ');
    const decision = decideBalance({
      agents,
      role,
      selectedRowIndex: firstLive,
      roleRows: rows,
      loadWeights: options.loadWeights,
      thresholds: options.thresholds,
      today,
    });
    if (decision.action === 'refuse') {
      guidance.push({
        role,
        steerElsewhere: true,
        note: `steer elsewhere -> --row ${decision.suggestedRow} (--model ${decision.suggestedModel}, ${decision.suggestedProvider})`,
        suggestedRow: decision.suggestedRow,
        suggestedModel: decision.suggestedModel,
      });
    } else {
      const defaultModel = rowModel(rows[firstLive]);
      guidance.push({
        role,
        steerElsewhere: false,
        note: `ok on default (${defaultModel}${skipped ? `; ${skipped}` : ''})`,
      });
    }
  }
  return guidance;
}

/** Human-readable report for `./wf balance`. */
export function formatBalanceReport(agents: readonly AgentPane[], options: BalanceReportOptions): string {
  const summary = computeBalance(agents);
  const thresholds = resolveBalanceThresholds(options.thresholds);
  const lines: string[] = [];

  if (summary.providers.length === 0) {
    lines.push('No running agent panes in this workspace.');
  } else {
    for (const p of summary.providers) {
      const list = p.agents
        .map((a) => (a.role === a.name ? `${a.role} (${a.model})` : `${a.role} ${a.name} (${a.model})`))
        .join(', ');
      lines.push(`${p.provider}: weight ${p.weight} (${formatPct(p.share)}) — ${list}`);
    }
  }

  const guidance = roleBalanceGuidance(agents, options);
  const heaviestText = summary.heaviest
    ? `${summary.heaviest.provider} (${summary.heaviest.weight}/${summary.totalWeight}, ${formatPct(summary.heaviest.share)})`
    : 'none';
  const roleParts = guidance.map((g) => `${g.role}: ${g.note}`).join('; ');
  lines.push(
    `heaviest: ${heaviestText} across ${summary.totalAgents} agents (limit ${formatPct(thresholds.maxShare)}, min ${thresholds.minAgents}) | next start: ${roleParts}`,
  );
  lines.push(
    'note: counts open agent panes in this repo workspace weighted by model (not tokens); headless reviewers, subagents, and other machines are not counted.',
  );
  return lines.join('\n');
}
