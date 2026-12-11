# mac-coord6 report (coordinator on the Mac mini, 2026-12-11)

## Hand-over (about 11:15 EST): every ticket is ready to land or stopped

- **Ready to land** (sections below), worktrees and panes kept until each lands: scene-rebuild 12 at `0d9fdcc` (`w6:p5`), guided-tour 27 at `439e831` (`w6:pZ`), guided-tour 26 at `5af0f7e` (`w6:p0`). 27 and 26 share no file; 26 touches `track.ts` with connected-system 20 (whichever lands second rebases).
- **Guided-tour 24, stopped** (`w6:p14`, `gt24`, sonnet, lane A, worktree `~/projects/neoApp-guided-tour-24`, fill fix at `6724bd9`): waits on the user (accept `fx-far-1` nearly flat on phones, caption card changing side) and on connected-system 20 landing (`track.ts`). See "Waits on the user". To resume: `./wf dispatch --resume gt24 builder <brief> --model sonnet`, then the two Opus-subagent reviews as for 27 and 26.
- Lane B is free.

DONE coordinator mac-coord6: guided-tour 27 ready to land at 439e831 and 26 at 5af0f7e (Opus reviews, 0 blocking each); scene-rebuild 12 still ready at 0d9fdcc; guided-tour 24 stopped at 6724bd9, waiting on the user (fx-far-1 flat on phones) and on connected-system 20 (track.ts).

Brief: [coordinate-mac-6.md](coordinate-mac-6.md). Pane `w6:p11`, labeled `mac-coord6 (opus, supervised)`. Started about 10:18 EST (preflight OK, `master` at `c672cdb` after `./wf pull`). Takes over `mac-coord3`'s tickets ([mac-coord3-report.md](mac-coord3-report.md)). Left alone: `w6:p1` (the user's), `mac-coord5` (`w6:pQ`) and its panes, `mac-coord3` (`w6:pD`).

Briefs, review reports and `waitdone.sh`: `/private/tmp/claude-501/s/943765870071/scratchpad/` on the Mac mini (`briefs/`, `reviews/`).

## Ready to land

### guided-tour-27 at `439e831` (about 10:55 EST)

