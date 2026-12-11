# 27: Delete the skills no role uses, and the `workflow-setup` kit copy

Parent spec: [../spec.md](../spec.md). From the context audit's scorecard, "To do from this result" item 3 ([scorecard.md](../../../research/2026-12-10-context-audit/scorecard.md)); the per-skill evidence is [skills.md](../../../research/2026-12-10-context-audit/skills.md). Filed 2026-12-11 on the user's "yes file them and send them to the mac".

## What to build

The audit lists ten skills to delete. Six of them (`handoff`, `triage`, `wizard`, `ask-matt`, `research`, `implement-spec`) are still named by a role card or by the chief-of-staff skill, so they are not deleted here: ticket 28 asks the user about them. This ticket deletes the other four, in one commit, with the lock file changed in the same commit:

- `grill-me` (an alias of `grilling`; nothing names it but `ask-matt`).
- `improve-codebase-architecture` (only a mention in `docs/agents/domain.md`: drop the mention).
- `wayfinder` (no map exists in `docs/plans`; drop `docs/agents/issue-tracker.md` §"Wayfinding operations" too. `plan-check.ts`'s wayfinder-child branch: remove it if its tests go with it cleanly, else leave it and say so).
- `workflow-setup`, with its `kit/` (a stale 961 KB copy of kit 0.1.0, whose `.ts` files sit in typecheck scope) and `scripts/setup.mjs` / `lib.mjs`. The setup is done here; a later kit update is fetched on demand (`npx skills add cookieninja799/cookieninjaSetup --skill workflow-setup`). Keep the `<!-- workflow-setup:start/end -->` markers in `AGENTS.md` unless the check needs them gone; fix the comment in `.agents/workflow/settings.mjs` that names it.
For each deleted skill: remove `.agents/skills/<name>/`, the `.claude/skills/<name>` symlink, and its `skills-lock.json` entry. The setup script that would reinstall them (`workflow-setup/scripts/setup.mjs`, `UPSTREAM_SKILLS`) is deleted with `workflow-setup` itself, so nothing in this repo puts them back; note in the report that the upstream kit in `cookieninja799/cookieninjaSetup` still lists them (another repo: not changed here).

Before deleting, re-run the audit's "Before any deletion" steps ([skills.md](../../../research/2026-12-10-context-audit/skills.md), Notes): grep every role card's Skills section, `AGENTS.md`, `docs/agents/` and `.agents/workflow/` for each name; if one turns out to be named after all, leave it, add it to ticket 28's list, and say so.

**Blocked by:** None.

**Stops at:** None.

**Where:** local (ai-server).

**Removes:** `.agents/skills/{grill-me,improve-codebase-architecture,wayfinder,workflow-setup}` (with `workflow-setup/kit` and its scripts), their `.claude/skills` links and `skills-lock.json` entries, `issue-tracker.md` §"Wayfinding operations", the `domain.md` mention.

**Size:** S.

**Status:** wontfix

- [ ] Tests first: `./wf check` (agent files) is seen failing on a scratch deletion that leaves a dangling `.claude/skills` link or a card naming a deleted skill (`skill-unknown`), then passes on the real change.
- [ ] One commit deletes the skills, their links and their `skills-lock.json` entries together.
- [ ] A repo-wide grep (excluding `docs/agents/wiki/`, `docs/agents/handoffs/` and `docs/research/`, which are records) finds none of the deleted names except where the report says why.
- [ ] `./wf check` passes, including typecheck without the kit's `.ts` files.

## Comments

- 2026-12-11, chief of staff: set to `wontfix`. Told this ticket would delete grill-me, improve-codebase-architecture, wayfinder and workflow-setup with its kit, the user said: "don't delete 27". Not built; 28, which it blocks, waits with it.
