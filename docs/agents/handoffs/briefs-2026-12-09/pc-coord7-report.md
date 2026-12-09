# pc-coord7 report, 2026-12-09

What came before: [pc-coord6-report.md](pc-coord6-report.md).

## State

| Pane | Tab | State | Next step |
|---|---|---|---|
| `wM:p8` `gt02` builder (Opus) | `wM:t5` | 13:14: rebased, `f825735`, checks clean; next running 03's runtime check against its worktree | Read its done line; write the result below. Leave the pane open. |
| `wM:pZ` `gt02-spec5` (Sonnet) | — | **closed** 12:38 after its full report was read; no dev server of its own left listening | |
| `wM:p16` pc-coord7 (this) | `wM:tD` | started 11:30; waits with `/tmp/claude-1000/s/033990014987/scratchpad/waitline3.sh` | |

Checked: "(confirmed by the user, 2026-12-09: yes to both)" is on ticket 02 (line 89 in the gt02 worktree).

## guided-tour 02: ready to land (13:15 EST)

**Commit:** `f825735` on `guided-tour-02` (local only, not pushed), worktree `~/projects/neoApp-guided-tour-02`. Round 4's `bc12d7c` rebased onto `origin/master` `02ca4fc` (which holds 03), five commits `e12e6f6`..`f825735`, no conflicts.

- Spec: "DONE spec-review gt02-rereview5: 3 findings, none blocking (the 667×375 and 640×360 Earth first showing at about 3 s, which I accept; its log line is not a Decided without the user: line; moon-steps only at 2 sizes). Item 1 fixed (7 more sizes, 16 of 16, largest 17.7 px, kind never switches); items 4, 6 and 7 fixed; item 3 partly fixed. check.mjs 252/252 twice, the second under four hogs. ..."
- Standards: "DONE standards-review gt02-rereview5: 5 findings, 0 blocking, all nits; items 1, 2, 4 and 5 fixed on my own runs; ./wf check OK with 722 tests; the new check.mjs sections passed 32 of 32; ..." (pc-coord5's report)
- Builder on the rebased code: "DONE builder gt02-rebase: f825735, ./wf check OK (766 tests), check.mjs 252/0, conflicts none" (2,100 s, dev server on 3048, stopped afterwards; the run's output is in the untracked `output-rebase.txt` and `shots-rebase/`, so the committed `output.txt` and `shots/` are as reviewed).
- The ticket carries "(confirmed by the user, 2026-12-09: yes to both)".
- **For the chief of staff to weigh:** the base brief's bar is zero blocking *and* no finding the ticket's own acceptance criteria name. Spec finding 1 names criterion 1 ("near the start"): Earth's caption first shows at about 3 s at 667×375 and 640×360. Both reviewers call it non-blocking and accept the builder's reason (the disc covers every place until then), and pc-coord5/6 and this brief already knew of it; it is logged on the ticket as "Not done", not as a `Decided without the user:` line. I wrote ready to land on this brief's bar (zero blocking from both).

**The user, 2026-12-09 about 13:20 EST: look before landing.** The user wants to see 02 with 03 on a dev server from the rebased 02 worktree (`npm run dev` in `~/projects/neoApp-guided-tour-02`) before 02 lands, after 03's runtime check against it is back. Do not land 02 until the user has looked and said so.

**03's runtime check on the rebased 02 (`f825735`):** run 1, 13:15–13:36: "DONE builder gt02-check03: 548/2, measuring-copy: "the line measured itself on the resizes" and "every copy: aria-hidden, inert, …" (both pass when the section is rerun alone, twice: likely a flake under full-run load)". In the full run the check caught 0 measuring copies; 03's committed run caught 2. 02 touches neither the measuring copy nor the line it measures. Output: `/tmp/claude-1000/s/355979429676/scratchpad/gt03-check-on-gt02/`. 03's `check.mjs` has no label option and wrote over 03's committed `output.txt` and `shots/`; the builder restored them with `git checkout` (a ticket-15-sized nit: give it `--label` like 02's). Run 2 (full) asked for at 13:38.

**Merge danger.** One-way doors: none. The diff (66 files, +5349 −6) touches `src/components/Scene/` and `src/lib/scene/` (UI and pure logic behind tests), the ticket, and the runtime-check folder (README, `check.mjs`, two outputs, 47 screenshots); no `package.json`, no env, no `NEXT_PUBLIC_`, no key, no history rewrite. Two-way: `git revert` undoes it. Blast radius: the guided tour's second beat (the pull-back and its captions), on the one screen.

**How it was rebased (friction):** `./wf pull` refused: it only fast-forwards a branch from its own remote copy, and `guided-tour-02` is not on the remote. The builder refreshed `origin/master` with `./wf push --dry-run` (fetches with credentials; its `git push --dry-run` sent nothing), then ran `git rebase origin/master`, setting its untracked try files aside in a tagged stash and restoring them.

## Tickets

| Ticket | Commit | Spec review | Standards review | State |
|---|---|---|---|---|
| guided-tour 02 | `f825735` (round 4 rebased) | `gt02-spec5`, 12:36: **0 blocking** (below) | `gt02-std5`: **0 blocking**, 4 nits (pc-coord5's report) | **Ready to land.** 03's runtime check on the rebased 02: pending. |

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
