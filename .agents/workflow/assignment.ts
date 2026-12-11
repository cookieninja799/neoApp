// The Assignment's loader (docs/agents/assignment.json: which harness, model and effort fill each role, per context,
// plus per-machine settings). Checks the file against the JSON Schema it names (docs/agents/assignment.schema.json),
// then the rules across rows, and returns a role's row for a context.
// Written in erasable TypeScript only, so Node runs it directly without a build step. dispatch-core.ts only
// type-imports this file, so dispatch.mjs loads the file and passes the result in.

import fs from 'node:fs';
import path from 'node:path';

import { ASSIGNMENT_FILE } from './settings.mjs';
import type { Role, RoleConfig } from './dispatch-core.ts';
import { validateSchema } from './json-schema.ts';
import { isUntil, modelProvider } from './row-state.ts';

export { modelProvider };

export const HARNESSES = ['claude', 'cursor', 'codex', 'agy', 'grok', 'hermes', 'human'] as const;
export type Harness = (typeof HARNESSES)[number];

/** A row's rung on the trust ladder: which work it may take, which reviews it gets, and whether it may run unwatched. */
export const RUNGS = ['trial', 'supervised', 'standard', 'trusted'] as const;
export type Rung = (typeof RUNGS)[number];

/** The company that makes the model, not the harness. Claude through any harness is `anthropic`. */
export const PROVIDERS = ['anthropic', 'google', 'xai', 'openai'] as const;
export type Provider = (typeof PROVIDERS)[number];

const REVIEW_ROLES = ['standards-review', 'spec-review'] as const;

export function isReviewRole(role: string): role is (typeof REVIEW_ROLES)[number] {
  return (REVIEW_ROLES as readonly string[]).includes(role);
}
const PROVIDER_SLUGS = 'opus, sonnet, haiku, claude-*, gemini-*, grok-*, gpt-*, o1/o3/o4-*, codex-*';

export interface Fallback {
  model: string;
  when: string;
  /** True while the fallback is the model in use (the primary is unavailable, e.g. a usage limit). */
  inUse?: boolean;
}

export interface RoleRow {
  harness: Harness;
  model: string;
  effort: string;
  /** When this row applies; required on every row but the first of a role. */
  when?: string;
  fallback?: Fallback;
  note?: string;
  /** The row's rung on the trust ladder: required on a `local` row unless its harness is `cursor`; `routine` rows carry none. */
  rung?: Rung;
  /** Builder providers this review row may review (`anthropic`, `google`, `xai`, `openai`). Required on a local standards-review or spec-review row. */
  reviews?: Provider[];
  /** The user picked this builder for the batch. The loader refuses a local builder whose provider is the chief of staff's when this is unset. */
  userPick?: boolean;
  /** The chief of staff may pick this same-provider builder without the user. The loader refuses it on a row whose model is the chief of staff's own. */
  chiefMayPick?: boolean;
  /**
   * A local `YYYY-MM-DD` date (the row is paused through the day before it and runs again on it), or a date-time with
   * an offset (paused until that instant).
   */
  pausedUntil?: string;
  /** As `pausedUntil`: the row's harness has no usage left until that date or instant. */
  outOfUsageUntil?: string;
  /**
   * A review row whose `reviews` holds its own provider: it may review that provider's build only while every other
   * provider's row of its review role is paused or out of usage. The loader refuses an own-provider `reviews` entry without it.
   */
  sameProviderWhenOthersPaused?: boolean;
}

export interface MachineSettings {
  dispatch?: { trustSlotWaitMs?: number; trustingTimeoutMs?: number };
  capacity?: { minAvailableAfterStartGiB?: number; maxLoadPerCpu?: number };
  note?: string;
}

export interface Assignment {
  families: string[];
  retiredModels: string[];
  loadWeights: Record<string, number>;
  notes: Record<string, string>;
  contexts: Record<string, Record<string, RoleRow[]>>;
  machines: Record<string, MachineSettings>;
}

/** Where the Assignment sits in a checkout. */
export function assignmentPath(repoRoot: string): string {
  return path.join(repoRoot, ...ASSIGNMENT_FILE.split('/'));
}

type Obj = Record<string, unknown>;

function isObj(value: unknown): value is Obj {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function obj(value: unknown, where: string): Obj {
  if (!isObj(value)) throw new Error(`${where} must be an object`);
  return value;
}

function str(o: Obj, key: string, where: string, optional = false): string | undefined {
  const value = o[key];
  if (value === undefined && optional) return undefined;
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`${where}: "${key}" must be a non-empty string`);
  }
  return value;
}

