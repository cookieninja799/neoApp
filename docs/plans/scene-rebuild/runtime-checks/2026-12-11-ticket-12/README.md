# Runtime check: scene-rebuild 12 (phone Scene and reduced-motion Scene)

By builder sr12, 2026-12-11, on the Mac mini (ai-server), against `next dev --webpack -p 3043` on branch `scene-rebuild-12`, fixture day `?fixture=far` (4 NEOs, one Potentially hazardous). Headless Chromium (Playwright 1.66, SwiftShader software rendering: frame counts say nothing about a real device's frame rate).

**Current result, after fix round 1: 91 passed, 0 failed** ([output-fix1.txt](output-fix1.txt), screenshots in [shots-fix1/](shots-fix1/)). The first run ([output.txt](output.txt), [shots/](shots/), 57 passed) is kept as it was; it ran an earlier `check.mjs`, whose phone tap check left out a NEO it could not open (see "Fix round 1" below).

**After the rebase onto origin/master (run `final`, with guided-tour 05 in): 91 passed, 0 failed** ([output-final.txt](output-final.txt)). Its screenshots repeated fix1's and are not kept.

**Fix round 2 (run `fix2`): 92 passed, 0 failed** ([output-fix2.txt](output-fix2.txt)). The one new check: on the phone sheet, Tab on the last control goes to the first and Shift+Tab on the first to the last. Before, the check asked only that focus stay inside the sheet, which focus stuck on the last control also passes. Screenshots repeated fix1's and are not kept.

Run again: `node check.mjs --base=http://localhost:<port> --label=<name>` (writes `output-<name>.txt` and `shots-<name>/`), with `--only=phone,tour` for some sections. Without `--label` it overwrites `output.txt` and `shots/`.

## What it shows

| Box on the ticket | How | Result (fix1) |
|---|---|---|
| Desktop width | 1280x800, device scale 2 | frame loop `always`, pixel ratio 2, 4 of 4 NEOs drawn, Earth and the Moon move ([desktop.png](shots-fix1/desktop.png)) |
| Phone width, `dpr` capped at 1.5 | 390x844 touch, device scale **3** | `gl.getPixelRatio()` and `viewport.dpr` are 1.5; 4 of 4 NEOs drawn ([phone.png](shots-fix1/phone.png)) |
| All NEOs tappable on phone | each NEO's hit object projected with the real camera, then one `touchscreen.tap` there per NEO; the panel must name that NEO; every NEO of the day is listed, none left out | **4 of 4 in compressed distances** (the phone's default), where fx-far-3 and fx-far-4 are drawn 1.6 px apart; **4 of 4 with Distances: True** (under More) ([phone-panel.png](shots-fix1/phone-panel.png), [phone-true-distances.png](shots-fix1/phone-true-distances.png)) |
| Reduced motion: nothing moves by itself | `reducedMotion: "reduce"` in the context | see below |
| Toggling the setting live | `page.emulateMedia({ reducedMotion })` on an open page | on: `demand` within 0.7 s, then 0 frames and a still Earth; off: `always` within 0.5 s, 195 frames in 3 s, Earth turns again |
| Phone with reduced motion | 390x844 touch, scale 3, reduce | 1.5 and `demand` together; still for 3 s |
| Reduced motion with the opening tour running | the tour is not skipped; desktop and phone | the tour waits on beat 0 with its automatic step off; over 6 s it does not step and, in the last 3 s, 0 frames, a still camera and byte-identical screenshots; Next steps to beat 1, draws 2 frames, and the camera is already at the beat's place 500 ms later and does not move after (no travel) ([tour-desktop.png](shots-fix1/tour-desktop.png), [tour-phone.png](shots-fix1/tour-phone.png)) |

### How "nothing moves by itself" was shown

Over 3 s with no input, at desktop width, at phone width, after a live toggle, and with the tour running:

- the renderer drew **0 frames** (three.js's own counter, `gl.info.render.frame`, which counts every `render` call);
- Earth's `rotation.y`, the Moon's world position and the camera's position were exactly equal before and after;
- two screenshots of the canvas 3 s apart were **byte-identical** ([reduced-idle-a.png](shots-fix1/reduced-idle-a.png), [reduced-idle-b.png](shots-fix1/reduced-idle-b.png)).

And the visitor can still move it: a mouse drag drew 20 frames and turned the camera, while Earth and the Moon stayed where they were in those frames; after the drag the camera did not glide on (no damping). The HUD's "Earth" stop drew 2 frames and cut the camera there (it had arrived 500 ms after the click and did not move after).

## How two NEOs drawn on one spot are both tappable

Every NEO has a tap area at least 24 px across. On the phone's compressed distances, fx-far-3 and fx-far-4 are drawn 1.6 px apart, so their areas overlap almost entirely. A tap's ray hits both; three.js orders the hits by depth, and before fix round 1 the NEO nearer the camera (fx-far-4) always took the tap. Now the tap goes to the NEO whose drawn centre is nearest the tap point (`nearestOnScreen`, `src/lib/scene/nearestPick.ts`, used by `NeoObject`'s click handler). A tap on fx-far-3's side of the pair opens fx-far-3 and one on fx-far-4's side opens fx-far-4. With 1.6 px between them, a finger cannot aim for one; the list and Distances: True are still there for that.

The check spaces its taps 600 ms apart: two canvas taps within 350 ms and 24 px are a double tap, which enters the NEO view (`NeoViewLayer`) and swallows the second tap's click. A visitor who reads each panel taps more slowly than that.

## Phone sheet (the ticket 11 review's notes)

- The sheet is 464 of 844 px (55%); the top of the Scene stays in view over a barely tinted backdrop. Earth, the Moon's label and the bottom HUD (the key is under More) stay behind the sheet while it is open ([sheet-phone.png](shots-fix1/sheet-phone.png)).
- On a phone it is `aria-modal="true"`: 20 Tab and 20 Shift+Tab presses (9 focusables) never left it. On desktop it stays `aria-modal="false"` ([sheet-desktop.png](shots-fix1/sheet-desktop.png)).
- For the Potentially hazardous NEO, the explanation starts at 630 of 844 px, without scrolling.
- The list's "Open panel" button is 44 px tall ([sheet-list.png](shots-fix1/sheet-list.png)).

## Fix round 1 (from the spec review sr12-spec1)

- The phone tap check now taps every NEO of the day and fails if any one does not open its own panel. Before, it counted only NEOs drawn apart from the others, and it passed with fx-far-3 unreachable.
- The first run's README said fx-far-4 "opened on a second tap at the same point" with true distances. That was wrong: the output said "after 0 scroll steps in", meaning no move was needed. The likely cause of the first miss was the double tap above, since the old check tapped 250 ms apart. The "moving in" fallback is gone; fix1 opens all four from one tap each.
- New `tour` section: reduced motion with the opening tour running.

## Not shown

- A real phone or a real GPU: the frame loop and pixel ratio are R3F's state in Chromium's mobile emulation.
- The operating system's own reduced-motion switch: Playwright's media emulation stands in for it.
- A real finger's touch point on two NEOs 1.6 px apart: the check taps exact coordinates.
