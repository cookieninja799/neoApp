import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { describe, expect, it } from './_jest.mjs';
import type { Finding } from '../plan-check.ts';
import { authorRefusal, parseNameStatus, preCommitSteps, splitByStagedPlans } from '../pre-commit-steps.ts';

const added = (path: string) => ({ path, deleted: false });
const deleted = (path: string) => ({ path, deleted: true });

const TYPES = { name: 'types', cmd: 'tsc --noEmit', preCommit: true };
const LINT = { name: 'lint', cmd: 'lint --quiet', preCommit: true };
const SLOW = { name: 'slow', cmd: 'make slow' };
const CONFIGURED = [TYPES, SLOW, LINT];

describe('what the pre-commit hook runs', () => {
  it('runs only the plan and agent checks for a docs-only commit', () => {
    expect(preCommitSteps([added('docs/plans/billing/RUNS.md'), added('docs/agents/environments.md')], CONFIGURED)).toEqual({ steps: [] });
  });

  it('runs only the plan and agent checks when nothing is staged', () => {
    expect(preCommitSteps([], CONFIGURED)).toEqual({ steps: [] });
  });

  it('adds every step marked preCommit, in order, when something outside docs/ is staged', () => {
    expect(preCommitSteps([added('lib/a.ts'), added('docs/x.md')], CONFIGURED)).toEqual({ steps: [TYPES, LINT] });
  });

  it('adds them for a non-code file outside docs/ too, and for a deletion', () => {
    expect(preCommitSteps([added('package.json')], CONFIGURED).steps).toEqual([TYPES, LINT]);
    expect(preCommitSteps([added('.githooks/pre-commit')], CONFIGURED).steps).toEqual([TYPES, LINT]);
    expect(preCommitSteps([deleted('lib/gone.ts')], CONFIGURED).steps).toEqual([TYPES, LINT]);
  });

  it('counts only the top-level docs/ folder as docs', () => {
    expect(preCommitSteps([added('lib/docs/a.ts')], CONFIGURED).steps).toEqual([TYPES, LINT]);
    expect(preCommitSteps([added('docsite/a.md')], CONFIGURED).steps).toEqual([TYPES, LINT]);
  });

  it('runs the steps when a code file under docs/ is staged next to code outside it, and not for it alone', () => {
    expect(preCommitSteps([added('docs/example.ts'), added('lib/a.ts')], CONFIGURED).steps).toEqual([TYPES, LINT]);
    expect(preCommitSteps([added('docs/example.ts')], CONFIGURED)).toEqual({ steps: [] });
  });

  it('runs no step when none is marked preCommit, or none is configured', () => {
    expect(preCommitSteps([added('lib/a.ts')], [SLOW])).toEqual({ steps: [] });
    expect(preCommitSteps([added('lib/a.ts')], [])).toEqual({ steps: [] });
    expect(preCommitSteps([added('lib/a.ts')])).toEqual({ steps: [] });
  });

  it('marks a step by `preCommit: true` only', () => {
    expect(preCommitSteps([added('lib/a.ts')], [{ name: 'x', cmd: 'x', preCommit: false }])).toEqual({ steps: [] });
  });
});

describe('reading git diff --cached --name-status --no-renames -z', () => {
  it('reads each status and path pair, a deletion marked as deleted', () => {
    expect(parseNameStatus('M\0lib/a.ts\0A\0docs/b.md\0D\0lib/c.ts\0')).toEqual([added('lib/a.ts'), added('docs/b.md'), deleted('lib/c.ts')]);
  });

  it('keeps paths with spaces and unusual characters whole', () => {
    expect(parseNameStatus('A\0lib/a file "q".ts\0')).toEqual([added('lib/a file "q".ts')]);
  });

  it('reads empty output as nothing staged', () => {
    expect(parseNameStatus('')).toEqual([]);
  });
});

