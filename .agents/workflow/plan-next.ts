// The routine's next ticket: plan files in, the pick and the RUNS.md skip lines out.
// Pure, so tests run it with fixture plans; the command (plan-next-cmd.mjs, `./wf plan-next`) reads the working
// tree, asks git which `done` branches are merged, and prints. It reuses the plan check's finding kinds and the
// Where reader (plan-check.ts).
// Written in erasable TypeScript only, so node runs it without a build step.

import { RUN_SCHEDULE, TRUNK } from './settings.mjs';
import { checkPlans, isLocalWhere, splitByBaseline, ticketStatus, ticketWhere, type Finding } from './plan-check.ts';

export type PlanNextInput = {
  files: Record<string, string>;
  /** `plan/ticket` keys whose branch is an ancestor of the trunk on origin. */
  merged?: readonly string[];
  /** Findings already on the trunk. A `review-on-builder-model` among them is not listed. */
  baselineFindings?: readonly Finding[];
  /** The run's start. The skip lines use this instant's date in the run schedule's time zone. */
  now?: Date;
};

export type PlanPick = { plan: string; ticket: string; file: string };

export type PlanSkip = {
  date: string;
  plan: string;
  ticket: string;
  kind: string;
  message: string;
};

export type PlanNextResult = {
  /** The plan files, with a mechanical mismatch's table row set to `done`. */
  files: Record<string, string>;
  date: string;
  skips: PlanSkip[];
  pick: PlanPick | null;
};

const TICKET_LINK = /\]\((?:\.\/)?issues\/((\d+)-[^)/]*\.md)\)/;
const HANDOFF_LINK = /\]\((?:\.\/)?([^)/]+)\/HANDOFF\.md\)/;
const BLOCKED_BY = /^(?:\*\*Blocked by:\*\*|Blocked by:)(.*)$/m;
const STATUS_LINE = /^(?:\*\*Status:\*\*|Status:)(.*)$/m;
const ON_BRANCH = /on branch\s+([A-Za-z0-9._/-]+)/;

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());

/** `YYYY-MM-DD` in the run schedule's time zone. An evening run stays on that day's date, not UTC's next day. */
export function localDate(now: Date): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: RUN_SCHEDULE.timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? '';
  return `${value('year')}-${value('month')}-${value('day')}`;
}

function queuePlans(text: string | undefined): { plan: string; state: string }[] {
  if (text === undefined) return [];
  const lines = text.split(/\r?\n/);
  const rows: { plan: string; state: string }[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].trim().startsWith('|')) continue;
    const header = cells(lines[i]);
    const stateColumn = header.findIndex((c) => c.toLowerCase() === 'state');
    const handoffColumn = header.findIndex((c) => c.toLowerCase() === 'handoff');
    if (stateColumn < 0 || handoffColumn < 0) continue;
    let j = i + 2;
    for (; j < lines.length && lines[j].trim().startsWith('|'); j++) {
      const row = cells(lines[j]);
      const plan = row[handoffColumn]?.match(HANDOFF_LINK)?.[1];
      if (!plan) continue;
      rows.push({ plan, state: (row[stateColumn] ?? '').trim().toLowerCase() });
    }
    i = j;
  }
  return rows;
}

function tableTickets(spec: string | undefined): { file: string; number: string }[] {
  if (spec === undefined) return [];
  const lines = spec.split(/\r?\n/);
  const tickets: { file: string; number: string }[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].trim().startsWith('|')) continue;
    const header = cells(lines[i]);
    if (!header.includes('#') || !header.some((c) => c.toLowerCase() === 'status')) continue;
    let j = i + 2;
    for (; j < lines.length && lines[j].trim().startsWith('|'); j++) {
      const link = lines[j].match(TICKET_LINK);
      if (!link) continue;
      tickets.push({ file: link[1], number: link[2] });
    }
    i = j;
  }
  return tickets.sort((a, b) => Number(a.number) - Number(b.number) || a.file.localeCompare(b.file));
}

