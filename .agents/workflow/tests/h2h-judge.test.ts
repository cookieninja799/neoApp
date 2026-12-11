import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, it, expect, beforeEach, afterEach } from './_jest.mjs';
import {
  assignSides,
  H2hUsageError,
  judgePrompt,
  keyText,
  leakHits,
  parseH2hArgs,
  type BuildSide,
} from '../h2h-judge-core.ts';

const SCRIPT = fileURLToPath(new URL('../h2h-judge.mjs', import.meta.url));
const FIXTURE_CONFIG = fileURLToPath(new URL('./fixtures/config.json', import.meta.url));

const opus: BuildSide = {
  harness: 'opus',
  branch: 'h2h-03-opus',
  worktree: '/work/example-repo-h2h-03-opus',
};
const neon: BuildSide = {
  harness: 'neon',
  branch: 'h2h-03-neon',
  worktree: '/work/example-repo-h2h-03-neon',
};

// Written by hand, not by the helper, so a template change cannot pass by construction.
const PROMPT_03 = [
  'Compare two builds of the same ticket. Call them Build A and Build B.',
  '',
  'Build A is git branch `h2h-03-a`.',
  'Build B is git branch `h2h-03-b`.',
  '',
  'Read each build only with `git show <branch>:<path>`.',
  'For example: `git show h2h-03-a:README.md` and `git show h2h-03-b:README.md`.',
  '',
  'Say which build is stronger and why. Cite paths. Do not try to identify who produced either build.',
  '',
].join('\n');

describe('assignSides', () => {
  it('labels the first build a and the second b when the coin is false', () => {
    const assigned = assignSides('03', [opus, neon], false);
    expect(assigned.ticket).toBe('03');
    expect(assigned.a).toEqual({
      neutral: 'h2h-03-a',
      harness: 'opus',
      branch: 'h2h-03-opus',
      worktree: opus.worktree,
    });
    expect(assigned.b).toEqual({
      neutral: 'h2h-03-b',
      harness: 'neon',
      branch: 'h2h-03-neon',
      worktree: neon.worktree,
    });
  });

  it('swaps the builds when the coin is true, and keeps the neutral names', () => {
    const assigned = assignSides('03', [opus, neon], true);
    expect(assigned.a.harness).toBe('neon');
    expect(assigned.a.neutral).toBe('h2h-03-a');
    expect(assigned.b.harness).toBe('opus');
    expect(assigned.b.neutral).toBe('h2h-03-b');
  });

  it('refuses a source branch that is already a neutral name', () => {
    const taken: BuildSide = { harness: 'opus', branch: 'h2h-03-a' };
    expect(() => assignSides('03', [taken, neon], false)).toThrow(H2hUsageError);
  });
});

describe('judgePrompt', () => {
  it('names only the neutral branches and tells the judge to read them with git show', () => {
    const prompt = judgePrompt(assignSides('03', [opus, neon], false));
    expect(prompt).toBe(PROMPT_03);
    expect(prompt).not.toMatch(/opus|neon|claude|grok|cursor|antigravity|agy|worktree|example-repo-h2h/i);
    expect(leakHits(prompt, assignSides('03', [opus, neon], true))).toEqual([]);
  });

  it('refuses to emit a prompt that still contains a source branch or a worktree path', () => {
    const assigned = assignSides('03', [opus, neon], false);
    const poisoned = `${PROMPT_03}\nSee ${opus.branch} in ${opus.worktree}\n`;
    expect(leakHits(poisoned, assigned)).toEqual([opus.harness, opus.branch, opus.worktree]);
    expect(() => judgePrompt({ ...assigned, a: { ...assigned.a, neutral: opus.branch } })).toThrow(/opus/);
  });

  it('matches a source branch and a worktree path in any case', () => {
    const assigned = assignSides('03', [opus, neon], false);
    const poisoned = `${PROMPT_03}\nSee H2H-03-OPUS in ${opus.worktree!.toUpperCase()}\n`;
    expect(leakHits(poisoned, assigned)).toEqual([opus.harness, opus.branch, opus.worktree]);
  });
});

describe('keyText', () => {
  it('records the coin-flip mapping, which the prompt does not', () => {
    const assigned = assignSides('03', [opus, neon], true);
    expect(JSON.parse(keyText(assigned))).toEqual({
      ticket: '03',
      a: { neutral: 'h2h-03-a', harness: 'neon', branch: 'h2h-03-neon', worktree: neon.worktree },
      b: { neutral: 'h2h-03-b', harness: 'opus', branch: 'h2h-03-opus', worktree: opus.worktree },
    });
    expect(judgePrompt(assigned)).not.toContain('neon');
    expect(keyText(assigned)).toContain('h2h-03-neon');
  });
});

