// Reads the disk for the agent files check (agent-files-check.ts): the folders in .agents/skills, the entries in
// .claude/skills (each link's target as written and whether it resolves), CLAUDE.md, the allowed list, the roles the
// Assignment fills, the role cards, the roles README, the dated handoffs, the coordinator reports and the wiki index
// with its pages. Used by `./wf check-agents`
// (check-agents.mjs) and the pre-commit hook. It reads the working tree, not the index: a link staged in part is
// checked as it is on disk.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parseAllowed } from './agent-files-check.ts';
import { assignmentWarnings, loadAssignment } from './assignment.ts';
import { ASSIGNMENT_FILE, HANDOFFS_DIR, ROLES_DIR, WIKI_DIR, WORKFLOW_DIR } from './settings.mjs';

/** The allowed list's path under a repo root. */
export const ALLOWED_FILE = `${WORKFLOW_DIR}/agent-files-allowed.json`;
/** The allowed list that sits beside this script: the one the repo these scripts are installed in uses. */
export const ALLOWED_FILE_BESIDE_SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'agent-files-allowed.json');

const list = (dir) => {
  try {
    return fs.readdirSync(dir, { withFileTypes: true });
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
};

/** The description the check takes, read from the repo at `root`. */
export function readAgentFiles(root) {
  const claudeSkillsDir = path.join(root, '.claude', 'skills');
  const claudeSkills = list(claudeSkillsDir).map((d) => {
    if (d.isSymbolicLink()) {
      const full = path.join(claudeSkillsDir, d.name);
      return { name: d.name, type: 'symlink', target: fs.readlinkSync(full), resolves: fs.existsSync(full) };
    }
    return { name: d.name, type: d.isDirectory() ? 'dir' : 'file' };
  });
  let claudeMd;
  try {
    claudeMd = fs.readFileSync(path.join(root, 'CLAUDE.md'), 'utf8');
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
  return {
    sharedSkills: list(path.join(root, '.agents', 'skills')).filter((d) => d.isDirectory()).map((d) => d.name),
    claudeSkills,
    claudeMd,
    assignment: readAssignmentRoles(root),
    roleCards: list(path.join(root, ROLES_DIR))
      .filter((d) => d.isFile() && d.name.endsWith('.md') && d.name !== 'README.md')
      .map((d) => ({ name: d.name.slice(0, -3), text: fs.readFileSync(path.join(root, ROLES_DIR, d.name), 'utf8') })),
    rolesReadme: readRolesReadme(root),
    handoffs: readHandoffs(root),
    reports: readReports(root),
    wiki: readWiki(root),
  };
}

/**
 * Coordinator reports: `briefs-YYYY-MM-DD/<name>-report.md` and `reports-YYYY-MM-DD/<name>.md` in the handoffs folder,
 * dated by their folder. The briefs beside them are not reports.
 */
function readReports(root) {
  const handoffs = path.join(root, HANDOFFS_DIR);
  return list(handoffs)
    .filter((d) => d.isDirectory() && /^(?:briefs|reports)-\d{4}-\d{2}-\d{2}$/.test(d.name))
    .flatMap((dir) => {
      const isReport = dir.name.startsWith('reports-') ? (name) => name.endsWith('.md') : (name) => name.endsWith('-report.md');
      return list(path.join(handoffs, dir.name))
        .filter((f) => f.isFile() && isReport(f.name))
        .map((f) => ({
          path: `${HANDOFFS_DIR}/${dir.name}/${f.name}`,
          text: fs.readFileSync(path.join(handoffs, dir.name, f.name), 'utf8'),
          date: dir.name.slice(-10),
        }));
    })
    .sort((a, b) => a.path.localeCompare(b.path));
}

/** The wiki index's text and the other top-level `.md` pages; undefined when there is no index. */
function readWiki(root) {
  let index;
  try {
    index = fs.readFileSync(path.join(root, WIKI_DIR, 'index.md'), 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') return undefined;
    throw err;
  }
  const pages = list(path.join(root, WIKI_DIR))
    .filter((d) => d.isFile() && d.name.endsWith('.md') && d.name !== 'index.md')
    .map((d) => d.name)
    .sort();
  return { index, pages };
}

/**
 * Top-level `YYYY-MM-DD-*.md` handoffs, a session letter after the date included (`2026-12-10a-*.md`). The date is the
 * file name's first ten characters.
 */
function readHandoffs(root) {
  return list(path.join(root, HANDOFFS_DIR))
    .filter((d) => d.isFile() && /^\d{4}-\d{2}-\d{2}[a-z]?-.+\.md$/.test(d.name))
    .map((d) => ({
      path: `${HANDOFFS_DIR}/${d.name}`,
      text: fs.readFileSync(path.join(root, HANDOFFS_DIR, d.name), 'utf8'),
      date: d.name.slice(0, 10),
    }))
    .sort((a, b) => a.path.localeCompare(b.path));
}

function readRolesReadme(root) {
  try {
    return fs.readFileSync(path.join(root, ROLES_DIR, 'README.md'), 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') return '';
    throw err;
  }
}

function readAssignmentRoles(root) {
  try {
    const assignment = loadAssignment(path.join(root, ASSIGNMENT_FILE));
    return {
      roles: Object.entries(assignment.contexts).flatMap(([context, roles]) => Object.keys(roles).map((role) => ({ context, role }))),
      warnings: assignmentWarnings(assignment),
    };
  } catch (err) {
    return { error: err.message };
  }
}

/**
 * The allowed list's entries, or the errors that make it unreadable (no file at all is an empty list). Reads
 * `<root>/.agents/workflow/agent-files-allowed.json` unless `file` names another path.
 */
export function readAllowed(root, file = path.join(root, ALLOWED_FILE)) {
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') return { entries: [], errors: [] };
    throw err;
  }
  return parseAllowed(text);
}
