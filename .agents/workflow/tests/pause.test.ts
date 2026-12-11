// workflow-tooling 19: a row paused until a date (`pausedUntil`), and a review row that may review its own
// provider's build only while every other provider's rows for that review are paused or out of usage
// (`sameProviderWhenOthersPaused`). The clock is injected as a local calendar date (`today`).

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterAll, beforeAll, describe, expect, it } from './_jest.mjs';
import { assignmentWarnings, dispatchRoleRows, parseAssignment, type RoleRow } from '../assignment.ts';
import { decideBalance, formatBalanceReport, roleBalanceGuidance, rowMayTakeWork, type AgentPane } from '../balance-core.ts';
import { dispatch, dispatchHelp, parseDispatchArgs, selectRoleRow, selectRoleRowDetail, type RoleConfig } from '../dispatch-core.ts';
import { isOutOfUsageOn, isPausedOn, localDate } from '../row-state.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE_CONFIG = path.join(HERE, 'fixtures', 'config.json');

const PAUSE = '2026-12-13';
const PAUSED_DAY = '2026-12-12';
const LIVE_DAY = '2026-12-13';
const OUT_UNTIL = '2026-12-15';

/** A small local Assignment shaped like the real one during the Gemini pause. */
function fixture(): Record<string, any> {
  return {
    families: ['opus', 'sonnet', 'haiku'],
    retiredModels: [],
    loadWeights: { haiku: 1, sonnet: 3, opus: 5, 'gemini-4-neon-medium': 3, 'gemini-4-hydrogen-low': 1, 'grok-4.7': 3 },
    notes: {},
    contexts: {
      local: {
        'chief-of-staff': [
          { harness: 'claude', model: 'opus', effort: 'default', rung: 'trusted' },
          {
            harness: 'agy',
            model: 'gemini-4-neon-medium',
            effort: 'medium',
            rung: 'supervised',
            when: 'the user starts the chief of staff in Antigravity',
            pausedUntil: PAUSE,
          },
        ],
        builder: [
          { harness: 'agy', model: 'gemini-4-neon-medium', effort: 'medium', rung: 'standard', pausedUntil: PAUSE },
          { harness: 'claude', model: 'sonnet', effort: 'default', rung: 'standard', chiefMayPick: true, when: 'fallback' },
          { harness: 'grok', model: 'grok-4.7', effort: 'medium', rung: 'supervised', when: 'narrow tickets', outOfUsageUntil: OUT_UNTIL },
          { harness: 'agy', model: 'gemini-4-neon-low', effort: 'low', rung: 'supervised', when: 'small', pausedUntil: PAUSE },
          { harness: 'claude', model: 'opus', effort: 'medium', rung: 'trusted', userPick: true, when: 'the user picks it' },
        ],
        'spec-review': [
          { harness: 'claude', model: 'haiku', effort: 'default', rung: 'trusted', reviews: ['google', 'xai', 'openai'] },
          {
            harness: 'claude',
            model: 'sonnet',
            effort: 'default',
            rung: 'trusted',
            reviews: ['anthropic', 'google', 'xai', 'openai'],
            sameProviderWhenOthersPaused: true,
            when: 'a more complicated review',
          },
          {
            harness: 'agy',
            model: 'gemini-4-hydrogen-low',
            effort: 'low',
            rung: 'supervised',
            reviews: ['anthropic', 'xai', 'openai'],
            when: 'a simple review',
            pausedUntil: PAUSE,
          },
          {
            harness: 'grok',
            model: 'grok-4.7',
            effort: 'low',
            rung: 'supervised',
            reviews: ['anthropic', 'google', 'openai'],
            when: 'a lightweight review',
            outOfUsageUntil: OUT_UNTIL,
          },
        ],
      },
    },
    machines: {},
  };
}

const assignmentRows = (data = fixture()) => parseAssignment(data).contexts.local;
const dispatchRows = (data = fixture()) => dispatchRoleRows(parseAssignment(data));

function pane(model: string, provider: AgentPane['provider'], weight: number, i: number): AgentPane {
  return { paneId: `w1:p${i}`, workspaceId: 'w1', harness: 'x', name: `a${i}`, role: 'builder', model, provider, weight, state: 'working' };
}