function strList(o: Obj, key: string): string[] {
  const value = o[key];
  if (!Array.isArray(value) || value.some((v) => typeof v !== 'string' || v.trim() === '')) {
    throw new Error(`"${key}" must be a list of non-empty strings`);
  }
  return value as string[];
}

function num(o: Obj, key: string, where: string): number | undefined {
  const value = o[key];
  if (value === undefined) return undefined;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new Error(`${where}: "${key}" must be a non-negative number`);
  }
  return value;
}

// agy's slugs carry the effort (`gemini-4-neon-low`); dispatch passes `--model <slug>` only, because `--effort`
// overrides the suffix with a warning. So an agy row's effort must be
// its slug's suffix, or `default` for a slug with none (a fixed-effort model such as an orchestrator).
const EFFORT_SUFFIX = /-(low|medium|high|xhigh|max)$/;

function checkAgyEffort(row: RoleRow, where: string): void {
  const suffix = EFFORT_SUFFIX.exec(row.model)?.[1];
  if (suffix === undefined) {
    if (row.effort !== 'default') {
      throw new Error(`${where}: "${row.model}" has no effort suffix, so its effort is "default" (got "${row.effort}")`);
    }
  } else if (row.effort !== suffix) {
    throw new Error(
      `${where}: an agy row's effort is its slug's suffix ("${row.model}" is "${suffix}", not "${row.effort}"): pick the slug for the effort`,
    );
  }
}

// grok takes bare model slugs (`grok-4.7`) plus a separate `--effort <level>` flag. Reject a Cursor-style slug with an effort suffix so effort lives in the `effort` field alone.
function checkGrokModel(row: RoleRow, where: string): void {
  const match = EFFORT_SUFFIX.exec(row.model);
  if (match) {
    const bare = row.model.slice(0, match.index);
    throw new Error(
      `${where}: a grok row uses a bare model slug plus a separate "effort" field (use model "${bare}" with effort "${match[1]}", not "${row.model}")`,
    );
  }
}

// Every local row is rated except a Cursor row (being retired); routine rows stay unrated (top rung by standing
// decision, out of the ladder's scope; the Assignment's notes say so).
function rowNeedsRung(context: string, harness: Harness): boolean {
  return context === 'local' && harness !== 'cursor';
}

function requireProvider(model: string, where: string): Provider {
  const provider = modelProvider(model);
  if (!provider) throw new Error(`${where}: unknown model provider for "${model}" (${PROVIDER_SLUGS})`);
  return provider;
}

function parseReviews(o: Obj, where: string, required: boolean): Provider[] | undefined {
  if (o.reviews === undefined) {
    if (!required) return undefined;
    throw new Error(`${where}: "reviews" must list the builder providers this row may review (${PROVIDERS.join(', ')})`);
  }
  const value = o.reviews;
  const ok =
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((item) => typeof item === 'string' && (PROVIDERS as readonly string[]).includes(item));
  if (!ok) {
    throw new Error(`${where}: "reviews" must be a non-empty list of ${PROVIDERS.join(', ')} (got ${JSON.stringify(value)})`);
  }
  return value as Provider[];
}

// Local provider checks. The error text is the rule. Every local row's model slug needs a provider, so a new family
// fails the load. A local builder with no chief of staff fails too: the builder check has nothing to compare, and
// skipping it would let a same-provider builder through. A fallback's model is not the row's slug (no real row has one).
function checkLocalProviderRules(roles: Record<string, RoleRow[]>): void {
  for (const [role, rows] of Object.entries(roles)) {
    rows.forEach((row, i) => {
      const where = `contexts.local.${role}[${i}]`;
      const provider = requireProvider(row.model, where);
      const ownProvider = row.reviews?.includes(provider) === true;
      if (isReviewRole(role) && ownProvider && row.sameProviderWhenOthersPaused !== true) {
        throw new Error(
          `${where}: "reviews" includes its own provider "${provider}" (a reviewer comes from a different provider than the builder); only a row marked "sameProviderWhenOthersPaused": true may list it, for reviews while the other providers' rows are paused`,
        );
      }
      if (row.sameProviderWhenOthersPaused === true && !ownProvider) {
        throw new Error(`${where}: "sameProviderWhenOthersPaused" is set but "reviews" leaves out its own provider "${provider}"`);
      }
    });
  }
  const builders = roles.builder;
  if (!builders) return;
  const chiefs = roles['chief-of-staff'];
  if (!chiefs) throw new Error('contexts.local.builder: a local builder needs a chief-of-staff row to compare providers');
  const chiefProvider = requireProvider(chiefs[0].model, 'contexts.local.chief-of-staff[0]');
  builders.forEach((row, i) => {
    const where = `contexts.local.builder[${i}]`;
    const provider = requireProvider(row.model, where);
    if (row.chiefMayPick === true && row.model === chiefs[0].model) {
      throw new Error(
        `${where}: "chiefMayPick" is for a different model than the chief of staff's own (${chiefs[0].model}); the chief of staff builds with its own model only by the user's pick ("userPick")`,
      );
    }
    if (provider === chiefProvider && row.userPick !== true && row.chiefMayPick !== true) {
      throw new Error(
        `${where}: builder provider "${provider}" is the chief of staff's (${chiefs[0].model}); set "userPick": true only when the user picks this row`,
      );
    }
  });
}

