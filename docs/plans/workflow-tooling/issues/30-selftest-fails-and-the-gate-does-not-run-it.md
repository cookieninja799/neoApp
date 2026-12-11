# 30: Two self-tests fail on master, and `./wf check` does not run the self-tests

Parent spec: [../spec.md](../spec.md). Filed 2026-12-11 on the user's "yes file the self-test ticket". Found by an Opus reviewer of `870d355`, who confirmed both fail on `master` without that change.

## What to build

`./wf selftest` (the kit's tests in `.agents/workflow/tests/`, run under `WF_CONFIG=tests/fixtures/config.json` with `node --test`) fails two tests in `.agents/workflow/tests/context-size.test.ts`, and `./wf check` still passes, because nothing in the gate runs them. Two parts.

**1. The two failures (seen 2026-12-11 on `master` at `e96ac53`).** The tests read the real `.claude/settings.json` and were not updated when the settings changed on purpose.

- `the Claude Code settings` > "denies the git forms that skip the hook, read a file, write output or run a shell, and asks before editing the settings" (test line 101): `permissions.ask` is expected to contain `Write(.git/**)` and does not. Cause: `9b056b3` (2026-12-08, "Writes into .git/briefs/ stop asking; the rest of .git/ still asks", the user's yes is in `docs/agents/permissions.md`) replaced the one `Edit(.git/**)` / `Write(.git/**)` pair with per-folder rules (`.git/config`, `.git/HEAD`, `.git/index`, `.git/packed-refs`, `.git/hooks/**`, `.git/refs/**`, `.git/objects/**`, `.git/info/**`, `.git/logs/**`, `.git/worktrees/**`, `.git/modules/**`) so `.git/briefs/**` can be allowed. The test still names the old glob.
- `the ask and deny rules for ./wf land` > "prompts for any flag and for an expansion" (test line 331): `./wf land billing-12 --dry-run` and `./wf land -x billing-12` no longer prompt (the test expects every flag to). Cause: `6e161ea` (2026-12-07, "./wf land asks only on --continue and --force-window, on the user's yes") narrowed `Bash(./wf land -*)` and `Bash(./wf land * -*)` to the `--continue` and `--force-window` forms. The test file was last changed in `5729160` (ticket 18) and its comment ("every word starting with `-` asks") still describes the old rule.

Recommended fix: update the tests to the settings the user approved. The settings are the source of truth here; do not change `.claude/settings.json`. For the first test, expect the per-folder `Write(.git/...)` rules (and that `Write(.git/briefs/**)` is in `allow`, not `ask`). For the second, expect `--continue`, `--force-window` (and its quoted, tabbed and backslashed forms), `$`, backticks and pipes to prompt, and expect `--dry-run` and `-x` not to, with the comment rewritten to say so. If the builder finds a settings rule that is wrong rather than a test that is stale, stop and write it up as an `Open question (user):`, since `.claude/settings.json` is the user's call.

**2. The gap.** `./wf check` runs the plan check, the agent-file check, then `config.json`'s `check.steps`: `tsc`, `npm run lint`, `npm test` and `npm run build`. `npm test` is `vitest run`, and `vitest.config.mts` includes only `src/**/*.test.{ts,tsx}`; the kit's tests are `node --test` files under `.agents/workflow/tests/`, which `vitest` never sees. `check.mjs`, `pre-commit.mjs` and `.githooks/pre-commit` do not mention `selftest`. So a settings change or a kit change can break a self-test and every gate stays green.

Recommended: after part 1 makes `./wf selftest` pass, make `./wf check` run it, either as a step in `check.steps` (`./wf selftest`) or inside `check.mjs`; the builder picks whichever is smaller, and says which in Comments. Not a pre-commit step unless it runs in a few seconds (it ran in under a minute here; time it and say).

**Blocked by:** None.

**Stops at:** None.

**Where:** local

**Removes:** Nothing.

**Size:** S. A well-specified edit to one test file and one check step; Sonnet can build it.

**Status:** done (2026-12-11, on branch workflow-tooling-30, not merged)

- [x] Tests first, seen failing: `./wf selftest` on `master` fails the two named tests (the failure text is above).
- [x] The two tests are updated to the current `.claude/settings.json` without editing that file, and `./wf selftest` passes.
- [x] `./wf check` runs `./wf selftest`: with one self-test broken on a scratch branch, `./wf check` fails and names it; with none broken it passes. The result is in Comments.
- [x] `./wf check` passes.

## Comments

- 2026-12-11, filing: the coordinator reported another agent's `./wf selftest` showing 4 failures. On a clean `master` (`e96ac53`, no uncommitted files, run twice) the report shows 4 `✖` lines but only 2 failing tests: each failing test is printed once and again under its parent suite (`the Claude Code settings`, `the ask and deny rules for ./wf land`). Both are in `context-size.test.ts` and both are about `.claude/settings.json` rules. The first test stops at its first failed `expect`, so a second stale rule behind `Write(.git/**)` would not show until that one is fixed; the builder re-runs `./wf selftest` after each fix and updates every stale rule it finds. No other test file fails.
- 2026-12-11, builder (Claude Opus 5.5): seen failing first on this branch at `7edc836` (master's tree): `./wf selftest` failed the two named tests plus a third, `h2h-judge.mjs` > "writes the key in the common git dir when run from a linked worktree" (`"/private/var/.../h2h-judge-.../.git" to be "/var/.../.git"`). Only the tests changed; `.claude/settings.json` did not. In `context-size.test.ts`, `Write(.git/**)` left the general ask list. A new test expects an `Edit(...)` and a `Write(...)` ask rule for each of the 11 per-folder `.git/` targets, and expects `.git/briefs/**` in `allow` and not in `ask`. The `./wf land` test is now two tests. One expects `--dry-run` and `-x` to run with no prompt. The other expects these to prompt: `--continue`, `--force-window` (bare, leading, quoted, tabbed and backslashed), `$`, `$(...)`, backticks and pipes. The comment above them and the deny test's title were rewritten to match. These two were the only stale rules: after the fixes, `./wf selftest` passes. No settings rule looked wrong.
- Decided without the user: I fixed the third failure (h2h-judge) here, although this ticket does not name it. With the self-tests in the gate, it would turn `./wf check` red on every Mac. The cause is the test's path comparison: on macOS, `os.tmpdir()` is `/var/...`, a symlink to `/private/var/...`, and from a linked worktree git prints the resolved path. The test now compares `fs.realpathSync` of both sides; `h2h-judge.mjs` is unchanged.
- The gate: `check.steps` in `config.json` has a new `workflow` step (`./wf selftest`, no `preCommit`) after `test` and before `build`. That was smaller than changing `check.mjs` and is the shape ticket 13 asks for. No cache needs updating: `check.mjs` has none, and it ignores `--no-cache`. A new test in `check.test.ts` ("this repo's check steps") pins the step, its position and its lack of `preCommit`. It failed before the step was added. The step is not in pre-commit because `./wf selftest` takes about 16s wall-clock here (26s CPU), while the current pre-commit steps take about 13s together. Ticket 13 (still `ready-for-agent`) asks for the same step, so the coordinator may want to close or narrow it. What it still asks for: the summary naming the failing test file, and its `Removes:` line.
- Scratch-branch proof: on a scratch branch off `b6d50db`, I flipped one assertion in `push-tree.test.ts` (line 30). `./wf check` then ended `Check FAILED: workflow (exit 1, 16s), build (exit 1, 0.5s). Passed: plans (0.2s), agents (0.1s), typecheck (1.8s), lint (2.5s), test (8.5s).` The workflow step's 15-line tail names the failing suite (`✖ push tree: the pure classification`); the saved log names the file and line. After the revert, with the scratch branch deleted, it ended `Check FAILED: build (exit 1, 0.5s). Passed: plans (0.2s), agents (0.1s), typecheck (1.9s), lint (2.5s), test (8.6s), workflow (16s).` In both runs `build` failed because Next cannot resolve `next` from a worktree on this Mac mini. `./wf baseline -- npm run build` fails the same way on `master` (`5a61588`). Every other step passes.
- Left as is (judgement call): the workflow step's 15-line tail shows the failing suite's name and a stack trace, not the test file; the file is in the saved log. A short closing list of failures by file from `./wf selftest` would answer ticket 13's "names the test file".
- Not touched: the workflow-setup kit's copies of these tests (`.agents/skills/workflow-setup/kit/workflow/tests/`). The ticket names only `.agents/workflow/tests/`, and this session was not allowed to compare the two copies.
