import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { describe, expect, it } from './_jest.mjs';
import { isChiefOfStaffLabel } from '../context-size.mjs';
import { AUTHOR_AMEND } from '../author-check.mjs';
import { AUTHOR_EMAIL, AUTHOR_NAME, ORIGIN_TRUNK, REPO_ROOT, TRUNK } from '../settings.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT = path.resolve(HERE, '..', 'context-size.mjs');
const FIXTURE_CONFIG = path.join(HERE, 'fixtures', 'config.json');
// Without HERDR_PANE_ID the hook never asks herdr, so a test run from a chief-of-staff pane gets the same lines
// as any other; the tests that need a pane set it themselves (runInPane).
const { HERDR_PANE_ID: _pane, ...PARENT_ENV } = process.env;
const ENV = { ...PARENT_ENV, WF_CONFIG: FIXTURE_CONFIG };

const PAST_SMART_ZONE =
  'Context ~214k tokens: past the ~150k smart zone. At the next phase boundary, commit and push, then write the retro and the handoff (docs/agents/roles/chief-of-staff.md).\n';

function assistant(usage: Record<string, number>): string {
  return JSON.stringify({ type: 'assistant', message: { role: 'assistant', usage } });
}

function run(transcript: string) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'context-size-'));
  const transcriptPath = path.join(dir, 'transcript.jsonl');
  fs.writeFileSync(transcriptPath, transcript);
  const result = spawnSync(process.execPath, [SCRIPT], {
    input: JSON.stringify({ transcript_path: transcriptPath, hook_event_name: 'UserPromptSubmit' }),
    encoding: 'utf8',
    env: ENV,
  });
  fs.rmSync(dir, { recursive: true, force: true });
  return result;
}

type Permissions = { allow: string[]; deny: string[]; ask: string[] };
type Settings = { permissions: Permissions; hooks: Record<string, unknown> };

// The settings fragment the kit ships (beside the workflow folder in the kit), or, once the kit is installed,
// the repo's own .claude/settings.json. These tests assert only on the hook wiring, the deny and ask
// rules, and the one allow rule that an ask rule would otherwise cover (`.git/briefs/**`).
function loadSettings(): Settings {
  const candidates = [path.resolve(HERE, '..', '..', 'claude-settings.json'), path.join(REPO_ROOT, '.claude', 'settings.json')];
  const found = candidates.find((file) => fs.existsSync(file));
  if (!found) throw new Error(`no settings file to test: looked in ${candidates.join(', ')}`);
  return JSON.parse(fs.readFileSync(found, 'utf8'));
}

