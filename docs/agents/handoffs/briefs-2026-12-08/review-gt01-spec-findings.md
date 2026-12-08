# Spec review: guided tour 01 (`guided-tour-01` at `9a3c93d`)

**Verdict: does not pass.** 9 blocking findings, 10 others.

Read through git only. Nothing was run, built or served. The builder reports `./wf check` green (49 test files, 531 tests) at `1a68833`; the later commit adds evidence only. The builder also reports `npm run build` (Turbopack) failing in its worktree, and left that box unticked.

"From code" means I read it in the source and did not see it run.

## Blocking

### B1. The evidence for the end of Skip is false

- **Asked:** "Skip and the end of beat 5 land in free exploration at all of Today's NEOs"; the check shows "the end at all of Today's NEOs".
- **README says** of `gt01-desktop-far-skip.png`: "all of Today's NEOs (`143 million km`, 372 lunar distances) with master's full HUD and NEO labels restored". The file's header says every line "was read from the PNG itself".
- **The PNG shows** `34,677 km`, 0.09 lunar distances, "Between Earth and the Moon's orbit", a close Earth and no NEO labels. It was taken 1 s after Esc, during a move that can take 6 s.
- `gt01-phone-far-skip.png` is also a close Earth.
- No shot on the branch shows the end at Today, from Skip or from beat 5. So the ticked "end of a Skip beside `full-proto-a-1280_07-esc-skip.png` and `full-master-open-1280_02-t15.png`" cannot have been done with this evidence.

### B2. The runtime check is ticked but much of it was not done

Missing against the ticket's own list:

- Close-pass day: only desktop beat 1. Nothing at 390 by 844, no beats 2 to 5, no end.
- Phone: no beat 3, 4, 5 or end. No shot with more than ten NEOs or "and N more".
- Desktop: no beat 5.
- "At each beat: a scroll, a swipe, Next, each arrow, Space, Page Down, Page Up, Esc and Skip": **Space is never pressed.** Esc only at beat 1. Skip is clicked once (phone, beat 1). Arrows and Page keys only between beats 3 and 4.
- Reduced motion on the phone: no shot.
- "at beat 4 a drag leaves master's NEO view ... say what you saw": answered "not seen".
- No written comparison with the prototype anywhere, though the box is ticked.

### B3. The compressed view is shown with no label

- **Asked:** "the compressed view, **labeled**, whenever the Moon's orbit would be under about 40 px"; Vision principle 2: "compressed only where the page says so".
- Nothing on screen says compressed during the tour. The plan sets `layoutLabeled` (`tourPlan.ts:149,164,191`) and no component reads it. The legend and readout that would say it are hidden.
- `gt01-desktop-far-beat3-next.png` shows the compressed picture with no word of it. Phone beats 2, 3 and 5 are the same.
- The plan test asserts the flag, so it passes while nothing is labeled.

### B4. Steps cut and jump

**Asked:** "the camera eases from where it is, never cuts or jumps."

- `TourHud.tsx:260,282,292` call `sceneStore.setDistanceMode` directly. The tween lives in `DistanceModeControl`, which is unmounted while the tour runs. On a far desktop day, beat 2 to 3 snaps from true to compressed in one frame, and 3 to 4 snaps back. (From code.)
- `TourHud.tsx:266`: entering beat 2 from farther out (step back from beat 3) calls `setPosition(earth)`, a hard cut to Earth. (From code.)
- Beat 4 reached by trackpad: `NeoViewLayer`'s capture listener lands a running move on any later wheel event (`move.durationMs = 0`). The rest of the same flick reaches it, so the flight to the rock is likely skipped. `TourHud`'s `stopPropagation` does not stop other listeners on `window`. (From code; the check reached beat 4 by ArrowDown only. `NeoViewLayer.tsx` is not this ticket's file, so the builder needed to stop and say so.)

### B5. Beat 1 on a phone shows two names, then cuts off

- **Asked:** today's NEOs listed with distance and size, first ten and "and N more"; the Potentially hazardous line; "More about NEOs". Vision tension 1: from the first frame, what passes, how close, how big.
- `gt01-phone-far-beat1.png`: the day has 4 NEOs, **2 are visible**. The other two, the Potentially hazardous line and the link are below an unmarked inner scroll (`max-h-[12rem]`, `TourHud.tsx:605`). A gold dot shows with no explanation (principle 4). "and N more" would be hidden too. The README line does not mention any of this.
- Desktop has the same trap on a busy day. The block is capped at `calc(100dvh-10rem)` and six NEOs already nearly fill it (`gt01-stored-day-beat1.png`). With more, scrolling over the list does not scroll it: `TourHud` takes every wheel event and steps the tour. (From code.)

### B6. Beat 4 hides which rock it is and that its size is invented

- **Asked:** hide "Previous NEO, Next NEO, 'What is drawn here' and Back to Earth". Spec beat 4: "A line that the rock's size is drawn larger than life (`drawn`)". Principle 3: "an invented one never poses as real".
- `NeoViewHud.tsx:168` renders the caption sentence only. It also drops `master`'s name, Miss distance, speed, "View, shape and spin: drawn" and the "drawn N times larger" line, none of which the ticket asked to hide.
- `gt01-desktop-far-beat4-key.png`: a giant rock, unnamed, nothing saying it is the closest or that its size and shape are drawn. Not logged as a decision.

### B7. The Potentially hazardous line was reworded, and reads worse

- **Asked:** "in the glossary's words ('... It is not a danger on the day shown.')".
- Built (`copy.tour.ts:49`): "It describes the orbit, **not an immediate concern on the day shown**."
- To a kid or a layman, "not an immediate concern" says it is a concern, just later. That works against "Inform, don't alarm" and against the user's wish to ease the fear of being hit.
- It also leaves out the glossary's "and which is above a size threshold" (the ticket's example left it out too).
- The ticket's string and its banned-word test did conflict. The fix is to allow the exact glossary sentence in the test, as the builder already does for "Potentially hazardous", not to rewrite what the visitor reads.

