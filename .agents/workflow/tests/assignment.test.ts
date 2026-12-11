import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, it, expect } from './_jest.mjs';
import {
  assignmentPath,
  dispatchRoleRows,
  dispatchRoles,
  HARNESSES,
  loadAssignment,
  PROVIDERS,
  RUNGS,
  machineSettings,
  parseAssignment,
  reviewRowsForBuilder,
  roleRow,
  roleRows,
  rowModel,
} from '../assignment.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.join(HERE, 'fixtures', 'assignment.json');
/** The kit's default Assignment, written beside the workflow folder; a case that needs it skips when it is absent. */
const KIT_ASSIGNMENT = path.join(HERE, '..', '..', 'assignment.json');
const fixtureData = (): Record<string, any> => JSON.parse(fs.readFileSync(FIXTURE, 'utf8'));

describe('Assignment loader', () => {
  it('loads a valid file and returns a role row for a context', () => {
    const assignment = loadAssignment(FIXTURE);
    expect(roleRow(assignment, 'routine', 'coordinator')).toEqual({
      harness: 'claude',
      model: 'opus',
      effort: 'default',
    });
    expect(assignment.notes['routine.coordinator']).toMatch(/routine's settings/);
    expect(assignment.families).toEqual(['opus', 'sonnet', 'haiku']);
    expect(assignment.retiredModels).toEqual(['old-model-1']);
  });

  it('keeps several rows with `when` text for one role, the first being the default', () => {
    const assignment = loadAssignment(FIXTURE);
    const rows = roleRows(assignment, 'local', 'review');
    expect(rows.map((r) => [r.model, r.when])).toEqual([
      ['haiku', 'a simple review'],
      ['sonnet', 'a one-way door'],
    ]);
    expect(roleRow(assignment, 'local', 'review').model).toBe('haiku');
  });

  it('uses a fallback model only while the fallback is marked in use', () => {
    const assignment = loadAssignment(FIXTURE);
    const builder = roleRow(assignment, 'local', 'builder');
    expect(builder.fallback).toEqual({
      model: 'fixture-grok-medium',
      when: 'Cursor usage runs low',
      inUse: true,
    });
    expect(rowModel(builder)).toBe('fixture-grok-medium');

    const data = fixtureData();
    data.contexts.local.builder[0].fallback.inUse = false;
    expect(rowModel(roleRow(parseAssignment(data), 'local', 'builder'))).toBe('gemini-fixture-medium');
  });

  it('names the missing field when a row lacks one', () => {
    const data = fixtureData();
    delete data.contexts.routine.builder.model;
    expect(() => parseAssignment(data)).toThrow('contexts.routine.builder: "model" must be a non-empty string');
  });

  it('rejects an unknown harness, a fallback without `when`, and a second row without `when`', () => {
    const badHarness = fixtureData();
    badHarness.contexts.routine.builder.harness = 'gemini-cli';
    expect(() => parseAssignment(badHarness)).toThrow(/contexts\.routine\.builder: "harness" must be one of/);

    const badFallback = fixtureData();
    delete badFallback.contexts.local.builder[0].fallback.when;
    expect(() => parseAssignment(badFallback)).toThrow(
      'contexts.local.builder[0].fallback: "when" must be a non-empty string',
    );

    const noWhen = fixtureData();
    delete noWhen.contexts.local.review[1].when;
    expect(() => parseAssignment(noWhen)).toThrow('contexts.local.review[1]: "when" must be a non-empty string');
  });

  it('accepts `human` as a harness', () => {
    const data = fixtureData();
    data.contexts.routine.builder = {
      harness: 'human',
      model: 'none',
      effort: 'default',
    };
    expect(roleRow(parseAssignment(data), 'routine', 'builder').harness).toBe('human');
  });

  it('throws on a role or context it does not hold', () => {
    const assignment = loadAssignment(FIXTURE);
    expect(() => roleRow(assignment, 'local', 'coordinator')).toThrow('no "coordinator" row in context "local"');
    expect(() => roleRow(assignment, 'nightly', 'builder')).toThrow('no context "nightly"');
  });

  it("returns a machine's settings, or undefined for a machine it does not list", () => {
    const assignment = loadAssignment(FIXTURE);
    expect(machineSettings(assignment, 'desktop')?.dispatch).toEqual({
      trustSlotWaitMs: 45000,
      trustingTimeoutMs: 20000,
    });
    expect(machineSettings(assignment, 'laptop')?.capacity).toEqual({
      minAvailableAfterStartGiB: 1.5,
      maxLoadPerCpu: 1,
    });
    expect(machineSettings(assignment, 'tablet')).toBeUndefined();

    const bad = fixtureData();
    bad.machines.desktop.dispatch.trustSlotWaitMs = '60s';
    expect(() => parseAssignment(bad)).toThrow('machines.desktop.dispatch: "trustSlotWaitMs" must be a non-negative number');
  });

  it('gives dispatch its local roles, refusing a role a human fills', () => {
    expect(dispatchRoles(loadAssignment(FIXTURE))).toEqual({
      builder: { kind: 'cursor', model: 'fixture-grok-medium' },
      'runtime-check': { kind: 'cursor', model: 'grok-fixture-medium' },
    });
    const data = fixtureData();
    data.contexts.local['runtime-check'] = {
      harness: 'human',
      model: 'haiku',
      effort: 'default',
      rung: 'trusted',
    };
    expect(() => dispatchRoles(parseAssignment(data))).toThrow(/runtime-check.*human/);
  });

  it('gives dispatch every row for each local role, keeping each row\'s `when`, and leaving out a role with no rows', () => {
    expect(dispatchRoleRows(loadAssignment(FIXTURE))).toEqual({
      builder: [
        { kind: 'cursor', model: 'fixture-grok-medium' },
        { kind: 'cursor', model: 'fixture-grok-low', when: 'a small ticket' },
      ],
      'runtime-check': [{ kind: 'cursor', model: 'grok-fixture-medium' }],
    });
  });
});

describe('rungs on local rows', () => {
  const withReview = (row: Record<string, unknown>) => {
    const data = fixtureData();
    data.contexts.local.review[0] = row;
    return data;
  };

  it.each(['trial', 'supervised', 'standard', 'trusted'])('accepts the rung "%s" and gives it to callers', (rung) => {
    const data = withReview({ harness: 'claude', model: 'haiku', effort: 'default', when: 'a simple review', rung });
    expect(roleRow(parseAssignment(data), 'local', 'review').rung).toBe(rung);
  });

  it('refuses any other rung word, naming the row', () => {
    const data = withReview({ harness: 'claude', model: 'haiku', effort: 'default', rung: 'probation' });
    expect(() => parseAssignment(data)).toThrow(
      'contexts.local.review[0]: "rung" must be one of trial, supervised, standard, trusted (got "probation")',
    );
  });

  it('refuses a local non-Cursor row with no rung, naming the row', () => {
    const data = fixtureData();
    delete data.contexts.local.review[1].rung;
    expect(() => parseAssignment(data)).toThrow('contexts.local.review[1]: a local row needs a "rung"');
  });

  it('accepts a local Cursor row and a routine row with no rung', () => {
    const assignment = loadAssignment(FIXTURE);
    expect(roleRow(assignment, 'local', 'builder').harness).toBe('cursor');
    expect(roleRow(assignment, 'local', 'builder').rung).toBeUndefined();
    expect(roleRow(assignment, 'routine', 'coordinator').rung).toBeUndefined();
  });

  it('still checks a rung word on a row that may go without one', () => {
    const data = fixtureData();
    data.contexts.routine.builder.rung = 'top';
    expect(() => parseAssignment(data)).toThrow(/contexts\.routine\.builder: "rung" must be one of/);
  });
});

describe('Antigravity (agy) rows: the slug carries the effort', () => {
  const withAgyBuilder = (row: Record<string, unknown>) => {
    const data = fixtureData();
    data.contexts.local.builder = row;
    return data;
  };

  it('accepts an agy row whose effort is the slug\'s suffix, and gives dispatch kind agy with that slug', () => {
    const data = withAgyBuilder({ harness: 'agy', model: 'gemini-4-neon-low', effort: 'low', rung: 'standard' });
    expect(dispatchRoles(parseAssignment(data)).builder).toEqual({
      kind: 'agy',
      model: 'gemini-4-neon-low',
      rung: 'standard',
    });
    const xhigh = withAgyBuilder({ harness: 'agy', model: 'gemini-4-hydrogen-xhigh', effort: 'xhigh', rung: 'standard' });
    expect(roleRow(parseAssignment(xhigh), 'local', 'builder').effort).toBe('xhigh');
  });

  it('rejects an agy row whose effort disagrees with its slug, naming the slug rule', () => {
    const data = withAgyBuilder({ harness: 'agy', model: 'gemini-4-neon-low', effort: 'high' });
    expect(() => parseAssignment(data)).toThrow(
      'contexts.local.builder: an agy row\'s effort is its slug\'s suffix ("gemini-4-neon-low" is "low", not "high"): pick the slug for the effort',
    );
  });

  it('wants effort `default` on an agy slug with no effort suffix (a fixed-effort model)', () => {
    const ok = withAgyBuilder({ harness: 'agy', model: 'gemini-pro-orchestrator', effort: 'default', rung: 'standard' });
    expect(roleRow(parseAssignment(ok), 'local', 'builder').model).toBe('gemini-pro-orchestrator');
    const bad = withAgyBuilder({ harness: 'agy', model: 'gemini-pro-orchestrator', effort: 'medium' });
    expect(() => parseAssignment(bad)).toThrow(/"gemini-pro-orchestrator" has no effort suffix, so its effort is "default"/);
  });

  it('leaves other harnesses\' effort alone', () => {
    const data = withAgyBuilder({ harness: 'cursor', model: 'gemini-4-neon-low', effort: 'medium' });
    expect(() => parseAssignment(data)).not.toThrow();
  });
});

describe('Grok Build (grok) rows: bare slug plus separate effort', () => {
  const withGrokRuntimeCheck = (row: Record<string, unknown>) => {
    const data = fixtureData();
    data.contexts.local['runtime-check'] = row;
    return data;
  };

  it('accepts a grok row with a bare slug and gives dispatch kind grok with its effort', () => {
    const data = withGrokRuntimeCheck({ harness: 'grok', model: 'grok-4.7', effort: 'medium', rung: 'supervised' });
    expect(dispatchRoles(parseAssignment(data))['runtime-check']).toEqual({
      kind: 'grok',
      model: 'grok-4.7',
      effort: 'medium',
      rung: 'supervised',
    });
  });

  it('rejects a grok row whose model still carries an effort suffix', () => {
    const data = withGrokRuntimeCheck({ harness: 'grok', model: 'grok-4.7-medium', effort: 'medium' });
    expect(() => parseAssignment(data)).toThrow(
      'contexts.local.runtime-check: a grok row uses a bare model slug plus a separate "effort" field (use model "grok-4.7" with effort "medium", not "grok-4.7-medium")',
    );
  });
});

describe("the repo's Assignment and its JSON Schema", () => {
  const REPO_ASSIGNMENT = path.join(HERE, '..', '..', '..', 'docs', 'agents', 'assignment.json');
  const SCHEMA = path.join(path.dirname(REPO_ASSIGNMENT), 'assignment.schema.json');
  const repoData = (): Record<string, any> => JSON.parse(fs.readFileSync(REPO_ASSIGNMENT, 'utf8'));
  const loadVariant = (data: Record<string, any>) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'assignment-schema-'));
    const file = path.join(dir, 'assignment.json');
    fs.writeFileSync(file, JSON.stringify({ ...data, $schema: SCHEMA }));
    try {
      return loadAssignment(file);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  };

  it('names its schema in place of a $comment, and passes it', () => {
    const data = repoData();
    expect(data.$schema).toBe('./assignment.schema.json');
    expect(data.$comment).toBeUndefined();
    expect(() => loadAssignment(REPO_ASSIGNMENT)).not.toThrow();
  });

  it("lists the loader's harnesses, rungs and providers", () => {
    const row = JSON.parse(fs.readFileSync(SCHEMA, 'utf8')).$defs.row.properties;
    expect(row.harness.enum).toEqual([...HARNESSES]);
    expect(row.rung.enum).toEqual([...RUNGS]);
    expect(row.reviews.items.enum).toEqual([...PROVIDERS]);
  });

  it('refuses a field the schema does not name, with its path', () => {
    const data = repoData();
    data.contexts.local.builder[2].outofUsageUntil = '2026-12-15';
    expect(() => loadVariant(data)).toThrow(/contexts\.local\.builder\[2\]: unknown field "outofUsageUntil"/);
  });

  it('refuses a value of the wrong type or outside its enum, with its path', () => {
    const typed = repoData();
    typed.machines.omarchy.capacity.maxLoadPerCpu = 'one';
    expect(() => loadVariant(typed)).toThrow(/machines\.omarchy\.capacity\.maxLoadPerCpu: must be a number/);
    const listed = repoData();
    listed.contexts.local.researcher[0].harness = 'emacs';
    expect(() => loadVariant(listed)).toThrow(/contexts\.local\.researcher\[0\]\.harness: must be one of/);
  });

  it('refuses a missing schema file', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'assignment-schema-'));
    const file = path.join(dir, 'assignment.json');
    fs.writeFileSync(file, JSON.stringify({ ...repoData(), $schema: './nowhere.schema.json' }));
    try {
      expect(() => loadAssignment(file)).toThrow(/schema/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("the kit's default Assignment (assignment.json)", () => {
  const kitHas = fs.existsSync(KIT_ASSIGNMENT);
  const skipNote = () => console.log(`note: ${KIT_ASSIGNMENT} does not exist yet; skipping this case`);

  it('is valid, and every local non-Cursor row carries a rung', () => {
    if (!kitHas) return skipNote();
    const assignment = loadAssignment(KIT_ASSIGNMENT);
    const unrated = Object.entries(assignment.contexts.local ?? {}).flatMap(([role, rows]) =>
      rows.filter((row) => row.harness !== 'cursor' && row.rung === undefined).map((row) => `${role} ${row.model}`),
    );
    expect(unrated).toEqual([]);
  });

  it('holds the routine rows unrated', () => {
    if (!kitHas) return skipNote();
    const assignment = loadAssignment(KIT_ASSIGNMENT);
    for (const rows of Object.values(assignment.contexts.routine ?? {})) {
      for (const row of rows) expect(row.rung).toBeUndefined();
    }
  });

  it('gives dispatch only roles it can start', () => {
    if (!kitHas) return skipNote();
    const assignment = loadAssignment(KIT_ASSIGNMENT);
    const allowed = ['builder', 'runtime-check', 'standards-review', 'spec-review', 'researcher', 'coordinator'];
    for (const role of Object.keys(dispatchRoleRows(assignment))) expect(allowed).toContain(role);
  });
});

describe('dispatch roles', () => {
  const chief = { harness: 'claude', model: 'opus', effort: 'default', rung: 'trusted' };
  const researcher = { harness: 'claude', model: 'sonnet', effort: 'default', rung: 'standard' };
  const review = { harness: 'grok', model: 'grok-4.7', effort: 'medium', rung: 'supervised', reviews: ['anthropic'] };

  it('starts builder, runtime-check, standards-review, spec-review, researcher and coordinator rows when the Assignment has them', () => {
    const data = assignmentWith({
      local: {
        'chief-of-staff': [chief],
        coordinator: [{ harness: 'claude', model: 'opus', effort: 'default', rung: 'supervised' }],
        builder: [{ harness: 'grok', model: 'grok-4.7', effort: 'high', rung: 'supervised' }],
        'runtime-check': [{ harness: 'agy', model: 'gemini-4-neon-low', effort: 'low', rung: 'standard' }],
        'standards-review': [review],
        'spec-review': [review],
        researcher: [researcher],
        'something-else': [researcher],
      },
    });
    const rows = dispatchRoleRows(parseAssignment(data));
    expect(Object.keys(rows).sort()).toEqual(['builder', 'coordinator', 'researcher', 'runtime-check', 'spec-review', 'standards-review']);
    expect(rows.coordinator).toEqual([{ kind: 'claude', model: 'opus', rung: 'supervised' }]);
    expect(rows.builder).toEqual([{ kind: 'grok', model: 'grok-4.7', effort: 'high', rung: 'supervised' }]);
    expect(rows.researcher).toEqual([{ kind: 'claude', model: 'sonnet', rung: 'standard' }]);
  });

  it('refuses a local coordinator row with no rung, naming the row', () => {
    const data = assignmentWith({
      local: { 'chief-of-staff': [chief], coordinator: [{ harness: 'claude', model: 'opus', effort: 'default' }] },
    });
    expect(() => parseAssignment(data)).toThrow('contexts.local.coordinator[0]: a local row needs a "rung"');
  });

  it("gives dispatch the repo's local coordinator row: Claude Opus at supervised", () => {
    const repo = path.join(HERE, '..', '..', '..', 'docs', 'agents', 'assignment.json');
    expect(dispatchRoleRows(loadAssignment(repo)).coordinator).toEqual([{ kind: 'claude', model: 'opus', rung: 'supervised' }]);
  });

  it('leaves out a role that has no rows, and refuses a human-filled one', () => {
    const data = assignmentWith({ local: { 'chief-of-staff': [chief], researcher: [researcher] } });
    const assignment = parseAssignment(data);
    expect(Object.keys(dispatchRoleRows(assignment))).toEqual(['researcher']);
    expect(Object.keys(dispatchRoles(assignment))).toEqual(['researcher']);
    const human = assignmentWith({ local: { researcher: [{ harness: 'human', model: 'haiku', effort: 'default', rung: 'trusted' }] } });
    expect(() => dispatchRoles(parseAssignment(human))).toThrow(/researcher.*human/);
  });
});

// A minimal Assignment. `families` is unused by the provider rules; the loader still requires it.
function assignmentWith(contexts: Record<string, unknown>) {
  return { families: ['opus', 'sonnet', 'haiku'], retiredModels: [] as string[], contexts };
}

describe('local provider rules', () => {
  const reviewRow = {
    harness: 'claude',
    model: 'sonnet',
    effort: 'default',
    rung: 'trusted',
    reviews: ['google', 'xai'],
  };

  it('fails an unknown model slug, naming the row', () => {
    const data = assignmentWith({
      local: {
        'standards-review': [{ ...reviewRow, model: 'mystery-7' }],
      },
    });
    expect(() => parseAssignment(data)).toThrow(
      'contexts.local.standards-review[0]: unknown model provider for "mystery-7" (opus, sonnet, haiku, claude-*, gemini-*, grok-*, gpt-*, o1/o3/o4-*, codex-*)',
    );
  });

  it('fails a review row whose reviews list contains its own provider', () => {
    const data = assignmentWith({
      local: {
        'standards-review': [{ ...reviewRow, reviews: ['google', 'anthropic'] }],
      },
    });
    expect(() => parseAssignment(data)).toThrow(
      'contexts.local.standards-review[0]: "reviews" includes its own provider "anthropic" (a reviewer comes from a different provider than the builder)',
    );
  });

  it("fails an Anthropic builder row without userPick while the chief of staff's default is Anthropic", () => {
    const builder = { harness: 'claude', model: 'opus', effort: 'medium', rung: 'trusted' };
    const chief = { harness: 'claude', model: 'opus', effort: 'default', rung: 'trusted' };
    const data = assignmentWith({ local: { 'chief-of-staff': [chief], builder: [builder] } });
    expect(() => parseAssignment(data)).toThrow(
      'contexts.local.builder[0]: builder provider "anthropic" is the chief of staff\'s (opus); set "userPick": true only when the user picks this row',
    );

    const picked = assignmentWith({
      local: { 'chief-of-staff': [chief], builder: [{ ...builder, userPick: true }] },
    });
    expect(roleRow(parseAssignment(picked), 'local', 'builder').userPick).toBe(true);
  });

  it('passes a same-provider builder row with chiefMayPick when its model is not the chief of staff\'s', () => {
    const chief = { harness: 'claude', model: 'opus', effort: 'default', rung: 'trusted' };
    const sonnet = { harness: 'claude', model: 'sonnet', effort: 'default', rung: 'standard', chiefMayPick: true };
    const data = assignmentWith({ local: { 'chief-of-staff': [chief], builder: [sonnet] } });
    expect(roleRow(parseAssignment(data), 'local', 'builder').chiefMayPick).toBe(true);
  });

  it("refuses chiefMayPick on a row whose model is the chief of staff's own", () => {
    const chief = { harness: 'claude', model: 'opus', effort: 'default', rung: 'trusted' };
    const opus = { harness: 'claude', model: 'opus', effort: 'medium', rung: 'trusted', chiefMayPick: true };
    const data = assignmentWith({ local: { 'chief-of-staff': [chief], builder: [opus] } });
    expect(() => parseAssignment(data)).toThrow(
      'contexts.local.builder[0]: "chiefMayPick" is for a different model than the chief of staff\'s own (opus); the chief of staff builds with its own model only by the user\'s pick ("userPick")',
    );
  });

  it('fails a chiefMayPick that is not a boolean', () => {
    const chief = { harness: 'claude', model: 'opus', effort: 'default', rung: 'trusted' };
    const sonnet = { harness: 'claude', model: 'sonnet', effort: 'default', rung: 'standard', chiefMayPick: 'yes' };
    const data = assignmentWith({ local: { 'chief-of-staff': [chief], builder: [sonnet] } });
    expect(() => parseAssignment(data)).toThrow('contexts.local.builder[0]: "chiefMayPick" must be true or false');
  });

  it('fails a local builder when that context has no chief of staff', () => {
    const data = assignmentWith({
      local: {
        builder: [{ harness: 'grok', model: 'grok-4.7', effort: 'medium', rung: 'supervised' }],
      },
    });
    expect(() => parseAssignment(data)).toThrow(
      'contexts.local.builder: a local builder needs a chief-of-staff row to compare providers',
    );
  });

  it('does not check the routine context, because that context is the documented all-Claude exception', () => {
    // The provider check runs on local rows only. The same rows fail in `local` and load in `routine`.
    const breaking = {
      'chief-of-staff': [{ harness: 'claude', model: 'opus', effort: 'default', rung: 'trusted' }],
      builder: [{ harness: 'claude', model: 'opus', effort: 'default', rung: 'trusted' }],
      'standards-review': [{ ...reviewRow, model: 'not-a-family', reviews: ['anthropic'] }],
    };
    expect(() => parseAssignment(assignmentWith({ local: breaking }))).toThrow(/unknown model provider/);
    expect(() => parseAssignment(assignmentWith({ routine: breaking }))).not.toThrow();
  });

  it('maps gpt-, o-series and codex slugs to openai, which a review row may list', () => {
    const chief = { harness: 'claude', model: 'opus', effort: 'default', rung: 'trusted' };
    const row = (model: string) => ({ harness: 'codex', model, effort: 'medium', rung: 'standard', reviews: ['anthropic'] });
    for (const model of ['gpt-5.6-sol', 'o3', 'o4-mini', 'o1', 'codex', 'codex-mini']) {
      const data = assignmentWith({ local: { 'chief-of-staff': [chief], 'standards-review': [row(model)] } });
      expect(() => parseAssignment(data)).not.toThrow();
      const own = assignmentWith({ local: { 'standards-review': [{ ...row(model), reviews: ['openai'] }] } });
      expect(() => parseAssignment(own)).toThrow(/includes its own provider "openai"/);
    }
    const bad = assignmentWith({ local: { 'standards-review': [row('o9-thing')] } });
    expect(() => parseAssignment(bad)).toThrow(/unknown model provider for "o9-thing"/);
  });

  it('reviewRowsForBuilder returns the rows whose reviews list includes that builder\'s provider', () => {
    const chief = { harness: 'claude', model: 'opus', effort: 'default', rung: 'trusted' };
    const rev = (model: string, harness: string, reviews: string[]) => ({ harness, model, effort: harness === 'claude' ? 'default' : 'medium', rung: 'standard', reviews, when: `a review by ${model}` });
    const reviewRows = [
      rev('haiku', 'claude', ['google', 'xai']),
      rev('gemini-4-hydrogen-medium', 'cursor', ['anthropic', 'xai']),
      rev('grok-4.7', 'grok', ['anthropic', 'google']),
    ];
    const data = assignmentWith({
      local: {
        'chief-of-staff': [chief],
        builder: [
          { harness: 'grok', model: 'grok-4.7', effort: 'medium', rung: 'supervised' },
          { harness: 'cursor', model: 'gemini-4-neon-medium', effort: 'medium', rung: 'standard', when: 'a broad ticket' },
          { harness: 'claude', model: 'opus', effort: 'default', rung: 'trusted', userPick: true, when: 'only when the user picks it' },
        ],
        'standards-review': reviewRows,
        'spec-review': reviewRows,
      },
    });
    const assignment = parseAssignment(data);
    const byModel = (model: string) => roleRows(assignment, 'local', 'builder').find((row) => row.model === model)!;
    const models = (rows: { model: string }[]) => rows.map((row) => row.model);

    const grok = reviewRowsForBuilder(assignment, byModel('grok-4.7'));
    expect(models(grok['standards-review'])).toEqual(['haiku', 'gemini-4-hydrogen-medium']);
    expect(models(grok['spec-review'])).toEqual(['haiku', 'gemini-4-hydrogen-medium']);
    const gemini = reviewRowsForBuilder(assignment, byModel('gemini-4-neon-medium'));
    expect(models(gemini['standards-review'])).toEqual(['haiku', 'grok-4.7']);
    const claude = reviewRowsForBuilder(assignment, byModel('opus'));
    expect(models(claude['spec-review'])).toEqual(['gemini-4-hydrogen-medium', 'grok-4.7']);
  });
});
