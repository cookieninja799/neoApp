// The plan check: plan files as text in, findings out. Pure, so tests run it over fixture trees; the command around
// it (check-plans.mjs, `./wf check-plans`) only reads the plans folder and prints.
//
// Paths are relative to the plans folder with forward slashes: `<plan>/spec.md`, `<plan>/issues/NN-<slug>.md`,
// `QUEUE.md`, `findings/INBOX.md` and `<plan>/HANDOFF.md`. Every other file is ignored. A plan whose spec.md has a
// ticket table (a `#` and a `Status` column, rows linking `issues/NN-*.md`) has its tickets checked against that
// table; every plan's tickets are checked for an open question line on a ticket that isn't `needs-info` (any other
// status, an unknown one or none). A wayfinder child (a `Type:` line) is compared only when the table lists it.
// `QUEUE.md` Notes, `findings/INBOX.md` and `<plan>/HANDOFF.md` are checked for stale `row N` queue references.
// Every open build ticket needs a `**Where:**` line naming where it is built, and any Where line must hold a valid
// value. Every open build ticket also needs a `Removes:` line.
// Each `<plan>/RUNS.md` entry's `Models:` line is checked for a review on the builder's model.
// A ticket's acceptance boxes (above `## Comments`): a ticked `Runtime check` box must name a `runtime-checks/` path
// that exists (the caller lists `<plan>/runtime-checks/**` with empty text), and a `done` ticket has none unticked.
// Landed tickets that broke either rule before it existed are grandfathered by name (GRANDFATHERED).
// Given the commits on the remote trunk (the caller reads them), a done ticket whose Status says it landed as a commit
// (`merged to <trunk> as <sha>`, `landed on <trunk> at <sha>`) must name commits the trunk has.
// Given the branches origin has (as last fetched: the caller reads them, this module never asks git), `QUEUE.md` and
// each `<plan>/HANDOFF.md` are checked for a backticked reference to a branch origin no longer has.
// Written in erasable TypeScript only, so node runs it without a build step.

import { ORIGIN_TRUNK, TRUNK } from './settings.mjs';

export type FindingKind =
  | 'open-question-not-needs-info'
  | 'status-mismatch'
  | 'missing-row'
  | 'missing-ticket'
  | 'unknown-status'
  | 'missing-where'
  | 'unknown-where'
  | 'missing-removes'
  | 'queue-row-number'
  | 'gone-branch'
  | 'review-on-builder-model'
  | 'runtime-check-without-evidence'
  | 'done-with-open-boxes'
  | 'done-commit-not-on-trunk';

export type Finding = {
  plan: string;
  /** The ticket number as written in its file name, e.g. `02` (for a RUNS.md entry, its heading's ticket or date). */
  ticket: string;
  kind: FindingKind;
  message: string;
};

/** The roles in docs/agents/triage-labels.md, `done`, and the wayfinder statuses. */
const KNOWN_STATUSES = new Set([
  'needs-triage',
  'needs-info',
  'ready-for-agent',
  'ready-for-human',
  'wontfix',
  'done',
  'open',
  'claimed',
  'resolved',
]);

/** Statuses that close a ticket: it is never built again, so it needs no Where or Removes line. */
const CLOSED_STATUSES = new Set(['done', 'wontfix', 'resolved']);

/**
 * Where a ticket is built (docs/agents/issue-tracker.md): the scheduled `routine`, or a local session: `local`, or
 * `local (<name>)` naming a machine (machine names differ per repo, so any text without parentheses is accepted).
 */
const WHERE_VALUES_TEXT = ['routine', 'local', 'local (<name>)'];
/** `Where: x` or `**Where:** x` at the start of a line; the first one in the file is the ticket's. */
const WHERE_LINE = /^(?:\*\*Where:\*\*|Where:)(.*)$/m;
/** `Removes: x` or `**Removes:** x` at the start of a line. Presence is the check; the words are the ticket's. */
const REMOVES_LINE = /^(?:\*\*Removes:\*\*|Removes:)/m;
/** The value, then the end of the line, a trailing period, or a reason after `. ` or `: `. */
const WHERE_VALUE = /^(local(?: \([^()]+\))?|routine)(?:\.?$|[.:]\s+\S)/;

