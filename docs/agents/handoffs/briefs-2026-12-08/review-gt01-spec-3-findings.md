# Third spec review: guided tour 01 (`guided-tour-01` at `e47b390`)

**Verdict: does not pass.** 4 blocking findings, 10 others.

**The evidence problem of rounds 1 and 2 is not fixed.** The Runtime check box is ticked again for checks that were not made, the README again says things its own script and shots do not show, and one check performs the behavior itself and then reports it as observed (B1, B2). By the brief's rule, **the ticket moves to another builder.**

Most of the code orders were met. The phone Skip, Earth's label, the layout tween and the phone beat 1 are fixed.

Read through git only. Nothing was run, built or served. All 33 PNGs were opened. "From code" means read in the source, not seen running. Quoted, not rerun, from the builder: "./wf check:plans (Plans OK), agents, npx tsc --noEmit -p ., npm run lint, npm test (50 test files / 559 tests passing ...), and npx next build --webpack all pass"; runtime check "43/44 passed, 27 settled PNGs inspected".

## Blocking

### B1. BLOCKING. The input matrix reports inputs that were never pressed at that beat, and the box is ticked

- **Ordered** (`fix-gt01-2.md` 5): "at each beat a wheel forward, a wheel back, a swipe up and down, Next, each of the four arrows, Space, Page Down, Page Up, Esc, Skip". Evidence rules: "An item you did not check stays unticked with the reason beside it."
- **README's Beat 4 row** says wheel forward "stays/steps `rock` (L15)", swipe up `rock`, ArrowDown / ArrowRight `rock`, PageDown `rock`.
- **`check.mjs:562-586` alternates.** It presses a backward input at beat 4 (landing on beat 3), then the forward input at beat 3 (landing back on `rock`). So wheel forward, swipe up, ArrowDown, ArrowRight and PageDown were **never pressed at beat 4**. At beat 4 each of them should reach beat 5, not `rock`.
- **Many other cells were not run** and say "tested on B1/B4", "same handler" or "—": Space at beat 1; wheel forward, swipe up, arrows forward, Page Down, Skip and Esc-as-skip at beat 2; ArrowUp, ArrowLeft, swipe down, Space, Page Up and Esc-as-skip at beat 3; Esc at beat 4; every input at beat 5.
- "What was not seen" lists none of these. The ticket's Runtime check box is ticked and cites "input matrix".

### B2. BLOCKING. The phone touch-scroll check scrolls the list itself

- `check.mjs:881-887`: `el.scrollTop = 90; ... return el.scrollTop;`, then asserts `scrolled > 0`. No touch is made. It cannot fail.
- `output.txt` L29 says "touch-scrolls without stepping". README says "touch-scrolled to `90` without stepping". Both are false.
- This item was ordered by name ("touch-scroll of beat 1's block on a phone") and was missing in round 2. Nobody has yet seen a finger scroll that list.
- The desktop wheel check does the same: `check.mjs:838` runs `el.scrollTop += 20` and then reports `scrollTop > 0`.

### B3. BLOCKING. Desktop beat 1 cuts off every NEO's size line (new in this round)

- **Asked** (ticket, Build 4): each NEO with "its size (NASA's estimated diameter as the NEO panel words it ... tagged `NASA`)".
- **Every desktop beat 1 shot** ends each row in an ellipsis: "105 lunar distances · 120–270 meters (…". "(estimated)" and the `NASA` tag are gone on every row of `desktop-far-beat1`, `desktop-close-beat1`, `desktop-busy-beat1` and `stored-day-beat1`. On the stored day even the unit is cut: "284–634 meter…".
- **Cause:** `truncate` on the detail line (`TourHud.tsx:927`) inside the 16.5rem card. At `0544b2e` the line wrapped and showed both.
- An estimate now reads as an exact figure with no source (Vision 3). It is the first screen every desktop visitor sees.
- README says the shot shows "4 NEOs with distances and estimated diameters". The component test reads the HTML, so it passes.
- Phone rows fit in these fixtures. A longer size string would lose its tag the same way (from code).