function ticketPath(files: Record<string, string>, plan: string, ticket: string): string | undefined {
  const prefix = `${plan.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/issues/`;
  return Object.keys(files).find((path) => {
    const match = path.match(new RegExp(`^${prefix}(\\d+)-[^/]*\\.md$`));
    return match !== null && match !== undefined && Number(match[1]) === Number(ticket);
  });
}

function ticketText(files: Record<string, string>, plan: string, ticket: string): string | undefined {
  const path = ticketPath(files, plan, ticket);
  return path === undefined ? undefined : files[path];
}

/** Branch names on a `done` ticket's Status line (`on branch p-04`). */
export function branchNames(text: string): string[] {
  const line = text.match(STATUS_LINE)?.[1] ?? '';
  const name = line.match(ON_BRANCH)?.[1];
  return name === undefined ? [] : [name];
}

/**
 * `status-mismatch` findings whose ticket already says `done`, with the branch names the command can ask git about.
 * A key is `plan/ticket`.
 */
export function doneOnBranch(files: Record<string, string>): { key: string; branches: string[] }[] {
  const out: { key: string; branches: string[] }[] = [];
  for (const finding of checkPlans(files)) {
    if (finding.kind !== 'status-mismatch') continue;
    const text = ticketText(files, finding.plan, finding.ticket);
    if (text === undefined || ticketStatus(text) !== 'done') continue;
    out.push({ key: `${finding.plan}/${finding.ticket}`, branches: branchNames(text) });
  }
  return out;
}

function sameTicket(plan: string, ticket: string, key: string): boolean {
  const slash = key.indexOf('/');
  if (slash < 0) return false;
  return key.slice(0, slash) === plan && Number(key.slice(slash + 1)) === Number(ticket);
}

function mergedByCaller(merged: readonly string[], plan: string, ticket: string): boolean {
  return merged.some((key) => sameTicket(plan, ticket, key));
}

/**
 * A RUNS.md entry records the merge when its heading names the ticket (`ticket 04`) and its
 * Outcome line is exactly `merged`. A bare `fix 25` is not a ticket, a date is not a ticket, and `merged the docs`
 * is not an outcome of merged.
 */
function runsRecordsMerge(runs: string | undefined, ticket: string): boolean {
  if (runs === undefined) return false;
  const wanted = Number(ticket);
  for (const entry of runs.split(/^## /m).slice(1)) {
    const heading = entry.split(/\r?\n/, 1)[0] ?? '';
    const names = [...heading.matchAll(/\btickets?\s+(\d+)\b/gi)];
    if (!names.some((m) => Number(m[1]) === wanted)) continue;
    const outcome = (entry.match(/outcome:([^\n]*)/i)?.[1] ?? '').replace(/\*/g, '').trim();
    if (/^merged\.?$/i.test(outcome)) return true;
  }
  return false;
}

/** Cells of a markdown row, treating `\|` as text rather than a column break. */
function unescapedCells(line: string): string[] {
  const parts: string[] = [];
  let buf = '';
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '\\') {
      buf += line[i] + (line[i + 1] ?? '');
      i += 1;
      continue;
    }
    if (line[i] === '|') {
      parts.push(buf);
      buf = '';
      continue;
    }
    buf += line[i];
  }
  parts.push(buf);
  if ((parts[0] ?? '').trim() === '') parts.shift();
  if ((parts[parts.length - 1] ?? '').trim() === '') parts.pop();
  return parts.map((part) => part.trim());
}

/** Replaces the status cell, counting only unescaped pipes, so a `\|` inside an earlier cell stays put. */
function replaceStatusCell(line: string, statusColumn: number, next: string): string {
  let col = -1;
  let start = -1;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '\\') {
      i += 1;
      continue;
    }
    if (line[i] !== '|') continue;
    col += 1;
    if (col === statusColumn) start = i + 1;
    else if (col === statusColumn + 1 && start >= 0) {
      const raw = line.slice(start, i);
      const lead = raw.match(/^\s*/)?.[0] ?? '';
      const trail = raw.match(/\s*$/)?.[0] ?? '';
      return `${line.slice(0, start)}${lead}${next}${trail}${line.slice(i)}`;
    }
  }
  return line;
}

