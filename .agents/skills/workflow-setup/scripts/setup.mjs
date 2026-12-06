#!/usr/bin/env node
// Installs (or updates) the workflow kit beside this script into a git repo.
//
//   node setup.mjs [target-dir] [--dry-run] [--force] [--skip-skills] [--skip-hooks]
//                  [--trunk <branch>] [--no-claude-settings] [--json]
//
// Safe to re-run: a file the repo has edited since the last install is left alone (unless --force), a file
// the repo owns (the queue, the Assignment, the wiki, the config) is only ever created, and everything this
// script wrote is recorded with its hash in .agents/workflow/manifest.json.
// Needs only Node (22.18 or later, for the TypeScript the ./wf commands import) and git.
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { cpus, hostname, platform, totalmem } from 'node:os';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  decide, detectCheckSteps, hash, machineKey, mergeClaudeMd, mergeClaudeSettings, mergeGitignore, mergeSection, render,
} from './lib.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const KIT = join(HERE, '..', 'kit');
const KIT_VERSION = JSON.parse(readFileSync(join(KIT, 'kit.json'), 'utf8')).version;

// Skills from mattpocock/skills the role cards name. Installed from his repo, never vendored.
const UPSTREAM = 'mattpocock/skills';
const UPSTREAM_SKILLS = [
  'ask-matt', 'chief-of-staff', 'code-review', 'codebase-design', 'diagnosing-bugs', 'domain-modeling',
  'grill-me', 'grill-with-docs', 'grilling', 'handoff', 'implement-spec', 'improve-codebase-architecture',
  'pr', 'prototype', 'research', 'retro', 'tdd', 'to-spec', 'to-tickets', 'triage', 'wayfinder', 'wizard',
  'writing-for-agents',
];
const OWN_SKILLS = ['implement-ticket', 'workflow-setup'];

// Files that belong to the repo from the moment they exist: created once, never updated by a re-run.
const ONCE = [
  /^docs\/VISION\.md$/, /^docs\/plans\//, /^docs\/agents\/assignment\.json$/, /^docs\/agents\/environments\.md$/,
  /^docs\/agents\/merge-danger\.md$/, /^docs\/agents\/standards\.md$/, /^docs\/agents\/wiki\//,
  /^\.agents\/workflow\/config\.json$/,
];
const EXECUTABLE = [/^wf$/, /^\.githooks\//];
const GITIGNORE_LINES = ['.agents/workflow/check-results/', '.agents/workflow/*.lock'];

function parseArgs(argv) {
  const opts = { target: '.', dryRun: false, force: false, skipSkills: false, skipHooks: false, claudeSettings: true, json: false, trunk: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--force') opts.force = true;
    else if (a === '--skip-skills') opts.skipSkills = true;
    else if (a === '--skip-hooks') opts.skipHooks = true;
    else if (a === '--no-claude-settings') opts.claudeSettings = false;
    else if (a === '--json') opts.json = true;
    else if (a === '--trunk') opts.trunk = argv[++i];
    else if (a === '--help' || a === '-h') opts.help = true;
    else if (a === 'init' || a === 'update') continue;
    else if (a.startsWith('--')) fail(`unknown option: ${a}`);
    else opts.target = a;
  }
  return opts;
}

function fail(msg) {
  console.error(`workflow-setup: ${msg}`);
  process.exit(1);
}

function run(cmd, args, cwd, extra = {}) {
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', ...extra });
  return { ok: r.status === 0, out: (r.stdout ?? '').trim(), err: (r.stderr ?? '').trim() };
}
const git = (root, ...args) => run('git', args, root);
const onPath = (bin) => run(process.platform === 'win32' ? 'where' : 'which', [bin], process.cwd()).ok;

function walk(dir, base = dir, out = []) {
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, base, out);
    else out.push(relative(base, p).split(sep).join('/'));
  }
  return out;
}

/** Where a kit file lands in the repo, or null for a file handled specially. */
function destOf(kitPath) {
  if (kitPath === 'kit.json' || kitPath === 'AGENTS.section.md' || kitPath === 'claude-settings.json' || kitPath === 'assignment.json') return null;
  if (kitPath.startsWith('workflow/')) return `.agents/${kitPath}`;
  if (kitPath.startsWith('githooks/')) return `.${kitPath}`;
  if (kitPath.startsWith('agents/')) return `.${kitPath}`;
  return kitPath; // docs/**, wf
}

