# Check of `full-audit.md` against the sources (2026-12-07 20:52 EST)

Second reader. For each row I opened both cited screenshots under `shots/`, the matching `text/full-*.txt` dump and log, the code (`master` working tree; `git show prototype-scale:<path>`), and the ticket files in `docs/plans/connected-system/issues/`. The audit was not edited. Headless Chromium with SwiftShader: claims about glow, brightness, smoothness or timing from one frame are marked weak.

Two things that apply to many rows:

- The text dump and the screenshot of one step are taken at different instants (e.g. `full-proto-a-1280_01-t5.png` reads 288,164 km, `text/full-proto-a-1280-01-t5.txt` reads 383,448 km; master 145 M km in the image, 196 M km in the dump). Numbers in the audit agree with the screenshot, not always with the dump. Not a fault, but "at 5 s" is loose.
- Files named `*-neo-view.png` do not always show a NEO view. `full-proto-a-neo-1280_01-neo-view.png` is Variant A mid-pull-back at 26,758 km; `full-master-neo-1280_01-neo-view.png` is the overview at 18.6 M km with the drawer open.

## Table 1: what the prototype has that `master` lacks

| Row | Verdict | Evidence |
|---|---|---|
| 1 Calm HUD (3-4 vs 8) | holds in part | The two shots (`full-proto-a-1280_02-t15.png`, `full-master-open-1280_02-t15.png`) show the difference, but the counts are not like for like: master's 8 includes the top-right "Today's NEOs list" button, which the prototype also has; the prototype shows title, card, rail, legend, list button and the Proto switcher (5-6). `findings.md` counted B as five plus the switcher. The ticket cell is wrong: `19-hint-fade-and-controls-where-they-apply.md` covers the hint fade AND hiding the ruler and distance controls where they do nothing, and says the hint half may be a no-op (master's hints are screen-reader-only). Its Status `ready-for-agent` is right. |
| 2 Glowing light wavefront, live Light ETA | holds in part | Shown in `full-proto-b-1280_01-t5.png` and its text: pulse running at 4.59 s, `Light ETA` on every NEO, ring labels `1 LD · Moon · 1.28 s`, camera unchanged at t15 (`full-proto-b-1280_02-t15.png`). The glow is one SwiftShader frame (weak). The cited master shot (`full-master-light-1280_02-light-9s.png`) shows no band at all, so "thinner band" is not shown there; ticket 17 says 06 builds a thin, faint line by design. "Camera travels out, NEO labels off-frame by 21 s" is shown by `full-master-light-1280_03-light-20s.png`, not the cited 9 s shot (`findings.md` agrees). Master does print arrival labels briefly during a run (`full-master-light-1280_01-light-3s.png`). |
| 3 Sculpted asteroid, 10 craters, key sun | holds in part | Code agrees: `VariantC.tsx` `SphereGeometry(1.38, 96, 72)`, 10 craters, sun intensity 3.6, ambient 0.07. Master's description is right: faceted low-poly rock in `full-master-neoview-1280_01-neo-view.png`; ticket 17 says `flatShading` plus an emissive floor. In the cited `full-proto-c-1280_01-t5.png` only one or two soft bowls are visible, no countable craters or rims, and no deep shadow side; the dark side shows in `full-proto-c-1280_02-drag-right.png`. Lighting from one frame is weak. |
| 4 Earth and Moon in frame at the NEO view | holds in part | Shown at 1280: Earth ring and "Earth" label, plus a "Moon" label (`full-proto-c-1280_01-t5.png`). The Moon body is not visible on the snapshot day (label only). `VariantC.tsx` places Earth at a fixed spot `[185, 72, -SKY_DISTANCE]`, not at its true direction, so "shows where home is" is overstated. On the phone neither is visible (`full-proto-c-390_01-t3.png`: the stepper covers that corner). Master half holds: "55 degrees to the left" in `full-master-neoview-1280_02-fold-open.png`; the edge arc about 2 px behind the left card at (14, 283); `full-master-neo-390_01-neo-view.png` shows the `Earth` pill above the card. Ticket 07 line 14 supports "usual case". |
| 5 Drag orbits the rock, wheel does not exit | holds in part | Code: `OrbitControls` min 3.2, max 9.5, `enablePan={false}`. Master exits to 197 M km after a 260 px drag (`full-master-neoview-1280_04-after-drag.png`, log 640 to 900) and after the wheel. But the cited `full-proto-c-1280_02-drag-right.png` shows no Earth or Moon in frame, so "pan around to find Earth" is not shown by it. `findings.md`'s 400 px shot (`run-proto-c-sweep-1280_s2-after-drag-right-400.png`) does show Earth and Moon still in frame; the two passes differ on this. Ticket 20 `ready-for-agent`: right. |
| 6 Two-disc Earth/Moon comparison | holds | `full-proto-c-close-1280_01-t3.png` shows a big blue Earth disc beside a dot Moon; the snapshot-day shot shows the reverse. Code: two CSS circles beside diameter and speed (the row says "SVG/box"; they are divs). Master prose "about 1/4th as wide as the full Moon" is in `full-master-neoview-1280-01-neo-view.txt`. |
| 7 Uncluttered markers, no trails, Earth visible | wrong | The overlap is reversed. In `full-proto-a-1280_02-t15.png` Variant A's `(2016 NV)` pill sits on the "Earth" label and `(2016 DB)` is hidden under `(2015 NZ22)`. In master's shot (`full-master-open-1280_02-t15.png`) the "Earth (smaller than a pixel from here)" label sits just under the `(2016 NV)` pill, not overlapped. Master draws trails (true, `NeoTrail.tsx`, ticket 09 `done`). Crowding near Earth does show on master's close day (`full-master-close-1280_02-t15.png`) but not as named. |
| 8 12 s pull-back, Replay, Space/Esc skip | holds | `VariantA.tsx`: `INTRO_DURATION_SEC = 12.0`, quadratic ease, "Replay pull-back", Space/Escape skip. Master: `DEFAULT_PULLBACK_DURATION_SEC = 6` (`track.ts:23`), no "Replay" anywhere in `src/`, `Skip` visible at 5 s (`full-master-open-1280_01-t5.png`, 145 M km). Screenshot shows 288,164 km (the text dump says 383,448 km). Prototype clamps frame time to 0.1 s, so under slow software rendering its clock runs slower than wall time (weak on timing). Ticket 15 `done`, "at most 6 seconds": right. |
| 9 Nearest-to-farthest list, Closer/Farther, Arrow keys | holds in part | `VariantC.tsx` ArrowUp/ArrowDown step the NEO; the list and stepper are in `full-proto-c-1280_01-t5.png`. Master has no ArrowUp/ArrowDown handler anywhere in `src/`. But the cited master NEO-view shot and its text have no "View from a NEO…" select (it exists only in the overview), so "jumping requires the select" is not what the NEO view offers. |
| 10 Passenger-jet time, Next arrival | holds | `types.ts` `PASSENGER_JET_KM_PER_HOUR = 900`; `~254 days by passenger jet` and `Next arrival: (2016 NV) in 13.7 s` are in `full-proto-b-1280_01-t5.png`; 5,478,003 km / 900 km/h is about 254 days. Master shows only `light takes 35 s to reach it` (`full-master-light-1280_01-light-3s.png`). |
| 11 Click a NEO, hazard explained in place | holds in part | Wrong file: the `Selected NEO:` card is in `SceneLoader.tsx` on the prototype branch (line 471), a wrapper over every variant, not `VariantA.tsx`. The scenario (`full-proto-a-neo-1280-log.txt`) pressed the rail's "Inspect closest NEO", not a pill, and the shot is mid-pull-back at 26,758 km, not the overview. Master half holds: the drawer in `full-master-neo-1280_01-neo-view.png`. |

