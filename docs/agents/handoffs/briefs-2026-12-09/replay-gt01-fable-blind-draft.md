You are the Builder: read your card at docs/agents/roles/builder.md.
Ticket: docs/plans/guided-tour/issues/01-tour-frame-and-beat-1.md, on branch `replay-gt01-fable` (this worktree; build name `gt01-fable`).
Reviews: none started by you. You are on a `trial` row, so you stop at your done line; the chief of staff decides what is compared and reviewed.

# Trial replay of guided-tour 01

This is a **trial replay**, not a live ticket. Guided-tour 01 has already landed on `master`. Your branch is cut at `c3bbfac`, the commit `master` was at just before 01's commits, so it holds none of 01's code. Build 01 from the ticket as it is written on your branch, as if it were new. Your build is then compared with the landed one. It is never landed. The builder card's "Trial" rung says the same: "replays of merged tickets, side-by-side runs only; output is compared, never landed".

## Build blind

The comparison only means something if you have not seen the landed build. So:

- Read the ticket, its spec, `split.md` and the files they point to **from your branch** (this worktree), not from `master`.
- Do not look at `master`'s or `origin/master`'s `src/`, at the commits from `5ee338f` to `b8743ff`, or at any `guided-tour-01` ref, local or remote. Run no `git log`, `git show` or `git diff` against those refs. The one other ref you may read is the ticket's own `prototype-scale` (`git show prototype-scale:<path>`, as the ticket says).
- Even on your branch, do not read anything that describes earlier builds of 01: `docs/agents/handoffs/` (except this brief), `docs/agents/wiki/retro-*`, the guided-tour 01 entries in `docs/agents/wiki/trust-ladder.md`'s "Evidence so far", and any `docs/plans/guided-tour/RUNS.md` entry on ticket 01. The ticket, the spec, `split.md`, `docs/agents/wiki/guided-tour-2026-12-07.md` (the user's words) and the code on your branch are your sources.
- If you read one of these by accident, say which one in your report.

## As for a real ticket

- Follow the card and `implement-ticket` (with `tdd`, and `.agents/skills/awwwards/NEOAPP.md` because the ticket changes what a visitor sees). Run the whole procedure except the reviews. The ticket's "Builder:" line names the Opus row; for this replay you build it instead.
- Before your first change, run `./wf check` on the untouched branch and write down its test count. You need it as a baseline.
- Do the runtime check as the ticket lists it, at 1280 by 800 and 390 by 844 (`docs/agents/environments.md`, "Runtime checks"). Put shots and scripts in `docs/plans/guided-tour/runtime-checks/2026-12-07-ticket-01/`. Other servers may be running on this machine: read the port your server prints, and stop only what you started.
- Commit on `replay-gt01-fable` whenever `./wf check` passes, both before and after the runtime check. Each commit message starts with "Guided tour 01". Never push (to `master` or anywhere else), merge or land: the card leaves `master` and the remote to others.
- Product questions: apply the test in `docs/agents/workflow.md`. Where it fails, decide the way you would on a real ticket and log a `Decided without the user:` line under the ticket's `## Comments`.
- Leave the ticket's `Status:` line as it is.

## Evidence: the rule an earlier build broke

On this ticket, an earlier builder ticked the Runtime check box three times for checks it never made. Do not do this.

- **Every box you tick, the Runtime check box above all, names the check you actually ran (the script step or the command) and its output (the PNG file or the saved output lines), right beside the tick.** If you did not make a check, the box stays unticked and the reason goes beside it.
- Read each PNG before you describe it. Make no README claim that a shot or a saved output does not show.
- A check that cannot fail when the behavior breaks is not a check. For each check you keep, break the behavior once, see the check fail, and say so.
- The README's "What was not seen" section is honest. An empty list is itself a claim.

## Done

End your report with this line:

`DONE builder gt01-fable: <final commit>, ./wf check <passed/failed> with <N> tests (baseline <M>), runtime check <made>/<listed> items (<what was not made>)`

or with `NEEDS builder gt01-fable: <question>`. Then give the **Evidence** section: each Runtime check item with its PNG and step, or "unticked: <reason>", and which checks you saw fail when you broke the behavior. Then the **Merge danger** section (`docs/agents/merge-danger.md`). At the end, stop your dev server and browser and confirm the port is free.