### B8. A one-NEO close day: Skip, beat 3 and beat 5 do not move the camera

- **Asked:** one NEO gets all beats; Skip lands at all of Today's NEOs.
- `track.ts` merges stops closer than 1.5x. With one NEO, "moon" outranks "today", so a day whose only NEO is within about 1.5 lunar distances has no stop with id `today`.
- `easeToStop("today")` then returns without doing anything (`TourHud.tsx:240` and the light and handover cases). Skip from beat 1 leaves the visitor on the close Earth. (From code. `pullback` has a fallback; `easeToStop` has none.) No test covers it.

### B9. With a panel open, scroll zooms the Track in the middle of the tour

- **Asked:** "While the tour runs, `master`'s scroll ... meanings are not reached"; closing the panel "resumes where it was".
- `TourHud.tsx:417`: `if (phase === "held") return;` comes before `preventDefault`/`stopPropagation`, so a wheel over the Scene reaches `TrackLayer` (and at beat 4, `NeoViewLayer`, which leaves the view).
- `tourInputOwner` says "none" for this case; the wiring does not obey it. (From code.)

## Other findings

1. **Earth's pill still shows during the tour.** `showEarthLabel` (`tourVisibility.ts:58`) is read by nothing; `EarthPip.tsx` is unchanged and not in the owned files, and no Comment says so. The visibility test passes anyway. `gt01-desktop-far-beat2-scroll.png` also shows the "Earth" label about 260 px below Earth, pointing at empty space. I could not establish the cause; check on real hardware.
2. **"View from here" (in the summoned panel) and a double tap on a marker** leave for a NEO view while the tour stays on its old beat, so closing does not "resume where it was". (From code.)
3. **The 5 s first step counts from when the HUD mounts**, not from when Earth is on screen (`TourHud.tsx:206`). On a slow load the tour can leave beat 1 before the visitor has seen it in 3D. (From code.)
4. **Enter on a NEO's marker** works only in beat 2: the focusable labels are hidden in beats 1, 3 and 4. The ticket says "A click, tap or Enter".
5. **Live region:** it holds beat 1's text at first render, which screen readers generally do not announce, and the same text is in the visible block, so it is met twice on reading through. Not checked with a screen reader.
6. **Reduced motion, last step by scroll:** the tour ends at once, so the rest of the same gesture zooms the Track. (From code.)
7. **Tests short of the ticket:** nothing asserts the Scene state after `skip`; the 40 px test never asserts `CLOSE_PASS_DAY` as it is at 1280 by 800 (it uses 900 high, or three of four NEOs); no test touches the input listeners or the beat-applying effect, where B4, B8 and B9 live. The changed opening assertions are not named in the Comments.
8. **A close-pass fixture gets the compressed view at 1280 by 800** (apparently, since the test had to move off that size). That follows the 40 px rule, but the spec expected "true proportion ... as on a close-pass day". Worth telling the user.
9. **Unasked:** `useDevFixtureDay` in `SceneLoader.tsx` (development only, adds `empty` and `stored` fixtures). The spec's ticket table was also edited. Harmless.
10. **"lunar distances" is never explained in beat 1** ("Terms are explained where they appear", principle 6). Beat 2's captions that would help are ticket 02's.

## Files and tests outside the lines

- None of `track.ts`, `TrackLayer.tsx`, `RulerLayer.tsx`, `NeoViewLayer.tsx`, `SceneCanvas.tsx`, `rulerController.ts`, `space.ts`, `copy.ts`, the rock files or `neoView.test.ts` is edited.
- No test was weakened beyond what the ticket asks. The two "pull-back on load, at most 6 s" tests were replaced by a 12 s test and a hold/resume test. Nothing now asserts the default 6 s move length, which Skip uses.

## Acceptance items