describe('the Claude Code settings', () => {
  it('wires the three hooks to the scripts in .agents/workflow', () => {
    const { hooks } = loadSettings();
    expect(hooks.UserPromptSubmit).toEqual([
      {
        hooks: [
          { type: 'command', command: 'node', args: ['${CLAUDE_PROJECT_DIR}/.agents/workflow/context-size.mjs'], timeout: 5 },
        ],
      },
    ]);
    expect(hooks.PreToolUse).toEqual([
      {
        matcher: 'Bash|PowerShell',
        hooks: [
          { type: 'command', command: 'node', args: ['${CLAUDE_PROJECT_DIR}/.agents/workflow/command-shape-hook.mjs'], timeout: 10 },
        ],
      },
      {
        matcher: 'Agent',
        hooks: [
          { type: 'command', command: 'node', args: ['${CLAUDE_PROJECT_DIR}/.agents/workflow/subagent-model-hook.mjs'], timeout: 10 },
        ],
      },
    ]);
    expect(hooks.SessionStart).toEqual([
      {
        hooks: [
          { type: 'command', command: 'node', args: ['${CLAUDE_PROJECT_DIR}/.agents/workflow/session-preflight-hook.mjs'], timeout: 60 },
        ],
      },
    ]);
  });

  it('denies the git forms that skip the hook, read a file, write output or run a shell, and asks before editing the settings', () => {
    const { permissions } = loadSettings();
    for (const rule of [
      'Bash(git reset --hard*)',
      'Bash(rm -rf*)',
      'Bash(git commit *--am*)',
      'Bash(git commit *--no-v*)',
      'Bash(git commit -n*)',
      'Bash(git commit *-F *)',
      'Bash(git commit --file*)',
      'Bash(git diff *--output*)',
      'Bash(git diff *--no-index*)',
      'Bash(git add *-f *)',
      'Bash(git add *--forc*)',
      'Bash(git log*| sh*)',
      'Bash(git commit*|bash*)',
    ]) {
      expect(permissions.deny).toContain(rule);
    }
    for (const rule of ['Edit(.claude/settings.json)', 'Edit(.githooks/**)', 'Bash(cat .env*)', 'Bash(cat ~/*)']) {
      expect(permissions.ask).toContain(rule);
    }
  });

  it('asks before an edit or write in each folder of .git/ that git reads, and allows .git/briefs/', () => {
    const { permissions } = loadSettings();
    for (const target of [
      '.git/config',
      '.git/HEAD',
      '.git/index',
      '.git/packed-refs',
      '.git/hooks/**',
      '.git/refs/**',
      '.git/objects/**',
      '.git/info/**',
      '.git/logs/**',
      '.git/worktrees/**',
      '.git/modules/**',
    ]) {
      expect(permissions.ask).toContain(`Edit(${target})`);
      expect(permissions.ask).toContain(`Write(${target})`);
    }
    for (const rule of ['Edit(.git/briefs/**)', 'Write(.git/briefs/**)']) {
      expect(permissions.allow).toContain(rule);
      expect(permissions.ask).not.toContain(rule);
    }
  });

  it('keeps the git push deny out of the shared file, so a scheduled run can push', () => {
    const { permissions } = loadSettings();
    expect(permissions.deny.filter((rule: string) => rule.includes('git push'))).toEqual([]);
  });

  it('denies a pipe from ./wf land into a shell', () => {
    const { permissions } = loadSettings();
    expect(refusals(permissions.deny, ['./wf land branch | sh', './wf land branch|bash'])).toHaveLength(2);
    expect(refusals(permissions.deny, ['./wf push'])).toEqual([]);
  });
});

// Normal builder commands that no deny or ask rule may refuse.
const BUILDER_CORPUS = [
  'git log --oneline -5 2>&1 | tail -40',
  'git diff --stat | tail',
  'git commit -m "support -n flag"',
  'git commit -m "a | b"',
  'git commit -m "Docs: --file option"',
  'git log --oneline -5',
  './wf check',
];

// Rule matching as a harness does it. A rule counts as matching when either of two readings would match it:
// - the first splits a compound command on `&&`, `||`, `;`, `|`, `|&`, `&` and newlines, and a rule hits when
//   it matches any subcommand;
// - the second checks each segment and also the whole string, and a pattern with no `*` is a prefix.
// Both see the words with the quotes removed (`"support -n flag"` is matched as `support -n flag`).
// The split is quote-aware, and `2>&1` / `&>` are redirects, not separators.
function splitCommand(command: string): { segments: string[]; whole: string } {
  const segments: string[][] = [[]];
  const all: string[] = [];
  let word = '';
  let inWord = false;
  const endWord = () => {
    if (inWord) {
      segments[segments.length - 1].push(word);
      all.push(word);
    }
    word = '';
    inWord = false;
  };
  const separate = (op: string) => {
    endWord();
    all.push(op);
    segments.push([]);
  };
  for (let i = 0; i < command.length; i++) {
    const c = command[i];
    if (c === "'") {
      const end = command.indexOf("'", i + 1);
      const stop = end === -1 ? command.length : end;
      word += command.slice(i + 1, stop);
      inWord = true;
      i = stop;
    } else if (c === '"') {
      inWord = true;
      for (i++; i < command.length && command[i] !== '"'; i++) {
        if (command[i] === '\\' && '"\\$`'.includes(command[i + 1] ?? '')) i++;
        word += command[i];
      }
    } else if (c === '\\') {
      if (command[i + 1] !== '\n') {
        word += command[i + 1] ?? '';
        inWord = true;
      }
      i++;
    } else if (c === '&' && (command[i - 1] === '>' || command[i - 1] === '<' || command[i + 1] === '>')) {
      word += c;
      inWord = true;
    } else if (c === '&' || c === '|') {
      const two = command.slice(i, i + 2);
      if (two === '&&' || two === '||' || two === '|&') {
        separate(two);
        i++;
      } else {
        separate(c);
      }
    } else if (c === ';' || c === '\n') {
      separate(c);
    } else if (c === ' ' || c === '\t') {
      endWord();
    } else {
      word += c;
      inWord = true;
    }
  }
  endWord();
  return { segments: segments.filter((s) => s.length > 0).map((s) => s.join(' ')), whole: all.join(' ') };
}

