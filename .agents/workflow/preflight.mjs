#!/usr/bin/env node
// Session preflight: `./wf preflight`. Run at the start of every session, cloud or local, before touching the
// code. It changes nothing in the working tree; the only write is `git fetch` updating the remote's refs. Each check
// prints one line (OK, INFO, WARN or FAIL); the last line is "Preflight OK" or "Fix first:" with the failures, and the
// exit code is 1 when anything failed.
//
// Test hooks (env vars): PREFLIGHT_ENV sets the environment kind (`cloud` or `local`) instead of detecting it;
// PREFLIGHT_REMOTE fetches another remote or URL instead of the configured one (use a bad one to see the failure
// path); PREFLIGHT_FETCH_TIMEOUT_MS changes the fetch timeout (default 20000). The fetch itself (prompts off, the
// borrowed credential helper in WSL, the timeout, the FETCH_HEAD check) is git-remote.mjs, shared with `./wf push`.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';

import { fetchRemote, isWSL } from './git-remote.mjs';
import { portInUse } from './port-in-use.mjs';
import { repoRoot } from './repo-root.mjs';
import { ORIGIN_TRUNK, PREFLIGHT, REMOTE, REPO_NAME, RUN_SCHEDULE, USER_AUTHOR, machineKey } from './settings.mjs';

const MIN_NODE = [22, 18];

const results = [];
const report = (level, name, detail) => {
  results.push({ level, name, detail });
  console.log(`${level.padEnd(4)}  ${name}: ${detail}`);
};

function git(args, opts = {}) {
  const r = spawnSync('git', args, { cwd: root, encoding: 'utf8', ...opts });
  return { ok: r.status === 0, out: (r.stdout ?? '').trim(), err: (r.stderr ?? '').trim() };
}

function safeRead(file) {
  try { return fs.readFileSync(file, 'utf8'); } catch { return ''; }
}

/** True when an executable called `bin` is in a PATH folder. */
function onPath(bin) {
  const names = process.platform === 'win32' ? [bin, `${bin}.exe`, `${bin}.cmd`] : [bin];
  for (const dir of (process.env.PATH ?? '').split(path.delimiter)) {
    if (!dir) continue;
    for (const name of names) {
      try {
        fs.accessSync(path.join(dir, name), fs.constants.X_OK);
        if (fs.statSync(path.join(dir, name)).isFile()) return true;
      } catch { /* not here */ }
    }
  }
  return false;
}

// ---- repo ----

const rootProbe = spawnSync('git', ['rev-parse', '--show-toplevel'], {
  encoding: 'utf8',
  ...(process.env.WF_REPO_ROOT ? { cwd: repoRoot() } : {}),
});
if (rootProbe.status !== 0) {
  console.log('FAIL  repo: not inside a git checkout');
  console.log(`Fix first: run this from a checkout of ${REPO_NAME}.`);
  process.exit(1);
}
const root = rootProbe.stdout.trim();

// ---- environment ----

const machine = process.env.ASSIGNMENT_MACHINE || machineKey(os.hostname());

function detectEnvironment() {
  const forced = process.env.PREFLIGHT_ENV;
  if (forced) return { kind: forced, why: forced === 'local' ? machine : 'PREFLIGHT_ENV' };
  for (const name of ['CLAUDE_CODE_REMOTE', 'CODESPACES', 'CI']) {
    if (process.env[name]) return { kind: 'cloud', why: name };
  }
  return { kind: 'local', why: machine };
}
const env = detectEnvironment();
const shell = process.platform === 'win32'
  ? (process.env.PSModulePath && !process.env.SHELL ? 'PowerShell or cmd' : process.env.SHELL ?? 'cmd')
  : path.basename(process.env.SHELL ?? 'sh');
const osName = isWSL ? `WSL (${os.release()})` : `${process.platform} ${os.release()}`;
report('OK', 'environment', `${env.kind} (${env.why}) · host ${os.hostname()} · ${osName} · shell ${shell}`);

if (env.kind === 'local') {
  try {
    const { assignmentPath, loadAssignment } = await import('./assignment.ts');
    const file = assignmentPath(root);
    if (fs.existsSync(file) && !(machine in loadAssignment(file).machines)) {
      report('WARN', 'machine', `new machine: add ${machine} under machines in docs/agents/assignment.json and give it a section in docs/agents/environments.md`);
    }
  } catch (e) {
    report('WARN', 'machine', `not checked: ${e.message}`);
  }
}

// ---- git identity ----
// Local sessions cannot commit without both keys. Cloud sessions pass the author with -c, so a miss there is WARN.