### B4. BLOCKING. "View from here" and double tap during beats 1 to 3 throw the visitor out without showing the view (from code)

- **Ordered** (spec 6): "end the tour at its beat or move it ... ; a test."
- `NeoPanel.tsx:120-124` calls `neoViewControl.enter`, which sets `neoViewTarget`.
- `TourHud.tsx:434-445` sees the new target and calls `controller.skip()`.
- The apply effect then runs the `ended` branch, where `wasInNeoView` is true: `store.setNeoViewTarget(null)` and `easeToStop("today")` (`TourHud.tsx:171-175`).
- So the view the visitor asked for is cancelled at once and the camera goes to Today. The comment above the code says the opposite ("so the NEO view has its full card").
- No test was written, and no check presses the button. Not run by me.

## Other findings

1. **README lines that nothing shows, or that are wrong.**
   - `desktop-busy-beat1`: says rows "busy 2..12". The shot starts partway through busy 3.
   - "all 27 PNGs": there are 33.
   - Beat 1 "40 px clear of Earth's disc": `measureEarthDisc` uses r/d, not the sphere's outline. The drawn disc starts near x=301, so about 21 px (flagged as a nit last round).
   - "`page.mouse.wheel(0, 80)` scrolled `0 -> 80` in the prior run": no committed output.
   - Two-finger pinch "verified via unit tests and `TourHud`'s `touches.size >= 2` guard": no test touches that guard. `tourInput.test.ts` tests only the ownership function.
   - The five "verified failing when broken" results have no committed output.
   - Matrix, beat 2 Next cites L12, which does not show it.
2. **What the one failed check means** (`output.txt` L28). `scrollTop` read 20 both after the script's own `+= 20` and 300 ms after two ArrowDown presses. The PNG taken after it is scrolled about 100 px (20 plus two 40 px key steps, by row positions). So the keys probably do scroll the list, slowly in SwiftShader, and the check read too soon. The README's "did not advance" contradicts its own shot. The behavior is still unproven.
3. **Phone pills say "LD" with no gloss on screen** (beats 2 and 5, and after Skip). The order: "'LD' only with that gloss visible". Not met, and no Comment says so.
4. **Enter on a marker** works at beats 2 and 3 only. Markers are on screen at beat 1 (`stored-day-beat1`) and beat 4 (`desktop-far-beat4-end`). The order said every beat with a marker. At beat 3 the fix makes the buttons `sr-only`, so keyboard focus lands on something invisible.
5. **Ordered tests not written:** one flick through the real listener; the listener wiring; the distance tween loop; "View from here"; phone Skip from beat 1 without reduced motion. The Next/Skip test calls `TourControls` with its own callbacks, so replacing `onNext` or `onSkip` inside `TourHud` still passes.
6. **Checks weaker than their names.** L17 and L19 say "centered" and never assert `centerX`, so the round 2 Earth-label bug could pass them. L14 waits for the camera to settle, so a flight cut short by the flick still passes.
7. **Potentially hazardous is not the glossary's sentence word for word.** `GLOSSARY.md:52`: "... over the long term, not a danger on the day shown." Built: "... over the long term. It is not a danger on the day shown." Same meaning and calm. `fix-gt01-2.md` ruled that it stands, so I do not block on it. The ticket Comment calls it two sentences; it is three.
8. **`opening.ts`** now returns `playPullback: Boolean(input && false)`. The leftover is disguised, not removed.
9. **Two paths compress the phone layout while still leaving a rock** (from code, not run): step back from beat 4 to 3, and Skip during beat 5. Neither gets the 1.1 s delay that fixed the blank screen. Neither was run or shot.
10. **`master`'s own phone leave of a NEO view was not shot** (order 1). The README says so honestly.

## Beside the prototype, as a visitor

Opened: `full-proto-a-1280_06-replay`, `_07-esc-skip`, `full-proto-a-390_01-t5`, `full-master-open-1280_02-t15`, `full-master-390_02-t15`.