function parseRow(raw: unknown, where: string, needsWhen: boolean, context: string, role: string): RoleRow {
  const o = obj(raw, where);
  const harness = str(o, 'harness', where) as string;
  if (!(HARNESSES as readonly string[]).includes(harness)) {
    throw new Error(`${where}: "harness" must be one of ${HARNESSES.join(', ')} (got "${harness}")`);
  }
  const row: RoleRow = {
    harness: harness as Harness,
    model: str(o, 'model', where) as string,
    effort: str(o, 'effort', where) as string,
  };
  if (row.harness === 'agy') checkAgyEffort(row, where);
  if (row.harness === 'grok') checkGrokModel(row, where);
  const when = str(o, 'when', where, !needsWhen);
  if (when !== undefined) row.when = when;
  const note = str(o, 'note', where, true);
  if (note !== undefined) row.note = note;
  if (o.rung !== undefined) {
    if (typeof o.rung !== 'string' || !(RUNGS as readonly string[]).includes(o.rung)) {
      throw new Error(`${where}: "rung" must be one of ${RUNGS.join(', ')} (got ${JSON.stringify(o.rung)})`);
    }
    row.rung = o.rung as Rung;
  } else if (rowNeedsRung(context, row.harness)) {
    throw new Error(`${where}: a local row needs a "rung" (${RUNGS.join(', ')}); only a cursor row may go without`);
  }
  if (o.userPick !== undefined) {
    if (typeof o.userPick !== 'boolean') throw new Error(`${where}: "userPick" must be true or false`);
    row.userPick = o.userPick;
  }
  if (o.chiefMayPick !== undefined) {
    if (typeof o.chiefMayPick !== 'boolean') throw new Error(`${where}: "chiefMayPick" must be true or false`);
    row.chiefMayPick = o.chiefMayPick;
  }
  for (const key of ['pausedUntil', 'outOfUsageUntil'] as const) {
    if (o[key] === undefined) continue;
    if (!isUntil(o[key])) {
      throw new Error(
        `${where}: "${key}" must be a date written YYYY-MM-DD, the local day the row runs again, or a date-time with an offset (YYYY-MM-DDTHH:MM[:SS] then Z or ±HH:MM), the instant it does (got ${JSON.stringify(o[key])})`,
      );
    }
    row[key] = o[key];
  }
  if (o.sameProviderWhenOthersPaused !== undefined) {
    if (typeof o.sameProviderWhenOthersPaused !== 'boolean') {
      throw new Error(`${where}: "sameProviderWhenOthersPaused" must be true or false`);
    }
    if (!isReviewRole(role)) {
      throw new Error(`${where}: "sameProviderWhenOthersPaused" is for a standards-review or spec-review row`);
    }
    row.sameProviderWhenOthersPaused = o.sameProviderWhenOthersPaused;
  }
  const reviews = parseReviews(o, where, context === 'local' && isReviewRole(role));
  if (reviews !== undefined) row.reviews = reviews;
  if (o.fallback !== undefined) {
    const fw = `${where}.fallback`;
    const f = obj(o.fallback, fw);
    const fallback: Fallback = {
      model: str(f, 'model', fw) as string,
      when: str(f, 'when', fw) as string,
    };
    if (f.inUse !== undefined) {
      if (typeof f.inUse !== 'boolean') throw new Error(`${fw}: "inUse" must be true or false`);
      fallback.inUse = f.inUse;
    }
    row.fallback = fallback;
  }
  return row;
}

