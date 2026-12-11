import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { describe, it, expect } from './_jest.mjs';
import { readAgentFiles } from '../agent-files.mjs';
import {
  agentFileWarnings,
  checkAgentFiles,
  HANDOFF_LINT_FROM,
  HANDOFF_WARN_BYTES,
  parseAllowed,
  REPORT_LINT_FROM,
  type AgentFiles,
  type Finding,
  type SkillEntry,
} from '../agent-files-check.ts';

const link = (name: string, target = `../../.agents/skills/${name}`, resolves = true): SkillEntry => ({ name, type: 'symlink', target, resolves });

const card = (name: string, status = 'active') => ({ name, text: `# ${name}\n\n## Purpose\n\nWork.\n\n## Status\n\n${status}\n` });

const SECTIONS = '## Every card\'s sections\n\n- Purpose\n- Status\n';

/**
 * A repo that passes: two shared skills, each linked from .claude/skills, CLAUDE.md as the pointer, and an Assignment
 * whose roles each have an active card.
 */
const clean = (): AgentFiles => ({
  sharedSkills: ['tdd', 'pr'],
  claudeSkills: [link('tdd'), link('pr')],
  claudeMd: '@AGENTS.md\n',
  assignment: {
    roles: [
      { context: 'routine', role: 'builder' },
      { context: 'local', role: 'builder' },
      { context: 'local', role: 'runtime-check' },
    ],
  },
  roleCards: [card('builder'), card('runtime-check')],
  rolesReadme: SECTIONS,
  handoffs: [],
});

const handoff = (name: string, text: string) => ({
  path: `docs/agents/handoffs/${name}`,
  text,
  date: name.slice(0, 10),
});

const kinds = (findings: Finding[]) => findings.map((f) => [f.kind, f.path]);

