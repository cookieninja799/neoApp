// Pure logic for `./wf h2h:judge` (h2h-judge.mjs). Two builds go in; a coin flip assigns them to
// `h2h-<ticket>-a` and `h2h-<ticket>-b`. The key keeps the harness, the source branch and any worktree path.
// The judge prompt is built only from the neutral branch names and tells the judge to read files with
// `git show <branch>:<path>`. Nothing here touches git or the filesystem.

export class H2hUsageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'H2hUsageError';
  }
}

/** One side of a head-to-head, as the caller named it. `harness` is the blinding secret. */
export interface BuildSide {
  harness: string;
  branch: string;
  worktree?: string;
}

/** That side after the coin flip. `neutral` is the only name the judge may see. */
export interface NeutralSide {
  neutral: string;
  harness: string;
  branch: string;
  worktree?: string;
}

export interface NeutralAssignment {
  ticket: string;
  a: NeutralSide;
  b: NeutralSide;
}

export interface H2hArgs {
  ticket: string;
  builds: [BuildSide, BuildSide];
  /** `null` means the command tosses the coin. `true` assigns the second `--build` to Build A. */
  flip: boolean | null;
  /** Replace an existing neutral branch or key. Without it the command refuses before moving either branch. */
  force: boolean;
}

const SLUG = /^[A-Za-z0-9][A-Za-z0-9._-]{0,48}$/;
const BRANCH = /^(?!.*\.\.)(?!.*\/\/)[A-Za-z0-9][A-Za-z0-9._/-]{0,120}$/;

function requireSlug(kind: string, value: string): void {
  if (!SLUG.test(value)) throw new H2hUsageError(`${kind} must be a short slug (letters, digits, . _ -): ${value}`);
}

function requireBranch(value: string): void {
  if (value.includes(':') || !BRANCH.test(value)) {
    throw new H2hUsageError(`branch name is not safe to put after git show: ${value}`);
  }
}

function side(neutral: string, build: BuildSide): NeutralSide {
  return {
    neutral,
    harness: build.harness,
    branch: build.branch,
    ...(build.worktree ? { worktree: build.worktree } : {}),
  };
}

/**
 * `flip` false keeps argument order (first build is A). `flip` true swaps them.
 * Neutral names stay `h2h-<ticket>-a` and `h2h-<ticket>-b` either way.
 */
