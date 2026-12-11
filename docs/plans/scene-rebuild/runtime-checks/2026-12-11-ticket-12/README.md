# Runtime check: scene-rebuild 12 (phone Scene and reduced-motion Scene)

By builder sr12, 2026-12-11, on the Mac mini (ai-server), against `next dev --webpack -p 3043` on branch `scene-rebuild-12`, fixture day `?fixture=far` (4 NEOs, one Potentially hazardous). Headless Chromium (Playwright 1.66, SwiftShader software rendering: frame counts say nothing about a real device's frame rate). Result: **57 passed, 0 failed** ([output.txt](output.txt)).

Run again: `node check.mjs --base=http://localhost:<port>` (every section, overwrites `output.txt` and `shots/`), or `--only=phone,live --label=<name>` (writes `output-<name>.txt` and `shots-<name>/`, so a later run does not overwrite this one).

## What it shows

| Box on the ticket | How | Result |
|---|---|---|
| Desktop width | 1280x800, device scale 2 | frame loop `always`, pixel ratio 2, 4 of 4 NEOs drawn, Earth and the Moon move ([desktop.png](shots/desktop.png)) |
| Phone width, `dpr` capped at 1.5 | 390x844 touch, device scale **3** | `gl.getPixelRatio()` and `viewport.dpr` are 1.5; 4 of 4 NEOs drawn ([phone.png](shots/phone.png)) |
| All NEOs tappable on phone | each NEO's hit object projected with the real camera, then `touchscreen.tap` there; the panel must name that NEO | compressed distances (the phone's default): the two NEOs drawn apart open from one tap each; fx-far-3 and fx-far-4 are drawn 2 px apart (0.06 units apart in space), and that tap opens fx-far-4. With **Distances: True** (under More): fx-far-1, -2 and -3 open from the first tap; fx-far-4 (about 20 px from fx-far-3, inside its 44 px tap area) opened on a second tap at the same point. Every NEO's panel was opened by a tap where it is drawn ([phone-true-distances.png](shots/phone-true-distances.png), [phone-panel.png](shots/phone-panel.png)) |
| Reduced motion: nothing moves by itself | `reducedMotion: "reduce"` in the context | see below |
| Toggling the setting live | `page.emulateMedia({ reducedMotion })` on an open page | on: `demand` within 1.4 s, then 0 frames and a still Earth; off: `always` within 0.5 s, 180 frames in 3 s, Earth turns again |
| Phone with reduced motion | 390x844 touch, scale 3, reduce | 1.5 and `demand` together; still for 3 s |

### How "nothing moves by itself" was shown

Over 3 s with no input, at desktop width, at phone width, and after a live toggle:

- the renderer drew **0 frames** (three.js's own counter, `gl.info.render.frame`, which counts every `render` call);
- Earth's `rotation.y`, the Moon's world position and the camera's position were exactly equal before and after;
- two screenshots of the canvas 3 s apart were **byte-identical** ([reduced-idle-a.png](shots/reduced-idle-a.png), [reduced-idle-b.png](shots/reduced-idle-b.png)).

And the visitor can still move it: a mouse drag drew 20 frames and turned the camera, while Earth and the Moon stayed where they were in those frames; 0.5 s after the drag the camera did not glide on (no damping). The HUD's "Earth" stop drew 2 frames and cut the camera there (it had arrived 500 ms after the click and did not move after).

## Phone sheet (the ticket 11 review's notes)

- The sheet is 464 of 844 px (55%); the top of the Scene stays in view over a barely tinted backdrop ([sheet-phone.png](shots/sheet-phone.png)).
- On a phone it is `aria-modal="true"`: 20 Tab and 20 Shift+Tab presses (9 focusables) never left it. On desktop it stays `aria-modal="false"` ([sheet-desktop.png](shots/sheet-desktop.png)).
- For the Potentially hazardous NEO, the explanation starts at 630 of 844 px, without scrolling.
- The list's "Open panel" button is 44 px tall ([sheet-list.png](shots/sheet-list.png)).

## Not shown

- A real phone or a real GPU: the frame loop and pixel ratio are R3F's state in Chromium's mobile emulation.
- The operating system's own reduced-motion switch: Playwright's media emulation stands in for it.
- Under reduced motion with the guided tour running (the check skips the tour first).
