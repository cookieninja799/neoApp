// Talking to the remote without a hidden login prompt, shared by `./wf preflight` and `./wf push`. Every
// remote git command here runs with prompts off and a timeout that kills git and its helpers; in WSL, when git
// has no credential helper of its own, it borrows the Windows Git Credential Manager for that one command,
// with no config change. `fetchRemote` also checks that FETCH_HEAD was rewritten, since a fetch that
// "succeeds" without fetching can happen.

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { fetchRemoteResult } from './fetch-remote-result.mjs';

// Windows Git Credential Manager as seen from WSL; WSL's own git has no credential helper.
const WSL_GCM = '/mnt/c/Program Files/Git/mingw64/bin/git-credential-manager.exe';

function safeRead(file) {
  try { return fs.readFileSync(file, 'utf8'); } catch { return ''; }
}

export const isWSL = process.platform === 'linux' && /microsoft/i.test(safeRead('/proc/version'));

/** The `-c` options, child environment and a label ("via …") for a git command that may need credentials. */
export function credentialSetup(root) {
  const extra = [];
  let via = 'git credentials';
  const childEnv = {
    ...process.env,
    GIT_TERMINAL_PROMPT: '0',
    GCM_INTERACTIVE: 'never',
    GIT_ASKPASS: '',
    SSH_ASKPASS: '',
  };
  const helper = spawnSync('git', ['config', '--get', 'credential.helper'], { cwd: root, encoding: 'utf8' });
  if (isWSL && !(helper.stdout ?? '').trim() && fs.existsSync(WSL_GCM)) {
    // Borrow Windows GCM for this one command, no config change. WSLENV passes GCM_INTERACTIVE to the .exe.
    extra.push('-c', 'credential.helper=', '-c', `credential.helper=!"${WSL_GCM}"`);
    childEnv.WSLENV = [process.env.WSLENV, 'GCM_INTERACTIVE'].filter(Boolean).join(':');
    via = 'Windows Credential Manager';
  }
  return { extra, via, childEnv };
}

/**
 * Runs `git <args>` against the remote with the credential setup above, killing it (and its helpers) after `timeoutMs`.
 * Resolves with { ok, timedOut, stdout, stderr, via, ms }; never rejects.
 */
export function remoteGit(root, args, timeoutMs) {
  const { extra, via, childEnv } = credentialSetup(root);
  const started = Date.now();
  return new Promise((resolve) => {
    const posix = process.platform !== 'win32';
    const child = spawn('git', [...extra, ...args], {
      cwd: root,
      env: childEnv,
      stdio: ['ignore', 'pipe', 'pipe'],
      detached: posix, // own process group, so a timeout can kill git's helpers too
    });
    let stdout = '';
    let stderr = '';
    let done = false;
    child.stdout.on('data', (d) => { stdout += d; });
    child.stderr.on('data', (d) => { stderr += d; });
    const finish = (r) => {
      if (!done) { done = true; clearTimeout(timer); resolve({ stdout, stderr, timedOut: false, ...r, via, ms: Date.now() - started }); }
    };
    const timer = setTimeout(() => {
      try {
        if (posix) process.kill(-child.pid, 'SIGKILL');
        else spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F']);
      } catch { /* already gone */ }
      finish({ ok: false, timedOut: true });
    }, timeoutMs);
    child.on('error', (e) => finish({ ok: false, stderr: e.message }));
    child.on('close', (code) => finish({ ok: code === 0 }));
  });
}

/**
 * `git fetch --quiet <remote>`, then the FETCH_HEAD check. Resolves with { ok, via, detail }.
 * `detail` is the fetch result alone (e.g. `1.2s via git credentials`, or why it failed and that the remote
 * refs are stale). `via` is set on every path, including a timeout, an error and a stale FETCH_HEAD.
 * Preflight may append a WSL note after this when `via` is Windows Credential Manager.
 */
export async function fetchRemote(root, remote, timeoutMs) {
  const gitPath = spawnSync('git', ['rev-parse', '--git-path', 'FETCH_HEAD'], { cwd: root, encoding: 'utf8' });
  const fetchHead = path.resolve(root, (gitPath.stdout ?? '').trim() || '.git/FETCH_HEAD');
  const fetchStart = Date.now();
  const fetched = await remoteGit(root, ['fetch', '--quiet', remote], timeoutMs);
  let fetchHeadMtime = 0;
  try { fetchHeadMtime = fs.statSync(fetchHead).mtimeMs; } catch { /* missing */ }
  return fetchRemoteResult(fetched, { timeoutMs, fetchHeadMtime, fetchStart });
}
