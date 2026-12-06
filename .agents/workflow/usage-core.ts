// Pure logic for `./wf usage` (usage.mjs): turns each provider CLI's probe outcome into a usage entry,
// and formats the entries as a human summary or JSON. The entrypoint does the spawning; nothing here touches the
// process or the filesystem. Written in erasable TypeScript only, so Node runs it directly without a build step.
// Facts it relies on: `grok usage --json` prints the plan's quota; the Claude Code, Codex and Antigravity CLIs
// have no usage subcommand, so their limits show only in the TUI.

export type Provider = 'grok' | 'claude' | 'codex' | 'antigravity';

/** What happened when the entrypoint ran a provider's CLI. */
export type CommandOutcome =
  | { kind: 'exited'; code: number; stdout: string; stderr: string }
  | { kind: 'timeout'; afterMs: number }
  | { kind: 'not-found' }
  | { kind: 'error'; message: string };

export interface Quota {
  /** The limit's window, as the provider names it (`monthly`, `five-hour`, ...). */
  name: string;
  /** Percent of the limit left, 0-100, one decimal. */
  remainingPercent: number;
  /** ISO time the window resets, when the provider says. */
  resetsAt?: string;
}

export interface ProviderUsage {
  provider: Provider;
  status: 'ok' | 'unavailable';
  plan?: string;
  quotas?: Quota[];
  payAsYouGo?: { usedCents: number; limitCents: number; remainingCents: number };
  /** Why the numbers are missing (status `unavailable`). */
  reason?: string;
  /** How a person reads the numbers by hand. */
  howToCheck?: string;
  /** Anything else worth saying (a partial failure). */
  note?: string;
  /** The CLI's `--version` line, for the interactive-only providers. */
  version?: string;
}

/** The command the entrypoint runs per provider, and how a person checks by hand. */
export const PROBES: Record<Provider, { bin: string; args: string[]; timeoutMs: number; howToCheck: string }> = {
  grok: { bin: 'grok', args: ['usage', '--json'], timeoutMs: 8000, howToCheck: 'run `grok usage`' },
  claude: {
    bin: 'claude',
    args: ['--version'],
    timeoutMs: 3000,
    howToCheck: 'open `claude` and type /usage to see the 5-hour and weekly limits',
  },
  codex: {
    bin: 'codex',
    args: ['--version'],
    timeoutMs: 3000,
    howToCheck: 'open `codex` and type /status to see the usage limits',
  },
  antigravity: {
    bin: 'agy',
    args: ['--version'],
    timeoutMs: 3000,
    howToCheck: 'open `agy` and type /usage to see the 5-hour and weekly limits of the Gemini and Claude groups',
  },
};

function firstLine(text: string): string {
  return text.split(/\r?\n/).map((l) => l.trim()).find(Boolean) ?? '';
}

/** A reason string for an outcome that never produced usable output, or null when the command exited 0. */
function failureReason(bin: string, args: string[], outcome: CommandOutcome): string | null {
  const command = [bin, ...args.filter((a) => !a.startsWith('-'))].join(' ');
  switch (outcome.kind) {
    case 'not-found':
      return `${bin} not installed`;
    case 'timeout':
      return `${command} timed out after ${Math.round(outcome.afterMs / 1000)}s`;
    case 'error':
      return `${command} failed: ${outcome.message}`;
    case 'exited': {
      if (outcome.code === 0) return null;
      const detail = firstLine(outcome.stderr) || firstLine(outcome.stdout);
      return `${command} exited ${outcome.code}${detail ? `: ${detail}` : ''}`;
    }
  }
}

/** The how-to-check for a CLI that is missing: install it first. */
const installThen = (bin: string, howToCheck: string) => `install \`${bin}\`, then ${howToCheck}`;

const round1 = (n: number) => Math.round(n * 10) / 10;
const clampPercent = (n: number) => Math.min(100, Math.max(0, n));

