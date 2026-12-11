// Core logic for `./wf dispatch` (dispatch.mjs). Pure / injectable so the tests run it without Herdr.
// Written in erasable TypeScript only, so Node runs it directly without a build step.
// Role -> model staffing comes from the Assignment (docs/agents/assignment.json, context `local`), which dispatch.mjs
// loads through assignment.ts and passes in as `DispatchEnv.roles`.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import type { Provider, RoleRow, Rung } from './assignment.ts';
import type { AgentPane, BalanceDecision, BalanceThresholds, DecideBalanceParams } from './balance-core.ts';
import type { CapacityDecision, CapacitySnapshot, CapacityThresholds } from './capacity-check.ts';
import { clockDay, isCalendarDate, isOutOfUsageOn, isPausedOn, modelProvider, type Clock } from './row-state.ts';
import { ROLES_DIR, TRUNK, WORKSPACE_LABEL } from './settings.mjs';

export type Role = 'builder' | 'runtime-check' | 'standards-review' | 'spec-review' | 'researcher' | 'coordinator';

/** The roles dispatch can start; their harness and model come from the Assignment. */
export const ROLE_NAMES: Role[] = ['builder', 'runtime-check', 'standards-review', 'spec-review', 'researcher', 'coordinator'];

/** The deps step for a new worktree: the kit's own worktree-deps.mjs, beside this file. */
export const WORKTREE_DEPS_SCRIPT = fileURLToPath(new URL('./worktree-deps.mjs', import.meta.url));

export interface RoleConfig {
  /** The Herdr agent kind (`herdr agent start --kind`). */
  kind: string;
  model: string;
  /** The row's effort (`low`, `medium`, `high`, `default`, ...), passed as `--effort` for harnesses that take it (e.g. `grok`). */
  effort?: string;
  /** The Assignment row's `when`, when the row carries one. */
  when?: string;
  /** The Assignment row's trust-ladder `rung`, when rated (absent on a Cursor row). */
  rung?: Rung;
  /** The row's `pausedUntil` (a local `YYYY-MM-DD`, or a date-time with an offset): dispatch skips or refuses the row before it. */
  pausedUntil?: string;
  /** The row's `outOfUsageUntil` (same forms): before it the row counts as out of usage for a same-provider review. */
  outOfUsageUntil?: string;
  /** A review row's `reviews` (the builder providers it may review). */
  reviews?: Provider[];
  /** A review row that may review its own provider's build while every other provider's row of its role is paused or out of usage. */
  sameProviderWhenOthersPaused?: boolean;
}

/** A role's rows, one line each, marking a row paused on `today` with its date. */
export function formatRoleRows(rows: readonly RoleConfig[], today?: Clock): string {
  return rows
    .map(
      (r, i) =>
        `  [${i}] ${r.kind} ${r.model}${r.effort && r.effort !== 'default' ? ` (${r.effort})` : ''}${r.when !== undefined ? ` (when: ${r.when})` : ' (default)'}${today !== undefined && isPausedOn(r.pausedUntil, today) ? ` (paused until ${r.pausedUntil})` : ''}${today !== undefined && isOutOfUsageOn(r.outOfUsageUntil, today) ? ` (out of usage until ${r.outOfUsageUntil})` : ''}`,
    )
    .join('\n');
}

/** A same-provider review dispatch allowed because every other provider's row of the role is paused or out of usage. */
export interface SameProviderReview {
  provider: Provider;
  pausedRows: { row: number; model: string; pausedUntil: string }[];
  outOfUsageRows: { row: number; model: string }[];
  /** The line dispatch prints (after `dispatch: `) and a handoff can log. */
  message: string;
}

export interface RowSelection {
  /** The row's 0-based index among the role's rows. */
  index: number;
  row: RoleConfig;
  /** Present when the pick is a review of a build from the reviewer's own provider. */
  sameProviderReview?: SameProviderReview;
}

export interface RowSelectionContext {
  /** The clock: a Date, or a local `YYYY-MM-DD` read from its midnight; defaults to now. */
  today?: Clock;
  /** For a review role: the builder's provider, so a review from that same provider is checked. */
  builderProvider?: Provider;
}

function isReviewRoleName(role: Role): boolean {
  return role === 'standards-review' || role === 'spec-review';
}

/**
 * Claude Opus or a stronger Claude model: the floor for a coordinator. By name only: the `opus` and `fable` aliases,
 * `claude-opus-<major>[-<minor>]` with a one-digit major of 5 or more (so `claude-opus-55` is refused), and `claude-fable-<major>[-<minor>]`, each with an optional
 * context suffix such as `[1m]`. A new model family above Opus needs adding here.
 */
export function isOpusOrStronger(model: string): boolean {
  const m = /^(?:(opus|fable)|claude-(opus|fable)-(\d)(?:-\d+)?)(?:\[\w+\])?$/.exec(model);
  if (m === null) return false;
  if (m[1] !== undefined || m[2] === 'fable') return true;
  return Number(m[3]) >= 5;
}

/**
 * A coordinator runs on Claude Opus or stronger, never Sonnet, Haiku or another provider's model (the user's grant of
 * 2026-12-08 in docs/agents/permissions.md). Throws for any other model.
 */
function checkCoordinatorModel(model: string): void {
  if (isOpusOrStronger(model)) return;
  throw new Error(
    `refused: a coordinator runs on Claude Opus or stronger (Opus, Fable), not ${model}: the user's grant in docs/agents/permissions.md, 2026-12-08 ("no coodinator need to be smart opus and up")`,
  );
}

/**
 * A review of a `builderProvider` build on a row from that same provider. Refused unless the row is marked
 * `sameProviderWhenOthersPaused` and every row of the role from another provider is paused today or out of usage.
 */
function checkSameProviderReview(
  role: Role,
  rows: readonly RoleConfig[],
  index: number,
  builderProvider: Provider,
  today: Clock,
): SameProviderReview {
  const row = rows[index];
  if (row.sameProviderWhenOthersPaused !== true) {
    throw new Error(
      `refused: ${row.model} is ${builderProvider}, the builder's provider, and its row is not marked "sameProviderWhenOthersPaused" (a review comes from another provider). Rows of ${role}:\n${formatRoleRows(rows, today)}`,
    );
  }
  const pausedRows: SameProviderReview['pausedRows'] = [];
  const outOfUsageRows: SameProviderReview['outOfUsageRows'] = [];
  const live: string[] = [];
  rows.forEach((other, i) => {
    const provider = modelProvider(other.model);
    if (provider === undefined || provider === builderProvider) return;
    if (isPausedOn(other.pausedUntil, today)) {
      pausedRows.push({ row: i, model: other.model, pausedUntil: other.pausedUntil as string });
    } else if (isOutOfUsageOn(other.outOfUsageUntil, today)) {
      outOfUsageRows.push({ row: i, model: other.model });
    } else {
      live.push(`[${i}] ${other.model}`);
    }
  });
  if (live.length > 0) {
    throw new Error(
      `refused: ${row.model} may review a build from its own provider (${builderProvider}) only while every other provider's ${role} row is paused or out of usage; live: ${live.join(', ')}. Pick one of those rows.`,
    );
  }
  const parts = [
    ...(pausedRows.length > 0
      ? [`paused: ${pausedRows.map((p) => `[${p.row}] ${p.model} until ${p.pausedUntil}`).join(', ')}`]
      : []),
    ...(outOfUsageRows.length > 0 ? [`out of usage: ${outOfUsageRows.map((o) => `[${o.row}] ${o.model}`).join(', ')}`] : []),
  ];
  return {
    provider: builderProvider,
    pausedRows,
    outOfUsageRows,
    message: `same-provider review: ${row.model} reviews a build from its own provider (${builderProvider}) because every other provider's ${role} row is paused or out of usage (${parts.join('; ')})`,
  };
}

/**
 * Picks one row of a role from the Assignment's rows for it: `--row <n>` (0-based), `--model <slug>` (unique match),
 * or by default the first row not paused today. Errors with the role's row list on an unknown index, unknown slug,
 * ambiguous slug, a paused row named by `--row`/`--model`, every row paused, or a same-provider review it may not do.
 */
export function selectRoleRowDetail(
  role: Role,
  roleEntry: RoleConfig | readonly RoleConfig[] | undefined,
  selector: { row?: number; model?: string } = {},
  context: RowSelectionContext = {},
): RowSelection {
  const today = context.today ?? new Date();
  const rows: readonly RoleConfig[] =
    roleEntry === undefined ? [] : Array.isArray(roleEntry) ? roleEntry : [roleEntry as RoleConfig];
  if (rows.length === 0) {
    throw new Error(`role "${role}" has no rows in the Assignment`);
  }
  if (selector.row !== undefined && selector.model !== undefined) {
    throw new Error('cannot combine --row and --model');
  }
  if (role === 'coordinator' && selector.model !== undefined) checkCoordinatorModel(selector.model);

  let index: number;
  if (selector.row !== undefined) {
    if (!Number.isInteger(selector.row) || selector.row < 0 || selector.row >= rows.length) {
      throw new Error(
        `unknown row ${selector.row} for role "${role}" (has ${rows.length} ${rows.length === 1 ? 'row' : 'rows'}):\n${formatRoleRows(rows, today)}`,
      );
    }
    index = selector.row;
  } else if (selector.model !== undefined) {
    const matches = rows.flatMap((r, i) => (r.model === selector.model ? [i] : []));
    if (matches.length === 0) {
      throw new Error(
        `no row for role "${role}" matches model "${selector.model}". Available rows:\n${formatRoleRows(rows, today)}`,
      );
    }
    if (matches.length > 1) {
      throw new Error(
        `model "${selector.model}" matches ${matches.length} rows for role "${role}"; pick one with --row <n>:\n${formatRoleRows(rows, today)}`,
      );
    }
    index = matches[0];
  } else {
    index = rows.findIndex((r) => !isPausedOn(r.pausedUntil, today));
    if (index < 0) {
      throw new Error(`every row of role "${role}" is paused:\n${formatRoleRows(rows, today)}`);
    }
  }

  const selected = rows[index];
  if (role === 'coordinator') checkCoordinatorModel(selected.model);
  if (isPausedOn(selected.pausedUntil, today)) {
    throw new Error(
      `row [${index}] ${selected.kind} ${selected.model} of role "${role}" is paused until ${selected.pausedUntil} (it runs again ${isCalendarDate(selected.pausedUntil) ? 'on that day' : 'at that moment'}); pick another row:\n${formatRoleRows(rows, today)}`,
    );
  }

  if (selected.kind === 'human') {
    throw new Error(`the Assignment's local ${role} row is filled by a human: dispatch has no agent to start`);
  }
  if (selected.kind === 'cursor') {
    throw new Error(
      `cannot dispatch a cursor row (${selected.model}): \`agent\` and \`cursor-agent\` now start Grok CLI (grok channel). Move the row to harness "grok", or switch back with \`cursor-agent update --channel cursor\`.`,
    );
  }
  const selection: RowSelection = { index, row: selected };
  if (
    isReviewRoleName(role) &&
    context.builderProvider !== undefined &&
    modelProvider(selected.model) === context.builderProvider
  ) {
    selection.sameProviderReview = checkSameProviderReview(role, rows, index, context.builderProvider, today);
  }
  return selection;
}

/** `selectRoleRowDetail`'s row alone. */
export function selectRoleRow(
  role: Role,
  roleEntry: RoleConfig | readonly RoleConfig[] | undefined,
  selector: { row?: number; model?: string } = {},
  context: RowSelectionContext = {},
): RoleConfig {
  return selectRoleRowDetail(role, roleEntry, selector, context).row;
}

/** Every dispatchable role's rows, for `./wf dispatch --help`, paused rows marked as of `today`. */
export function formatAssignmentRows(roles: Partial<Record<Role, readonly RoleConfig[]>>, today: Clock): string {
  const lines = [`Rows in the Assignment (local context) as of ${clockDay(today)}:`];
  for (const role of ROLE_NAMES) {
    const rows = roles[role];
    if (rows === undefined || rows.length === 0) continue;
    lines.push(`${role}:`, formatRoleRows(rows, today));
  }
  return lines.join('\n');
}

