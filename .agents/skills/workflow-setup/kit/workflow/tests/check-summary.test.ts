import { describe, expect, it } from './_jest.mjs';
import {
  TAIL_LINES,
  agentsDetail,
  failureReport,
  formatSeconds,
  lastLines,
  plansDetail,
  stepResult,
  summaryLine,
} from '../check-summary.ts';

describe('the agents detail', () => {
  it('is what the last line counts, and nothing when the check passed', () => {
    expect(agentsDetail('wrong-link .claude/skills/pr: …\nAgent files: 1 finding\n')).toBe('1 finding');
    expect(agentsDetail('Agent files: the allowed list is unreadable\n')).toBe('the allowed list is unreadable');
    expect(agentsDetail('Agent files OK\n')).toBeUndefined();
  });
});

describe('the plans detail', () => {
  it('is what the command’s last line says after `Plans OK` or `Plans:`', () => {
    expect(plansDetail('a\nb\nPlans: 1 new finding, 2 already on origin/main\n')).toBe('1 new finding, 2 already on origin/main');
    expect(plansDetail('Plans OK, 1 already on origin/main\n')).toBe('1 already on origin/main');
    expect(plansDetail('Plans: 3 findings\n')).toBe('3 findings');
  });

  it('is nothing for a plain `Plans OK` or output without a summary', () => {
    expect(plansDetail('Plans OK\n')).toBeUndefined();
    expect(plansDetail('node: crashed\n')).toBeUndefined();
  });
});

describe('the last lines of an output', () => {
  it('keeps the last non-empty lines, trailing whitespace trimmed', () => {
    expect(lastLines('a\n\nb  \n   \nc\n', 2)).toEqual(['b', 'c']);
  });

  it('keeps TAIL_LINES (15) by default and fewer when the output is short', () => {
    const lines = Array.from({ length: 40 }, (_, i) => `line ${i + 1}`).join('\n');
    expect(TAIL_LINES).toBe(15);
    expect(lastLines(lines)).toHaveLength(15);
    expect(lastLines(lines)[14]).toBe('line 40');
    expect(lastLines('only\n')).toEqual(['only']);
    expect(lastLines('')).toEqual([]);
  });
});

describe('a repo step result', () => {
  it('passes on exit 0, with no detail and no tail', () => {
    expect(stepResult('build', { code: 0, output: 'fine\n', seconds: 2.5 })).toEqual({ name: 'build', ok: true, seconds: 2.5 });
  });

  it('fails on any other exit code, naming it and keeping the tail of the output', () => {
    const r = stepResult('lint', { code: 2, output: 'one\ntwo\n\nthree\n' });
    expect(r).toEqual({ name: 'lint', ok: false, detail: 'exit 2', tail: ['one', 'two', 'three'] });
  });

  it('fails a step that ran past its time limit and names the limit', () => {
    const r = stepResult('slow', { code: 1, output: 'still going\n', timedOut: true, timeoutMinutes: 30 });
    expect(r).toMatchObject({ name: 'slow', ok: false, detail: 'timed out after 30 min', tail: ['still going'] });
  });
});

describe('the failure report', () => {
  it('shows each failed repo step with its exit code and the last lines of its output', () => {
    const failed = stepResult('lint', { code: 2, output: 'a\nb\nc\n' });
    const report = failureReport([{ name: 'plans', ok: true }, failed]);
    expect(report).toBe('--- lint failed (exit 2); last 3 lines of its output:\n    a\n    b\n    c');
  });

  it('says one line in the singular', () => {
    expect(failureReport([stepResult('t', { code: 1, output: 'boom\n' })])).toContain('last 1 line of its output');
  });

  it('is empty when nothing failed or the failed step has no output to show', () => {
    expect(failureReport([{ name: 'plans', ok: true }])).toBe('');
    expect(failureReport([{ name: 'plans', ok: false, detail: '1 new finding' }])).toBe('');
    expect(failureReport([stepResult('quiet', { code: 1, output: '' })])).toBe('');
  });
});

describe('the seconds', () => {
  it('reads as seconds under a minute and minutes and seconds beyond', () => {
    expect(formatSeconds(0.44)).toBe('0.4s');
    expect(formatSeconds(12.4)).toBe('12s');
    expect(formatSeconds(125)).toBe('2m05s');
  });
});

describe('the summary line', () => {
  const file = '.agents/workflow/check-results/check-2026-11-19T01-02-03-004Z.log';

  it('says OK, lists each step and names the output file', () => {
    expect(
      summaryLine(
        [
          { name: 'plans', ok: true },
          { name: 'agents', ok: true },
          { name: 'tests', ok: true, detail: '1840 passed' },
        ],
        file,
      ),
    ).toBe(`Check OK: plans, agents, tests (1840 passed). Output: ${file}`);
  });

  it('adds each step’s timing in its parentheses', () => {
    expect(
      summaryLine([{ name: 'plans', ok: true, seconds: 0.4 }, { name: 'build', ok: true, seconds: 61 }], file),
    ).toBe(`Check OK: plans (0.4s), build (1m01s). Output: ${file}`);
  });

  it('names what failed first, then what passed, with their details', () => {
    expect(
      summaryLine(
        [
          { name: 'plans', ok: true, detail: '1 already on origin/main' },
          { name: 'typecheck', ok: false, detail: 'exit 2' },
          { name: 'tests', ok: false, detail: 'timed out after 30 min' },
        ],
        file,
      ),
    ).toBe(`Check FAILED: typecheck (exit 2), tests (timed out after 30 min). Passed: plans (1 already on origin/main). Output: ${file}`);
  });

  it('leaves out "Passed" when nothing passed', () => {
    expect(summaryLine([{ name: 'plans', ok: false }], file)).toBe(`Check FAILED: plans. Output: ${file}`);
  });
});
