// The agent files check: a description of the instruction files and skill links in, findings out. Pure, so tests run
// it with plain descriptions; the command around it (check-agents.mjs, `./wf check-agents`) reads the disk through
// agent-files.mjs and prints, and the pre-commit hook runs it always.
//
// The shared skills live in .agents/skills/<name>; Claude Code reads only .claude/skills, so each shared skill has a
// relative symlink there, `.claude/skills/<name> -> ../../.agents/skills/<name>`. CLAUDE.md points at AGENTS.md with a
// line that is exactly `@AGENTS.md`: the instructions are in AGENTS.md, which every other harness reads. A named, dated
// entry in the allowed list (.agents/workflow/agent-files-allowed.json) lets one entry through for the kinds it names.
// Every role the Assignment (docs/agents/assignment.json) fills has a card in docs/agents/roles, and every active card
// has a row (`assignment-invalid`). A card missing a section the roles README lists is `card-section-missing`, a Skills
// name with no `.agents/skills/<name>` folder is `skill-unknown`, and a card that names a model is
// `model-in-instructions`: the Assignment names models, cards do not. A handoff dated on or after `HANDOFF_LINT_FROM`
// whose last line is not a done line is `handoff-done-line`, and a chief-of-staff handoff from that day with no
// `Interventions:` line is `handoff-interventions`. A coordinator report (`briefs-<date>/<name>-report.md` or
// `reports-<date>/<name>.md` under the handoffs folder) dated on or after `REPORT_LINT_FROM` whose last line is not a
// done line is `report-done-line`; a builder's done line is in its pane, not a file, and is not checked. In the wiki index, an entry line (`- [slug](page.md): ...`) longer
// than `WIKI_INDEX_LINE_MAX` characters, or a wiki page with no entry, is `wiki-index-line`: detail goes in the page.
// Written in erasable TypeScript only, so node runs it without a build step.

import { modelTokensIn } from './plan-check.ts';
import { ASSIGNMENT_FILE, HANDOFF_LINT_FROM, REPORT_LINT_FROM, ROLES_DIR, WIKI_DIR } from './settings.mjs';

export { ASSIGNMENT_FILE, HANDOFF_LINT_FROM, REPORT_LINT_FROM, ROLES_DIR };

/** The longest a wiki index entry line may be, in characters. */
export const WIKI_INDEX_LINE_MAX = 160;

/** The newest handoff's budget in bytes: over it, `agentFileWarnings` warns (the next session reads it whole). */
export const HANDOFF_WARN_BYTES = 6000;

/**
 * What the check reports without failing: `handoff-too-large` when the newest dated handoff (the last by name) is
 * over `HANDOFF_WARN_BYTES` bytes, and `assignment-prose` for each of the Assignment loader's warnings (a row whose
 * prose says "out of usage" or "paused until" with no date field to make it so).
 */
export function agentFileWarnings(files: AgentFiles): Finding[] {
  const warnings: Finding[] = [];
  const newest = [...files.handoffs].sort((a, b) => a.path.localeCompare(b.path)).at(-1);
  const bytes = newest === undefined ? 0 : new TextEncoder().encode(newest.text).length;
  if (newest !== undefined && bytes > HANDOFF_WARN_BYTES) {
    warnings.push({
      kind: 'handoff-too-large',
      path: newest.path,
      message: `${bytes} bytes, over ${HANDOFF_WARN_BYTES}: the next session reads it whole; move detail to the wiki or a ticket and link it`,
    });
  }
  if ('warnings' in files.assignment) {
    for (const message of files.assignment.warnings ?? []) warnings.push({ kind: 'assignment-prose', path: ASSIGNMENT_FILE, message });
  }
  return warnings;
}

export const FINDING_KINDS = [
  'missing-link',
  'wrong-link',
  'stray-entry',
  'claude-md-not-pointer',
  'assignment-invalid',
  'card-section-missing',
  'skill-unknown',
  'handoff-done-line',
  'handoff-interventions',
  'report-done-line',
  'model-in-instructions',
  'wiki-index-line',
  'handoff-too-large',
  'assignment-prose',
] as const;