/**
 * Antigravity's checked-in permission profile, relative to the repo root. agy reads no project-level
 * permissions file, so dispatch passes it with `--settings` on every start, after `resolveAgySettings`.
 */
export const AGY_SETTINGS_FILE = '.agents/agy-settings.json';

/**
 * The profile with `~/` in each permission rule's target made absolute: agy matches only absolute paths (a `~/` or
 * `*\/` deny rule lets the read through), and the checked-in file can't name one machine's home.
 */
export function resolveAgySettings(profileText: string, home: string): string {
  let profile: Record<string, unknown>;
  try {
    profile = JSON.parse(profileText) as Record<string, unknown>;
  } catch (error) {
    throw new Error(`${AGY_SETTINGS_FILE} is not JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
  const permissions = profile.permissions as Record<string, unknown> | undefined;
  if (permissions && typeof permissions === 'object') {
    for (const list of ['allow', 'ask', 'deny']) {
      const rules = permissions[list];
      if (!Array.isArray(rules)) continue;
      permissions[list] = rules.map((rule) =>
        typeof rule === 'string' ? rule.replace(/^(\w+)\(~\//, (_m, action: string) => `${action}(${home}/`) : rule,
      );
    }
  }
  return `${JSON.stringify(profile, null, 2)}\n`;
}

/**
 * The allow rules a linked worktree needs so git works inside agy's terminal sandbox. The worktree's `.git` is a file
 * pointing into the main repo's `.git/worktrees/<name>`, outside the workspace; the sandbox mounts only what a rule
 * names (read_file: read-only, write_file: read-write, directories recursive, no globs; antigravity.google/docs/sandbox),
 * so without these `git rev-parse` fails ("gitfile does not point to a valid repository") and `./wf preflight` with it,
 * and the agent then reads the `.git` file, which raises agy's File access card.
 *
 * Read-only: the worktree's `.git` file and the whole common git dir (config, hooks, packed-refs stay unwritable).
 * Read-write, only what a commit or fetch writes: this worktree's own admin dir (HEAD, index, FETCH_HEAD, logs),
 * `objects`, `refs/heads`, `refs/remotes` (kept on purpose: `./wf preflight` fetches) and their reflogs.
 * Pure: the caller makes the directories (`agySettingsForCwd`), since a rule for a missing path may stop the sandbox starting.
 */
export function agyWorktreeGitRules(worktreeCwd: string, gitDir: string, commonDir: string): string[] {
  return [
    `read_file(${path.join(worktreeCwd, '.git')})`,
    `read_file(${commonDir})`,
    `write_file(${gitDir})`,
    ...AGY_COMMON_GIT_WRITE_DIRS.map((sub) => `write_file(${path.join(commonDir, sub)})`),
  ];
}

/** The directories inside the common git dir that the write rules name; made if missing, never anything else. */
const AGY_COMMON_GIT_WRITE_DIRS = ['objects', 'refs/heads', 'refs/remotes', 'logs/refs/heads', 'logs/refs/remotes'];

/**
 * A linked worktree's validated git dirs, both realpath'd: its `.git` must be a regular file (not a symlink) whose
 * `gitdir:` target is a direct child of `<common>/worktrees/`, where `<common>` is the directory holding that
 * `worktrees` directory. Undefined for a normal checkout (`.git` is a directory) or no `.git`; `{ reason }` when the
 * file is there but fails a check, so the caller adds no rules.
 */
export function readWorktreeGitDir(
  worktreeCwd: string,
): { gitDir: string; commonDir: string } | { reason: string } | undefined {
  const dotGit = path.join(worktreeCwd, '.git');
  let stat: fs.Stats;
  try {
    stat = fs.lstatSync(dotGit);
  } catch {
    return undefined;
  }
  if (stat.isDirectory()) return undefined;
  if (stat.isSymbolicLink()) return { reason: `${dotGit} is a symlink` };
  if (!stat.isFile()) return { reason: `${dotGit} is not a regular file` };
  let text: string;
  try {
    text = fs.readFileSync(dotGit, 'utf8');
  } catch {
    return { reason: `${dotGit} cannot be read` };
  }
  const m = /^gitdir:\s*(.+?)\s*$/m.exec(text);
  if (!m) return { reason: `${dotGit} has no gitdir: line` };
  const target = path.resolve(worktreeCwd, m[1]);
  if (path.basename(path.dirname(target)) !== 'worktrees') {
    return { reason: `gitdir ${target} is not inside a worktrees directory` };
  }
  try {
    const realCommon = fs.realpathSync(path.dirname(path.dirname(target)));
    const realGitDir = fs.realpathSync(target);
    if (path.dirname(realGitDir) !== path.join(realCommon, 'worktrees')) {
      return { reason: `gitdir ${target} resolves outside ${path.join(realCommon, 'worktrees')}` };
    }
    return { gitDir: realGitDir, commonDir: realCommon };
  } catch {
    return { reason: `gitdir ${target} does not exist` };
  }
}

function safeRealpath(p: string): string | undefined {
  try {
    return fs.realpathSync(p);
  } catch {
    return undefined;
  }
}

/** The resolved profile with extra allow rules appended (the deny rules stay as they are). */
export function addAgyAllowRules(profileText: string, rules: readonly string[]): string {
  const profile = JSON.parse(profileText) as Record<string, unknown>;
  const permissions = (profile.permissions ?? {}) as Record<string, unknown>;
  const allow = Array.isArray(permissions.allow) ? (permissions.allow as unknown[]) : [];
  permissions.allow = [...allow, ...rules.filter((r) => !allow.includes(r))];
  profile.permissions = permissions;
  return `${JSON.stringify(profile, null, 2)}\n`;
}

/**
 * The profile for an agent starting in `cwd` when `cwd` is a validated linked worktree: the resolved profile plus that
 * worktree's git rules, and `name` (the gitdir's basename, unique under `.git/worktrees/`) to name the file by. Makes
 * the missing directories inside the common git dir that the rules name. Undefined (use the shared profile) for a
 * normal checkout, and, after one warning line, for a worktree that fails validation.
 */
export function agySettingsForCwd(
  resolvedProfile: string,
  cwd: string,
  ownCommonDir: string,
  warn: (line: string) => void = (line) => console.error(line),
): { settings: string; name: string } | undefined {
  const found = readWorktreeGitDir(cwd);
  if (!found) return undefined;
  let reason: string | undefined;
  if ('reason' in found) reason = found.reason;
  else if (safeRealpath(ownCommonDir) !== found.commonDir) {
    reason = `the worktree belongs to another repository (${found.commonDir}, not ${ownCommonDir})`;
  }
  if (reason !== undefined || 'reason' in found) {
    warn(`dispatch: no git allow rules for the agy agent in ${cwd}: ${reason}; using the shared profile`);
    return undefined;
  }
  for (const sub of AGY_COMMON_GIT_WRITE_DIRS) fs.mkdirSync(path.join(found.commonDir, sub), { recursive: true });
  return {
    settings: addAgyAllowRules(resolvedProfile, agyWorktreeGitRules(cwd, found.gitDir, found.commonDir)),
    name: path.basename(found.gitDir),
  };
}

const EFFORT_SUFFIX = /-(low|medium|high|xhigh|max)$/;

/**
 * What follows `--` on `herdr agent start`, per harness. agy takes `--model <slug>` only (never `--effort`, which
 * overrides the slug's suffix with a warning, so the Assignment picks the effort by the slug, e.g. `gemini-4-neon-low`),
 * `--mode auto` (Auto mode's reviewer gates commands that leave the terminal sandbox without
 * manual prompts), and `--settings <profile>`. grok takes a bare model slug plus `--effort <level>` (no `--trust`),
 * splitting any Cursor-style effort suffix if present.
 */
export function harnessStartArgs(config: RoleConfig, agySettingsPath?: string): string[] {
  if (config.kind === 'agy') {
    if (!agySettingsPath) throw new Error(`an agy row needs the settings profile (${AGY_SETTINGS_FILE}) passed with --settings`);
    return ['--model', config.model, '--mode', 'auto', '--settings', agySettingsPath];
  }
  if (config.kind === 'grok') {
    const suffixMatch = EFFORT_SUFFIX.exec(config.model);
    const bareModel = suffixMatch ? config.model.slice(0, suffixMatch.index) : config.model;
    const effort = config.effort ?? suffixMatch?.[1];
    const args = ['--model', bareModel];
    if (effort && effort !== 'default') args.push('--effort', effort);
    return args;
  }
  return ['--model', config.model];
}

/** The harness's name for people, in messages. */
function harnessName(kind: string): string {
  if (kind === 'cursor') return 'Cursor';
  if (kind === 'agy') return 'Antigravity';
  if (kind === 'grok') return 'Grok Build';
  return kind;
}

/** The pane's label: the agent's name (it carries the ticket, e.g. `billing-02`), then role, model and (when rated) rung. */
export function paneLabel(name: string, role: Role, model: string, rung?: Rung): string {
  return rung !== undefined ? `${name}: ${role} (${model}, ${rung})` : `${name}: ${role} (${model})`;
}

/**
 * The prompt dispatch sends: the role card and the brief file. The rules every brief used to carry are in the
 * cards (the roles folder), so every harness gets them.
 */
export function composeBrief(options: { role: Role; briefFile: string }): string {
  return `Read your role card at ${ROLES_DIR}/${options.role}.md and your brief at ${options.briefFile}, and follow both.`;
}

/** `./wf dispatch --check <name>`: read that agent's pane, do not start or prompt. */
export interface DispatchCheckArgs {
  check: string;
}

/** `./wf dispatch --help`: print {@link dispatchHelp} and exit. Not a start. */
export interface DispatchHelpArgs {
  help: true;
}

export function isHelpArgs(args: ParsedDispatchArgs | DispatchCheckArgs | DispatchHelpArgs): args is DispatchHelpArgs {
  return 'help' in args;
}

export interface ParsedDispatchArgs {
  role: Role;
  name: string;
  briefFile: string;
  cwd?: string;
  worktree?: string;
  row?: number;
  model?: string;
  /** A builder's lane (`A`, `B`, ...): its pane goes in the lane's tab (`matchesLaneTab`), made if missing, then renamed to `laneTabLabel`. */
  lane?: string;
  /** Herdr workspace id or label. A caller pane in a different workspace refuses. */
  workspace?: string;
  resume: boolean;
  /** Bypass the capacity check refusal with a warning. Does not bypass `balance`. */
  force?: boolean;
  /** Bypass a provider-balance refusal with a logged reason (recorded in the JSON result). */
  balanceOk?: string;
  /** Builder's provider for a review dispatch (`anthropic`, `google`, `xai`, `openai`), used by the balance check. */
  builderProvider?: Provider;
  /** Pick the row and check it (pause, same-provider review), print it, and start nothing. */
  dryRun?: boolean;
}

export const DISPATCH_USAGE =
  'Usage: ./wf dispatch <role> <name> <brief-file> [--cwd <dir> | --worktree <branch>] [--row <n> | --model <slug>] [--lane <A|B|...>] [--workspace <id|label>] [--force] [--balance-ok <reason>] [--builder-provider <provider>] [--dry-run] | --resume <name> <role> <brief-file> [--row <n> | --model <slug>] | --check <name> | --help';

/**
 * Flag contract for `./wf dispatch --help`: the flags, refusals and exits the command actually implements.
 * Given the Assignment's rows, it also lists them, marking the ones paused today.
 */
export function dispatchHelp(listing?: { roles: Partial<Record<Role, readonly RoleConfig[]>>; today: Clock }): string {
  const tail = listing ? ['', formatAssignmentRows(listing.roles, listing.today)] : [];
  return [
    DISPATCH_USAGE,
    '',
    `Roles: ${ROLE_NAMES.join(', ')}. The role card is read from ${ROLES_DIR}/<role>.md.`,
    'Start the Assignment\'s local row for <role> (its first row not paused, unless --row or --model) in a labeled Herdr pane.',
    'A row with pausedUntil (YYYY-MM-DD, local time) is paused through the day before that date, or (a date-time with an',
    'offset, 2026-12-15T11:41:00-05:00) until that instant: the default skips it, and --row or --model naming it is',
    'refused with the date (exit 2, nothing made). A row with outOfUsageUntil (same forms) counts as out of usage before',
    'it for a same-provider review and for balance\'s alternatives; the default does not skip it.',
    'The JSON on stdout names that row\'s when and, when the row has one, its rung.',
    'A coordinator runs on Claude Opus or stronger (Opus, Fable; permissions.md, 2026-12-08): a coordinator row, --row or',
    '--model on Sonnet, Haiku or another provider\'s model is refused (exit 2, nothing made). Its pane goes in the chiefs\' tab.',
    'Dispatch sets the pane label (ticket or agent, role, model, rung). It does not answer approval cards, and closes a pane only for a claude row stopped at Claude Code\'s trust dialog in a worktree it made.',
    '',
    '--cwd <dir>       Work in this directory. Workspace Trust stays the user\'s to answer.',
    '--worktree <branch>',
    '                  Make a worktree for <branch> and answer Trust only there (agy: Enter, grok: y).',
    '                  Never for a claude row: Claude Code\'s dialog trusts the whole repository, so it is the user\'s.',
    '                  Refused together with --cwd.',
    '--row <n>         0-based index of a non-default row of <role>. Does not edit the Assignment.',
    '                  Refused together with --model.',
    '--model <slug>    The one row of <role> whose model slug matches. Does not edit the Assignment.',
    '--lane <A|B|...>  Builder only. The pane goes in that lane\'s tab (made if missing).',
    '                  Refused with --resume, and refused for any other role (that pane stays in the chiefs\' tab).',
    '                  Required when the ticket\'s feature (from --worktree <feature>-NN or the brief\'s ticket path) has a',
    '                  docs/plans/<feature>/split.md with lanes, and then it must be one of them.',
    '--workspace <id|label>',
    '                  Place the pane in this Herdr workspace. Without a caller pane and without this flag,',
    `                  dispatch uses the one workspace labeled ${WORKSPACE_LABEL}, or the one whose panes sit under`,
    '                  this repo, and refuses before making a worktree when that is not exactly one.',
    '--force          Bypass a capacity refusal and warn. Does not bypass balance, trust, a missing brief, or a bad flag.',
    '--balance-ok <reason>',
    '                  Bypass a provider-balance refusal and record <reason> in the JSON output.',
    '--builder-provider <provider>',
    '                  Required for a review role (but --resume): the builder\'s provider (anthropic, google, xai, openai), so balance knows which review rows may take the work.',
    '                  A review row from that same provider is refused (exit 2) unless it is marked sameProviderWhenOthersPaused',
    '                  and every other provider\'s row of that review role is paused or out of usage; then dispatch prints',
    '                  "same-provider review: ..." and puts sameProviderReview in its JSON.',
    '--dry-run         Pick and check the row (pause, same-provider review), print status dry-run JSON and exit 0.',
    '                  Starts nothing; capacity, workspace and balance are not checked.',
    '--resume <name>   Prompt an agent that is already running. Reuses its pane. No --lane.',
    '--check <name>    Read that agent\'s pane and print JSON. status limit exits 1 and includes resetsIn when the screen states a duration; status clear exits 0. A lookup or read failure exits 2. No other arguments.',
    '--help            Print this and exit 0. Not a start.',
    '',
    'Before creating a worktree or pane, dispatch checks machines.<machine>.capacity (the machine key is this host\'s name; ASSIGNMENT_MACHINE overrides) and provider balance (balance.maxShare, balance.minAgents in config.json).',
    'A capacity refusal prints the numbers, exits non-zero with status capacity, and makes nothing.',
    'A provider-balance refusal prints the numbers and the lighter --row/--model that passes, exits non-zero with status balance, and makes nothing; --balance-ok "<reason>" overrides it (--force does not).',
    'A refusal after the trust slot keeps a worktree this run already made and names --cwd <worktree> to reuse it.',
    'One start at a time: a second dispatch waits for the first pane\'s trust to settle, then refuses with status busy and that pane\'s name.',
    'A pane still on "Trusting workspace…" past the machine timeout comes back trust_stuck.',
    'trust and trust_stuck print paneTail (the pane\'s last lines). Any directory this run did not create, and every --resume, returns trust for the user to answer.',
    'A claude row that meets Claude Code\'s trust dialog gets no key. It comes back trust with paneTail; in a worktree this run made, dispatch also closes the pane and removes the worktree and its branch (a later dispatch makes them again), elsewhere the pane stays for --resume.',
    ...tail,
  ].join('\n');
}

/**
 * The ticket a lane's builder works on, as the tab names it: from a `--worktree` branch ending
 * in `-NN` (`billing-35` → `billing 35`), else from the brief's first
 * `docs/plans/<feature>/issues/NN-*.md` path (→ `<feature> NN`), else undefined.
 */
export function laneTicket(source: { worktree?: string; brief?: string }): string | undefined {
  const branch = source.worktree?.match(/^(.+)-(\d+)$/);
  if (branch) return `${branch[1]} ${branch[2]}`;
  const ticket = source.brief?.match(/docs\/plans\/([^/\s]+)\/issues\/(\d+)-[^/\s]*\.md/);
  if (ticket) return `${ticket[1]} ${ticket[2]}`;
  return undefined;
}

/**
 * The tab a lane's builders share: `Lane A: billing 02 (grok-4.7)` when the ticket is known, else `Lane A builders`.
 */
export function laneTabLabel(lane: string, options: { ticket?: string; model?: string } = {}): string {
  if (options.ticket === undefined) return `Lane ${lane} builders`;
  return options.model !== undefined ? `Lane ${lane}: ${options.ticket} (${options.model})` : `Lane ${lane}: ${options.ticket}`;
}

/**
 * Whether a tab's label is lane `lane`'s: `Lane <X>` followed by ` builders`, `:` or the end, in any case. So
 * `Lane B builders`, `Lane B: …` and a hand-made `lane b` are lane B; `Lane BB …` is not.
 */
export function matchesLaneTab(label: string, lane: string): boolean {
  const escaped = lane.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^lane ${escaped}( builders$|:|$)`, 'i').test(label.trim());
}

function isRole(value: string): value is Role {
  return (ROLE_NAMES as string[]).includes(value);
}

/** True when `parseDispatchArgs` returned a `--check <name>` request rather than a start. */
export function isCheckArgs(
  args: ParsedDispatchArgs | DispatchCheckArgs | DispatchHelpArgs,
): args is DispatchCheckArgs {
  return 'check' in args;
}

export function parseDispatchArgs(argv: string[]): ParsedDispatchArgs | DispatchCheckArgs | DispatchHelpArgs {
  if (argv.includes('--help')) return { help: true };

  let cwd: string | undefined;
  let worktree: string | undefined;
  let row: number | undefined;
  let model: string | undefined;
  let resumeName: string | undefined;
  let checkName: string | undefined;
  let lane: string | undefined;
  let workspace: string | undefined;
  let force = false;
  let balanceOk: string | undefined;
  let builderProvider: Provider | undefined;
  let dryRun = false;
  const positional: string[] = [];

  const takeValue = (index: number, flag: string, what: string): string => {
    const value = argv[index];
    if (!value || value.startsWith('--')) throw new Error(`${flag} requires ${what}`);
    return value;
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--cwd') {
      cwd = takeValue(++i, '--cwd', 'a directory path');
    } else if (arg === '--worktree') {
      worktree = takeValue(++i, '--worktree', 'a branch name');
    } else if (arg === '--row') {
      const raw = takeValue(++i, '--row', 'a 0-based row index');
      if (!/^\d+$/.test(raw)) {
        throw new Error(`--row must be a non-negative integer (got "${raw}")`);
      }
      row = Number(raw);
    } else if (arg === '--model') {
      model = takeValue(++i, '--model', 'a model slug');
    } else if (arg === '--resume') {
      resumeName = takeValue(++i, '--resume', 'an agent name');
    } else if (arg === '--check') {
      checkName = takeValue(++i, '--check', 'an agent name');
    } else if (arg === '--lane') {
      const raw = takeValue(++i, '--lane', 'a lane name (A, B, ...)');
      if (!/^[A-Za-z0-9]+$/.test(raw)) {
        throw new Error(`--lane takes a lane name of letters or digits, such as A (got "${raw}")`);
      }
      lane = raw.toUpperCase();
    } else if (arg === '--workspace') {
      workspace = takeValue(++i, '--workspace', 'a workspace id or label');
    } else if (arg === '--force') {
      force = true;
    } else if (arg === '--balance-ok') {
      balanceOk = takeValue(++i, '--balance-ok', 'a reason');
    } else if (arg === '--builder-provider') {
      const raw = takeValue(++i, '--builder-provider', 'a provider (anthropic, google, xai, openai)');
      if (!['anthropic', 'google', 'xai', 'openai'].includes(raw)) {
        throw new Error(`--builder-provider must be one of anthropic, google, xai, openai (got "${raw}")`);
      }
      builderProvider = raw as Provider;
    } else if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg.startsWith('--')) {
      throw new Error(`unknown flag: ${arg}. ${DISPATCH_USAGE}`);
    } else {
      positional.push(arg);
    }
  }

  if (cwd && worktree) {
    throw new Error('cannot combine --cwd and --worktree');
  }
  if (row !== undefined && model !== undefined) {
    throw new Error('cannot combine --row and --model');
  }
  if (lane !== undefined && resumeName) {
    throw new Error('cannot combine --lane and --resume: --resume reuses the agent\'s pane where it is');
  }
  if (checkName !== undefined) {
    const extras =
      positional.length > 0 ||
      cwd !== undefined ||
      worktree !== undefined ||
      row !== undefined ||
      model !== undefined ||
      resumeName !== undefined ||
      lane !== undefined ||
      workspace !== undefined ||
      force ||
      balanceOk !== undefined ||
      builderProvider !== undefined ||
      dryRun;
    if (extras) {
      throw new Error(`--check ${checkName} only reads that agent's pane; it takes no other arguments. ${DISPATCH_USAGE}`);
    }
    return { check: checkName };
  }

  let roleRaw: string;
  let name: string;
  let briefFile: string;

  if (resumeName) {
    if (positional.length === 2) {
      [roleRaw, briefFile] = positional;
      name = resumeName;
    } else if (positional.length === 3) {
      let positionalName: string;
      [roleRaw, positionalName, briefFile] = positional;
      if (positionalName !== resumeName) {
        throw new Error(`--resume name "${resumeName}" disagrees with positional name "${positionalName}"`);
      }
      name = resumeName;
    } else {
      throw new Error(DISPATCH_USAGE);
    }
  } else {
    if (positional.length !== 3) {
      throw new Error(DISPATCH_USAGE);
    }
    [roleRaw, name, briefFile] = positional;
  }

  if (!isRole(roleRaw)) {
    throw new Error(`unknown role "${roleRaw}" (expected: ${ROLE_NAMES.join(', ')})`);
  }

  if (lane !== undefined && roleRaw !== 'builder') {
    throw new Error(
      roleRaw === 'coordinator'
        ? "--lane places builder panes only; a coordinator pane goes in the chiefs' tab, the workspace's first tab that is not a lane, wherever dispatch runs from"
        : `--lane places builder panes only; a ${roleRaw} pane goes in the chiefs' tab (the one dispatch runs from)`,
    );
  }

  const parsed: ParsedDispatchArgs = {
    role: roleRaw,
    name,
    briefFile,
    resume: Boolean(resumeName),
  };
  if (cwd !== undefined) parsed.cwd = cwd;
  if (worktree !== undefined) parsed.worktree = worktree;
  if (row !== undefined) parsed.row = row;
  if (model !== undefined) parsed.model = model;
  if (lane !== undefined) parsed.lane = lane;
  if (workspace !== undefined) parsed.workspace = workspace;
  if (force) parsed.force = true;
  if (balanceOk !== undefined) parsed.balanceOk = balanceOk;
  if (builderProvider !== undefined) parsed.builderProvider = builderProvider;
  if (dryRun) parsed.dryRun = true;
  return parsed;
}

