#!/usr/bin/env node
// `./wf check-agents`: runs the agent files check (agent-files-check.ts) over the repo. Prints one line per finding
// (`<kind> <path>: <message>`) and a `WARN` line per warning (never failing it), then `Agent files OK` or
// `Agent files: N findings`, and exits 1 on any finding, 2 when
// the allowed list (.agents/workflow/agent-files-allowed.json) can't be read. A step in `./wf check`; the pre-commit
// hook runs the same check.
//
// `--root <dir>` checks another tree (a scratch copy) instead of this repo; its allowed list is then
// `<dir>/.agents/workflow/agent-files-allowed.json`.

import path from 'node:path';

import { agentFileWarnings, checkAgentFiles } from './agent-files-check.ts';
import { ALLOWED_FILE, ALLOWED_FILE_BESIDE_SCRIPT, readAgentFiles, readAllowed } from './agent-files.mjs';
import { REPO_ROOT } from './settings.mjs';

const rootArg = process.argv.indexOf('--root');
const root = rootArg >= 0 ? path.resolve(process.argv[rootArg + 1] ?? '.') : REPO_ROOT;

const allowed = rootArg >= 0 ? readAllowed(root) : readAllowed(root, ALLOWED_FILE_BESIDE_SCRIPT);
if (allowed.errors.length > 0) {
  for (const e of allowed.errors) console.error(`check-agents: ${ALLOWED_FILE}: ${e}`);
  console.log('Agent files: the allowed list is unreadable');
  process.exit(2);
}

const files = readAgentFiles(root);
const findings = checkAgentFiles(files, allowed.entries);
for (const w of agentFileWarnings(files)) console.log(`WARN ${w.kind} ${w.path}: ${w.message}`);
for (const f of findings) console.log(`${f.kind} ${f.path}: ${f.message}`);
console.log(findings.length === 0 ? 'Agent files OK' : `Agent files: ${findings.length} finding${findings.length === 1 ? '' : 's'}`);
process.exitCode = findings.length === 0 ? 0 : 1;
