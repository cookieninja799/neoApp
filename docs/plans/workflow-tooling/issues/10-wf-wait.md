# 10: `./wf wait`: return at the done line, save a reviewer's findings, close its pane

Parent spec: [../spec.md](../spec.md).

## What to build

Seen 2026-12-06: `herdr agent wait <name>` returns when the agent's state flips to idle, which some harnesses show during a sub-task, before the done line (`docs/agents/herdr.md`, "Watch": "`idle` alone is not proof"); and reviewers' findings stayed in their panes, so a later "reviewed" claim could only be checked through briefs (the coordinator's friction 4). Herdr has `herdr pane wait-output --regex <pattern> <pane>` (searches the existing output first, then polls), which waits on the done line itself.

What to build: `./wf wait <name> [--save <file>] [--close] [--timeout <ms>]` (`wait.mjs`, `wait-core.ts`, registered in `.agents/workflow/cli.mjs`).

1. **Wait.** Resolve `<name>` to its pane (`herdr agent get`). Wait on the regex `^(DONE|NEEDS) [a-z-]+ <name>:` in the pane's `recent-unwrapped` output. A done line printed for another name, an older done line above the brief the pane was last sent (compare the line's position with the last prompt: use the pane's state-change sequence or the position of the dispatch's prompt text), or an agent that is only idle, does not end the wait. On a match print the done line alone on stdout; exit 0 for `DONE`, 3 for `NEEDS`, 1 on timeout (with the agent's state), 2 on a lookup failure.
2. **Save.** With `--save <file>`, write the pane's text from the last prompt dispatch sent, through the done line, to `<file>` (create its directory), as the reviewer's findings, verbatim. The reviewer stays read-only: the command writes the file, not the agent. The file is the caller's to put in the report (`## Reviews`, spec) or the ticket's Comments.
3. **Close.** With `--close`, after saving, close the pane (`herdr pane close`) only when the line is `DONE` and the agent's role is a review, `runtime-check` or `researcher` (the role is in the done line). Never a builder or a coordinator pane (they stay for fix rounds and landing), never on `NEEDS`, never the caller's pane. Say what it closed, or why not.
4. Do not change `./wf dispatch`; ticket 11 owns `dispatch-core.ts`.

**Blocked by:** 08 (both register a command in `cli.mjs`).

**Stops at:** None.

**Where:** local.

**Removes:** The "idle alone is not proof" read-it-again step, once ticket 15 rewrites `herdr.md`.

**Status:** ready-for-agent

- [ ] Tests first, seen failing (new `.agents/workflow/tests/wait.test.ts`, fake runner): an idle agent with no done line does not return; a done line for another name does not return; a done line older than the last prompt does not return; `DONE` exits 0 and prints the line; `NEEDS` exits 3; `--save` writes the text from the last prompt to the done line; `--close` closes a reviewer pane at `DONE`, and does not close a builder, a coordinator, a `NEEDS` pane or the caller's.
- [ ] Run for real: dispatch a read-only review (any row) of a one-line diff in a throwaway worktree; `./wf wait <name> --save <file> --close` returns only after the done line prints (compare with `herdr agent wait <name>`, which may return earlier: say what was seen), the file holds the findings and the done line, and the pane is gone. Paste the output and the first lines of the file in Comments.
- [ ] `./wf help` lists `wait`; `./wf check` passes; `./wf selftest` passes.

## Comments

- 2026-12-08, twentieth chief-of-staff session: the class "a user nudge on an agent the chief of staff's watch did not report" has now shown in three counted sessions (the eighth, the sixteenth and the twentieth, by [the twentieth retro](../../../agents/wiki/retro-2026-12-08-twentieth-cos-session.md)), which by the chief-of-staff card calls for one tooling ticket: this one. Add to it: return (a distinct exit code) when the pane's last lines show a stopped harness ("API Error", "Resend your message"); match a done line wrapped after its colon (join the lines); and for an agy pane do not trust `herdr agent wait`, which returned while background tasks still ran. Left for the routine or a session the user names as a tooling session.
