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

**Status:** done (2026-12-11, on branch workflow-tooling-26, not merged)

- [x] Tests first: `./wf check` (agent files) still passes after the cut; if a card section the check requires would go, the section stays, shortened. Name in the report the byte count of each of the six files before and after.
- [x] Every claim deleted is either held by a named check (file and rule) or moved to a named wiki page; the report lists them by file.
- [x] The builder card and `implement-ticket` no longer point a builder at `docs/VISION.md`, `GLOSSARY.md` or `domain.md`; the chief-of-staff card and the spec-review card still reach them.
- [x] Nothing a coordinator, chief of staff or reviewer still needs is removed from their own path (a search for each deleted rule shows where it now lives).
- [x] `./wf check` passes. (Every step but `build`, which fails the same way in a worktree on the Mac mini on `master`: see Comments.)

## Comments

Built 2026-12-11 by `wt26` (Opus, Mac mini), on ticket 25's head (51d16b9).

Bytes before → after (after fix round 1): `roles/builder.md` 3594 → 3399; `workflow.md` 5384 → 5515; `implement-ticket/SKILL.md` 4307 → 2785; `issue-tracker.md` 3338 → 3237; `environments.md` 9573 → 9228; `models.md` 5872 → 5832. The audit's larger cuts (its byte table starts from 7.7 to 11.7 KB per file) were mostly made before this ticket; most of what is left is Etw with no check yet, so it stays.

Deleted, by file, and what holds it now:

- `roles/builder.md`: "the chief of staff or Coordinator sets Status at merge" → `./wf land` refuses a branch whose ticket is not `done` (`ticketNotDoneRefusal`, `land-decision.ts`) and `done-with-open-boxes` (`plan-check.ts`); the old rule → wiki `ticket-status-on-the-branch-2026-12-11`. "Never make and remove a worktree by hand" → `./wf baseline` (`baseline.mjs`), kept as the positive pointer. "Ask, with your recommended answer, then wait" → `workflow.md`, Product question (pointer kept). "The Vision and the ticket win over the skill" → "The ticket wins"; "Vision wins" lives at `.agents/skills/awwwards/NEOAPP.md:7`, the page the card's awwwards line sends a builder to first. `domain-modeling` dropped from "As the ticket needs" (a planning skill; the chief-of-staff card lists it).
- `implement-ticket/SKILL.md`: the card rules it restated (commit prefix, report, product-question wording, Status and boxes, reviewer models) → `roles/builder.md`; "`Open question (user):` sets `needs-info`" → `open-question-not-needs-info` (`plan-check.ts`); "`./wf check` once at the end … with a last line naming what failed" → `check.mjs` prints it, and `./wf land` runs `./wf check` (`land.mjs` step 6); the description's "agent may start itself" reason → wiki `implement-ticket-origin`. Kept: MIT attribution, the `Stops at` walk, tdd at the Testing Decisions seams with red first, the review fix policy, subagents for wide searches.
- `issue-tracker.md`: the `**Where:**` line → `missing-where` / `unknown-where` (`plan-check.ts`, whose message lists the values); "`./wf check:plans` holds that" (needs-info) → `open-question-not-needs-info`. Split into "Reading a ticket" (the builder's share) and "Writing a plan" (planning roles).
- `environments.md`: the ai-server case-insensitive-filesystem note → `src/lib/tracked-file-names.test.ts`, history → wiki `ai-server-mac-mini`; ai-server set-up dates, the context-eval earlier use and the 2026-12-11 sign-in record → wiki. Added: the worktree `build` trap on the Mac mini, so the next builder doesn't spend time on it.
- `models.md`: "Dispatch runs the `balance` check itself" → `dispatch-core.ts` (`checkBalance`); `GLOSSARY.md` in "A broken written rule" → `standards.md` lists it.
- `workflow.md`: `GLOSSARY.md` in the product-question test → `standards.md` lists it (`VISION.md` stays, since only its Principles are in `standards.md`: fix round 1); step 5 "the Coordinator … sets the ticket's status" now matches the land gate.

Pointers: the builder card and `implement-ticket` name none of `VISION.md`, `GLOSSARY.md`, `domain.md`. `workflow.md`'s product-question test names `VISION.md` again (fix round 1): a builder reaches it only through that test, when a design question is open. The chief-of-staff card (Given, "Planning a feature, a spec or tickets") and the spec-review card (Given) now link them; neither named them before, they reached them through `AGENTS.md` and `standards.md`. The upstream `tdd` skill still says "read `GLOSSARY.md` (if it exists)"; it stays as shipped.

Kept though the audit marks it Etw, because no check exists: commit prefix `<Plan> NN:` (no commit-msg hook), "a check keeps its strength", the new test seen failing on `master` (no land gate), `Removes:` targets deleted, the finish-line arithmetic, the swap needing the user's yes, the headless reviewer flags, the cheaper model for a chief of staff's subagents (the subagent-model hook is Claude Code only and only asks for a model), the empty-`node_modules` and `window is not defined` quirks (preflight WARNs only for the clone it runs in; the `three` lint rule covers `src/lib` only).

- Decided without the user: every Builder now sets its ticket `done (…, on branch …, not merged)`, ticks the boxes and marks the table row; the Coordinator records the landing commit. Ticket 25's land gate reads the Status on the branch, so "the Coordinator sets it at merge" could no longer be followed without a commit to the builder's branch. The closest pattern is the routine builder's, and the briefs already asked for it. The rule lives whole in `builder.md`, "Hands back"; `coordinator.md` (Hands back), `spec-review.md` and `standards-review.md` (May not touch) and `workflow.md` (How work moves) point at it (fix round 1). The builder brief template's "Set the ticket's Status" line went.
- Fix round 1 (both Sonnet reviews): `implement-ticket` commits the finished ticket before the review step, and commits review fixes after; its "standards sources are the files `standards.md` lists" line is back; `VISION.md` is back in the product-question test; the wiki history is split by topic (`ticket-status-on-the-branch-2026-12-11`, `ai-server-mac-mini`, `implement-ticket-origin`) with commits cited; the Status hand-off is said once.
- Fix round 2 (standards review): the product-question test no longer counts VISION's "Open questions" as settling a question; one sentence sends any question touching them to the user, as `docs/VISION.md` says. No other file restates the test (grep "Open questions" under `docs/agents` and `.agents/skills`: history and the kit's template only). The builder card's Purpose and `implement-ticket`'s description now say commit, then review and commit the fixes.
- The kit copies under `.agents/skills/workflow-setup/kit/` are left as shipped (an upstream skill), as in 25.
- `./wf check`: plans, agents, typecheck, lint and test (73 files, 858 tests) pass; `build` fails in this worktree as it does on `master` (Turbopack finds `next` from the main clone's `node_modules`). This ticket changes only `docs/` and `.agents/skills/implement-ticket/`.