function detect(root, opts) {
  const rootFiles = readdirSync(root);
  let pkg = null;
  try {
    pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  } catch {
    /* not a node project */
  }
  const originHead = git(root, 'symbolic-ref', '--short', 'refs/remotes/origin/HEAD');
  const current = git(root, 'symbolic-ref', '--short', 'HEAD');
  const trunk = opts.trunk ?? (originHead.ok ? originHead.out.replace(/^origin\//, '') : current.ok && current.out ? current.out : 'main');
  const remoteUrl = git(root, 'remote', 'get-url', 'origin');
  const fromUrl = remoteUrl.ok ? remoteUrl.out.replace(/\.git$/, '').split(/[/:]/).pop() : null;
  const repo = fromUrl || basename(root);
  const author = { name: git(root, 'config', 'user.name').out, email: git(root, 'config', 'user.email').out };
  const harnesses = { claude: onPath('claude'), agy: onPath('agy'), grok: onPath('grok'), codex: onPath('codex'), cursor: onPath('cursor-agent') };
  const hooksPath = git(root, 'config', '--get', 'core.hooksPath').out;
  const check = detectCheckSteps(rootFiles, pkg);
  const machine = {
    key: machineKey(hostname()),
    platform: platform(),
    cpus: cpus().length,
    ramGiB: Math.round((totalmem() / 2 ** 30) * 10) / 10,
    wsl: existsSync('/proc/sys/fs/binfmt_misc/WSLInterop'),
  };
  return { rootFiles, trunk, repo, hasRemote: remoteUrl.ok, author, harnesses, herdr: onPath('herdr'), hooksPath, check, machine, husky: existsSync(join(root, '.husky')) };
}

function buildConfig(d) {
  return {
    $comment: 'Settings the ./wf commands read. Edit here; nothing else in .agents/workflow names this repo. docs/agents/environments.md says what each part is for.',
    kitVersion: KIT_VERSION,
    repo: d.repo,
    trunk: d.trunk,
    remote: 'origin',
    author: d.author.name || d.author.email ? d.author : null,
    check: { install: d.check.install, steps: d.check.steps },
    secretsFiles: d.rootFiles.includes('.env') ? ['.env'] : [],
    runSchedule: { timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', starts: [], marginMinutes: 15, allowanceMinutes: 120 },
    herdr: { workspace: d.repo },
    handoffLintFrom: today(),
    smartZoneTokens: 150000,
    preflight: { ports: [], env: { file: '.env', required: [], optional: [] }, nodeMajor: null, peers: [] },
  };
}

function today() {
  return new Date().toLocaleDateString('en-CA');
}

function buildAssignment(d) {
  const kit = JSON.parse(readFileSync(join(KIT, 'assignment.json'), 'utf8'));
  kit.machines = {
    [d.machine.key]: {
      note: `${d.machine.platform}${d.machine.wsl ? ' (WSL)' : ''}, ${d.machine.cpus} CPUs, ${d.machine.ramGiB} GiB RAM.`,
      dispatch: { trustSlotWaitMs: 60000, trustingTimeoutMs: 30000 },
      capacity: { minAvailableAfterStartGiB: 1.5, maxLoadPerCpu: 1 },
    },
  };
  return kit;
}

function tallyRows(assignment) {
  const rows = [];
  for (const [role, value] of Object.entries(assignment.contexts?.local ?? {})) {
    for (const row of Array.isArray(value) ? value : [value]) {
      if (!row.rung) continue;
      rows.push(`| \`${role}\` / \`${row.harness}\` / \`${row.model}\` / \`${row.effort}\` | \`${row.rung}\` | 0 | {{DATE}} |`);
    }
  }
  return rows.join('\n');
}

function vars(d, assignment, today) {
  const steps = d.check.steps.length
    ? d.check.steps.map((s) => `- \`${s.name}\`: \`${s.cmd}\`${s.preCommit ? ' (also in the pre-commit hook, when code is staged)' : ''}`).join('\n')
    : '- None yet. Add this repo\'s build, lint and test commands to `check.steps`: until then `./wf check` checks only the plans and the agent files.';
  const m = d.machine;
  return {
    REPO: d.repo,
    TRUNK: d.trunk,
    DATE: today,
    KIT_VERSION: `kit ${KIT_VERSION}`,
    CHECK_STEPS: steps,
    RUNTIME_CHECKS: '_Not written yet._ Say here how the project is started, what a check looks at, and how to stop what was started. Until this is written the Runtime check role stays `planned`.',
    MACHINE_SECTIONS: `### ${m.key}\n\n${m.platform}${m.wsl ? ' (WSL)' : ''}, ${m.cpus} CPUs, ${m.ramGiB} GiB RAM. First session here: ${today}.\n\n- Harnesses found on the PATH: ${Object.entries(d.harnesses).filter(([, v]) => v).map(([k]) => `\`${k}\``).join(', ') || 'none'}. Herdr: ${d.herdr ? 'yes' : 'no'}.\n- _Add what this machine can and cannot run, and the traps found here._`,
    ONE_WAY_DOORS: '- anything that rewrites or deletes stored user data, or migrates a database with no way back;\n- a change to a public contract others depend on (an API, a file format, a published package version);\n- a deploy or release;\n- a change that loosens permissions or touches secrets.\n\n_These four are the starting list. Replace them with what is true of this project._',
    STANDARDS_SOURCES: ['docs/VISION.md', 'GLOSSARY.md', 'CODING_STANDARDS.md', 'CONTRIBUTING.md']
      .filter((f) => f === 'docs/VISION.md' || d.rootFiles.includes(f))
      .map((f) => `- \`${f}\`${f === 'docs/VISION.md' ? ', "Principles": the house rules.' : f === 'GLOSSARY.md' ? ': the project\'s vocabulary.' : ''}`)
      .join('\n'),
    TALLY_ROWS: tallyRows(assignment).replaceAll('{{DATE}}', today),
  };
}

