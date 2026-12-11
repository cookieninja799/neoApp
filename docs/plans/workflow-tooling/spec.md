Status: ready-for-agent

# Workflow tooling: fixes to `./wf` and its docs

Started 2026-12-06 by a chief of staff on omarchy, from `docs/agents/wiki/retro-2026-12-06-fourth-cos-session.md` item 1 (the Claude Code trust dialog on the main PC). This plan holds fixes to the workflow's own code and docs, apart from the product plans (`scene-rebuild`). It is not in `docs/plans/QUEUE.md` and has no `HANDOFF.md`: the queue builds product work, and a ticket here is built when a chief of staff dispatches it.

## Tickets

Built blockers-first. The build order and which tickets can run at once are under "Build order".

| # | Ticket | Blocked by | Status |
|---|---|---|---|
| 01 | [Dispatch names Claude Code's trust dialog and cleans up its worktree](issues/01-dispatch-claude-trust-dialog.md) | - | done |
| 02 | [Handing a step to the user: a stated check, the chief of staff only, no agent writes Claude's trust files](issues/02-handing-a-step-to-the-user.md) | - | done |
| 03 | [A subagent call with no model is refused, by a hook](issues/03-subagent-model-hook.md) | - | done |
| 04 | [A leftover subagent worktree no longer blocks `./wf push`](issues/04-leftover-subagent-worktrees.md) | - | done |
| 05 | [A local `coordinator` row, and `./wf dispatch coordinator` starts one in its own pane](issues/05-coordinator-row-and-dispatch.md) | - | wontfix |
| 06 | [One tab per ticket: where dispatch puts coordinator, builder and reviewer panes, and at what size](issues/06-ticket-tab-placement.md) | 05 | ready-for-agent |
| 07 | [`./wf panes`: this repo's panes by tab, with state and what may close](issues/07-wf-panes.md) | - | ready-for-agent |
| 08 | [`./wf cleanup` and `./wf land`: close the ticket's panes and tab, its worktree and stale sessions](issues/08-wf-cleanup-and-land.md) | 07 | ready-for-agent |
| 09 | [A cap on open panes: dispatch refuses at it and names what could close](issues/09-pane-cap.md) | 06, 07 | ready-for-agent |
| 10 | [`./wf wait`: return at the done line, save a reviewer's findings, close its pane](issues/10-wf-wait.md) | 08 | ready-for-agent |
| 11 | [Dispatch: `--resume` keeps the pane's label, and an `unconfirmed` prompt is retried](issues/11-dispatch-resume-label-and-unconfirmed.md) | 09 | ready-for-agent |
| 12 | [`./wf baseline --with`: show red for a new or extended test file](issues/12-baseline-with.md) | - | ready-for-agent |
| 13 | [`./wf check` runs the workflow's own tests](issues/13-check-runs-workflow-tests.md) | - | ready-for-agent |
| 14 | [The plan check reads a RUNS.md entry that covers several tickets](issues/14-plan-check-multi-ticket-models.md) | - | ready-for-agent |
| 15 | [Docs and the `coordinator-panes` skill: cards, `herdr.md`, the rules the commands cannot hold](issues/15-docs-and-coordinator-panes-skill.md) | 05, 06, 07, 08, 09, 10, 11 | ready-for-agent |
| 16 | [Approval and trust cards the user answers for an agent (Antigravity and Claude Code)](issues/16-approval-and-trust-cards.md) | - | ready-for-agent |
| 17 | [Staffing under memory, load and quota limits is decided by written rules and tooling](issues/17-capacity-and-quota-calls.md) | - | ready-for-agent |
| 18 | [Dispatch sees which provider carries the load, and refuses to pile more on the heaviest](issues/18-provider-balance.md) | - | done |
| 19 | [Pause a row until a date, and review a build from the same provider while the others are paused](issues/19-pause-a-row-and-same-provider-review.md) | - | done (2026-12-08, landed on `master` as `721a0b7`) |
| 20 | [`./wf selftest` is red on the main PC on `master` itself](issues/20-selftest-red-on-the-main-pc.md) | - | needs-triage |
| 21 | [`./wf check` fails when the first-load bundle grows past a budget](issues/21-first-load-bundle-size-budget-in-check.md) | - | needs-triage |
| 22 | [`allowedDevOrigins` in `next.config.mjs`, so the dev server can be opened from another machine by address](issues/22-allowed-dev-origins-for-the-dev-server.md) | - | needs-info |
| 23 | [A `./wf` command that deletes an agent's scratch folder, so reviewers stop leaving them for the user](issues/23-wf-command-to-delete-an-agents-scratch-folder.md) | - | needs-triage |
| 24 | [`./wf dispatch` waits for capacity itself, so agents stop writing their own retry loops](issues/24-dispatch-waits-for-capacity.md) | - | needs-triage |
| 25 | [The checks hold a built ticket's Status, its boxes, its runtime-check evidence and the done line](issues/25-plan-check-holds-status-and-the-done-line.md) | - | done |
| 26 | [Trim the builder's start-up path to what a check cannot catch](issues/26-trim-the-builders-start-up-path.md) | 25 | done |
| 27 | [Delete the skills no role uses, and the `workflow-setup` kit copy](issues/27-delete-unused-skills-and-the-workflow-setup-kit.md) | - | wontfix |
| 28 | [The audit's other skills to delete, which the cards still name](issues/28-skills-the-cards-still-name.md) | 27 | needs-info |
| 29 | [`./wf dispatch coordinator` starts a coordinator on Opus or stronger, in the first tab](issues/29-dispatch-starts-a-coordinator-on-opus.md) | - | done |
| 30 | [Two self-tests fail on master, and `./wf check` does not run the self-tests](issues/30-selftest-fails-and-the-gate-does-not-run-it.md) | - | done |
| 31 | [Dispatch's capacity check reads macOS memory correctly](issues/31-capacity-check-reads-macos-memory.md) | - | ready-for-agent |
| 32 | [The context-size hook never detects a chief of staff, and its test file's amend test fails](issues/32-context-size-hook-chief-detection-and-its-test-file.md) | - | ready-for-agent |
| 33 | [`./wf selftest` still fails 4 tests on the main PC after 30](issues/33-selftest-four-failures-left-on-the-main-pc.md) | - | ready-for-agent |
| 34 | [`./wf land` goes through when only docs commits arrived during its check](issues/34-land-rebases-past-docs-only-commits.md) | - | ready-for-agent |

## Problem Statement

`./wf dispatch` of a `claude` row on a machine that has not trusted the repo root hangs or exits 1 with no output and leaves a worktree behind (ticket 01).

On 2026-12-06 a chief of staff session ran past the smart zone with three in-session coordinator subagents and five builders in flight. The subagents, and the waits they held, died with the session. The user asked for coordinators in "their own session", since waiting on in-session coordinators is "a bit of a speed bump" when a session needs to hand over, and added: "that proably increases the amount of herdr panes we need to manage so it may get more difficult to manage pane sizing labling and tabs management". They floated a skill: "it could be something we bundle into agents skils idk what the best way to do it is but could be an option". Asked where the pane rules live, they chose "Both: commands plus a short skill": commands enforce placement, the cap and cleanup; a short skill covers what a command cannot judge. The same answer carried the yes for a new local `coordinator` Assignment row; its model and rung are still open (ticket 05).

## Design: coordinators in their own panes

### The coordinator

- **Row.** A local `coordinator` row in the Assignment (ticket 05). `./wf dispatch coordinator <name> <brief> --cwd <ticket worktree>` starts it in a Herdr pane on the main PC, the machine with the capacity and the trusted repo root. The model and rung are the user's call (ticket 05's `Open question (user):`); the build uses the recommended default until they answer.
- **Where it works.** In the ticket's worktree, the one its builder uses. It edits only its report, and commits only while its builder is at its done line, so the two never write at once. It never runs `./wf push` or `./wf pull` in the shared checkout, and does not land: `./wf land` runs from the checkout where `master` is checked out, which is the chief of staff's. At the supervised rung the coordinator prepares the landing (`./wf land <branch> --dry-run` green, report written); the chief of staff lands.
- **Bookkeeping on the branch.** The RUNS.md entry, the ticket's checkboxes and the trust-ladder tally are committed on the ticket's branch by the coordinator, so `./wf land` carries them with the work and no agent commits bookkeeping in the shared checkout (2026-12-06: `./wf push` and `./wf pull` refused over another agent's untracked files there, and one push carried another agent's unpushed commit; it cost about 10 minutes). Only what needs the landing commit's hash (the ticket's `done (date, merged to master as <hash>)` line) is the lander's, as one small commit after landing.
- **Subagents.** In-session subagents are for jobs of a minute or two: a lookup, a ticket filed, a file read. Anything that waits on a builder, a review or a check is a pane.

### The report

Each coordinator writes `docs/agents/handoffs/reports-<YYYY-MM-DD>/<name>.md` in its worktree and commits it on the ticket's branch. It lands with the ticket, and before then any session on that machine reads it at the path in the pane's done line. Dispatch's opening prompt names the path. Its shape, in this order:

1. `# <name>: <ticket path>`, then one line each: branch, base commit, built commit, worktree, date.
2. `## Checks`: each command run (`./wf check`, `./wf land <branch> --dry-run`, the ticket's red-on-`master` check) and its result.
3. `## Reviews`: per review, the model, axis, how the model was set, the verdict, and the findings pasted verbatim (saved by `./wf wait <reviewer> --save`, so the reviewer stays read-only). A "reviewed" claim is checkable from this file alone.
4. `## Fix rounds`: what each round changed and its commit.
5. `## For the landing`: the `Models:` line for RUNS.md, Evidence, Merge danger, what is left open, every `Open question (user):` line.
6. The last line is the done line: `DONE coordinator <name>: <ticket> ...` or `NEEDS coordinator <name>: <question>`, as `docs/agents/roles/README.md` defines it.

### Panes: what the commands hold

All pane rules except judgment live in the commands, so a rule cannot be skipped by a session that did not read it.

- **Placement (ticket 06).** One tab per ticket, keyed by the worktree's branch and labeled with it. Coordinator, builder and both reviewers of a ticket go in it, so the first tab holds only the chief of staff and anything with no ticket. `--lane` is accepted and ignored with a warning: the lane's job (keeping a builder's panes together) is the tab's now, and conflicts between parallel tickets are the plan's to prevent ("Build order").
- **Size.** In a ticket tab the first pane takes the left half; the second splits it right (so two panes share the width); every later pane splits the right column down. No pane is ever narrower than half the tab, so `herdr agent read` does not wrap one word a line (2026-12-06: review panes in the first tab, and one agy pane about 4 columns wide whose prompt never landed). A placement that would leave a pane under the minimum width and height in `assignment.json` `machines.<m>.dispatch` is refused as `too_small` before the harness starts.
- **Labels.** Pane: `<name>: <role> (<model>, <rung>)`, as today. Tab: the branch name. A `--resume` keeps the pane's label unless it is told a different row (ticket 11).
- **Cap (ticket 09).** At most four panes in a ticket tab, and at most `maxPanes` in the repo's workspace (a per-machine setting; recommended 4 on omarchy, 10 on the main PC). At either cap dispatch makes nothing, prints status `panes_full` or `tab_full` with each open pane, its state and whether its agent is at a done line, and exits 1. It never closes a pane itself: closing is `./wf cleanup`, `./wf wait --close` or the user. `--force` is the user's call, as for capacity.
- **Closing (tickets 08, 10).** A reviewer's pane closes at its done line (`./wf wait <name> --close`, after saving its findings). `./wf land` ends with `./wf cleanup <branch>`: close every pane whose directory is the ticket's worktree (never the caller's own pane), close the tab once empty, stop background agent sessions whose directory is that worktree, remove the worktree, delete the local branch. 2026-12-06: land closed nothing and panes were closed by hand.
- **Looking (ticket 07).** `./wf panes` lists the workspace's panes by tab with state, done line seen, directory and "may close".

### The short skill (ticket 15)

`.agents/skills/coordinator-panes/SKILL.md`, loaded by a coordinator and a chief of staff before they start or close panes. Only judgment: when to zoom a pane to read it and when `./wf wait --save` is enough; when to ask the user before closing a pane that shows no done line or an open question; when a builder's pane stays for a fix round; whether to start one more pane or wait for a done line. It points at the commands and restates none of them.

### Frictions seen 2026-12-06 and where each lands

- Review panes so narrow that `herdr agent read` wraps one or two words a line, and an agy dispatch `unconfirmed` at an empty prompt in a 4-column pane: placement and `too_small` (06); a retry of the prompt when the pane is wide enough and still empty (11).
- `./wf dispatch --resume` relabeling a pane with the first row's model unless `--model` is passed: 11.
- `herdr agent wait` returning before the done line: 10 (`./wf wait` returns only at a line `DONE|NEEDS <role> <name>:`).
- `./wf baseline` unable to show red for a new or an extended test file: 12.
- Reviewers' findings not saved: the report's Reviews section and `./wf wait --save` (10, 15).
- `.agents/workflow/tests/*.test.ts` not run by `./wf check`: 13.
- The plan check flagging a RUNS.md entry that covers several tickets as "review on the builder's model": 14.
- `./wf land` leaving `origin/<branch>`: 08, as an open question for the user.
- Leftover subagent worktrees blocking `./wf push`: ticket 04, done.

### Out of scope here

Landing by a coordinator (a later rung: it needs to run `./wf land` from the shared checkout, which is the contention above). Panes on a machine other than the one the command runs on (`./wf cleanup` says what it left there). Changing any other role's row.

## Build order

Dispatch rewrites in `dispatch-core.ts` are one chain, since the file is shared: 05, 06, 09, 11. `cli.mjs` (the command table) is shared by 07, 08 and 10, so those are a second chain: 07, 08, 10. The rest touch files of their own.

- **Wave 1, at once, no shared files:** 05, 07, 12, 13, 14.
- **Wave 2, after 05 and 07 land:** 06 (`dispatch-core.ts`) and 08 (`land.mjs`, `cli.mjs`, new files) together.
- **Wave 3, after 06 and 08:** 09 (`dispatch-core.ts`) and 10 (`cli.mjs`, new files) together.
- **Wave 4:** 11 (after 09).
- **Last:** 15 (the docs and the skill touch the cards and `herdr.md`, so it waits for every code ticket).

Until 05 and 06 land, builders and reviewers are started as today.

## Out of Scope

Product code under `src/`.