- Branch `guided-tour-27`, worktree `~/projects/neoApp-guided-tour-27`, not pushed. Four commits on `origin/master` (as of `54d26d2`): `e642cf2` the build (hide the ruler's 10 and 100 rings close to Earth), `03bcb5f` review notes, `909921f` the Opus reviews noted and spec row matched, `439e831` runtime check after the rebase.
- Builder: `DONE builder gt27-final: guided-tour 27 at 439e831 on guided-tour-27, rebased with no conflicts, ./wf check 899 tests passed, runtime check 37/37`.
- Spec review: `DONE spec-review gt27-spec1: 0 blocking findings, 5 non-blocking` (claude opus subagent; cause confirmed on ANGLE Metal, not only SwiftShader).
- Standards review: `DONE standards-review gt27-std1: 0 blocking findings, 2 non-blocking` (claude opus subagent).
- Code touched: `src/components/Scene/RulerLayer.tsx`, `src/lib/scene/ringFade.ts` and its test; the rest is the ticket, the spec row and the runtime-check folder. No file shared with scene-rebuild 12 (the brief's `MoonOrbitRing.tsx` overlap did not happen).
- Merge danger: no one-way door. Blast radius: the Scene's ruler rings at every camera distance (the 10 and 100 lunar-distance rings and their labels fade out close to Earth); a wrong fade would hide the rings in beat 3 (the runtime check asserts they show at 0.28 there). Two-way: `git revert`.
- For the user (not blocking): a light run started from the Earth stop shows no 10/100 rings; see "For the user to hear".

### guided-tour-26 at `5af0f7e` (about 11:10 EST)

- Branch `guided-tour-26`, worktree `~/projects/neoApp-guided-tour-26`, not pushed. Five commits on `origin/master`: `6c7b360` the build (name the NEO the light reaches next under the light clock), `b865436` review notes, `8f41c18` runtime-check folder on its box, `2ed4093` comment on the reduced-motion gate and the Opus reviews noted, `5af0f7e` final runtime run.
- Builder: `DONE builder gt26-final: 5af0f7e on guided-tour-26, ./wf check 903 tests passed, runtime check (--label=final) 119 of 119, no rebase conflicts`.
- Spec review: `DONE spec-review gt26-spec1: 0 blocking findings, 6 non-blocking` (claude opus subagent).
- Standards review: `DONE standards-review gt26-std1: 0 blocking findings, 4 non-blocking` (claude opus subagent). `2ed4093` came after both reviews: a comment and the ticket's Comments only, no logic.
- Code touched: `RulerHud.tsx`, `TourCaptions.tsx` (+ test), `copy.ruler.ts` (+ test), `rulerController.ts` (+ test), `space.ts`, `trackAdapter.ts` (+ test), and 4 lines of **`src/lib/scene/track.ts`** (a stop's `name` is now the NEO's name, not its id). No file shared with guided-tour 27.
- **Overlap: connected-system 20 also edits `track.ts`** (main PC). Whichever lands second rebases; if the conflict is awkward, `gt26-std1` names the way out: drop the `track.ts`/`space.ts`/`trackAdapter.ts` change and look the name up at the caller with `getKnownNeo(id)?.name`.
- Merge danger: no one-way door. Blast radius: beat 3's light clock (a new "next arrival" line, desktop and phone; phone row now wraps, also in beat 2) and every reader of a track stop's `name` (the countdown labels' screen-reader note now reads the name). Two-way: `git revert`.

### scene-rebuild-12 at `0d9fdcc`

Unchanged from [mac-coord3-report.md](mac-coord3-report.md), "Ready to land". Pane `w6:p5` (`sr12`) and its worktree kept until it lands.

## Tickets

| Ticket | Builder | Pane | Round | Commit | Spec review | Standards review | State |
|---|---|---|---|---|---|---|---|
| scene-rebuild 12 | claude opus (`sr12`) | `w6:p5` | final | `0d9fdcc` | 0 blocking (`sr12-spec2`) | 0 blocking (`sr12-std2`) | **ready to land** |
| guided-tour 27 | claude sonnet (`gt27`), lane A, `~/projects/neoApp-guided-tour-27` | `w6:pZ` | final | `439e831` (**ready to land**; was `c9487d0`) | `DONE spec-review gt27-spec1: 0 blocking findings, 5 non-blocking` (claude opus subagent). Non-blocking: (1) a light run started at the Earth stop shows no 10/100 rings (spec line 163); before, they showed only as the hairline; the builder logged it under Decided without the user; (2) tests and fix in one commit, "seen failing" rests on the builder's word; (3) spec table Status short form; (4) the ticket's "small Moon dot" not explained; (5) pre-existing beat-3 ring labels = ticket 18. Cause confirmed on ANGLE Metal (real GPU), not only SwiftShader | `DONE standards-review gt27-std1: 0 blocking findings, 2 non-blocking` (claude opus subagent). (1) mutant `ring.visible = true` survives all checks (near-equivalent: an extra draw call per hidden ring); (2) both frame hooks in `RulerLayer.tsx` compute the ring opacity separately and can drift (a ring drawn without its label passed the checks). Final step (rebase, check, runtime `final`) sent about 10:50 EST (brief `gt27-final.md`) | `DONE builder gt27-builder: guided-tour 27 committed on guided-tour-27 (d553528, c9487d0), ./wf check 869 tests passed, runtime check 37/37; both reviews ran on the builder's own model (sonnet)`. Its own Sonnet reviews do not count (builder's model); fresh reviews on Opus |
| guided-tour 26 | claude sonnet (`gt26`), lane B, `~/projects/neoApp-guided-tour-26` | `w6:p0` | final | `5af0f7e` (**ready to land**; was `1777349`) | `DONE spec-review gt26-spec1: 0 blocking findings, 6 non-blocking` (claude opus subagent). Non-blocking: (1) files beyond the ticket's list, disclosed: `TourCaptions.tsx` (where the clock prints) and a stop's `name` now the NEO's name in `space.ts`, `trackAdapter.ts`, **`track.ts`** (connected-system 20's file: whichever lands second rebases); (2) the phone row now wraps, also in beat 2, unchecked; (3) desktop placement vs prototype B (pulse ring behind the words far day; close-day pill near the heading): for art direction; (4) `prototype-scale` ref missing on this Mac; (5) tests and code in one commit; (6) reduced-motion check is absence only | `DONE standards-review gt26-std1: 0 blocking findings, 4 non-blocking` (claude opus subagent). (1) `rulerController.ts` builds visitor words (imports `copy.*`, unlike the other controllers); (2) inline parameter type for `nextArrival`; (3) the `!still` gate in `TourCaptions.tsx:349` is pinned by nothing (`rulerHoldsLine` keeps the line off); (4) agrees with the builder's own noted smells. `track.ts` (`src/lib/scene/track.ts`) change is 3 lines; it could be avoided with `getKnownNeo(id)?.name` at the caller if connected-system 20 conflicts. Final step sent about 11:05 EST (brief `gt26-final.md`: a comment on the gate, rebase, check, runtime `final`) | `DONE builder guided-tour-26: 26 committed on guided-tour-26 at 1777349, ./wf check 873 tests passed, runtime check 119 of 119` |
| guided-tour 24 | claude sonnet (`gt24`), lane A, `~/projects/neoApp-guided-tour-24`, port 3051 | `w6:p14` | build 1 | `6724bd9` | not started | not started | **stopped**: `NEEDS builder gt24: may track.ts pick the more side-lit camera layout at head-on rocks, after connected-system 20 lands (recommended: yes, accepting fx-far-1 on phones)? Fill fix committed at 6724bd9; ./wf check 898 tests passed; runtime check 69 pass, 4 fail.` See "Waits on the user" |

## Waits on the user

- **Guided-tour 24 (rock lighting at a NEO view), stopped at about 11:15 EST.** The fill fix is committed at `6724bd9` (branch `guided-tour-24`, not reviewed): every rock that was backlit now has a lit and a dark side (new test: lit at least 1.8 times the shadow, shadow at least 0.1; master's fill gave 0.018). Runtime check on the M5 Pro GPU: 69 pass, 4 fail (was 61 and 12), all 4 on rocks the sun lights **head-on**, where added light cannot make a dark side. Earth was in frame at all 16 views and the Moon at all 8 far-day views.
  The builder's way to finish: `track.ts` already has two camera layouts per rock, both with Earth in frame, and picks the more sun-facing one; picking the other at head-on rocks gives these sun angles (now → other): desktop `fx-far-1` 21° → 57°, `fx-close-1` 45° → 82°, `fx-close-2` 35° → 72°, `fx-close-4` 33° → 71°; phone `fx-far-1` 36° → 43°, `fx-close-2` 50° → 58°, `fx-close-4` 49° → 56°. On desktop the caption card moves to the other side. Even then **`fx-far-1` stays nearly flat on phones**.
  Two things wait: (a) **the user**: accept that `fx-far-1` stays nearly flat on phones, and that the caption card changes side at those views? (The ticket's triage note says a rock that cannot meet "a lit and a dark side" with Earth in frame is the user's call.) The builder recommends yes. (b) **connected-system 20 landing**, since `track.ts` is its file (the brief: stop and say so). Options for the chief of staff meanwhile: review and land the fill fix alone as a partial (the ticket stays open), or hold the branch until both answers are in. Pane `w6:p14` (`gt24`) and its worktree are kept; the ticket's Status is `needs-info` on the branch.

## Decided without the user

- **Reviews of the Sonnet builds run as Claude Opus subagents of mine.** The Assignment's local review rows are haiku and sonnet only (agy paused, grok out of usage), so `--model opus` would be refused, and a review may not run on the builder's model. An Opus subagent is the strongest reviewer available, as `lead-coord1` suggested. Each writes its full report to `reviews/` in my scratchpad.
- **gt27's own reviews set aside.** `gt27` ran a spec and a standards review on Sonnet, its own model; they are kept as notes, and fresh reviews run on Opus.
- **Guided-tour 24 on the Sonnet builder row.** Size S to M, names its files and steps, with a test the ticket specifies (the 2026-12-11 grant). Its Where line says desktop-2o35kmv; the brief from `lead-coord1` sends it here.

## For the user to hear (not blocking)

- **Guided-tour 27: a light run started from the Earth stop no longer shows the 10 and 100 rings** (spec line 163 says the pulse crosses the rings as in beat 3). Before the fix they showed there only as the hairline this ticket removes. The builder decided it without the user (ticket Comments); `gt27-spec1` says the user should hear of it. A follow-up ticket could fade the rings in for the light run.

## To file

- **The `prototype-scale` ref is not on the Mac's clone** (`gt26-spec1`: `git show prototype-scale:…` fails with "invalid object name"; origin has only `master` and `replay-gt01-fable`). Builders and spec reviewers here compare with the research screenshots instead. Fetch it from the main PC, or note in `environments.md` that the Mac has no prototype ref.

## Friction

## Models that ran

- Coordinator: Claude Opus 5.5 (`mac-coord6`).
- Builders: claude sonnet (`gt27`, `gt26`, `gt24`).
- Reviews: claude opus subagents (`gt27-spec1`, `gt27-std1`, `gt26-spec1`, `gt26-std1`).