## Table 2: what `master` has that the prototype lacks

| Row | Verdict | Evidence |
|---|---|---|
| M1 One connected track | holds | Files exist (`track.ts`, `SceneCanvas.tsx`, `TrackLayer.tsx`); master loads, pulls back and reaches the overview in one run (`full-master-open-1280_01-t5.png`, `_02-t15.png`); the prototype shows the Proto switcher. (Variant A alone also links opening, overview and a NEO inspect, via its right rail.) Tickets 02, 05 `done`: right. |
| M2 Phone Compressed default, `More`/`Key` | holds in part | Master half shown in `full-master-390_02-t15.png` (compressed, all NEOs in frame, `More`, `Key`). The cited prototype shot is Variant C; the Variant A claim (True Scale, outer NEO clipped) needs `full-proto-a-390_02-t15.png`, which shows it but is not cited. C's stepper over the caption is shown. Tickets 10, 16 `done`: right. |
| M3 NeoPanel and "What is drawn here" | holds in part | The cited master shot (`full-master-neo-1280_01-neo-view.png`) shows the drawer with "What is a NEO? +" and "About Miss distance +"; the "Rock drawn at 43% of its true size" line and the fold are in `full-master-neoview-1280_01-neo-view.png` instead. Prototype side holds (`full-proto-a-neo-1280_01-neo-view.png`, `full-proto-c-1280_01-t5.png`). Tickets 03, 11, 18 `done`: right. |
| M4 Duplicate `Moon · 1 lunar distance` defect | wrong | Not a defect. `SceneLabels.tsx:292-299` builds one visible `aria-hidden` span and one `sr-only` span with the same text, and `innerText` picks up both. `full-master-close-1280_02-t15.png` shows one label. The file named, `MoonOrbitRing.tsx`, is not where it is. Remove this row. |