export interface RunResult {
  ok: boolean;
  stdout: string;
  stderr: string;
}

export interface CommandCall {
  command: string;
  args: string[];
  options?: { cwd?: string };
}

export type CommandRunner = (
  command: string,
  args: string[],
  options?: { cwd?: string },
) => RunResult | Promise<RunResult>;

export interface DispatchEnv {
  repoRoot: string;
  /** Each role's row(s) (harness, model, optional `when`), from the Assignment (`dispatchRoleRows` in assignment.ts). A role with no local rows is absent. */
  roles: Partial<Record<Role, RoleConfig | readonly RoleConfig[]>>;
  runner: CommandRunner;
  /** The command that installs dependencies in a new worktree (default: `node worktree-deps.mjs` beside this file). */
  depsCommand?: { command: string; args: string[] };
  /** The resolved Antigravity profile to pass with `--settings` (dispatch.mjs writes it); needed for an agy row. */
  agySettingsPath?: string;
  /** Writes the profile for an agent starting in `cwd` (adds that worktree's git rules) and returns its path; wins over `agySettingsPath`. */
  agySettingsFor?: (cwd: string) => string;
  /** The pane dispatch runs from (`HERDR_PANE_ID`). Its workspace is the first place a new pane is put. */
  callerPaneId?: string;
  /** Reads `docs/plans/<feature>/split.md` (undefined when there is none), so a builder of a split feature needs `--lane`. */
  readSplit?: (feature: string) => string | undefined;
  /** Reads the brief file, so a lane tab can name its ticket; without it, only `--worktree` names it. */
  readBrief?: (briefFile: string) => string | undefined;
  delay?: (ms: number) => Promise<void>;
  /**
   * How long to pause so a pane redraw is visible on the next read (default 500 ms). Also times the wait
   * after dismissing Antigravity's promo banner.
   */
  trustSettleMs?: number;
  workingTimeoutMs?: number;
  /**
   * How long a pane may show "Trusting workspace…" before dispatch calls it stuck (default 30 s; dispatch.mjs passes
   * this machine's `trustingTimeoutMs` from the Assignment).
   */
  trustingTimeoutMs?: number;
  trustingPollMs?: number;
  /**
   * The trust slot: one Cursor agent at a time between starting and its trust settling. Shared by every
   * worktree (dispatch.mjs keeps it in the git common dir). Without it, dispatch does not serialize.
   */
  slot?: TrustSlotStore;
  /**
   * How long to wait for another pane's trust to settle before refusing (default 60 s; dispatch.mjs passes this
   * machine's `trustSlotWaitMs` from the Assignment).
   */
  slotWaitMs?: number;
  slotPollMs?: number;
  pid?: number;
  isProcessAlive?: (pid: number) => boolean;
  now?: () => number;
  /** Progress lines for a human (dispatch.mjs sends them to stderr). */
  log?: (message: string) => void;
  /**
   * Injectable capacity snapshot reader; when provided alongside `decideCapacity`, dispatch checks
   * machine capacity before creating a worktree or Herdr pane.
   */
  readCapacitySnapshot?: () => CapacitySnapshot | Promise<CapacitySnapshot>;
  /** Per-machine capacity thresholds (from Assignment's `machines.<machine>.capacity`). */
  capacityThresholds?: Partial<CapacityThresholds>;
  /** Pure capacity decision function (dispatch.mjs passes `decideCapacity` from scripts/capacity-check.ts). */
  decideCapacity?: (
    snapshot: CapacitySnapshot,
    thresholds?: Partial<CapacityThresholds>,
  ) => CapacityDecision;
  /** Injectable reader for running agent panes in this repo's workspace, used by the provider-balance check. */
  readBalanceAgents?: (workspaceId: string) => AgentPane[] | Promise<AgentPane[]>;
  /** Local Assignment rows per role, used by the provider-balance check to find lighter alternatives. */
  balanceRoleRows?: Partial<Record<Role, readonly RoleRow[]>>;
  /** Model weight map from the Assignment (`loadWeights`). */
  balanceLoadWeights?: Record<string, number>;
  /** Provider-balance thresholds from config.json (`balance.maxShare`, `balance.minAgents`). */
  balanceThresholds?: Partial<BalanceThresholds>;
  /** Pure provider-balance decision function (dispatch.mjs passes `decideBalance` from balance-core.ts). */
  decideBalance?: (params: DecideBalanceParams) => BalanceDecision;
  /** The clock for a row's `pausedUntil` (a Date, or a local `YYYY-MM-DD`); defaults to `now` (or the clock). */
  today?: Clock;
}