/** The first Where line's text (`raw`, undefined when there is none) and its value (undefined when not one of the three). */
function readWhere(text: string): { raw?: string; value?: string } {
  const raw = text.match(WHERE_LINE)?.[1].trim();
  return { raw, value: raw?.match(WHERE_VALUE)?.[1] };
}

/** The ticket's Where value (`routine`, `local` or `local (<name>)`), or undefined when it has no Where line or its value is not valid. */
export const ticketWhere = (text: string): string | undefined => readWhere(text).value;

/** True for `local` and `local (<name>)`: a ticket built in a local session, not by the routine. */
export const isLocalWhere = (value: string | undefined): boolean => value !== undefined && /^local(?: \([^()]+\))?$/.test(value);

const SPEC_PATH = /^([^/]+)\/spec\.md$/;
const TICKET_PATH = /^([^/]+)\/issues\/((\d+)-[^/]*\.md)$/;
const HANDOFF_PATH = /^([^/]+)\/HANDOFF\.md$/;
const RUNS_PATH = /^([^/]+)\/RUNS\.md$/;
/** A file under a plan's runtime-checks folder: only its path is used (the caller passes it with empty text). */
export const EVIDENCE_FILE = /^[^/]+\/runtime-checks\/.+/;
/** `Status: x` or `**Status:** x` at the start of a line; the first one in the file is the ticket's. */
const STATUS_LINE = /^(?:\*\*Status:\*\*|Status:)(.*)$/m;
/** At the start of a line, after optional indentation, a list marker and bold. See docs/agents/issue-tracker.md. */
const OPEN_QUESTION_LINE = /^[ \t]*(?:(?:[-*+]|\d+[.)])[ \t]+)?(?:\*\*|__)?Open question \(user\):/m;
/** A wayfinder child (docs/agents/issue-tracker.md, "Wayfinding operations") has a `Type:` line; a build ticket doesn't. */
const TYPE_LINE = /^(?:\*\*Type:\*\*|Type:)/m;
const TICKET_LINK = /\]\((?:\.\/)?issues\/((\d+)-[^)/]*\.md)\)/;
const HANDOFF_LINK = /\]\((?:\.\/)?([^)/]+)\/HANDOFF\.md\)/;
/** Any `row N` / `rows N` / `row #N` reference inside QUEUE.md's Notes column. */
const ROW_NUMBER = /\brows?\s+#?\d+\b/gi;
/** A `QUEUE row N` / `queue ... row N` reference in INBOX.md or a plan's HANDOFF.md (ignores UI rows and `--row N`). */
const QUEUE_ROW_NUMBER = /\bqueue(?:\.md)?(?:\]\([^)]*\))?(?:\s+\w+){0,2}\s+rows?\s+#?\d+\b/gi;