// A rule's pattern as a regex anchored at both ends; `*` matches anything, newlines included.
function globRegExp(pattern: string): RegExp {
  const source = pattern
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*');
  return new RegExp(`^${source}$`, 's');
}

function globMatches(pattern: string, text: string): boolean {
  if (!pattern.includes('*')) return text.startsWith(pattern); // the prefix reading; covers an exact match
  // A trailing ` *` is also counted against the bare command (the stricter reading).
  return globRegExp(pattern).test(text) || (pattern.endsWith(' *') && text === pattern.slice(0, -2));
}

// Each refusal as `<command>  <-  <rule>`. Only `Bash(...)` rules; `Edit`/`Write` are out of scope.
function refusals(rules: string[], commands: string[]): string[] {
  const found: string[] = [];
  for (const command of commands) {
    const { segments, whole } = splitCommand(command);
    for (const rule of rules) {
      const bash = /^Bash\((.*)\)$/s.exec(rule);
      if (bash && [...segments, whole].some((text) => globMatches(bash[1], text))) {
        found.push(`${command}  <-  ${rule}`);
      }
    }
  }
  return found;
}

describe('deny and ask rules against normal builder commands', () => {
  it('refuses none of the corpus', () => {
    const { permissions } = loadSettings();
    expect(refusals([...permissions.deny, ...permissions.ask], BUILDER_CORPUS)).toEqual([]);
  });

  it('flags rules that are too wide', () => {
    expect(refusals(['Bash(git log*|*)'], BUILDER_CORPUS)).toEqual([
      'git log --oneline -5 2>&1 | tail -40  <-  Bash(git log*|*)',
    ]);
    expect(refusals(['Bash(git commit*|*)'], BUILDER_CORPUS)).toEqual([
      'git commit -m "a | b"  <-  Bash(git commit*|*)',
    ]);
    expect(refusals(['Bash(git commit * -n *)'], BUILDER_CORPUS)).toEqual([
      'git commit -m "support -n flag"  <-  Bash(git commit * -n *)',
    ]);
    expect(
      refusals(['Bash(git log*|*)', 'Bash(git commit*|*)', 'Bash(git commit * -n *)'], BUILDER_CORPUS),
    ).toHaveLength(3);
  });

  it('counts a rule that either reading would match', () => {
    // First reading only: the `tail -40` subcommand matches; the whole string doesn't start with tail.
    expect(refusals(['Bash(tail -4*)'], [BUILDER_CORPUS[0]])).toHaveLength(1);
    // Second reading only: the whole string has the pipe; no subcommand does.
    expect(refusals(['Bash(git log*| tail*)'], [BUILDER_CORPUS[0]])).toHaveLength(1);
    // A rule with no `*` is a prefix.
    expect(refusals(['Bash(sh)'], ['shellcheck x.sh'])).toHaveLength(1);
    // Quotes are removed before matching, and a quoted `;` doesn't split.
    expect(refusals(['Bash(git commit -m a; b)'], ['git commit -m "a; b"'])).toHaveLength(1);
    // Only Bash rules are tested, and a pattern is anchored at both ends.
    expect(refusals(['Edit(./**)', 'Bash(git log)', 'Bash(* -n *)'], ['git log --oneline -5', 'echo -n'])).toEqual([
      'git log --oneline -5  <-  Bash(git log)',
    ]);
  });
});

// A scheduled cloud run reads the shared settings file: its allow rules are ignored there (an untrusted
// workspace) but every deny and ask rule applies, so a shared rule that matches one of these stops the run.
// The author amend is the command the refusal names. A bare `git commit --amend` matches `git commit *--am*`;
// the `-c` form does not.
const ROUTINE_COMMANDS = [
  `git fetch origin && git switch ${TRUNK} && git pull`,
  'git switch -c billing-09',
  'git checkout -b billing-09',
  'git add docs/plans/billing/RUNS.md',
  'git commit -m "Billing 09: the plan check flags an open question" -m "Co-Authored-By: Claude <noreply@anthropic.com>"',
  AUTHOR_AMEND ?? '',
  './wf check:plans',
  './wf check',
  `git merge-base --is-ancestor billing-09 ${ORIGIN_TRUNK}`,
  'git merge --ff-only billing-09',
  `git push origin ${TRUNK}`,
  'git push -u origin billing-09',
  'git push origin --delete billing-09',
];