/** Exclusive-create storage for the trust slot. Content is an opaque string (JSON of a SlotRecord). */
export interface TrustSlotStore {
  /** Creates the slot with this content; false when it already exists. */
  tryCreate(content: string): boolean;
  read(): string | null;
  write(content: string): void;
  /** Removes the slot only if it still holds exactly this content. */
  removeIf(expected: string): void;
}

export function createFileTrustSlotStore(filePath: string): TrustSlotStore {
  const read = (): string | null => {
    try {
      return fs.readFileSync(filePath, 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw error;
    }
  };
  return {
    tryCreate(content) {
      try {
        fs.writeFileSync(filePath, content, { flag: 'wx' });
        return true;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'EEXIST') return false;
        throw error;
      }
    },
    read,
    write(content) {
      fs.writeFileSync(filePath, content);
    },
    removeIf(expected) {
      if (read() !== expected) return;
      try {
        fs.unlinkSync(filePath);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      }
    },
  };
}

/**
 * Who holds the trust slot. `pid` is set while that dispatch process is still running; it is dropped when
 * the dispatch ends on the trust dialog, so later dispatches judge by what the pane shows.
 */
interface SlotRecord {
  agent: string;
  paneId?: string;
  pid?: number;
  startedAt: number;
}

/** A slot whose running dispatch has not split its pane after this long is treated as abandoned. */
const SLOT_STARTING_STALE_MS = 10 * 60 * 1000;

export interface DispatchResult {
  status:
    | 'prompted'
    | 'trust'
    | 'trust_stuck'
    | 'banner'
    | 'limit'
    | 'busy'
    | 'capacity'
    | 'balance'
    | 'unconfirmed'
    | 'agent_not_found'
    | 'error'
    | 'dry-run';
  /** Absent on `busy` and `capacity`, which refuse before making a pane. */
  paneId?: string;
  agent: string;
  role: Role;
  model: string;
  /** The selected Assignment row's trust-ladder `rung`, when rated (absent on a Cursor row). */
  rung?: Rung;
  /** The selected Assignment row's `when`, when the row carries one. */
  when?: string;
  label: string;
  /** The lane tab the pane was placed in, on a `--lane` dispatch: its label after the rename. */
  tab?: string;
  cwd?: string;
  worktree?: string;
  confirmed?: boolean;
  working?: boolean;
  errorCode?: string;
  message?: string;
  /** The pane's last visible lines, on `trust`, `trust_stuck`, `banner` and `limit`, so a stuck dialog isn't read as cleared. */
  paneTail?: string[];
  /** The quota screen's `Resets in` duration (`131h19m26s`), when that screen states one. */
  resetsIn?: string;
  /** The reason passed with `--balance-ok`, when a provider-balance refusal was overridden. */
  balanceOk?: string;
  /** On `dry-run`: the selected row's 0-based index among the role's rows. */
  row?: number;
  /** On `dry-run`: the selected row's harness. */
  harness?: string;
  /** Present when this is a review of a build from the reviewer's own provider, allowed while the others are paused. */
  sameProviderReview?: SameProviderReview;
}

function parseResultList(stdout: string, key: string): Record<string, unknown>[] {
  try {
    const data = JSON.parse(stdout) as Record<string, unknown>;
    const result = (data.result ?? data) as Record<string, unknown>;
    const list = result[key];
    if (Array.isArray(list)) return list as Record<string, unknown>[];
  } catch {
    // fall through
  }
  throw new Error(`could not parse ${key} from herdr output: ${stdout.trim()}`);
}

/**
 * The environment every pane dispatch makes starts with: git prints instead of opening a pager the agent
 * cannot quit, and Claude Code shows no greyed-out suggested prompt in its input box (a status agent reading
 * the pane with `herdr pane read` took one for unsent text a human had typed).
 */
const PANE_ENV = ['--env', 'GIT_PAGER=cat', '--env', 'CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION=false'];

/**
 * Splits `target` (a pane id in the resolved workspace) right, unfocused, in `cwd`; returns the new pane.
 * Herdr's `pane split` rejects `--workspace` (`unknown option`). The pane id is workspace-qualified (`wJ:p1`),
 * which is what keeps the split in that workspace.
 */
async function splitRight(runner: CommandRunner, target: string, cwd: string): Promise<string> {
  const res = await runOrThrow(runner, 'herdr', ['pane', 'split', target, '--direction', 'right', '--cwd', cwd, '--no-focus', ...PANE_ENV]);
  return parsePaneId(res.stdout);
}

class WorkspaceRefusal extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WorkspaceRefusal';
  }
}

interface ResolvedWorkspace {
  id: string;
  fromCaller: boolean;
}

function cwdUnderRepo(cwd: string, repoRoot: string): boolean {
  const root = path.resolve(repoRoot);
  const dir = path.resolve(cwd);
  return dir === root || dir.startsWith(root + path.sep);
}

function formatWorkspaces(workspaces: { id: string; label: string }[]): string {
  if (workspaces.length === 0) return 'none';
  return workspaces.map((w) => `${w.id} "${w.label}"`).join(', ');
}

async function listHerdrWorkspaces(env: DispatchEnv): Promise<{ id: string; label: string }[]> {
  const res = await runOrThrow(env.runner, 'herdr', ['workspace', 'list']);
  const workspaces: { id: string; label: string }[] = [];
  for (const ws of parseResultList(res.stdout, 'workspaces')) {
    const id = ws.workspace_id;
    if (typeof id !== 'string' || id.length === 0) continue;
    workspaces.push({ id, label: typeof ws.label === 'string' ? ws.label : '' });
  }
  return workspaces;
}

async function panesInWorkspace(env: DispatchEnv, workspace: string): Promise<Record<string, unknown>[]> {
  const res = await runOrThrow(env.runner, 'herdr', ['pane', 'list', '--workspace', workspace]);
  return parseResultList(res.stdout, 'panes');
}

async function callerWorkspaceId(env: DispatchEnv): Promise<string | undefined> {
  if (!env.callerPaneId) return undefined;
  const res = await env.runner('herdr', ['pane', 'get', env.callerPaneId]);
  if (!res.ok) return undefined;
  try {
    const id = (JSON.parse(res.stdout) as { result?: { pane?: { workspace_id?: unknown } } }).result?.pane?.workspace_id;
    if (typeof id === 'string' && id.length > 0) return id;
  } catch {
    // no workspace id in the payload
  }
  return undefined;
}

const PASS_WORKSPACE_FLAG = 'Pass --workspace <id|label>.';

/** The one workspace whose id or label equals `flag`. Zero or several is a refusal that names what was seen. */
function workspaceForFlag(
  workspaces: { id: string; label: string }[],
  flag: string,
): { id: string; label: string } {
  const matches = workspaces.filter((w) => w.id === flag || w.label === flag);
  if (matches.length !== 1) {
    throw new WorkspaceRefusal(
      `--workspace "${flag}" matches ${matches.length} of the workspaces seen (${formatWorkspaces(workspaces)}). ${PASS_WORKSPACE_FLAG}`,
    );
  }
  return matches[0];
}

/**
 * Where a new pane goes: the caller pane's workspace, then `--workspace`, then the one
 * Herdr workspace labeled `WORKSPACE_LABEL`, then (only when none has that label) the one with a pane whose cwd is under
 * this repo. A caller pane and a flag that name different workspaces refuse. None, or more than one, refuses
 * before `git worktree add`. A pane list that fails during this resolution is the same refusal.
 */