export function grokUsage(outcome: CommandOutcome): ProviderUsage {
  const { bin, args, howToCheck } = PROBES.grok;
  const unavailable = (reason: string): ProviderUsage => ({ provider: 'grok', status: 'unavailable', reason, howToCheck });

  if (outcome.kind === 'not-found') return { ...unavailable(`${bin} not installed`), howToCheck: installThen(bin, howToCheck) };
  const failed = failureReason(bin, args, outcome);
  if (failed !== null || outcome.kind !== 'exited') return unavailable(failed ?? 'no output');

  let data: unknown;
  try {
    data = JSON.parse(outcome.stdout);
  } catch {
    return unavailable('grok usage --json output unreadable (not JSON)');
  }
  if (typeof data !== 'object' || data === null) return unavailable('grok usage --json output unreadable');
  const d = data as Record<string, unknown>;

  if (d.status !== 'ok') {
    const message = typeof d.message === 'string' ? d.message : typeof d.error === 'string' ? d.error : '';
    return unavailable(`grok usage reported status ${String(d.status)}${message ? `: ${message}` : ''}`);
  }
  if (typeof d.usedPercent !== 'number') return unavailable('grok usage --json output unreadable (no usedPercent)');

  const quota: Quota = {
    name: typeof d.period === 'string' ? d.period : 'plan',
    remainingPercent: round1(clampPercent(100 - d.usedPercent)),
  };
  if (typeof d.resetsAt === 'string') quota.resetsAt = d.resetsAt;

  const usage: ProviderUsage = { provider: 'grok', status: 'ok', quotas: [quota] };
  if (typeof d.plan === 'string') usage.plan = d.plan;

  const payg = d.payAsYouGo as Record<string, unknown> | null | undefined;
  if (payg && typeof payg.usedCents === 'number' && typeof payg.limitCents === 'number') {
    usage.payAsYouGo = {
      usedCents: payg.usedCents,
      limitCents: payg.limitCents,
      remainingCents: Math.max(0, payg.limitCents - payg.usedCents),
    };
  }
  if (d.partialFailure !== null && d.partialFailure !== undefined) {
    usage.note = `partial failure: ${typeof d.partialFailure === 'string' ? d.partialFailure : JSON.stringify(d.partialFailure)}`;
  }
  return usage;
}

/** Claude Code, Codex and Antigravity show their limits only in the TUI: report the CLI is there, and how to check. */
export function interactiveOnlyUsage(provider: 'claude' | 'codex' | 'antigravity',versionOutcome: CommandOutcome): ProviderUsage {
  const { bin, args, howToCheck } = PROBES[provider];
  const usage: ProviderUsage = {
    provider,
    status: 'unavailable',
    reason: 'no non-interactive usage command',
    howToCheck,
  };
  if (versionOutcome.kind === 'not-found') {
    usage.reason = `${bin} not installed`;
    usage.howToCheck = installThen(bin, howToCheck);
  }
  else if (versionOutcome.kind === 'exited' && versionOutcome.code === 0) {
    const version = firstLine(versionOutcome.stdout);
    if (version) usage.version = version;
  } else {
    usage.note = failureReason(bin, args, versionOutcome) ?? undefined;
  }
  return usage;
}

function formatReset(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${date.toISOString().slice(0, 16).replace('T', ' ')} UTC`;
}

const dollars = (cents: number) => `$${(cents / 100).toFixed(2)}`;

function describeUsage(usage: ProviderUsage): string {
  if (usage.status === 'unavailable') {
    return `unavailable (${usage.reason}; check: ${usage.howToCheck})${usage.note ? ` [${usage.note}]` : ''}`;
  }
  const parts = (usage.quotas ?? []).map(
    (q) => `${q.name} ${q.remainingPercent}% left${q.resetsAt ? ` (resets ${formatReset(q.resetsAt)})` : ''}`,
  );
  if (usage.payAsYouGo) {
    parts.push(`pay-as-you-go ${dollars(usage.payAsYouGo.remainingCents)} left of ${dollars(usage.payAsYouGo.limitCents)}`);
  }
  const body = parts.join('; ');
  return `${usage.plan ? `${usage.plan}: ` : ''}${body}${usage.note ? ` [${usage.note}]` : ''}`;
}

export function formatUsageReport(usages: ProviderUsage[]): string {
  const width = Math.max(...usages.map((u) => u.provider.length)) + 2;
  const lines = ['Remaining usage by provider:'];
  for (const usage of usages) lines.push(`${usage.provider.padEnd(width)}${describeUsage(usage)}`);
  return `${lines.join('\n')}\n`;
}

export function usageReportJson(usages: ProviderUsage[], now: Date): { generatedAt: string; providers: ProviderUsage[] } {
  return { generatedAt: now.toISOString(), providers: usages };
}