- **Desktop beat 1: the picture is as good as the prototype's, the words are not finished.** The Earth is big and plainly the subject, and the screen is far calmer than the prototype's four panels. But four to six rows in a row ending in "(…" or "(esti…" look broken to anyone (B3). The thin Moon's-orbit line across the screen is still unexplained.
- **Phone beat 1: good, and better than the prototype's phone opening.** What a NEO is, the Earth, three whole rows with closest, distance, size and `NASA`. Still short: the text is small; the gold dot on row 2 has its explanation behind the scroll (the fix order allowed this).
- **After beat 1:** beats 2 and 3 are a small Earth or dot on black with no words. Plain forms are allowed. Beat 4 reads well and now has 17's cratered rock.
- **End of Skip:** desktop and phone both land on `master`'s overview with Earth, ring and pills. Fixed. On the far phone shots "Moon · 1 LD" is cut at the right edge.

## Strings a visitor reads

"What are NEOs?", the description, the lunar distance gloss, "Closest", "and N more", "Scroll for more", "More about NEOs", "Skip", "Next", both cues, "Start the tour again", "Distances compressed / drawn", the empty-day and stored-day lines: plain and calm. Next now reads aloud as "Next". The size lines are cut on desktop (B3). "LD" is unexplained on phones (other 3). Beat 4's "1/29th as wide as the full Moon" is `master`'s and hard for a child. Potentially hazardous: other 7.

## The user's words (`wiki/guided-tour-2026-12-07.md`)

Skip, restart on every load, scroll as steps, beat 1's order, sizes in beat 1 and the first step by itself are built as quoted. "sizes in beat 1" is weakened on desktop by B3.

## `Decided without the user:` lines

| Line | Judgement |
|---|---|
| Hazardous rewording (struck) | Correctly withdrawn. |
| "More about NEOs" to `TERMS.neo.url` | Existing pattern. Rightly decided. |
| "Start the tour again" top-right on a phone | Easy to walk back. Rightly decided. |
| Skip and beat 5 wait 1.1 s before compressing | Easy to walk back. Rightly decided. |
| `!invisible` for Earth and ring labels | Not a product question. Fine. |
| Phone block split above and below Earth | A visitor notices it and it departs from "under the disc on a phone", but the fix order told the builder to use the space above. Not for the user. |
| Lunar distance gloss | Ordered. The line leaves out the "LD" pills (other 3). |

Missing lines, both visible to a visitor: truncating the desktop rows (B3), and "View from here" ending the tour (B4). Neither is a question for the user; the ticket settles the first and the fix order the second.

## Files and tests

- Every source file changed against `master` is in "Files you own". `NeoViewLayer.tsx`, `EarthPip.tsx`, `RulerLayer.tsx`, `TrackLayer.tsx`, `SceneCanvas.tsx`, `track.ts`, `space.ts`, `copy.ts` and `rulerController.ts` are unchanged. The builder's claim holds. The `spec.md` edit is reverted.
- No test was removed or weakened in a way that matters. `showEarthLabel` at beat 2 flipped to true as ordered. One redundant text assertion for "Start the tour again" went; its test id is still asserted.

## `master`, 17 and the merge

- `668ea4f` **is** in the branch. Merge base is `373e84a`.
- The beat 4 shots show 17's cratered, shaded rocks.
- This machine's git has no `merge-tree --write-tree` ("unknown rev"). `git merge-tree 373e84a master guided-tour-01` shows **no file changed in both and no conflict**. `master` has moved since only in docs.

## `check.mjs`: would each of the 44 fail if the behavior broke?

Numbers are `output.txt` lines.

