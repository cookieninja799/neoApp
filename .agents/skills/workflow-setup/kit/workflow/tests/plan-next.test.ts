import { describe, it, expect } from './_jest.mjs';
import { checkPlans } from '../plan-check.ts';
import { formatPlanNext, planNext } from '../plan-next.ts';

/** A spec with a ticket table, one row per [number, status]. */
const spec = (rows: [string, string][]) =>
  [
    'Status: ready-for-agent',
    '',
    '# A plan',
    '',
    '| # | Ticket | Blocked by | Status |',
    '|---|---|---|---|',
    ...rows.map(([n, status]) => `| ${n} | [Ticket ${n}](issues/${n}-ticket.md) | None | ${status} |`),
    '',
  ].join('\n');

/** A ticket file. `where` is the Where line (`null` leaves it out). `blockedBy` is the Blocked by line. */
const ticket = (
  statusLine: string,
  body = '',
  where: string | null = '**Where:** routine',
  blockedBy = '**Blocked by:** None.',
) =>
  [
    '# A ticket',
    '',
    'Parent spec: [../spec.md](../spec.md)',
    '',
    blockedBy,
    '',
    ...(where === null ? [] : [where, '']),
    '**Removes:** Nothing',
    '',
    statusLine,
    '',
    body,
    '',
    '## Comments',
    '',
  ].join('\n');

const queue = (rows: [string, string, string][]) =>
  [
    '# Build queue',
    '',
    '| # | Plan | Handoff | State | Notes |',
    '|---|---|---|---|---|',
    ...rows.map(([n, slug, state]) => `| ${n} | ${slug} | [${slug}/HANDOFF.md](${slug}/HANDOFF.md) | ${state} | notes |`),
    '',
  ].join('\n');

/** 7:30 PM in the fixture config's time zone on 2026-11-21. UTC is already the next day; the heading date stays the local date. */
const SEVEN_THIRTY_ET = new Date('2026-11-22T00:30:00Z');

