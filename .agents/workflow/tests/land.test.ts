import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, beforeEach, describe, expect, it } from './_jest.mjs';

// End-to-end tests of `land.mjs` against a bare local "origin" in a temp dir, never this repo's branches or
// remotes. The run window stays out of the path (LAND_SKIP_WINDOW=1). land.mjs runs the `check.mjs` that sits
// beside it, so each test runs a temp copy of the workflow folder whose check.mjs is a stub that passes or fails
// as the test chooses. `land-decision.test.ts` covers the pure logic.

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KIT = path.resolve(HERE, '..');
const FIXTURE_CONFIG = path.join(HERE, 'fixtures', 'config.json');
const GIT_ENV = ['GIT_DIR', 'GIT_INDEX_FILE', 'GIT_WORK_TREE'];
const AUTHOR = ['-c', 'user.name=Test User', '-c', 'user.email=user@example.com'];

function cleanEnv(extra: Record<string, string> = {}): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env, WF_CONFIG: FIXTURE_CONFIG, GIT_EDITOR: 'true', ...extra };
  for (const key of GIT_ENV) delete env[key];
  return env;
}

function git(cwd: string, ...args: string[]): string {
  const r = spawnSync('git', args, { cwd, env: cleanEnv(), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')} (in ${cwd}): ${r.stderr || r.stdout}`);
  return (r.stdout ?? '').trim();
}

function commitFile(dir: string, rel: string, message: string, content = 'x\n'): void {
  const full = path.join(dir, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content);
  git(dir, 'add', rel);
  git(dir, ...AUTHOR, 'commit', '-q', '-m', message);
}

const PASSING_CHECK = 'console.log("check passed");\n';
const FAILING_CHECK = 'console.log("check failed"); process.exit(1);\n';

describe('land.mjs end-to-end', () => {
  let root: string;
  let origin: string;
  let clone: string;
  let other: string;
  let kit: string;

  /** Replaces the temp copy's check.mjs: what land runs as "the check". */
  const setCheck = (script: string) => fs.writeFileSync(path.join(kit, 'check.mjs'), script);

  function runLand(args: string[], cwd = clone) {
    const r = spawnSync(process.execPath, [path.join(kit, 'land.mjs'), ...args], {
      cwd,
      env: cleanEnv({ LAND_REPO_ROOT: cwd, LAND_SKIP_WINDOW: '1' }),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { status: r.status, output: `${r.stdout ?? ''}${r.stderr ?? ''}` };
  }

  const subjects = (ref: string, cwd = origin) => git(cwd, 'log', '--format=%s', ref).split('\n');

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'land-e2e-'));
    origin = path.join(root, 'origin.git');
    clone = path.join(root, 'clone');
    other = path.join(root, 'other');
    fs.mkdirSync(origin);
    fs.mkdirSync(clone);
    kit = path.join(root, 'kit');
    fs.cpSync(KIT, kit, { recursive: true, filter: (src) => path.basename(src) !== 'tests' && path.basename(src) !== 'check-results' });
    setCheck(PASSING_CHECK);
    // No `git init -b`: older git versions lack it.
    git(origin, 'init', '--bare', '-q');
    git(origin, 'symbolic-ref', 'HEAD', 'refs/heads/main');
    git(clone, 'init', '-q');
    git(clone, 'symbolic-ref', 'HEAD', 'refs/heads/main');
    git(clone, 'remote', 'add', 'origin', origin);
    commitFile(clone, 'README.md', 'init', 'hello\n');
    git(clone, 'push', '-q', '-u', 'origin', 'main');

    // A feature branch, pushed (so the test can show its remote copy is untouched), then main moves on elsewhere.
    git(clone, 'checkout', '-q', '-b', 'feature');
    commitFile(clone, 'feature.txt', 'feature work', 'feature\n');
    git(clone, 'push', '-q', 'origin', 'feature');
    git(clone, 'checkout', '-q', 'main');
    git(root, 'clone', '-q', origin, other);
    commitFile(other, 'trunk.txt', 'trunk work', 'trunk\n');
    git(other, 'push', '-q', 'origin', 'main');
  });

  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('lands a branch behind main: rebased onto origin/main, main pushed, the branch and its remote untouched', () => {
    const featureLocal = git(clone, 'rev-parse', 'feature');
    const featureRemote = git(origin, 'rev-parse', 'refs/heads/feature');

    const res = runLand(['feature']);

    expect(res.output).toContain('check passed');
    expect(res.status).toBe(0);
    expect(subjects('refs/heads/main')).toEqual(['feature work', 'trunk work', 'init']);
    expect(git(clone, 'rev-parse', 'main')).toBe(git(origin, 'rev-parse', 'refs/heads/main'));
    expect(git(clone, 'branch', '--show-current')).toBe('main');
    expect(git(clone, 'rev-parse', 'feature')).toBe(featureLocal);
    expect(git(origin, 'rev-parse', 'refs/heads/feature')).toBe(featureRemote);
    expect(git(clone, 'branch', '--list', 'land/*')).toBe('');
  });

  it('refuses a commit to land by another author and names the amend', () => {
    git(clone, 'checkout', '-q', 'feature');
    const full = path.join(clone, 'tool.txt');
    fs.writeFileSync(full, 'tool\n');
    git(clone, 'add', 'tool.txt');
    git(clone, '-c', 'user.name=Claude', '-c', 'user.email=noreply@anthropic.com', 'commit', '-q', '-m', 'tool author');
    git(clone, 'checkout', '-q', 'main');

    const res = runLand(['feature']);

    expect(res.status).toBe(1);
    expect(res.output).toContain('Claude <noreply@anthropic.com>');
    expect(res.output).toContain(
      'git -c user.name="Test User" -c user.email="user@example.com" commit --amend --no-edit --author="Test User <user@example.com>"',
    );
  });

  it('a dry run says each step and changes nothing', () => {
    const before = git(origin, 'rev-parse', 'refs/heads/main');
    const res = runLand(['feature', '--dry-run']);
    expect(res.status).toBe(0);
    expect(res.output).toContain('would rebase');
    expect(res.output).toContain('would push main');
    expect(git(origin, 'rev-parse', 'refs/heads/main')).toBe(before);
    expect(git(clone, 'branch', '--list', 'land/*')).toBe('');
  });

  describe('a branch that builds a ticket', () => {
    const TICKET = 'docs/plans/p/issues/02-two.md';
    const STUB_FAIL = 'echo "fatal: stubbed failure" >&2; exit 128';
    const ticket = (status: string, box: string, note = '') => `# Two\n\n**Status:** ${status}\n\n- [${box}] Tests first\n\n## Comments\n${note}`;

    /** A `p-02` branch off main whose last commit sets ticket 02 to `status`; main has the ticket as ready. */
    function ticketBranch(status: string, box: string) {
      git(clone, 'pull', '-q', 'origin', 'main');
      commitFile(clone, TICKET, 'P 02: file it', ticket('ready-for-agent', ' '));
      git(clone, 'push', '-q', 'origin', 'main');
      git(clone, 'checkout', '-q', '-b', 'p-02');
      commitFile(clone, 'two.txt', 'P 02: build it', 'two\n');
      commitFile(clone, TICKET, 'P 02: ticket notes', ticket(status, box, '\nBuilt.\n'));
      git(clone, 'checkout', '-q', 'main');
    }

    it('a dry run refuses it while its ticket says ready-for-agent, naming the ticket and the line', () => {
      ticketBranch('ready-for-agent', ' ');
      const res = runLand(['p-02', '--dry-run']);
      expect(res.status).toBe(1);
      expect(res.output).toContain(`${TICKET}:3`);
      expect(res.output).toContain('**Status:** ready-for-agent');
    });

    it('a dry run passes it once its ticket says done with every box ticked', () => {
      ticketBranch('done (2026-12-11, on branch p-02, not merged)', 'x');
      const res = runLand(['p-02', '--dry-run']);
      expect(res.output).toContain('Dry run OK');
      expect(res.status).toBe(0);
    });

    it('reads the ticket from a `<Plan> NN:` commit when the branch name names none', () => {
      ticketBranch('ready-for-agent', ' ');
      git(clone, 'branch', '-m', 'p-02', 'some-work');
      const res = runLand(['some-work', '--dry-run']);
      expect(res.status).toBe(1);
      expect(res.output).toContain(`${TICKET}:3`);
    });

    /** Runs land with a `git` first on PATH that runs the shell `stub` for the git command `sub`; every other call is the real git. */
    function runLandWithGitStub(sub: string, stub: string, args: string[]) {
      const realGit = spawnSync('sh', ['-c', 'command -v git'], { encoding: 'utf8' }).stdout.trim();
      const bin = path.join(root, 'bin');
      fs.mkdirSync(bin, { recursive: true });
      fs.writeFileSync(path.join(bin, 'git'), `#!/bin/sh\nif [ "$1" = "${sub}" ]; then ${stub}; fi\nexec "${realGit}" "$@"\n`, { mode: 0o755 });
      const r = spawnSync(process.execPath, [path.join(kit, 'land.mjs'), ...args], {
        cwd: clone,
        env: cleanEnv({ LAND_REPO_ROOT: clone, LAND_SKIP_WINDOW: '1', PATH: `${bin}:${process.env.PATH ?? ''}` }),
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      return { status: r.status, output: `${r.stdout ?? ''}${r.stderr ?? ''}` };
    }

    it('refuses when the ticket lookup comes back empty, rather than read it as no ticket', () => {
      ticketBranch('ready-for-agent', ' ');
      const res = runLandWithGitStub('ls-tree', 'exit 0', ['p-02', '--dry-run']);
      expect(res.status).toBe(1);
      expect(res.output).toContain('docs/plans/p/issues');
    });

    it('refuses when the ticket lookup fails, rather than read it as no ticket', () => {
      ticketBranch('ready-for-agent', ' ');
      const res = runLandWithGitStub('ls-tree', STUB_FAIL, ['p-02', '--dry-run']);
      expect(res.status).toBe(1);
      expect(res.output).toContain('stubbed failure');
    });

    it('refuses when reading the issues folder fails for a reason other than its absence', () => {
      ticketBranch('ready-for-agent', ' ');
      const res = runLandWithGitStub('cat-file', STUB_FAIL, ['p-02', '--dry-run']);
      expect(res.status).toBe(1);
      expect(res.output).toContain('stubbed failure');
      expect(res.output).toContain("can't be checked");
    });

    it('refuses when the issues folder is not a folder', () => {
      ticketBranch('ready-for-agent', ' ');
      const res = runLandWithGitStub('cat-file', 'echo blob; exit 0', ['p-02', '--dry-run']);
      expect(res.status).toBe(1);
      expect(res.output).toContain('not a folder');
    });

    it('refuses when listing the files of a commit comes back empty, rather than read the commit as docs-only', () => {
      ticketBranch('ready-for-agent', ' ');
      git(clone, 'branch', '-m', 'p-02', 'some-work');
      const res = runLandWithGitStub('diff-tree', 'exit 0', ['some-work', '--dry-run']);
      expect(res.status).toBe(1);
      expect(res.output).toContain(`${TICKET}:3`);
    });

    it('lands a docs commit under a `<Plan> NN:` subject whose path is not ASCII', () => {
      ticketBranch('ready-for-agent', ' ');
      git(clone, 'checkout', '-q', '-b', 'research-note', 'main');
      commitFile(clone, 'docs/research/café.md', 'P 02: a research note', 'note\n');
      git(clone, 'checkout', '-q', 'main');
      const res = runLand(['research-note', '--dry-run']);
      expect(res.output).toContain('Dry run OK');
      expect(res.status).toBe(0);
    });

    it('says so when the branch names a ticket the branch does not have, and lands as before', () => {
      git(clone, 'checkout', '-q', '-b', 'p-07');
      commitFile(clone, 'seven.txt', 'P 07: build it', 'seven\n');
      git(clone, 'checkout', '-q', 'main');
      const res = runLand(['p-07', '--dry-run']);
      expect(res.status).toBe(0);
      expect(res.output).toContain('p 07');
      expect(res.output).toContain('no ticket');
    });

    it("lands a docs commit that records the user's answer under a `<Plan> NN:` subject (as 6ef69f0)", () => {
      ticketBranch('needs-info', ' ');
      git(clone, 'checkout', '-q', '-b', 'docs-note', 'main');
      commitFile(clone, TICKET, "P 02: the user's answer", ticket('needs-info', ' ', "\nAnswered (user, 2026-12-11): yes.\n"));
      git(clone, 'checkout', '-q', 'main');
      const res = runLand(['docs-note', '--dry-run']);
      expect(res.output).toContain('Dry run OK');
      expect(res.status).toBe(0);
    });

    it('lands a docs commit that files a new ticket under a `<Plan> NN:` subject (as 785a150)', () => {
      git(clone, 'checkout', '-q', '-b', 'file-it');
      commitFile(clone, 'docs/plans/p/issues/09-nine.md', 'p 09: file needs-triage ticket for a new command', ticket('needs-triage', ' '));
      git(clone, 'checkout', '-q', 'main');
      const res = runLand(['file-it', '--dry-run']);
      expect(res.output).toContain('Dry run OK');
      expect(res.status).toBe(0);
    });
  });

  it('a dry run of a branch that names no ticket passes as before', () => {
    const res = runLand(['feature', '--dry-run']);
    expect(res.status).toBe(0);
    expect(res.output).not.toContain('Status');
  });

  it('is a no-op with a message for a branch already on main', () => {
    git(clone, 'checkout', '-q', '-b', 'old', 'origin/main');
    git(clone, 'checkout', '-q', 'main');
    const res = runLand(['old']);
    expect(res.status).toBe(0);
    expect(res.output).toContain('nothing to land');
  });

  it('a failing check stops before the push and leaves main where it was', () => {
    setCheck(FAILING_CHECK);
    const before = git(origin, 'rev-parse', 'refs/heads/main');
    const localBefore = git(clone, 'rev-parse', 'main');

    const res = runLand(['feature']);

    expect(res.output).toContain('check failed');
    expect(res.status).toBe(1);
    expect(git(origin, 'rev-parse', 'refs/heads/main')).toBe(before);
    expect(git(clone, 'rev-parse', 'main')).toBe(localBefore);
    expect(git(clone, 'branch', '--show-current')).toBe('main');
  });

  it('starts over when origin/main moves while the check runs, leaving main as it was', () => {
    // The check itself pushes a new trunk commit from the other clone, as if someone landed meanwhile.
    const movingCheck =
      "import { execSync } from 'node:child_process';\n" +
      `const o = ${JSON.stringify(other)};\n` +
      "execSync('git -c user.name=t -c user.email=t@example.com commit -q --allow-empty -m \"landed meanwhile\" && git push -q origin main', { cwd: o });\n" +
      'console.log("check passed");\n';
    setCheck(movingCheck);
    const localBefore = git(clone, 'rev-parse', 'main');

    const res = runLand(['feature']);

    expect(res.output).toContain('check passed');
    expect(res.output).toContain('moved while the check ran');
    expect(res.status).toBe(1);
    expect(subjects('refs/heads/main')).toEqual(['landed meanwhile', 'trunk work', 'init']);
    expect(git(clone, 'rev-parse', 'main')).toBe(localBefore);
    expect(git(clone, 'branch', '--show-current')).toBe('main');
    expect(git(clone, 'branch', '--list', 'land/*')).toBe('');
  });

  it('a conflict stops with the next steps, and resumes with --continue', () => {
    git(clone, 'checkout', '-q', 'feature');
    commitFile(clone, 'trunk.txt', 'feature edits trunk.txt', 'feature side\n');
    git(clone, 'checkout', '-q', 'main');

    const stopped = runLand(['feature']);
    expect(stopped.status).toBe(1);
    expect(stopped.output).toContain('trunk.txt');
    expect(stopped.output).toContain('./wf land feature --continue');
    expect(stopped.output).toContain('git rebase --abort');

    fs.writeFileSync(path.join(clone, 'trunk.txt'), 'resolved\n');
    git(clone, 'add', 'trunk.txt');
    git(clone, ...AUTHOR, 'rebase', '--continue');

    const resumed = runLand(['feature', '--continue']);
    expect(resumed.output).toContain('check passed');
    expect(resumed.status).toBe(0);
    expect(subjects('refs/heads/main')).toEqual(['feature edits trunk.txt', 'feature work', 'trunk work', 'init']);
    expect(git(clone, 'branch', '--show-current')).toBe('main');
    expect(git(clone, 'branch', '--list', 'land/*')).toBe('');
  });

  it('a conflict can be abandoned with the printed commands', () => {
    git(clone, 'checkout', '-q', 'feature');
    commitFile(clone, 'trunk.txt', 'feature edits trunk.txt', 'feature side\n');
    git(clone, 'checkout', '-q', 'main');
    const localMaster = git(clone, 'rev-parse', 'main');

    expect(runLand(['feature']).status).toBe(1);
    git(clone, 'rebase', '--abort');
    git(clone, 'checkout', '-q', 'main');
    git(clone, 'branch', '-D', 'land/feature');

    expect(git(clone, 'rev-parse', 'main')).toBe(localMaster);
    expect(git(clone, 'status', '--porcelain')).toBe('');
  });

  it('resolves a conflict confined to a spec table Status cell from the ticket files', () => {
    const spec = (a: string, b: string) =>
      `# Plan\n\n| # | Ticket | Blocked by | Status |\n|---|---|---|---|\n| 01 | [One](issues/01-one.md) | None | ${a} |\n| 02 | [Two](issues/02-two.md) | None | ${b} |\n`;
    const ticket = (status: string) => `# Ticket\n\n**Status:** ${status}\n`;
    // Base on origin/main: both ready.
    git(other, 'pull', '-q', 'origin', 'main');
    commitFile(other, 'docs/plans/p/spec.md', 'plan', spec('ready-for-agent', 'ready-for-agent'));
    commitFile(other, 'docs/plans/p/issues/01-one.md', 'ticket 1', ticket('ready-for-agent'));
    commitFile(other, 'docs/plans/p/issues/02-two.md', 'ticket 2', ticket('ready-for-agent'));
    git(other, 'push', '-q', 'origin', 'main');
    git(clone, 'fetch', '-q', 'origin');
    // The branch finishes ticket 2, cut from that base; then main finishes ticket 1.
    git(clone, 'checkout', '-q', '-b', 'p-02', 'origin/main');
    commitFile(clone, 'docs/plans/p/issues/02-two.md', 'P 02: done', ticket('done (on branch p-02)'));
    commitFile(clone, 'docs/plans/p/spec.md', 'P 02: row', spec('ready-for-agent', 'done'));
    commitFile(other, 'docs/plans/p/issues/01-one.md', 'P 01: done', ticket('done (merged)'));
    commitFile(other, 'docs/plans/p/spec.md', 'P 01: row', spec('done', 'ready-for-agent'));
    git(other, 'push', '-q', 'origin', 'main');
    git(clone, 'checkout', '-q', 'main');

    const res = runLand(['p-02']);

    expect(res.output).toContain('Status cells');
    expect(res.status).toBe(0);
    expect(git(origin, 'show', 'refs/heads/main:docs/plans/p/spec.md')).toBe(spec('done', 'done').trim());
  });
});