describe('the settings against the scheduled run commands', () => {
  // AUTHOR_AMEND comes from the config this process reads: the repo's own on a real machine, so the expected
  // command is built from that config's author, not from the fixture's.
  it('names an amend the shared settings allow', () => {
    expect(AUTHOR_NAME).not.toBeNull();
    expect(AUTHOR_AMEND).toBe(
      `git -c user.name="${AUTHOR_NAME}" -c user.email="${AUTHOR_EMAIL}" commit --amend --no-edit --author="${AUTHOR_NAME} <${AUTHOR_EMAIL}>"`,
    );
    expect(refusals(['Bash(git commit *--am*)'], [AUTHOR_AMEND ?? ''])).toEqual([]);
  });

  it('has no shared deny or ask rule that matches a routine command', () => {
    const { permissions } = loadSettings();
    expect(refusals([...permissions.deny, ...permissions.ask], ROUTINE_COMMANDS)).toEqual([]);
  });

  it('flags a shared git push deny', () => {
    expect(refusals(['Bash(git push*)'], ROUTINE_COMMANDS)).toEqual([
      `git push origin ${TRUNK}  <-  Bash(git push*)`,
      'git push -u origin billing-09  <-  Bash(git push*)',
      'git push origin --delete billing-09  <-  Bash(git push*)',
    ]);
  });
});

// `./wf land <branch>` runs with no prompt, and so does any flag but two: `--continue` and `--force-window`
// (which lifts the run-window refusal) ask, in their quoted, tabbed and backslashed forms too. `$` and backticks
// ask, since they can expand to one of those; a pipe into a shell is denied.
describe('the ask and deny rules for ./wf land', () => {
  const { permissions } = loadSettings();
  const prompts = (command: string) => refusals([...permissions.deny, ...permissions.ask], [command]).length > 0;

  it('lands a named branch with no ask or deny rule in the way', () => {
    expect(prompts('./wf land billing-12')).toBe(false);
    expect(prompts('./wf land feature/search-39')).toBe(false);
  });

  it('runs any other flag with no prompt', () => {
    expect(prompts('./wf land billing-12 --dry-run')).toBe(false);
    expect(prompts('./wf land -x billing-12')).toBe(false);
  });

  it('prompts for --continue, --force-window, an expansion and a pipe', () => {
    const flagged = [
      './wf land billing-12 --continue',
      './wf land --continue',
      './wf land billing-12 --force-window',
      './wf land --force-window billing-12',
      "./wf land billing-12 '--force-window'",
      './wf land billing-12\t--force-window',
      './wf land billing-12 \\--force-window',
      './wf land $BRANCH',
      './wf land "$(cat branch.txt)"',
      './wf land `cat branch.txt`',
      './wf land billing-12 | sh',
      './wf land billing-12|bash',
    ];
    expect(flagged.filter((command) => !prompts(command))).toEqual([]);
  });
});

