# Brief: coordinator on the main PC, 2026-12-11 (`pc-coord10`)

You are a Coordinator in a Herdr pane on the user's main PC, on Claude Opus at the `supervised` rung. Your name is `pc-coord10`. The thirty-sixth chief-of-staff session (omarchy) started you. It may end before you do: everything you learn goes into your report file, committed and pushed.

Label your pane first: `herdr pane rename "$HERDR_PANE_ID" "pc-coord10 (opus, supervised)"`.

## Read first

- [coordinate-pc-8.md](../briefs-2026-12-10/coordinate-pc-8.md): its steps 2 to 5 (builder, reviews, fix rounds, ready to land), "Keep your context small", "Constraints" and "Your state file" hold for you, with `pc-coord10` for `pc-coord8` and your report at `docs/agents/handoffs/briefs-2026-12-11/pc-coord10-report.md`.
- [coordinate-pc-9.md](coordinate-pc-9.md) and [pc-coord9-report.md](pc-coord9-report.md): the last run on this machine (how Sonnet reviews of an Opus build were dispatched; its friction).
- The ticket: [connected-system 20](../../../plans/connected-system/issues/20-neo-view-drag-orbits-the-rock.md), and the comments in [guided-tour 05](../../../plans/guided-tour/issues/05-beat-4-beside-a-rock.md) about the NEO view pose (05 landed as `2a49504` and changed the pose 20 builds on; its notes on the drag, the wheel and Earth's off-screen sentence are for 20).

Run `./wf preflight` and `./wf pull` in `~/projects/neoApp`, then `herdr pane list`. The `neoApp` Herdr workspace may be gone (closing pc-coord9 removed `wM`); dispatch makes what it needs.

## The job: connected-system 20 to ready to land

- Builder: Claude Opus (`--model opus`), worktree `connected-system-20`, from `master`. The ticket's prototype reference is variant C's `OrbitControls` on `prototype-scale` (`git show prototype-scale:src/components/Scene/prototype-scale/VariantC.tsx`, about line 522); the drag shots are under `docs/research/2026-12-07-prototype-against-build/shots/`. The builder runs the ticket's runtime check in a browser at both sizes and saves screenshots.
- Reviews: Claude Sonnet, `--model sonnet --builder-provider anthropic` (same-provider review while Gemini/agy is paused until 2026-12-13 00:16 EST and Grok is out of usage). Copy dispatch's "same-provider review: …" line into your report. No `agy` dispatch at all.
- At zero blocking: rebase onto `origin/master`, `./wf check`, the runtime check once more, then write **ready to land** with the commit, both done lines, the merge-danger lines, and what a person should look at (the ticket's "a person's eye" box stays for the user).

A question that passes the product-question test goes under "Waits on the user", pushed at once, and the ticket stops there. Do not start any other ticket. You do not land. Start no dev server for the user.

The chief of staff works until about 12:00 EST on the user's word. At 11:45 EST, wherever you are, push your report with a current state line; carry on after that unless told to stop.

When the ticket is ready to land or stopped, or your context passes about 150k tokens, write a hand-over section at the top of your report, commit, push, and end the report with your card's done line (`DONE coordinator pc-coord10: …` or `NEEDS …`).