/** The status word only: `done (2026-11-17, on branch …)` → `done`. */
const statusWord = (text: string): string | undefined => text.match(/^[\s*_`]*([A-Za-z-]+)/)?.[1].toLowerCase();

/** A ticket file's status word (`done`, `ready-for-agent`, …) from its first Status line, or undefined without one. */
export function ticketStatus(text: string): string | undefined {
  const statusText = text.match(STATUS_LINE)?.[1].trim();
  return statusText === undefined ? undefined : statusWord(statusText);
}

/** A ticket file's first Status line, as written, and its 1-based line number; undefined without one. */
export function ticketStatusLine(text: string): { line: number; text: string } | undefined {
  const m = STATUS_LINE.exec(text);
  if (!m) return undefined;
  return { line: text.slice(0, m.index).split('\n').length, text: m[0].trim() };
}

type Ticket = { file: string; number: string; text: string };
type Row = { file: string; number: string; status: string };
type Plan = { spec?: string; tickets: Ticket[] };

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());

/** The rows of every ticket table in a spec, keyed by ticket file name; undefined when the spec has none. */
function ticketTable(spec: string): Map<string, Row> | undefined {
  const lines = spec.split(/\r?\n/);
  const rows = new Map<string, Row>();
  let found = false;
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].trim().startsWith('|')) continue;
    const header = cells(lines[i]);
    const statusColumn = header.findIndex((c) => c.toLowerCase() === 'status');
    if (!header.includes('#') || statusColumn < 0) continue;
    // Skip the header and its |---| separator, then read rows until the table ends.
    let j = i + 2;
    for (; j < lines.length && lines[j].trim().startsWith('|'); j++) {
      const link = lines[j].match(TICKET_LINK);
      if (!link) continue;
      found = true;
      rows.set(link[1], { file: link[1], number: link[2], status: cells(lines[j])[statusColumn] ?? '' });
    }
    i = j;
  }
  return found ? rows : undefined;
}

function groupByPlan(files: Record<string, string>): Map<string, Plan> {
  const plans = new Map<string, Plan>();
  const plan = (name: string) => {
    if (!plans.has(name)) plans.set(name, { tickets: [] });
    return plans.get(name)!;
  };
  for (const [path, text] of Object.entries(files)) {
    const spec = path.match(SPEC_PATH);
    if (spec) plan(spec[1]).spec = text;
    const ticket = path.match(TICKET_PATH);
    if (ticket) plan(ticket[1]).tickets.push({ file: ticket[2], number: ticket[3], text });
  }
  return plans;
}

/** The open-question-not-needs-info message, naming the fix: close a `done` ticket's question out, park any other. */
function openQuestionMessage(file: string, statusText: string | undefined, status: string | undefined): string {
  const answered = '"Answered (user, YYYY-MM-DD): ..."';
  if (status === 'done') {
    return `issues/${file} is done but still has an "Open question (user):" line; rewrite it as ${answered} with the user's answer, or, if it is still open, set the ticket to needs-info`;
  }
  const statusClause =
    statusText === undefined ? 'has no Status line' : status === undefined ? 'has an empty Status line' : `is ${status}`;
  return `issues/${file} ${statusClause} but has an "Open question (user):" line; set it to needs-info, or, if the user has answered, rewrite the line as ${answered}`;
}

