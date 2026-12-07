# 16: A compact readout, stops at the side, plain words

Parent spec: [../spec.md](../spec.md) (Slice 3's readout, Slice 9's track and readout, Slice 10 rules 1 to 3 and 6; `docs/VISION.md` principles 1, 3 and 6). Source: [`docs/agents/wiki/prototype-gap-list-2026-12-06.md`](../../../agents/wiki/prototype-gap-list-2026-12-06.md), "In the prototype and in no ticket" items 4 and 5, and "Worse for a kid or layman".

## What to build

The user's words, 2026-12-06, about 20:30 EST, looking at the dev build of `master`: "not all tickets have landed of course but i consider this a small regression when compared for our prototypes". Asked at 20:36 EST about the four tickets proposed from the gap list, about 20:39 EST: "yes write all four on opus builders". This is the third of the four.

The audience is a kid or a layman who reads the panels without help: the picture must not be covered, and every word on the panels must say what it means. "Farther out than Today" reads as a place; "light takes 0.13 s to reach it" never says what "it" is; the big distance has no heading saying whose distance it is.

**What is true now** (`master` at `85e30c7`; the user's screenshot of 2026-12-06 shows the overlap).

- `SceneHud.tsx` stacks `NeoViewHud`, `RulerHud`, `DistanceModeControl` and `TrackReadout` in one column at bottom center (`bottom-[7.75rem]`, `sm:bottom-24`); `SceneLegend.tsx` sits under it at bottom center (`max-w-4xl`, three lines since ticket 09 added the trails line). They overlap, and they cover the lower part of Earth at the opening (ticket 05's own note: about 10 px on desktop; on a phone the two took the lower 40% of the screen; the gap list says about a third).
- `TrackReadout.tsx`: a caption, then "<stop> · 17,520 km from Earth, 0.05 lunar distances · light takes 0.06 s to reach it" (`lightTravelTimeLine` from `copy.ts`, written for a NEO, where "it" is the NEO), the slider with a tick per stop, and the stop buttons "Earth", "Moon", "Nearest", "Today" (the names `createCameraTrack` gives in `track.ts`). Its heading, "Camera distance from Earth", is for screen readers only.
- No "Closest today" line exists before the visitor taps something.

**What the prototype did** (`git show prototype-scale:src/components/Scene/prototype-scale/VariantA.tsx`, the two `aside`s at the end; never check the branch out in the shared checkout): a readout top left under the title (`w-64`, 16 rem; `top-24 sm:top-28`) with a visible heading "Distance from Earth", the kilometers large, "LD · Light: …" under it, one line naming the stretch, Skip or Replay, and "Closest today: <name> (0.3 LD · 0.38 s light)" as a link that opens its panel; on the right edge, vertically centered, the stops as a column of buttons with a thin progress bar (hidden on phones). The center of the screen, where Earth is, held nothing.

**What to build.**

- **Desktop**: the readout compact, top left under the title card (about 16 rem wide); the stops as a column of buttons on the right edge, vertically centered, with the track position shown beside them (the slider may move there as a vertical range input if it stays a labeled, keyboard-operable slider with its value text, or stay in the readout); the legend compact in a bottom corner. Nothing at bottom center. A centered Earth leaves the corners free: at the opening (Earth's silhouette about 85% of the height once ticket 15 lands) no panel may touch Earth's disc.
- **Every HUD part placed**: 06's ruler controls, 07's NEO view pill, 10's distance control, Skip, and the NEO panel when open; no two overlap at any stop. If scene-rebuild 14's time bar or 19's tour controls have landed, place them too (they are not blockers).
- **Phone (390 by 844)**: everything except the title card takes less than about a quarter of the screen height (211 px) at the Today stop, measured, and nothing touches Earth's disc at the opening (about 81% of the width once ticket 15 lands). The stops become a row of short buttons; the readout one or two lines. The legend folds on a phone only (the user's answer below): the first line stays on screen ("Distances in true proportion; markers drawn larger than true size") followed by a "Key" button, a real button with `aria-expanded`, and a tap shows the remaining lines (the trails line and the two ring meanings) and a second tap hides them; folded by default; the fold's collapsed height counts in the 211 px. Desktop shows the whole legend, with no Key button.
- **Plain words** (new strings in `copy.opening.ts`; `track.ts`'s internal stop names stay): stop display names by stop kind, "Earth", "Moon's orbit", "Closest NEO", "All of today's NEOs", used wherever a stop's name is shown or spoken (the buttons, the readout, the slider's value text, the caption fallback in `opening.ts`); the in-between labels follow ("Between Earth and the Moon's orbit", ticket 12's "Close to Earth", "Farther out than all of today's NEOs"). A visible heading on the distance: "Distance from Earth to your view". The light line says what light crosses: "Light from Earth takes 0.06 s to reach your view" (the panel and the list keep `lightTravelTimeLine`, which is right for a NEO). Do not redo what ticket 12 fixed: read it as landed and build on it.
- **"Closest today"**, from the first frame (the opening included): "Closest today: <name>, 0.3 lunar distances", a button in the readout that opens that NEO's panel. The name and distance are the Scene state's `closestNeo`; pass the select handler down from `SceneLoader.tsx`.
- **Skip** stays visible while the pull-back runs, in the compact readout.

- Decided without the user: (2026-12-06, at cutting) the four display names, the heading and the light line above. Alternatives if the user prefers: "Moon" for "Moon's orbit", "Nearest NEO" for "Closest NEO", "Everything today" for "All of today's NEOs", "How far your view is from Earth" for the heading, "Light from Earth needs 0.06 s to get this far" for the light line.
- Answered (user, 2026-12-06, about 20:56 EST): "yes to 16 phone only, keep neon paused". Yes: on a phone only, the key folds into a "Key" button with only its first line showing; desktop keeps the whole key. The "drawn" note stays on screen and the trails line and the two ring meanings are one tap away (the fold's details are in the Phone bullet above and the acceptance checks below). The original question: On a phone, may the key at the bottom of the screen (the lines saying distances are true and markers and trails are drawn larger) fold into a small "Key" button, with only its first line showing, so the picture keeps most of the screen? For example, the bottom would read "Distances in true proportion; markers drawn larger than true size · Key", and a tap on Key shows the trails line and the two ring meanings. Desktop keeps the whole key. Recommended: yes, phone only; the "drawn" note stays on screen and the rest is one tap away. (`SceneLegend.tsx`)

**Blocked by:** 06, 07, 10, 12, 13. (06, 07 and 10 fill the HUD slots this ticket lays out, and 10 owns `SceneLegend.tsx`'s wording; 12 changes the readout's labels and `copy.opening.ts`; 13 owns `opening.ts`, whose caption fallback shows stop names.)

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser at desktop and phone sizes and a person's eye.

**Removes:** The bottom-center HUD column and the legend over Earth; "Nearest" and "Today" as visible stop names; "to reach it" on the readout.

**Size:** M.

**Status:** ready-for-agent

Builder: the Assignment's `claude` `opus` builder row, at the user's word (wiki/opus-builders-for-larger-tickets.md).

Files you own: `SceneHud.tsx` (layout and the closest-today wiring), `TrackReadout.tsx`, `SceneLegend.tsx` and its test (placement and the phone fold only; the lines' wording stays as 09 and 10 left it), `src/lib/scene/readout.ts` and `readout.test.ts`, `copy.opening.ts` and its test, `opening.ts` and its test (stop display names in the caption fallback only), `SceneLoader.tsx` (the handler passed to the HUD and the overlay offsets only), and the outer container classes (position only) of `RulerHud.tsx`, `NeoViewHud.tsx` and `DistanceModeControl.tsx`. Do not edit `track.ts`, `TrackLayer.tsx` (ticket 15's), `EarthPip.tsx`, `SceneCanvas.tsx` or `copy.ts` (ticket 14's part), `NeoPanel.tsx`, or anything inside the canvas.

- [ ] Tests first, seen failing: `readout.test.ts` shows "Closest NEO" and "All of today's NEOs" and never "Nearest" or "Today" alone as a stop's visible name, the in-between labels, and the slider's value text with the display names; `copy.opening.test.ts`: the light line contains "light from Earth" and not "reach it", the heading, the closest-today line, calm and American spelling; a component test that the readout has a visible heading and that the closest-today button calls the handler with the closest NEO.
- [ ] Runtime check, screenshots on both fixture days at 1280 by 800 and 390 by 844: the opening frame (the panels' boxes measured against a centered disc of 85% of the shorter side on desktop and 81% on the phone, and against Earth's actual disc if ticket 15 has landed: no overlap), the Today stop (no two HUD parts overlap: readout, stops, legend, distance control, ruler controls, the panel when open), a NEO view (07's pill clear of the readout). On the phone, the HUD's height at Today measured and at most about 211 px. The builder says what was not seen.
- [ ] Legend fold: a component test that at phone width the legend shows its first line and a "Key" button, that activating the button shows the other lines and sets `aria-expanded` true, and that at desktop width all lines show and there is no Key button. The phone screenshots show the folded legend (and the opened one once).
- [ ] Keyboard: Tab reaches the readout's controls, the slider (labeled, with value text) and each stop button; Skip still works during the pull-back; how you checked.
- [ ] `./wf check` passes.

## Comments

- 2026-12-06 (20:47 EST): cut by a subagent of the chief of staff from the gap list and the user's words above, after reading `VariantA.tsx` on `prototype-scale`, `SceneHud.tsx`, `TrackReadout.tsx`, `SceneLegend.tsx`, `SceneLoader.tsx`, `readout.ts`, `copy.opening.ts` and tickets 05, 06, 07, 10, 12 and 13. The brief named blockers 10 and 12; 06, 07 and 13 are added for the reasons on the Blocked-by line. "Closest today" is here rather than in ticket 14 because it lived in the prototype's readout. The glossary avoids "rail" (`GLOSSARY.md`, **Track**), so the prototype's right-hand "scale rail" is called the stops column here. The ticket waits at `needs-info` only for the phone legend; everything else can be built as written.
- 2026-12-06 (20:56 EST): the user answered the phone-legend question, "yes to 16 phone only, keep neon paused". Recorded above; the fold is written into the Phone bullet and a new acceptance check; Status set to `ready-for-agent`. Blocked by and scope unchanged.
