import { describe, it, expect } from './_jest.mjs';
import { checkPlans, isLocalWhere, modelTokensIn, splitByBaseline, ticketWhere, type Finding } from '../plan-check.ts';

/** A spec with a ticket table, one row per [number, status]. */
const spec = (rows: [string, string][], header = '| # | Ticket | Blocked by | Status |') =>
  [
    'Status: ready-for-agent',
    '',
    '# A plan',
    '',
    header,
    '|---|---|---|---|',
    ...rows.map(([n, status]) => `| ${n} | [Ticket ${n}](issues/${n}-ticket.md) | None | ${status} |`),
    '',
    '## Problem Statement',
  ].join('\n');

/**
 * A ticket file whose status line is `statusLine` (either style), with `body` below it. It carries a `**Where:**` line,
 * `routine` unless `where` says otherwise, and a `**Removes:**` line, `Nothing` unless `removes` says
 * otherwise. `null` leaves that line out.
 */
const ticket = (
  statusLine: string,
  body = '',
  where: string | null = '**Where:** routine',
  removes: string | null = '**Removes:** Nothing',
) =>
  [
    '# A ticket',
    '',
    'Parent spec: [../spec.md](../spec.md)',
    '',
    '**Blocked by:** None.',
    '',
    '**Stops at:** None.',
    '',
    ...(where === null ? [] : [where, '']),
    ...(removes === null ? [] : [removes, '']),
    statusLine,
    '',
    body,
    '',
    '## Comments',
    '',
  ].join('\n');

const kinds = (findings: Finding[]) => findings.map((f) => [f.plan, f.ticket, f.kind]);