function parseMachine(raw: unknown, where: string): MachineSettings {
  const o = obj(raw, where);
  const machine: MachineSettings = {};
  if (o.dispatch !== undefined) {
    const w = `${where}.dispatch`;
    const d = obj(o.dispatch, w);
    machine.dispatch = {};
    const wait = num(d, 'trustSlotWaitMs', w);
    if (wait !== undefined) machine.dispatch.trustSlotWaitMs = wait;
    const trusting = num(d, 'trustingTimeoutMs', w);
    if (trusting !== undefined) machine.dispatch.trustingTimeoutMs = trusting;
  }
  if (o.capacity !== undefined) {
    const w = `${where}.capacity`;
    const c = obj(o.capacity, w);
    machine.capacity = {};
    const mem = num(c, 'minAvailableAfterStartGiB', w);
    if (mem !== undefined) machine.capacity.minAvailableAfterStartGiB = mem;
    const load = num(c, 'maxLoadPerCpu', w);
    if (load !== undefined) machine.capacity.maxLoadPerCpu = load;
  }
  const note = str(o, 'note', where, true);
  if (note !== undefined) machine.note = note;
  return machine;
}

/** Validates parsed JSON as an Assignment; throws naming the first bad field. */
export function parseAssignment(data: unknown): Assignment {
  const root = obj(data, 'the Assignment');
  const contextsRaw = obj(root.contexts, '"contexts"');
  const contexts: Assignment['contexts'] = {};
  for (const [context, rolesRaw] of Object.entries(contextsRaw)) {
    const roles: Record<string, RoleRow[]> = {};
    for (const [role, rowsRaw] of Object.entries(obj(rolesRaw, `contexts.${context}`))) {
      const where = `contexts.${context}.${role}`;
      if (Array.isArray(rowsRaw)) {
        if (rowsRaw.length === 0) throw new Error(`${where} must hold at least one row`);
        roles[role] = rowsRaw.map((raw, i) => parseRow(raw, `${where}[${i}]`, i > 0, context, role));
      } else {
        roles[role] = [parseRow(rowsRaw, where, false, context, role)];
      }
    }
    contexts[context] = roles;
    // Local rows only. The routine context is one provider, so this check does not run there.
    // A review on the builder's own model is still flagged in RUNS.md by the plan check.
    if (context === 'local') checkLocalProviderRules(roles);
  }
  const loadWeightsRaw = root.loadWeights === undefined ? {} : obj(root.loadWeights, '"loadWeights"');
  const loadWeights: Record<string, number> = {};
  for (const [slug, raw] of Object.entries(loadWeightsRaw)) {
    if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) {
      throw new Error(`loadWeights.${slug} must be a positive number (got ${JSON.stringify(raw)})`);
    }
    loadWeights[slug] = raw;
  }
  const notesRaw = root.notes === undefined ? {} : obj(root.notes, '"notes"');
  const notes: Record<string, string> = {};
  for (const key of Object.keys(notesRaw)) notes[key] = str(notesRaw, key, '"notes"') as string;
  const machinesRaw = root.machines === undefined ? {} : obj(root.machines, '"machines"');
  const machines: Record<string, MachineSettings> = {};
  for (const [name, raw] of Object.entries(machinesRaw)) machines[name] = parseMachine(raw, `machines.${name}`);
  return {
    families: strList(root, 'families'),
    retiredModels: strList(root, 'retiredModels'),
    loadWeights,
    notes,
    contexts,
    machines,
  };
}

// Prose that reads like a hold but holds nothing: only the date fields take a row out.
const HOLD_WORDS = [
  { words: 'out of usage', key: 'outOfUsageUntil', effect: 'nothing holds it out' },
  { words: 'paused until', key: 'pausedUntil', effect: 'nothing pauses it' },
] as const;

/**
 * What the loader warns about without refusing the file: a row whose `when` or `note` says "out of usage" or "paused
 * until" with no `outOfUsageUntil` or `pausedUntil` field. The agents check prints each as a warning.
 */
export function assignmentWarnings(assignment: Assignment): string[] {
  const warnings: string[] = [];
  for (const [context, roles] of Object.entries(assignment.contexts)) {
    for (const [role, rows] of Object.entries(roles)) {
      rows.forEach((row, i) => {
        for (const field of ['when', 'note'] as const) {
          const text = row[field]?.toLowerCase();
          if (text === undefined) continue;
          for (const { words, key, effect } of HOLD_WORDS) {
            if (text.includes(words) && row[key] === undefined) {
              warnings.push(`contexts.${context}.${role}[${i}]: "${field}" says "${words}" but the row has no "${key}", so ${effect}`);
            }
          }
        }
      });
    }
  }
  return warnings;
}

export function loadAssignment(filePath: string): Assignment {
  let data: unknown;
  try {
    data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    throw new Error(`cannot read the Assignment at ${filePath}: ${error instanceof Error ? error.message : error}`);
  }
  try {
    checkAgainstSchema(data, filePath);
    return parseAssignment(data);
  } catch (error) {
    throw new Error(`${filePath}: ${error instanceof Error ? error.message : error}`);
  }
}

