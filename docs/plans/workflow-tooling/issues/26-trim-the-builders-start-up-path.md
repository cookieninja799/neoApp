# 26: Trim the builder's start-up path to what a check cannot catch

Parent spec: [../spec.md](../spec.md). From the context audit's scorecard, "To do from this result" items 1 and 2 ([scorecard.md](../../../research/2026-12-10-context-audit/scorecard.md)); claim-by-claim detail in [root-and-workflow.md](../../../research/2026-12-10-context-audit/root-and-workflow.md) and [skills.md](../../../research/2026-12-10-context-audit/skills.md) ("implement-ticket"). Filed 2026-12-11 on the user's "yes file them and send them to the mac".

## What to build

In the eval, builders scored the same with the full builder-facing text (A), with only the domain pointers (B) and with almost none (C); the full set cost about 35% more tokens and 40% more time. So cut what a builder reads at start-up to judgment a check cannot hold.

The files on the builder's path, and what the audit says of each claim (R = restates, delete; Ea/Etw = enforced, delete once its check exists; J = keep, short; H = history, to the wiki or delete):

- `docs/agents/roles/builder.md`
- `docs/agents/workflow.md`
- `.agents/skills/implement-ticket/SKILL.md` (the audit's line-by-line list; keep the MIT attribution, the `Stops at` walk, tdd at the spec's seams with red first, the review fix policy, subagents for wide searches)
- the builder's share of `docs/agents/issue-tracker.md` (what a builder needs to read a ticket; the planning half stays for planning roles)
- `docs/agents/environments.md` (the builder needs the checks and the runtime notes for its machine, not the machines it is not on)
- `docs/agents/models.md` (the builder needs "Say which model ran" and how it sets its reviewers' models, not the pick order or pausing)

Rules for the cut:

- Delete a rule only where a check holds it: ticket 25's checks (Status, boxes, runtime evidence, done line at landing), and the checks the audit cites as already enforced (Ea). Where the audit marks a rule Etw and no check exists yet, keep it, compressed.
- **VISION and GLOSSARY:** take the pointers to `docs/VISION.md` and `GLOSSARY.md` (and `domain.md`) out of what a builder reads at start-up: no run in the eval opened them. Keep them for planning roles: the chief of staff card, `to-spec` / `to-tickets`, the spec review. `AGENTS.md`'s Vision line says "before planning a feature or a redesign"; make sure the builder card and `implement-ticket` do not send a builder there, and that the planning roles' cards still do.
- One rule, one place: where the audit's "Duplication" table names a keeper, the others point at it or go.
- History moves to the wiki, not lost.

Use the `writing-for-agents` skill for the rewrite.

**Blocked by:** 25.

**Stops at:** None.

**Where:** local (ai-server).

**Removes:** The restated, enforced and historical claims above from the six files, and the VISION / GLOSSARY / domain pointers from the builder's start-up path.

**Size:** M.

**Status:** ready-for-agent

- [ ] Tests first: `./wf check` (agent files) still passes after the cut; if a card section the check requires would go, the section stays, shortened. Name in the report the byte count of each of the six files before and after.
- [ ] Every claim deleted is either held by a named check (file and rule) or moved to a named wiki page; the report lists them by file.
- [ ] The builder card and `implement-ticket` no longer point a builder at `docs/VISION.md`, `GLOSSARY.md` or `domain.md`; the chief-of-staff card and the spec-review card still reach them.
- [ ] Nothing a coordinator, chief of staff or reviewer still needs is removed from their own path (a search for each deleted rule shows where it now lives).
- [ ] `./wf check` passes.

## Comments