describe('the plan check', () => {
  it('passes a plan whose tickets and table agree', () => {
    expect(
      checkPlans({
        'p/spec.md': spec([['01', 'done'], ['02', 'ready-for-agent']]),
        'p/issues/01-ticket.md': ticket('**Status:** done'),
        'p/issues/02-ticket.md': ticket('**Status:** ready-for-agent'),
      }),
    ).toEqual([]);
  });

  describe('status lines', () => {
    it('reads both styles, `Status: x` and `**Status:** x`', () => {
      expect(
        checkPlans({
          'p/spec.md': spec([['01', 'needs-info'], ['02', 'needs-info']]),
          'p/issues/01-ticket.md': ticket('Status: needs-info'),
          'p/issues/02-ticket.md': ticket('**Status:** needs-info'),
        }),
      ).toEqual([]);
    });

    it('compares the status word only: `done (2026-11-17, on branch …)` matches `done`, in the ticket or the table', () => {
      expect(
        checkPlans({
          'p/spec.md': spec([['01', 'done'], ['02', 'done (2026-11-17, merged into main)']]),
          'p/issues/01-ticket.md': ticket('**Status:** done (2026-11-17, on branch p-01, not merged)'),
          'p/issues/02-ticket.md': ticket('**Status:** done'),
        }),
      ).toEqual([]);
    });

    it('accepts a wayfinder plan (`open` / `claimed` / `resolved`)', () => {
      expect(
        checkPlans({
          'w/spec.md': spec([['01', 'resolved'], ['02', 'open'], ['03', 'claimed']]),
          'w/issues/01-ticket.md': ticket('Status: resolved'),
          'w/issues/02-ticket.md': ticket('Status: open'),
          'w/issues/03-ticket.md': ticket('Status: claimed'),
        }),
      ).toEqual([]);
    });

    it('reads the first status line only, not a later line that mentions a status', () => {
      expect(
        checkPlans({
          'p/spec.md': spec([['01', 'ready-for-agent']]),
          'p/issues/01-ticket.md': ticket('**Status:** ready-for-agent', 'Status: needs-info is set when the user must answer.'),
        }),
      ).toEqual([]);
    });
  });

  describe('finding kinds', () => {
    it('status-mismatch: table needs-triage, ticket ready-for-agent', () => {
      const findings = checkPlans({
        'billing-2026-11-07/spec.md': spec([['13', 'done'], ['14', 'needs-triage']]),
        'billing-2026-11-07/issues/13-ticket.md': ticket('**Status:** done (2026-11-17, on branch billing-13)'),
        'billing-2026-11-07/issues/14-ticket.md': ticket('**Status:** ready-for-agent'),
      });
      expect(kinds(findings)).toEqual([['billing-2026-11-07', '14', 'status-mismatch']]);
      expect(findings[0].message).toMatch(/ready-for-agent/);
      expect(findings[0].message).toMatch(/needs-triage/);
    });

    it('missing-row: a ticket file with no row in its spec’s table', () => {
      expect(
        kinds(
          checkPlans({
            'p/spec.md': spec([['01', 'done']]),
            'p/issues/01-ticket.md': ticket('**Status:** done'),
            'p/issues/02-ticket.md': ticket('**Status:** ready-for-agent'),
          }),
        ),
      ).toEqual([['p', '02', 'missing-row']]);
    });

    it('no missing-row for a wayfinder child (a `Type:` line) beside a build table', () => {
      expect(
        checkPlans({
          'p/spec.md': spec([['09', 'ready-for-agent']]),
          'p/issues/01-question.md': '# A question\n\nType: research\nStatus: resolved\n',
          'p/issues/02-question.md': '# A question\n\nType: grilling\n**Status:** open\n',
          'p/issues/09-ticket.md': ticket('**Status:** ready-for-agent'),
        }),
      ).toEqual([]);
    });

    it('still compares a wayfinder child that has a row', () => {
      expect(
        kinds(
          checkPlans({
            'p/spec.md': spec([['01', 'open']]),
            'p/issues/01-ticket.md': '# A question\n\nType: research\nStatus: resolved\n',
          }),
        ),
      ).toEqual([['p', '01', 'status-mismatch']]);
    });

    it('missing-ticket: a row whose ticket file is missing', () => {
      expect(
        kinds(
          checkPlans({
            'p/spec.md': spec([['01', 'done'], ['02', 'ready-for-agent']]),
            'p/issues/01-ticket.md': ticket('**Status:** done'),
          }),
        ),
      ).toEqual([['p', '02', 'missing-ticket']]);
    });

    it('unknown-status: a status word that isn’t a known one, in the ticket or the table, instead of a mismatch', () => {
      expect(
        kinds(
          checkPlans({
            'p/spec.md': spec([['01', 'ready-for-agnet'], ['02', 'ready-for-agent'], ['03', 'done']]),
            'p/issues/01-ticket.md': ticket('**Status:** ready-for-agent'),
            'p/issues/02-ticket.md': ticket('**Status:** redy'),
            'p/issues/03-ticket.md': ticket('No status line here.'),
          }),
        ),
      ).toEqual([
        ['p', '01', 'unknown-status'],
        ['p', '02', 'unknown-status'],
        ['p', '03', 'unknown-status'],
      ]);
    });

    it('open-question-not-needs-info: ready-for-agent with the question under Comments', () => {
      const findings = checkPlans({
        'search/spec.md': spec([['01', 'done'], ['02', 'ready-for-agent']]),
        'search/issues/01-ticket.md': ticket('**Status:** done (2026-11-18, on branch program-review-01)'),
        'search/issues/02-ticket.md': ticket('**Status:** ready-for-agent').replace(
          '## Comments\n',
          '## Comments\n\n- Open question (user): (2026-11-18, from building 01) `parseQuery` takes a flag with a default. Should the default move to the config? Recommended: yes.\n',
        ),
      });
      expect(kinds(findings)).toEqual([['search', '02', 'open-question-not-needs-info']]);
    });

    it('reports every finding, across plans, in a stable order', () => {
      expect(
        kinds(
          checkPlans({
            'b/spec.md': spec([['01', 'done']]),
            'b/issues/01-ticket.md': ticket('**Status:** needs-info'),
            'a/spec.md': spec([['01', 'ready-for-agent'], ['03', 'done']]),
            'a/issues/01-ticket.md': ticket('**Status:** ready-for-agent', 'Open question (user): which one?'),
            'a/issues/02-ticket.md': ticket('**Status:** done'),
          }),
        ),
      ).toEqual([
        ['a', '01', 'open-question-not-needs-info'],
        ['a', '02', 'missing-row'],
        ['a', '03', 'missing-ticket'],
        ['b', '01', 'status-mismatch'],
      ]);
    });
  });

  describe('the open question line', () => {
    const readyWith = (body: string) =>
      checkPlans({
        'p/spec.md': spec([['01', 'ready-for-agent']]),
        'p/issues/01-ticket.md': ticket('**Status:** ready-for-agent', body),
      });

    it.each([
      ['plain', 'Open question (user): which one?'],
      ['a list item', '- Open question (user): which one?'],
      ['a numbered item', '2. Open question (user): which one?'],
      ['bold', '**Open question (user):** which one?'],
      ['a bold list item', '- **Open question (user):** which one?'],
      ['indented', '  - Open question (user): which one?'],
    ])('counts at the start of a line (%s)', (_, line) => {
      expect(kinds(readyWith(line))).toEqual([['p', '01', 'open-question-not-needs-info']]);
    });

    it.each([
      ['the answered form', 'Answered (user, 2026-11-18): yes, as recommended.'],
      ['the answered form, bold in a list', '- **Answered (user, 2026-11-18):** yes.'],
      ['another wording', '**Open question (blocks done):** does the card stay?'],
      ['mid-line prose (RUNS.md style)', 'Left an Open question (user): line in the ticket’s Comments.'],
      ['prose about the convention', 'Open question in the ticket’s Comments.'],
    ])('does not count %s', (_, line) => {
      expect(readyWith(line)).toEqual([]);
    });

    it('does not flag a ticket that is already needs-info', () => {
      expect(
        checkPlans({
          'p/spec.md': spec([['01', 'needs-info']]),
          'p/issues/01-ticket.md': ticket('**Status:** needs-info', 'Open question (user): which one?'),
        }),
      ).toEqual([]);
    });
  });

  // The line is the user's to answer, so any status but needs-info means the question isn't parked.
  describe('open-question-not-needs-info: an open question line on any status but needs-info ', () => {
    const withQuestion = (statusText: string, row = statusText) =>
      checkPlans({
        'p/spec.md': spec([['01', row]]),
        'p/issues/01-ticket.md': ticket(`**Status:** ${statusText}`).replace(
          '## Comments\n',
          '## Comments\n\n- Open question (user): which one?\n',
        ),
      });

    it.each(['needs-triage', 'ready-for-agent', 'ready-for-human', 'wontfix', 'done (2026-11-20, on branch x, not merged)', 'open'])(
      'flags %s',
      (status) => {
        expect(kinds(withQuestion(status))).toEqual([['p', '01', 'open-question-not-needs-info']]);
      },
    );

    it('does not flag needs-info', () => {
      expect(withQuestion('needs-info')).toEqual([]);
    });

    it('passes a done ticket whose question was closed out as `Answered (user, ...)`', () => {
      expect(
        checkPlans({
          'p/spec.md': spec([['01', 'done']]),
          'p/issues/01-ticket.md': ticket('**Status:** done', '- Answered (user, 2026-11-21): yes, as recommended.'),
        }),
      ).toEqual([]);
    });

    it('flags an unknown status word (plus unknown-status from the table)', () => {
      const findings = withQuestion('redy', 'ready-for-agent');
      expect(kinds(findings)).toEqual([
        ['p', '01', 'open-question-not-needs-info'],
        ['p', '01', 'unknown-status'],
      ]);
      expect(findings[0].message).toMatch(/is redy but has an "Open question \(user\):" line/);
    });

    it('flags a ticket with no Status line, plus unknown-status when it has a table row', () => {
      const body = 'Open question (user): which one?';
      const flat = checkPlans({ 'p/issues/01-ticket.md': ticket('No status line here.', body) });
      expect(kinds(flat)).toEqual([['p', '01', 'open-question-not-needs-info']]);
      expect(flat[0].message).toMatch(/^issues\/01-ticket\.md has no Status line but has an "Open question \(user\):" line/);
      expect(
        kinds(checkPlans({ 'p/spec.md': spec([['01', 'ready-for-agent']]), 'p/issues/01-ticket.md': ticket('No status line here.', body) })),
      ).toEqual([
        ['p', '01', 'open-question-not-needs-info'],
        ['p', '01', 'unknown-status'],
      ]);
    });

    it('names the fix: Answered (user, ...) for a done ticket, needs-info for an open one', () => {
      const [done] = withQuestion('done (2026-11-20, on branch x, not merged)');
      expect(done.message).toBe(
        'issues/01-ticket.md is done but still has an "Open question (user):" line; rewrite it as "Answered (user, YYYY-MM-DD): ..." with the user\'s answer, or, if it is still open, set the ticket to needs-info',
      );
      const [triage] = withQuestion('needs-triage');
      expect(triage.message).toBe(
        'issues/01-ticket.md is needs-triage but has an "Open question (user):" line; set it to needs-info, or, if the user has answered, rewrite the line as "Answered (user, YYYY-MM-DD): ..."',
      );
    });

    it('a needs-triage ticket filed with an open question is flagged', () => {
      const findings = checkPlans({
        'search/spec.md': spec([['23', 'needs-triage']]),
        'search/issues/23-ticket.md': ticket('**Status:** needs-triage').replace(
          '## Comments\n',
          '## Comments\n\n- Open question (user): (2026-11-21) should a rename keep the old alias? Recommended: yes.\n',
        ),
      });
      expect(kinds(findings)).toEqual([['search', '23', 'open-question-not-needs-info']]);
      expect(findings[0].message).toMatch(/needs-info/);
    });
  });

  describe('the Where line', () => {
    const one = (statusLine: string, where: string | null, extra: Record<string, string> = {}) =>
      checkPlans({
        'p/spec.md': spec([['01', statusWord(statusLine)]]),
        'p/issues/01-ticket.md': ticket(statusLine, '', where),
        ...extra,
      });
    const statusWord = (line: string) => line.replace(/^\**Status:\**\s*/, '');

    it.each([
      ['local', '**Where:** local'],
      ['local with a machine name', '**Where:** local (workstation)'],
      ['local with another machine name', '**Where:** local (Mac mini)'],
      ['routine', '**Where:** routine'],
      ['the plain style', 'Where: routine'],
      ['a trailing period', '**Where:** routine.'],
      ['a reason after a period', '**Where:** local (workstation). It needs the real device to verify.'],
      ['a reason after a colon', '**Where:** local (workstation): runtime checks run only there.'],
    ])('passes a valid value (%s)', (_, line) => {
      expect(one('**Status:** ready-for-agent', line)).toEqual([]);
    });

    it.each([['ready-for-agent'], ['needs-triage'], ['needs-info'], ['ready-for-human']])(
      'missing-where: an open ticket (%s) with no Where line',
      (status) => {
        const findings = one(`**Status:** ${status}`, null);
        expect(kinds(findings)).toEqual([['p', '01', 'missing-where']]);
        expect(findings[0].message).toMatch(/"routine", "local", "local \(<name>\)"/);
      },
    );

    it.each([['done'], ['done (2026-11-27, merged)'], ['wontfix'], ['resolved']])(
      'does not ask a closed ticket (%s) for a Where line',
      (status) => {
        expect(one(`**Status:** ${status}`, null)).toEqual([]);
      },
    );

    it('does not ask a wayfinder child (a `Type:` line) for a Where line', () => {
      expect(checkPlans({ 'w/issues/02-question.md': '# A question\n\nType: grilling\n**Status:** open\n' })).toEqual([]);
    });

    it('checks tickets of a plan without a ticket table too', () => {
      expect(kinds(checkPlans({ 'flat/issues/01-ticket.md': ticket('**Status:** ready-for-agent', '', null) }))).toEqual([
        ['flat', '01', 'missing-where'],
      ]);
    });

    it.each([
      ['empty parentheses', '**Where:** local ()'],
      ['nested parentheses', '**Where:** local (a (b))'],
      ['a name with no `local`', '**Where:** (workstation)'],
      ['two values', '**Where:** local (workstation) or routine'],
      ['a typo', '**Where:** rotuine'],
      ['empty', '**Where:**'],
      ['a reason with no separator', '**Where:** routine but only after 30'],
    ])('unknown-where: %s', (_, line) => {
      const findings = one('**Status:** ready-for-agent', line);
      expect(kinds(findings)).toEqual([['p', '01', 'unknown-where']]);
      expect(findings[0].message).toContain(line.replace('**Where:**', '').trim() || '""');
    });

    it('unknown-where on a closed ticket too: a Where line, when there, always holds a valid value', () => {
      expect(kinds(one('**Status:** done', '**Where:** cloud'))).toEqual([['p', '01', 'unknown-where']]);
    });

    it('reads the first Where line only, not a later line in the Comments', () => {
      expect(
        checkPlans({
          'p/spec.md': spec([['01', 'ready-for-agent']]),
          'p/issues/01-ticket.md': ticket('**Status:** ready-for-agent', 'Where: wherever the user is.'),
        }),
      ).toEqual([]);
    });

    describe('ticketWhere and isLocalWhere', () => {
      it.each([
        ['**Where:** local (workstation). Needs Java.', 'local (workstation)'],
        ['Where: local (laptop)', 'local (laptop)'],
        ['**Where:** local', 'local'],
        ['**Where:** routine', 'routine'],
      ])('reads %s as %s', (line, value) => {
        expect(ticketWhere(ticket('**Status:** ready-for-agent', '', line))).toBe(value);
      });

      it('is undefined when the line is missing or its value is unknown', () => {
        expect(ticketWhere(ticket('**Status:** ready-for-agent', '', null))).toBeUndefined();
        expect(ticketWhere(ticket('**Status:** ready-for-agent', '', '**Where:** cloud'))).toBeUndefined();
      });

      it('isLocalWhere is true for local forms only', () => {
        expect(isLocalWhere('local')).toBe(true);
        expect(isLocalWhere('local (workstation)')).toBe(true);
        expect(isLocalWhere('routine')).toBe(false);
        expect(isLocalWhere(undefined)).toBe(false);
      });
    });
  });

  describe('the Removes line', () => {
    const one = (statusLine: string, removes: string | null) =>
      checkPlans({
        'p/spec.md': spec([['01', statusWord(statusLine)]]),
        'p/issues/01-ticket.md': ticket(statusLine, '', '**Where:** routine', removes),
      });
    const statusWord = (line: string) => line.replace(/^\**Status:\**\s*/, '');

    it('missing-removes: an open ticket with no Removes line', () => {
      const findings = one('**Status:** ready-for-agent', null);
      expect(kinds(findings)).toEqual([['p', '01', 'missing-removes']]);
      expect(findings[0].message).toMatch(/Removes/);
    });

    it.each([['**Removes:** Nothing'], ['Removes: the old bar']])('accepts a Removes line (%s)', (line) => {
      expect(one('**Status:** ready-for-agent', line)).toEqual([]);
    });

    it.each([['done'], ['done (2026-11-27, merged)'], ['wontfix'], ['resolved']])(
      'does not ask a closed ticket (%s) for a Removes line',
      (status) => {
        expect(one(`**Status:** ${status}`, null)).toEqual([]);
      },
    );

    it('does not ask a wayfinder child (a `Type:` line) for a Removes line', () => {
      expect(checkPlans({ 'w/issues/02-question.md': '# A question\n\nType: grilling\n**Status:** open\n' })).toEqual([]);
    });
  });

  describe('plans without a ticket table', () => {
    it('ignores a flat spec and checks its tickets only for open question lines', () => {
      expect(
        kinds(
          checkPlans({
            'flat/spec.md': '# A flat spec\n\nStatus: ready-for-agent\n\nNo table here.\n',
            'flat/issues/01-ticket.md': ticket('**Status:** ready-for-agent'),
            'flat/issues/02-ticket.md': ticket('**Status:** whatever'),
            'flat/issues/03-ticket.md': ticket('**Status:** ready-for-agent', 'Open question (user): which one?'),
          }),
        ),
      ).toEqual([['flat', '03', 'open-question-not-needs-info']]);
    });

    it('ignores a table without a `#` and a `Status` column (a wayfinder map’s slices)', () => {
      expect(
        checkPlans({
          'map/spec.md': '| Slice | What | After | Removes |\n|---|---|---|---|\n| S1 | [One turn](issues/09-one-turn.md) | None | Nothing |\n',
          'map/issues/09-one-turn.md': ticket('**Status:** ready-for-agent'),
        }),
      ).toEqual([]);
    });

    it('checks the tickets of a plan with no spec at all for open question lines', () => {
      expect(
        kinds(
          checkPlans({
            'solo/issues/01-ticket.md': ticket('**Status:** ready-for-agent', '- Open question (user): which one?'),
          }),
        ),
      ).toEqual([['solo', '01', 'open-question-not-needs-info']]);
    });
  });

  it('ignores files that are not a spec or a ticket', () => {
    expect(
      checkPlans({
        'QUEUE.md': 'Open question (user): not a ticket',
        'notes.md': '| # | Status |\n|---|---|\n| 01 | bogus |\n',
        'p/RUNS.md': 'Open question (user): not a ticket',
        'p/HANDOFF.md': '| # | Ticket | Status |\n|---|---|---|\n| 09 | [x](issues/09-x.md) | bogus |\n',
        'p/research/01-notes.md': '**Status:** ready-for-agent\n\nOpen question (user): not a ticket',
      }),
    ).toEqual([]);
  });

  describe('queue-row-number (QUEUE.md Notes, INBOX.md and HANDOFFs)', () => {
    const queue = (rows: [string, string, string, string, string][]) =>
      [
        '# Build queue',
        '',
        '| # | Plan | Handoff | State | Notes |',
        '|---|---|---|---|---|',
        ...rows.map(([n, plan, handoff, state, notes]) => `| ${n} | ${plan} | ${handoff} | ${state} | ${notes} |`),
      ].join('\n');

    it('flags a `row 3` reference in QUEUE.md Notes and passes a plan name', () => {
      const findings = checkPlans({
        'QUEUE.md': queue([
          ['1', 'Billing fixes', '[billing/HANDOFF.md](billing/HANDOFF.md)', 'active', 'Builds after search.'],
          ['2', 'Search rewrite', '[search/HANDOFF.md](search/HANDOFF.md)', 'active', '09 is buildable once the queue reaches row 3.'],
        ]),
      });
      expect(kinds(findings)).toEqual([['QUEUE.md', 'search', 'queue-row-number']]);
      expect(findings[0].message).toMatch(/row 3/);
    });

    it('passes QUEUE.md Notes that mention "row" without a number or refer to plans by name', () => {
      expect(
        checkPlans({
          'QUEUE.md': queue([
            ['1', 'Search', '[search/HANDOFF.md](search/HANDOFF.md)', 'active', 'Set the table row to done; queued behind billing-2.'],
          ]),
        }),
      ).toEqual([]);
    });

    it('flags `QUEUE row N` references in findings/INBOX.md and ignores UI rows', () => {
      const findings = checkPlans({
        'findings/INBOX.md': [
          '- standing plan [billing](../billing/spec.md) (QUEUE row 3)',
          '| 2026-11-20 | Editor | Dragging row 3 above row 1 jumps. | - | bug | - |',
          'Status: specced → [reports](../reports/spec.md) (QUEUE row 5).',
        ].join('\n'),
      });
      expect(kinds(findings)).toEqual([
        ['findings/INBOX.md', 'L1', 'queue-row-number'],
        ['findings/INBOX.md', 'L3', 'queue-row-number'],
      ]);
      expect(findings[0].message).toMatch(/QUEUE row 3/);
      expect(findings[1].message).toMatch(/QUEUE row 5/);
    });

    it('flags `QUEUE row N` references in a plan HANDOFF.md and ignores `--row 1` or set rows', () => {
      const findings = checkPlans({
        'search/HANDOFF.md': [
          'Wait until the queue reaches row 16.',
          'Run dispatch with --row 1 for fallback.',
          'Row 2 of the set table stays fixed.',
          'See [QUEUE.md](../QUEUE.md) row 4.',
        ].join('\n'),
      });
      expect(kinds(findings)).toEqual([
        ['search/HANDOFF.md', 'L1', 'queue-row-number'],
        ['search/HANDOFF.md', 'L4', 'queue-row-number'],
      ]);
    });
  });

  // A QUEUE.md or HANDOFF.md note that points at a branch origin no longer has (as last fetched).
  describe('gone-branch (QUEUE.md and HANDOFFs)', () => {
    const origin = { originBranches: new Set(['main', 'billing-23', 'prototype/session-hide']) };

    it('flags a QUEUE note naming a branch origin no longer has', () => {
      const findings = checkPlans({ 'QUEUE.md': 'Intro.\n| 8 | Merge search 16 from `search-16@a0e18bd`. |\n' }, origin);
      expect(kinds(findings)).toEqual([['QUEUE.md', 'L2', 'gone-branch']]);
      expect(findings[0].message).toMatch(/search-16@a0e18bd/);
      expect(findings[0].message).toMatch(/\bsearch-16\b.*no longer/);
    });

    it('passes a note naming a branch origin has, or the trunk, or origin/HEAD', () => {
      expect(
        checkPlans(
          {
            'QUEUE.md': 'Continue it on `billing-23@1234abc`; merged into `origin/main`, `main@27b9e6b` and `origin/HEAD`.',
            'p/HANDOFF.md': 'The prototype: `origin/prototype/session-hide@1618733`.',
          },
          origin,
        ),
      ).toEqual([]);
    });

    it('reads `origin/<branch>` and `origin/<branch>@sha` in a HANDOFF, once per reference on a line', () => {
      const findings = checkPlans(
        { 'p/HANDOFF.md': 'Line one.\nSee `origin/browser-check` and `origin/browser-check`, and `origin/hide-01@abcdef0`.\n' },
        origin,
      );
      expect(kinds(findings)).toEqual([
        ['p/HANDOFF.md', 'L2', 'gone-branch'],
        ['p/HANDOFF.md', 'L2', 'gone-branch'],
      ]);
      expect(findings.map((f) => f.message).join('\n')).toMatch(/origin\/browser-check[\s\S]*origin\/hide-01@abcdef0/);
    });

    it('ignores code spans that are not a bare branch reference', () => {
      expect(
        checkPlans(
          {
            'p/HANDOFF.md': [
              '`git show origin/hide-NN:docs/plans/p/issues/NN-*.md`',
              '`react@18.3.1`, `user@example.com`, `issues/NN-*.md`, `./wf check`, `gone-branch`',
              'Not in a code span: origin/browser-check, gone@abcdef0.',
            ].join('\n'),
          },
          origin,
        ),
      ).toEqual([]);
    });

    it('does not check other plan files, and skips the check when the origin branches are not given', () => {
      const note = 'Merge `search-16@a0e18bd`.';
      expect(checkPlans({ 'findings/INBOX.md': note, 'p/RUNS.md': note, 'p/spec.md': note }, origin)).toEqual([]);
      expect(checkPlans({ 'QUEUE.md': note })).toEqual([]);
    });
  });
});