describe('pause: the local calendar date', () => {
  it('reads a Date in the machine\'s local time zone, so 23:59 on the 12th is still the 12th', () => {
    expect(localDate(new Date(2026, 11, 12, 23, 59, 59))).toBe('2026-12-12');
    expect(localDate(new Date(2026, 11, 13, 0, 0, 0))).toBe('2026-12-13');
    expect(localDate(new Date(2026, 0, 5, 12))).toBe('2026-01-05');
  });

  it('pauses a row through the day before its date and frees it on the date itself', () => {
    expect(isPausedOn(PAUSE, PAUSED_DAY)).toBe(true);
    expect(isPausedOn(PAUSE, '2026-12-08')).toBe(true);
    expect(isPausedOn(PAUSE, LIVE_DAY)).toBe(false);
    expect(isPausedOn(PAUSE, '2027-01-01')).toBe(false);
    expect(isPausedOn(undefined, PAUSED_DAY)).toBe(false);
  });

  it('holds a row out of usage through the day before `outOfUsageUntil`, and frees it on and after that date', () => {
    expect(isOutOfUsageOn(OUT_UNTIL, '2026-12-14')).toBe(true);
    expect(isOutOfUsageOn(OUT_UNTIL, OUT_UNTIL)).toBe(false);
    expect(isOutOfUsageOn(OUT_UNTIL, '2027-01-01')).toBe(false);
    expect(isOutOfUsageOn(undefined, '2026-12-14')).toBe(false);
  });
});

describe('out of usage: a date field, not words', () => {
  it('the loader takes `outOfUsageUntil` and hands it to dispatch', () => {
    expect(assignmentRows().builder[2].outOfUsageUntil).toBe(OUT_UNTIL);
    expect(dispatchRows().builder?.[2]).toMatchObject({ model: 'grok-4.7', outOfUsageUntil: OUT_UNTIL });
  });

  it('refuses an `outOfUsageUntil` that is not a YYYY-MM-DD calendar date', () => {
    for (const bad of ['2026-12-32', '2026-12-15 11:41 AM ET', 20261215, '']) {
      const data = fixture();
      data.contexts.local.builder[2].outOfUsageUntil = bad;
      expect(() => parseAssignment(data)).toThrow(/contexts\.local\.builder\[2\]: "outOfUsageUntil" must be a date written YYYY-MM-DD/);
    }
  });

  it('the words "out of usage" in `when` no longer take a row out', () => {
    const data = fixture();
    data.contexts.local['spec-review'].splice(2, 1);
    delete data.contexts.local['spec-review'][2].outOfUsageUntil;
    data.contexts.local['spec-review'][2].when = 'a lightweight review; out of usage until 2026-12-15 11:41 AM ET';
    expect(() =>
      selectRoleRow('spec-review', dispatchRows(data)['spec-review'], { model: 'sonnet' }, { today: LIVE_DAY, builderProvider: 'anthropic' }),
    ).toThrow(/live: \[2\] grok-4\.7/);
    expect(rowMayTakeWork(assignmentRows(data)['spec-review'][2], 'spec-review', { builderProvider: 'anthropic', today: LIVE_DAY })).toBe(true);
  });

  it('a row whose date has passed is usable again', () => {
    const data = fixture();
    data.contexts.local['spec-review'].splice(2, 1);
    expect(() =>
      selectRoleRow('spec-review', dispatchRows(data)['spec-review'], { model: 'sonnet' }, { today: OUT_UNTIL, builderProvider: 'anthropic' }),
    ).toThrow(/live: \[2\] grok-4\.7/);
    const grok = assignmentRows()['builder'][2];
    expect(rowMayTakeWork(grok, 'builder', { today: '2026-12-14' })).toBe(false);
    expect(rowMayTakeWork(grok, 'builder', { today: OUT_UNTIL })).toBe(true);
  });
});