async function resolveDispatchWorkspace(env: DispatchEnv, flag: string | undefined): Promise<ResolvedWorkspace> {
  if (env.callerPaneId) {
    const id = await callerWorkspaceId(env);
    if (id) {
      if (flag === undefined) return { id, fromCaller: true };
      const chosen = workspaceForFlag(await listHerdrWorkspaces(env), flag);
      if (chosen.id !== id) {
        throw new WorkspaceRefusal(
          `the caller pane is in workspace ${id}, and --workspace "${flag}" is ${chosen.id} "${chosen.label}". ${PASS_WORKSPACE_FLAG}`,
        );
      }
      return { id, fromCaller: true };
    }
    env.log?.(`dispatch: no workspace for pane ${env.callerPaneId}`);
  }
  const workspaces = await listHerdrWorkspaces(env);
  const seen = formatWorkspaces(workspaces);
  if (flag !== undefined) {
    return { id: workspaceForFlag(workspaces, flag).id, fromCaller: false };
  }
  const labeled = workspaces.filter((w) => w.label === WORKSPACE_LABEL);
  if (labeled.length > 1) {
    throw new WorkspaceRefusal(
      `${labeled.length} Herdr workspaces match this repo (${formatWorkspaces(labeled)}). ${PASS_WORKSPACE_FLAG}`,
    );
  }
  if (labeled.length === 1) return { id: labeled[0].id, fromCaller: false };
  const matches: { id: string; label: string }[] = [];
  for (const ws of workspaces) {
    let panes: Record<string, unknown>[];
    try {
      panes = await panesInWorkspace(env, ws.id);
    } catch (error) {
      if (error instanceof WorkspaceRefusal) throw error;
      const detail = error instanceof Error ? error.message : String(error);
      throw new WorkspaceRefusal(
        `could not list panes in workspace ${ws.id} "${ws.label}" (${detail}). ${PASS_WORKSPACE_FLAG}`,
      );
    }
    if (panes.some((p) => typeof p.cwd === 'string' && cwdUnderRepo(p.cwd, env.repoRoot))) matches.push(ws);
  }
  if (matches.length !== 1) {
    throw new WorkspaceRefusal(
      matches.length === 0
        ? `no Herdr workspace is labeled ${WORKSPACE_LABEL} or has a pane under ${env.repoRoot} (saw ${seen}). ${PASS_WORKSPACE_FLAG}`
        : `${matches.length} Herdr workspaces match this repo (${formatWorkspaces(matches)}). ${PASS_WORKSPACE_FLAG}`,
    );
  }
  return { id: matches[0].id, fromCaller: false };
}

async function lastPaneInWorkspace(env: DispatchEnv, workspace: string): Promise<string> {
  const panes = await panesInWorkspace(env, workspace);
  for (let i = panes.length - 1; i >= 0; i--) {
    const id = panes[i]?.pane_id;
    if (typeof id === 'string' && id.startsWith(`${workspace}:`)) return id;
  }
  throw new Error(`workspace ${workspace} has no pane to split`);
}

/** Whether a tab's label is any lane's (`matchesLaneTab` for some lane): `Lane A builders`, `Lane B: …`, `lane c`. */
function isLaneTabLabel(label: unknown): boolean {
  return typeof label === 'string' && /^lane [A-Za-z0-9]+( builders$|:|$)/i.test(label.trim());
}

/**
 * A coordinator goes in the chiefs' tab, `workspace`'s first tab that is not a lane (lowest Herdr tab number; the
 * list's order without numbers): right of the caller when the caller pane is in that tab, else right of that tab's last
 * pane. Never a lane tab, wherever dispatch was run from; with only lane tabs left, it refuses.
 */
async function splitInChiefsTab(env: DispatchEnv, cwd: string, workspace: string, fromCaller: boolean): Promise<string> {
  const tabsRes = await runOrThrow(env.runner, 'herdr', ['tab', 'list', '--workspace', workspace]);
  const tabs = parseResultList(tabsRes.stdout, 'tabs');
  if (tabs.length === 0) throw new Error(`workspace ${workspace} has no tab to put a coordinator in`);
  const candidates = tabs.filter((t) => !isLaneTabLabel(t.label));
  if (candidates.length === 0) {
    throw new Error(
      `refused: every tab in workspace ${workspace} is a lane tab, so there is no chiefs' tab for a coordinator. Open a tab for the chiefs and dispatch again.`,
    );
  }
  const numbered = candidates.filter((t) => typeof t.number === 'number');
  const first =
    numbered.length > 0 ? numbered.reduce((a, b) => ((b.number as number) < (a.number as number) ? b : a)) : candidates[0];
  const chiefs = first.tab_id;
  if (typeof chiefs !== 'string' || chiefs.length === 0) throw new Error(`workspace ${workspace} has no tab to put a coordinator in`);
  const tabPanes = (await panesInWorkspace(env, workspace)).filter(
    (p) => p.tab_id === chiefs && typeof p.pane_id === 'string' && p.pane_id.startsWith(`${workspace}:`),
  );
  const caller = fromCaller && env.callerPaneId ? tabPanes.find((p) => p.pane_id === env.callerPaneId) : undefined;
  const target = caller?.pane_id ?? tabPanes[tabPanes.length - 1]?.pane_id;
  if (typeof target !== 'string') throw new Error(`the chiefs' tab (${chiefs}) has no pane in workspace ${workspace}`);
  return splitRight(env.runner, target, cwd);
}

/** A split with no caller pane targets the last pane in the resolved workspace, never Herdr's focused pane. */
async function splitInResolvedWorkspace(
  env: DispatchEnv,
  cwd: string,
  workspace: string,
  fromCaller: boolean,
): Promise<string> {
  const target = fromCaller && env.callerPaneId ? env.callerPaneId : await lastPaneInWorkspace(env, workspace);
  return splitRight(env.runner, target, cwd);
}

/**
 * A builder with a lane goes in its lane's tab in `workspace`: right of that tab's last
 * pane, or as the root pane of the tab, made unfocused when it is missing. The tab is looked up only there. Any
 * label `matchesLaneTab` accepts is joined, so a hand-renamed tab is never doubled; with two, the first is joined
 * and the log says so. Then the tab is renamed to `label`; a failed rename is logged and
 * never fails the dispatch. Returns the pane and the tab's label after the rename. The trust slot, taken before
 * this, keeps two parallel dispatches from both making the tab.
 */
async function placeInLaneTab(
  env: DispatchEnv,
  cwd: string,
  lane: string,
  label: string,
  workspace: string,
): Promise<{ paneId: string; tab: string }> {
  const scoped = ['--workspace', workspace];

  const tabsRes = await runOrThrow(env.runner, 'herdr', ['tab', 'list', ...scoped]);
  const matches = parseResultList(tabsRes.stdout, 'tabs').filter(
    (t) => typeof t.label === 'string' && matchesLaneTab(t.label, lane),
  );
  const tab = matches[0];
  if (matches.length > 1) {
    const names = matches.map((t) => `"${String(t.label)}" (${String(t.tab_id)})`).join(', ');
    env.log?.(`dispatch: ${matches.length} tabs are lane ${lane}: ${names}; joining the first`);
  }

  let paneId: string;
  let tabId: unknown;
  let current: string;
  if (tab === undefined) {
    env.log?.(`dispatch: making the tab "${label}"`);
    const createRes = await runOrThrow(env.runner, 'herdr', [
      'tab',
      'create',
      ...scoped,
      '--cwd',
      cwd,
      '--label',
      label,
      '--no-focus',
      ...PANE_ENV,
    ]);
    paneId = parsePaneId(createRes.stdout);
    tabId = parseCreatedTabId(createRes.stdout);
    current = label;
  } else {
    const panesRes = await runOrThrow(env.runner, 'herdr', ['pane', 'list', ...scoped]);
    const tabPanes = parseResultList(panesRes.stdout, 'panes').filter((p) => p.tab_id === tab.tab_id);
    const last = tabPanes[tabPanes.length - 1]?.pane_id;
    if (typeof last !== 'string' || !last.startsWith(`${workspace}:`)) {
      throw new Error(`the tab "${String(tab.label)}" (${String(tab.tab_id)}) has no pane in workspace ${workspace}`);
    }
    paneId = await splitRight(env.runner, last, cwd);
    tabId = tab.tab_id;
    current = String(tab.label);
  }

  if (typeof tabId !== 'string' || tabId.length === 0) {
    env.log?.(`dispatch: could not rename the lane ${lane} tab to "${label}": Herdr gave no tab id`);
    return { paneId, tab: current };
  }
  let renamed: RunResult;
  try {
    renamed = await env.runner('herdr', ['tab', 'rename', tabId, label]);
  } catch (error) {
    renamed = { ok: false, stdout: '', stderr: error instanceof Error ? error.message : String(error) };
  }
  if (!renamed.ok) {
    const detail = (renamed.stderr || renamed.stdout || 'command failed').trim();
    env.log?.(`dispatch: could not rename the tab "${current}" (${tabId}) to "${label}": ${detail}`);
    return { paneId, tab: current };
  }
  return { paneId, tab: label };
}

/** The new tab's id from `herdr tab create` output, or undefined. */
function parseCreatedTabId(stdout: string): string | undefined {
  try {
    const data = JSON.parse(stdout) as Record<string, unknown>;
    const result = (data.result ?? data) as Record<string, unknown>;
    const tab = result.tab as Record<string, unknown> | undefined;
    const rootPane = result.root_pane as Record<string, unknown> | undefined;
    const id = tab?.tab_id ?? rootPane?.tab_id ?? result.tab_id;
    return typeof id === 'string' && id.length > 0 ? id : undefined;
  } catch {
    return undefined;
  }
}

function readBriefText(env: DispatchEnv, briefFile: string): string | undefined {
  try {
    return env.readBrief?.(briefFile);
  } catch (error) {
    env.log?.(`dispatch: could not read the brief ${briefFile} for the lane tab's ticket: ${error instanceof Error ? error.message : String(error)}`);
    return undefined;
  }
}

async function runOrThrow(
  runner: CommandRunner,
  command: string,
  args: string[],
  options?: { cwd?: string },
): Promise<RunResult> {
  const result = await runner(command, args, options);
  if (!result.ok) {
    const detail = (result.stderr || result.stdout || 'command failed').trim();
    throw new Error(`${command} ${args.slice(0, 2).join(' ')} failed: ${detail}`);
  }
  return result;
}

function parsePaneId(stdout: string): string {
  try {
    const data = JSON.parse(stdout) as Record<string, unknown>;
    const result = (data.result ?? data) as Record<string, unknown>;
    const pane = result.pane as Record<string, unknown> | undefined;
    const agent = result.agent as Record<string, unknown> | undefined;
    const rootPane = result.root_pane as Record<string, unknown> | undefined;
    const id = pane?.pane_id ?? rootPane?.pane_id ?? agent?.pane_id ?? result.pane_id ?? data.pane_id;
    if (typeof id === 'string' && id.length > 0) return id;
  } catch {
    // fall through
  }
  throw new Error(`could not parse pane_id from herdr output: ${stdout.trim()}`);
}

function parseStateChangeSeq(stdout: string): number | null {
  try {
    const data = JSON.parse(stdout) as Record<string, unknown>;
    const result = (data.result ?? data) as Record<string, unknown>;
    const agent = result.agent as Record<string, unknown> | undefined;
    const seq = agent?.state_change_seq ?? result.state_change_seq ?? data.state_change_seq;
    if (typeof seq === 'number' && Number.isFinite(seq)) return seq;
  } catch {
    // fall through
  }
  return null;
}

function parseHerdrErrorCode(stdout: string, stderr: string): string | null {
  for (const raw of [stderr, stdout]) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    try {
      const data = JSON.parse(trimmed) as Record<string, unknown>;
      const err = data.error as Record<string, unknown> | undefined;
      const code = err?.code ?? data.code;
      if (typeof code === 'string' && code.length > 0) return code;
    } catch {
      const match = /"code"\s*:\s*"([^"]+)"/.exec(trimmed);
      if (match) return match[1];
    }
  }
  return null;
}