export type FindingKind = (typeof FINDING_KINDS)[number];

export type Finding = {
  kind: FindingKind;
  /** Relative to the repo root, forward slashes. */
  path: string;
  message: string;
};

/** One entry of .claude/skills: a symlink (its target as written, and whether it resolves), a folder or a file. */
export type SkillEntry = { name: string; type: 'symlink'; target: string; resolves: boolean } | { name: string; type: 'dir' | 'file' };

export type AgentFiles = {
  /** The folder names in .agents/skills. */
  sharedSkills: string[];
  /** The entries in .claude/skills. */
  claudeSkills: SkillEntry[];
  /** CLAUDE.md's text; undefined when there is none. */
  claudeMd: string | undefined;
  /** Each role the Assignment fills, per context, and the loader's warnings; or why the Assignment could not be read. */
  assignment: { roles: { context: string; role: string }[]; warnings?: string[] } | { error: string };
  /** The role cards: each file in docs/agents/roles but the README, by name without `.md`, with its text. */
  roleCards: { name: string; text: string }[];
  /** docs/agents/roles/README.md. Its "## Every card's sections" list is the sections every card must have. */
  rolesReadme: string;
  /**
   * Dated handoffs (`docs/agents/handoffs/YYYY-MM-DD-*.md`, a session letter after the date included:
   * `2026-12-10a-*.md`). A date before `HANDOFF_LINT_FROM` is history and is not checked.
   */
  handoffs: HandoffFile[];
  /**
   * Coordinator reports: `docs/agents/handoffs/briefs-YYYY-MM-DD/<name>-report.md` and
   * `docs/agents/handoffs/reports-YYYY-MM-DD/<name>.md`, dated by their folder. A date before `REPORT_LINT_FROM` is not
   * checked. Left out, none are.
   */
  reports?: HandoffFile[];
  /** docs/agents/wiki: index.md's text and the other `.md` file names in the folder. Undefined when there is no index. */
  wiki?: { index: string; pages: string[] };
};

/** One dated handoff. `date` is the `YYYY-MM-DD` in its file name. */
export type HandoffFile = { path: string; text: string; date: string };

/** An allowed-list entry: lets `name` (an entry in .claude/skills) through for `kinds`. */
export type Allowed = { name: string; kinds: FindingKind[]; reason: string; date: string };

/** The line CLAUDE.md must hold: an adopting repo may keep its own text around it. */
const CLAUDE_MD_POINTER_LINE = '@AGENTS.md';

const linkTarget = (name: string) => `../../.agents/skills/${name}`;

const cardPath = (name: string) => `${ROLES_DIR}/${name}.md`;

/**
 * A card's Status, the first line of its `## Status` section: `active`, `retired (<date>, <why>)`, or `planned (<why>)`
 * for a role the workflow has decided on but nobody fills yet. Anything else is undefined.
 */
