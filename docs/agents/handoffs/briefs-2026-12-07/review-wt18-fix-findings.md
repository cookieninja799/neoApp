# Spec review of workflow-tooling 18's fix (`9a369d9`): findings

Reviewer: `wt18-fix` (pane `w7:p1K`, Claude Haiku), done at 19:59 EST on 2026-12-07. Written down by the fifteenth chief-of-staff session from the pane's last screen, before the pane was closed. No findings on the four refusal conditions, the override, or the `--force` exclusion.

1. **An acceptance box is ticked but not true.** `18-provider-balance.md:37` reads "`./wf check` passes, and `./wf selftest` passes" and is checked. The builder's Comments (line 53) say `context-size.test.ts` fails on `master`, so `./wf selftest` does not pass.
2. **Fail-open on a failed pane read is unspecified.** When `herdr pane list` fails, the balance check is skipped with a warning on stderr only. Item 3 (line 15) does not say whether to refuse or start, and the known-gaps list (line 19) does not mention it.
3. **A review dispatch without `--builder-provider` is never refused, silently (minor).** `rowMayTakeWork` returns false for every review row when no builder provider is given (`balance-core.ts:248-250`), so no alternative is found and dispatch starts. Nothing tells the caller the check did not apply.

Checked by the chief of staff at 20:03 EST on `master` (`219cc5d`): `./wf selftest` fails in one test, `context-size.test.ts:58` ("wires the three hooks to the scripts in .agents/workflow"). The test expects one `PreToolUse` entry (`Bash|PowerShell`, `command-shape-hook.mjs`); `.claude/settings.json` has a second (`Agent`, `subagent-model-hook.mjs`). The test is behind the settings file.