/** A checkbox line: `- [ ] text` or `- [x] text`. */
const BOX_LINE = /^[ \t]*[-*+][ \t]+\[([ xX])\][ \t]+(.*)$/;
const RUNTIME_BOX = /^Runtime check\b/i;
/** A path to runtime-check evidence: `runtime-checks/...`, optionally after `docs/plans/<plan>/`. */
const EVIDENCE_PATH = /(?:docs\/plans\/([^/\s`'"()]+)\/)?(runtime-checks\/[^\s`'"()<>\]]*)/g;

/**
 * Landed tickets that broke a box rule before it existed (2026-12-10). Each is let through for the kinds it names
 * only; a new ticket, or a new kind on one of these, is not. Shrink the list as tickets are fixed; never add to it.
 */
const GRANDFATHERED: { plan: string; ticket: string; kinds: FindingKind[]; date: string }[] = [
  ...['05', '06', '07', '08', '09', '13', '14', '15', '16', '17', '18'].map((ticket) => ({
    plan: 'connected-system',
    ticket,
    kinds: ['runtime-check-without-evidence'] as FindingKind[],
    date: '2026-12-10',
  })),
  { plan: 'connected-system', ticket: '10', kinds: ['runtime-check-without-evidence', 'done-with-open-boxes'], date: '2026-12-10' },
  { plan: 'guided-tour', ticket: '01', kinds: ['runtime-check-without-evidence'], date: '2026-12-10' },
  { plan: 'guided-tour', ticket: '02', kinds: ['done-with-open-boxes'], date: '2026-12-10' },
  { plan: 'guided-tour', ticket: '03', kinds: ['done-with-open-boxes'], date: '2026-12-10' },
  { plan: 'guided-tour', ticket: '04', kinds: ['done-with-open-boxes'], date: '2026-12-11' },
  { plan: 'guided-tour', ticket: '05', kinds: ['done-with-open-boxes'], date: '2026-12-11' },
  ...['07', '10', '11'].map((ticket) => ({
    plan: 'scene-rebuild',
    ticket,
    kinds: ['runtime-check-without-evidence'] as FindingKind[],
    date: '2026-12-10',
  })),
];

const isGrandfathered = (plan: string, ticket: string, kind: FindingKind): boolean =>
  GRANDFATHERED.some((g) => g.plan === plan && g.ticket === ticket && g.kinds.includes(kind));

/** The ticket's boxes above its `## Comments` heading: the acceptance boxes, with their 1-based line numbers. */
function acceptanceBoxes(text: string): { line: number; ticked: boolean; text: string }[] {
  const boxes: { line: number; ticked: boolean; text: string }[] = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    if (/^##\s+Comments\s*$/.test(lines[i])) break;
    const m = BOX_LINE.exec(lines[i]);
    if (m) boxes.push({ line: i + 1, ticked: m[1] !== ' ', text: m[2].trim() });
  }
  return boxes;
}

/**
 * A ticked Runtime check box must name its evidence, a `runtime-checks/...` path that exists among `evidence` (paths
 * under the plans folder); a done ticket must have every acceptance box ticked.
 */
function checkBoxes(plan: string, ticket: Ticket, evidence: ReadonlySet<string>): { kind: FindingKind; message: string }[] {
  const out: { kind: FindingKind; message: string }[] = [];
  const boxes = acceptanceBoxes(ticket.text);
  const exists = (p: string) => evidence.has(p) || [...evidence].some((e) => e.startsWith(`${p}/`));
  for (const box of boxes) {
    if (!box.ticked || !RUNTIME_BOX.test(box.text)) continue;
    const paths = [...box.text.matchAll(EVIDENCE_PATH)].map((m) => `${m[1] ?? plan}/${m[2].replace(/[.,;:]+$/, '').replace(/\/$/, '')}`);
    if (paths.length === 0) {
      out.push({
        kind: 'runtime-check-without-evidence',
        message: `issues/${ticket.file}:${box.line} ticks a Runtime check box that names no evidence; name its runtime-checks/<date>-ticket-NN/ folder`,
      });
      continue;
    }
    const missing = paths.filter((p) => !exists(p));
    if (missing.length > 0) {
      out.push({
        kind: 'runtime-check-without-evidence',
        message: `issues/${ticket.file}:${box.line} ticks a Runtime check box whose evidence is not there: ${missing.map((p) => `docs/plans/${p}`).join(', ')}`,
      });
    }
  }
  if (ticketStatus(ticket.text) === 'done') {
    const open = boxes.filter((b) => !b.ticked);
    if (open.length > 0) {
      out.push({
        kind: 'done-with-open-boxes',
        message: `issues/${ticket.file} is done with ${open.length} unticked box${open.length === 1 ? '' : 'es'}, first at line ${open[0].line}: "${open[0].text.slice(0, 80)}"`,
      });
    }
  }
  return out;
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/**
 * Where a done Status says the ticket landed: `merged to <trunk> as <sha>`, `landed on <trunk> at <sha>`, the trunk and
 * the shas backticked or not, several shas joined by `,` and `and`. Group 1 is the text after `as`/`at`, up to `;` or `)`.
 */
const LANDED_AS = new RegExp(`\\b(?:merged|landed)\\s+(?:to|on|into)\\s+\`?${escapeRegExp(TRUNK)}\`?\\s+(?:as|at)\\s+([^;)]*)`, 'i');
const SHA = /\b[0-9a-f]{7,40}\b/g;

/**
 * A done ticket whose Status says it landed names commits that are on the trunk: each sha it names must start one of
 * `trunkCommits` (full hashes). Returns one finding per sha the trunk lacks.
 */
function checkLandedCommits(ticket: Ticket, trunkCommits: readonly string[]): { kind: FindingKind; message: string }[] {
  if (ticketStatus(ticket.text) !== 'done') return [];
  const landed = ticket.text.match(STATUS_LINE)?.[1].match(LANDED_AS)?.[1];
  if (landed === undefined) return [];
  return [...new Set(landed.match(SHA) ?? [])]
    .filter((sha) => !trunkCommits.some((c) => c.startsWith(sha)))
    .map((sha) => ({
      kind: 'done-commit-not-on-trunk' as FindingKind,
      message: `issues/${ticket.file} is done and says it landed as ${sha}, which is not on ${ORIGIN_TRUNK} (as last fetched); name the commit the land put on ${TRUNK}`,
    }));
}

function checkPlan(name: string, plan: Plan, evidence: ReadonlySet<string>, trunkCommits: readonly string[] | undefined): Finding[] {
  const findings: Finding[] = [];
  const add = (ticket: string, kind: FindingKind, message: string) => findings.push({ plan: name, ticket, kind, message });
  const table = plan.spec === undefined ? undefined : ticketTable(plan.spec);

  for (const ticket of plan.tickets) {
    const statusText = ticket.text.match(STATUS_LINE)?.[1].trim();
    const status = ticketStatus(ticket.text);
    if (status !== 'needs-info' && OPEN_QUESTION_LINE.test(ticket.text)) {
      add(ticket.number, 'open-question-not-needs-info', openQuestionMessage(ticket.file, statusText, status));
    }
    const where = readWhere(ticket.text);
    const values = WHERE_VALUES_TEXT.map((v) => `"${v}"`).join(', ');
    // A wayfinder child is a question, not a build; a closed ticket is never built again.
    const openBuild = !TYPE_LINE.test(ticket.text) && !(status !== undefined && CLOSED_STATUSES.has(status));
    if (where.raw === undefined) {
      if (openBuild) {
        add(ticket.number, 'missing-where', `issues/${ticket.file} is open but has no Where line; add "**Where:**" with one of ${values}`);
      }
    } else if (where.value === undefined) {
      add(ticket.number, 'unknown-where', `issues/${ticket.file} has an unknown Where value "${where.raw}"; use one of ${values}`);
    }
    if (openBuild && !REMOVES_LINE.test(ticket.text)) {
      add(
        ticket.number,
        'missing-removes',
        `issues/${ticket.file} is open but has no Removes line; add "**Removes:**" naming what it takes off, or "Nothing"`,
      );
    }
    if (!table) continue;

    const row = table.get(ticket.file);
    if (!row) {
      // A wayfinder child sits beside a build table without a row; it is compared only when it has one.
      if (TYPE_LINE.test(ticket.text)) continue;
      add(ticket.number, 'missing-row', `issues/${ticket.file} has no row in spec.md's ticket table`);
      continue;
    }
    const rowStatus = statusWord(row.status);
    const statusKnown = status !== undefined && KNOWN_STATUSES.has(status);
    const rowKnown = rowStatus !== undefined && KNOWN_STATUSES.has(rowStatus);
    if (!statusKnown) {
      add(
        ticket.number,
        'unknown-status',
        statusText === undefined ? `issues/${ticket.file} has no Status line` : `issues/${ticket.file} has an unknown status "${statusText}"`,
      );
    }
    if (!rowKnown) add(ticket.number, 'unknown-status', `spec.md's table has an unknown status "${row.status}" for issues/${ticket.file}`);
    if (statusKnown && rowKnown && status !== rowStatus) {
      add(ticket.number, 'status-mismatch', `issues/${ticket.file} says ${status}, spec.md's table says ${rowStatus}`);
    }
  }

  for (const ticket of plan.tickets) {
    for (const f of checkBoxes(name, ticket, evidence)) {
      if (!isGrandfathered(name, ticket.number, f.kind)) add(ticket.number, f.kind, f.message);
    }
    if (trunkCommits) for (const f of checkLandedCommits(ticket, trunkCommits)) add(ticket.number, f.kind, f.message);
  }

  if (table) {
    const files = new Set(plan.tickets.map((t) => t.file));
    for (const row of table.values()) {
      if (!files.has(row.file)) add(row.number, 'missing-ticket', `spec.md's table links issues/${row.file}, which does not exist`);
    }
  }
  return findings;
}

const KIND_ORDER: FindingKind[] = [
  'open-question-not-needs-info',
  'status-mismatch',
  'missing-row',
  'missing-ticket',
  'unknown-status',
  'missing-where',
  'unknown-where',
  'missing-removes',
  'queue-row-number',
  'gone-branch',
  'review-on-builder-model',
  'runtime-check-without-evidence',
  'done-with-open-boxes',
  'done-commit-not-on-trunk',
];

const uniqueMatches = (text: string, pattern: RegExp): string[] => {
  const seen = new Set<string>();
  for (const m of text.matchAll(pattern)) seen.add(m[0]);
  return [...seen];
};

const formatMatches = (matches: string[]) => matches.map((m) => `"${m}"`).join(', ');

/** Flags `row N` references in QUEUE.md's Notes column. */
function checkQueueNotes(text: string): Finding[] {
  const lines = text.split(/\r?\n/);
  const findings: Finding[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].trim().startsWith('|')) continue;
    const header = cells(lines[i]);
    const notesColumn = header.findIndex((c) => c.toLowerCase() === 'notes');
    if (notesColumn < 0) continue;
    const handoffColumn = header.findIndex((c) => c.toLowerCase() === 'handoff');
    const planColumn = header.findIndex((c) => c.toLowerCase() === 'plan');
    let j = i + 2;
    for (; j < lines.length && lines[j].trim().startsWith('|'); j++) {
      const rowCells = cells(lines[j]);
      const notes = rowCells.slice(notesColumn).join('|');
      const matches = uniqueMatches(notes, ROW_NUMBER);
      if (matches.length === 0) continue;
      const slug = handoffColumn >= 0 ? rowCells[handoffColumn]?.match(HANDOFF_LINK)?.[1] : undefined;
      const label = slug || (planColumn >= 0 ? rowCells[planColumn] : '') || `L${j + 1}`;
      findings.push({
        plan: 'QUEUE.md',
        ticket: label,
        kind: 'queue-row-number',
        message: `QUEUE.md Notes for ${label} refers to ${formatMatches(matches)}; refer to plans by name`,
      });
    }
    i = j;
  }
  return findings;
}

/** Flags `QUEUE row N` references in INBOX.md and plan HANDOFF.md files. */
function checkQueueRowRefs(path: string, text: string): Finding[] {
  const lines = text.split(/\r?\n/);
  const findings: Finding[] = [];
  for (let i = 0; i < lines.length; i++) {
    const matches = uniqueMatches(lines[i], QUEUE_ROW_NUMBER);
    if (matches.length === 0) continue;
    findings.push({
      plan: path,
      ticket: `L${i + 1}`,
      kind: 'queue-row-number',
      message: `${path} line ${i + 1} refers to ${formatMatches(matches)}; refer to plans by name`,
    });
  }
  return findings;
}

// ---- gone-branch ----

/** Each code span on a line. */
const CODE_SPAN = /`([^`]+)`/g;
/**
 * A span that is only a branch reference: `origin/<branch>`, `<branch>@<sha>`, or both (`origin/<branch>@<sha>`). A
 * span with anything else in it (`git show origin/x:path`, `react@18.3.1`) is not one.
 */
const BRANCH_REF = /^(origin\/)?([A-Za-z0-9][\w./-]*?)(@[0-9a-f]{7,40})?$/;
/** Never flagged: the trunk and `origin/HEAD`. */
const SKIPPED_BRANCHES = new Set([TRUNK, 'HEAD']);

/** The branch a code span names, or undefined when the span is not a branch reference. */
function branchOf(span: string): string | undefined {
  const m = span.match(BRANCH_REF);
  if (!m || (m[1] === undefined && m[3] === undefined)) return undefined;
  return m[2];
}

/** Flags backticked references, in QUEUE.md or a plan's HANDOFF.md, to a branch missing from `originBranches`. */
function checkGoneBranches(path: string, text: string, originBranches: ReadonlySet<string>): Finding[] {
  const lines = text.split(/\r?\n/);
  const findings: Finding[] = [];
  for (let i = 0; i < lines.length; i++) {
    const seen = new Set<string>();
    for (const [, span] of lines[i].matchAll(CODE_SPAN)) {
      const branch = branchOf(span);
      if (branch === undefined || seen.has(span) || SKIPPED_BRANCHES.has(branch) || originBranches.has(branch)) continue;
      seen.add(span);
      findings.push({
        plan: path,
        ticket: `L${i + 1}`,
        kind: 'gone-branch',
        message: `\`${span}\` names branch ${branch}, which origin no longer has (as last fetched); point the note at what replaced it, or drop it`,
      });
    }
  }
  return findings;
}