try {
  const { gitIdentityLine } = await import('./preflight-git-identity.ts');
  const readGitConfig = (key) => {
    const r = git(['config', '--get', key]);
    return r.ok ? r.out : '';
  };
  const identity = gitIdentityLine(readGitConfig, env.kind);
  report(identity.level, 'git identity', identity.detail);
  const name = readGitConfig('user.name').trim();
  const email = readGitConfig('user.email').trim();
  if (USER_AUTHOR && name && email && `${name} <${email}>` !== USER_AUTHOR) {
    report('WARN', 'git author', `the configured git identity is not the one this repo allows (${USER_AUTHOR}): set user.name and user.email to match, or commits are refused`);
  }
} catch (e) {
  report('WARN', 'git identity', `not checked: ${e.message}`);
}

// ---- fetch ----

const remote = process.env.PREFLIGHT_REMOTE || REMOTE;
const hasRemote = Boolean(process.env.PREFLIGHT_REMOTE) || git(['remote']).out.length > 0;
let fetchOk = false;
if (!hasRemote) {
  report('INFO', `fetch ${remote}`, 'this repo has no remote: nothing to fetch');
} else {
  const timeoutMs = Number(process.env.PREFLIGHT_FETCH_TIMEOUT_MS) || 20000;
  const fetched = await fetchRemote(root, remote, timeoutMs);
  fetchOk = fetched.ok;
  // The WSL note lives in a .ts helper. Load it like the other helpers: a Node that cannot import .ts
  // still prints the fetch result (preflight-origin.ts).
  let fetchDetail = fetched.detail;
  try {
    const { fetchOriginDetail } = await import('./preflight-origin.ts');
    fetchDetail = fetchOriginDetail(fetched.detail, fetched.via);
  } catch { /* helper did not load */ }
  report(fetchOk ? 'OK' : 'FAIL', `fetch ${remote}`, fetchDetail);
}

// ---- branch ----

const branch = git(['branch', '--show-current']).out;
const head = git(['rev-parse', '--short', 'HEAD']).out;
const stale = fetchOk ? '' : ' (as of the last fetch that worked)';
if (!branch) {
  report('WARN', 'branch', `detached HEAD at ${head || 'no commits yet'}`);
} else {
  report('OK', 'branch', `${branch} at ${head || 'no commits yet'}`);
}

if (hasRemote) {
  const compareTo = [...new Set([branch && `${REMOTE}/${branch}`, ORIGIN_TRUNK].filter(Boolean))];
  for (const ref of compareTo) {
    if (!git(['rev-parse', '--verify', '--quiet', ref]).ok) {
      report(ref === ORIGIN_TRUNK ? 'WARN' : 'OK', `vs ${ref}`, ref === ORIGIN_TRUNK ? 'ref not found: fetch first' : 'not pushed yet');
      continue;
    }
    const [ahead, behind] = git(['rev-list', '--left-right', '--count', `HEAD...${ref}`]).out.split(/\s+/).map(Number);
    const short = git(['rev-parse', '--short', ref]).out;
    const detail = `${ahead} ahead, ${behind} behind (${ref} is ${short})${stale}`;
    report(behind > 0 ? 'WARN' : 'OK', `vs ${ref}`, behind > 0 ? `${detail}: run ./wf pull` : detail);
  }
}

// ---- working tree ----

// Raw stdout: porcelain lines start with a status column that may be a space, so don't trim the front.
const status = (spawnSync('git', ['status', '--porcelain=v1', '--untracked-files=normal'], { cwd: root, encoding: 'utf8' }).stdout ?? '').trimEnd();
if (!status) {
  report('OK', 'working tree', 'clean');
} else {
  const lines = status.split(/\r?\n/);
  const untracked = lines.filter((l) => l.startsWith('??')).map((l) => l.slice(3));
  const changed = lines.filter((l) => !l.startsWith('??')).map((l) => l.slice(3));
  const list = (files) => (files.length > 6 ? `${files.slice(0, 6).join(', ')} +${files.length - 6} more` : files.join(', '));
  if (changed.length) report('WARN', 'uncommitted', `${changed.length}: ${list(changed)}`);
  if (untracked.length) report('WARN', 'untracked', `${untracked.length}: ${list(untracked)}`);
}

// ---- node ----

{
  const [major, minor] = process.versions.node.split('.').map(Number);
  const tooOld = major < MIN_NODE[0] || (major === MIN_NODE[0] && minor < MIN_NODE[1]);
  if (tooOld) {
    report('WARN', 'node', `v${process.versions.node} (the ./wf commands need ${MIN_NODE.join('.')} or newer)`);
  } else if (PREFLIGHT.nodeMajor !== null && major !== PREFLIGHT.nodeMajor) {
    report('WARN', 'node', `v${process.versions.node} (repo expects ${PREFLIGHT.nodeMajor})`);
  } else {
    report('OK', 'node', `v${process.versions.node}`);
  }
}

// ---- deps (npm repos only) ----

