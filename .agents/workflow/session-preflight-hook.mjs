#!/usr/bin/env node
// SessionStart hook. Runs `preflight.mjs` from this folder in the project directory and puts its output in
// front of the agent. Always exits 0: a slow or failed preflight must not block the session.

import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const cwd = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const result = spawnSync(process.execPath, [path.join(here, 'preflight.mjs')], {
  cwd,
  encoding: 'utf8',
  timeout: 50_000,
  env: process.env,
});
const parts = [result.stdout, result.stderr].filter((part) => part && part.trim());
if (result.error) parts.push(result.error.message);
const summary = parts.join('\n').trim() || './wf preflight produced no output';
process.stdout.write(
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'SessionStart',
      additionalContext: summary,
    },
  }),
);
process.exitCode = 0;