// Cursor's dialog, Antigravity's (`Do you trust the contents of this project?`),
// Grok Build's (`Do you trust the contents of this directory?`), and Claude Code's, which only counts as the
// question and its first option together (`Is this a project you created or one you trust?` ... `Yes, I trust
// this folder`), so a work log that quotes one of the two is not a dialog.
const TRUST_DIALOG_PATTERN =
  /workspace trust|trust this workspace|trust the contents of this (directory|project)|project\s+you\s+created\s+or\s+one\s+you\s+trust\?[\s\S]*yes,\s+i\s+trust\s+this\s+folder/i;

export function isWorkspaceTrustDialog(screenText: string): boolean {
  return TRUST_DIALOG_PATTERN.test(screenText);
}

// Antigravity's startup promo banner (`Introducing ... esc to dismiss`).
const PROMO_BANNER_PATTERN = /esc to dismiss/i;

/** The pane is showing a promo banner that Esc dismisses. */
export function isEscToDismissBanner(screenText: string): boolean {
  return PROMO_BANNER_PATTERN.test(screenText);
}

/** Antigravity's promo banner. The same words on another harness are not this banner. */
export function isAgyPromoBanner(kind: string, screenText: string): boolean {
  return kind === 'agy' && isEscToDismissBanner(screenText);
}

const TRUSTING_PATTERN = /trusting workspace/i;

/** Cursor's spinner after the Trust dialog is answered; a pane can hang on it for minutes. */
export function isTrustingWorkspace(screenText: string): boolean {
  return TRUSTING_PATTERN.test(screenText) && !isWorkspaceTrustDialog(screenText);
}

// Out-of-quota screens, per harness. The first pattern is agy's changelog text (1.5.17, an Enterprise account).
// The second is the personal-plan screen (`Individual quota reached`).
// Grok Build's out-of-quota screen has not been captured: record the first real one and widen this.
const QUOTA_PATTERNS: RegExp[] = [/you have exhausted your quota/i, /individual quota reached/i];

/** CSI sequences, not only SGR color (`\x1b[31m`): also erase (`\x1b[K`) and cursor controls (`\x1b[?25l`). */
const ANSI_CSI = /\x1b\[[0-9;?]*[A-Za-z]/g;
const BOX_BORDER = /[│┃]/g;
/** How much of the normalised pane the quota match reads. A width-20 wrap of the captured screen is 10 lines. */
const QUOTA_TAIL_CHARS = 600;
/** `2d4h`, `45m`, `30s`, `5h`, `2h 5m 3s`, `131h19m26s`. The capture is rejected when it is empty. */
const RESET_DURATION = /resets\s+in\s+((?:\d+[dhms]\s*)+)/i;

function isFenceToggle(line: string): boolean {
  return line.trim().startsWith('```');
}

function isDiffLine(line: string): boolean {
  const trimmed = line.trim();
  return trimmed.startsWith('+') || trimmed.startsWith('-') || trimmed.startsWith('diff ') || trimmed.startsWith('@@');
}

/**
 * The bottom of the pane (the last 600 characters after CSI and box borders are stripped), whitespace collapsed.
 * Undefined when that text is not a quota screen: the words are only in a code fence or a diff, or a prompt
 * or working line comes after them.
 */
function quotaMatchText(screenText: string): string | undefined {
  const normalised = screenText.replace(ANSI_CSI, '').replace(BOX_BORDER, ' ');
  const tail = normalised.slice(-QUOTA_TAIL_CHARS).split('\n');
  const kept: string[] = [];
  let inFence = false;
  for (const line of tail) {
    if (isFenceToggle(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence || isDiffLine(line)) continue;
    kept.push(line);
  }
  const collapsed = kept.join('\n').replace(/\s+/g, ' ').trim();
  let start = -1;
  let end = -1;
  for (const pattern of QUOTA_PATTERNS) {
    const match = pattern.exec(collapsed);
    if (!match) continue;
    if (start === -1 || match.index < start) {
      start = match.index;
      end = match.index + match[0].length;
    }
  }
  if (start === -1 || end === -1) return undefined;
  const suffix = collapsed.slice(end);
  if (/(?:^|\s)>\s+\S/.test(suffix) || /(?:^|\s)→/.test(suffix) || /\bworking\b/i.test(suffix)) return undefined;
  return collapsed;
}

/** The harness stopped on its out-of-quota screen; dispatch reports it as `limit`. */
export function isQuotaScreen(screenText: string): boolean {
  return quotaMatchText(screenText) !== undefined;
}

/**
 * The `Resets in` duration on a quota screen (`2d4h`, `45m`, `30s`, `5h`, `2h 5m 3s`, `131h19m26s`).
 * Undefined when the screen names no reset, or the captured duration is empty.
 */
function quotaResetDuration(screenText: string): string | undefined {
  const text = quotaMatchText(screenText);
  if (text === undefined) return undefined;
  const duration = RESET_DURATION.exec(text)?.[1]?.trim() ?? '';
  return duration.length > 0 ? duration : undefined;
}

export function paneTail(screenText: string, count = 8): string[] {
  return screenText
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(-count);
}

/** A settled pane: the out-of-quota screen, or a finished turn that is not that screen. */
export interface SettledPane {
  status: 'limit' | 'clear';
  message: string;
  paneTail: string[];
  /** Present on `limit` when the screen states `Resets in <Nh><Nm>`. */
  resetsIn?: string;
}

/**
 * Classifies a pane that has stopped drawing. `limit` carries the reset duration when the screen states one.
 * A normal prompt or a finished turn is not a quota screen.
 */
export function classifySettledPane(screenText: string): SettledPane {
  const tail = paneTail(screenText);
  if (!isQuotaScreen(screenText)) {
    return { status: 'clear', message: 'The agent is not on a quota screen.', paneTail: tail };
  }
  const resetsIn = quotaResetDuration(screenText);
  return {
    status: 'limit',
    message: resetsIn ? `Out of quota. Resets in ${resetsIn}.` : 'Out of quota.',
    paneTail: tail,
    ...(resetsIn ? { resetsIn } : {}),
  };
}

export function extractScreenText(stdout: string): string {
  try {
    const data = JSON.parse(stdout) as Record<string, unknown>;
    const result = (data.result ?? data) as Record<string, unknown>;
    if (typeof result.text === 'string') return result.text;
    if (typeof result.content === 'string') return result.content;
    if (typeof result.output === 'string') return result.output;
    if (Array.isArray(result.lines)) return result.lines.map(String).join('\n');
  } catch {
    // Plain text output (e.g. --raw)
  }
  return stdout;
}

export function siblingWorktreePath(repoRoot: string, branch: string): string {
  const safeBranch = branch.replace(/[^a-zA-Z0-9._-]+/g, '-');
  return path.join(path.dirname(repoRoot), `${path.basename(repoRoot)}-${safeBranch}`);
}

async function readVisiblePane(runner: CommandRunner, paneId: string): Promise<string> {
  const res = await runOrThrow(runner, 'herdr', ['pane', 'read', paneId, '--source', 'visible']);
  return extractScreenText(res.stdout);
}

export interface AgentQuotaCheck {
  status: SettledPane['status'] | 'error';
  message: string;
  paneTail: string[];
  resetsIn?: string;
  agent: string;
  /** Absent when the agent lookup itself failed. */
  paneId?: string;
}

/** `limit` is 1, a pane that is not a quota screen is 0, and a lookup or read failure is 2. */
export function quotaCheckExit(status: AgentQuotaCheck['status']): number {
  if (status === 'limit') return 1;
  if (status === 'clear') return 0;
  return 2;
}

function quotaCheckError(agent: string, message: string, paneId?: string): AgentQuotaCheck {
  return { status: 'error', agent, message, paneTail: [], ...(paneId !== undefined ? { paneId } : {}) };
}

/** Read a running agent's visible pane and classify it. Used by `./wf dispatch --check <name>`. */
export async function checkAgentQuota(name: string, runner: CommandRunner): Promise<AgentQuotaCheck> {
  const got = await runner('herdr', ['agent', 'get', name]);
  if (!got.ok) {
    const detail = (got.stderr || got.stdout || 'command failed').trim();
    return quotaCheckError(name, `herdr agent get failed: ${detail}`);
  }
  let paneId: string;
  try {
    paneId = parsePaneId(got.stdout);
  } catch (error) {
    return quotaCheckError(name, error instanceof Error ? error.message : String(error));
  }
  const read = await runner('herdr', ['pane', 'read', paneId, '--source', 'visible']);
  if (!read.ok) {
    const detail = (read.stderr || read.stdout || 'command failed').trim();
    return quotaCheckError(name, `herdr pane read failed: ${detail}`, paneId);
  }
  return { ...classifySettledPane(extractScreenText(read.stdout)), agent: name, paneId };
}

function defaultIsProcessAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'EPERM';
  }
}

function parseSlotRecord(raw: string): SlotRecord | null {
  try {
    const data = JSON.parse(raw) as Partial<SlotRecord>;
    if (typeof data.agent === 'string' && typeof data.startedAt === 'number')
      return data as SlotRecord;
  } catch {
    // fall through
  }
  return null;
}

/** Why the slot holder still blocks a new dispatch, or null when its trust has settled (or it is gone). */
async function slotHolderBusy(
  holder: SlotRecord,
  env: DispatchEnv,
  now: number,
): Promise<string | null> {
  // A running, recent dispatch holds the slot whatever its pane shows (it may not have drawn the dialog yet).
  const isAlive = env.isProcessAlive ?? defaultIsProcessAlive;
  const running = holder.pid !== undefined && isAlive(holder.pid);
  if (running && now - holder.startedAt < SLOT_STARTING_STALE_MS) {
    return holder.paneId
      ? `the dispatch of ${holder.agent} is still starting it in pane ${holder.paneId}`
      : `the dispatch of ${holder.agent} is still starting it`;
  }
  // Otherwise the pane decides; with no pane, the dispatch died (or stalled) before splitting.
  const paneId = holder.paneId;
  if (paneId === undefined) return null;
  const res = await env.runner('herdr', ['pane', 'read', paneId, '--source', 'visible']);
  if (!res.ok) return null; // the pane was closed
  const text = extractScreenText(res.stdout);
  if (isWorkspaceTrustDialog(text)) {
    return `pane ${paneId} (${holder.agent}) is still on a trust dialog: answer it there and run --resume ${holder.agent}, or close that pane`;
  }
  if (isTrustingWorkspace(text)) {
    return `pane ${paneId} (${holder.agent}) is still on "Trusting workspace…"`;
  }
  return null;
}

type SlotAcquire = { held: string } | { refused: string };

async function acquireTrustSlot(
  slot: TrustSlotStore,
  mine: SlotRecord,
  env: DispatchEnv,
  delay: (ms: number) => Promise<void>,
): Promise<SlotAcquire> {
  const waitMs = env.slotWaitMs ?? 60000;
  const pollMs = env.slotPollMs ?? 2000;
  const now = env.now ?? Date.now;
  const content = JSON.stringify(mine);
  let waited = 0;
  let lastReason: string | null = null;
  for (;;) {
    if (slot.tryCreate(content)) return { held: content };
    const raw = slot.read();
    if (raw === null) continue;
    const holder = parseSlotRecord(raw);
    const reason = holder ? await slotHolderBusy(holder, env, now()) : null;
    if (reason === null) {
      slot.removeIf(raw);
      continue;
    }
    if (waited >= waitMs) return { refused: reason };
    if (reason !== lastReason) {
      env.log?.(`dispatch: waiting up to ${Math.round((waitMs - waited) / 1000)}s: ${reason}`);
      lastReason = reason;
    }
    await delay(pollMs);
    waited += pollMs;
  }
}

/**
 * The lanes a split file names: the `Lane <X>` cells of its tables' header rows, in order. Empty when it has none.
 */
export function splitLanes(text: string): string[] {
  const lanes: string[] = [];
  for (const line of text.split('\n')) {
    if (!line.trim().startsWith('|')) continue;
    for (const cell of line.split('|')) {
      const lane = /^\s*Lane ([A-Za-z0-9]+)\s*$/.exec(cell)?.[1]?.toUpperCase();
      if (lane !== undefined && !lanes.includes(lane)) lanes.push(lane);
    }
  }
  return lanes;
}