describe('parseH2hArgs', () => {
  it('reads a ticket, two builds, optional worktrees, and an explicit flip', () => {
    expect(
      parseH2hArgs([
        '--ticket',
        '03',
        '--build',
        'opus=h2h-03-opus',
        '--build',
        'neon=h2h-03-neon',
        '--worktree',
        `opus=${opus.worktree}`,
        '--flip',
        '1',
      ]),
    ).toEqual({
      ticket: '03',
      builds: [
        { harness: 'opus', branch: 'h2h-03-opus', worktree: opus.worktree },
        { harness: 'neon', branch: 'h2h-03-neon' },
      ],
      flip: true,
      force: false,
    });
  });

  it('leaves the flip unset so the command can toss a coin', () => {
    expect(parseH2hArgs(['--ticket', '19', '--build', 'left=branch-left', '--build', 'right=branch-right']).flip).toBeNull();
  });

  it('refuses any count other than two builds', () => {
    expect(() => parseH2hArgs(['--ticket', '03', '--build', 'opus=h2h-03-opus'])).toThrow(H2hUsageError);
    expect(() => parseH2hArgs(['--ticket', '03'])).toThrow(/exactly two/);
  });

  it('refuses a repeated --ticket or a repeated --worktree for the same harness', () => {
    const two = ['--build', 'opus=h2h-03-opus', '--build', 'neon=h2h-03-neon'];
    expect(() => parseH2hArgs(['--ticket', '03', '--ticket', '04', ...two])).toThrow(/--ticket was passed twice/);
    expect(() => parseH2hArgs(['--ticket', '03', ...two, '--worktree', 'opus=/one', '--worktree', 'opus=/two'])).toThrow(
      /--worktree for opus was passed twice/,
    );
  });
});

function commonGitDir(cwd: string): string {
  const result = spawnSync('git', ['rev-parse', '--git-common-dir'], { cwd, encoding: 'utf8' });
  if (result.status !== 0) throw new Error(result.stderr || result.stdout);
  return path.resolve(cwd, result.stdout.trim());
}

