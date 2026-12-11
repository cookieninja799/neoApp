# mac-coord2 report (Mac mini, `ai-server`, workspace `w6`, pane `w6:p7`)

Coordinator, Claude Opus (`claude-opus-5-5`), `supervised`. Brief: [coordinate-mac-2.md](coordinate-mac-2.md). Started 2026-12-11 about 00:58 EST.

Briefs I wrote: `/private/tmp/claude-501/s/678656741870/scratchpad/briefs/` on the Mac mini (this session's scratchpad, as the pc-coord8 brief says; lost on reboot).

## Tickets

| Ticket | Builder | Round | Commit | Spec review | Standards review | State |
|---|---|---|---|---|---|---|
| 25 | `wt25`, Opus, `w6:p8`, lane C, worktree `~/projects/neoApp-workflow-tooling-25` | 1 | `1704850` | `wt25-spec1` (Sonnet, `w6:p9`) running | | built; reviews next |
| 26 | | | | | | waits on 25 |
| 27 | | | | | | not built: the chief of staff relayed the user, 2026-12-11, "dont delete 27"; set to wontfix on `master` by the chief of staff; ticket file left alone (28 not built either) |

## Log

- 01:00 EST: preflight OK, `master` at `df44335`. `w6` had `p1` (user), `p4` (`mac-coord1`), `p5` (`sr12`), `p6` (`gt15`); left alone. `wt25` dispatched: `prompted`, `w6:p8`, tab "Lane C: workflow-tooling 25 (opus)", label `wt25: builder (opus, trusted)`.
- About 01:05 EST: the chief of staff relayed the user's "dont delete 27": 27 and 28 are not built here; 27 set to wontfix on `master` by the chief of staff.
- 01:09 EST: `DONE builder wt25: workflow-tooling 25 committed on workflow-tooling-25 at 1704850; check passes but for build, which fails the same on master on the Mac mini`. The builder logged one `Decided without the user:` in the ticket (the coordinator-report done-line rule starts at `reportLintFrom: 2026-12-12`, so today's reports are not blocked). `./wf selftest` has three failures (`context-size.test.ts` ×2, `h2h-judge.test.ts`) that fail the same on `master`.
- 01:10 EST, spec-review dispatch: `same-provider review: sonnet reviews a build from its own provider (anthropic) because every other provider's spec-review row is paused or out of usage (paused: [2] gemini-4-hydrogen-low until 2026-12-13T00:16:00-05:00, [3] gemini-4-hydrogen-medium until 2026-12-13T00:16:00-05:00; out of usage: [4] grok-4.7)`. Then refused for capacity: `Insufficient capacity: 1m load 15.56 across 15 CPUs (1.04/CPU) exceeds max 1.00/CPU (… activeAgents=6)`. Retrying every 90 s, no `--force`.
- 01:09 EST: the retry went through on its first try: `wt25-spec1` `prompted` in `w6:p9` (Sonnet), moved into lane C's tab `w6:t8` beside `wt25`.

## Waits on the user

None.

## Decided without the user

None.

## To file

- **The build fails in a worktree on the Mac mini.** `npm run build` (the build step of `./wf check`) fails on `master` too (`./wf baseline -- npm run build`, run by `wt25`): Next.js loads `next` from `~/projects/neoApp/node_modules` and cannot find `next/package.json` from the worktree. So `./wf land` from this machine would fail at its check; land from another machine, or fix how worktrees get `node_modules` here.
- **`./wf selftest` red on `master` on the Mac mini:** `context-size.test.ts` (2) and `h2h-judge.test.ts` (1), per `wt25`.

## Friction

- 01:02 EST, `./wf push` on the Mac mini: `Push refused: git push failed: fatal: could not read Username for 'https://github.com': terminal prompts disabled.` Fetch works, push does not: the only credential helper is the system `osxkeychain`, which has no stored token, and `gh` is signed in but not set as git's helper (`gh auth setup-git` was never run; it would edit the user's global `~/.gitconfig`, so I did not). Worked around per command, no file changed: `GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=credential.https://github.com.helper GIT_CONFIG_VALUE_0='!gh auth git-credential' ./wf push` pushed (it also prints `fatal: failed to store: -25308`, the keychain refusing to save from a non-GUI session; harmless). For the user: running `gh auth setup-git` once on the Mac mini would make plain `./wf push` work; worth a line in `environments.md`.

## Models that ran

- Coordinator: Claude Opus 5.5 (`claude-opus-5-5`).
- `wt25`: Claude Opus (Assignment builder row 4, `--model opus`).