describe('which plan findings refuse the commit (staged plans fail, the rest warn)', () => {
  const finding = (plan: string, ticket = '01'): Finding => ({ plan, ticket, kind: 'status-mismatch', message: 'm' });
  const findings = [finding('billing'), finding('search', '02'), finding('onboarding-2026-11-07', '14')];

  it('refuses on a finding in a plan whose ticket or spec is staged and warns about the rest', () => {
    const staged = [added('docs/plans/billing/issues/05-pre-commit-hook.md'), added('docs/plans/onboarding-2026-11-07/spec.md')];
    expect(splitByStagedPlans(findings, staged)).toEqual({
      refuse: [finding('billing'), finding('onboarding-2026-11-07', '14')],
      warn: [finding('search', '02')],
    });
  });

  it('only warns when no plan file is staged (code, or docs outside a plan)', () => {
    expect(splitByStagedPlans(findings, [added('lib/a.ts'), added('docs/plans/QUEUE.md')])).toEqual({ refuse: [], warn: findings });
  });

  it("only warns when a plan's other files are staged (RUNS.md, HANDOFF.md)", () => {
    const staged = [added('docs/plans/billing/RUNS.md'), added('docs/plans/billing/HANDOFF.md')];
    expect(splitByStagedPlans(findings, staged)).toEqual({ refuse: [], warn: findings });
  });

  it('only warns about review-on-builder-model (an old RUNS.md entry must not stop later commits)', () => {
    const runsFinding: Finding = { plan: 'search', ticket: '16', kind: 'review-on-builder-model', message: 'm' };
    const staged = [added('docs/plans/search/spec.md'), added('docs/plans/search/RUNS.md')];
    expect(splitByStagedPlans([runsFinding, finding('search', '02')], staged)).toEqual({
      refuse: [finding('search', '02')],
      warn: [runsFinding],
    });
  });

  it('refuses when a ticket file is deleted (a missing-ticket finding in that plan)', () => {
    const missing = finding('billing', '07');
    expect(splitByStagedPlans([missing], [deleted('docs/plans/billing/issues/07-import-test-flake.md')])).toEqual({ refuse: [missing], warn: [] });
  });

  it('matches the plan by its whole directory name', () => {
    expect(splitByStagedPlans([finding('billing')], [added('docs/plans/billing-old/spec.md')])).toEqual({ refuse: [], warn: [finding('billing')] });
  });

  it('refuses queue-row-number findings when QUEUE.md, findings/INBOX.md or a plan HANDOFF.md is staged', () => {
    const queueFinding: Finding = { plan: 'QUEUE.md', ticket: 'search-agent', kind: 'queue-row-number', message: 'm' };
    const inboxFinding: Finding = { plan: 'findings/INBOX.md', ticket: 'L20', kind: 'queue-row-number', message: 'm' };
    const handoffFinding: Finding = { plan: 'billing/HANDOFF.md', ticket: 'L5', kind: 'queue-row-number', message: 'm' };
    const all = [queueFinding, inboxFinding, handoffFinding, finding('billing')];

    expect(splitByStagedPlans(all, [added('docs/plans/QUEUE.md')])).toEqual({
      refuse: [queueFinding],
      warn: [inboxFinding, handoffFinding, finding('billing')],
    });
    expect(splitByStagedPlans(all, [added('docs/plans/findings/INBOX.md')])).toEqual({
      refuse: [inboxFinding],
      warn: [queueFinding, handoffFinding, finding('billing')],
    });
    expect(splitByStagedPlans(all, [added('docs/plans/billing/HANDOFF.md')])).toEqual({
      refuse: [handoffFinding],
      warn: [queueFinding, inboxFinding, finding('billing')],
    });
  });
});

const AMEND =
  'git -c user.name="Test User" -c user.email="user@example.com" commit --amend --no-edit --author="Test User <user@example.com>"';

describe('the author refusal (a commit ahead of the remote names the user)', () => {
  it('allows the user', () => {
    expect(authorRefusal(['Test User <user@example.com> 1795192053 -0500\n'])).toBeNull();
  });

  it('refuses another author and names the amend', () => {
    const reason = authorRefusal(['Other <other@example.com> 1795192054 -0500']);
    expect(reason).toContain('Other <other@example.com>');
    expect(reason).toContain(AMEND);
    expect(reason).not.toContain('warning');
  });

  it('refuses an empty ident rather than throwing', () => {
    const reason = authorRefusal(['']);
    expect(reason).toContain('(unknown)');
    expect(reason).toContain(AMEND);
  });

  it('names only the author that is not the user', () => {
    const reason = authorRefusal([
      'Test User <user@example.com>',
      'Agent Tool <agent@example.com>',
    ]);
    expect(reason).toContain('Agent Tool <agent@example.com>');
    expect(reason).not.toContain('Test User <user@example.com>,');
  });
});

describe('with no author in the config the guardrail is off', () => {
  it('passes every author, and has no amend command', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'author-off-'));
    const config = path.join(dir, 'config.json');
    fs.writeFileSync(config, JSON.stringify({ repo: 'example-repo' }));
    const module = pathToFileURL(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'author-check.mjs')).href;
    const script =
      `import { authorRefusal, AUTHOR_AMEND, USER_AUTHOR } from ${JSON.stringify(module)};\n` +
      'console.log(JSON.stringify({ refusal: authorRefusal(["Anyone <anyone@example.com>", ""]), amend: AUTHOR_AMEND, author: USER_AUTHOR }));';
    const r = spawnSync(process.execPath, ['--input-type=module', '-e', script], { encoding: 'utf8', env: { ...process.env, WF_CONFIG: config } });
    fs.rmSync(dir, { recursive: true, force: true });
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout)).toEqual({ refusal: null, amend: null, author: null });
  });
});