describe('the agent files check', () => {
  it('passes a clean repo', () => {
    expect(checkAgentFiles(clean())).toEqual([]);
  });

  it('missing-link: a shared skill with no entry in .claude/skills', () => {
    const files = { ...clean(), claudeSkills: [link('tdd')] };
    expect(kinds(checkAgentFiles(files))).toEqual([['missing-link', '.claude/skills/pr']]);
  });

  describe('wrong-link', () => {
    it('a link to anywhere but ../../.agents/skills/<same name>', () => {
      const files = { ...clean(), claudeSkills: [link('tdd'), link('pr', '../../.agents/skills/tdd')] };
      expect(kinds(checkAgentFiles(files))).toEqual([['wrong-link', '.claude/skills/pr']]);
    });

    it('an absolute link, even to the right folder', () => {
      const files = { ...clean(), claudeSkills: [link('tdd'), link('pr', '/srv/checkout/.agents/skills/pr')] };
      expect(kinds(checkAgentFiles(files))).toEqual([['wrong-link', '.claude/skills/pr']]);
    });

    it('a broken link', () => {
      const files = { ...clean(), claudeSkills: [link('tdd'), link('pr', undefined, false)] };
      expect(kinds(checkAgentFiles(files))).toEqual([['wrong-link', '.claude/skills/pr']]);
    });

    it('a real folder where the link should be', () => {
      const files: AgentFiles = { ...clean(), claudeSkills: [link('tdd'), { name: 'pr', type: 'dir' }] };
      expect(kinds(checkAgentFiles(files))).toEqual([['wrong-link', '.claude/skills/pr']]);
    });
  });

  it('stray-entry: an entry in .claude/skills with no shared skill of its name', () => {
    const files: AgentFiles = { ...clean(), claudeSkills: [...clean().claudeSkills, { name: 'notes.md', type: 'file' }, link('old')] };
    expect(kinds(checkAgentFiles(files))).toEqual([
      ['stray-entry', '.claude/skills/notes.md'],
      ['stray-entry', '.claude/skills/old'],
    ]);
  });

  describe('claude-md-not-pointer', () => {
    it.each([
      ['instructions and no pointer line', '# My project\n\n## Vision\n'],
      ['the pointer inside a longer line', 'See @AGENTS.md for more.\n'],
      ['the pointer with trailing text', '@AGENTS.md please\n'],
      ['an indented pointer', '  @AGENTS.md\n'],
      ['an empty file', ''],
    ])('CLAUDE.md with %s', (_what, text) => {
      expect(kinds(checkAgentFiles({ ...clean(), claudeMd: text }))).toEqual([['claude-md-not-pointer', 'CLAUDE.md']]);
    });

    it.each([
      ['only the pointer', '@AGENTS.md\n'],
      ['the pointer with no newline', '@AGENTS.md'],
      ['the pointer first, then a repo\'s own text', '@AGENTS.md\n\n# Notes\nmore\n'],
      ['the pointer prepended to an existing file', '@AGENTS.md\n# My project\n\nExisting text.\n'],
      ['the pointer in the middle', ['# My project', '@AGENTS.md', 'more', ''].join('\n')],
      ['CRLF line endings', ['# My project', '@AGENTS.md', ''].join('\r\n')],
    ])('CLAUDE.md with %s passes', (_what, text) => {
      expect(checkAgentFiles({ ...clean(), claudeMd: text })).toEqual([]);
    });

    it('no CLAUDE.md at all', () => {
      expect(kinds(checkAgentFiles({ ...clean(), claudeMd: undefined }))).toEqual([['claude-md-not-pointer', 'CLAUDE.md']]);
    });
  });

  describe('assignment-invalid', () => {
    it('a role in the Assignment with no card', () => {
      const files = { ...clean(), roleCards: [card('builder')] };
      const findings = checkAgentFiles(files);
      expect(kinds(findings)).toEqual([['assignment-invalid', 'docs/agents/assignment.json']]);
      expect(findings[0].message).toContain('local.runtime-check');
      expect(findings[0].message).toContain('docs/agents/roles/runtime-check.md');
    });

    it('an active card with no row in any context', () => {
      const files = { ...clean(), roleCards: [...clean().roleCards, card('researcher')] };
      expect(kinds(checkAgentFiles(files))).toEqual([['assignment-invalid', 'docs/agents/roles/researcher.md']]);
    });

    it.each([
      ['retired', 'retired (2026-11-30, folded into the builder)'],
      ['planned', 'planned (until the plan that adds it)'],
    ])('a %s card with no row passes', (_what, status) => {
      const files = { ...clean(), roleCards: [...clean().roleCards, card('outside-review', status)] };
      expect(checkAgentFiles(files)).toEqual([]);
    });

    it('a retired card that still has a row', () => {
      const files = { ...clean(), roleCards: [card('builder'), card('runtime-check', 'retired (2026-11-30, why)')] };
      expect(kinds(checkAgentFiles(files))).toEqual([['assignment-invalid', 'docs/agents/assignment.json']]);
    });

    it.each([
      ['a status of neither kind', '# x\n\n## Purpose\n\nWork.\n\n## Status\n\nsoon\n'],
      ['retired with no date and reason', '# x\n\n## Purpose\n\nWork.\n\n## Status\n\nretired\n'],
    ])('a card with %s', (_what, text) => {
      const files = { ...clean(), roleCards: [...clean().roleCards, { name: 'researcher', text }] };
      expect(kinds(checkAgentFiles(files))).toEqual([['assignment-invalid', 'docs/agents/roles/researcher.md']]);
    });

    it('a card with no Status section', () => {
      const files = { ...clean(), roleCards: [...clean().roleCards, { name: 'researcher', text: '# x\n\n## Purpose\n\nWork.\n' }] };
      expect(kinds(checkAgentFiles(files))).toEqual([
        ['assignment-invalid', 'docs/agents/roles/researcher.md'],
        ['card-section-missing', 'docs/agents/roles/researcher.md'],
      ]);
    });

    it('an Assignment that cannot be read', () => {
      const files = { ...clean(), assignment: { error: 'not JSON' } };
      expect(kinds(checkAgentFiles(files))).toEqual([['assignment-invalid', 'docs/agents/assignment.json']]);
    });
  });

  describe('card-section-missing', () => {
    it('a card without a section the README lists', () => {
      const withSkills = card('runtime-check').text.replace('## Status', '## Skills\n\nNone.\n\n## Status');
      const files = {
        ...clean(),
        rolesReadme: '## Every card\'s sections\n\n- Purpose\n- Skills\n- Status\n',
        roleCards: [card('builder'), { name: 'runtime-check', text: withSkills }],
      };
      const findings = checkAgentFiles(files);
      expect(kinds(findings)).toEqual([['card-section-missing', 'docs/agents/roles/builder.md']]);
      expect(findings[0].message).toContain('## Skills');
    });

    it('a README that lists no sections', () => {
      const files = { ...clean(), rolesReadme: '# Role cards\n\nNo list.\n' };
      const findings = checkAgentFiles(files);
      expect(kinds(findings)).toEqual([['card-section-missing', 'docs/agents/roles/README.md']]);
      expect(findings[0].message).toContain('## Every card\'s sections');
    });
  });

  describe('skill-unknown', () => {
    const builder = `# builder

## Purpose

Use \`ghost\` here, which is not a skill name in this section.

## Skills

- \`tdd\`: \`.agents/skills/tdd/SKILL.md\`.
- \`.agents/skills/nope/SKILL.md\`.
- The user runs \`/grill-with-docs\`.

## Status

active
`;

    it('a Skills section names a skill that is not a shared skill', () => {
      const files = { ...clean(), roleCards: [{ name: 'builder', text: builder }, card('runtime-check')] };
      const findings = checkAgentFiles(files);
      expect(kinds(findings)).toEqual([['skill-unknown', 'docs/agents/roles/builder.md']]);
      expect(findings[0].message).toContain('nope');
      expect(findings[0].message).not.toContain('tdd');
    });

    it('a clean set: None, a real skill, and a name outside Skills', () => {
      const browser = card('runtime-check').text.replace('## Status', '## Skills\n\nNone.\n\n## Status');
      const files = { ...clean(), roleCards: [{ name: 'builder', text: builder.replace('nope', 'pr') }, { name: 'runtime-check', text: browser }] };
      expect(checkAgentFiles(files)).toEqual([]);
    });
  });

  describe('handoff done line', () => {
    const retired = 'retired (2026-12-04, fixture)';
    const withCos = () => ({
      ...clean(),
      roleCards: [...clean().roleCards, card('chief-of-staff', retired), card('researcher', retired)],
    });

    it('flags a new handoff whose last line is not a done line, and not an old one', () => {
      const body = 'DONE builder b: committed\n\nAnd then a note.\n';
      const files = {
        ...withCos(),
        handoffs: [handoff(`${HANDOFF_LINT_FROM}-notes.md`, body), handoff('2020-01-01-old.md', body)],
      };
      expect(kinds(checkAgentFiles(files))).toEqual([['handoff-done-line', `docs/agents/handoffs/${HANDOFF_LINT_FROM}-notes.md`]]);
    });

    it('flags a new chief-of-staff handoff with no Interventions line', () => {
      const text = 'State.\n\nDONE chief-of-staff cos: docs/agents/handoffs/x.md\n';
      const files = {
        ...withCos(),
        handoffs: [
          handoff(`${HANDOFF_LINT_FROM}-workstation-chief-of-staff.md`, text),
          handoff('2020-01-01-workstation-chief-of-staff.md', 'State only.\n'),
        ],
      };
      expect(kinds(checkAgentFiles(files))).toEqual([
        ['handoff-interventions', `docs/agents/handoffs/${HANDOFF_LINT_FROM}-workstation-chief-of-staff.md`],
      ]);
    });

    it('flags a new chief-of-staff handoff that has neither line, and a done line whose role is not a card', () => {
      const files = {
        ...withCos(),
        handoffs: [
          handoff(`${HANDOFF_LINT_FROM}-evening-chief-of-staff.md`, 'State only.\n'),
          handoff(`${HANDOFF_LINT_FROM}-other.md`, 'DONE nobody n: something\n'),
        ],
      };
      expect(kinds(checkAgentFiles(files))).toEqual([
        ['handoff-done-line', `docs/agents/handoffs/${HANDOFF_LINT_FROM}-evening-chief-of-staff.md`],
        ['handoff-interventions', `docs/agents/handoffs/${HANDOFF_LINT_FROM}-evening-chief-of-staff.md`],
        ['handoff-done-line', `docs/agents/handoffs/${HANDOFF_LINT_FROM}-other.md`],
      ]);
    });

    it('does not require Interventions when the done line names another role, even if the file name says chief-of-staff', () => {
      const files = {
        ...withCos(),
        handoffs: [
          handoff(`${HANDOFF_LINT_FROM}-notes-for-chief-of-staff.md`, 'DONE researcher res: the file\n'),
          {
            path: `docs/chief-of-staff/${HANDOFF_LINT_FROM}-notes.md`,
            text: 'No ending.\n',
            date: HANDOFF_LINT_FROM,
          },
        ],
      };
      expect(kinds(checkAgentFiles(files))).toEqual([['handoff-done-line', `docs/chief-of-staff/${HANDOFF_LINT_FROM}-notes.md`]]);
    });

    it('reads and checks a lettered handoff (`YYYY-MM-DDa-*.md`) as well as a plain one', () => {
      const root = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-files-handoffs-'));
      try {
        const dir = path.join(root, 'docs', 'agents', 'handoffs');
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, `${HANDOFF_LINT_FROM}-notes.md`), 'DONE builder b: done\n');
        fs.writeFileSync(path.join(dir, `${HANDOFF_LINT_FROM}a-chief-of-staff.md`), 'State only.\n');
        fs.writeFileSync(path.join(dir, 'README.md'), 'Not a handoff.\n');
        const read = readAgentFiles(root).handoffs;
        expect(read.map((h: { path: string }) => h.path)).toEqual([
          `docs/agents/handoffs/${HANDOFF_LINT_FROM}-notes.md`,
          `docs/agents/handoffs/${HANDOFF_LINT_FROM}a-chief-of-staff.md`,
        ]);
        expect(kinds(checkAgentFiles({ ...withCos(), handoffs: read }))).toEqual([
          ['handoff-done-line', `docs/agents/handoffs/${HANDOFF_LINT_FROM}a-chief-of-staff.md`],
          ['handoff-interventions', `docs/agents/handoffs/${HANDOFF_LINT_FROM}a-chief-of-staff.md`],
        ]);
      } finally {
        fs.rmSync(root, { recursive: true, force: true });
      }
    });

    it('passes a new handoff that ends on a done line, including a chief-of-staff handoff with both lines', () => {
      const files = {
        ...withCos(),
        handoffs: [
          handoff(`${HANDOFF_LINT_FROM}-research.md`, 'Answer.\n\nDONE researcher res: the file\n'),
          handoff(
            `${HANDOFF_LINT_FROM}-grilling.md`,
            'Look over.\n\nInterventions: counted no.\n\nDONE chief-of-staff grill: audit spec queued\n',
          ),
        ],
      };
      expect(checkAgentFiles(files)).toEqual([]);
    });
  });

  describe('report-done-line: a coordinator report ends with a done line', () => {
    const withCoordinator = () => ({
      ...clean(),
      roleCards: [...clean().roleCards, card('coordinator', 'retired (2026-12-04, fixture)')],
    });
    const report = (rel: string, text: string) => ({
      path: `docs/agents/handoffs/${rel}`,
      text,
      date: rel.match(/\d{4}-\d{2}-\d{2}/)![0],
    });

    it('flags a report from REPORT_LINT_FROM on whose last line is not a done line, and not an older one', () => {
      const body = '# pc-coord report\n\n## Models that ran\n\n- Coordinator: some model.\n';
      const files = {
        ...withCoordinator(),
        reports: [report(`briefs-${REPORT_LINT_FROM}/pc-coord-report.md`, body), report('briefs-2020-01-01/old-report.md', body)],
      };
      const found = checkAgentFiles(files);
      expect(kinds(found)).toEqual([['report-done-line', `docs/agents/handoffs/briefs-${REPORT_LINT_FROM}/pc-coord-report.md`]]);
      expect(found[0].message).toContain('DONE');
    });

    it('passes a report that ends with a DONE or NEEDS line naming a role card', () => {
      const files = {
        ...withCoordinator(),
        reports: [
          report(`briefs-${REPORT_LINT_FROM}/a-report.md`, 'Log.\n\nDONE coordinator a: 25 landed\n'),
          report(`reports-${REPORT_LINT_FROM}/b.md`, 'Log.\n\nNEEDS coordinator b: land 26 over the finding?\n\n'),
        ],
      };
      expect(checkAgentFiles(files)).toEqual([]);
    });

    it('reads `briefs-*/<name>-report.md` and `reports-*/<name>.md`, and not a brief', () => {
      const root = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-files-reports-'));
      try {
        const handoffs = path.join(root, 'docs', 'agents', 'handoffs');
        fs.mkdirSync(path.join(handoffs, `briefs-${REPORT_LINT_FROM}`), { recursive: true });
        fs.mkdirSync(path.join(handoffs, `reports-${REPORT_LINT_FROM}`), { recursive: true });
        fs.writeFileSync(path.join(handoffs, `briefs-${REPORT_LINT_FROM}`, 'c1-report.md'), 'No ending.\n');
        fs.writeFileSync(path.join(handoffs, `briefs-${REPORT_LINT_FROM}`, 'coordinate-1.md'), 'A brief.\n');
        fs.writeFileSync(path.join(handoffs, `reports-${REPORT_LINT_FROM}`, 'c2.md'), 'No ending.\n');
        const read = readAgentFiles(root).reports;
        expect(read.map((r: { path: string; date: string }) => [r.path, r.date])).toEqual([
          [`docs/agents/handoffs/briefs-${REPORT_LINT_FROM}/c1-report.md`, REPORT_LINT_FROM],
          [`docs/agents/handoffs/reports-${REPORT_LINT_FROM}/c2.md`, REPORT_LINT_FROM],
        ]);
        expect(kinds(checkAgentFiles({ ...withCoordinator(), reports: read }))).toEqual([
          ['report-done-line', `docs/agents/handoffs/briefs-${REPORT_LINT_FROM}/c1-report.md`],
          ['report-done-line', `docs/agents/handoffs/reports-${REPORT_LINT_FROM}/c2.md`],
        ]);
      } finally {
        fs.rmSync(root, { recursive: true, force: true });
      }
    });
  });

  describe('handoff-too-large (a warning)', () => {
    const big = 'x'.repeat(HANDOFF_WARN_BYTES) + '\nDONE builder b: done\n';
    const small = 'State.\n\nDONE builder b: done\n';

    it('warns when the newest handoff is over the budget, and never fails the check', () => {
      const files = { ...clean(), handoffs: [handoff('2026-12-09-old.md', small), handoff('2026-12-10-new.md', big)] };
      expect(checkAgentFiles(files)).toEqual([]);
      const warnings = agentFileWarnings(files);
      expect(kinds(warnings)).toEqual([['handoff-too-large', 'docs/agents/handoffs/2026-12-10-new.md']]);
      expect(warnings[0].message).toContain(String(HANDOFF_WARN_BYTES));
    });

    it('looks at the newest handoff only, counting bytes, not characters', () => {
      expect(agentFileWarnings({ ...clean(), handoffs: [handoff('2026-12-09-old.md', big), handoff('2026-12-10-new.md', small)] })).toEqual([]);
      const multibyte = 'é'.repeat(HANDOFF_WARN_BYTES / 2 + 1);
      expect(kinds(agentFileWarnings({ ...clean(), handoffs: [handoff('2026-12-10-new.md', multibyte)] }))).toEqual([
        ['handoff-too-large', 'docs/agents/handoffs/2026-12-10-new.md'],
      ]);
    });

    it('a lettered handoff is newer than the unlettered one of its day', () => {
      const files = { ...clean(), handoffs: [handoff('2026-12-10b-later.md', small), handoff('2026-12-10-new.md', big)] };
      expect(agentFileWarnings(files)).toEqual([]);
    });
  });

  describe('assignment-prose (a warning)', () => {
    it('warns once per loader warning, and never fails the check', () => {
      const base = clean();
      const files = { ...base, assignment: { ...(base.assignment as { roles: [] }), warnings: ['row a: says out of usage', 'row b: says paused until'] } };
      expect(checkAgentFiles(files)).toEqual([]);
      const warnings = agentFileWarnings(files);
      expect(kinds(warnings)).toEqual([
        ['assignment-prose', 'docs/agents/assignment.json'],
        ['assignment-prose', 'docs/agents/assignment.json'],
      ]);
      expect(warnings[0].message).toBe('row a: says out of usage');
    });
  });

  describe('wiki-index-line', () => {
    const INDEX = 'docs/agents/wiki/index.md';
    const entry = (slug: string, text = '2026-12-10, a short note.') => `- [${slug}](${slug}.md): ${text}`;
    const withWiki = (index: string, pages: string[]) => ({ ...clean(), wiki: { index, pages } });

    it('passes an index whose entries are short and cover every page', () => {
      const files = withWiki(`# Wiki\n\n${entry('a')}\n${entry('b')}\n`, ['a.md', 'b.md']);
      expect(checkAgentFiles(files)).toEqual([]);
    });

    it('flags an entry line longer than 160 characters, and only entry lines', () => {
      const long = entry('a', 'x'.repeat(161 - entry('a', '').length));
      const prose = `Header prose ${'y'.repeat(200)}`;
      const files = withWiki(`# Wiki\n\n${prose}\n\n${long}\n${entry('b', 'x'.repeat(160 - entry('b', '').length))}\n`, ['a.md', 'b.md']);
      const findings = checkAgentFiles(files);
      expect(kinds(findings)).toEqual([['wiki-index-line', INDEX]]);
      expect(findings[0].message).toContain('line 5');
      expect(findings[0].message).toContain('161');
    });

    it('flags a wiki page with no entry', () => {
      const files = withWiki(`# Wiki\n\n${entry('a')}\n`, ['a.md', 'orphan.md']);
      const findings = checkAgentFiles(files);
      expect(kinds(findings)).toEqual([['wiki-index-line', 'docs/agents/wiki/orphan.md']]);
    });

    it('is skipped when the repo has no wiki', () => {
      expect(checkAgentFiles({ ...clean(), wiki: undefined })).toEqual([]);
    });
  });

  describe('model-in-instructions', () => {
    const withBody = (body: string) => ({ name: 'builder', text: `# builder\n\n## Purpose\n\n${body}\n\n## Status\n\nactive\n` });
    const run = (...cards: { name: string; text: string }[]) =>
      checkAgentFiles({ ...clean(), roleCards: [...cards, card('runtime-check')] });

    it('flags a card that names a model, with the rule in the message', () => {
      const findings = run(withBody('Build on opus when the ticket is hard.'));
      expect(kinds(findings)).toEqual([['model-in-instructions', 'docs/agents/roles/builder.md']]);
      expect(findings[0].message).toBe(
        'docs/agents/roles/builder.md names a model (opus): cards name no model, the Assignment does (docs/agents/assignment.json).',
      );
    });

    it.each([
      ['a Claude id', 'Run on claude-sonnet-5-5.'],
      ['a Gemini slug', 'Prefer gemini-4-neon-medium here.'],
      ['a Grok slug', 'Use grok-4.7 for this.'],
      ['an OpenAI slug', 'Try gpt-5.6-sol-medium first.'],
      ['an o-series slug', 'The o3 model reviews.'],
      ['codex-max', 'Hand it to codex-max.'],
    ])('flags %s', (_what, body) => {
      expect(kinds(run(withBody(body)))).toEqual([['model-in-instructions', 'docs/agents/roles/builder.md']]);
    });

    it('names the first model only, once per card', () => {
      const findings = run(withBody('Use haiku, or sonnet, or opus.'));
      expect(findings).toHaveLength(1);
      expect(findings[0].message).toContain('(haiku)');
    });

    it('passes a card that names no model, and does not look at the roles README or other files', () => {
      expect(run(withBody('Builds the ticket the Assignment names.'))).toEqual([]);
      const files = { ...clean(), rolesReadme: `${SECTIONS}\nThe README may say opus.\n`, claudeMd: '@AGENTS.md\nUse sonnet.\n' };
      expect(checkAgentFiles(files)).toEqual([]);
    });

    it('flags a card with no Skills section too', () => {
      expect(kinds(run({ name: 'builder', text: '# builder\n\n## Purpose\n\nUses sonnet.\n\n## Status\n\nactive\n' }))).toEqual([
        ['model-in-instructions', 'docs/agents/roles/builder.md'],
      ]);
    });
  });

  describe('the allowed list', () => {
    const realFolder: AgentFiles = { ...clean(), claudeSkills: [...clean().claudeSkills, { name: 'local-skill', type: 'dir' }] };

    it('lets a named entry through for the kinds it lists', () => {
      const allowed = [{ name: 'local-skill', kinds: ['stray-entry' as const], reason: 'ours until the plan lands', date: '2026-11-29' }];
      expect(checkAgentFiles(realFolder, allowed)).toEqual([]);
    });

    it('not for a kind it does not list, nor for another name', () => {
      const allowed = [
        { name: 'local-skill', kinds: ['wrong-link' as const], reason: 'r', date: '2026-11-29' },
        { name: 'other', kinds: ['stray-entry' as const], reason: 'r', date: '2026-11-29' },
      ];
      expect(kinds(checkAgentFiles(realFolder, allowed))).toEqual([['stray-entry', '.claude/skills/local-skill']]);
    });

    it('reads the file: each entry needs a name, kinds, a reason and a date', () => {
      const ok = { name: 'local-skill', kinds: ['stray-entry'], reason: 'ours until the plan lands', date: '2026-11-29' };
      expect(parseAllowed(JSON.stringify({ skills: [ok] }))).toEqual({ entries: [ok], errors: [] });
      expect(parseAllowed(JSON.stringify({ skills: [{ ...ok, reason: '' }, { ...ok, kinds: ['nope'] }, { ...ok, date: 'soon' }] })).errors).toHaveLength(3);
      expect(parseAllowed('not json').errors).toHaveLength(1);
    });
  });
});