// ---- review-on-builder-model ----
//
// The rule: a review never uses the builder's model. Each
// RUNS.md entry (a `## ` heading) is read for its first `Models:` line, written in free prose by every kind of run, so
// the reading is deliberately loose: brackets and code spans are dropped (they name commands and old choices, not the
// models that ran), the rest is split into clauses at `;`, `,` and sentence ends, and a clause is the builder's or a
// review's by the first role word in it. A clause with neither (a coordinator, an audit, a browser check) is ignored.

const MODELS_LINE = /^[ \t]*(?:[-*+][ \t]+)?(?:\*\*Models:\*\*|Models:)(.*)$/m;
const CLAUDE_FAMILIES = 'opus|sonnet|haiku|fable';
const EFFORTS = 'low|medium|high|xhigh|max';
/** `opus`, `claude-opus-5-5-high`, `Claude Opus 5.5`, `grok-4.7-low`, `gemini-4-neon-medium`, `gpt-5.6-sol-medium`, `o3`, `codex-max`. The bare word `codex` is a harness, not a model. */
const MODEL_TOKEN = new RegExp(
  `\\b(?:claude[- ])?(?:${CLAUDE_FAMILIES})(?:[- ]\\d+(?:[.-]\\d+)*)?(?:-(?:${EFFORTS}))?\\b|\\b(?:grok|gemini|gpt)-[\\w.]+(?:-[\\w.]+)*|\\bo\\d+(?:-[\\w.]+)*\\b|\\bcodex(?:-[\\w.]+)+`,
  'gi',
);

