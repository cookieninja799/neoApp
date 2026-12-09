# pc-coord4 report (main PC, 2026-12-08)

Coordinator (Claude Opus 5.5, `supervised`), pane `wM:pQ` (tab `wM:t8`), started from [coordinate-pc.md](coordinate-pc.md). It lands nothing. The first pc-coord4, on Sonnet, wrote the opening of this file and was closed at the user's word ("no coodinator need to be smart opus and up"); this Opus session took over at 18:44 EST.

## Tickets

| Ticket | Round | Commit | Spec review | Standards review | State |
|---|---|---|---|---|---|
| guided-tour 02 | fix round 3 | (building) | not yet | not yet | builder `gt02` (`wM:p8`, tab `wM:t5`) `working` at 18:44 EST; a done-line wait is set |
| guided-tour 03 | fix round 4 | `51bf361` | `gt03-spec4` (`wM:pR`, Sonnet) dispatched 19:00 EST, `prompted`, moved from `wM:t8` into the lane tab `wM:t6` | `gt03-std4` (`wM:pS`, Sonnet) dispatched about 19:02 EST, `prompted`, moved into `wM:t6` | builder done line 18:59:17 EST: "DONE builder gt03: fix round 4 at 51bf361. One tree plus a measuring copy (no remounts), the pill follows the Scene's own pick, 44 px follows a coarse pointer, LINE_TEXT_LIT unexported; ./wf check green (634 tests); full runtime run 499 passed, 0 failed; four browser mutations and one unit mutation each fail the checks." It added `Decided without the user:` Light speed moves focus into its strip on the full line too. |

## Waits on the user

- Nothing open. The scratch copy at `/tmp/claude-1000/s/172344420278/scratchpad/copy` is gone (checked with `ls` at 18:51 EST; `31ee9ad` says it was deleted).

## Where the briefs are

The chief of staff (omarchy), about 18:50 EST: writes into `.git/briefs/` stopped this session on an approval prompt the user could not answer, so every brief from here on is in this session's scratchpad on the main PC, `/tmp/claude-1000/s/943371707695/scratchpad/briefs/`, and nothing more is written under `.git/` tonight. The earlier briefs (`fix-gt02-3.md`, `fix-gt03-4.md` and before) stay in `~/projects/neoApp/.git/briefs/`. Three drafts written there before the message (`rereview4-gt02-spec.md`, `rereview4-gt02-standards.md`, `rereview4-gt03-spec.md`) were copied to the scratchpad; the scratchpad copies are the ones used.

## Decided without the user

None yet.

## To file

Filed by a Sonnet subagent of this session (to-do 4 of the 2026-12-08f handoff and the twenty-sixth session's "Not done" list), all `needs-triage` unless said; `./wf check:plans`: "Plans OK".

- guided-tour 08 (wrong NEO on a far-day tap, no phone way to a covered NEO, hover vs click), 09 (closest NEO below the frame, far day, compressed, 1280), 10 (focus left on nothing after Esc, self-end, "Back to Earth"), 11 (caption on the bottom edge at 800×600 at first, caption switching on a drag, caption over its marker), 12 (phone distance line counting km in the first second), 13 (canvas publishes its camera pose to the Scene store), 14 ("+1 nearby" at 1024×768; thin: triage reads the re-review 3 reports of 02).
- On guided-tour 06, item 6 in its Comments: the copied `readDrawnCompressed` and `NasaTag` (06 already covered it).
- workflow-tooling 21: a first-load bundle-size budget in `./wf check`.
- workflow-tooling 22: `allowedDevOrigins`, `needs-info`, with an `Open question (user):` line (the subagent wrote a recommended answer beside it: keep the ssh forward, add no config).
- 09 and 12 name no source review; their Comments say so.

## Friction

- 18:42 EST (the Sonnet pc-coord4): four commands joined with `&&` were refused by the hook: "One command per call. Split this into separate calls".
- 18:44 EST: the same refusal for two commands joined with `&&` (this session's first call).
- About 18:55 EST: a Write of `.git/briefs/rereview4-gt03-standards.md` failed: "The server-side auto mode classifier gave no verdict (it skipped this action) ... This is a hard failure, not a transient one". The three sibling briefs (`rereview4-gt02-spec.md`, `rereview4-gt02-standards.md`, `rereview4-gt03-spec.md`) were written in the same minute without trouble. Written to the scratchpad instead (see "Where the briefs are").

## Models that ran

- Coordinator: Claude Sonnet 5.5 (first, closed about 18:44 EST), then Claude Opus 5.5 (this session).
- Builders `gt02`, `gt03`: Claude Opus (pane labels, `trusted`).
- `gt03-spec4`: Sonnet, `trusted` row, same-provider review (dispatch: the Hydrogen rows are paused until 2026-12-13, grok-4.7 out of usage).

## Friction (dispatch)

- 19:00 EST: `./wf dispatch ... --cwd` opened `gt03-spec4` in the coordinator's tab `wM:t8`, not the builder's lane; moved with `herdr pane move wM:pR --tab wM:t6 --split right --target-pane wM:p9`. (`--label` is not accepted with `--tab`.)
