// Pure helpers for setup.mjs: no file writes and no child processes here, so each is tested directly.
import { createHash } from 'node:crypto';

export const SECTION_START = '<!-- workflow-setup:start (managed; edit outside these markers) -->';
export const SECTION_END = '<!-- workflow-setup:end -->';

export function hash(text) {
  return createHash('sha256').update(text).digest('hex');
}

/** Replace {{NAME}} placeholders. An unknown name is left as written, so a missing value is visible. */
export function render(text, vars) {
  return text.replace(/\{\{([A-Z_]+)\}\}/g, (whole, name) => (name in vars ? String(vars[name]) : whole));
}

/**
 * Put `section` into an instruction file between the markers. Creates the file's text when there is none,
 * replaces an earlier section in place, and otherwise appends, leaving the user's own text alone.
 */
export function mergeSection(existing, section, title) {
  const block = `${SECTION_START}\n${section.trim()}\n${SECTION_END}\n`;
  if (existing == null || existing.trim() === '') return `# ${title}\n\n${block}`;
  const start = existing.indexOf(SECTION_START);
  const end = existing.indexOf(SECTION_END);
  if (start !== -1 && end !== -1 && end > start) {
    const after = existing.slice(end + SECTION_END.length).replace(/^\n/, '');
    return existing.slice(0, start) + block + after;
  }
  return `${existing.replace(/\s*$/, '')}\n\n${block}`;
}

/** CLAUDE.md only points at AGENTS.md. A file that already imports it is left as it is. */
export function mergeClaudeMd(existing) {
  if (existing == null || existing.trim() === '') return '@AGENTS.md\n';
  if (/^@AGENTS\.md\s*$/m.test(existing)) return existing;
  return `@AGENTS.md\n\n${existing}`;
}

function union(a = [], b = []) {
  const out = [...a];
  for (const x of b) if (!out.includes(x)) out.push(x);
  return out;
}

function hookKey(h) {
  return JSON.stringify([h.command, h.args ?? []]);
}

/**
 * Merge the kit's Claude Code settings into the repo's: permission lists are unioned, and a hook is added
 * only when no hook with the same command and args is already wired to that event and matcher.
 */
export function mergeClaudeSettings(existing, kit) {
  const out = structuredClone(existing ?? {});
  out.permissions ??= {};
  for (const list of ['allow', 'ask', 'deny']) {
    const merged = union(out.permissions[list], kit.permissions?.[list]);
    if (merged.length) out.permissions[list] = merged;
  }
  for (const [event, groups] of Object.entries(kit.hooks ?? {})) {
    out.hooks ??= {};
    out.hooks[event] ??= [];
    for (const group of groups) {
      let target = out.hooks[event].find((g) => (g.matcher ?? '') === (group.matcher ?? ''));
      if (!target) {
        target = { ...(group.matcher ? { matcher: group.matcher } : {}), hooks: [] };
        out.hooks[event].push(target);
      }
      target.hooks ??= [];
      const have = new Set(target.hooks.map(hookKey));
      for (const h of group.hooks) if (!have.has(hookKey(h))) target.hooks.push(h);
    }
  }
  return out;
}

/** Append the lines a .gitignore lacks, under one comment. Returns the text unchanged when it has them all. */
export function mergeGitignore(existing, lines) {
  const have = new Set((existing ?? '').split('\n').map((l) => l.trim()));
  const missing = lines.filter((l) => !have.has(l));
  if (!missing.length) return existing ?? '';
  const base = existing && existing.trim() !== '' ? `${existing.replace(/\s*$/, '')}\n\n` : '';
  return `${base}# workflow-setup\n${missing.join('\n')}\n`;
}

/**
 * What to do with one kit file, given what is on disk and what the last install recorded.
 * - create: nothing there.
 * - same: already has this content.
 * - update: there, and unchanged since we wrote it, so the new kit content replaces it.
 * - keep-edited: there, changed since we wrote it. Left alone unless forced.
 * - keep-existing: there, and we never wrote it (the repo's own file). Left alone unless forced.
 * A `once` file is only ever created: after that it is the repo's.
 */
export function decide({ destText, newText, recordedHash, once, force }) {
  if (destText == null) return 'create';
  const destHash = hash(destText);
  if (destHash === hash(newText)) return 'same';
  if (once) return recordedHash ? 'keep-owned' : 'keep-existing';
  if (recordedHash && destHash === recordedHash) return 'update';
  if (force) return 'force';
  return recordedHash ? 'keep-edited' : 'keep-existing';
}

/** The check steps a repo most likely wants, from the files at its root. The user's to correct. */
export function detectCheckSteps(files, pkg) {
  const has = (f) => files.includes(f);
  const steps = [];
  let install = null;
  let stack = 'unknown';
  if (has('package.json')) {
    stack = 'node';
    const pm = has('pnpm-lock.yaml') ? 'pnpm' : has('yarn.lock') ? 'yarn' : has('bun.lockb') || has('bun.lock') ? 'bun' : 'npm';
    install = pm === 'npm' ? (has('package-lock.json') ? 'npm ci' : 'npm install') : `${pm} install`;
    const scripts = pkg?.scripts ?? {};
    const run = (s) => (pm === 'npm' ? `npm run ${s}` : `${pm} run ${s}`);
    if (scripts.typecheck) steps.push({ name: 'typecheck', cmd: run('typecheck'), preCommit: true });
    else if (has('tsconfig.json')) steps.push({ name: 'typecheck', cmd: 'npx tsc --noEmit -p .', preCommit: true });
    if (scripts.lint) steps.push({ name: 'lint', cmd: run('lint'), preCommit: true });
    if (scripts.test && !/no test specified/.test(scripts.test)) steps.push({ name: 'test', cmd: pm === 'npm' ? 'npm test' : `${pm} test` });
    if (!scripts.test && scripts.build) steps.push({ name: 'build', cmd: run('build') });
  } else if (has('Cargo.toml')) {
    stack = 'rust';
    steps.push({ name: 'build', cmd: 'cargo check --all-targets', preCommit: true });
    steps.push({ name: 'test', cmd: 'cargo test' });
  } else if (has('go.mod')) {
    stack = 'go';
    steps.push({ name: 'vet', cmd: 'go vet ./...', preCommit: true });
    steps.push({ name: 'test', cmd: 'go test ./...' });
  } else if (has('pyproject.toml') || has('requirements.txt') || has('setup.py')) {
    stack = 'python';
    if (has('uv.lock')) install = 'uv sync';
    steps.push({ name: 'test', cmd: has('uv.lock') ? 'uv run pytest' : 'python -m pytest' });
  } else if (has('Makefile')) {
    stack = 'make';
    steps.push({ name: 'test', cmd: 'make test' });
  }
  return { stack, install, steps };
}

/** A short key for a machine, from its host name: lower case, letters, digits and dashes. */
export function machineKey(hostname) {
  return (hostname || 'machine').toLowerCase().replace(/\..*$/, '').replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'machine';
}