describe('until an instant: a date-time with an offset', () => {
  const BACK = '2026-12-15T11:41:00-05:00';
  const MINUTE_BEFORE = new Date('2026-12-15T16:40:00Z');
  const AT = new Date('2026-12-15T16:41:00Z');
  const AFTER = new Date('2026-12-15T16:42:00Z');

  it('holds a row until the instant, and frees it at and after it, in both fields', () => {
    for (const held of [isOutOfUsageOn, isPausedOn]) {
      expect(held(BACK, MINUTE_BEFORE)).toBe(true);
      expect(held(BACK, AT)).toBe(false);
      expect(held(BACK, AFTER)).toBe(false);
    }
  });

  it('a date still holds through the day before it when the clock is a Date', () => {
    expect(isOutOfUsageOn(OUT_UNTIL, new Date(2026, 11, 14, 23, 59))).toBe(true);
    expect(isOutOfUsageOn(OUT_UNTIL, new Date(2026, 11, 15, 0, 0))).toBe(false);
  });

  it('reads a day given as YYYY-MM-DD from its local midnight', () => {
    expect(isOutOfUsageOn(BACK, '2026-12-14')).toBe(true);
    expect(isOutOfUsageOn(BACK, '2026-12-16')).toBe(false);
  });

  it('the loader accepts it in both fields and hands it to dispatch', () => {
    const data = fixture();
    data.contexts.local.builder[2].outOfUsageUntil = BACK;
    data.contexts.local.builder[0].pausedUntil = '2026-12-13T09:00Z';
    expect(assignmentRows(data).builder[2].outOfUsageUntil).toBe(BACK);
    expect(dispatchRows(data).builder?.[0]).toMatchObject({ pausedUntil: '2026-12-13T09:00Z' });
  });

  it('refuses a date-time with no offset, or out of range', () => {
    for (const bad of ['2026-12-15T11:41', '2026-12-15T11:41:00', '2026-12-15T25:00-05:00', '2026-12-15T11:61Z', '2026-12-32T11:41Z']) {
      const data = fixture();
      data.contexts.local.builder[2].outOfUsageUntil = bad;
      expect(() => parseAssignment(data)).toThrow(/"outOfUsageUntil" must be a date written YYYY-MM-DD/);
    }
  });

  it('dispatch and balance read the instant', () => {
    const data = fixture();
    data.contexts.local['spec-review'].splice(2, 1);
    data.contexts.local['spec-review'][2].outOfUsageUntil = BACK;
    const review = (now: Date) =>
      selectRoleRowDetail('spec-review', dispatchRows(data)['spec-review'], { model: 'sonnet' }, { today: now, builderProvider: 'anthropic' });
    expect(review(MINUTE_BEFORE).sameProviderReview?.outOfUsageRows).toEqual([{ row: 2, model: 'grok-4.7' }]);
    expect(() => review(AT)).toThrow(/live: \[2\] grok-4\.7/);
    const grok = assignmentRows(data)['spec-review'][2];
    expect(rowMayTakeWork(grok, 'spec-review', { builderProvider: 'anthropic', today: MINUTE_BEFORE })).toBe(false);
    expect(rowMayTakeWork(grok, 'spec-review', { builderProvider: 'anthropic', today: AT })).toBe(true);
  });

  it('the real Assignment holds every grok row until 2026-12-15 11:41 AM ET', () => {
    const real = JSON.parse(fs.readFileSync(path.join(HERE, '..', '..', '..', 'docs', 'agents', 'assignment.json'), 'utf8'));
    const grokRows = Object.values(parseAssignment(real).contexts.local)
      .flat()
      .filter((row) => row.harness === 'grok');
    expect(grokRows.length).toBe(4);
    for (const row of grokRows) {
      expect(row.outOfUsageUntil).toBe(BACK);
      expect(isOutOfUsageOn(row.outOfUsageUntil, MINUTE_BEFORE)).toBe(true);
      expect(isOutOfUsageOn(row.outOfUsageUntil, AT)).toBe(false);
    }
  });
});