describe('plan-next', () => {
  it('skips a flagged ticket and a local ticket, fixes the mechanical mismatch, and dates the skip lines in the configured time zone', () => {
    const files: Record<string, string> = {
      'QUEUE.md': queue([
        ['1', 'finished', 'finished'],
        ['2', 'p', 'active'],
      ]),
      'finished/spec.md': spec([['01', 'ready-for-agent']]),
      'finished/issues/01-ticket.md': ticket('**Status:** ready-for-agent'),
      'p/spec.md': spec([
        ['01', 'ready-for-agent'],
        ['02', 'ready-for-agent'],
        ['03', 'ready-for-agent'],
        ['04', 'ready-for-agent'],
      ]),
      'p/issues/01-ticket.md': ticket('**Status:** ready-for-agent', 'Open question (user): which one?'),
      'p/issues/02-ticket.md': ticket('**Status:** ready-for-agent', '', '**Where:** local (workstation)'),
      'p/issues/03-ticket.md': ticket('**Status:** ready-for-agent'),
      'p/issues/04-ticket.md': ticket('**Status:** done (2026-11-21, on branch p-04)'),
    };

    expect(checkPlans(files).some((f) => f.plan === 'p' && f.ticket === '04' && f.kind === 'status-mismatch')).toBe(true);

    const result = planNext({
      files,
      merged: ['p/04'],
      now: SEVEN_THIRTY_ET,
    });

    expect(result.date).toBe('2026-11-21');
    expect(result.pick).toEqual({ plan: 'p', ticket: '03', file: '03-ticket.md' });
    expect(result.files['p/spec.md']).toContain('| 04 | [Ticket 04](issues/04-ticket.md) | None | done |');
    expect(result.files['p/spec.md']).toContain('| 01 | [Ticket 01](issues/01-ticket.md) | None | ready-for-agent |');
    expect(checkPlans(result.files).some((f) => f.plan === 'p' && f.ticket === '04')).toBe(false);
    expect(result.skips.map((s) => `${s.date} ${s.plan} ${s.ticket} ${s.kind}`)).toEqual([
      '2026-11-21 p 04 fixed',
      '2026-11-21 p 01 open-question-not-needs-info',
      '2026-11-21 p 02 local',
    ]);
    expect(result.skips.find((x) => x.kind === 'fixed')?.message).toContain('commit that file to main');

    const printed = formatPlanNext(result);
    expect(printed).toContain('2026-11-21 p 01 open-question-not-needs-info:');
    expect(printed).toContain('2026-11-21 p 02 local:');
    expect(printed).toContain('pick: p 03 issues/03-ticket.md');
  });

  const onePlan = (extra: Record<string, string> = {}): Record<string, string> => ({
    'QUEUE.md': queue([['1', 'p', 'active']]),
    'p/spec.md': spec([
      ['01', 'ready-for-agent'],
      ['02', 'ready-for-agent'],
    ]),
    'p/issues/01-ticket.md': ticket('**Status:** ready-for-agent'),
    'p/issues/02-ticket.md': ticket('**Status:** ready-for-agent'),
    ...extra,
  });

  it('fixes a mismatch whose merge is recorded in RUNS.md, and not one a date only happens to number', () => {
    const files: Record<string, string> = {
      'QUEUE.md': queue([['1', 'p', 'active']]),
      'p/spec.md': spec([
        ['01', 'ready-for-agent'],
        ['04', 'ready-for-agent'],
        ['11', 'ready-for-agent'],
      ]),
      'p/issues/01-ticket.md': ticket('**Status:** ready-for-agent'),
      'p/issues/04-ticket.md': ticket('**Status:** done'),
      'p/issues/11-ticket.md': ticket('**Status:** done'),
      'p/RUNS.md': ['# Runs', '', '## 2026-11-21: ticket 04', '', '- **Outcome:** merged.', ''].join('\n'),
    };
    const result = planNext({ files, now: SEVEN_THIRTY_ET });
    expect(result.files['p/spec.md']).toContain('| 04 | [Ticket 04](issues/04-ticket.md) | None | done |');
    expect(result.files['p/spec.md']).toContain('| 11 | [Ticket 11](issues/11-ticket.md) | None | ready-for-agent |');
    expect(result.skips.map((s) => `${s.ticket} ${s.kind}`)).toEqual(['04 fixed', '11 status-mismatch']);

    const notMerged = planNext({
      files: {
        ...files,
        'p/RUNS.md': ['# Runs', '', '## 2026-11-21: ticket 04', '', '- **Outcome:** not merged.', ''].join('\n'),
      },
      now: SEVEN_THIRTY_ET,
    });
    expect(notMerged.files['p/spec.md']).toContain('| 04 | [Ticket 04](issues/04-ticket.md) | None | ready-for-agent |');
  });

  it('lists a fresh review-on-builder-model line and still picks that ticket; an old one is left out', () => {
    const runs = [
      '# Runs',
      '',
      '## 2026-11-22: ticket 01',
      '',
      '- **Models:** builder opus; reviews opus.',
      '',
    ].join('\n');
    const files = { ...onePlan(), 'p/RUNS.md': runs };
    const finding = checkPlans(files).find((f) => f.kind === 'review-on-builder-model');
    expect(finding).toBeDefined();

    const fresh = planNext({ files, baselineFindings: [], now: SEVEN_THIRTY_ET });
    expect(fresh.pick).toEqual({ plan: 'p', ticket: '01', file: '01-ticket.md' });
    expect(fresh.skips.map((s) => s.kind)).toEqual(['review-on-builder-model']);

    const old = planNext({ files, baselineFindings: checkPlans(files), now: SEVEN_THIRTY_ET });
    expect(old.pick).toEqual({ plan: 'p', ticket: '01', file: '01-ticket.md' });
    expect(old.skips).toEqual([]);
  });

  it('picks the next ready ticket when the earlier one is blocked or the plan is paused', () => {
    const files: Record<string, string> = {
      'QUEUE.md': queue([
        ['1', 'paused', 'paused'],
        ['2', 'p', 'active'],
      ]),
      'paused/spec.md': spec([['01', 'ready-for-agent']]),
      'paused/issues/01-ticket.md': ticket('**Status:** ready-for-agent'),
      'p/spec.md': spec([
        ['01', 'ready-for-agent'],
        ['02', 'ready-for-agent'],
      ]),
      'p/issues/01-ticket.md': ticket('**Status:** ready-for-agent', '', '**Where:** routine', '**Blocked by:** 02.'),
      'p/issues/02-ticket.md': ticket('**Status:** ready-for-agent'),
    };
    expect(planNext({ files, now: SEVEN_THIRTY_ET }).pick).toEqual({ plan: 'p', ticket: '02', file: '02-ticket.md' });

    const unblocked = planNext({
      files: {
        ...files,
        'p/issues/02-ticket.md': ticket('**Status:** done'),
        'p/spec.md': spec([
          ['01', 'ready-for-agent'],
          ['02', 'done'],
        ]),
      },
      now: SEVEN_THIRTY_ET,
    });
    expect(unblocked.pick).toEqual({ plan: 'p', ticket: '01', file: '01-ticket.md' });
  });

  it('reads a cross-plan blocker as that plan, and a None line or a date as no blocker', () => {
    const files: Record<string, string> = {
      'QUEUE.md': queue([['1', 'p', 'active']]),
      'p/spec.md': spec([
        ['01', 'ready-for-agent'],
        ['02', 'ready-for-agent'],
        ['07', 'done'],
      ]),
      'p/issues/01-ticket.md': ticket(
        '**Status:** ready-for-agent',
        '',
        '**Where:** routine',
        '**Blocked by:** billing-review 16 and 17.',
      ),
      'p/issues/02-ticket.md': ticket(
        '**Status:** ready-for-agent',
        '',
        '**Where:** routine',
        '**Blocked by:** [search 01](../../search/issues/01-door.md) (was 01, folded there 2026-11-25), 07.',
      ),
      'p/issues/07-ticket.md': ticket('**Status:** done'),
      'billing-review/issues/16-ticket.md': ticket('**Status:** ready-for-agent'),
      'billing-review/issues/17-ticket.md': ticket('**Status:** done'),
      'search/issues/01-door.md': ticket('**Status:** done'),
    };
    expect(planNext({ files, now: SEVEN_THIRTY_ET }).pick).toEqual({ plan: 'p', ticket: '02', file: '02-ticket.md' });

    const none = planNext({
      files: {
        ...files,
        'p/issues/01-ticket.md': ticket(
          '**Status:** ready-for-agent',
          '',
          '**Where:** routine',
          '**Blocked by:** None (01–06 are done).',
        ),
      },
      now: SEVEN_THIRTY_ET,
    });
    expect(none.pick).toEqual({ plan: 'p', ticket: '01', file: '01-ticket.md' });

    const oneWord = planNext({
      files: {
        'QUEUE.md': queue([['1', 'a', 'active']]),
        'a/spec.md': spec([
          ['01', 'done'],
          ['02', 'ready-for-agent'],
        ]),
        'a/issues/01-ticket.md': ticket('**Status:** done'),
        'a/issues/02-ticket.md': ticket(
          '**Status:** ready-for-agent',
          '',
          '**Where:** routine',
          '**Blocked by:** deepening 01 (`parseQuery`; 2026-11-15).',
        ),
        'deepening/issues/01-ticket.md': ticket('**Status:** ready-for-agent'),
      },
      now: SEVEN_THIRTY_ET,
    });
    expect(oneWord.pick).toBeNull();

    const shortName = planNext({
      files: {
        'QUEUE.md': queue([['1', 'a', 'active']]),
        'a/spec.md': spec([
          ['02', 'ready-for-agent'],
          ['17', 'done'],
        ]),
        'a/issues/02-ticket.md': ticket(
          '**Status:** ready-for-agent',
          '',
          '**Where:** routine',
          '**Blocked by:** reports 17.',
        ),
        'a/issues/17-ticket.md': ticket('**Status:** done'),
        'reports-2026-11-07/issues/17-ticket.md': ticket('**Status:** ready-for-agent'),
      },
      now: SEVEN_THIRTY_ET,
    });
    expect(shortName.pick).toBeNull();
  });

  it('does not treat a loose Outcome line or a bare fix number as a merged ticket, and keeps CRLF and escaped pipes', () => {
    const loose: Record<string, string> = {
      'QUEUE.md': queue([['1', 'p', 'active']]),
      'p/spec.md': spec([
        ['01', 'ready-for-agent'],
        ['04', 'ready-for-agent'],
        ['25', 'ready-for-agent'],
      ]),
      'p/issues/01-ticket.md': ticket('**Status:** ready-for-agent'),
      'p/issues/04-ticket.md': ticket('**Status:** done'),
      'p/issues/25-ticket.md': ticket('**Status:** done'),
      'p/RUNS.md': [
        '# Runs',
        '',
        '## 2026-11-21: ticket 04',
        '',
        '- **Outcome:** merged the docs, ticket left open.',
        '',
        '## 2026-11-21: fix 25',
        '',
        '- **Outcome:** merged.',
        '',
      ].join('\n'),
    };
    const result = planNext({ files: loose, now: SEVEN_THIRTY_ET });
    expect(result.files['p/spec.md']).toContain('| 04 | [Ticket 04](issues/04-ticket.md) | None | ready-for-agent |');
    expect(result.files['p/spec.md']).toContain('| 25 | [Ticket 25](issues/25-ticket.md) | None | ready-for-agent |');

    const crlf = ['| # | Ticket | Blocked by | Status |', '|---|---|---|---|', '| 04 | [Ticket 04](issues/04-ticket.md) | a \\| b | ready-for-agent |', ''].join('\r\n');
    const fixed = planNext({
      files: {
        'QUEUE.md': queue([['1', 'p', 'active']]),
        'p/spec.md': crlf,
        'p/issues/04-ticket.md': ticket('**Status:** done (2026-11-21, on branch p-04)'),
      },
      merged: ['p/04'],
      now: SEVEN_THIRTY_ET,
    }).files['p/spec.md'];
    expect(fixed).toContain('\r\n');
    expect(fixed).toContain('| 04 | [Ticket 04](issues/04-ticket.md) | a \\| b | done |');
  });

  it('skips every local Where form as local, with or without a machine name, and picks only routine', () => {
    const files: Record<string, string> = {
      'QUEUE.md': queue([['1', 'p', 'active']]),
      'p/spec.md': spec([
        ['01', 'ready-for-agent'],
        ['02', 'ready-for-agent'],
        ['03', 'ready-for-agent'],
      ]),
      'p/issues/01-ticket.md': ticket('**Status:** ready-for-agent', '', '**Where:** local'),
      'p/issues/02-ticket.md': ticket('**Status:** ready-for-agent', '', '**Where:** local (my box). Needs the GPU.'),
      'p/issues/03-ticket.md': ticket('**Status:** ready-for-agent'),
    };
    const result = planNext({ files, now: SEVEN_THIRTY_ET });
    expect(result.skips.map((x) => `${x.ticket} ${x.kind} ${x.message}`)).toEqual([
      '01 local Where is local',
      '02 local Where is local (my box)',
    ]);
    expect(result.pick).toEqual({ plan: 'p', ticket: '03', file: '03-ticket.md' });
  });
});