export function assignSides(ticket: string, builds: readonly [BuildSide, BuildSide], flip: boolean): NeutralAssignment {
  requireSlug('ticket', ticket);
  if (builds.length !== 2) throw new H2hUsageError('exactly two builds are required');
  const [first, second] = flip ? [builds[1], builds[0]] : [builds[0], builds[1]];
  for (const build of [first, second]) {
    requireSlug('harness', build.harness);
    requireBranch(build.branch);
    if (build.worktree !== undefined && (build.worktree.length === 0 || /[\n\r\0]/.test(build.worktree))) {
      throw new H2hUsageError('worktree path is empty or has a newline');
    }
  }
  if (first.harness === second.harness) throw new H2hUsageError('the two builds need different harness labels');
  if (first.branch === second.branch) throw new H2hUsageError('the two builds need different source branches');
  const neutralA = `h2h-${ticket}-a`;
  const neutralB = `h2h-${ticket}-b`;
  for (const build of [first, second]) {
    if (build.branch === neutralA || build.branch === neutralB) {
      throw new H2hUsageError(`source branch ${build.branch} collides with a neutral name`);
    }
  }
  return { ticket, a: side(neutralA, first), b: side(neutralB, second) };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Secrets that must not appear in the prompt. Neutral branch names and the ticket slug are not secrets. */
export function identifyingSecrets(assignment: NeutralAssignment): string[] {
  const allowed = new Set([assignment.ticket, assignment.a.neutral, assignment.b.neutral]);
  const raw = [
    assignment.a.harness,
    assignment.b.harness,
    assignment.a.branch,
    assignment.b.branch,
    assignment.a.worktree,
    assignment.b.worktree,
  ].filter((value): value is string => Boolean(value));
  return raw.filter((value) => value.length >= 3 && !allowed.has(value));
}

/**
 * Which secrets the prompt still contains. Matching ignores case.
 * A path or a branch (anything with `/`, `-` or `.`) is a substring.
 * A harness label is a whole word, so `opus` matches inside `h2h-03-opus` and `build` does not match `builds`.
 */
export function leakHits(prompt: string, assignment: NeutralAssignment): string[] {
  const hits: string[] = [];
  const folded = prompt.toLowerCase();
  for (const secret of identifyingSecrets(assignment)) {
    const structural = /[/.-]/.test(secret);
    const found = structural
      ? folded.includes(secret.toLowerCase())
      : new RegExp(`(^|[^A-Za-z0-9])${escapeRegExp(secret)}([^A-Za-z0-9]|$)`, 'i').test(prompt);
    if (found) hits.push(secret);
  }
  return hits;
}

/** The judge prompt. Throws when the text would still name a harness, a source branch or a worktree. */
export function judgePrompt(assignment: NeutralAssignment): string {
  const { a, b } = assignment;
  const text = [
    'Compare two builds of the same ticket. Call them Build A and Build B.',
    '',
    `Build A is git branch \`${a.neutral}\`.`,
    `Build B is git branch \`${b.neutral}\`.`,
    '',
    'Read each build only with `git show <branch>:<path>`.',
    `For example: \`git show ${a.neutral}:README.md\` and \`git show ${b.neutral}:README.md\`.`,
    '',
    'Say which build is stronger and why. Cite paths. Do not try to identify who produced either build.',
    '',
  ].join('\n');
  const hits = leakHits(text, assignment);
  if (hits.length > 0) throw new H2hUsageError(`judge prompt would name a build (${hits.join(', ')})`);
  return text;
}

/** The key file. This is the only place the harness, the source branch and the worktree are written. */
export function keyText(assignment: NeutralAssignment): string {
  // `a` and `b` are the NeutralSide records `side()` already built. Nothing is copied into a second shape.
  const mapping: { ticket: string; a: NeutralSide; b: NeutralSide } = assignment;
  return `${JSON.stringify(mapping, null, 2)}\n`;
}

function take(argv: readonly string[], index: number, flag: string): string {
  const value = argv[index];
  if (value === undefined || value.startsWith('--')) throw new H2hUsageError(`missing value for ${flag}`);
  return value;
}

/** `./wf h2h:judge` arguments, after the script name. */
export function parseH2hArgs(argv: readonly string[]): H2hArgs {
  let ticket: string | undefined;
  const builds: BuildSide[] = [];
  const worktrees = new Map<string, string>();
  let flip: boolean | null = null;
  let force = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--ticket') {
      if (ticket !== undefined) throw new H2hUsageError('--ticket was passed twice');
      ticket = take(argv, ++i, arg);
    } else if (arg === '--build') {
      const raw = take(argv, ++i, arg);
      const eq = raw.indexOf('=');
      if (eq <= 0 || eq === raw.length - 1) throw new H2hUsageError(`--build needs harness=branch, got ${raw}`);
      builds.push({ harness: raw.slice(0, eq), branch: raw.slice(eq + 1) });
    } else if (arg === '--worktree') {
      const raw = take(argv, ++i, arg);
      const eq = raw.indexOf('=');
      if (eq <= 0 || eq === raw.length - 1) throw new H2hUsageError(`--worktree needs harness=path, got ${raw}`);
      const harness = raw.slice(0, eq);
      if (worktrees.has(harness)) throw new H2hUsageError(`--worktree for ${harness} was passed twice`);
      worktrees.set(harness, raw.slice(eq + 1));
    } else if (arg === '--flip') {
      const raw = take(argv, ++i, arg);
      if (raw !== '0' && raw !== '1') throw new H2hUsageError('--flip must be 0 or 1');
      flip = raw === '1';
    } else if (arg === '--force') {
      force = true;
    } else {
      throw new H2hUsageError(`unknown argument ${arg}`);
    }
  }

  if (!ticket) throw new H2hUsageError('pass --ticket <slug>');
  if (builds.length !== 2) throw new H2hUsageError('pass exactly two --build harness=branch arguments');
  for (const [harness, worktree] of worktrees) {
    const build = builds.find((item) => item.harness === harness);
    if (!build) throw new H2hUsageError(`--worktree names ${harness}, which is not a --build`);
    build.worktree = worktree;
  }
  return { ticket, builds: [builds[0], builds[1]], flip, force };
}