describe('out of usage or a pause in words only: a warning', () => {
  it('warns on "out of usage" or "paused until" in `when` or `note` without the matching field', () => {
    const data = fixture();
    data.contexts.local['spec-review'][2].note = 'Paused until the user says';
    delete data.contexts.local['spec-review'][2].pausedUntil;
    delete data.contexts.local['spec-review'][3].outOfUsageUntil;
    data.contexts.local['spec-review'][3].when = 'a lightweight review; out of usage until 2026-12-15 11:41 AM ET';
    expect(assignmentWarnings(parseAssignment(data))).toEqual([
      'contexts.local.spec-review[2]: "note" says "paused until" but the row has no "pausedUntil", so nothing pauses it',
      'contexts.local.spec-review[3]: "when" says "out of usage" but the row has no "outOfUsageUntil", so nothing holds it out',
    ]);
  });

  it('says nothing when the field is there', () => {
    const data = fixture();
    data.contexts.local.builder[2].note = 'Out of usage: see the wiki.';
    data.contexts.local.builder[0].when = 'paused until the 13th';
    expect(assignmentWarnings(parseAssignment(data))).toEqual([]);
  });
});

describe('pause: the loader', () => {
  it('accepts `pausedUntil` and the same-provider marker, and hands both to dispatch', () => {
    const rows = assignmentRows();
    expect(rows.builder[0].pausedUntil).toBe(PAUSE);
    expect(rows['spec-review'][1].sameProviderWhenOthersPaused).toBe(true);
    const forDispatch = dispatchRows();
    expect(forDispatch.builder?.[0]).toMatchObject({ kind: 'agy', model: 'gemini-4-neon-medium', pausedUntil: PAUSE });
    expect(forDispatch['spec-review']?.[1]).toMatchObject({
      model: 'sonnet',
      reviews: ['anthropic', 'google', 'xai', 'openai'],
      sameProviderWhenOthersPaused: true,
    });
  });

  it('refuses a `pausedUntil` that is not a YYYY-MM-DD calendar date', () => {
    for (const bad of ['2026-12-32', '2026-13-01', '13/12/2026', '2026-12-13T00:00', 20261213, '']) {
      const data = fixture();
      data.contexts.local.builder[0].pausedUntil = bad;
      expect(() => parseAssignment(data)).toThrow(/contexts\.local\.builder\[0\]: "pausedUntil" must be a date written YYYY-MM-DD/);
    }
  });

  it('still refuses an own-provider `reviews` entry that carries no marker', () => {
    const data = fixture();
    delete data.contexts.local['spec-review'][1].sameProviderWhenOthersPaused;
    expect(() => parseAssignment(data)).toThrow(/spec-review\[1\]: "reviews" includes its own provider "anthropic"/);
    data.contexts.local['spec-review'][1].sameProviderWhenOthersPaused = false;
    expect(() => parseAssignment(data)).toThrow(/includes its own provider/);
  });

  it('refuses the marker on a row that is not a review row, or whose `reviews` leaves out its own provider', () => {
    const builder = fixture();
    builder.contexts.local.builder[1].sameProviderWhenOthersPaused = true;
    expect(() => parseAssignment(builder)).toThrow(/builder\[1\]: "sameProviderWhenOthersPaused" is for a standards-review or spec-review row/);

    const unused = fixture();
    unused.contexts.local['spec-review'][0].sameProviderWhenOthersPaused = true;
    expect(() => parseAssignment(unused)).toThrow(/spec-review\[0\]: "sameProviderWhenOthersPaused" is set but "reviews" leaves out its own provider "anthropic"/);

    const notBool = fixture();
    notBool.contexts.local['spec-review'][1].sameProviderWhenOthersPaused = 'yes';
    expect(() => parseAssignment(notBool)).toThrow(/"sameProviderWhenOthersPaused" must be true or false/);
  });
});

