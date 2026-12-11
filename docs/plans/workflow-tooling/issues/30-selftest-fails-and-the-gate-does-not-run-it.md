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

**Status:** ready-for-agent

- [ ] Tests first, seen failing: `./wf selftest` on `master` fails the two named tests (the failure text is above).
- [ ] The two tests are updated to the current `.claude/settings.json` without editing that file, and `./wf selftest` passes.
- [ ] `./wf check` runs `./wf selftest`: with one self-test broken on a scratch branch, `./wf check` fails and names it; with none broken it passes. The result is in Comments.
- [ ] `./wf check` passes.

## Comments

- 2026-12-11, filing: the coordinator reported another agent's `./wf selftest` showing 4 failures. On a clean `master` (`e96ac53`, no uncommitted files, run twice) the report shows 4 `✖` lines but only 2 failing tests: each failing test is printed once and again under its parent suite (`the Claude Code settings`, `the ask and deny rules for ./wf land`). Both are in `context-size.test.ts` and both are about `.claude/settings.json` rules. The first test stops at its first failed `expect`, so a second stale rule behind `Write(.git/**)` would not show until that one is fixed; the builder re-runs `./wf selftest` after each fix and updates every stale rule it finds. No other test file fails.