function readLockfile(rel) {
  const file = path.join(root, rel);
  if (!fs.existsSync(file)) return { absent: true };
  try { return { lock: JSON.parse(fs.readFileSync(file, 'utf8')) }; } catch (e) { return { error: `${rel} won't parse (${e.message})` }; }
}
if (fs.existsSync(path.join(root, 'package-lock.json'))) {
  try {
    // Imported here, not at the top: a Node too old to run TypeScript gets a WARN on this line, not a crash.
    const { depsLine } = await import('./preflight-deps.ts');
    const lock = readLockfile('package-lock.json');
    const hidden = readLockfile(path.join('node_modules', '.package-lock.json'));
    if (lock.error || hidden.error) report('WARN', 'deps', `${lock.error ?? hidden.error}: run npm install`);
    else {
      const { level, detail } = depsLine(lock.lock, hidden.lock);
      report(level, 'deps', detail);
    }
  } catch (e) {
    report('WARN', 'deps', `not checked: ${e.message}`);
  }
}

// ---- env file (names only) ----

if (PREFLIGHT.env.required.length > 0) {
  const envFile = PREFLIGHT.env.file;
  if (!fs.existsSync(path.join(root, envFile))) {
    report(env.kind === 'cloud' ? 'OK' : 'WARN', 'env file', env.kind === 'cloud'
      ? `${envFile} not present (expected in the cloud: no secrets)`
      : `${envFile} is missing: the keys this repo needs are not set`);
  } else {
    const set = new Set();
    for (const line of safeRead(path.join(root, envFile)).split(/\r?\n/)) {
      const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
      if (m && m[2].replace(/^["']|["']$/g, '').trim()) set.add(m[1]);
    }
    const missing = PREFLIGHT.env.required.filter((k) => !set.has(k));
    const present = [...PREFLIGHT.env.required, ...PREFLIGHT.env.optional].filter((k) => set.has(k));
    const others = set.size - present.length;
    const detail = `set: ${present.join(', ') || 'none'}${others > 0 ? ` (+${others} other)` : ''}${missing.length ? `; missing: ${missing.join(', ')}` : ''}`;
    report(missing.length ? 'WARN' : 'OK', 'env file', detail);
  }
}

// ---- ports ----

for (const { port, label } of PREFLIGHT.ports) {
  const busy = await portInUse(port);
  report(busy ? 'WARN' : 'OK', `port ${port}`, busy ? `in use: ${label}, maybe left running by an earlier session` : 'free');
}

// ---- peers ----
// Heavy jobs go to another machine when it is reachable. An off peer is normal: WARN at most, never FAIL.

if (PREFLIGHT.peers.length > 0) {
  try {
    const { peerLine } = await import('./preflight-peers.ts');
    const run = (argv, timeoutMs) => {
      const r = spawnSync(argv[0], argv.slice(1), { encoding: 'utf8', timeout: timeoutMs });
      return {
        status: r.status,
        stdout: r.stdout ?? '',
        stderr: `${r.stderr ?? ''}${r.error ? r.error.message : ''}`,
        missing: r.error?.code === 'ENOENT',
        timedOut: r.error?.code === 'ETIMEDOUT',
      };
    };
    const portOpen = (host, port, timeoutMs) => new Promise((resolve) => {
      const socket = net.connect({ host, port });
      const done = (open) => { socket.destroy(); resolve(open); };
      socket.setTimeout(timeoutMs, () => done(false));
      socket.once('connect', () => done(true));
      socket.once('error', () => done(false));
    });
    for (const peer of PREFLIGHT.peers) {
      const line = await peerLine(run, portOpen, peer);
      report(line.level, line.name, line.detail);
    }
  } catch (e) {
    report('INFO', 'peers', `not checked: ${e.message}`);
  }
}

// ---- herdr ----

if (onPath('herdr')) report('OK', 'herdr', 'installed');
else report('INFO', 'herdr', 'not installed: ./wf dispatch needs it');

// ---- time and run windows ----

if (RUN_SCHEDULE.starts.length === 0) {
  report('OK', 'time', 'no routine schedule set');
} else {
  try {
    // Imported here like preflight-deps: an old Node gets a WARN on this line, not a crash. Reads only the local trunk ref (no network).
    const { scheduleSummary } = await import('./push-decision.ts');
    const runsCommit = git(['log', '-1', '--format=%cI', ORIGIN_TRUNK, '--', ':(glob)**/RUNS.md']).out;
    report('OK', 'time', scheduleSummary(new Date(), runsCommit ? new Date(runsCommit) : undefined));
  } catch (e) {
    report('WARN', 'time', `not checked: ${e.message}`);
  }
}

// ---- verdict ----

const failures = results.filter((r) => r.level === 'FAIL');
console.log(failures.length ? `Fix first: ${failures.map((f) => `${f.name}: ${f.detail}`).join(' | ')}` : 'Preflight OK');
// Exit explicitly: a killed fetch can leave helper handles open that would keep Node alive.
process.exit(failures.length ? 1 : 0);