// A review never uses the builder's model. The plan check reads each RUNS.md entry's `Models:` line.
describe('review-on-builder-model (RUNS.md `Models:` lines)', () => {
  /** A RUNS.md with one entry per [heading, body lines]. */
  const runs = (...entries: [string, string[]][]) =>
    ['# Runs: a plan', '', ...entries.flatMap(([heading, body]) => [`## ${heading}`, ...body, ''])].join('\n');
  const entry = (models: string, heading = '2026-11-21 (Opus 5.5): ticket 16, waiting on the user'): [string, string[]] => [
    heading,
    ['- **Ticket:** 16.', '- **Outcome:** merged.', models, '- **Next:** 17.'],
  ];
  const check = (...entries: [string, string[]][]) => checkPlans({ 'p/RUNS.md': runs(...entries) });

  it('flags builder opus with reviews opus', () => {
    const findings = check(
      entry('- **Models:** coordinator claude-opus-5-5; builder opus (Agent `model`); spec and standards reviews opus (`claude -p --model opus`).'),
      entry('- **Models:** coordinator claude-opus-5-5; builder opus (Agent `model`); reviews opus (standards and spec).', '2026-11-21 (Opus 5.5): ticket 17 built, waiting on the user'),
    );
    expect(kinds(findings)).toEqual([
      ['p', '16', 'review-on-builder-model'],
      ['p', '17', 'review-on-builder-model'],
    ]);
    expect(findings[0].message).toMatch(/ticket 16/);
    expect(findings[0].message).toMatch(/opus/);
  });

  it('does not flag builder opus with standards haiku and spec sonnet', () => {
    expect(check(entry('- **Models:** coordinator claude-opus-5-5; builder opus (Agent `model`); standards haiku, spec sonnet.'))).toEqual([]);
  });

  it('does not flag a same-model line that also names an outside review', () => {
    expect(check(entry('- **Models:** builder opus; reviews opus (standards and spec); outside review grok-4.7-low in Cursor.'))).toEqual([]);
  });

  it('flags a review on the builder model even when the other review is on another provider', () => {
    expect(kinds(check(entry('- Models: coordinator opus; builder opus; standards opus; spec grok-4.7.')))).toEqual([
      ['p', '16', 'review-on-builder-model'],
    ]);
  });

  it('does not flag an entry with no `Models:` line', () => {
    expect(check(['2026-11-22: ticket 05 merged', ['- Built: something.', '- Review: both on opus.']])).toEqual([]);
  });

  it('reads plain and bold `Models:` lines, model ids, effort suffixes and "Claude Opus 5.5" as one model', () => {
    expect(
      kinds(
        check(
          entry('- Models: coordinator opus; builder opus; reviewers opus and opus.', '2026-11-22: ticket 01 merged'),
          entry('- **Models:** builder claude-opus-5-5-high (Task `model`); standards and spec both Claude Opus 5.5.', '2026-11-22: ticket 02 merged'),
          entry('- **Models:** builder gemini-4-neon-medium; standards + spec review gemini-4-neon-high.', '2026-11-22: ticket 03 merged'),
        ),
      ),
    ).toEqual([
      ['p', '01', 'review-on-builder-model'],
      ['p', '02', 'review-on-builder-model'],
      ['p', '03', 'review-on-builder-model'],
    ]);
  });

  it('does not take a coordinator, an audit, a check or a model named in brackets for a builder or a review', () => {
    expect(
      check(
        entry('- **Models:** coordinator opus; builder sonnet; standards haiku (raised from opus), spec gemini-4-hydrogen-low; audit sonnet; fix-round check sonnet.'),
        entry('- **Models:** the orchestrator and the build subagent ran on claude-opus-5-5. The standards review ran on claude-haiku-5-5 and the spec review on claude-sonnet-5-5.', '2026-11-22: ticket 07 merged'),
        entry('- Models: session fable-5-2 (builder and coordinator in one); reviewers haiku and sonnet.', '2026-11-22: ticket 08 merged'),
        entry('- Models: coordinator opus; no builder or reviewers ran.', '2026-11-22: ticket 09 waiting'),
      ),
    ).toEqual([]);
  });

  it('checks every entry, whatever its date', () => {
    expect(kinds(check(entry('- Models: coordinator opus; builder opus; reviewers opus and opus.', '2020-01-02 (afternoon, Opus 5.5): ticket 08 merged')))).toEqual([
      ['p', '08', 'review-on-builder-model'],
    ]);
  });

  it('reads openai-style slugs and codex as models', () => {
    expect(
      kinds(
        check(
          entry('- **Models:** builder gpt-5.6-sol-medium; reviews gpt-5.6-sol-high.', '2026-11-22: ticket 31 merged'),
          entry('- **Models:** builder o3; standards o3-mini is not it, spec o3.', '2026-11-22: ticket 32 merged'),
          entry('- **Models:** builder codex-max; reviews codex-max.', '2026-11-22: ticket 33 merged'),
          entry('- **Models:** builder codex-max; reviews opus.', '2026-11-22: ticket 34 merged'),
        ),
      ),
    ).toEqual([
      ['p', '31', 'review-on-builder-model'],
      ['p', '32', 'review-on-builder-model'],
      ['p', '33', 'review-on-builder-model'],
    ]);
  });

  it('modelTokensIn lists every model a text names, as written', () => {
    expect(modelTokensIn('Use Opus here, gpt-5.6-sol-medium there, o3 and codex-max, started in codex; nothing else, not a model, nor "no".')).toEqual([
      'Opus',
      'gpt-5.6-sol-medium',
      'o3',
      'codex-max',
    ]);
    expect(modelTokensIn('A card with no model named.')).toEqual([]);
  });

  it('names the entry by its date when the heading names no ticket', () => {
    expect(kinds(check(entry('- Models: builder opus; reviews opus.', '2026-11-25 (local session): plan unpaused')))).toEqual([
      ['p', '2026-11-25', 'review-on-builder-model'],
    ]);
  });

  it('reads `fix NN` headings as the ticket', () => {
    expect(kinds(check(entry('- Models: builder opus; reviews opus.', '2026-11-22 (scheduled routine): fix 25, merged')))).toEqual([
      ['p', '25', 'review-on-builder-model'],
    ]);
  });

  it('a finding already in the RUNS.md on the trunk is old; a new same-model entry is new', () => {
    const old16 = entry('- **Models:** builder opus; reviews opus.');
    const base = { 'p/RUNS.md': runs(old16) };
    const branch = { 'p/RUNS.md': runs(old16, entry('- **Models:** builder opus; reviews opus.', '2026-12-03: ticket 18 merged')) };
    const { fresh, old } = splitByBaseline(checkPlans(branch), checkPlans(base));
    expect(kinds(old)).toEqual([['p', '16', 'review-on-builder-model']]);
    expect(kinds(fresh)).toEqual([['p', '18', 'review-on-builder-model']]);
  });

  it('keeps the old finding old when a new entry is added above it', () => {
    const old16 = entry('- **Models:** builder opus; reviews opus.');
    const fine = entry('- **Models:** builder opus; standards haiku, spec sonnet.', '2026-12-03: ticket 18 merged');
    const { fresh, old } = splitByBaseline(checkPlans({ 'p/RUNS.md': runs(fine, old16) }), checkPlans({ 'p/RUNS.md': runs(old16) }));
    expect(fresh).toEqual([]);
    expect(kinds(old)).toEqual([['p', '16', 'review-on-builder-model']]);
  });
});