/** The feature a builder works on: a `--worktree` branch `<feature>-NN`, else the brief's ticket path. */
export function ticketFeature(source: { worktree?: string; brief?: string }): string | undefined {
  return (
    source.worktree?.match(/^(.+)-\d+$/)?.[1] ?? source.brief?.match(/docs\/plans\/([^/\s]+)\/issues\/\d+-[^/\s]*\.md/)?.[1]
  );
}

/**
 * The refusals that need no Herdr: a review without the builder's provider (dispatch could not refuse a review on
 * the builder's own provider), and a builder with no lane, or an unknown one, for a feature whose split file has lanes.
 */
function checkStartArgs(args: ParsedDispatchArgs, env: DispatchEnv): void {
  if (args.resume) return;
  if (isReviewRoleName(args.role) && args.builderProvider === undefined) {
    throw new Error(
      `refused: a ${args.role} needs --builder-provider <provider> (anthropic, google, xai, openai): the builder's provider, so a review never runs on it`,
    );
  }
  if (args.role !== 'builder' || !env.readSplit) return;
  const feature = ticketFeature({ worktree: args.worktree, brief: readBriefText(env, args.briefFile) });
  if (feature === undefined) return;
  const lanes = splitLanes(env.readSplit(feature) ?? '');
  if (lanes.length === 0) return;
  const split = `docs/plans/${feature}/split.md`;
  if (args.lane === undefined) {
    throw new Error(`refused: ${split} has lanes ${lanes.join(', ')}: pass --lane <lane>, the ticket's lane there`);
  }
  if (!lanes.includes(args.lane)) throw new Error(`refused: lane ${args.lane} is not one of ${lanes.join(', ')} in ${split}`);
}

export async function dispatch(args: ParsedDispatchArgs, env: DispatchEnv): Promise<DispatchResult> {
  checkStartArgs(args, env);
  const today = env.today ?? new Date(env.now?.() ?? Date.now());
  const selection = selectRoleRowDetail(
    args.role,
    env.roles[args.role],
    { row: args.row, model: args.model },
    { today, builderProvider: args.builderProvider },
  );
  const sameProvider = selection.sameProviderReview;
  if (sameProvider) env.log?.(`dispatch: ${sameProvider.message}`);
  if (args.dryRun) {
    const roleConfig = selection.row;
    const result: DispatchResult = {
      status: 'dry-run',
      agent: args.name,
      role: args.role,
      row: selection.index,
      harness: roleConfig.kind,
      model: roleConfig.model,
      label: paneLabel(args.name, args.role, roleConfig.model, roleConfig.rung),
      message: 'nothing started: capacity, workspace and balance were not checked',
    };
    if (roleConfig.rung !== undefined) result.rung = roleConfig.rung;
    if (roleConfig.when !== undefined) result.when = roleConfig.when;
    if (sameProvider) result.sameProviderReview = sameProvider;
    return result;
  }
  const result = await startSelected(args, { ...env, today }, selection);
  if (sameProvider) result.sameProviderReview = sameProvider;
  return result;
}

