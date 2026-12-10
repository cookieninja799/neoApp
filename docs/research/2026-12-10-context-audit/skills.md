# Skills: audit (read-only, 2026-12-10)

Scope: `.agents/skills/**` (26 skills; 97 `.md` files, 461,038 B of markdown; 1,376,991 B all files). `.claude/skills/*` are 26 relative symlinks into `.agents/skills` (no copies; `./wf check`'s agent-files check already enforces link-per-skill). No `.cursor/` in the repo. Claims hold at `953315f`.

Provenance (`skills-lock.json` + `git log -- .agents/skills`): 23 skills from `mattpocock/skills@f72828b`, 2 (`implement-ticket`, `workflow-setup`) from `cookieninja799/cookieninjaSetup@d5bf896`, all installed in `4dfcd54` (kit 0.1.0, 2026-12-06) and untouched since; `awwwards` from `SandroHub013/awwwards-skill@08417dd` (`bdd49bb`) plus the repo's own `NEOAPP.md` (`edb9b72`).

Start-up cost: only a skill without `disable-model-invocation: true` (DMI) has its description in a Claude Code session's skill list (12 of 26 are DMI; `agents/openai.yaml` sets `allow_implicit_invocation: false` for the same ones on Codex). "desc" below is the description's bytes; `*` = loaded at start-up.

Use evidence: Claude transcripts on this machine (omarchy) only, 177 `.jsonl` incl. subagents, 2026-12-06 to 12-10; main-PC transcripts are not here. `S` = files with a Skill-tool call `"skill":"<name>"` (both spacings tried), `/` = files with `<command-name>/<name>`, `R` = files with a Read of `skills/<name>/SKILL.md`. `agy` = of 13 Antigravity brains (`~/.gemini/antigravity-cli/brain/*`) touching neoApp, how many mention `skills/<name>/SKILL.md`. `h/w` = files in `docs/agents/handoffs/` / `docs/agents/wiki/` naming the skill (word match; "—" where the name is a common word and the count is noise).

## Table

| Skill | Prov | SKILL.md B | other B | desc B | Reached from | S / / / R; agy; h/w | Class | Verdict |
|---|---|---|---|---|---|---|---|---|
| ask-matt | MP | 12,621 | 4,386 | 83 | CoS card l.17 (`PHASE-BOUNDARIES.md` "when installed") only | 0/0/0; 0; 0/0 | R | **delete** |
| awwwards | SH + own NEOAPP.md | 7,927 | 188,739 | 669* | builder, spec-review, CoS, coordinator cards (via `NEOAPP.md`) | 0/0/1 (NEOAPP 3, refs 2); 0; 12/5 | J+R+E | **shrink** to ~107,300 B; DMI (desc 669→0) |
| chief-of-staff | MP | 4,470 | 195 | 126 | CoS card; user `/chief-of-staff` | 0/56/2; 1; —/— | R+J, conflicts | **shrink** to ~1,000 B |
| code-review | MP | 6,706 | 100 | 421* | builder, standards-review, spec-review, coordinator cards; implement-ticket | 0/0/22; 13; 107/0 | J+R+E | **keep**, fork-trim to ~4,600 B, desc ~160 |
| codebase-design | MP | 6,446 | 5,354 | 265* | builder card ("as needed"); tdd | 0/0/0; 0; 0/0 | J | **keep pending eval** (prereg rule 4); desc ~120 |
| diagnosing-bugs | MP | 8,664 | 1,419 | 156* | builder card ("as needed") | 0/0/0; 0; 0/0 | J | **keep pending eval** (rule 4) |
| domain-modeling | MP | 3,426 | 5,586 | 151* | builder, CoS cards; grill-with-docs; domain.md | 2 (5 calls)/0/1; 0; 6/0 | J (+R domain.md) | **keep** |
| grill-me | MP | 157 | 137 | 51 | nothing (ask-matt only) | 0/0/0; 0; 0/0 | R (alias of grilling) | **delete** |
| grill-with-docs | MP | 247 | 145 | 106 | CoS card ("user runs `/grill-with-docs`"); domain.md | 0/2/0; 0; 4/2 | J (entry point) | **keep** |
| grilling | MP | 1,899 | 113 | 152* | CoS card; grill-with-docs, triage | 3 (8 calls)/0/1; 0; 3/8 | J | **keep** |
| handoff | MP | 1,136 | 141 | 86 | CoS card list | 0/0/1; 0; —/— | R, contradicts | **delete** |
| implement-spec | MP | 2,985 | 168 | 59 | chief-of-staff skill only | 0/0/0; 0; 0/0 | R, contradicts | **delete** |
| implement-ticket | own (cookieninjaSetup) | 4,307 | 0 | 322* | builder card; workflow.md | 0/0/1; 12; 24/0 | R+E+J | **shrink** to ~2,000 B, desc ~150 |
| improve-codebase-architecture | MP | 5,967 | 6,807 | 125 | domain.md mention only | 0/0/0; 0; 0/0 | J, unreached | **delete** |
| pr | MP (credits Humanlayer) | 4,169 | 697 | 29* | merge-danger.md ("stays as shipped") | 0/0/1; 10; —/— | J (template) | **keep** (user's call to fold, see notes) |
| prototype | MP | 2,603 | 13,049 | 179* | builder, CoS cards | 0/0/3 (UI.md 1); 0; —/— | J | **keep** |
| research | MP | 832 | 94 | 238* | researcher card | 0/0/4; 1; —/— | R (researcher.md) | **delete** |
| retro | MP | 4,379 | 146 | 46 | CoS card; context-size.mjs message | 0/0/19; 0; —/— | J (+R w-f-a) | **keep** |
| tdd | MP | 3,629 | 3,782 | 149* | builder card; implement-ticket | 0/0/1; 12; 24/0 | J | **keep** |
| to-spec | MP | 3,043 | 135 | 151 | CoS card; workflow.md l.7 | 0/0/4; 0; 4/1 | J+R | **shrink** to ~2,700 B |
| to-tickets | MP | 5,775 | 146 | 247 | CoS card; workflow.md l.7 | 0/0/9; 0; 3/1 | J+R+E, contradicts | **shrink** to ~3,500 B |
| triage | MP | 6,558 | 12,744 | 136 | CoS card list | 0/0/1; 0; —/— | R, GitHub-shaped | **delete** |
| wayfinder | MP | 12,256 | 144 | 197 | issue-tracker.md §Wayfinding; plan-check.ts branch | 0/0/2; 0; 0/1; no map in `docs/plans` | J, unused | **delete** |
| wizard | MP | 4,123 | 9,654 | 313* | CoS card list; 1 handoff | 0/0/1; 0; 1/0; no wizard script exists | J, unused | **delete** |
| workflow-setup | own (cookieninjaSetup) | 6,945 | 988,223 | 319* | none live (AGENTS.md markers, history lines) | 0/2/0; 0; 4/3 | R (stale kit) | **delete** |
| writing-for-agents | MP | 10,886 | 2,731 | 103* | builder, CoS cards; retro | 17 (48 calls)/0/4; 0; 8/0 | J | **keep** |

MP = mattpocock/skills, SH = SandroHub013/awwwards-skill, own = written for this user's setup.

## Notes

- **ask-matt**: a router over the upstream flow. Names skills that are not installed here (`/implement`, `/to-questionnaire`, `/wait-what`, `/teach`, `/setup-matt-pocock-skills`) and a `.scratch/` tracker; this repo's router is `workflow.md` plus the role cards. `PHASE-BOUNDARIES.md` (~4.2 KB) is optional by the CoS card's own wording and never read; the CoS card's Smart-zone bullet already lists the five options. If the user wants the tree, ≤600 B in that bullet.
- **awwwards** (the largest in-use skill):
  - R: `NEOAPP.md` "The stack as it is" restates `package.json` and the `src/` tree, and is pinned to `bdd49bb`, so it goes stale. Cut it and keep rules, mapping, Vision conflicts, audit tool (10,466→~6,000).
  - J (keep): the page mapping, the 8 Vision conflicts, "audit a production build".
  - Delete what `NEOAPP.md` itself rules out: `06-stack`, `07-scroll`, `17-video`, `19-scroll-scrub` (33,619 B), `assets/templates/` (38,053 B, "copy nothing"), `16-submission` (5,193, "not before the user asks"), `references/inspiration/` (7,994). Keep `LICENSE` (MIT).
  - Start-up: the 669 B description is the biggest single item (19% of start-up description bytes). Every role reaches the skill by path, so DMI loses nothing.
  - E: "No new dependency without a ticket and the user's yes" → a `./wf check`/pre-commit step that refuses a `package.json` `dependencies`/`devDependencies` addition unless the ticket on the branch has a `Dependency:` line.
- **chief-of-staff**: it is the session starter (56 `/chief-of-staff` sessions), so its body loads in every CoS session.
  - R: Delegate and the wiki location repeat the CoS card ("shared wiki is `docs/agents/wiki/`", panes for work that outlasts the session).
  - Contradicts the CoS card: "Procedures → implement-spec" is not this repo's flow (it uses `./wf dispatch` and a Coordinator), and "After friction: offer environment changes" goes against the card's "build no tooling… Log interventions but do not fix them in the session".
  - Keep (J): "write history, not the present: date every claim, cite the commit". Replace the body with a pointer to the card plus that rule.
  - E: a wiki lint in `./wf check` that flags a wiki page with no date, or a bare "currently/now".
- **code-review**:
  - R/dead: the `/setup-matt-pocock-skills` line; the GitHub `#123` spec lookup (here the spec is the ticket path in the brief); "search the repo for standards" (`standards.md` lists them).
  - E: step 1 (resolve the ref, take the diff plus untracked files, refuse an empty diff) → a `./wf review-diff <base>` that prints the diff commands and commit list, or refuses.
  - J (keep): the smell baseline, the two-axis rule, the no-rerank rule.
  - Note: here the two axes often run as separate role rows on other providers (`models.md`), not as two subagents of one session, so step 4 is advice for the single-session case only.
- **implement-ticket** (written for this setup; checked line by line):
  - R, restates `builder.md`: l.12 (Given), l.22 commit prefix (Hands back), l.27 product-question test and `Decided without the user:` (Done signal, word for word), l.29 Status/checkbox rules (May not touch, which points back here), l.30 report and Evidence (Hands back plus `merge-danger.md`). The l.20 reviewer-model sentence restates `models.md`.
  - R, already in code: `Open question (user):` ⇒ `needs-info` (`plan-check.ts` `open-question-not-needs-info`); a `Removes:` line must exist (`missing-removes`).
  - E: a commit-msg hook checking the ticket-name prefix from the branch's ticket; `./wf check` verifying that the paths a `Removes:` line names are gone on the branch; `./wf land` refusing without a passing `check-results` log for HEAD (no such gate found in `land-decision.ts`).
  - J (keep): the `Stops at` walk, tdd at the spec's Testing Decisions seams with red first, the review fix policy (spec findings and clear bugs fixed, smells listed in Comments, a written-rule finding is a fix or a question), subagents for wide searches.
  - Keep the MIT attribution.
- **handoff**: tells the agent to save to `$TMPDIR`, not the workspace. `docs/agents/handoffs/README.md` says to commit to `docs/agents/handoffs/` with fixed sections. The README is the source; drop `handoff` from the CoS card list. E: a `./wf check` lint that the newest `*-chief-of-staff.md` handoff has the README's sections, an `Interventions:` line, and the done line under it (the card says "a missing line breaks the streak").
- **implement-spec**: integration branch, merger subagent, worktrees per ticket. This repo's flow is builders in Herdr panes via `./wf dispatch`, with the Coordinator landing. Nothing but the chief-of-staff skill points at it.
- **triage**: GitHub-shaped (PR triage, AI disclaimer comments, `@reporter`, closing issues, `.out-of-scope/` KB that doesn't exist). The state words are in `triage-labels.md` (R), and `plan-check` enforces Status words (E, already). `AGENT-BRIEF.md` (never read) is the only judgment of interest. If wanted, ≤1 KB of it goes into the CoS card's brief guidance.
- **research**: 4 lines. Every one is in `researcher.md` (primary sources, one findings file, `docs/research/`, background subagent per the Assignment note). Deleting it means the researcher card's Skills says "None", or `./wf check` flags `skill-unknown`.
- **to-spec / to-tickets**:
  - Dead `/setup-matt-pocock-skills` lines in both.
  - to-tickets writes `.scratch/<feature>/issues/`, against `docs/plans/<feature>/issues/` (`issue-tracker.md`). Its local template lacks the `Removes:`/`Where` lines `plan-check` refuses without (E, already enforced). Point at `docs/agents/templates/plan/` and drop the real-tracker branch and `<issue-template>` (~2.4 KB).
  - to-spec: drop the setup and "publish, apply label" lines; keep the template (J: user stories, Testing Decisions, which implement-ticket's seams depend on).
- **wayfinder**: no `wayfinder:map` or `Type:` child exists anywhere in `docs/plans`. Deleting it leaves `issue-tracker.md` §"Wayfinding operations" and `plan-check.ts`'s wayfinder-child branch as dead text and code; flag those to the docs and code auditors.
- **wizard**: proposed once (main-PC onboarding handoff); no wizard script was ever made. The CoS card's "the user talks to the CoS only; a step handed to the user is a staffing intervention" cuts against its purpose. Its 313 B description loads at every start.
- **workflow-setup**:
  - Already done here (`2026-12-06-workflow-setup.md`; `workflow.md` l.74: "Its rules are this repo's own from now"). `kit/` is a 961,856 B snapshot of kit 0.1.0: stale copies of every role card and `docs/agents/*.md` (113,981 B md) plus `.agents/workflow` and its tests (823,845 B). It is 70% of the folder's bytes. Repo-wide greps hit the stale cards, and `tsconfig.json` `include: ["**/*.ts"]` puts the kit's `.ts` files and tests in typecheck scope (`.agents/**` is only eslint-ignored).
  - Fetch on demand with `npx skills add cookieninja799/cookieninjaSetup --skill workflow-setup` when a kit update is wanted.
- **retro**: the most-read process skill (19 sessions). J: the candidate categories and "mechanical → deterministic check" (this audit's own rule). R: "Files" restates writing-for-agents, and `CODING_STANDARDS.md` doesn't exist here (`standards.md`). Keep as shipped.
- **pr**: `merge-danger.md` records the decision that the template "stays as shipped". 10 of 13 agy builders read it for the report sections. The option, which is the user's call because it reverses that line: fold the 3-section template (~700 B) into `merge-danger.md` and delete the skill (−4,866 B, −29 B start-up). No PRs are opened here.
- **Before any deletion**:
  1. `./wf check` (agent-files) reports `skill-unknown` for a skill a role card's Skills section still names. Edit the CoS card (handoff, triage, wizard) and the researcher card (research) in the same commit.
  2. `workflow-setup/scripts/setup.mjs` `UPSTREAM_SKILLS` reinstalls any missing one on a re-run, and `skills-lock.json` lists all 25. Change both (and the upstream kit in cookieninjaSetup), or `npx skills update` brings them back.
  3. The chief-of-staff skill's Procedures names `implement-spec` and retro: shrink it in the same change.
- **Builder-path skills** (implement-ticket, tdd, code-review, awwwards, codebase-design, diagnosing-bugs, domain-modeling, prototype, writing-for-agents) are also subject to the A/B/C ablation in `preregistration.md`. Its rule 4 deletes any of them no A-run opens, whatever this table says.

## E list (rules that become checks)

1. `package.json` dependency addition without a ticket `Dependency:` line → refuse (awwwards `NEOAPP.md`).
2. Commit-message ticket prefix → commit-msg hook (implement-ticket l.22, builder.md).
3. `Removes:` targets still present on the branch → `./wf check` finding (implement-ticket l.28).
4. Land without a passing check log for HEAD → `./wf land` refusal (implement-ticket l.18).
5. Review base and diff resolve and are non-empty → `./wf review-diff` (code-review step 1).
6. CoS handoff sections, `Interventions:` line, done line → handoff lint (handoffs/README.md; replaces the handoff skill).
7. Wiki claim dated → wiki lint (chief-of-staff "write history").
8. A skill folder no role card, AGENTS.md or `./wf` code names → `skill-unreferenced` finding next to the existing `skill-unknown` (would have flagged grill-me, implement-spec, improve-codebase-architecture, ask-matt, workflow-setup).
9. Already enforced; the prose can go: `open-question-not-needs-info`, `missing-removes`, Status words (`plan-check.ts`); `.claude/skills` symlinks (`agent-files-check.ts`).

## Totals

| | now | proposed |
|---|---|---|
| All bytes in `.agents/skills` | 1,376,991 | ~200,500 (−85%) |
| of which markdown | 461,038 (97 files) | ~195,000 |
| Start-up descriptions, Claude Code (non-DMI only) | 3,466 B (14 skills) | ~1,349 B (11 skills) |
| All descriptions (a harness that ignores DMI) | 4,879 B (26) | ~2,225 B (16; awwwards DMI desc cut to ~200) |
| Skills | 26 | 16 (delete 10) |

Delete: ask-matt, grill-me, handoff, implement-spec, improve-codebase-architecture, research, triage, wayfinder, wizard, workflow-setup.
Shrink: awwwards, chief-of-staff, code-review, implement-ticket, to-spec, to-tickets (+ description trims on code-review, codebase-design, implement-ticket).

## Overlapping pairs

- grill-me ⊂ grilling (grill-me is "call grilling"); grill-with-docs = grilling + domain-modeling.
- domain-modeling ↔ `docs/agents/domain.md` (same file-structure trees, same lazy-create rule).
- implement-ticket ↔ `roles/builder.md` (5 restated rules, see notes); implement-ticket ↔ implement-spec (two build procedures, only one is this repo's).
- implement-spec ↔ `roles/coordinator.md` + `./wf dispatch` (conflicting orchestration).
- handoff ↔ `docs/agents/handoffs/README.md` (contradict: `/tmp` vs committed file).
- chief-of-staff (skill) ↔ `roles/chief-of-staff.md` (delegate, wiki; conflict on tooling after friction).
- research ↔ `roles/researcher.md` (fully restated).
- triage ↔ `triage-labels.md` + `issue-tracker.md` (state machine restated; GitHub flow inapplicable).
- to-tickets ↔ `issue-tracker.md` + `docs/agents/templates/plan/issues/` (location and template conflict); to-spec ↔ `templates/plan/spec.md`.
- wayfinder ↔ `issue-tracker.md` §Wayfinding + `plan-check.ts` wayfinder branch (all unused).
- ask-matt ↔ `workflow.md` (two routers); ask-matt `PHASE-BOUNDARIES.md` ↔ CoS card Smart-zone bullet.
- pr ↔ `merge-danger.md` (template vs repo facts; documented split).
- code-review ↔ `standards.md` + `models.md` (standards sources, review rows).
- retro ↔ writing-for-agents (Files/no-op/pruning advice restated).
- codebase-design ↔ improve-codebase-architecture (vocabulary; DEEPENING.md).
- awwwards `NEOAPP.md` "stack" ↔ `package.json`/`src/` (a cache of code).
- workflow-setup `kit/docs/agents/**` ↔ `docs/agents/**` (stale full copy).
