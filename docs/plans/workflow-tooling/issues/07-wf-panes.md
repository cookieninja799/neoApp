# 07: `./wf panes`: this repo's panes by tab, with state and what may close

Parent spec: [../spec.md](../spec.md).

## What to build

The user's concern, 2026-12-06: with coordinators in panes "it may get more difficult to manage pane sizing labling and tabs management". Today the only way to see this repo's panes is `herdr pane list` and `herdr agent list`, which also show other repos' workspaces, and nothing says which pane may close. Tickets 08 (`./wf cleanup`), 09 (the cap) and 10 (`./wf wait`) all need the same reading of the workspace, so it is built once here as a module and shown as a command.

What to build:

1. **A module** `.agents/workflow/panes-core.ts`: pure parsing of Herdr's JSON (`herdr workspace list`, `tab list`, `pane list`, `agent list`; read their real output first and write the parser against captured samples kept as fixtures under `.agents/workflow/tests/fixtures/`) into this repo's panes: for each, pane id, tab id and label, pane label, agent name, state (`working`, `idle`, `blocked`, `done`, `unknown`), working directory, and (from a read of the pane's last 40 recent-unwrapped lines) whether a done line `^(DONE|NEEDS) <role> <name>:` is showing and which. The repo's workspace is resolved as dispatch resolves it (`resolveDispatchWorkspace` in `dispatch-core.ts`; reuse by moving what is shared into this module only if that does not edit `dispatch-core.ts`: ticket 06 is rewriting it. Otherwise copy the lookup and say so in Comments, so ticket 09 can unify them).
2. **A closable rule**, also pure: a pane `may close` when its agent shows a done line (DONE) and its role is a review or runtime-check or researcher; or its agent shows DONE and its ticket has landed (its worktree's branch is an ancestor of the trunk); a pane that is `working`, `blocked`, shows NEEDS, or shows no done line never may close. The caller's own pane (`HERDR_PANE_ID`) never may close.
3. **The command** `./wf panes [--json]`: one table, grouped by tab: pane id, label, state, done line (`DONE`, `NEEDS`, `-`), directory (relative to the repo's parent), `close` marker. `--json` prints the same data. It reads only; it closes nothing. Register it in `.agents/workflow/cli.mjs` (`COMMANDS`) with a one-line description.
4. Another repo's workspace is never listed or read.

**Blocked by:** None.

**Stops at:** None.

**Where:** local.

**Removes:** Nothing.

**Status:** ready-for-agent

- [ ] Tests first, seen failing (new `.agents/workflow/tests/panes.test.ts`, on captured Herdr output): the parser groups panes by tab; a pane whose last lines hold a done line is `DONE`; a `working` pane with an old done line above its prompt is not closable; a reviewer at DONE is closable; a builder at DONE with an unlanded branch is not; the caller's pane is not; a pane in another repo's workspace is absent.
- [ ] Run for real in Herdr on either machine: `./wf panes` lists this session's panes under their tabs with plausible states, and `./wf panes --json` parses with `node -e`. Paste the table in Comments.
- [ ] `./wf help` lists `panes`.
- [ ] `./wf check` passes, and `./wf selftest` passes.

## Comments