describe('pause: dispatch picks a row', () => {
  it('skips a paused default and takes the next live row in order', () => {
    const detail = selectRoleRowDetail('builder', dispatchRows().builder, {}, { today: PAUSED_DAY });
    expect(detail.index).toBe(1);
    expect(detail.row.model).toBe('sonnet');
  });

  it('takes the first row again once the date has come', () => {
    const detail = selectRoleRowDetail('builder', dispatchRows().builder, {}, { today: LIVE_DAY });
    expect(detail.index).toBe(0);
    expect(detail.row.model).toBe('gemini-4-neon-medium');
  });

  it('refuses a paused row named by --row or --model, naming the date', () => {
    const rows = dispatchRows().builder;
    expect(() => selectRoleRow('builder', rows, { row: 0 }, { today: PAUSED_DAY })).toThrow(
      /row \[0\] agy gemini-4-neon-medium of role "builder" is paused until 2026-12-13/,
    );
    expect(() => selectRoleRow('builder', rows, { model: 'gemini-4-neon-low' }, { today: PAUSED_DAY })).toThrow(
      /row \[3\] agy gemini-4-neon-low of role "builder" is paused until 2026-12-13/,
    );
    expect(selectRoleRow('builder', rows, { model: 'gemini-4-neon-low' }, { today: LIVE_DAY }).model).toBe('gemini-4-neon-low');
  });

  it('refuses when every row of the role is paused', () => {
    const rows: RoleConfig[] = [
      { kind: 'agy', model: 'gemini-4-neon-medium', pausedUntil: PAUSE },
      { kind: 'agy', model: 'gemini-4-neon-low', when: 'small', pausedUntil: PAUSE },
    ];
    expect(() => selectRoleRow('builder', rows, {}, { today: PAUSED_DAY })).toThrow(/every row of role "builder" is paused/);
  });

  it('shows a paused row as paused, with its date, in the row listing', () => {
    try {
      selectRoleRow('builder', dispatchRows().builder, { row: 9 }, { today: PAUSED_DAY });
      throw new Error('expected a refusal');
    } catch (error) {
      const text = String(error);
      expect(text).toContain('[0] agy gemini-4-neon-medium (default) (paused until 2026-12-13)');
      expect(text).toContain('[3] agy gemini-4-neon-low (when: small) (paused until 2026-12-13)');
      expect(text).not.toMatch(/\[1\] claude sonnet[^\n]*paused/);
    }
  });

  it('--dry-run is a flag dispatch parses', () => {
    expect(parseDispatchArgs(['builder', 'b1', 'brief.md', '--dry-run'])).toMatchObject({ role: 'builder', dryRun: true });
  });

  it('a dry run returns the row it would start and runs no command', async () => {
    const calls: string[][] = [];
    const result = await dispatch(
      { role: 'builder', name: 'b1', briefFile: '/tmp/b.md', resume: false, dryRun: true },
      {
        repoRoot: '/work/repo',
        roles: dispatchRows(),
        today: PAUSED_DAY,
        runner: (command, args) => {
          calls.push([command, ...args]);
          return { ok: true, stdout: '{}', stderr: '' };
        },
      },
    );
    expect(result).toMatchObject({ status: 'dry-run', role: 'builder', row: 1, model: 'sonnet', rung: 'standard' });
    expect(calls).toEqual([]);
  });

  it('dispatchHelp names the pause, the same-provider review and --dry-run, and lists the rows it is given', () => {
    const help = dispatchHelp({ roles: dispatchRows(), today: PAUSED_DAY });
    expect(help).toContain('--dry-run');
    expect(help).toContain('pausedUntil');
    expect(help).toContain('sameProviderWhenOthersPaused');
    expect(help).toContain('[0] agy gemini-4-neon-medium (default) (paused until 2026-12-13)');
    expect(help).toContain('outOfUsageUntil');
    expect(help).toContain('[2] grok grok-4.7 (medium) (when: narrow tickets) (out of usage until 2026-12-15)');
    expect(dispatchHelp()).not.toContain('paused until 2026');
  });
});