describe('h2h-judge.mjs', () => {
  let dir: string;
  let extras: string[];

  const gitIn = (cwd: string, args: string[]) => {
    const result = spawnSync('git', args, { cwd, encoding: 'utf8' });
    if (result.status !== 0) throw new Error(result.stderr || result.stdout);
    return result.stdout.trim();
  };

  beforeEach(() => {
    extras = [];
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'h2h-judge-'));
    const git = (...args: string[]) => gitIn(dir, args);
    git('init');
    git('checkout', '-B', 'source-opus');
    fs.writeFileSync(path.join(dir, 'readme.txt'), 'one\n');
    git('add', 'readme.txt');
    git('-c', 'user.name=test', '-c', 'user.email=test@example.com', 'commit', '-m', 'init');
    git('branch', 'source-neon');
    git('checkout', 'source-neon');
    fs.writeFileSync(path.join(dir, 'readme.txt'), 'two\n');
    git('add', 'readme.txt');
    git('-c', 'user.name=test', '-c', 'user.email=test@example.com', 'commit', '-m', 'second');
    git('checkout', 'source-opus');
  });

  afterEach(() => {
    for (const extra of extras) fs.rmSync(extra, { recursive: true, force: true });
    fs.rmSync(dir, { recursive: true, force: true });
  });

  const run = (args: string[], cwd = dir) =>
    spawnSync(process.execPath, [SCRIPT, ...args], {
      cwd,
      encoding: 'utf8',
      env: { ...process.env, WF_CONFIG: FIXTURE_CONFIG },
    });

  const pair = ['--ticket', '03', '--build', 'opus=source-opus', '--build', 'neon=source-neon', '--flip', '0'];

  const tip = (branch: string) => gitIn(dir, ['rev-parse', branch]);

  it('writes a blinded prompt and a key under the git dir, and points the neutral branches at the sources', () => {
    const worktree = '/tmp/example-repo-h2h-03-opus';
    const result = run([...pair, '--worktree', `opus=${worktree}`]);
    expect(result.status).toBe(0);
    expect(result.stderr).toBe('');
    expect(result.stdout).not.toMatch(/opus|neon|source-opus|source-neon|example-repo/);

    const gitDir = commonGitDir(dir);
    const prompt = fs.readFileSync(path.join(gitDir, 'h2h-03-judge.md'), 'utf8');
    const key = JSON.parse(fs.readFileSync(path.join(gitDir, 'h2h-03-key.json'), 'utf8'));
    expect(prompt).toBe(PROMPT_03);
    expect(prompt).not.toMatch(/opus|neon|source-|example-repo/);
    expect(key).toEqual({
      ticket: '03',
      a: { neutral: 'h2h-03-a', harness: 'opus', branch: 'source-opus', worktree },
      b: { neutral: 'h2h-03-b', harness: 'neon', branch: 'source-neon' },
    });
    expect(result.stdout).toContain(path.join(gitDir, 'h2h-03-judge.md'));
    expect(result.stdout).toContain(path.join(gitDir, 'h2h-03-key.json'));

    expect(tip('h2h-03-a')).toBe(tip('source-opus'));
    expect(tip('h2h-03-b')).toBe(tip('source-neon'));
  });

  it('writes the key in the common git dir when run from a linked worktree', () => {
    const parent = fs.mkdtempSync(path.join(os.tmpdir(), 'h2h-lane-'));
    extras.push(parent);
    const linked = path.join(parent, 'opus-lane-worktree');
    gitIn(dir, ['worktree', 'add', '--detach', linked]);
    const result = run(pair, linked);
    expect(result.status).toBe(0);
    const common = commonGitDir(linked);
    // realpath both sides: on macOS the tmpdir is /var/..., a symlink to /private/var/..., and git prints one or the other.
    expect(fs.realpathSync(common)).toBe(fs.realpathSync(commonGitDir(dir)));
    expect(fs.existsSync(path.join(common, 'h2h-03-key.json'))).toBe(true);
    const privateDir = path.resolve(
      linked,
      spawnSync('git', ['rev-parse', '--git-dir'], { cwd: linked, encoding: 'utf8' }).stdout.trim(),
    );
    expect(privateDir).not.toBe(common);
    expect(fs.existsSync(path.join(privateDir, 'h2h-03-key.json'))).toBe(false);
    expect(result.stdout).not.toContain('opus-lane-worktree');
    expect(result.stdout).not.toContain(linked);
  });

  it('refuses when a neutral branch already exists, and leaves the other branch unmoved', () => {
    gitIn(dir, ['branch', 'h2h-03-b', 'source-opus']);
    const before = tip('h2h-03-b');
    const result = run(pair);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/h2h-03-b already exists; pass --force to replace/);
    expect(tip('h2h-03-b')).toBe(before);
    expect(tip('h2h-03-b')).not.toBe(tip('source-neon'));
    expect(() => tip('h2h-03-a')).toThrow();
    const gitDir = commonGitDir(dir);
    expect(fs.existsSync(path.join(gitDir, 'h2h-03-key.json'))).toBe(false);
    expect(fs.existsSync(path.join(gitDir, 'h2h-03-judge.md'))).toBe(false);
  });

  it('refuses when the key already exists, before creating either neutral branch', () => {
    const gitDir = commonGitDir(dir);
    fs.writeFileSync(path.join(gitDir, 'h2h-03-key.json'), '{}\n');
    const result = run(pair);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/h2h-03-key.json already exists; pass --force to replace/);
    expect(() => tip('h2h-03-a')).toThrow();
    expect(() => tip('h2h-03-b')).toThrow();
    expect(fs.readFileSync(path.join(gitDir, 'h2h-03-key.json'), 'utf8')).toBe('{}\n');
  });

  it('replaces an existing key and neutral branch when --force is passed', () => {
    gitIn(dir, ['branch', 'h2h-03-a', 'source-neon']);
    const gitDir = commonGitDir(dir);
    fs.writeFileSync(path.join(gitDir, 'h2h-03-key.json'), '{}\n');
    const result = run([...pair, '--force']);
    expect(result.status).toBe(0);
    expect(tip('h2h-03-a')).toBe(tip('source-opus'));
    expect(tip('h2h-03-b')).toBe(tip('source-neon'));
    expect(JSON.parse(fs.readFileSync(path.join(gitDir, 'h2h-03-key.json'), 'utf8')).a.branch).toBe('source-opus');
  });

  it('exits non-zero and writes nothing when a source branch is missing', () => {
    const result = run(['--ticket', '03', '--build', 'opus=source-opus', '--build', 'neon=missing-branch', '--flip', '0']);
    expect(result.status).not.toBe(0);
    const gitDir = commonGitDir(dir);
    expect(fs.existsSync(path.join(gitDir, 'h2h-03-judge.md'))).toBe(false);
    expect(fs.existsSync(path.join(gitDir, 'h2h-03-key.json'))).toBe(false);
  });
});
