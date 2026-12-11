# mac-coord3 report (coordinator on the Mac mini, 2026-12-11)

Brief: [coordinate-mac-3.md](coordinate-mac-3.md). Pane `w6:pD`, labeled `mac-coord3 (opus, supervised)`. Started 08:42 EST (preflight OK, `master` at `b6e5f30`, port 3000 free). Takes over `mac-coord1`'s two tickets ([mac-coord1-report.md](mac-coord1-report.md)). The user's pane `w6:p1` and `mac-coord4`'s panes are left alone.

Briefs and the background-wait script (`waitdone.sh`): `/private/tmp/claude-501/s/554576072034/scratchpad/briefs/` on the Mac mini (session scratchpad).

## Tickets

| Ticket | Builder | Pane | Round | Commit | Spec review | Standards review | State |
|---|---|---|---|---|---|---|---|
| guided-tour 15 | claude opus (`gt15`), worktree `~/projects/neoApp-guided-tour-15` | `w6:p6` | final step (rebase, recheck) | rebased, not yet committed | `gt15-spec1`: 0 blocking (see mac-coord1's report) | `gt15-std1`: 0 blocking | **Blocked on an approval card** (below). Rebased onto `origin/master` and `./wf check` green per its pane; the ticket 03 runtime check not yet run. |
| scene-rebuild 12 | claude opus (`sr12`), worktree `~/projects/neoApp-scene-rebuild-12` | `w6:p5` | fix round 1 | `041ed9e` | `sr12-spec2` (re-review of N1, N3, N4, N6), claude sonnet pane `w6:pF`, dispatched 08:45 EST, running | after the spec re-review | re-review running |

## Waits on the user

- **`w6:p6` (`gt15`) is blocked on an approval card**, seen 08:42 EST: `grep -n "3103\|BASE\|process.env" docs/plans/guided-tour/runtime-checks/2026-12-08-ticket-03/check.mjs` ("Find how the check picks its port"). The card says: `Rule Bash(grep *.env*) from shared project settings overrides auto mode.` It only reads, but it is not a `./wf` command, so it is the user's (brief constraints). Answer Yes, or No, and the builder will find the port another way. Guided-tour 15 waits on it.

## Decided without the user

Nothing yet.

## To file

- **`./wf push --dry-run` reports a credential failure as "Push refused"** (seen by `gt15` before 08:42 EST): it passes `--dry-run` through to `git push --dry-run`, which still asks the remote for credentials; in `gt15`'s pane that failed, and the message read like a real push refused. `git ls-remote origin refs/heads/guided-tour-15` is empty: nothing reached the remote. Not yet checked against `.agents/workflow/`, and not yet checked why the pane had no credentials after `gh auth setup-git`.

## Friction

- `./wf dispatch` of `sr12-spec2` passed with no `--force` (workflow-tooling 31 has landed as `2b21e0d`, so the `--force` grant has ended). The same-provider line: `dispatch: same-provider review: sonnet reviews a build from its own provider (anthropic) because every other provider's spec-review row is paused or out of usage (paused: [2] gemini-4-hydrogen-low until 2026-12-13T00:16:00-05:00, [3] gemini-4-hydrogen-medium until 2026-12-13T00:16:00-05:00; out of usage: [4] grok-4.7)`.

## Models that ran

- Coordinator: Claude Opus 5.5 (`mac-coord3`).
- Builders: claude opus (`sr12`, `gt15`).
- Reviews: claude sonnet pane (`sr12-spec2`).