/** Every model named in `text`, as written, in order. The agent files check uses it: a role card names none. */
export const modelTokensIn = (text: string): string[] => [...text.matchAll(MODEL_TOKEN)].map((m) => m[0]);
const CLAUDE_MODEL = new RegExp(`\\b(${CLAUDE_FAMILIES})\\b`);
const EFFORT_SUFFIX = new RegExp(`-(?:${EFFORTS})$`);
const BUILDER_WORD = /\bbuild(?:ers?)?\b/i;
const REVIEW_WORD = /\b(?:review(?:s|ers?)?|standards|spec)\b/i;
const OUTSIDE_REVIEW = /\boutside review/i;
const HEADING_TICKET = /\b(?:tickets?|fix(?:es)?)\s+(\d+)/i;
const HEADING_DATE = /^(\d{4}-\d{2}-\d{2})/;

/** One model, whatever the spelling or effort: `claude-opus-5-5-high` and `Claude Opus 5.5` are `opus`. */
const normalizeModel = (token: string): string => {
  const lower = token.toLowerCase().replace(/\s+/g, '-');
  return lower.match(CLAUDE_MODEL)?.[1] ?? lower.replace(EFFORT_SUFFIX, '');
};

/** The builder's and the reviews' models named on a `Models:` line. */
function modelsByRole(line: string): { builder: Set<string>; reviews: string[] } {
  let text = line.replace(/`[^`]*`/g, ' ');
  while (/\([^()]*\)/.test(text)) text = text.replace(/\([^()]*\)/g, ' ');
  const builder = new Set<string>();
  const reviews: string[] = [];
  for (const clause of text.split(/[;,]|\.(?:\s|$)/)) {
    const build = clause.search(BUILDER_WORD);
    const review = clause.search(REVIEW_WORD);
    if (build < 0 && review < 0) continue;
    const models = (clause.match(MODEL_TOKEN) ?? []).map(normalizeModel);
    if (build >= 0 && (review < 0 || build < review)) models.forEach((m) => builder.add(m));
    else reviews.push(...models);
  }
  return { builder, reviews };
}

/**
 * Flags RUNS.md entries whose `Models:` line has any review on the builder's model. Only a line that
 * names an outside review ("outside review") is exempt; another review on another model doesn't excuse it.
 */
function checkRunsModels(plan: string, text: string): Finding[] {
  const findings: Finding[] = [];
  const entries = text.split(/^## /m).slice(1);
  for (const entry of entries) {
    const heading = entry.split(/\r?\n/, 1)[0].trim();
    const date = heading.match(HEADING_DATE)?.[1];
    const line = entry.match(MODELS_LINE)?.[1];
    if (line === undefined || OUTSIDE_REVIEW.test(line)) continue;
    const { builder, reviews } = modelsByRole(line);
    const same = [...new Set(reviews.filter((m) => builder.has(m)))];
    if (same.length === 0) continue;
    findings.push({
      plan,
      ticket: heading.match(HEADING_TICKET)?.[1] ?? date ?? heading,
      kind: 'review-on-builder-model',
      message: `RUNS.md "${heading}": a review ran on ${same.join(', ')}, the builder's model; a review never uses the builder's model`,
    });
  }
  return findings;
}

const LINE_TICKET = /^L(\d+)$/;

function compareTickets(a: string, b: string): number {
  const al = a.match(LINE_TICKET);
  const bl = b.match(LINE_TICKET);
  if (al && bl) return Number(al[1]) - Number(bl[1]);
  const an = Number(a);
  const bn = Number(b);
  if (a !== '' && b !== '' && !Number.isNaN(an) && !Number.isNaN(bn)) return an - bn;
  return a.localeCompare(b);
}

export type CheckOptions = {
  /**
   * The branches origin has as last fetched (`refs/remotes/origin/*` without the prefix). Given, QUEUE.md and each
   * HANDOFF.md are checked for `gone-branch`; left out, that check is skipped.
   */
  originBranches?: ReadonlySet<string>;
  /**
   * The commits on the remote trunk as last fetched (full hashes). Given, a done ticket whose Status says it landed as
   * a commit is checked for `done-commit-not-on-trunk`; left out, that check is skipped.
   */
  trunkCommits?: ReadonlySet<string>;
};

