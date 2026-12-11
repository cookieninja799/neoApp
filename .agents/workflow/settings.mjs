// The one place the ./wf commands learn about this repo. Everything comes from config.json beside this
// file (written by workflow-setup, edited by the repo), with a default for each value so a missing key
// never crashes a command. Nothing else in this folder names a branch, an author, a path or a time zone.
//
// WF_CONFIG=<path> reads another config file: the kit's own tests use tests/fixtures/config.json so they
// do not depend on the repo they are installed in.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));

/** The folder these scripts live in, relative to the repo root. */
export const WORKFLOW_DIR = '.agents/workflow';
/** The repo these scripts are installed in: <repo>/.agents/workflow/settings.mjs. */
export const REPO_ROOT = join(HERE, '..', '..');

export const CONFIG_PATH = process.env.WF_CONFIG || join(HERE, 'config.json');

function read() {
  if (!existsSync(CONFIG_PATH)) return {};
  try {
    return JSON.parse(readFileSync(CONFIG_PATH, 'utf8'));
  } catch (e) {
    throw new Error(`${CONFIG_PATH} is not valid JSON: ${e.message}`);
  }
}

export const CONFIG = read();

export const REPO_NAME = CONFIG.repo ?? 'repo';
export const REMOTE = CONFIG.remote ?? 'origin';
export const TRUNK = CONFIG.trunk ?? 'main';
export const ORIGIN_TRUNK = `${REMOTE}/${TRUNK}`;

/** The only author a commit may name, as `Name <email>`, or null when the guardrail is off. */
export const AUTHOR_NAME = CONFIG.author?.name ?? null;
export const AUTHOR_EMAIL = CONFIG.author?.email ?? null;
export const USER_AUTHOR = AUTHOR_NAME && AUTHOR_EMAIL ? `${AUTHOR_NAME} <${AUTHOR_EMAIL}>` : null;

export const PLANS_DIR = 'docs/plans';
export const ADR_DIR = 'docs/adr';
export const AGENTS_DIR = 'docs/agents';
export const ASSIGNMENT_FILE = `${AGENTS_DIR}/assignment.json`;
export const ROLES_DIR = `${AGENTS_DIR}/roles`;
export const HANDOFFS_DIR = `${AGENTS_DIR}/handoffs`;
export const WIKI_DIR = `${AGENTS_DIR}/wiki`;
export const RESULTS_DIR = `${WORKFLOW_DIR}/check-results`;

/**
 * The repo's own check steps, run in order by `./wf check`: { name, cmd, preCommit? }. `cmd` is a shell
 * command run at the repo root; it passes when it exits 0. A step with preCommit also runs in the
 * pre-commit hook when something that is not docs is staged.
 */
export const CHECK_STEPS = Array.isArray(CONFIG.check?.steps) ? CONFIG.check.steps : [];
/** How a fresh checkout or worktree gets its dependencies (`npm ci`, `uv sync`, …), or null. */
export const INSTALL_CMD = CONFIG.check?.install ?? null;

/** Files a new worktree gets as symlinks to the main checkout's, when they exist there. */
export const SECRETS_FILES = Array.isArray(CONFIG.secretsFiles) ? CONFIG.secretsFiles : ['.env'];

/**
 * When a scheduled routine runs. `starts` is local wall-clock "HH:MM" in `timeZone`; with no starts there
 * are no run windows and push and land never refuse for time.
 */
export const RUN_SCHEDULE = {
  timeZone: CONFIG.runSchedule?.timeZone ?? 'UTC',
  starts: Array.isArray(CONFIG.runSchedule?.starts) ? CONFIG.runSchedule.starts : [],
  marginMinutes: CONFIG.runSchedule?.marginMinutes ?? 15,
  allowanceMinutes: CONFIG.runSchedule?.allowanceMinutes ?? 120,
};

/** The Herdr workspace label this repo's agents run in. Dispatch refuses when it cannot find exactly one. */
export const WORKSPACE_LABEL = CONFIG.herdr?.workspace ?? REPO_NAME;

/** Provider-balance safeguard thresholds for `./wf balance` and `./wf dispatch`. */
export const BALANCE = {
  maxShare: CONFIG.balance?.maxShare ?? 0.6,
  minAgents: CONFIG.balance?.minAgents ?? 3,
};

/** Handoffs dated on or after this day must end with a done line (YYYY-MM-DD). */
export const HANDOFF_LINT_FROM = CONFIG.handoffLintFrom ?? '1970-01-01';

/** Coordinator reports (`handoffs/briefs-<date>/<name>-report.md`, `handoffs/reports-<date>/<name>.md`) dated on or after this day must end with a done line. */
export const REPORT_LINT_FROM = CONFIG.reportLintFrom ?? '1970-01-01';

/** Past this many context tokens the UserPromptSubmit hook tells the session to wrap up. */
export const SMART_ZONE_TOKENS = CONFIG.smartZoneTokens ?? 150_000;

/** What preflight looks at beyond git: { ports: [{port, label}], env: {file, required, optional}, nodeMajor, peers: [{name, address}] }. */
export const PREFLIGHT = {
  ports: Array.isArray(CONFIG.preflight?.ports) ? CONFIG.preflight.ports : [],
  env: { file: '.env', required: [], optional: [], ...(CONFIG.preflight?.env ?? {}) },
  nodeMajor: CONFIG.preflight?.nodeMajor ?? null,
  peers: Array.isArray(CONFIG.preflight?.peers) ? CONFIG.preflight.peers : [],
};

/** A short key for this machine, matched against the Assignment's `machines`. ASSIGNMENT_MACHINE overrides. */
export function machineKey(hostname) {
  return (hostname || 'machine').toLowerCase().replace(/\..*$/, '').replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'machine';
}
