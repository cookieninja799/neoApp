import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, beforeEach, describe, expect, it } from './_jest.mjs';
import { NO_STEPS_NOTE, runCheck } from '../check.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));

const ok = (output = '') => async () => ({ code: 0, output, seconds: 0.1 });
const fail = (output = '') => async () => ({ code: 1, output, seconds: 0.1 });
const node = (code: string) => `node -e ${JSON.stringify(code)}`;

describe('runCheck', () => {
  let root: string;
  let logged: string;
  const log = (text: string) => {
    logged += text;
  };

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'check-run-'));
    logged = '';
  });
  afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

  const run = (steps: object[], over: object = {}) =>
    runCheck({ root, steps, runPlans: ok('Plans OK\n'), runAgents: ok('Agent files OK\n'), log, outputFile: 'check.log', ...over });

  it('passes when plans, agents and every step pass, and ends with the OK line naming the log', async () => {
    const r = await run([{ name: 'build', cmd: node('console.log("built")') }]);
    expect(r.ok).toBe(true);
    expect(r.results.map((s) => s.name)).toEqual(['plans', 'agents', 'build']);
    expect(r.summary).toMatch(/^Check OK: plans \(.*\), agents \(.*\), build \(.*\)\. Output: check\.log$/);
    expect(logged).toContain('built');
    expect(logged.trimEnd().split('\n').pop()).toBe(r.summary);
  });

  it('runs a step through the shell at the repo root', async () => {
    const r = await run([{ name: 'where', cmd: `${node('process.stdout.write(process.cwd())')} && echo " shell-chained"` }]);
    expect(r.ok).toBe(true);
    expect(logged).toContain(fs.realpathSync(root));
    expect(logged).toContain('shell-chained');
  });

  it('fails on a step that exits non-zero, naming its exit code and the last lines of its output', async () => {
    const lines = Array.from({ length: 20 }, (_, i) => `out ${i + 1}`).join('\\n');
    const r = await run([{ name: 'lint', cmd: node(`console.log("${lines}"); process.exit(3)`) }]);
    expect(r.ok).toBe(false);
    expect(r.summary).toMatch(/^Check FAILED: lint \(exit 3, .*\)\. Passed: plans.*, agents.*\. Output: check\.log$/);
    expect(logged).toContain('--- lint failed (exit 3); last 15 lines of its output:');
    expect(logged).toContain('    out 20');
    expect(logged).toContain('    out 6');
    expect(logged).not.toContain('    out 5\n');
  });

  it('fails a step with a proof pattern that exits 0 without printing it, and passes one that prints it', async () => {
    const proof = '^ran [1-9]\\d* tests$';
    const stub = await run([{ name: 'workflow', cmd: 'exit 0', proof }]);
    expect(stub.ok).toBe(false);
    expect(stub.summary).toMatch(/^Check FAILED: workflow \(exit 0 but no output matched \/\^ran \[1-9\]\\d\* tests\$\/, .*\)\./);
    logged = '';
    const real = await run([{ name: 'workflow', cmd: node('console.log("....\\nran 12 tests")'), proof }]);
    expect(real.ok).toBe(true);
  });

  it('runs every step even when an earlier one failed, and names each failure', async () => {
    const r = await run([
      { name: 'one', cmd: node('process.exit(1)') },
      { name: 'two', cmd: node('console.log("two ran")') },
      { name: 'three', cmd: node('process.exit(2)') },
    ]);
    expect(r.ok).toBe(false);
    expect(logged).toContain('two ran');
    expect(r.results.map((s) => [s.name, s.ok])).toEqual([
      ['plans', true],
      ['agents', true],
      ['one', false],
      ['two', true],
      ['three', false],
    ]);
    expect(r.summary).toContain('Check FAILED: one (exit 1');
    expect(r.summary).toContain('three (exit 2');
  });

  it('fails when the plans step fails, without stopping the rest, and shows no tail for it', async () => {
    const ran: string[] = [];
    const r = await run([{ name: 'after', cmd: node('console.log("after ran")') }], {
      runPlans: fail('Plans: 1 new finding\n'),
      runAgents: async () => {
        ran.push('agents');
        return { code: 0, output: 'Agent files OK\n' };
      },
    });
    expect(ran).toEqual(['agents']);
    expect(r.ok).toBe(false);
    expect(r.summary).toMatch(/^Check FAILED: plans \(1 new finding.*\)\. Passed: agents.*, after.*\. Output: check\.log$/);
    expect(logged).not.toContain('--- plans failed');
  });

  it('fails when the agents step fails', async () => {
    const r = await run([], { runAgents: fail('Agent files: 2 findings\n') });
    expect(r.ok).toBe(false);
    expect(r.summary).toContain('Check FAILED: agents (2 findings');
  });

  it('kills a step that runs past its timeoutMinutes and fails it', async () => {
    const started = Date.now();
    const r = await run([{ name: 'hang', cmd: node('console.log("started"); setInterval(() => {}, 1000)'), timeoutMinutes: 0.02 }]);
    expect(Date.now() - started).toBeLessThan(15000);
    expect(r.ok).toBe(false);
    const hang = r.results.find((s) => s.name === 'hang');
    expect(hang).toMatchObject({ ok: false, detail: 'timed out after 0.02 min' });
    expect(r.summary).toContain('hang (timed out after 0.02 min');
    expect(logged).toContain('--- hang failed (timed out after 0.02 min)');
    expect(logged).toContain('started');
  }, 20000);

  it('records a per-step timing', async () => {
    const r = await run([{ name: 'quick', cmd: node('0') }]);
    const quick = r.results.find((s) => s.name === 'quick');
    expect(typeof quick?.seconds).toBe('number');
    expect(r.results.every((s) => typeof s.seconds === 'number')).toBe(true);
  });

  it('with no steps still runs plans and agents, and says no repo steps are configured', async () => {
    const r = await run([]);
    expect(r.ok).toBe(true);
    expect(NO_STEPS_NOTE).toBe('no repo steps configured (check.steps in .agents/workflow/config.json)');
    expect(logged).toContain(NO_STEPS_NOTE);
    expect(r.results.map((s) => s.name)).toEqual(['plans', 'agents']);
  });

  it('says nothing about missing steps when some are configured', async () => {
    await run([{ name: 'a', cmd: node('0') }]);
    expect(logged).not.toContain(NO_STEPS_NOTE);
  });
});