## Same in both

| Line | Verdict | Evidence |
|---|---|---|
| Opening Earth about 80-85% of height, same shader | not shown | No master opening-frame shot exists (the `00-load` shots are spinners). Ticket 15 line 19: the prototype's silhouette is about 94% by arithmetic (85% was an eye estimate); master was set to 85%. Shader parity was not checked. |
| Elevation 0.16 to 0.96, ring fade 12 to 36 | holds | `VariantA.tsx:424` `lerp(0.16, 0.96)` and `:462` `smoothstep(.., 12, 36)`; master `ringFade.ts` 12 and 36; ticket 15 `done`. |
| Rings 1/10/100 LD with light-time labels | holds in part | Labels in B and master (`full-master-light-1280_01-light-3s.png`). Variant A draws rings with no ring labels (`full-proto-a-1280_02-t15.png`, text has none). B's rings are log-spaced and legend-tagged "drawn", master's are true proportion. |
| Tap in empty space leaves view intact | holds | `full-proto-a-1280_04-drag.png` and `_05-tap-empty.png` are byte-identical; master pair differs only in PNG bytes, same size (not viewed). |
| Spinner about 1.3-1.6 s, NASA/DRAWN badges | holds in part | Spinners are on screen at 1.5 s and 1.6 s in the logs, so duration is not measured; loader wording differs. Badges are in both. |

## The moments

| Moment | Verdict | Evidence |
|---|---|---|
| 1 Slow pull-back, `full-proto-a-1280_01-t5.png` | holds in part | The shot shows a small Earth at 0.75 LD, not a dramatic frame; `full-proto-a-1280_06-replay.png` shows the close Earth (70% of height at 24,106 km). 12 s is confirmed in code. "Depends on #7" inherits row 7's error. |
| 2 Wavefront with ETAs, `full-proto-b-1280_01-t5.png` | holds in part | Shown; glow is weak (one software frame); rests on row 2. |
| 3 Beside a cratered rock, `full-proto-c-1280_01-t5.png` and the close shot | holds in part | Rock, discs, stepper and Earth are there; craters are faint, the Moon body is not visible, and #5 (drag) is not in these shots. |

## Missed by the audit

- B's overview is a drawn log-spaced chart (legend: "Logarithmic ring spacing (labeled)... drawn") with Earth as a lit textured globe and the Moon a sphere in the middle; NEOs are almost invisible dots under label cards (`full-proto-b-1280_01-t5.png`). Master's light run shows Earth as a few pixels (`full-master-light-1280_02-light-9s.png`). A visitor sees this at once; no row says it.
- Rock framing at the NEO view: the prototype's rock fills about half the frame; master's is a small rock at top centre above a wide caption card (`full-master-neoview-1280_01-neo-view.png`; 16% of true size on the phone). Row 3 compares detail only.
- Master's expanded caption at 1280 is clipped: "the full Moon does from your backyard" runs under the button row (`full-master-neoview-1280_02-fold-open.png`).
- Variant A's overview pills overlap each other (see row 7); the audit calls it clean.
- Overview framing differs: A is at 291 M km with the NEOs bunched near Earth inside three rings; master is at 197 M km with the NEOs spread and one 100 LD ring.
- Phone: C hides Earth and Moon behind the stepper.

## Not checked, and why

- Phone shots for the prototype B and C beyond the ones named; the audit does not rely on them.
- Earth shader parity between the two builds (needs a master opening frame that does not exist).
- Any claim about smoothness or glow beyond marking it weak; one frame cannot show it.
- `master` `Back to Earth` on the phone (the audit's own run note says it timed out).
- Whether ticket 17's branch changes any master description; the brief says to leave that.
- The "Open questions" and "Run record" sections: not rows.
