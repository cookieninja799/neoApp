# Brief: coordinator on the main PC, evening of 2026-12-06

You are a Coordinator in a Herdr pane on the user's main PC, on Claude Sonnet at the `supervised` rung (the user's answer on workflow-tooling ticket 05, 2026-12-06). The chief of staff that started you ran on the user's laptop (omarchy) and is expected to lose its network while the user drives home. Nobody will answer you until a new chief-of-staff session starts, so write everything down in the repo.

Label your pane first: `herdr pane rename "$HERDR_PANE_ID" "pc-coord (sonnet, supervised)"`.

## Update, 19:20 EST: the user's yes

After this brief was written the user told the chief of staff: "yes land 04 and start the next wave i gtg very soon". This overrides "stop short of the landing" in Job 1 and "dispatch none of them" in Job 2:

- Land connected-system 04 when it is ready (`./wf land connected-system-04`) and do the record.
- Then dispatch 05, 08 and 09 on this machine: Claude Sonnet builders, `agy` Hydrogen reviews, no `agy` Neon builder.
- The yes covers ticket 04's landing only. Take 05, 08 and 09 through reviews and checks to ready-to-land, write that under each ticket's Comments, and wait for the user's yes on each.

## Read first

- `AGENTS.md`, `docs/agents/roles/README.md`, `docs/agents/roles/coordinator.md`, `docs/agents/workflow.md`, `docs/agents/herdr.md`, `docs/agents/merge-danger.md`, and this machine's section of `docs/agents/environments.md`. Run `./wf preflight`.
- `docs/agents/handoffs/2026-12-06h-chief-of-staff.md` (the eighth session's handoff) and, in `2026-12-06g-chief-of-staff.md`, the "Fourth update, the state to resume from".
- `docs/agents/handoffs/briefs-2026-12-06/resume-cs04.md` if it exists: the previous coordinator's state for ticket 04. If it does not exist, that coordinator was cut off before writing it: read the three panes (`cs04`, `cs04-spec`, `cs04-std` in workspace `wK`) with `herdr agent read <name> --source recent-unwrapped --lines 70`, `docs/plans/connected-system/RUNS.md` and ticket 04's Comments, and work out the state yourself. Either way, read the panes before trusting any record.

## Job 1: connected-system ticket 04, up to the landing

Take it through what is left, in the order the g handoff's fourth update gives: the standards findings file copied to the main checkout and committed; a browser check at 1280x800 and 390x844 on both fixture days (`?fixture=far|close`; pattern `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-11/rc.mjs`), looking at the screenshots yourself for lost NEOs or a shrunken Earth; a fix round to the `cs04` builder with a review of the fix commit when findings need it; the branch brought up to `master` through the builder; `./wf check` green.

Then stop short of the landing. At `supervised` you land only with the user's yes, and the user is away. Write under ticket 04's `## Comments` that it is ready to land, with the commit, the findings files, the screenshot paths and the models that ran, and leave the three panes and worktrees in place. If a new chief of staff or the user tells you in this pane that the user said to land, run `./wf land connected-system-04` and do the record (RUNS.md with its Models line, ticket status, spec table, trust-ladder tally, panes closed, worktrees and branches removed).

## Job 2: while 04 waits

Write the builder briefs for wave 3 of `docs/plans/connected-system/split.md` (tickets 05, 08 and 09) from the template in `docs/agents/roles/briefs/`, as `briefs-2026-12-06/build-cs05.md`, `build-cs08.md`, `build-cs09.md`. Ticket 08's brief carries the cs04 builder's note that any shader it creates needs the log-depth chunks. Dispatch none of them before 04 is on `master`.

## Constraints

- The user paused Antigravity Neon builders until at least 21:10 EST on 2026-12-06, and after that the user is asked once before the next one (`docs/agents/wiki/agy-builder-pause-2026-12-06.md`). Start no `agy` Neon builder. Builders are Claude Sonnet; reviews are `agy` Hydrogen rows, started with `./wf dispatch ... --worktree <new name>`, each writing its findings to a file that ends up on `master`. Use as few review rounds as the rules allow.
- An approval or trust card is the user's (`docs/agents/wiki/approval-cards-are-the-users.md`): press none; write down which pane shows it and what it says.
- Never edit the Assignment, a rung, or a Claude Code settings or trust file.
- Everything runs in panes on this machine. Commit with `git commit -m "<message>" -- <your paths>` and push with `./wf push` from this machine's main checkout.
- Touch only panes for ticket 04 and ones you start.

## When you stop

Write `docs/agents/handoffs/briefs-2026-12-06/pc-coord-report.md`: what is done, what waits on the user (each with what you checked and when), what you decided without the user, friction with exact errors, models that ran. Commit, push, and end with the done line your card defines.