/** Every finding across the given plan files, sorted by plan, then ticket number, then kind. */
export function checkPlans(files: Record<string, string>, { originBranches, trunkCommits }: CheckOptions = {}): Finding[] {
  const evidence = new Set(Object.keys(files).filter((p) => EVIDENCE_FILE.test(p)));
  const commits = trunkCommits ? [...trunkCommits] : undefined;
  const findings = [...groupByPlan(files)].flatMap(([name, plan]) => checkPlan(name, plan, evidence, commits));
  if (files['QUEUE.md'] !== undefined) {
    findings.push(...checkQueueNotes(files['QUEUE.md']));
    if (originBranches) findings.push(...checkGoneBranches('QUEUE.md', files['QUEUE.md'], originBranches));
  }
  if (files['findings/INBOX.md'] !== undefined) findings.push(...checkQueueRowRefs('findings/INBOX.md', files['findings/INBOX.md']));
  for (const [path, text] of Object.entries(files)) {
    if (HANDOFF_PATH.test(path)) {
      findings.push(...checkQueueRowRefs(path, text));
      if (originBranches) findings.push(...checkGoneBranches(path, text, originBranches));
    }
    const runs = path.match(RUNS_PATH);
    if (runs) findings.push(...checkRunsModels(runs[1], text));
  }
  return findings.sort(
    (a, b) =>
      a.plan.localeCompare(b.plan) ||
      compareTickets(a.ticket, b.ticket) ||
      KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) ||
      a.message.localeCompare(b.message),
  );
}