function readOr(path) {
  return existsSync(path) ? readFileSync(path, 'utf8') : null;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 11).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
    return;
  }
  const major = Number(process.versions.node.split('.')[0]);
  const minor = Number(process.versions.node.split('.')[1]);
  const nodeOk = major > 22 || (major === 22 && minor >= 18);

  const top = run('git', ['rev-parse', '--show-toplevel'], resolve(opts.target));
  if (!top.ok) fail(`not inside a git repo: ${resolve(opts.target)}. Run \`git init\` first.`);
  const root = top.out;
  const d = detect(root, opts);
  const day = today();
  const manifestPath = join(root, '.agents/workflow/manifest.json');
  const manifest = JSON.parse(readOr(manifestPath) ?? '{"files":{}}');
  const assignment = buildAssignment(d);
  const v = vars(d, assignment, manifest.installedAt ?? day);

  const actions = []; // { dest, action, text?, mode? }
  const newManifest = { kitVersion: KIT_VERSION, installedAt: manifest.installedAt ?? day, updatedAt: day, files: {} };

  const consider = (dest, newText, { once = ONCE.some((re) => re.test(dest)) } = {}) => {
    const destText = readOr(join(root, dest));
    const recordedHash = manifest.files?.[dest];
    const action = decide({ destText, newText, recordedHash, once, force: opts.force });
    actions.push({ dest, action, text: newText });
    if (action === 'create' || action === 'update' || action === 'force' || action === 'same') newManifest.files[dest] = hash(newText);
    else if (recordedHash) newManifest.files[dest] = recordedHash;
  };

  for (const kitPath of walk(KIT)) {
    const dest = destOf(kitPath);
    if (!dest) continue;
    const raw = readFileSync(join(KIT, kitPath), 'utf8');
    consider(dest, dest.endsWith('.md') ? render(raw, v) : raw);
  }
  consider('.agents/workflow/config.json', `${JSON.stringify(buildConfig(d), null, 2)}\n`);
  consider('docs/agents/assignment.json', `${JSON.stringify(assignment, null, 2)}\n`);

  // Merged files: the repo's own content stays, ours goes in beside it.
  const merged = [];
  const mergeFile = (dest, next) => {
    const before = readOr(join(root, dest));
    if (before === next) return merged.push({ dest, action: 'same' });
    merged.push({ dest, action: before == null ? 'create' : 'merge', text: next });
  };
  const section = render(readFileSync(join(KIT, 'AGENTS.section.md'), 'utf8'), v);
  mergeFile('AGENTS.md', mergeSection(readOr(join(root, 'AGENTS.md')), section, d.repo));
  mergeFile('CLAUDE.md', mergeClaudeMd(readOr(join(root, 'CLAUDE.md'))));
  mergeFile('.gitignore', mergeGitignore(readOr(join(root, '.gitignore')), GITIGNORE_LINES));
  if (opts.claudeSettings) {
    const kitSettings = JSON.parse(readFileSync(join(KIT, 'claude-settings.json'), 'utf8'));
    let existing = null;
    try {
      existing = JSON.parse(readOr(join(root, '.claude/settings.json')) ?? 'null');
    } catch {
      fail('.claude/settings.json is not valid JSON. Fix it, or pass --no-claude-settings.');
    }
    const next = `${JSON.stringify(mergeClaudeSettings(existing, kitSettings), null, 2)}\n`;
    mergeFile('.claude/settings.json', next);
  }

  const notes = [];
  if (!nodeOk) notes.push(`Node ${process.versions.node} is older than 22.18: the ./wf commands import TypeScript and need 22.18 or later.`);
  if (!d.author.name || !d.author.email) notes.push('git has no user.name or user.email here: the commit-author guardrail is off until `author` is set in .agents/workflow/config.json.');
  if (!d.hasRemote) notes.push('No `origin` remote: ./wf push and ./wf land have nothing to push to until one is added.');
  if (!d.check.steps.length) notes.push('No check steps were detected: add this repo\'s build, lint and test commands to `check.steps` in .agents/workflow/config.json.');
  if (!d.herdr) notes.push('herdr is not on the PATH: ./wf dispatch needs it to run agents side by side on this machine (docs/agents/herdr.md).');
  else {
    // Herdr tells an agent's working from idle through a hook per harness. Name the ones that are missing.
    const kinds = { claude: 'claude', agy: 'antigravity-cli', grok: 'grok', codex: 'codex', cursor: 'cursor' };
    const status = run('herdr', ['integration', 'status'], root).out;
    const missing = Object.entries(kinds)
      .filter(([bin, kind]) => d.harnesses[bin] && new RegExp(`^${kind}: not installed`, 'm').test(status))
      .map(([, kind]) => kind);
    if (missing.length) notes.push(`Herdr has no hook for: ${missing.join(', ')}. Run \`herdr integration install <name>\` for each, or Herdr cannot tell when that agent is done (docs/agents/herdr.md).`);
    notes.push(`Agents for this repo run in the Herdr workspace labeled \`${d.repo}\` (herdr.workspace in .agents/workflow/config.json). Create or rename one to match before the first ./wf dispatch.`);
  }

  // The git hook.
  let hookAction = 'skip';
  if (!opts.skipHooks) {
    if (!d.hooksPath) hookAction = 'set';
    else if (d.hooksPath === '.githooks') hookAction = 'same';
    else {
      hookAction = 'foreign';
      notes.push(`core.hooksPath is already \`${d.hooksPath}\`: it was left alone. Call \`./wf pre-commit\` from that pre-commit hook so the plan check and the fast checks still run.`);
    }
  }

  // Apply.
  const write = (dest, text) => {
    const full = join(root, dest);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, text);
    if (EXECUTABLE.some((re) => re.test(dest))) chmodSync(full, 0o755);
  };
  if (!opts.dryRun) {
    for (const a of actions) if (['create', 'update', 'force'].includes(a.action)) write(a.dest, a.text);
    for (const m of merged) if (m.action !== 'same') write(m.dest, m.text);
    if (hookAction === 'set') git(root, 'config', 'core.hooksPath', '.githooks');
    write('.agents/workflow/manifest.json', `${JSON.stringify(newManifest, null, 2)}\n`);
  }

  // Skills.
  const skills = { upstream: 'skipped', own: 'skipped' };
  if (!opts.skipSkills && !opts.dryRun) {
    const present = (s) => existsSync(join(root, '.agents/skills', s)) || existsSync(join(root, '.claude/skills', s));
    const env = { ...process.env, DISABLE_TELEMETRY: '1', DO_NOT_TRACK: '1' };
    const ownMissing = OWN_SKILLS.filter((s) => !present(s));
    const pkgRoot = resolve(HERE, '..', '..', '..');
    const fromPackage = existsSync(join(pkgRoot, 'skills', 'workflow-setup', 'SKILL.md'));
    if (!ownMissing.length) skills.own = 'present';
    else if (fromPackage) {
      const r = run('npx', ['--yes', 'skills', 'add', pkgRoot, '--skill', ...ownMissing, '-y'], root, { env });
      skills.own = r.ok ? `installed ${ownMissing.join(', ')}` : 'failed';
      if (!r.ok) notes.push(`Could not install this kit's own skills (${ownMissing.join(', ')}): ${r.err.split('\n').pop()}`);
    }
    const missing = UPSTREAM_SKILLS.filter((s) => !present(s));
    if (!missing.length) skills.upstream = 'present';
    else {
      const r = run('npx', ['--yes', 'skills', 'add', UPSTREAM, '--skill', ...missing, '-y'], root, { env });
      const still = UPSTREAM_SKILLS.filter((s) => !present(s));
      skills.upstream = still.length ? `missing ${still.join(', ')}` : `installed ${missing.length}`;
      if (still.length) notes.push(`These skills from ${UPSTREAM} are not installed (offline, or renamed upstream): ${still.join(', ')}. Retry: npx skills add ${UPSTREAM} --skill ${still.join(' ')} -y`);
      else if (!r.ok) notes.push(`npx skills add ${UPSTREAM} reported an error but the skills are present.`);
    }
  }

  // Report.
  const all = [...actions, ...merged];
  const count = (k) => all.filter((a) => a.action === k).length;
  const kept = all.filter((a) => a.action === 'keep-edited' || a.action === 'keep-existing');
  if (opts.json) {
    console.log(JSON.stringify({ root, kitVersion: KIT_VERSION, dryRun: opts.dryRun, detected: d, actions: all.map(({ dest, action }) => ({ dest, action })), hook: hookAction, skills, notes }, null, 2));
    return;
  }
  const label = { create: 'create', update: 'update', force: 'update (forced)', merge: 'merge', 'keep-edited': 'keep (edited here)', 'keep-existing': 'keep (already here, not ours)' };
  // The ./wf tooling is a hundred files: a first install names the folder once, not each file.
  const tooling = (a) => a.action === 'create' && a.dest.startsWith('.agents/workflow/') && a.dest !== '.agents/workflow/config.json';
  for (const a of all) if (label[a.action] && !tooling(a)) console.log(`${label[a.action].padEnd(30)} ${a.dest}`);
  const toolingCount = all.filter(tooling).length;
  if (toolingCount) console.log(`${'create'.padEnd(30)} .agents/workflow/ (${toolingCount} files: the ./wf commands and their tests)`);
  console.log('');
  console.log(`workflow-setup ${KIT_VERSION}${opts.dryRun ? ' (dry run, nothing written)' : ''}: ${d.repo}, trunk ${d.trunk}, ${d.check.stack} stack.`);
  console.log(`  ${count('create')} created, ${count('update') + count('force')} updated, ${count('merge')} merged, ${kept.length} kept, ${count('same') + count('keep-owned')} unchanged.`);
  console.log(`  hook: ${{ set: 'core.hooksPath set to .githooks', same: 'core.hooksPath already .githooks', foreign: `left as ${d.hooksPath}`, skip: 'skipped' }[hookAction]}.  skills: own ${skills.own}, ${UPSTREAM} ${skills.upstream}.`);
  if (kept.length) {
    console.log('\nKept as they are (compare with the kit\'s copy under .agents/skills/workflow-setup/kit/, or re-run with --force):');
    for (const a of kept) console.log(`  ${a.dest}`);
  }
  if (notes.length) {
    console.log('\nNotes:');
    for (const n of notes) console.log(`  - ${n}`);
  }
  if (!opts.dryRun) {
    console.log('\nNext: finish the setup with an agent. In Claude Code: /workflow-setup  (other harnesses: "follow .agents/skills/workflow-setup/SKILL.md").');
    console.log('It fills in what only reading this repo can: the check steps, the machine notes, the one-way doors, and the first handoff.');
  }
}

main();
