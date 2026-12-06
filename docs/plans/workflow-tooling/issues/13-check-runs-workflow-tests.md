# 13: `./wf check` runs the workflow's own tests

Parent spec: [../spec.md](../spec.md).

## What to build

Seen 2026-12-06: the tests under `.agents/workflow/tests/*.test.ts` are not run by `./wf check`. The repo's `npm test` is vitest and includes only `src/**`; the workflow's tests use `node:test` and run by `./wf selftest` (which runs them under the fixture config `tests/fixtures/config.json`). The new hook tests of tickets 03 and 04 ran by hand with `node --test`, and a broken `./wf` script can land with a green check.

What to change:

1. Add a step to `check.steps` in `.agents/workflow/config.json` that runs `./wf selftest` (name it `workflow`; not `preCommit`, since it takes minutes, unless it measures under 20 seconds: then say so in Comments and decide). It runs after `test` and before `build`.
2. Run it first, on `master`, and record in Comments the result and the time. If any workflow test fails on `master`, do not fix or skip it here: list each as an `Open question (user):` line with its name, its error and a recommendation, and make the step report the failing tests by name. (Ticket 11 and others add tests that must run.)
3. Keep `check-summary` and `check.mjs` honest: `Check OK:` lists `workflow` among its steps; a failure of the step fails the check and names the step; the check's cache (`check-lock.ts`, `--no-cache`) treats a change under `.agents/workflow/` as a reason to re-run it. Read how `check.mjs` decides what to re-run before changing anything.
4. `docs/agents/environments.md` or `docs/agents/herdr.md` need no edit; if the check list is named in a doc that this makes wrong, fix that one line and say where.

**Blocked by:** None.

**Stops at:** None.

**Where:** local.

**Removes:** The by-hand `node --test` run.

**Status:** ready-for-agent

- [ ] Tests first, seen failing (`tests/check.test.ts` or `check-summary.test.ts`, wherever the step list is held): the configured steps include `workflow`, a failing `workflow` step fails the check and names itself in the summary.
- [ ] Run for real: break one workflow test on a scratch branch (for example flip an assertion in `tests/push-tree.test.ts`) and run `./wf check`: it fails at `workflow` and names the test file; revert; `./wf check` ends `Check OK:` with `workflow` listed. Paste both summaries in Comments.
- [ ] Comments holds the run time of the step.
- [ ] `./wf check` passes (with the step in).

## Comments