describe('pause: a review from the builder\'s own provider', () => {
  it('allows a marked Sonnet review of an Anthropic build while every other provider\'s rows are paused or out of usage', () => {
    const detail = selectRoleRowDetail('spec-review', dispatchRows()['spec-review'], { model: 'sonnet' }, {
      today: PAUSED_DAY,
      builderProvider: 'anthropic',
    });
    expect(detail.row.model).toBe('sonnet');
    expect(detail.sameProviderReview).toEqual({
      provider: 'anthropic',
      pausedRows: [{ row: 2, model: 'gemini-4-hydrogen-low', pausedUntil: PAUSE }],
      outOfUsageRows: [{ row: 3, model: 'grok-4.7' }],
      message:
        'same-provider review: sonnet reviews a build from its own provider (anthropic) because every other provider\'s spec-review row is paused or out of usage (paused: [2] gemini-4-hydrogen-low until 2026-12-13; out of usage: [3] grok-4.7)',
    });
  });

  it('refuses it while a Gemini review row is live (the day the pause ends)', () => {
    expect(() =>
      selectRoleRow('spec-review', dispatchRows()['spec-review'], { model: 'sonnet' }, { today: LIVE_DAY, builderProvider: 'anthropic' }),
    ).toThrow(/sonnet may review a build from its own provider \(anthropic\) only while every other provider's spec-review row is paused or out of usage; live: \[2\] gemini-4-hydrogen-low/);
  });

  it('allows it when the only other review rows are marked out of usage in their `when`', () => {
    const data = fixture();
    data.contexts.local['spec-review'].splice(2, 1);
    const detail = selectRoleRowDetail('spec-review', dispatchRows(data)['spec-review'], { model: 'sonnet' }, {
      today: LIVE_DAY,
      builderProvider: 'anthropic',
    });
    expect(detail.sameProviderReview?.pausedRows).toEqual([]);
    expect(detail.sameProviderReview?.outOfUsageRows).toEqual([{ row: 2, model: 'grok-4.7' }]);
  });

  it('refuses a same-provider review on a row without the marker', () => {
    expect(() =>
      selectRoleRow('spec-review', dispatchRows()['spec-review'], { model: 'haiku' }, { today: PAUSED_DAY, builderProvider: 'anthropic' }),
    ).toThrow(/haiku is anthropic, the builder's provider, and its row is not marked "sameProviderWhenOthersPaused"/);
    // The default (Haiku) is refused the same way, with the rows listed.
    expect(() =>
      selectRoleRow('spec-review', dispatchRows()['spec-review'], {}, { today: PAUSED_DAY, builderProvider: 'anthropic' }),
    ).toThrow(/\[1\] claude sonnet/);
  });

  it('leaves a review from another provider alone', () => {
    const row = selectRoleRow('spec-review', dispatchRows()['spec-review'], {}, { today: PAUSED_DAY, builderProvider: 'google' });
    expect(row.model).toBe('haiku');
  });

  it('dispatch prints the line and puts it in the JSON', async () => {
    const logs: string[] = [];
    const result = await dispatch(
      { role: 'spec-review', name: 'r1', briefFile: '/tmp/b.md', resume: false, dryRun: true, model: 'sonnet', builderProvider: 'anthropic' },
      {
        repoRoot: '/work/repo',
        roles: dispatchRows(),
        today: PAUSED_DAY,
        runner: () => ({ ok: true, stdout: '{}', stderr: '' }),
        log: (m) => logs.push(m),
      },
    );
    expect(result.status).toBe('dry-run');
    expect(result.sameProviderReview?.message).toMatch(/^same-provider review: sonnet reviews a build from its own provider \(anthropic\)/);
    expect(logs.some((l) => l.startsWith('dispatch: same-provider review: sonnet reviews a build from its own provider (anthropic)'))).toBe(true);
  });
});

describe('pause: balance', () => {
  const rows = () => assignmentRows();

  it('rowMayTakeWork is false for a paused row and true again on its date', () => {
    const neonLow: RoleRow = rows().builder[3];
    expect(rowMayTakeWork(neonLow, 'builder', { today: PAUSED_DAY })).toBe(false);
    expect(rowMayTakeWork(neonLow, 'builder', { today: LIVE_DAY })).toBe(true);
  });

  it('rowMayTakeWork never offers a review row to a build from its own provider', () => {
    const sonnet = rows()['spec-review'][1];
    expect(rowMayTakeWork(sonnet, 'spec-review', { builderProvider: 'anthropic', today: PAUSED_DAY })).toBe(false);
    expect(rowMayTakeWork(sonnet, 'spec-review', { builderProvider: 'google', today: PAUSED_DAY })).toBe(true);
  });

  it('decideBalance never suggests a paused row', () => {
    // Anthropic is heavy; the only lighter builder rows are paused Gemini rows or the out-of-usage Grok row.
    const agents = [pane('opus', 'anthropic', 5, 1), pane('opus', 'anthropic', 5, 2), pane('sonnet', 'anthropic', 3, 3)];
    const params = { agents, role: 'builder', selectedRowIndex: 1, roleRows: rows().builder, loadWeights: fixture().loadWeights };
    expect(decideBalance({ ...params, today: PAUSED_DAY })).toEqual({ action: 'start' });
    const live = decideBalance({ ...params, today: LIVE_DAY });
    expect(live).toMatchObject({ action: 'refuse', suggestedRow: 0, suggestedModel: 'gemini-4-neon-medium' });
  });

  it('roleBalanceGuidance tests the first live row, not row 0', () => {
    const guidance = roleBalanceGuidance([], { roles: { builder: rows().builder }, today: PAUSED_DAY });
    expect(guidance).toEqual([{ role: 'builder', steerElsewhere: false, note: 'ok on default (sonnet; row 0 paused until 2026-12-13)' }]);
    const after = roleBalanceGuidance([], { roles: { builder: rows().builder }, today: LIVE_DAY });
    expect(after[0].note).toBe('ok on default (gemini-4-neon-medium)');
  });

  it('roleBalanceGuidance says so when every row of a role is paused', () => {
    const researcher: RoleRow[] = [
      { harness: 'agy', model: 'gemini-4-hydrogen-low', effort: 'low', rung: 'trial', pausedUntil: PAUSE },
    ];
    const guidance = roleBalanceGuidance([], { roles: { researcher }, today: PAUSED_DAY });
    expect(guidance[0]).toEqual({ role: 'researcher', steerElsewhere: false, note: 'every row paused (until 2026-12-13)' });
  });

  it('a paused row\'s running pane still counts toward its provider\'s load', () => {
    const agents = [pane('gemini-4-neon-medium', 'google', 3, 1), pane('sonnet', 'anthropic', 3, 2)];
    const report = formatBalanceReport(agents, { roles: { builder: rows().builder }, today: PAUSED_DAY });
    expect(report).toContain('google: weight 3 (50%)');
    expect(report).toContain('builder: ok on default (sonnet; row 0 paused until 2026-12-13)');
  });
});

describe('pause: dispatch.mjs --dry-run on a real Assignment file', () => {
  const SCRIPT = fileURLToPath(new URL('../dispatch.mjs', import.meta.url));
  let repo: string;
  let bin: string;

  beforeAll(() => {
    repo = fs.mkdtempSync(path.join(os.tmpdir(), 'dispatch-pause-'));
    fs.mkdirSync(path.join(repo, 'docs', 'agents'), { recursive: true });
    const data = fixture();
    // Dates far from today, so the run does not depend on the real clock.
    for (const role of Object.values(data.contexts.local) as any[]) {
      for (const row of role) if (row.pausedUntil) row.pausedUntil = '2999-01-01';
    }
    fs.writeFileSync(path.join(repo, 'docs', 'agents', 'assignment.json'), JSON.stringify(data));
    fs.writeFileSync(path.join(repo, 'brief.md'), 'brief\n');
    spawnSync('git', ['init', '-q'], { cwd: repo });
    bin = fs.mkdtempSync(path.join(os.tmpdir(), 'dispatch-pause-bin-'));
    fs.writeFileSync(path.join(bin, 'herdr'), '#!/bin/sh\necho "herdr is not available in this test" >&2\nexit 1\n', { mode: 0o755 });
  });

  afterAll(() => {
    fs.rmSync(repo, { recursive: true, force: true });
    fs.rmSync(bin, { recursive: true, force: true });
  });

  const run = (args: string[]) =>
    spawnSync(process.execPath, [SCRIPT, ...args], {
      cwd: repo,
      encoding: 'utf8',
      env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, WF_CONFIG: FIXTURE_CONFIG, WF_REPO_ROOT: repo, HERDR_PANE_ID: '', ASSIGNMENT_MACHINE: 'm' },
    });

  it('prints the live default builder and exits 0', () => {
    const r = run(['builder', 'b1', path.join(repo, 'brief.md'), '--dry-run']);
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout)).toMatchObject({ status: 'dry-run', row: 1, model: 'sonnet' });
  });

  it('refuses a paused row named by --row with exit 2 and the date', () => {
    const r = run(['builder', 'b1', path.join(repo, 'brief.md'), '--row', '0', '--dry-run']);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('is paused until 2999-01-01');
    expect(r.stdout).toBe('');
  });

  it('--help lists the rows with the paused ones marked', () => {
    const r = run(['--help']);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('(paused until 2999-01-01)');
  });
});