// `check` and `push` fail only on findings that are new against the trunk; findings already there are printed as
// "already on <ref>" and do not fail.
describe('findings against a baseline (the trunk)', () => {
  const trunk = {
    'p/spec.md': spec([['01', 'done'], ['02', 'needs-triage']]),
    'p/issues/01-ticket.md': ticket('**Status:** done'),
    'p/issues/02-ticket.md': ticket('**Status:** ready-for-agent'),
  };

  it('a finding already on the baseline is old, not new', () => {
    const { fresh, old } = splitByBaseline(checkPlans(trunk), checkPlans(trunk));
    expect(fresh).toEqual([]);
    expect(kinds(old)).toEqual([['p', '02', 'status-mismatch']]);
  });

  it('a finding the change adds is new; the old one stays old', () => {
    const branch = { ...trunk, 'p/issues/01-ticket.md': ticket('**Status:** ready-for-agent', 'Open question (user): which?') };
    const { fresh, old } = splitByBaseline(checkPlans(branch), checkPlans(trunk));
    expect(kinds(fresh)).toEqual([
      ['p', '01', 'open-question-not-needs-info'],
      ['p', '01', 'status-mismatch'],
    ]);
    expect(kinds(old)).toEqual([['p', '02', 'status-mismatch']]);
  });

  it('the same kind on the same ticket with a different message is new (the change moved the drift)', () => {
    const branch = { ...trunk, 'p/issues/02-ticket.md': ticket('**Status:** done') };
    const { fresh, old } = splitByBaseline(checkPlans(branch), checkPlans(trunk));
    expect(fresh.map((f) => f.message)).toEqual(['issues/02-ticket.md says done, spec.md\'s table says needs-triage']);
    expect(old).toEqual([]);
  });

  it('an open-question-not-needs-info finding in both trees is old, not new (the rename is safe for the baseline)', () => {
    const done16 = {
      ...trunk,
      'p/issues/01-ticket.md': ticket('**Status:** done', 'Open question (user): raise the minimum version to 12?'),
    };
    const { fresh, old } = splitByBaseline(checkPlans(done16), checkPlans(done16));
    expect(fresh).toEqual([]);
    expect(kinds(old)).toEqual([
      ['p', '01', 'open-question-not-needs-info'],
      ['p', '02', 'status-mismatch'],
    ]);
  });

  it('a finding the change fixes is gone from both lists', () => {
    const branch = { ...trunk, 'p/spec.md': spec([['01', 'done'], ['02', 'ready-for-agent']]) };
    expect(splitByBaseline(checkPlans(branch), checkPlans(trunk))).toEqual({ fresh: [], old: [] });
  });

  it('the same finding in another plan is new', () => {
    const renamed = Object.fromEntries(Object.entries(trunk).map(([path, text]) => [path.replace(/^p\//, 'q/'), text]));
    const { fresh } = splitByBaseline(checkPlans({ ...trunk, ...renamed }), checkPlans(trunk));
    expect(kinds(fresh)).toEqual([['q', '02', 'status-mismatch']]);
  });

  it('keeps a grandfathered queue-row-number finding old when lines are inserted above it', () => {
    const base = { 'findings/INBOX.md': 'Line 1\nSee billing (QUEUE row 3).\n' };
    const shifted = { 'findings/INBOX.md': 'Inserted\nLine 1\nSee billing (QUEUE row 3).\n' };
    const { fresh, old } = splitByBaseline(checkPlans(shifted), checkPlans(base));
    expect(fresh).toEqual([]);
    expect(kinds(old)).toEqual([['findings/INBOX.md', 'L3', 'queue-row-number']]);
  });

  it('keeps a gone-branch finding already on the baseline old when lines are inserted above it', () => {
    const origin = { originBranches: new Set(['main']) };
    const base = { 'QUEUE.md': 'Merge `search-16@a0e18bd`.\n' };
    const shifted = { 'QUEUE.md': 'Inserted\nMerge `search-16@a0e18bd`.\nThen `origin/browser-check`.\n' };
    const { fresh, old } = splitByBaseline(checkPlans(shifted, origin), checkPlans(base, origin));
    expect(kinds(old)).toEqual([['QUEUE.md', 'L2', 'gone-branch']]);
    expect(kinds(fresh)).toEqual([['QUEUE.md', 'L3', 'gone-branch']]);
  });

  it('treats a newly added duplicate queue-row-number reference as fresh', () => {
    const base = { 'findings/INBOX.md': 'See billing (QUEUE row 3).\n' };
    const added = { 'findings/INBOX.md': 'See billing (QUEUE row 3).\nAnother (QUEUE row 3).\n' };
    const { fresh, old } = splitByBaseline(checkPlans(added), checkPlans(base));
    expect(kinds(old)).toEqual([['findings/INBOX.md', 'L1', 'queue-row-number']]);
    expect(kinds(fresh)).toEqual([['findings/INBOX.md', 'L2', 'queue-row-number']]);
  });
});

describe('runtime-check-without-evidence and done-with-open-boxes', () => {
  const files = (status: string, body: string, extra: Record<string, string> = {}) => ({
    'p/issues/03-ticket.md': ticket(status, body),
    ...extra,
  });

  it('passes a ticked Runtime check box naming a runtime-checks path that exists, in either form', () => {
    const evidence = { 'p/runtime-checks/2026-12-10-ticket-03/README.md': '', 'p/runtime-checks/2026-12-10-ticket-03/a.png': '' };
    expect(
      checkPlans(files('**Status:** done', '- [x] Runtime check: shots in `runtime-checks/2026-12-10-ticket-03/`.', evidence)),
    ).toEqual([]);
    expect(
      checkPlans(files('**Status:** done', '- [x] Runtime check: docs/plans/p/runtime-checks/2026-12-10-ticket-03/README.md.', evidence)),
    ).toEqual([]);
  });

  it('flags a ticked Runtime check box that names no runtime-checks path, or one that does not exist', () => {
    expect(kinds(checkPlans(files('**Status:** ready-for-agent', '- [x] Runtime check, screenshots at both sizes.')))).toEqual([
      ['p', '03', 'runtime-check-without-evidence'],
    ]);
    const missing = checkPlans(files('**Status:** ready-for-agent', '- [x] Runtime check: `runtime-checks/2026-12-10-ticket-03/`.'));
    expect(kinds(missing)).toEqual([['p', '03', 'runtime-check-without-evidence']]);
    expect(missing[0].message).toContain('runtime-checks/2026-12-10-ticket-03');
  });

  it('leaves an unticked Runtime check box, and a box under Comments, alone', () => {
    const body = '- [ ] Runtime check, screenshots.';
    expect(checkPlans(files('**Status:** ready-for-agent', body))).toEqual([]);
    const comments = ticket('**Status:** done', '- [x] Tests first.') + '- [ ] a reviewer note\n- [x] Runtime check of it, seen.\n';
    expect(checkPlans({ 'p/issues/03-ticket.md': comments })).toEqual([]);
  });

  it('flags a done ticket with an unticked acceptance box, and not an open one', () => {
    const body = '- [x] Tests first: the new test.\n- [ ] The second criterion.';
    const done = checkPlans(files('**Status:** done (2026-12-10, `abc1234`)', body));
    expect(kinds(done)).toEqual([['p', '03', 'done-with-open-boxes']]);
    expect(done[0].message).toContain('The second criterion');
    expect(checkPlans(files('**Status:** ready-for-agent', body))).toEqual([]);
  });

  it('lets a grandfathered landed ticket through, only for the kind it is listed for', () => {
    const body = '- [x] Runtime check, screenshots on desktop and phone.\n- [ ] Open.';
    expect(kinds(checkPlans({ 'scene-rebuild/issues/07-scene-in-react-three-fiber.md': ticket('**Status:** done', body) }))).toEqual([
      ['scene-rebuild', '07', 'done-with-open-boxes'],
    ]);
  });
});

describe('done-commit-not-on-trunk: a done Status names commits on the trunk', () => {
  const full = (prefix: string) => prefix.padEnd(40, '0');
  const trunk = { trunkCommits: new Set([full('abc1234'), full('def5678'), full('1f27bf5')]) };
  const files = (status: string) => ({ 'p/issues/03-ticket.md': ticket(status) });

  it('flags a done ticket that says it was merged as a commit the trunk lacks, naming the commit', () => {
    const found = checkPlans(files('**Status:** done (2026-12-11, merged to main as 9999999)'), trunk);
    expect(kinds(found)).toEqual([['p', '03', 'done-commit-not-on-trunk']]);
    expect(found[0].message).toContain('9999999');
    expect(found[0].message).toContain('origin/main');
  });

  it('passes one whose commits are all on the trunk, in each way a landing is written', () => {
    for (const status of [
      '**Status:** done (2026-12-11, merged to main as abc1234)',
      '**Status:** done (2026-12-11, landed on main at abc1234)',
      '**Status:** done (2026-12-11, landed on `main` as `abc1234`; follow-up ticket 16)',
      '**Status:** done (2026-12-11, merged to main as abc1234 and 1f27bf5)',
      '**Status:** done (2026-12-11, merged to main as abc1234, def5678 and 1f27bf5)',
      '**Status:** done (2026-12-11, merged to main as abc12340000)',
    ]) {
      expect(checkPlans(files(status), trunk)).toEqual([]);
    }
  });

  it('flags only the commits the trunk lacks when a Status names several', () => {
    const found = checkPlans(files('**Status:** done (2026-12-11, merged to main as abc1234, 7777777 and 1f27bf5)'), trunk);
    expect(found.map((f) => f.message.includes('7777777') && !f.message.includes('abc1234'))).toEqual([true]);
  });

  it('leaves a Status that names no landing, or a ticket not done, alone', () => {
    expect(checkPlans(files('**Status:** done (2026-12-11, on branch p-03, not merged)'), trunk)).toEqual([]);
    expect(checkPlans(files('**Status:** ready-for-agent (merged to main as 9999999 by mistake)'), trunk)).toEqual([]);
  });

  it('is skipped when the caller passes no trunk commits', () => {
    expect(checkPlans(files('**Status:** done (2026-12-11, merged to main as 9999999)'))).toEqual([]);
  });
});