/**
 * When the Assignment names a local `$schema` (a path relative to it), its data must conform; any break throws,
 * every break listed. A file with no `$schema` (a test fixture) is checked by `parseAssignment` alone.
 */
function checkAgainstSchema(data: unknown, filePath: string): void {
  const ref = isObj(data) ? data.$schema : undefined;
  if (ref === undefined) return;
  if (typeof ref !== 'string' || /^[a-z]+:\/\//i.test(ref)) throw new Error('"$schema" must be a path to a local schema file');
  const schemaPath = path.resolve(path.dirname(filePath), ref);
  let schema: unknown;
  try {
    schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));
  } catch (error) {
    throw new Error(`cannot read its schema ${schemaPath}: ${error instanceof Error ? error.message : error}`);
  }
  const errors = validateSchema(obj(schema, 'the schema'), data);
  if (errors.length > 0) throw new Error(errors.join('; '));
}

/** Every row for a role in a context, the default first. */
export function roleRows(assignment: Assignment, context: string, role: string): RoleRow[] {
  const roles = assignment.contexts[context];
  if (!roles) throw new Error(`the Assignment has no context "${context}"`);
  const rows = roles[role];
  if (!rows) throw new Error(`the Assignment has no "${role}" row in context "${context}"`);
  return rows;
}

/** A role's default row (its first) for a context. */
export function roleRow(assignment: Assignment, context: string, role: string): RoleRow {
  return roleRows(assignment, context, role)[0];
}

export interface ReviewRowsForBuilder {
  'standards-review': RoleRow[];
  'spec-review': RoleRow[];
}

/**
 * The local review rows that may review this builder, one list per review role.
 * A row may review a builder when its `reviews` list includes the builder's provider.
 */
export function reviewRowsForBuilder(assignment: Assignment, builder: RoleRow): ReviewRowsForBuilder {
  const provider = requireProvider(builder.model, 'builder');
  const out = {} as ReviewRowsForBuilder;
  for (const role of REVIEW_ROLES) {
    out[role] = roleRows(assignment, 'local', role).filter((row) => row.reviews?.includes(provider));
  }
  return out;
}

/** The model a row runs on now: its fallback while that is marked in use. */
export function rowModel(row: RoleRow): string {
  return row.fallback?.inUse ? row.fallback.model : row.model;
}

export function machineSettings(assignment: Assignment, machine: string): MachineSettings | undefined {
  return assignment.machines[machine];
}

// dispatch-core's role names, repeated here because this file can only type-import dispatch-core.
const DISPATCH_ROLES: Role[] = ['builder', 'runtime-check', 'standards-review', 'spec-review', 'researcher', 'coordinator'];

/** Every row for each role `./wf dispatch` can start, from the `local` context (default row first). A role with no rows is absent. */
export function dispatchRoleRows(assignment: Assignment): Partial<Record<Role, RoleConfig[]>> {
  const out: Partial<Record<Role, RoleConfig[]>> = {};
  for (const role of DISPATCH_ROLES) {
    if (assignment.contexts.local?.[role] === undefined) continue;
    out[role] = roleRows(assignment, 'local', role).map((row) => ({
      kind: row.harness,
      model: rowModel(row),
      ...(row.harness === 'grok' ? { effort: row.effort } : {}),
      ...(row.when !== undefined ? { when: row.when } : {}),
      ...(row.rung !== undefined ? { rung: row.rung } : {}),
      ...(row.pausedUntil !== undefined ? { pausedUntil: row.pausedUntil } : {}),
      ...(row.outOfUsageUntil !== undefined ? { outOfUsageUntil: row.outOfUsageUntil } : {}),
      ...(row.reviews !== undefined ? { reviews: row.reviews } : {}),
      ...(row.sameProviderWhenOthersPaused !== undefined
        ? { sameProviderWhenOthersPaused: row.sameProviderWhenOthersPaused }
        : {}),
    }));
  }
  return out;
}

/** `./wf dispatch`'s roles from the `local` context: the harness to start and the model to pass it. */
export function dispatchRoles(assignment: Assignment): Partial<Record<Role, RoleConfig>> {
  const all = dispatchRoleRows(assignment);
  const out: Partial<Record<Role, RoleConfig>> = {};
  for (const role of DISPATCH_ROLES) {
    const row = all[role]?.[0];
    if (row === undefined) continue;
    if (row.kind === 'human') {
      throw new Error(`the Assignment's local ${role} is filled by a human: dispatch has no agent to start`);
    }
    out[role] = row;
  }
  return out;
}
