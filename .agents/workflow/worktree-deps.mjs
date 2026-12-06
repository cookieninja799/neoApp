#!/usr/bin/env node
// `./wf worktree:deps`: gets a git worktree ready to run with no hand step.
//   - Secrets files (`secretsFiles` in config.json, plain names only) that the main checkout has and the worktree
//     lacks are symlinked in.
//   - A repo with package-lock.json (the npm adapter): symlinks the main checkout's `node_modules` when the lockfile is
//     identical and the main checkout has a completed install; otherwise runs `npm ci` in this worktree (removing a
//     stale symlink first if needed).
//   - Any other repo: a linked worktree that has never run `check.install` runs it once (marker file
//     `<git-dir>/wf-deps-installed`). With no install command it does nothing and says so.
// Also called by `./wf check` and `./wf dispatch`. Pure decision logic lives in worktree-deps-decision.ts.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { INSTALL_CMD, SECRETS_FILES } from './settings.mjs';
import { decideGenericInstall, decideWorktreeDeps, secretsToLink } from './worktree-deps-decision.ts';

export const MARKER_FILE = 'wf-deps-installed';

function readTextIfExists(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch {
    return null;
  }
}

function safeRealpath(p) {
  try {
    return fs.realpathSync(p);
  } catch {
    return path.resolve(p);
  }
}

const existsNoFollow = (p) => {
  try {
    fs.lstatSync(p);
    return true;
  } catch {
    return false;
  }
};