| Checks | Would it fail? |
|---|---|
| 1, 2, 4, 7, 9, 10, 11, 12, 13, 15, 16, 18, 19, 20, 21, 23, 25 | Yes |
| 3, 31 | Yes if Earth grows; the disc is approximated and its center assumed |
| 5 | Yes for markup and wording; blind to the cut rows (B3) |
| 6 | Weakly (a "nothing happens" check) |
| 8 | Yes for held, wheel and Esc; the camera was already still |
| 14 | Yes for the beat and card; not for a cut-short flight |
| 17, 19 | Yes for arrival; not for the label being centered |
| 22 | Yes that it steps; not that it waits about 5 s |
| 24 | Weakly (one name) |
| 26, 27, 34 to 36, 38, 39 | Yes (arrival and Earth in view, not what is drawn) |
| 28 (**failed**) | Wheel half cannot fail; key half read too soon (other 2) |
| 29 | Rows yes; **touch-scroll half cannot fail** (B2) |
| 30, 37 | Yes |
| 32, 33 | Yes for the handler (synthetic pointer events) |
| 40, 41, 43, 44 | Yes |
| 42 | Heading only; not description, link or order |

The phone Skip, pinch, drag, mid-pull-back hold and mid-tour reload checks were rewritten and can now fail.

## README lines against each PNG

| PNG | Holds? |
|---|---|
| desktop-far-beat1 | **No**: diameters and tags are cut (B3) |
| desktop-close-beat1 | Yes, silent on the cut rows |
| desktop-busy-beat1 | **No** (other 1 and 2) |
| stored-day-beat1 | Yes, silent on the cut rows |
| desktop-far beat2-end, beat3-end, beat4-end, beat5-end, skip, autostep | Yes |
| desktop-close beat2-end, beat3-end, beat4-end, beat5-end, skip | Yes |
| phone-far, -close, -busy beat1 | Yes |
| phone-far and -close beat2-end to beat5-end | Yes |
| phone-far-skip, -far-skip-beat1, -close-skip | Yes |
| reduced-motion-desktop, -phone, no-webgl, empty-day | Yes |

## Acceptance items, by my own reading

| Item | Reading |
|---|---|
| Tests first | Module tests exist; "seen failing" cannot be verified. Next/Skip and Skip's Scene state tests are back. Other 5 for gaps. |
| Existing tests changed and named | Met. |
| Seen beside the prototype | Shown and written. Desktop beat 1 falls short (B3). |
| Runtime check | **Not met** (B1, B2). |
| Keyboard and screen reader | Tab order and list met. Beat 3's invisible focus (other 4). Not heard with a screen reader. |
| Phone form | Block, 44 px buttons, swipe steps (synthetic): met. Finger scroll of the list: not shown. |
| Vision tension 1 | Phone met. Desktop says what, how close and roughly how big, but drops "(estimated)" and `NASA` (B3). The 5 s step and none under reduced motion: met. |
| Vision tension 3 | Met: one description, one gloss, today's numbers, one link out. |
| `./wf check` | Left unticked honestly. Builder reports the parts pass; Turbopack build fails in its worktree. Not rerun. |

## `fix-gt01-2.md`, order by order

| Order | Met? |
|---|---|
| Evidence: tick only with PNG and step; unticked with a reason | **No** (B1, B2) |
| Evidence: every README line shown by shot or output | **No** (B1, B2, B3, other 1) |
| Evidence: checks that can fail; break each once | Partly (B2; five proofs claimed) |
| Evidence: shots after the move finished | Yes |
| Evidence: real button test and Skip Scene state test | Yes, with the gap in other 5 |
| Evidence: honest "What was not seen" | **No** (B1) |
| 1 Phone Skip lands on a drawn screen; phone beat 5 shot | Yes; `master` comparison shot not taken |
| 2 Phone Skip checks | Yes |
| 3 Earth and ring labels | Yes |
| 4 Skip and end tween, with tests | Yes; one test missing (other 5) |
| 5 The ticket's whole runtime list | **No**: shots yes, input list and touch scroll no |
| 6 README lines from round 2 | The named lines are fixed; new false ones |
| 7 Three whole phone rows | Yes |
| 8 Removed test | Yes |
| Spec 1, 3, 4, 7; standards 1, 3 to 8 code items | Yes, except `opening.ts` (other 8) |
| Spec 5 Enter on a marker | Partly (other 4) |
| Spec 6 "View from here" with a test | **No** (B4) |
| Tests for flick, listener, tween | **No** (other 5) |
| Keyboard scroll of beat 1, Next's name, `overOverlay` | Yes (scroll unproven, other 2) |
| Spec 2 Comment; `spec.md` revert; `busy` said | Yes |
| Rebase first, retake beat 4 | Yes |
| Lunar gloss and "LD" rule | Partly (other 3) |
| `Decided without the user:` lines | Yes for the four named |
| `./wf check`, `npm run build` line, commits | Yes, as reported |
| Files owned | Yes |