| Item | My reading |
|---|---|
| Tests first | Tests exist for each module. "Seen failing" cannot be verified (one code commit). Gaps in other finding 7. |
| Existing tests changed and named | Changed correctly; not named in Comments. |
| Seen beside the prototype | Beat 1 desktop: yes by my own look (below). End of Skip: **not met** (B1). |
| Runtime check | **Not met** (B1, B2). |
| Keyboard and screen reader | Tab order list button, Skip, Next, link: holds in code. Tab does not step. Names are a real `<ol>`. Live region: other finding 5. |
| Phone form | Under the disc, 44 px Skip and Next: yes. Content cut off (B5). Swipes tested with synthetic pointer events on `window` only. |
| Vision tension 1 | **Not met on a phone** (B5). Desktop met for a quiet day. About 5 s once, and not under reduced motion: met (see other finding 3). |
| Vision tension 3 | Met: one short description, today's objects and numbers, one link out. No extra lesson. |
| `./wf check` | Builder reports green; box unticked. Not rerun. |

## Beside the prototype, as a visitor

Opened: all 14 branch PNGs; `full-proto-a-1280_06-replay`, `_07-esc-skip`, `_00-load`; `full-proto-a-390_00-load`, `_01-t5`; `full-master-open-1280_00-load`, `_02-t15`; `full-master-390_02-t15`.

**Desktop beat 1 holds up.** Earth is bigger than in the prototype's close frame, it is plainly the subject, the words sit beside it, and the screen is much calmer than the prototype's four cards. "What are NEOs?" gives a newcomer a start the prototype never did.

Still short:

- The list is small and dense (11 px under 12 px), and "(estimated) NASA" repeats on every row. A kid will read the heading and maybe the first row.
- A thin line runs the whole width of the screen behind Earth (the Moon's orbit seen edge on). The prototype's frame has nothing like it, and a newcomer will not know what it is.
- The prototype's Earth had warm sunlight on land; these shots are mostly dark ocean. Software-rendered stills, so weak evidence.

**Phone beat 1 does not hold up:** it reads as a box with its bottom sliced off (B5). I found no prototype frame of a close Earth on a phone to set it against.

**After beat 1** the plain forms are thin, as the ticket allows, but beat 2 mid-flight is a nearly black screen with a stray "Earth", and beat 4 is an unnamed rock (B6).

**The end of Skip** cannot be judged: no shot shows it.

## Strings a visitor reads

Fine: "What are NEOs?", the description, the name rows (worded as the panel words them), "Closest", "and N more", "More about NEOs", "Skip", "Next", "Scroll or press Next", "Swipe up or tap Next", "Start the tour again", the empty-day sentence, the stored-day notice, the no-WebGL block. The Potentially hazardous line is not fine (B7). Beat 4's sentence is `master`'s; "1/29th as wide as the full Moon does from your backyard" is hard for a child.

## `Decided without the user:` lines

The test (`docs/agents/workflow.md`): a question goes to the user only when a visitor would notice, nothing settles it already, and it is hard to walk back or sets a precedent.

1. **Potentially hazardous wording.** Does not serve the ticket or principle 4. A visitor notices it, but `GLOSSARY.md` and the ticket already settle it, so it was neither the builder's to change nor a new question for the user: keep the glossary's sentence and fix the test. If anyone wants other words, that goes to the user, since tickets 02 to 05 will copy them.
2. **Link to `TERMS.neo.url`.** Serves both. Existing pattern; correctly decided.
3. **"Start the tour again" top-right on a phone.** Reasonable: the bottom edge is taken by the legend's "Key". It departs from the ticket's "on the bottom edge", is easy to walk back and ticket 03 moves it. Correctly decided.

Choices a visitor sees that have no line: hiding the name and `drawn` text at beat 4 (B6), and capping the phone block at 12 rem (B5).

## `check.mjs`: would each check fail if the behavior broke?

| Check | Would it fail? |
|---|---|
| Opens on beat 1 waiting; Next to beat 3; reload; arrows and Page keys; reduced motion (both sizes); auto-step fires; click cancels it; no-WebGL; stored notice; close-day names | Yes, for the state or DOM it reads. None looks at the camera. |
| Wheel burst is one step | Yes for the debounce. Events are dispatched on `window`, so it cannot see the Scene's own wheel listeners. |
| Tab order | Yes for items 2 to 4. The first stop is not asserted. |
| Tap areas | Heights only. |
| List semantics and live region | Yes for markup; not for being announced once. |
| Beat 1 clears Earth (desktop `right <= 300`, phone `y >= 575`) | **No** if Earth grows or moves: the disc is never measured. |
| Panel holds and Esc closes it | **No** for a broken marker or label click: it falls back to the list. It also does not check the camera held. The README's "clicking a NEO label" is not shown by any output. |
| Caption-only card at beat 4 | Yes for the four buttons. It cannot see that the name and `drawn` text vanished. |
| Esc skips, "scroll zooms the Track" | **No.** The readout is still changing from Skip's own move, so before and after differ with scrolling broken. It also never checks arrival at Today. |
| Swipes | Only the handler: synthetic pointer events bypass real touch scrolling and `touch-action`. |
| Zero-NEO skips beat 4 | Weak: passes for any beat that is not "rock", including a tour stuck at "light". |

No script output is committed, so "23/23 passed" rests on the builder's word.

Other README lines that their PNG does not show: beat 2 "with the Moon visible above" (no Moon in the shot); phone beat 2 "Earth pulling back" (Earth is the same size as in beat 1). The other lines match, apart from B1 and B5.