/** Sets the status cell of the row linking `issues/${file}` to `done`, keeping the file's own newline. */
function setTableDone(spec: string, file: string): string {
  const newline = spec.includes('\r\n') ? '\r\n' : '\n';
  const lines = spec.split(/\r?\n/);
  const link = new RegExp(`issues/${escapeRegExp(file)}\\)`);
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].trim().startsWith('|')) continue;
    const header = cells(lines[i]);
    const statusColumn = header.findIndex((c) => c.toLowerCase() === 'status');
    if (!header.includes('#') || statusColumn < 0) continue;
    let j = i + 2;
    for (; j < lines.length && lines[j].trim().startsWith('|'); j++) {
      if (!link.test(lines[j])) continue;
      const cell = unescapedCells(lines[j])[statusColumn] ?? '';
      if (cell.match(/^[\s*_`]*([A-Za-z-]+)/)?.[1].toLowerCase() === 'done') continue;
      lines[j] = replaceStatusCell(lines[j], statusColumn, 'done');
    }
    i = j;
  }
  return lines.join(newline);
}

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

type Blocker = { plan: string; ticket: string };

/**
 * Same-plan numbers on the Blocked by line, plus `other-plan N` and a markdown link to another plan's ticket.
 * A line that starts `None` has no blockers. A date is not a ticket number.
 */
/** Plan slugs this input actually has: queue rows, and any `plan/` path. Longest first. */
function planSlugs(files: Record<string, string>): string[] {
  const slugs = new Set<string>();
  for (const row of queuePlans(files['QUEUE.md'])) slugs.add(row.plan);
  for (const path of Object.keys(files)) {
    const plan = path.match(/^([^/]+)\//)?.[1];
    if (plan !== undefined) slugs.add(plan);
  }
  return [...slugs].sort((a, b) => b.length - a.length);
}

function blockersOf(text: string, plan: string, knownPlans: readonly string[]): Blocker[] {
  const raw = text.match(BLOCKED_BY)?.[1] ?? '';
  const body = raw.replace(/\*\*/g, '').trim();
  if (/^none\b/i.test(body)) return [];
  const blockers: Blocker[] = [];
  const seen = new Set<string>();
  const add = (blockerPlan: string, ticket: string) => {
    const key = `${blockerPlan}/${Number(ticket)}`;
    if (seen.has(key)) return;
    seen.add(key);
    blockers.push({ plan: blockerPlan, ticket: String(Number(ticket)) });
  };
  let rest = body.replace(/\b\d{4}-\d{2}-\d{2}\b/g, ' ');
  for (const link of rest.matchAll(/\]\([^)]*?\/([a-z0-9-]+)\/issues\/(\d+)-[^)]*\)/gi)) {
    add(link[1], link[2]);
  }
  rest = rest.replace(/\[[^\]]*\]\([^)]*?\/[a-z0-9-]+\/issues\/\d+-[^)]*\)/gi, ' ').replace(/\bwas\s+\d+\b/gi, ' ');
  for (const slug of knownPlans) {
    const short = slug.replace(/-\d{4}-\d{2}-\d{2}$/, '');
    for (const name of short === slug ? [slug] : [slug, short]) {
      const cross = new RegExp(`\\b${escapeRegExp(name)}\\s+(\\d+)\\b(?:\\s+and\\s+(\\d+))?`, 'gi');
      for (const match of rest.matchAll(cross)) {
        add(slug, match[1]);
        if (match[2] !== undefined) add(slug, match[2]);
      }
      rest = rest.replace(cross, ' ');
    }
  }
  for (const number of rest.matchAll(/\b(\d+)\b/g)) add(plan, number[1]);
  return blockers;
}

function blockersDone(files: Record<string, string>, plan: string, text: string): boolean {
  const known = planSlugs(files);
  return blockersOf(text, plan, known).every((blocker) => {
    const ticket = ticketText(files, blocker.plan, blocker.ticket);
    if (ticket === undefined) return false;
    const status = ticketStatus(ticket);
    return status === 'done' || status === 'resolved';
  });
}

function flagsTicket(finding: Finding): boolean {
  return finding.kind !== 'review-on-builder-model' && /^\d+$/.test(finding.ticket);
}

/** The first pickable ticket, the RUNS.md skip lines, and the mechanical table fix. */
export function planNext(input: PlanNextInput): PlanNextResult {
  const now = input.now ?? new Date();
  const date = localDate(now);
  const merged = input.merged ?? [];
  const files: Record<string, string> = { ...input.files };

  const fixed: { plan: string; ticket: string }[] = [];
  for (const [path, text] of Object.entries(files)) {
    const ticket = path.match(/^([^/]+)\/issues\/((\d+)-[^/]+\.md)$/);
    if (ticket === null || ticketStatus(text) !== 'done') continue;
    const plan = ticket[1];
    const file = ticket[2];
    const number = ticket[3];
    const recorded = runsRecordsMerge(files[`${plan}/RUNS.md`], number);
    if (!recorded && !mergedByCaller(merged, plan, number)) continue;
    const specPath = `${plan}/spec.md`;
    const spec = files[specPath];
    if (spec === undefined) continue;
    const next = setTableDone(spec, file);
    if (next === spec) continue;
    files[specPath] = next;
    fixed.push({ plan, ticket: number });
  }

  const findings = checkPlans(files);
  const freshReviews = new Set(
    splitByBaseline(findings, [...(input.baselineFindings ?? [])]).fresh.filter((f) => f.kind === 'review-on-builder-model'),
  );
  const flagged = new Set(findings.filter(flagsTicket).map((f) => `${f.plan}/${f.ticket}`));

  const skips: PlanSkip[] = [];
  for (const item of fixed) {
    skips.push({
      date,
      plan: item.plan,
      ticket: item.ticket,
      kind: 'fixed',
      message: `table row set to done in ${item.plan}/spec.md; commit that file to ${TRUNK} with this run's RUNS.md entry`,
    });
  }
  for (const finding of findings) {
    if (finding.kind === 'review-on-builder-model') {
      if (!freshReviews.has(finding)) continue;
      skips.push({ date, plan: finding.plan, ticket: finding.ticket, kind: finding.kind, message: finding.message });
      continue;
    }
    if (!flagsTicket(finding)) continue;
    skips.push({ date, plan: finding.plan, ticket: finding.ticket, kind: finding.kind, message: finding.message });
  }

  const queue = queuePlans(files['QUEUE.md']);
  let pick: PlanPick | null = null;
  for (const row of queue) {
    if (row.state !== 'active') continue;
    for (const item of tableTickets(files[`${row.plan}/spec.md`])) {
      const text = files[`${row.plan}/issues/${item.file}`];
      if (text === undefined || ticketStatus(text) !== 'ready-for-agent') continue;
      const where = ticketWhere(text);
      const key = `${row.plan}/${item.number}`;
      if (pick === null && isLocalWhere(where) && !flagged.has(key)) {
        skips.push({ date, plan: row.plan, ticket: item.number, kind: 'local', message: `Where is ${where}` });
      }
      if (pick !== null || where !== 'routine' || flagged.has(key) || !blockersDone(files, row.plan, text)) continue;
      pick = { plan: row.plan, ticket: item.number, file: item.file };
    }
  }

  return { files, date, skips, pick };
}

/** The lines the routine copies into RUNS.md: the date, each skip, and the pick. */
export function formatPlanNext(result: PlanNextResult): string {
  const lines = [result.date, "Copy these lines into this run's RUNS.md entry and its notification."];
  for (const skip of result.skips) {
    lines.push(`${skip.date} ${skip.plan} ${skip.ticket} ${skip.kind}: ${skip.message}`);
  }
  lines.push(result.pick === null ? 'pick: none' : `pick: ${result.pick.plan} ${result.pick.ticket} issues/${result.pick.file}`);
  return `${lines.join('\n')}\n`;
}