export function cardStatus(text: string): 'active' | 'retired' | 'planned' | undefined {
  const lines = text.split('\n');
  const at = lines.findIndex((l) => /^##\s+Status\s*$/.test(l));
  if (at < 0) return undefined;
  const first = lines.slice(at + 1).find((l) => l.trim() !== '')?.trim() ?? '';
  if (/^`?active`?\.?$/.test(first)) return 'active';
  if (/^`?retired \(\d{4}-\d{2}-\d{2}, .+\)`?/.test(first)) return 'retired';
  if (/^`?planned \(.+\)`?/.test(first)) return 'planned';
  return undefined;
}

function checkAssignment(files: AgentFiles): Finding[] {
  const findings: Finding[] = [];
  const add = (path: string, message: string) => findings.push({ kind: 'assignment-invalid', path, message });
  if ('error' in files.assignment) {
    add(ASSIGNMENT_FILE, `can't be read: ${files.assignment.error}`);
    return findings;
  }
  const statuses = new Map(files.roleCards.map((c) => [c.name, cardStatus(c.text)]));
  const filled = new Set(files.assignment.roles.map((r) => r.role));

  for (const card of files.roleCards) {
    const status = statuses.get(card.name);
    if (status === undefined) {
      add(cardPath(card.name), 'needs a "## Status" section whose first line is `active`, `retired (<date>, <why>)` or `planned (<why>)`');
    } else if (status === 'active' && !filled.has(card.name)) {
      add(cardPath(card.name), `an active role with no row in any context of ${ASSIGNMENT_FILE}: add one, or mark the card retired or planned`);
    }
  }

  for (const { context, role } of files.assignment.roles) {
    const status = statuses.get(role);
    if (!statuses.has(role)) {
      add(ASSIGNMENT_FILE, `${context}.${role} has no role card: write ${cardPath(role)}, or rename the row to a role that has one`);
    } else if (status === 'retired' || status === 'planned') {
      add(ASSIGNMENT_FILE, `${context}.${role} fills a role whose card ${cardPath(role)} is ${status}`);
    }
  }
  return findings;
}

export function checkAgentFiles(files: AgentFiles, allowed: Allowed[] = []): Finding[] {
  const findings: Finding[] = [];
  const shared = new Set(files.sharedSkills);
  const entries = new Map(files.claudeSkills.map((e) => [e.name, e]));
  const isAllowed = (name: string, kind: FindingKind) => allowed.some((a) => a.name === name && a.kinds.includes(kind));
  const add = (kind: FindingKind, name: string, message: string) => {
    if (!isAllowed(name, kind)) findings.push({ kind, path: `.claude/skills/${name}`, message });
  };

  for (const name of files.sharedSkills) {
    if (!entries.has(name)) add('missing-link', name, `no link for the shared skill: ln -s ${linkTarget(name)} .claude/skills/${name}`);
  }

  for (const entry of files.claudeSkills) {
    const { name } = entry;
    if (!shared.has(name)) {
      add('stray-entry', name, `no shared skill .agents/skills/${name}: move it there and link it, or remove it`);
    } else if (entry.type !== 'symlink') {
      add('wrong-link', name, `a ${entry.type === 'dir' ? 'real folder' : 'file'}, not a link: replace it with ln -s ${linkTarget(name)}`);
    } else if (entry.target.replace(/\/$/, '') !== linkTarget(name)) {
      add('wrong-link', name, `links to ${entry.target}, not ${linkTarget(name)}`);
    } else if (!entry.resolves) {
      add('wrong-link', name, `the link to ${entry.target} is broken`);
    }
  }

  if (files.claudeMd === undefined || !files.claudeMd.split('\n').some((line) => line.replace(/\r$/, '') === CLAUDE_MD_POINTER_LINE)) {
    findings.push({
      kind: 'claude-md-not-pointer',
      path: 'CLAUDE.md',
      message:
        files.claudeMd === undefined
          ? 'missing: it must hold a line that is exactly "@AGENTS.md"'
          : 'must hold a line that is exactly "@AGENTS.md"; the instructions go in AGENTS.md',
    });
  }

  findings.push(...checkAssignment(files));
  findings.push(...checkRoleCards(files));
  findings.push(...checkHandoffs(files));
  findings.push(...checkWikiIndex(files));

  return findings;
}

const WIKI_INDEX = `${WIKI_DIR}/index.md`;

function checkWikiIndex(files: AgentFiles): Finding[] {
  if (files.wiki === undefined) return [];
  const findings: Finding[] = [];
  const listed = new Set<string>();
  files.wiki.index.split('\n').forEach((raw, i) => {
    const line = raw.replace(/\r$/, '');
    if (!line.startsWith('- [')) return;
    for (const match of line.matchAll(/\]\(([^)#\s]+\.md)(?:#[^)]*)?\)/g)) listed.add(match[1]);
    if (line.length > WIKI_INDEX_LINE_MAX) {
      findings.push({
        kind: 'wiki-index-line',
        path: WIKI_INDEX,
        message: `line ${i + 1} is ${line.length} characters, over ${WIKI_INDEX_LINE_MAX}: shorten it; detail goes in the page`,
      });
    }
  });
  for (const page of files.wiki.pages) {
    if (!listed.has(page)) {
      findings.push({ kind: 'wiki-index-line', path: `${WIKI_DIR}/${page}`, message: `no entry in ${WIKI_INDEX}: add one line for it` });
    }
  }
  return findings;
}

const ROLES_README = `${ROLES_DIR}/README.md`;
const SKILL_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** The bullet lines under `## Every card's sections`, in order. Empty when that heading is missing or lists nothing. */
export function cardSectionList(readme: string): string[] {
  const lines = readme.split('\n');
  const at = lines.findIndex((l) => /^## Every card's sections\s*$/.test(l));
  if (at < 0) return [];
  const names: string[] = [];
  for (const line of lines.slice(at + 1)) {
    if (/^## /.test(line)) break;
    const match = line.match(/^- (.+?)\s*$/);
    if (match) names.push(match[1]);
  }
  return names;
}

/** The body of `## <name>`, or undefined when the card has no such heading. */
function sectionBody(text: string, name: string): string | undefined {
  const lines = text.split('\n');
  const at = lines.indexOf(`## ${name}`);
  if (at < 0) return undefined;
  const rest: string[] = [];
  for (const line of lines.slice(at + 1)) {
    if (line.startsWith('## ')) break;
    rest.push(line);
  }
  return rest.join('\n');
}

/**
 * Skill names a Skills section actually names: a backtick slug (`tdd`) or a `.agents/skills/<name>/SKILL.md` path.
 * A backtick that is neither (a command like `/grill-with-docs`) is not a skill name.
 */
function namedSkills(body: string): string[] {
  const names: string[] = [];
  const seen = new Set<string>();
  const add = (name: string) => {
    if (seen.has(name)) return;
    seen.add(name);
    names.push(name);
  };
  for (const match of body.matchAll(/`([^`]+)`/g)) {
    const raw = match[1];
    const path = raw.match(/^\.agents\/skills\/([a-z0-9]+(?:-[a-z0-9]+)*)\/SKILL\.md$/);
    if (path) add(path[1]);
    else if (SKILL_SLUG.test(raw)) add(raw);
  }
  for (const match of body.matchAll(/\.agents\/skills\/([a-z0-9]+(?:-[a-z0-9]+)*)\//g)) add(match[1]);
  return names;
}

function checkRoleCards(files: AgentFiles): Finding[] {
  const findings: Finding[] = [];
  const sections = cardSectionList(files.rolesReadme);
  if (sections.length === 0) {
    findings.push({
      kind: 'card-section-missing',
      path: ROLES_README,
      message: '## Every card\'s sections lists no sections: add one "- <heading>" line per section a card must have',
    });
  }
  const skills = new Set(files.sharedSkills);
  for (const card of files.roleCards) {
    const path = cardPath(card.name);
    for (const name of sections) {
      if (!card.text.split('\n').includes(`## ${name}`)) {
        findings.push({
          kind: 'card-section-missing',
          path,
          message: `missing "## ${name}": the roles README lists it under "## Every card's sections"`,
        });
      }
    }
    const model = modelTokensIn(card.text)[0];
    if (model !== undefined) {
      findings.push({
        kind: 'model-in-instructions',
        path,
        message: `${path} names a model (${model}): cards name no model, the Assignment does (${ASSIGNMENT_FILE}).`,
      });
    }
    const body = sectionBody(card.text, 'Skills');
    if (body === undefined) continue;
    for (const name of namedSkills(body)) {
      if (!skills.has(name)) {
        findings.push({
          kind: 'skill-unknown',
          path,
          message: `Skills names \`${name}\`, and there is no .agents/skills/${name}`,
        });
      }
    }
  }
  return findings;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DONE_LINE = /^(?:DONE|NEEDS) ([a-z0-9]+(?:-[a-z0-9]+)*) \S+: \S.*$/;

function lastNonEmpty(text: string): string {
  const lines = text.split('\n');
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i].replace(/\r$/, '').trim();
    if (line !== '') return line;
  }
  return '';
}

/** The done line on `line`, when it matches the roles README and names one of `roles`. */
function parseDoneLine(line: string, roles: Set<string>): { role: string } | undefined {
  const role = DONE_LINE.exec(line)?.[1];
  if (role === undefined || !roles.has(role)) return undefined;
  return { role };
}

/**
 * A parsed `chief-of-staff` done line is one. Any other parsed role is not, even when the file name contains those
 * words. When the last line is not a done line, the file name is the only signal.
 */
function isChiefOfStaffHandoff(path: string, role: string | undefined): boolean {
  if (role === 'chief-of-staff') return true;
  if (role !== undefined) return false;
  return (path.split('/').pop() ?? path).includes('chief-of-staff');
}

function hasInterventions(text: string): boolean {
  return text.split('\n').some((line) => /^[-*]?\s*\**\s*Interventions:/.test(line.replace(/\r$/, '').trim()));
}

function checkHandoffs(files: AgentFiles): Finding[] {
  const findings: Finding[] = [];
  const roles = new Set(files.roleCards.map((c) => c.name));
  for (const handoff of files.handoffs) {
    if (!DATE.test(handoff.date) || handoff.date < HANDOFF_LINT_FROM) continue;
    const parsed = parseDoneLine(lastNonEmpty(handoff.text), roles);
    if (!parsed) {
      findings.push({
        kind: 'handoff-done-line',
        path: handoff.path,
        message: 'last line is not a valid done line: docs/agents/roles/README.md ("The done line")',
      });
    }
    if (isChiefOfStaffHandoff(handoff.path, parsed?.role) && !hasInterventions(handoff.text)) {
      findings.push({
        kind: 'handoff-interventions',
        path: handoff.path,
        message: 'a chief-of-staff handoff needs an `Interventions:` line',
      });
    }
  }
  for (const report of files.reports ?? []) {
    if (!DATE.test(report.date) || report.date < REPORT_LINT_FROM) continue;
    if (parseDoneLine(lastNonEmpty(report.text), roles)) continue;
    findings.push({
      kind: 'report-done-line',
      path: report.path,
      message:
        'a coordinator report ends with a done line, "DONE coordinator <name>: <where things stand>" or "NEEDS coordinator ' +
        '<name>: <question>", on every commit of it: docs/agents/roles/README.md ("The done line")',
    });
  }
  return findings;
}

const isText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

/** Reads the allowed-list file (`{ "skills": [{ name, kinds, reason, date }] }`); an entry missing any part is an error. */
export function parseAllowed(text: string): { entries: Allowed[]; errors: string[] } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (err) {
    return { entries: [], errors: [`not JSON: ${(err as Error).message}`] };
  }
  const skills = (data as { skills?: unknown })?.skills;
  if (!Array.isArray(skills)) return { entries: [], errors: ['needs a "skills" list'] };
  const entries: Allowed[] = [];
  const errors: string[] = [];
  skills.forEach((raw: Record<string, unknown>, i) => {
    const kinds = raw?.kinds;
    const problems = [
      !isText(raw?.name) && 'a name',
      !(Array.isArray(kinds) && kinds.length > 0 && kinds.every((k) => (FINDING_KINDS as readonly unknown[]).includes(k))) &&
        `kinds from ${FINDING_KINDS.join(', ')}`,
      !isText(raw?.reason) && 'a reason',
      !(typeof raw?.date === 'string' && DATE.test(raw.date)) && 'a date (YYYY-MM-DD)',
    ].filter(Boolean);
    if (problems.length > 0) errors.push(`entry ${i + 1}${isText(raw?.name) ? ` (${raw.name})` : ''} needs ${problems.join(', ')}`);
    else entries.push(raw as Allowed);
  });
  return { entries, errors };
}