## Earlier findings

### Second round, spec (`0544b2e`)

| Finding | Now |
|---|---|
| B1 blank phone Skip | Fixed |
| B2 phone Skip checks cannot fail | Fixed |
| B3 Earth label broken | Fixed |
| B4 Skip cuts the layout | Fixed |
| B5 README claims | **Not fixed** (new false lines) |
| B6 runtime list | **Not fixed** (shots done, inputs not) |
| B7 one readable phone NEO | Fixed on phone; **desktop rows now broken** (B3) |
| B8 removed test | Fixed |
| 1 compressed label leaves early | Fixed during the tour (from code) |
| 2 Next during beat 4 flight | Not fixed, rightly (file not owned), said |
| 3 queued pull-back lost | Fixed, with a test |
| 4 reduced motion beat 2 | Fixed |
| 5 Enter on marker | Partly |
| 6 "View from here" | **Changed into a worse bug** (B4) |
| 7 focus dropped | Fixed for Skip and restart |
| 8 lunar distances unexplained | Fixed in beat 1; phone pills no |
| 9 beat 4 shots stale | Fixed |
| 10 leftovers | `spec.md` fixed; `opening.ts` disguised; `busy` allowed |
| 11 unanswered findings | Fixed by the Comment |

### Second round, standards

| Finding | Now |
|---|---|
| B1, B2 | Fixed |
| B3 box ticked for unmade checks | **Not fixed** (B1, B2) |
| B4 removed test | Fixed |
| 1 pull-back lost; 2 layout snap | Fixed |
| 3 one flick reads and leaves | Fixed (controller test only) |
| 4 keyboard scroll | Fixed in code; unproven at runtime |
| 5 fix code without tests | Partly |
| 6 circular import; 7 "Closest"; 8 silent clock | Fixed |
| 9 nits | `overOverlay` and ctrl+wheel fixed; r/d remains |

### First round, spec (`9a3c93d`)

| Finding | Now |
|---|---|
| B1 false Skip evidence | Fixed |
| B2 runtime check not done | **Not fixed** |
| B3 compressed unlabeled; B6 beat 4 hides name; B7 hazardous; B8 one-NEO day; B9 wheel behind panel | Fixed |
| B4 cuts and jumps | Fixed on the main paths (other 9) |
| B5 phone beat 1 cut off | Fixed |
| 1 Earth pill; 3 5 s from mount; 6 trailing scroll | Fixed |
| 2 "View from here" | **Not fixed** (B4) |
| 4 Enter on marker | Partly |
| 5 live region | Fixed for mount; text still met twice |
| 7 short tests | Partly |
| 8 close fixture compressed at 1280 by 800 | Unchanged, follows the rule; still worth telling the user |
| 9 dev fixtures, spec edit | Fixtures kept and said; spec edit reverted |
| 10 lunar distances | Fixed in beat 1 |

### First round, standards

| Finding | Now |
|---|---|
| B1 to B4 | Fixed |
| B5 box ticked for unmade checks | **Not fixed** |
| 1 weak tests; 3 dead code; 4 duplicated helpers | Partly |
| 2 changed tests; 5 visibility in two places; 9 re-renders | Fixed |
| 6 screen reader; 7 words | Mostly fixed; not heard |
| 8 layout jumps; "View from here" | Jumps fixed; "View from here" B4 |

## For the next builder

Four things, in order: let the desktop size line wrap; stop the `ended` branch clearing a view the visitor asked for (with a test); run the input list for real, including a real touch scroll; rewrite the README from the output, or untick.