async function startSelected(args: ParsedDispatchArgs, env: DispatchEnv, selection: RowSelection): Promise<DispatchResult> {
  const roleConfig = selection.row;
  const label = paneLabel(args.name, args.role, roleConfig.model, roleConfig.rung);
  let targetCwd: string | undefined;
  let worktreePath: string | undefined;
  let paneId: string;
  /** The lane tab's label after dispatch renamed it. */
  let laneTab: string | undefined;
  let seqBefore: number | null = null;
  const delay = env.delay ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const trustSettleMs = env.trustSettleMs ?? 500;
  const workingTimeoutMs = env.workingTimeoutMs ?? 15000;
  const trustingTimeoutMs = env.trustingTimeoutMs ?? 30000;
  const trustingPollMs = env.trustingPollMs ?? 1000;
  const slot = env.slot;
  // The slot content this dispatch owns (to free or hand to its pane), if any.
  let slotContent: string | null = null;
  let keepSlot = false;

  try {
    if (args.resume) {
      const agentRes = await runOrThrow(env.runner, 'herdr', ['agent', 'get', args.name]);
      paneId = parsePaneId(agentRes.stdout);
      seqBefore = parseStateChangeSeq(agentRes.stdout);
      const raw = slot?.read() ?? null;
      if (raw !== null && parseSlotRecord(raw)?.agent === args.name) slotContent = raw;
    } else {
      const checkCapacity = async (): Promise<DispatchResult | null> => {
        if (!env.readCapacitySnapshot || !env.decideCapacity) return null;
        const snapshot = await env.readCapacitySnapshot();
        const decision = env.decideCapacity(snapshot, env.capacityThresholds);
        if (decision.action !== 'refuse') return null;
        if (args.force) {
          env.log?.(`dispatch: WARNING: bypassing capacity check (--force): ${decision.reason}`);
          return null;
        }
        // A pre-slot refusal has not made a worktree yet. After the trust slot, a --worktree
        // dispatch already has one on disk; say how to reuse it instead of running --worktree again.
        const message =
          worktreePath !== undefined
            ? `${decision.reason}. worktree ${worktreePath} is ready; once capacity frees, dispatch again with --cwd ${worktreePath} (not --worktree).`
            : decision.reason;
        env.log?.(`dispatch: ${message}`);
        const result: DispatchResult = {
          status: 'capacity',
          agent: args.name,
          role: args.role,
          model: roleConfig.model,
          label,
          message,
        };
        if (roleConfig.rung !== undefined) result.rung = roleConfig.rung;
        if (roleConfig.when !== undefined) result.when = roleConfig.when;
        if (targetCwd !== undefined) result.cwd = targetCwd;
        if (worktreePath !== undefined) result.worktree = worktreePath;
        return result;
      };

      const preflightRefusal = await checkCapacity();
      if (preflightRefusal) return preflightRefusal;

      let workspaceId: string;
      let fromCaller = false;
      try {
        const resolved = await resolveDispatchWorkspace(env, args.workspace);
        workspaceId = resolved.id;
        fromCaller = resolved.fromCaller;
      } catch (error) {
        if (!(error instanceof WorkspaceRefusal)) throw error;
        env.log?.(`dispatch: ${error.message}`);
        const result: DispatchResult = {
          status: 'error',
          agent: args.name,
          role: args.role,
          model: roleConfig.model,
          label,
          message: error.message,
        };
        if (roleConfig.rung !== undefined) result.rung = roleConfig.rung;
        if (roleConfig.when !== undefined) result.when = roleConfig.when;
        return result;
      }

      const checkBalance = async (): Promise<DispatchResult | null> => {
        if (!env.readBalanceAgents || !env.decideBalance) return null;
        const roleRows = env.balanceRoleRows?.[args.role];
        if (!roleRows || roleRows.length === 0) return null;
        // The balance rows are the same Assignment rows, in the same order, as the ones dispatch selected from.
        const selectedRowIndex = selection.index;
        if (selectedRowIndex >= roleRows.length) return null;
        const agents = await env.readBalanceAgents(workspaceId);
        const decision = env.decideBalance({
          agents,
          role: args.role,
          selectedRowIndex,
          roleRows,
          loadWeights: env.balanceLoadWeights,
          thresholds: env.balanceThresholds,
          builderProvider: args.builderProvider,
          today: env.today,
        });
        if (decision.action !== 'refuse') return null;
        if (args.balanceOk !== undefined) {
          env.log?.(`dispatch: WARNING: bypassing balance check (--balance-ok): ${args.balanceOk} (${decision.reason})`);
          return null;
        }
        env.log?.(`dispatch: ${decision.reason}`);
        const result: DispatchResult = {
          status: 'balance',
          agent: args.name,
          role: args.role,
          model: roleConfig.model,
          label,
          message: decision.reason,
        };
        if (roleConfig.rung !== undefined) result.rung = roleConfig.rung;
        if (roleConfig.when !== undefined) result.when = roleConfig.when;
        return result;
      };

      const balanceRefusal = await checkBalance();
      if (balanceRefusal) return balanceRefusal;

      targetCwd = args.cwd ?? env.repoRoot;
      if (args.worktree) {
        worktreePath = siblingWorktreePath(env.repoRoot, args.worktree);
        await runOrThrow(
          env.runner,
          'git',
          ['worktree', 'add', worktreePath, '-b', args.worktree, TRUNK],
          { cwd: env.repoRoot },
        );
        // worktree-deps installs dependencies and links the secrets files from the main checkout.
        const deps = env.depsCommand ?? { command: 'node', args: [WORKTREE_DEPS_SCRIPT] };
        await runOrThrow(env.runner, deps.command, deps.args, { cwd: worktreePath });
        targetCwd = worktreePath;
      }

      let mine: SlotRecord | null = null;
      if (slot) {
        mine = {
          agent: args.name,
          pid: env.pid ?? process.pid,
          startedAt: (env.now ?? Date.now)(),
        };
        const acquired = await acquireTrustSlot(slot, mine, env, delay);
        if ('refused' in acquired) {
          const result: DispatchResult = {
            status: 'busy',
            agent: args.name,
            role: args.role,
            model: roleConfig.model,
            label,
            message:
              `Not starting ${args.name}: ${acquired.refused}. Agents start one at a time; ` +
              (worktreePath !== undefined
                ? `worktree ${worktreePath} is ready, so once that pane's trust has settled dispatch again with --cwd ${worktreePath} (not --worktree).`
                : `dispatch again once that pane's trust has settled.`),
          };
          if (roleConfig.rung !== undefined) result.rung = roleConfig.rung;
          if (roleConfig.when !== undefined) result.when = roleConfig.when;
          if (targetCwd !== undefined) result.cwd = targetCwd;
          if (worktreePath !== undefined) result.worktree = worktreePath;
          return result;
        }
        slotContent = acquired.held;
        // Re-check capacity after acquiring the trust slot so back-to-back dispatches cannot slip past the gate.
        // Returning here runs the `finally` block, releasing `slotContent` cleanly without splitting a pane.
        const postSlotRefusal = await checkCapacity();
        if (postSlotRefusal) return postSlotRefusal;
      }

      // A builder with a lane goes in its lane's tab; a coordinator in the chiefs' tab (the first tab that is not a lane),
      // wherever dispatch runs from; any other pane splits right of the caller (or the workspace's last pane, with no caller).
      if (args.role === 'builder' && args.lane === undefined) {
        env.log?.(`dispatch: no --lane, so ${args.name} splits into this tab; --lane A would put it in '${laneTabLabel('A')}'`);
      }
      if (args.lane !== undefined) {
        const ticket = laneTicket({ worktree: args.worktree, brief: readBriefText(env, args.briefFile) });
        const placed = await placeInLaneTab(
          env,
          targetCwd,
          args.lane,
          laneTabLabel(args.lane, { ticket, model: roleConfig.model }),
          workspaceId,
        );
        paneId = placed.paneId;
        laneTab = placed.tab;
      } else if (args.role === 'coordinator') {
        paneId = await splitInChiefsTab(env, targetCwd, workspaceId, fromCaller);
      } else {
        paneId = await splitInResolvedWorkspace(env, targetCwd, workspaceId, fromCaller);
      }
      if (slot && mine && slotContent !== null) {
        mine = { ...mine, paneId };
        const next = JSON.stringify(mine);
        slot.write(next);
        slotContent = next;
      }

      await runOrThrow(env.runner, 'herdr', ['pane', 'rename', paneId, label]);
      const startArgs = [
        'agent',
        'start',
        args.name,
        '--kind',
        roleConfig.kind,
        '--pane',
        paneId,
        '--',
        ...harnessStartArgs(roleConfig, env.agySettingsFor && roleConfig.kind === 'agy' && targetCwd !== undefined ? env.agySettingsFor(targetCwd) : env.agySettingsPath),
      ];
      const startRes = await env.runner('herdr', startArgs);
      if (!startRes.ok) {
        // Herdr fails the start with agent_not_ready when a harness (agy, grok) draws its trust dialog, a quota
        // screen, or Antigravity's promo banner at startup; the pane read below decides whether to hand it off or fail.
        const code = parseHerdrErrorCode(startRes.stdout, startRes.stderr);
        const detail = (startRes.stderr || startRes.stdout || 'command failed').trim();
        const startError = new Error(`herdr agent start failed: ${detail}`);
        if (code !== 'agent_not_ready') throw startError;
        const text = await readVisiblePane(env.runner, paneId);
        // A promo banner blocks readiness the same way the trust dialog does; the dismiss below handles it.
        if (!isWorkspaceTrustDialog(text) && !isQuotaScreen(text) && !isAgyPromoBanner(roleConfig.kind, text)) throw startError;
      }
      // Give the harness a brief moment to render its trust dialog before reading the pane.
      if (trustSettleMs > 0) await delay(trustSettleMs);
    }

    const baseResult = (): Omit<DispatchResult, 'status'> => {
      const base: Omit<DispatchResult, 'status'> = {
        paneId,
        agent: args.name,
        role: args.role,
        model: roleConfig.model,
        label,
      };
      if (roleConfig.rung !== undefined) base.rung = roleConfig.rung;
      if (roleConfig.when !== undefined) base.when = roleConfig.when;
      if (laneTab !== undefined) base.tab = laneTab;
      if (targetCwd !== undefined) base.cwd = targetCwd;
      if (worktreePath !== undefined) base.worktree = worktreePath;
      if (args.balanceOk !== undefined) base.balanceOk = args.balanceOk;
      return base;
    };

    const paneIdNow = paneId;
    // Polls a pane showing "Trusting workspace…" until it clears; null when it is still there at the timeout.
    const waitOutTrusting = async (text: string): Promise<string | null> => {
      let waited = 0;
      while (isTrustingWorkspace(text)) {
        if (waited >= trustingTimeoutMs) return null;
        await delay(trustingPollMs);
        waited += trustingPollMs;
        text = await readVisiblePane(env.runner, paneIdNow);
      }
      return text;
    };

    const limitResult = (text: string): DispatchResult => {
      const settled = classifySettledPane(text);
      return {
        status: 'limit',
        ...baseResult(),
        message:
          `${harnessName(roleConfig.kind)} in pane ${paneIdNow} is out of quota on ${roleConfig.model} (its last lines are in paneTail). ` +
          (settled.resetsIn ? `Resets in ${settled.resetsIn}. ` : '') +
          `Close the pane, or wait for the quota to refresh and run with --resume ${args.name}.`,
        paneTail: settled.paneTail,
        ...(settled.resetsIn ? { resetsIn: settled.resetsIn } : {}),
      };
    };

    // Claude Code's dialog is the user's to answer: yes trusts the whole repository, not only this folder, so
    // dispatch sends no key. In a worktree this run made nothing will answer it either, so the pane is closed
    // and the worktree and branch are removed (a retry of the same --worktree must not fail on "already
    // exists"). Anywhere else (--cwd, --resume) the pane stays for the user to answer.
    const claudeTrustResult = async (text: string): Promise<DispatchResult> => {
      const tail = paneTail(text);
      const lead =
        `Claude Code's trust dialog is up in pane ${paneIdNow} (its last lines are in paneTail). ` +
        `It is the user's to answer, so dispatch sent no key: saying yes trusts the whole repository, not only this folder.`;
      if (worktreePath === undefined || args.worktree === undefined) {
        keepSlot = true;
        return {
          status: 'trust',
          ...baseResult(),
          message: `${lead} Answer it there, then run with --resume ${args.name}.`,
          paneTail: tail,
        };
      }
      const madeAt = worktreePath;
      const branch = args.worktree;
      await env.runner('herdr', ['pane', 'close', paneIdNow]);
      const removed = await env.runner('git', ['worktree', 'remove', '--force', madeAt], { cwd: env.repoRoot });
      const branchGone = removed.ok ? await env.runner('git', ['branch', '-D', branch], { cwd: env.repoRoot }) : removed;
      const base = baseResult();
      if (branchGone.ok) {
        delete base.worktree;
        delete base.cwd;
        return {
          status: 'trust',
          ...base,
          message:
            `${lead} Nothing here was going to answer it, so the pane is closed and worktree ${madeAt} (branch ${branch}) was removed. ` +
            `To go on: run claude once interactively in ${env.repoRoot} and accept its dialog, then dispatch again with --worktree ${branch}; it makes the worktree again.`,
          paneTail: tail,
        };
      }
      const detail = (branchGone.stderr || branchGone.stdout || 'command failed').trim();
      return {
        status: 'trust',
        ...base,
        message:
          `${lead} The pane is closed, but worktree ${madeAt} (branch ${branch}) could not be removed (${detail}). ` +
          `Remove it by hand (git worktree remove --force ${madeAt}, then git branch -D ${branch}) before dispatching again with --worktree ${branch}.`,
        paneTail: tail,
      };
    };

    const trustResult = async (text: string, message: string): Promise<DispatchResult> => {
      if (roleConfig.kind === 'claude') return claudeTrustResult(text);
      keepSlot = true;
      return {
        status: 'trust',
        ...baseResult(),
        message,
        paneTail: paneTail(text),
      };
    };

    const stuckResult = (text: string): DispatchResult => {
      keepSlot = true;
      const where = targetCwd !== undefined ? `--cwd ${targetCwd}` : '--cwd into its worktree';
      return {
        status: 'trust_stuck',
        ...baseResult(),
        message:
          `Pane ${paneIdNow} is stuck on "Trusting workspace…" (still there after ${Math.round(trustingTimeoutMs / 1000)}s); ` +
          `Enter won't clear it. Close the pane (herdr pane close ${paneIdNow}), then dispatch again with ${where} ` +
          `so the agent starts in the existing worktree.`,
        paneTail: paneTail(text),
      };
    };

    const bannerResult = (text: string): DispatchResult => {
      keepSlot = true;
      return {
        status: 'banner',
        ...baseResult(),
        message:
          `The promo banner is still up in pane ${paneIdNow}: press Esc there, then use --resume ${args.name}.`,
        paneTail: paneTail(text),
      };
    };

    const harness = harnessName(roleConfig.kind);
    const firstText = await readVisiblePane(env.runner, paneId);
    let beforeText = await waitOutTrusting(firstText);
    if (beforeText === null) return stuckResult(firstText);

    // Antigravity's dialog defaults to "Yes, I trust this folder" (Enter) and Grok Build's asks "Yes, proceed y":
    // dispatch answers them only in a worktree it made this run (an agent must never trust a directory the user
    // has not chosen), and only once. Anywhere else it's the user's. Trust comes before the promo banner: Esc on agy's trust
    // dialog can decline trust, so Esc is never sent while trust text is on screen.
    if (
      isWorkspaceTrustDialog(beforeText) &&
      (roleConfig.kind === 'agy' || roleConfig.kind === 'grok') &&
      worktreePath !== undefined
    ) {
      const trustKey = roleConfig.kind === 'grok' ? 'y' : 'enter';
      env.log?.(`dispatch: answering ${harness}'s trust dialog for ${worktreePath}, the worktree this dispatch made`);
      await runOrThrow(env.runner, 'herdr', ['pane', 'send-keys', paneId, trustKey]);
      if (roleConfig.kind === 'grok') {
        // Herdr already reports Grok Build's trust dialog as `idle`, so `agent wait --until idle` would return
        // immediately; give the TUI a moment to finish trusting and draw the ready prompt before re-reading.
        if (trustSettleMs > 0) await delay(trustSettleMs);
      } else {
        const settled = await env.runner('herdr', ['agent', 'wait', args.name, '--until', 'idle', '--timeout', String(workingTimeoutMs)]);
        if (!settled.ok) {
          // The pane read below still decides; the prompt's state_change_seq check confirms whether it landed.
          env.log?.(`dispatch: ${args.name} did not reach idle within ${Math.round(workingTimeoutMs / 1000)}s of answering trust; reading the pane anyway`);
        }
      }
      beforeText = await readVisiblePane(env.runner, paneId);
    }

    if (isWorkspaceTrustDialog(beforeText)) {
      return trustResult(
        beforeText,
        args.resume
          ? `${harness}'s trust dialog is still up in pane ${paneId} (its last lines are in paneTail); answer it there, then run with --resume ${args.name} again.`
          : `${harness}'s trust dialog is up in pane ${paneId}; answer it there, then run with --resume ${args.name}.`,
      );
    }

    // Antigravity sometimes opens on a promo banner that swallows the prompt (2026-12-02: two dispatches
    // exits unconfirmed while "esc to dismiss" sits on screen). Dismiss it once on a new start, after trust
    // is out of the way, then re-read. One Esc that leaves the banner up is handed back, not prompted over.
    if (!args.resume && isAgyPromoBanner(roleConfig.kind, beforeText)) {
      env.log?.(`dispatch: dismissing ${harness}'s promo banner`);
      await runOrThrow(env.runner, 'herdr', ['pane', 'send-keys', paneId, 'esc']);
      if (trustSettleMs > 0) await delay(trustSettleMs);
      const afterBanner = await readVisiblePane(env.runner, paneId);
      const cleared = await waitOutTrusting(afterBanner);
      if (cleared === null) return stuckResult(afterBanner);
      if (isAgyPromoBanner(roleConfig.kind, cleared)) return bannerResult(cleared);
      beforeText = cleared;
    }

    if (isWorkspaceTrustDialog(beforeText)) {
      return trustResult(
        beforeText,
        `${harness}'s trust dialog is up in pane ${paneId}; answer it there, then run with --resume ${args.name}.`,
      );
    }
    if (isQuotaScreen(beforeText)) return limitResult(beforeText);

    if (!args.resume) {
      const beforeAgent = await runOrThrow(env.runner, 'herdr', ['agent', 'get', args.name]);
      seqBefore = parseStateChangeSeq(beforeAgent.stdout);
    }

    const brief = composeBrief({
      role: args.role,
      briefFile: args.briefFile,
    });
    await runOrThrow(env.runner, 'herdr', ['agent', 'prompt', args.name, brief]);

    const waitRes = await env.runner('herdr', [
      'agent',
      'wait',
      args.name,
      '--until',
      'working',
      '--timeout',
      String(workingTimeoutMs),
    ]);
    const working = waitRes.ok;

    if (!working) {
      const errorCode = parseHerdrErrorCode(waitRes.stdout, waitRes.stderr);
      if (errorCode !== 'timeout') {
        const detail = (waitRes.stderr || waitRes.stdout || 'agent wait failed').trim();
        return {
          status: errorCode === 'agent_not_found' ? 'agent_not_found' : 'error',
          ...baseResult(),
          confirmed: false,
          working: false,
          ...(errorCode ? { errorCode } : {}),
          message: detail,
        };
      }
    }

    const afterRead = await readVisiblePane(env.runner, paneId);
    const afterText = await waitOutTrusting(afterRead);
    if (afterText === null) return stuckResult(afterRead);
    if (isWorkspaceTrustDialog(afterText)) {
      return trustResult(
        afterText,
        `${harness}'s trust dialog appeared in pane ${paneId}; answer it there, then run with --resume ${args.name}.`,
      );
    }
    if (isQuotaScreen(afterText)) return limitResult(afterText);

    const afterAgent = await runOrThrow(env.runner, 'herdr', ['agent', 'get', args.name]);
    const seqAfter = parseStateChangeSeq(afterAgent.stdout);

    const briefMarker = path.basename(args.briefFile);
    const paneChanged =
      afterText !== beforeText || (briefMarker.length > 0 && afterText.includes(briefMarker));
    const confirmed =
      seqBefore !== null && seqAfter !== null ? seqAfter > seqBefore : working && paneChanged;

    return {
      status: confirmed ? 'prompted' : 'unconfirmed',
      ...baseResult(),
      confirmed,
      working,
    };
  } finally {
    if (slot && slotContent !== null) {
      if (keepSlot) {
        // Hand the slot to the pane: later dispatches judge by what it shows, not by this process.
        const record = parseSlotRecord(slotContent);
        if (record && slot.read() === slotContent) {
          const { pid: _pid, ...rest } = record;
          slot.write(JSON.stringify(rest));
        }
      } else {
        slot.removeIf(slotContent);
      }
    }
  }
}