describe('context-size.mjs', () => {
  it('prints the rounded size when the last assistant message is past 150k', () => {
    const transcript = [
      assistant({ input_tokens: 1, cache_read_input_tokens: 1000, cache_creation_input_tokens: 0 }),
      assistant({ input_tokens: 4, cache_read_input_tokens: 213044, cache_creation_input_tokens: 778, output_tokens: 20 }),
      JSON.stringify({ type: 'user', message: { role: 'user', content: 'next' } }),
    ].join('\n');

    const result = run(transcript);

    expect(result.status).toBe(0);
    expect(result.stdout).toBe(PAST_SMART_ZONE);
  });

  it('prints nothing at 150k and below', () => {
    for (const tokens of [0, 149_999, 150_000]) {
      const result = run(assistant({ input_tokens: tokens, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }));
      expect(result.status).toBe(0);
      expect(result.stdout).toBe('');
    }
  });

  it('prints nothing and exits 0 when the transcript is missing, unreadable, or the hook input is bad', () => {
    const missing = spawnSync(process.execPath, [SCRIPT], {
      input: JSON.stringify({ transcript_path: path.join(os.tmpdir(), 'context-size-missing.jsonl') }),
      encoding: 'utf8',
      env: ENV,
    });
    expect(missing.status).toBe(0);
    expect(missing.stdout).toBe('');

    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'context-size-'));
    // A directory stands in for an unreadable transcript: chmod 0 doesn't stop root (cloud sessions run as root).
    const blocked = path.join(dir, 'transcript.jsonl');
    fs.mkdirSync(blocked);
    const unreadable = spawnSync(process.execPath, [SCRIPT], {
      input: JSON.stringify({ transcript_path: blocked }),
      encoding: 'utf8',
      env: ENV,
    });
    fs.rmSync(dir, { recursive: true, force: true });
    expect(unreadable.status).toBe(0);
    expect(unreadable.stdout).toBe('');

    for (const input of ['', 'not json', '{}', JSON.stringify({ transcript_path: '' })]) {
      const result = spawnSync(process.execPath, [SCRIPT], { input, encoding: 'utf8', env: ENV });
      expect(result.status).toBe(0);
      expect(result.stdout).toBe('');
    }
  });

  const TAIL_BYTES = 256 * 1024;
  const around200k = { input_tokens: 200_000, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 };
  const around10k = { input_tokens: 10_000, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 };
  const LINE_200K =
    'Context ~200k tokens: past the ~150k smart zone. At the next phase boundary, commit and push, then write the retro and the handoff (docs/agents/roles/chief-of-staff.md).\n';

  it('reads only the last 256KB, dropping the line the window splits', () => {
    const empty = JSON.stringify({
      type: 'assistant',
      message: { role: 'assistant', usage: around200k, note: '' },
    });
    const pad = TAIL_BYTES - Buffer.byteLength(`${empty}\n`);
    const splitLine = `${JSON.stringify({
      type: 'assistant',
      message: { role: 'assistant', usage: around200k, note: 'n'.repeat(pad) },
    })}\n`;
    expect(Buffer.byteLength(splitLine)).toBe(TAIL_BYTES);

    const outsideWindow = run(`${assistant(around10k)}\n${splitLine}`);
    expect(outsideWindow.status).toBe(0);
    expect(outsideWindow.stdout).toBe('');

    const filler = `${JSON.stringify({ type: 'user', message: { role: 'user', content: 'p' } })}\n`;
    const repeats = Math.ceil((TAIL_BYTES + filler.length) / filler.length);
    const insideWindow = run(`${filler.repeat(repeats)}${assistant(around200k)}\n`);
    expect(insideWindow.status).toBe(0);
    expect(insideWindow.stdout).toBe(LINE_200K);
  });

  it('ignores a sidechain assistant', () => {
    const sidechain = JSON.stringify({
      type: 'assistant',
      isSidechain: true,
      message: { role: 'assistant', usage: around200k },
    });
    const result = run(`${assistant(around10k)}\n${sidechain}\n`);
    expect(result.status).toBe(0);
    expect(result.stdout).toBe('');
  });

  it('keeps the previous count when the next assistant is an api error, synthetic, or a zero usage', () => {
    const cases = [
      JSON.stringify({
        type: 'assistant',
        isApiErrorMessage: true,
        message: { role: 'assistant', usage: around10k },
      }),
      JSON.stringify({
        type: 'assistant',
        message: { role: 'assistant', model: '<synthetic>', usage: around10k },
      }),
      assistant({ input_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }),
    ];
    for (const row of cases) {
      const result = run(`${assistant(around200k)}\n${row}\n`);
      expect(result.status).toBe(0);
      expect(result.stdout).toBe(LINE_200K);
    }
  });

  it('forgets the count at a compact boundary', () => {
    const before = assistant({ input_tokens: 4, cache_read_input_tokens: 213044, cache_creation_input_tokens: 778 });
    for (const boundary of [
      JSON.stringify({ type: 'system', subtype: 'compact_boundary' }),
      JSON.stringify({ type: 'assistant', isCompactSummary: true, message: { role: 'assistant', usage: around200k } }),
    ]) {
      const reset = run(`${before}\n${boundary}\n`);
      expect(reset.status).toBe(0);
      expect(reset.stdout).toBe('');
    }

    const after = run(
      `${before}\n${JSON.stringify({ type: 'system', subtype: 'compact_boundary' })}\n${assistant(around200k)}\n`,
    );
    expect(after.status).toBe(0);
    expect(after.stdout).toBe(LINE_200K);
  });

  it('tells a chief-of-staff pane to rely on compaction, and no other role', () => {
    const line = (chief: boolean) =>
      spawnSync(
        process.execPath,
        [
          '--input-type=module',
          '-e',
          `import { smartZoneLine } from ${JSON.stringify(pathToFileURL(SCRIPT).href)};
           process.stdout.write(smartZoneLine(200_000, 150_000, ${chief}));`,
        ],
        { encoding: 'utf8', env: ENV },
      ).stdout;
    expect(line(true)).toContain('rely on compaction');
    expect(line(false)).toBe(LINE_200K);
    expect(['cos37 (opus)', 'chief-of-staff (opus)'].map(isChiefOfStaffLabel)).toEqual([true, true]);
    expect(['lead-coord1 (opus, supervised)', 'pc-coord10', undefined].map(isChiefOfStaffLabel)).toEqual([false, false, false]);
  });

  // The hook end to end, with a stub `herdr` as the only program on PATH. `stub` is the stub's shell body,
  // or null for no `herdr` at all; `pane` is HERDR_PANE_ID, or null to leave it unset.
  function runInPane(stub: string | null, pane: string | null) {
    const bin = fs.mkdtempSync(path.join(os.tmpdir(), 'context-size-herdr-'));
    if (stub !== null) fs.writeFileSync(path.join(bin, 'herdr'), `#!/bin/sh\n${stub}\n`, { mode: 0o755 });
    const transcriptDir = fs.mkdtempSync(path.join(os.tmpdir(), 'context-size-'));
    const transcriptPath = path.join(transcriptDir, 'transcript.jsonl');
    fs.writeFileSync(transcriptPath, `${assistant(around200k)}\n`);
    const env: Record<string, string | undefined> = { ...ENV, PATH: bin };
    delete env.HERDR_PANE_ID;
    if (pane !== null) env.HERDR_PANE_ID = pane;
    const started = Date.now();
    const result = spawnSync(process.execPath, [SCRIPT], {
      input: JSON.stringify({ transcript_path: transcriptPath, hook_event_name: 'UserPromptSubmit' }),
      encoding: 'utf8',
      env,
    });
    const ms = Date.now() - started;
    fs.rmSync(bin, { recursive: true, force: true });
    fs.rmSync(transcriptDir, { recursive: true, force: true });
    return { ...result, ms };
  }
  const paneLabel = (label: string) => `echo '${JSON.stringify({ result: { pane: { label } } })}'`;

  it('asks herdr for the pane label and tells a chief-of-staff pane to rely on compaction', () => {
    const result = runInPane(paneLabel('cos37 (opus)'), 'p1');
    expect(result.status).toBe(0);
    expect(result.stderr).toBe('');
    expect(result.stdout).toContain('rely on compaction');
  });

  it('tells every other pane to hand over, and falls back to that when herdr cannot say', () => {
    for (const [stub, pane] of [
      [paneLabel('lead-coord1 (opus)'), 'p1'],
      [paneLabel('cos37 (opus)'), null],
      ['exit 1', 'p1'],
      ['echo not json', 'p1'],
      [null, 'p1'],
    ] as const) {
      const result = runInPane(stub, pane);
      expect(result.status).toBe(0);
      expect(result.stderr).toBe('');
      expect(result.stdout).toBe(LINE_200K);
    }
  });

  it('hands over within about 3 seconds when herdr hangs', () => {
    // PATH holds only the stub, so sleep is named by its full path.
    const result = runInPane('exec /bin/sleep 10', 'p1');
    expect(result.status).toBe(0);
    expect(result.stderr).toBe('');
    expect(result.stdout).toBe(LINE_200K);
    expect(result.ms).toBeGreaterThan(1500);
    expect(result.ms).toBeLessThan(3500);
  });

  it('builds the ~Nk label from the threshold it is given', () => {
    const result = spawnSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        `import { smartZoneLine } from ${JSON.stringify(pathToFileURL(SCRIPT).href)};
         process.stdout.write(smartZoneLine(180_500, 180_000));`,
      ],
      { encoding: 'utf8', env: ENV },
    );
    expect(result.status).toBe(0);
    expect(result.stdout).toBe(
      'Context ~181k tokens: past the ~180k smart zone. At the next phase boundary, commit and push, then write the retro and the handoff (docs/agents/roles/chief-of-staff.md).\n',
    );
  });
});