const QUEUE_REF_MATCH = /refers to (.*); refer to plans by name$/;

const findingKey = (f: Finding) => {
  // Line-based queue-row-number findings (INBOX.md, HANDOFF.md) key on the matched text rather than the line number,
  // so inserting lines above a grandfathered reference doesn't turn it into a new finding under `--baseline`.
  if (f.kind === 'queue-row-number' && LINE_TICKET.test(f.ticket)) {
    const matched = f.message.match(QUEUE_REF_MATCH)?.[1] ?? f.message;
    return [f.plan, f.kind, matched].join('\u0000');
  }
  // A gone-branch message names the reference, not its line, so a line shift keeps a grandfathered one old.
  if (f.kind === 'gone-branch') return [f.plan, f.kind, f.message].join('\u0000');
  return [f.plan, f.ticket, f.kind, f.message].join('\u0000');
};

/**
 * Splits `current` into findings that are new against `baseline` (the findings on the trunk) and those already
 * there. A finding counts as already there only when its key matches (for most findings: plan, ticket, kind and
 * message, so a change that moves a drift makes it new; for line-based `queue-row-number` findings: file, kind and
 * matched text, counted as a multiset so a line shift stays old while a newly added duplicate is fresh). `check` and `push` fail only on new
 * findings; the old ones are printed but don't fail.
 */
export function splitByBaseline(current: Finding[], baseline: Finding[]): { fresh: Finding[]; old: Finding[] } {
  const remaining = new Map<string, number>();
  for (const f of baseline) {
    const k = findingKey(f);
    remaining.set(k, (remaining.get(k) ?? 0) + 1);
  }
  const fresh: Finding[] = [];
  const old: Finding[] = [];
  for (const f of current) {
    const k = findingKey(f);
    const n = remaining.get(k) ?? 0;
    if (n > 0) {
      remaining.set(k, n - 1);
      old.push(f);
    } else {
      fresh.push(f);
    }
  }
  return { fresh, old };
}
