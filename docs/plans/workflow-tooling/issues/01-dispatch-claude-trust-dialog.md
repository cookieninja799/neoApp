# 01: Dispatch names Claude Code's trust dialog and cleans up its worktree

Parent spec: [../spec.md](../spec.md).

## What to build

Seen on the main PC (`desktop-2o35kmv`) 2026-12-06, in `docs/agents/wiki/retro-2026-12-06-fourth-cos-session.md` item 1: dispatching a `claude` row (`./wf dispatch standards-review onboard-test ... --worktree onboard-dispatch-test`) printed nothing and exited 1; a retry failed with `git worktree add failed: ... branch 'onboard-dispatch-test' already exists` because the first try left its worktree behind; `herdr pane list` showed the pane `blocked` at "Is this a project you created or one you trust?".

What the code does today (checked against `.agents/workflow/dispatch-core.ts` as last changed in `bc7d126`; the line numbers are from that file at `a8262c2`):

- `TRUST_DIALOG_PATTERN` (line 1028) is `/workspace trust|trust this workspace|trust the contents of this (directory|project)/i`. It does not match Claude Code's dialog ("Is this a project you created or one you trust?", options "Yes, I trust this folder" and "No, exit"), so `isWorkspaceTrustDialog` is false for it.
- A trust key is sent only when `roleConfig.kind` is `agy` or `grok` and dispatch made the worktree this run (lines 1584 to 1591). The help text (line 336) still says "cursor: a", but no code sends it and a cursor row is refused (line 91), so only agy and grok get an answer.
- At start, a failed `herdr agent start` with `agent_not_ready` is rethrown unless the pane text is a trust dialog, a quota screen or agy's banner (lines 1483 to 1491). Claude's dialog is none of those, so the error is thrown and the CLI exits 1 with nothing useful. This matches the exit 1 above.
- `git worktree add` is at line 1401 and nothing in `dispatch-core.ts` removes a worktree (no `worktree remove` anywhere), so every refusal after it leaves the worktree and its branch, and the next try fails on "branch already exists".
- If the start does succeed and the pane still shows Claude's dialog, the pattern misses it and the brief is typed into the dialog.

The worktree variant of the dialog says "This folder is part of the repository ... Saying yes trusts that whole repository"; the main folder's does not. Accepting it is the user's decision, so dispatch must not accept it for a `claude` row (unlike agy and grok, whose answer is scoped to the worktree).

What to change:

1. `TRUST_DIALOG_PATTERN` also matches Claude Code's dialog (the phrases "project you created or one you trust" and "Yes, I trust this folder" as a pair is enough; keep agy's and Grok's wording matching).
2. A `claude` row that meets the dialog (at start, or after the prompt) ends with status `trust` (or `trust_stuck` where that status already applies) and `paneTail`, with a message that says the dialog is the user's to answer, that accepting trusts the whole repository, and how to resume (`--resume <name>`). It does not send a key. It removes the worktree dispatch made this run (and its branch) before it returns, because the pane that would use it is not going to be answered by dispatch; the message says the worktree was removed and that a later dispatch makes it again. A worktree this run did not make, and every `--resume`, is never removed. Decide with the user's wording in mind: whether the pane is closed too is the builder's call, state it in the report.
3. The failed-start path (`agent_not_ready`) reaches the same result for Claude's dialog instead of throwing.
4. `docs/agents/herdr.md` line 17 says which harnesses get the trust answer: agy and grok in a worktree dispatch made (the code has no Cursor key; the help text at line 336 still lists one, so fix or drop it), and that a `claude` row does not (the user answers, or the machine already trusts the repo root).
5. `docs/agents/environments.md` gains the one-time step for a new machine in "Start of every session" or the machine-onboarding section: the repo root needs a Claude Code trust entry (run `claude` once interactively in the clone and accept) before a `claude` row can start there. Replace or tighten the main PC's existing "Trap" bullet about the dialog so the two do not say different things. Also add a note to keep stderr when dispatching over ssh: the `2>/dev/null` on the ssh wrapper hid dispatch's message in the incident above; drop it for `./wf dispatch` (it stays fine for the post-quantum warning on quick reads).

**Blocked by:** None.

**Stops at:** None.

**Where:** local. The tests are fake-runner tests and run anywhere; a real dialog check needs a machine whose `~/.claude.json` has no trust entry for the repo, so it is optional and the user's.

**Removes:** Nothing.

**Status:** done (2026-12-06, on branch workflow-tooling-01, not merged)

- [x] Tests first, seen failing (in `.agents/workflow/tests/dispatch.test.ts`, on fake pane text, as the existing agy and Grok trust tests are):
  - `isWorkspaceTrustDialog` is true for a captured Claude Code dialog ("Is this a project you created or one you trust?", "Yes, I trust this folder", "No, exit"), and for the worktree variant ("This folder is part of the repository ... trusts that whole repository"), and still true for the existing Cursor, agy and Grok texts; it is false for ordinary Claude pane text (a ready prompt, a work log that mentions "trust").
  - A `claude` row whose pane shows the dialog in a worktree dispatch made this run comes back `trust` (or `trust_stuck`), with `paneTail` containing the dialog, and the runner saw no `send-keys` and no prompt send.
  - The same when `herdr agent start` fails with `agent_not_ready` and the pane shows the dialog: a result with a named status, not a thrown error.
  - That result removes the worktree and branch dispatch made (the runner saw the remove), and a retry of the same `--worktree <branch>` does not fail on "already exists". With `--cwd` or `--resume`, nothing is removed.
  - agy and grok behaviour is unchanged (their existing tests still pass).
- [x] No Claude row ever receives a trust key from dispatch (a test asserts it for both a fresh worktree and `--cwd`).
- [x] `docs/agents/herdr.md` line 17 and `docs/agents/environments.md` carry (d) and (e) above, and the main PC's trap bullet agrees with them.
- [x] `./wf dispatch --help` text about trust (lines 334 to 357) names the Claude behaviour.
- [x] `./wf check` passes (the kit copy under `.agents/skills/workflow-setup/kit/workflow/` is updated the same way if `./wf check` or the kit's own rule requires it).

## Comments

- Built test-first: five of the seven new tests failed before the change. `TRUST_DIALOG_PATTERN` matches Claude's question and first option as a pair. `trustResult` hands a `claude` row to `claudeTrustResult`: no key; with a worktree made this run it closes the pane, then `git worktree remove --force` and `git branch -D`; with `--cwd` or `--resume` it removes and closes nothing and keeps the slot.
- The kit copy under `.agents/skills/workflow-setup/kit/workflow/` was not changed: `./wf check` does not read it, `workflow-setup`'s "Updating" says kit files are compared by hand when a newer kit is taken, and it already differs from the live files in `dispatch-core.ts`, `dispatch.mjs` and the dispatch tests.
- Decided without the user: dispatch closes the pane as well as removing the worktree when a `claude` row meets the dialog in a worktree it made, because that pane's folder no longer exists, so an answer there would trust a deleted path and `--resume` would brief an agent in it; the message and `paneTail` carry the dialog, and says to trust the repo root once and dispatch again. With `--cwd` or `--resume` the pane stays open, since the user can answer it there.
