# pc-coord7 report, 2026-12-09

What came before: [pc-coord6-report.md](pc-coord6-report.md).

## State

| Pane | Tab | State | Next step |
|---|---|---|---|
| `wM:p8` `gt02` builder (Opus) | `wM:t5` | 12:40: prompted to `./wf pull` (rebase onto master with 03), `./wf check`, the 02 runtime check once on the rebased code; done line `DONE builder gt02-rebase:` | Read its done line. Clean → "ready to land" below, then 03's check against the rebased worktree. |
| `wM:pZ` `gt02-spec5` (Sonnet) | — | **closed** 12:38 after its full report was read; no dev server of its own left listening | |
| `wM:p16` pc-coord7 (this) | `wM:tD` | started 11:30; waits with `/tmp/claude-1000/s/033990014987/scratchpad/waitline3.sh` | |

Checked: "(confirmed by the user, 2026-12-09: yes to both)" is on ticket 02 (line 89 in the gt02 worktree).

## Tickets

| Ticket | Commit | Spec review | Standards review | State |
|---|---|---|---|---|
| guided-tour 02 | `bc12d7c` (round 4), rebase pending | `gt02-spec5`, 12:36: **0 blocking** (below) | `gt02-std5`: **0 blocking**, 4 nits (pc-coord5's report) | Builder rebasing and checking. |

### gt02-spec5's report (read from its pane)

Done line, 12:36: "DONE spec-review gt02-rereview5: 3 findings, none blocking (the 667×375 and 640×360 Earth first showing at about 3 s, which I accept; its log line is not a Decided without the user: line; moon-steps only at 2 sizes). Item 1 fixed (7 more sizes, 16 of 16, largest 17.7 px, kind never switches); items 4, 6 and 7 fixed; item 3 partly fixed. check.mjs 252/252 twice, the second under four hogs. Left: my scratch dir /tmp/claude-1000/s/960822304483/scratchpad/rr5/, delete refused."

- Item 1 (the Moon caption jump, was blocking): fixed. Real clock, 16 size/day combinations from 768×500 to 1920×1080, the kind never switched; 800×600 close: 0 px of movement (was 344 px). Driven clock at seven more sizes: 16/16 pass. A drag mid-showing at 800×600 and 1024×768: no kind change, no jump over 100 px (weak evidence: 2 to 13 frames after the drag).
- Item 3 (Earth's caption on small windows): partly fixed. First visible at 700×500 in 1.1 to 1.3 s; at 667×375 and 640×360 about 3.0 to 3.7 s, on screen 1.2 to 1.6 s. The builder's reason holds (the disc covers every place until then); the reviewer accepts it, but it is logged as "Not done" rather than a `Decided without the user:` line. The live region reads the text within one frame of first visible.
- Items 4 (Earth flicker at 800×600), 6 (README against check.mjs) and 7 (tablet line carries the user's confirmation): fixed.
- Its scratch, for the user to delete: `/tmp/claude-1000/s/960822304483/scratchpad/rr5/` (copies of check.mjs, probe scripts, logs, screenshots; no `.env.local`). The worktree has the builder's untracked `output-try.txt`, `shots-run1/`, `shots-try/`.

### To file (non-blocking, from both re-reviews)

Standards (`gt02-std5`), 4 nits:
1. Keeping a held, still-clear, not-first place is unguarded (`tourCaptions.ts:441` mutation survives).
2. The fake window ignores the capture flag (`fakeDom.testutil.ts:228`; dropping `{capture:true}` from `removeEventListener` in `dispose()` survives, would leak six listeners).
3. The Earth beside → bottom allowance is unused and the comment at `tourCaptions.test.ts:589-592` is stale.
4. A stale `notDrawn` set could suppress Earth's caption after a replay on a resized window (`TourCaptions.tsx:249`, read, not run).

Spec (`gt02-spec5`), 3 findings:
1. Earth's first showing at 667×375 and 640×360 is about 3 s, not "near the start" (ticket criterion 1); check.mjs asserts neither "within 2 s" nor "on screen as long as at 1280×800 less 0.5 s".
2. That decision is logged as "Not done", not as a `Decided without the user:` line.
3. The moon-steps check covers only two sizes, on the driven clock.
