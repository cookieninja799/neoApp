You are the Builder for workflow-tooling ticket 18 (branch workflow-tooling-18). Fix round 2, from the spec review of `9a369d9`. Then stop.

Findings: `docs/agents/handoffs/briefs-2026-12-07/review-wt18-fix-findings.md` on `master` (read it with `git show master:<path>`; do not merge `master`).

1. **The selftest box.** `./wf selftest` fails on `master` in `context-size.test.ts:58`: the test expects one `PreToolUse` entry and `.claude/settings.json` has two (the second is matcher `Agent`, `subagent-model-hook.mjs`). Update the test to expect what the settings file holds. Do not edit `.claude/settings.json`. Make it its own commit. Then `./wf selftest` must pass and the ticked box is true; if it still fails, untick the box and say why in the ticket's Comments.
2. **A failed pane read.** Decided without the user: when `herdr pane list` fails, dispatch warns on stderr and starts (it does not refuse), because a broken read must not stop all work. Say so in the ticket: one sentence in item 3 and one line in the known-gaps list. Log one `Decided without the user:` line under the ticket's `## Comments`.
3. **A review dispatch with no `--builder-provider`.** Print one line on stderr saying the balance check did not apply and why. Add a test for it.

`./wf check` and `./wf selftest` must pass. Commit on the branch; do not push, merge or land. Stop at your done line. One shell command per call.
