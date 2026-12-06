# 15: Docs and the `coordinator-panes` skill: cards, `herdr.md`, the rules the commands cannot hold

Parent spec: [../spec.md](../spec.md).

## What to build

Tickets 05 to 11 put the pane rules in the commands. This ticket makes the docs say what the commands now do (and nothing the commands already say), and adds the short skill the user chose with "Both: commands plus a short skill" (2026-12-06): the judgment a command cannot hold. Write every file with `.agents/skills/writing-for-agents/SKILL.md`: short rules, each with its reason in a clause, no incident history in a card, no restating `--help`.

What to change, once the code tickets have landed (read each landed ticket's Comments and run each command's `--help` before writing a line):

1. **`docs/agents/herdr.md`.** "Start an agent": drop the lanes paragraph for the tab-per-ticket rule (one sentence; the command holds the layout); say a coordinator is started with `./wf dispatch coordinator <name> <brief> --cwd <ticket worktree>`; the cap and its refusals by name (`panes_full`, `tab_full`, `too_small`) with one line on what to do. "Watch": `./wf wait <name>` replaces `herdr agent wait` plus the re-read; `--save` and `--close` for reviewers; the `idle` caveat goes. Add a line pointing at the skill. "Never": nothing is removed.
2. **`docs/agents/roles/coordinator.md`.** Locally the role is filled by the `coordinator` row, in its own pane in the ticket's worktree. Add: the report file and its shape by pointer to the spec's "The report" (the one place the shape is written; copy nothing), the done line at its end; bookkeeping committed on the ticket's branch and never `./wf push` or `./wf pull` in the shared checkout; in-session subagents only for jobs of a minute or two; the supervised rung's landing (prepares, the chief of staff lands); `./wf baseline --with` for the red-on-`master` check; Skills lists `coordinator-panes`. Rungs and Who can fill it say what the row is (the card names no model).
3. **`docs/agents/roles/chief-of-staff.md`.** One rule: start a coordinator in its own pane for any ticket that waits on a builder, a review or a check, and keep a subagent for work of a minute or two; the pointer to the coordinator's report as the way to pick up a ticket; "Cleanup after a ticket lands" now says `./wf land` runs `./wf cleanup` and what is left for the session (the remote branch, panes on the other machine, stale sessions it reports). "Watching Herdr builders" points at `./wf wait`. Remove what the commands now do from these bullets.
4. **`docs/agents/roles/README.md`, "Shared rules".** The Herdr pane line: the label is set by dispatch; a reviewer's pane closes at its done line with `./wf wait --close`; a ticket's panes close at landing with `./wf cleanup`.
5. **`docs/agents/roles/builder.md` and `coordinator.md`.** `./wf baseline --with <ref> <test files> -- <command>` for a new or an extended test file (one clause each).
6. **`docs/agents/workflow.md`, "Decided".** One dated line: 2026-12-06, the user chose commands plus a short skill for the pane rules, and a local `coordinator` row; the row's model and rung as the user answered (ticket 05's open question; if still open, say so).
7. **The skill** `.agents/skills/coordinator-panes/SKILL.md` (frontmatter `name`, `description` in the pointer style of `writing-for-agents`: front-load the trigger, one trigger per branch; not `disable-model-invocation`, since coordinators and chiefs of staff should find it). Only judgment, no restated command: when to read a pane in full or zoom it (`herdr pane zoom`) and when `./wf wait --save` is enough; when to ask the user before closing a pane (no done line, a `NEEDS`, a question on screen, work its agent did not commit); when a builder's pane stays for a fix round and when a coordinator's closes; whether to start one more pane or wait for a done line when the cap is near; what a coordinator does when its builder or reviewer is silent past the usual time; how to hand a coordinator's report to the next session. Under 60 lines. It points at `herdr.md` and `./wf panes`.
8. **The link** `.claude/skills/coordinator-panes -> ../../.agents/skills/coordinator-panes`, as the other shared skills have (`./wf check:agents` reports `missing-link` without it). If an edit under `.claude/` is refused, do not work around it: put the exact `ln -s` command in Comments and say so in the done line.
9. **`AGENTS.md`**, "Running agents in parallel": the pointer line gains the skill's name, nothing else.

**Blocked by:** 05, 06, 07, 08, 09, 10, 11.

**Stops at:** None.

**Where:** local.

**Removes:** The lanes text and the "idle alone is not proof" re-read steps in `herdr.md` and the chief-of-staff card, and every line of those files that a command now holds.

**Status:** ready-for-agent

- [ ] No rule appears in two places: for each rule a command holds, the doc names the command and not the rule's numbers (check by reading `./wf dispatch --help`, `./wf panes`, `./wf wait` and `./wf cleanup --help` beside the diff, and say in Comments that you did).
- [ ] The skill is under 60 lines, holds no command's behavior, and `./wf check:agents` passes with its link in place (or the `ln -s` is in Comments and the done line says so).
- [ ] A fresh agent given only the skill and `herdr.md` can answer, and Comments records the answers of a read-only subagent (cheaper model) to: "A review pane shows `NEEDS` and the cap is reached: what do you do?", "The builder's pane is idle with no done line: close it?", "Where does the coordinator's report go and who lands the ticket?" (the answers match the docs).
- [ ] The cards name no model; `./wf check` passes.

## Comments