function detectWorktree(cwd) {
  const res = spawnSync('git', ['rev-parse', '--git-dir', '--git-common-dir'], {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  if (res.status !== 0) return { isWorktree: false, mainRoot: undefined, gitDir: undefined };
  const lines = (res.stdout ?? '')
    .trim()
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return { isWorktree: false, mainRoot: undefined, gitDir: undefined };

  const gitDir = safeRealpath(path.resolve(cwd, lines[0]));
  const commonDir = safeRealpath(path.resolve(cwd, lines[1]));
  if (gitDir === commonDir) return { isWorktree: false, mainRoot: undefined, gitDir };
  if (path.basename(commonDir) !== '.git') return { isWorktree: false, mainRoot: undefined, gitDir };
  return { isWorktree: true, mainRoot: path.dirname(commonDir), gitDir };
}

function inspectExisting(nmPath, mainNodeModulesPath) {
  let stat;
  try {
    stat = fs.lstatSync(nmPath);
  } catch (error) {
    if (error && error.code === 'ENOENT') return 'none';
    throw error;
  }
  if (stat.isSymbolicLink()) {
    if (!mainNodeModulesPath) return 'symlink-other';
    const linkTarget = path.resolve(path.dirname(nmPath), fs.readlinkSync(nmPath));
    if (safeRealpath(linkTarget) === safeRealpath(mainNodeModulesPath)) return 'symlink-to-main';
    return 'symlink-other';
  }
  if (stat.isDirectory()) return 'directory';
  return 'symlink-other';
}

function hasCompletedInstall(nmPath) {
  if (!nmPath) return false;
  try {
    return (
      fs.statSync(nmPath).isDirectory() &&
      fs.existsSync(path.join(nmPath, '.package-lock.json'))
    );
  } catch {
    return false;
  }
}

/** The secrets files of the main checkout that a linked worktree lacks, linked in. */
function linkSecrets(cwd, mainRoot, entries, log) {
  const names = secretsToLink(
    entries,
    (name) => existsNoFollow(path.join(mainRoot, name)),
    (name) => existsNoFollow(path.join(cwd, name)),
  );
  for (const name of names) {
    const target = path.join(mainRoot, name);
    const link = path.join(cwd, name);
    fs.mkdirSync(path.dirname(link), { recursive: true });
    fs.symlinkSync(target, link, process.platform === 'win32' ? 'file' : undefined);
    log(`worktree:deps: symlinked ${name} -> ${target}`);
  }
  return names;
}

/**
 * Ensures `cwd` is ready: secrets linked, then dependencies by the npm adapter or the install command.
 * Returns the decision that was executed. Throws if `npm ci` or the install command fails.
 * Options: quietIfNoop, log, installCmd and secretsFiles (defaults come from settings.mjs).
 */
export function ensureWorktreeDeps(cwd, options = {}) {
  const {
    quietIfNoop = false,
    log = (line) => process.stdout.write(`${line}\n`),
    installCmd = INSTALL_CMD,
    secretsFiles = SECRETS_FILES,
  } = options;
  const { isWorktree, mainRoot, gitDir } = detectWorktree(cwd);

  if (isWorktree && mainRoot) linkSecrets(cwd, mainRoot, secretsFiles, log);

  if (!fs.existsSync(path.join(cwd, 'package-lock.json'))) return ensureGenericInstall(cwd, { isWorktree, gitDir, installCmd, quietIfNoop, log });
  return ensureNpmDeps(cwd, { isWorktree, mainRoot, quietIfNoop, log });
}

function ensureGenericInstall(cwd, { isWorktree, gitDir, installCmd, quietIfNoop, log }) {
  const marker = gitDir ? path.join(gitDir, MARKER_FILE) : undefined;
  const decision = decideGenericInstall({ isWorktree, installCmd, markerExists: marker ? fs.existsSync(marker) : false });
  if (decision.action === 'noop') {
    if (!quietIfNoop) log(`worktree:deps: ${decision.reason}`);
    return decision;
  }
  log(`worktree:deps: ${decision.reason}`);
  // The command is the repo's own config, run as written through the shell.
  const res = spawnSync(decision.cmd, { cwd, shell: true, stdio: ['ignore', 'inherit', 'inherit'] });
  if (res.error) throw res.error;
  if (res.status !== 0) throw new Error(`${decision.cmd} exited with code ${res.status ?? 1}`);
  if (marker) fs.writeFileSync(marker, `${new Date().toISOString()}\n`);
  return decision;
}

function ensureNpmDeps(cwd, { isWorktree, mainRoot, quietIfNoop, log }) {
  const mainNodeModulesPath = mainRoot ? path.join(mainRoot, 'node_modules') : undefined;
  const nmPath = path.join(cwd, 'node_modules');

  const decision = decideWorktreeDeps({
    isWorktree,
    mainNodeModulesPath,
    mainHasNodeModules: hasCompletedInstall(mainNodeModulesPath),
    existing: inspectExisting(nmPath, mainNodeModulesPath),
    worktreeLockfile: readTextIfExists(path.join(cwd, 'package-lock.json')),
    mainLockfile: mainRoot ? readTextIfExists(path.join(mainRoot, 'package-lock.json')) : null,
  });

  if (decision.action === 'noop') {
    if (!quietIfNoop) log(`worktree:deps: ${decision.reason}`);
    return decision;
  }

  if (decision.action === 'symlink') {
    if (decision.replaceExisting) fs.unlinkSync(nmPath);
    fs.symlinkSync(decision.target, nmPath, process.platform === 'win32' ? 'junction' : 'dir');
    log(`worktree:deps: symlinked node_modules -> ${decision.target} (${decision.reason})`);
    log('worktree:deps: warning: node_modules is symlinked to the main checkout — unlink it (rm node_modules) before running npm install or npm ci here.');
    return decision;
  }

  if (decision.removeSymlinkFirst) fs.unlinkSync(nmPath);
  log(`worktree:deps: ${decision.reason}`);
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  // Node refuses to spawn a .cmd file without a shell (CVE-2024-27980); the args are fixed, so the shell is safe.
  const res = spawnSync(npmCmd, ['ci'], {
    cwd,
    shell: process.platform === 'win32',
    stdio: ['ignore', 'inherit', 'inherit'],
  });
  if (res.error) throw res.error;
  if (res.status !== 0) {
    throw new Error(`npm ci exited with code ${res.status ?? 1}`);
  }
  return decision;
}

const isMain =
  Boolean(process.argv[1]) &&
  safeRealpath(process.argv[1]) === safeRealpath(fileURLToPath(import.meta.url));

if (isMain) {
  try {
    ensureWorktreeDeps(process.cwd());
  } catch (error) {
    console.error(`worktree:deps: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