describe('check.mjs as a command', () => {
  it('accepts --no-cache and runs the plans and agents checks on the repo WF_REPO_ROOT names, saving a log', () => {
    // A fixture repo with nothing in it: the plan and agent checks have nothing to find.
    const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'check-cli-'));
    try {
      const git = (...args: string[]) => spawnSync('git', args, { cwd: repo, encoding: 'utf8' });
      git('init', '-q');
      const r = spawnSync(process.execPath, [path.join(HERE, '..', 'check.mjs'), '--no-cache'], {
        cwd: repo,
        env: { ...process.env, WF_CONFIG: path.join(HERE, 'fixtures', 'config.json'), WF_REPO_ROOT: repo },
        encoding: 'utf8',
        timeout: 60_000,
      });
      const out = `${r.stdout}${r.stderr}`;
      expect(out).toContain(NO_STEPS_NOTE);
      const last = out.trimEnd().split('\n').pop() ?? '';
      expect(last).toMatch(/^Check (OK|FAILED): .*Output: \.agents\/workflow\/check-results\/check-.*\.log$/);
      const dir = path.join(repo, '.agents', 'workflow', 'check-results');
      expect(fs.readdirSync(dir).filter((f) => f.endsWith('.log'))).toHaveLength(1);
    } finally {
      fs.rmSync(repo, { recursive: true, force: true });
    }
  }, 90_000);
});

// The repo's own config, not the fixture: the gate runs the kit's tests, which `npm test` (vitest, `src/**`)
// never sees.
describe("this repo's check steps", () => {
  const config = JSON.parse(fs.readFileSync(path.resolve(HERE, '..', 'config.json'), 'utf8'));
  const steps: { name: string }[] = config.check.steps;
  const names = steps.map((step) => step.name);

  it('run ./wf selftest as the workflow step, after test and before build, not before a commit', () => {
    const workflow = steps.find((step) => step.name === 'workflow');
    expect(workflow).toEqual({ name: 'workflow', cmd: './wf selftest', proof: expect.any(String) });
    expect(names.indexOf('workflow')).toBe(names.indexOf('test') + 1);
    expect(names.indexOf('build')).toBe(names.indexOf('workflow') + 1);
  });

  it('take as proof only the closing count of a selftest that ran tests', () => {
    const { proof } = steps.find((step) => step.name === 'workflow') as unknown as { proof: string };
    const proves = (output: string) => new RegExp(proof, 'm').test(output);
    expect(proves('....\nwf selftest: 871 tests passed, 0 failed\n')).toBe(true);
    expect(proves('wf selftest: 1 tests passed, 0 failed')).toBe(true);
    expect(proves('')).toBe(false);
    expect(proves('wf selftest: 0 tests passed, 0 failed')).toBe(false);
    expect(proves('wf selftest: 10 tests passed, 1 failed')).toBe(false);
  });
});
