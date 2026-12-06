Status: needs-info

# The connected system: one true-proportion Scene, three moments, one camera track

DRAFT, written 2026-12-06 by a spec writer for the chief of staff, from the user's direction of the same day (`docs/agents/wiki/scale-and-wow-factor.md`), `docs/VISION.md` (principle 2 as reworded that day), the scene-rebuild spec and its held additions (`docs/plans/scene-rebuild/spec.md`, `amped.md`), the Scene code as it is on this branch's base (`src/components/Scene/`, `src/lib/scene/values.ts`), and the throwaway prototype branch `prototype-scale` at `e85443b` (`src/components/Scene/prototype-scale/`). Domain terms are `GLOSSARY.md`'s: **NEO**, **Today's NEOs**, **Scene**, **Close approach**, **Miss distance**, **Potentially hazardous**; new terms this spec introduces are listed at the end of "Implementation Decisions" for `domain-modeling`.

`needs-info` because the user has not yet given a verdict on the running prototype. Read the spec with two markers in mind:

- **[firm]**: does not depend on the verdict. True-proportion values and depth handling, the compressed layout as a named mode, one camera track with a readout, scroll and keys, the text equivalents, the accessibility floor.
- **[pending verdict]**: depends on which moments the user finds work. Each such part says what it assumes and what to cut if the verdict goes the other way.

Two companion files: [overtakes.md](overtakes.md) (what this does to scene-rebuild tickets 12, 13, 14, 17, 19, 20, 22, with the exact edits proposed) and [split.md](split.md) (the proposed tickets, their lanes and file ownership). Nothing here edits a ticket, `QUEUE.md` or `docs/VISION.md`.

## Proposed tickets

Tickets 01 to 03 are cut (wave 1, 2026-12-06: the parts the spec marks firm, with no shared files). Each carries an `Open question (user):` line for a spec default the user has not confirmed, so the plan check holds them at `needs-info`; the Coordinator builds them on the stated defaults anyway (the user's judgment call, 2026-12-06), and a later answer changes a named constant. The rest are not cut; the user reads this spec first. Detail, files and lanes are in [split.md](split.md).

| # | Ticket | Blocked by | Status |
|---|---|---|---|
| 01 | [Space module (pure)](issues/01-space-module.md) | - | needs-info |
| 02 | [Track module (pure)](issues/02-track-module.md) | - | needs-info |
| 03 | [Words](issues/03-words.md) | - | needs-info |

Proposed, not cut:

| Proposed | What | Blocked by | Waits on the user's verdict |
|---|---|---|---|
| P01 (cut as 01) | Space module (pure): true-proportion layout, compressed layout, blend, apparent size, light travel time | - | no |
| P02 (cut as 02) | Track module (pure): stops, pose along the track, easing, playback rate | - | choreography only |
| P03 (cut as 03) | Words: glossary, terms content, legend wording | - | no |
| P04 | The Scene in true proportion: depth handling, floating origin, pixel floor, camera-attached sky | P01 | no |
| P05 | One camera track in the Scene: readout, scroll, pinch and keys, stops, the opening pull-back | P02, P04 | opening |
| P06 | The light ruler: travel at a labeled rate, clock, arrival markers | P05 | yes |
| P07 | The view from a NEO: stand beside one, look home, step between NEOs | P05 | yes |
| P08 | Art: Earth, atmosphere, star backdrop, desktop bloom | P04 | bloom only |
| P09 | Art: rocky NEO shapes (held addition 12) | P04 | yes |
| P10 | The compressed view as a named mode: control, phone default, Earth's size | P01, P05, scene-rebuild 12 | phone default |
| P11 | Text equivalents: light travel time and apparent size in the list, the panel and the fallback | P01 | no |

Numbers 01 to 11 below and in the companion files are these proposals' numbers once cut (P05 becomes ticket 05).

## Problem Statement

The Scene tells a visitor how many NEOs pass today and in what order, but not how far away they are. It paints them as if they were "apartment neighbors" (the user, 2026-12-06): Earth has radius 1, the Moon's orbit sits at 6 (true: about 60.3 Earth radii), and the farthest NEO is held at 18 however far it really is. A NEO at 100 lunar distances is truly about 6,000 Earth radii away (`src/lib/scene/values.ts`). The user's words: the app "fails to express the sheer grandeur and really unfathomable distances that is the truth of space", and "true proportions are something i love about learning about space and should be expressed."

Three further things follow from the same fact:

- "Earth is too small" and "everything is too close" pull opposite ways in one still frame. Earth's size in the default view was reported three times and is ticket 22; it cannot be fixed by compressing harder without making "everything is too close" worse.
- The queued tickets aimed at this (13 ride-along, 19 tour, 20 true-scale toggle, 22 Earth's size) each answer one piece on top of the compressed curve. The user does not want three variants or a toggle: "the app should push to incorporate all three things not as variants but as a connect system of seamless transitions".
- The user's constraint: not hindering the experience of using the app "is a fine line" (2026-12-06). A long cinematic that blocks a visitor from seeing today's NEOs would fail it.

## Solution

The Scene becomes one continuous space drawn in true proportion, and the visitor moves through it on one camera track. [firm]

Three moments live on that track, not as separate screens:

1. **The pull-back** (Prototype variant A): the camera leaves a large Earth and travels outward. Earth shrinks, the Moon's orbit passes, Today's NEOs appear at their true distances. [pending verdict]
2. **The light ruler** (variant B): the same travel, done at a labeled rate with a clock that says how long light takes to cross it, 1.28 seconds per lunar distance, with each NEO marked by the moment light would reach it. The ruler is a playback mode of the pull-back, not a second chart. [pending verdict]
3. **The view from a NEO** (variant C): the track ends beside one NEO, looking home. Earth and the Moon sit in the sky at their true apparent size and separation; the visitor steps from NEO to NEO. [pending verdict]

Compressed distances stay, as a named mode used only at chosen moments. The first named use is the phone, where the overview of Today's NEOs would otherwise be a screen of black with Earth a fraction of a pixel. The compressed view is always labeled as compressed. [firm for the mode; the phone default is pending verdict]

The accessible list, the no-WebGL fallback and reduced motion from tickets 09 and 12 are kept and extended: every number the Scene teaches by motion (light travel time, Earth's apparent size) is also a line of text. [firm]

### What the experience is, honestly

True proportion cannot show Earth and a distant NEO in one readable frame. At 1 lunar distance Earth is 1.9 degrees across as seen from a NEO; at 10 it is 0.19; at 100 it is 0.019, about 1/27 of the full Moon. At a 45 degree vertical field of view on an 800 pixel high screen that is about 34, 3.4 and 0.34 pixels (arithmetic from Earth's 12,742 km diameter and 384,400 km per lunar distance; the pixel counts are this spec's). The two days the user's prototype report distinguishes:

| | Close-pass day (nearest 0.3 LD, farthest about 8 LD) | Far day (every NEO beyond 100 LD) |
|---|---|---|
| Opening frame | Earth large, Moon's orbit off-screen. Same on both days. | Same. |
| Pull-back | A few seconds; Moon's orbit crosses the view; NEOs come into view inside and just outside it. | Same start; after the Moon's orbit nothing but empty space for most of the travel, then the NEOs. That emptiness is the point and is labeled, with the readout counting kilometers and light time. |
| Today stop (everything in frame) | The Moon's orbit is a ring about 40 px in radius; Earth is a 1 to 2 px dot. Readable only because NEOs are few and near. | 1 lunar distance is about 3 px; Moon's orbit is a barely visible ring; Earth is under a pixel and is marked by a locator pip, labeled "Earth, smaller than a pixel at this scale". |
| Light ruler at 1x | Reaches the farthest NEO in about 10 s. | About 2 min 8 s to 100 LD, longer for the farthest; the prototype added a 20x control because 2 minutes is too long to watch. |
| View from the nearest NEO | Earth about 34 px to 3 px across: a small disc, the Moon beside it. | Earth is a point of light; the page says so, in words, and gives the angle. |
| Phone | Compressed view at the Today stop (Earth readable). | Same; labeled compressed. |

The far day's views are less pretty and more true. The spec's answer is to make the emptiness itself the experience (the readout, the clock, the captions) and to keep the opening frame, which is on Earth, as the place the page begins. The first frame is where the user's "Earth looks small" complaint is answered: Earth is large there. It is not large in the Today stop, and no true-proportion frame can make it so (ticket 22's "Earth at least 15% of the shorter side with every NEO in frame" is impossible in true proportion: at 15% of 800 px Earth's radius is 60 px, which would put the Moon's orbit 3,600 px out). It remains achievable in the compressed view; see Slice 8.

## User Stories

The visitor, on any device:

1. As a visitor, I want the page to open on a large, lit Earth, so that I know at once what the Scene is about and how big Earth is.
2. As a visitor, I want the camera to pull back from Earth on its own the first time, so that I feel the distances being crossed and arrive at today's NEOs without doing anything.
3. As a visitor, I want any touch, key or scroll to stop that pull-back and hand me control, so that I am never held up.
4. As a visitor, I want to scroll, pinch or press keys to move along one track between Earth, the Moon's orbit, the nearest NEO and all of Today's NEOs, so that the whole Scene is one space I travel through.
5. As a visitor, I want a readout of how far the camera is from Earth in kilometers and lunar distances, and how long light takes to cross it, so that the distance is a number as well as a picture.
6. As a visitor, I want distances drawn in true proportion by default on desktop, so that I see how far apart things really are.
7. As a visitor, I want to see the Moon's orbit as a ring at its true size around a true-size Earth, so that I get the real ratio (the Moon's orbit is about 60 Earth radii out).
8. As a visitor, I want empty stretches of the track to be labeled and to pass quickly, so that distance is felt without being tedious.
9. As a visitor, I want each NEO visible and tappable at any camera position even though it is far smaller than a pixel in true proportion, so that nothing I came to see is lost.
10. As a visitor, I want the page to tell me when a NEO's marker is drawn larger than it truly is, so that I never mistake a marker for the object's size.
11. As a visitor, I want to run the pull-back at light speed, with a clock, so that I feel how long light takes to reach each NEO.
12. As a visitor, I want faster rates labeled with their multiple ("20x light speed"), so that a faster preview never poses as real time.
13. As a visitor, I want each NEO marked with the moment light from Earth would reach it, so that the distance has a time.
14. As a visitor, I want to stand beside any NEO and look back at Earth and the Moon at their true apparent size, so that I feel how far from home it is.
15. As a visitor, I want a sentence for that view in words ("From here Earth looks about a tenth as wide as the full Moon does from your backyard"), so that the angle means something.
16. As a visitor, I want to step from one NEO's view to the next, nearest to farthest, so that I can compare viewpoints.
17. As a visitor, I want to go back to Earth in one action from anywhere, so that I am never lost in empty space.
18. As a visitor on a phone, I want the overview of Today's NEOs to keep Earth large with the distances compressed and labeled, so that the small screen shows something readable.
19. As a visitor on a phone, I want the same track, the same stops and the view from a NEO as on desktop, so that I lose none of the moments.
20. As a visitor on desktop, I want to switch between true and compressed distances at the overview, so that I can see why compression exists.
21. As a visitor, I want the compressed view to say it is compressed, wherever it appears, so that I never mistake it for a map.
22. As a visitor with reduced motion set, I want no automatic travel, pulse or spin, and cuts instead of glides between stops, so that I am not made uncomfortable.
23. As a visitor with reduced motion set, I want the page to open on the Today stop, still, so that I see today's NEOs without any motion.
24. As a visitor using a keyboard or screen reader, I want the track as a labeled slider with named stops, and the same numbers (including light travel time and apparent size) in the accessible list, so that none of this lives only in a picture.
25. As a visitor with no WebGL, I want the same list with those numbers and a plain sentence on why there is no picture, so that I still learn how far each NEO is.
26. As a visitor on a far day, I want a plain statement of how far the nearest NEO is in kilometers, lunar distances and light time, so that the day's scale reaches me even when the picture is mostly empty.
27. As a visitor, I want the terms "lunar distance" and "light travel time" explained where they appear, with a link to NASA, so that I learn what they mean.
28. As a visitor, I want the same Scene for the same day on every visit and device of the same tier, so that "look at the one on the left" still works.

The author, on GitHub:

29. As the author, I want the true-proportion mapping, the compressed mapping and the camera track as pure, tested modules, so that the part that decides what is true is testable without a GPU.
30. As the author, I want the compressed layout kept as a named, tested mode and not deleted, so that the phone's use of it is a decision in the code and not a leftover.
31. As the author, I want the work split so that several builders can work at once without editing the same files, so that it can be built quickly on the main PC.
32. As the author, I want the vision, glossary, legend and README to say the same thing as the Scene (true by default, compressed where labeled), so that a reader is not misled by stale words.

## Implementation Decisions

No file paths are given for new code, because they will move; they are proposed in [split.md](split.md). Existing code is cited by name against this branch's base. A decision is the user's only where it says so; everything else is a spec default for the user to override.

### Slice 1: True-proportion values and units [firm]

- **The Scene's unit is one Earth radius** (6,371 km). Earth's radius is 1. The Moon's mean distance is 384,400 km, which is 60.336 Earth radii (the prototype's constant), and one lunar distance is that. The Moon's own radius is 1,737.4 km, 0.2727 Earth radii. A NEO's drawn position distance is its Miss distance in lunar distances times 60.336; no other curve applies in true proportion. Lunar distance comes from NASA's own field, with kilometers as the cross-check (existing spec, Assumption 2).
- **NEO true radius** is half the midpoint of its estimated diameter, in meters, divided by 6,371,000. A 20 m NEO is about 1.6 millionths of an Earth radius; a 300 m NEO about 24 millionths. No camera position sees that as more than a point until it is within a few NEO-diameters of it. This is the reason for the pixel floor below.
- **Pure space module** (new; the first seam; no `three` import). In: the normalized NEOs and a layout mode. Out, per NEO: position distance in Earth radii, true radius, true Earth apparent angular diameter as seen from it, light travel time in seconds, plus the invented direction as today. Also exposes the constants (Earth radius km, lunar distance km, speed of light 299,792.458 km/s, light seconds per lunar distance about 1.2822) once, and helpers: apparent angular size of a sphere at a distance (`2·atan(radius/distance)`), light travel time of a distance, and the pixel floor (next bullet).
- **Pixel floor** (drawn, and labeled as such): any NEO whose true size on screen would be below a floor (spec default 4 CSS pixels across) is drawn as a marker at the floor. The marker's size is monotonic in the NEO's diameter between the floor and a cap (spec default 10 px), so relative sizes still read, and the marker is tagged `drawn`. When the camera is near enough that the true mesh exceeds the marker, the true mesh takes over with no jump (the marker's size is the max of the floor size and the true projected size, which is continuous). A marker is also the NEO's pick target with a hit area of at least 24 CSS pixels (existing code's `NEO_MIN_PICK_RADIUS` is a world-space radius and does not survive the change). The Potentially hazardous halo is a screen-space ring around the marker (same gold, same rule, no pulsing), not a world-space ring.
- **Distances are not curve-fitted anywhere in true proportion.** The existing compressed curve (`mapDistance` in `values.ts`) moves into the space module as the compressed layout, untouched in behavior, and keeps its tests (monotonic, 1 LD on the ring, inside inside, outside outside).
- **The invented values stay invented**: shape, spin, glow, approach direction, all from a stable hash of the NEO id as today (`deriveInventedValues`). Direction keeps its role (which side of Earth a NEO sits on at the Close approach); distance no longer varies by layout, only radius.
- **Relative speed** stays NASA's value. In true proportion a NEO moves slowly relative to the distances: 10 km/s is 864,000 km a day, 2.25 lunar distances. That is true, and visible as a slow drift at the Today stop of a far day (a few pixels); it is not made faster. Ticket 14's path math therefore becomes closer to true (direction invented, speed real); see [overtakes.md](overtakes.md). The existing `speed` value (rad/s decoration) stays for the compressed layout only.

### Slice 2: Depth handling and numeric safety [firm that it is needed; the technique is pending the builder's check]

The frame spans from objects about 1e-6 Earth radii across to a farthest NEO about 1e4 radii away: a ratio of 1e10 or more. A normal depth buffer cannot hold it.

- **Logarithmic depth buffer** is the prototype's technique (variants A and C set `logarithmicDepthBuffer`, near 0.05, far 1,000,000, and keep a sky layer far outside). It is the spec default. Costs, none yet measured here: it writes depth per fragment and disables early depth rejection; every custom `ShaderMaterial` must include three's log-depth shader chunks or it will z-fight or hide behind objects (the prototype's custom Earth shaders as read do not include them: unverified whether that mattered in its screenshots). The builder must verify on a phone-width emulation that frame rate holds; if not, fall back to **adaptive near and far per stop** (each stop has a depth ratio of 1e5 or less, which a standard buffer can hold, and the camera updates near and far as it travels), or to a reverse-Z depth buffer if the installed `three` supports it (unverified for the installed 0.167.1; the builder checks).
- **Floating origin.** `three` builds each object's view matrix in double precision on the CPU and uploads single-precision numbers, so object placement is mostly safe, but any shader that reads the world-space camera position or world position (the prototype's Earth shaders do, for the day and night edge and the rim) loses precision when the camera is thousands of radii from the origin and the thing being shaded is a millionth of one. The spec default is to re-center: the scene group is offset by minus the camera's focus point each frame, computed in double precision in JavaScript, so everything near the camera is near the origin. The builder confirms by looking for jitter on a NEO's mesh at the view-from-a-NEO stop of a far day; if there is none without the re-center, the re-center is dropped.
- **The sky** (stars, and later the daily sky tint) is attached to the camera and drawn with depth testing off, so its radius is independent of the far plane. The existing starfield (`STAR_MIN_RADIUS` 95 to `STAR_MAX_RADIUS` 175) would otherwise sit inside the Moon's orbit.
- **Lines, not tubes.** The Moon's orbit and any distance rings are screen-space-width lines, not tubes (the existing ring's tube radius 0.032 would be 530 km thick at true scale and invisible from far away).
- The camera field of view stays 45 degrees (existing `CAMERA_FOV`) unless the art pass changes it.

### Slice 3: The camera track [firm for the mechanism; the stops' choreography is pending verdict]

One scalar, **track position**, is how far the camera has traveled; it maps to the camera's distance from Earth by a logarithm (the prototype's mapping, `exp(logMin + (logMax − logMin)·u)`, from 2.75 Earth radii out to about 2.5 times the farthest NEO, never less than 3.8 times the Moon's orbit) so that each doubling takes the same time or the same scroll, and the Moon's orbit and a NEO at 100 lunar distances are both reachable in a few seconds or a few scroll flicks.

- **Stops** are named positions along the track, each with a caption and a pose: **Earth** (about 3 Earth radii, the opening frame), **Moon** (the Moon's orbit fills the view), **Nearest** (Earth and the nearest NEO both in frame; merged into Moon or Today when within a factor of 1.5 of them), **Today** (every NEO in frame), and one **NEO view** per NEO (Slice 5). The stops are the same on both days; their camera distances are computed from the day, so the track adapts.
- **Pure track module** (the second seam): given the stops and a track position, returns the camera pose (position, look-at, near, far); given a stop and a direction, returns the next stop; given a playback rate, advances. Tested without a GPU (Testing Decisions).
- **Moving along it**: mouse wheel and trackpad scroll over the Scene, two-finger pinch and the drag of the readout slider all move the track position; Space plays or pauses the automatic travel; the stops are reachable by tapping them in the readout; `[` and `]` step to the previous or next stop (the bindings are spec defaults; held addition 9 proposed the same keys for stepping NEOs, to be reconciled when the held additions are picked); `Esc` goes back toward the Today stop (from a NEO view, back to Today; from Today, to Earth). Orbit by drag (today's `OrbitControls`) remains: dragging rotates the camera around its current focus and does not move along the track. A key or tap that cannot move (already at an end) does nothing and says nothing.
- **Readout** (always visible, small, a text element and not only canvas): how far the camera is from Earth in kilometers and lunar distances, and light travel time for that distance; the current stop's name; a slider that is the track, with stop ticks. In the compressed layout the readout shows the compressed view's ring labels instead and never a camera distance (a distance read off a compressed picture would be invented), with the word "compressed" beside it.
- **Reduced motion**: nothing travels on its own; the page opens on the Today stop; moves between stops are cuts; the slider moves the track position only by the visitor's input (a user-driven scroll along the track is allowed: it is the visitor moving, and not the page).
- **Seamlessness**: every change of stop is a continuous move of the camera along the track and (for NEO views) off it; there is no scene switch, no fade-through-black, no second canvas. The same space, lights and sky persist throughout (the prototype's variants were three canvases with three starfields).

### Slice 4: The opening pull-back [pending verdict]

- The first visit of a session opens on the Earth stop with Earth large (spec default: Earth about 40% of the shorter side, so a clear subject on a 1280 by 800 screen and on a phone; this is the answer to "Earth looks small" for the opening frame, and is a spec default for the user to change) and the camera eases outward to the **Today** stop. The pull-back takes at most 6 seconds (the prototype's was 12, which is longer than the vision's "sees in ten seconds" allows once the page has loaded). It is skippable by any input (touch, key, wheel), with a visible Skip. It plays once per session; a reload within the session opens on the Today stop.
- Captions along the pull-back are one calm line each, true numbers tagged `NASA`, derived ones noted ("worked from NASA's Miss distance"): "Earth, 12,742 km across", "The Moon's orbit: 384,400 km, 1 lunar distance", "Today's NEOs: closest <name> at <n> lunar distances". Never "danger" or similar.
- **If the verdict is that the pull-back does not work as an opening**, the fallback is to open on the Today stop, still, with the Earth stop reachable in one tap, and everything else here stands.

### Slice 5: The view from a NEO [pending verdict]

- Selecting "View from here" in a NEO's panel (replacing the "Ride along" button of ticket 13) moves the camera off the track to a stand-off point beside that NEO, looking toward Earth. The camera's distance from the NEO is a drawn choice (a few NEO radii, spec default 4); the NEO is drawn at its true radius times a viewing scale chosen only so that it fills about a third of the frame, tagged `drawn` ("The rock is drawn larger than life to be seen; Earth and the Moon are at their true apparent size").
- **Earth and the Moon appear at true angular size and true separation** from that Miss distance (the prototype's variant C did this). Where Earth is below about 2 pixels, it is drawn as a 1 to 3 px point of light with a reticle and the label "Earth", and the caption says so; the number is in the readout.
- A one-sentence caption in the prototype's pattern, with a ratio to the full Moon seen from Earth (0.52 degrees, as the prototype uses): "From here Earth is 38 million km away (100 lunar distances) and looks about 1/27th as wide as the full Moon does from your backyard." Numbers tagged `NASA` (the Miss distance) or derived (the apparent size, "worked from"), the viewing scale `drawn`.
- **Step** between NEO views, nearest to farthest, with on-screen buttons and the keys of Slice 3; the camera moves continuously between them (through the Today stop's pose if far apart, direct if within a factor of 10 of each other: builder's choice, tested for no jump). The view shows a compact pill: Miss distance and speed tagged `NASA`, the line "View, shape and spin: `drawn`", and "Back to Earth" (ticket 13's pill content, kept).
- Potentially hazardous NEOs get the same view as any other, with the gold halo only on the marker and the existing in-place explanation in the panel. No red, no pulsing (principle 4).
- Reduced motion: cuts; no spin.
- **If the verdict is that this moment does not work**, ticket 13 stands as filed on the compressed layout's vantage point (see overtakes.md) and the track ends at the Today stop.

### Slice 6: The light ruler [pending verdict]

- The ruler is the track traveled at a labeled rate with a clock, not a separate chart. The prototype's B drew a logarithmic ring chart (1 lunar distance at 4.6 units, 10 at 9.2, 100 at 13.8), which is compression: the spec folds its good ideas (the clock, the light-time label per NEO, the ring labels, the "next arrival" line, the passenger-jet comparison) into the true-proportion track and drops its chart.
- **Rates**: 1x is light speed: the camera passes 1 lunar distance every 1.28 seconds (so 100 lunar distances take 2 min 8 s). Faster presets are labeled with their multiple ("20x light speed": the prototype's preset; the others are the builder's choice, with one at the rate that crosses the day in about 6 seconds). The clock always shows the multiple and the light time the visitor has "traveled".
- **Arrival markers**: each NEO shows its light travel time (Miss distance in kilometers divided by 299,792.458 km/s, in seconds or minutes) beside its marker, and lights quietly (calm, never pulsing or alarm-colored) when the traveling camera or the pulse reaches it.
- **A light pulse** (a thin expanding ring at the camera's travel distance, a faint line not a flash) is drawn at the rate while the ruler runs; under reduced motion no pulse runs and the ring labels and light times are simply shown.
- **Human-scale comparison** per NEO (the prototype's "about N hours by passenger jet"): kept as an option line in the panel and the list, computed at 900 km/h as the prototype did; the builder may drop it if the panel is crowded.
- If the verdict is that 1x is not wanted, the ruler is only the clock and the arrival markers on the normal pull-back, and "20x" and the like are the only rates.

### Slice 7: The art pass [firm that the Scene needs it; each part waits on the user's yes]

The user's complaint includes "the artistic and storytelling parts of the neos are not there yet". Items already held in `docs/plans/scene-rebuild/amped.md` need the user's pick (they were held "for a second round once the Scene exists", and no user pick is recorded); this spec marks them so.

- Earth: atmosphere, day and night edge (the prototype's lit Earth shaders are the reference), kept consistent with the daily sky palette of ticket 17. [firm; no held addition needed beyond ticket 17]
- Star backdrop: richer and camera-attached (Slice 2). [firm]
- Selective bloom and glow on desktop, never on phones (held addition 13). [pending the user's yes]
- Rocky NEO shapes seeded from the id (held addition 12; the prototype's `HeroAsteroid` is the reference), used for the near view; trails are not part of this spec's recommendation (true-proportion motion is too slow for a trail to read). [rocky shapes pending the user's yes]
- Every drawn item keeps the `drawn` tag in the panel and legend. Art never changes a data-driven value (principle 2).

### Slice 8: The compressed view as a named mode [firm for the mode; the phone default pending verdict]

- **Compression is a layout parameter**, 0 (true) to 1 (compressed), applied only at the overview stops (Moon, Nearest, Today). Earth and NEO views are always true, on every tier, because Earth's apparent size from a NEO would be a lie otherwise.
- The compressed layout is today's: Earth 1, Moon's orbit 6, farthest NEO at most 18, sizes and speeds relative (the existing mapping, kept and renamed).
- **The phone tier's overview stops use the compressed layout by default** (the user's example; recommended in the open questions). The legend wording changes by mode: "Distances compressed" on the compressed view; "Distances in true proportion; markers drawn larger than true size" on the true one (the exact words are ticket 03's, in American spelling).
- **A "Distances: true / compressed" control** is available on every tier at the overview (replacing ticket 20's "See true scale" toggle, with the default reversed on desktop). Switching animates the parameter (instant under reduced motion).
- **Earth's size in the compressed view**: ticket 22's target (Earth at least 15% of the shorter side with every NEO and the Moon's orbit in frame, 1280 by 800 and 390 by 844) moves here. The current compressed curve cannot reach it (Earth is about 6% on desktop today); the compressed layout's farthest radius and fit margin may be tightened for the purpose, and that is tested (the projection test of ticket 22 is reused). The 15% number is the chief of staff's proposal to the user and not yet answered (open question 4).
- Compression never touches the order of NEOs by Miss distance (monotonic), never the Potentially hazardous flag and never any number in the panel.

### Slice 9: Accessibility and text equivalents [firm]

Tickets 09 and 12 survive, extended.

- **The accessible list** and **the panel** gain, for each NEO, two derived lines, both worked from NASA's Miss distance: light travel time ("light takes 2 min 8 s to reach it") and Earth's apparent size from that NEO (angle in degrees and the ratio to the full Moon, worded as in Slice 5). Wording is ticket 03's and uses one function shared by the list, the panel and the view caption, as ticket 11 does for its lines.
- **No-WebGL fallback**: the list is the same with those lines; its plain sentence says why there is no picture and now also that distances here are given in numbers because the picture is unavailable.
- **The track** is a labeled slider (role, current stop, value text "384,400 kilometers, 1 lunar distance"), keyboard-operable, with the stops as buttons; the readout is real text, not canvas text.
- **Reduced motion**: Slice 3.
- **Contrast and calm**: unchanged rules (WCAG AA text on the Scene; gold only for Potentially hazardous; no red; no "danger", "threat", "most dangerous"). New captions are checked for those words by a test, as ticket 19's captions are.
- **Derived numbers are tagged `NASA`** with a "worked from" note, not a new tag, so the existing two-tag vocabulary holds (open question 8).

### Slice 10: Not hindering the experience: guardrails [firm]

The user's "fine line", turned into rules the builders and reviewers can check:

1. No input is ever blocked by travel. Any touch, key, wheel or tap stops an automatic move and acts on its own meaning (a tap on a NEO opens its panel and cancels the move).
2. Every NEO is reachable in two actions from any camera position: via the Today stop's stepper and the accessible list; a tap on its marker also works at any distance because markers have a minimum hit area.
3. The page works with nothing but the Today stop: a visitor who never scrolls still gets the whole day. The pull-back and the ruler are additions on top of it, not a gate.
4. Travel is never longer than 6 seconds by default; light speed 1x is opt-in; the page names the rate whenever it is not real time.
5. The first useful frame (Earth, then Today's NEOs) does not wait on art: art loads into the same Scene afterward, and the Scene still loads with no third-party runtime asset (existing spec, principle 7).
6. A visitor on a phone is never made to read a picture that is almost all black: that is why the phone's overview is compressed.

### Terms for `domain-modeling` (not added here)

**True proportion** (the layout where distances and sizes keep their real ratios, other than the markers' pixel floor), **compressed view** (the named layout of today's Scene, labeled wherever it appears), **track** (the one camera path through the Scene), **stop** (a named place on the track), **light travel time** (how long light takes to cross a distance), **pixel floor** (the smallest drawn size of a marker). `GLOSSARY.md`'s entry for **Scene** says "its compressed distances are invented"; that is no longer right and is ticket 03's to fix (the vision's principle 2 was reworded with the user's yes on 2026-12-06; the glossary was not).

## Order and dependencies

The prototype shows what to do and not how to build it; none of its code is assumed merged. The proposed split revises the chief of staff's seven-part outline (`scale-and-wow-factor.md`) as follows, with the reason for each change:

1. **Outline part 1 (values and depth) is split in two**: the pure space module (ticket 01) and the Scene rendered in true proportion (04). The pure part blocks nothing in the world of files and can be built at once; the render part owns the Scene files that everyone else later touches, so it must come first and alone among the Scene tickets.
2. **Outline part 2 (the track) is split in two**: the pure track module (02, built in parallel with 01 against a stated input type, no import from it) and the track in the Scene (05).
3. **Outline part 3 (the pull-back) merges into 05**: once the track and stops exist, the opening is a small piece of choreography on them; a separate ticket would only queue behind 05.
4. **Outline part 4 (the light ruler) becomes a mode of the track** (06) and not a layer with its own geometry, for the reason in Slice 6 (the prototype's ruler was compressed).
5. **Outline part 5 (the view from a NEO)** stands as 07.
6. **Outline part 6 (art) is split in two** (08 Earth, sky and bloom; 09 rocky shapes), so two builders can work on separate files; each needs the user's yes for the held additions it uses.
7. **Outline part 7 (the phone's compressed mode)** stands as 10, widened to include the desktop control and the inherited ticket 22 target, and blocked on the narrowed scene-rebuild ticket 12 for the tier flags.
8. **Added**: 03 (words) and 11 (text equivalents), neither in the outline, because the vision and glossary changed and the user's accessibility constraint says text must follow the picture.

Waves, by blocked-by: wave 1 (01, 02, 03 in parallel); wave 2 (04, 11 in parallel); wave 3 (05, 08, 09 in parallel); wave 4 (06, 07, 10 in parallel); then the reworked tour (scene-rebuild 19). Details and file ownership are in [split.md](split.md).

All user-visible parts wait on the user's verdict (open question 1) before tickets 05, 06, 07 are cut; 01, 02, 03, 04, 08, 11 can be cut on the spec's firm parts alone.

## Principles map

| Principle | Where the spec meets it |
|---|---|
| 1. The scene is the page | One canvas for all three moments; opening frame is the Scene (Slice 4); every overlay stays an overlay |
| 2. Data drives the scene; art dresses it | True distances, sizes and speeds from the data (Slice 1); art never changes a value (Slice 7); compression is a layout, never an input |
| 3. A true number is always one tap away, and an invented one never poses as real | Pixel-floor markers and viewing scale tagged `drawn` (Slices 1, 5); derived numbers tagged with their working (Slice 9); compressed view always labeled (Slice 8); readout never shows a compressed distance as a real one (Slice 3) |
| 4. Inform, don't alarm | Calm captions; Potentially hazardous gold ring on the marker only; empty space labeled rather than dramatized; no "danger" words (Slice 9) |
| 5. Spectacle beats information density; never beats a true number or the calm tone | The pull-back, the ruler and the NEO view are spectacle on true numbers; markers never replace the readout |
| 6. Learning happens in the scene | Light time, apparent size, ratio to the full Moon in words; terms explained in place (Slices 5, 6, 9) |
| 7. The scene always loads | List and fallback extended (Slice 9); phones compressed, lighter (Slice 8); reduced motion still; no third-party runtime asset |

## Testing Decisions

- A good test states external behavior through a module's public inputs and outputs and survives a refactor that changes nothing a visitor can see (existing spec, "Testing Decisions"). Rendering stays untested by automation (user, 2026-12-06); what was checked by eye is reported with screenshots.
- **Seam 1, the space module** (extends the existing scene-values seam). Properties: the Moon's ring radius is 60.336 Earth radii and a NEO at x lunar distances sits at x times that; Earth's apparent angular diameter from a distance is `2·atan(R/d)` (a known case: 1 lunar distance gives 1.90 degrees) and falls monotonically with distance; light travel time is kilometers over 299,792.458 (1 lunar distance gives 1.2822 s) and is monotonic; a NEO's true radius is half the midpoint diameter over 6,371,000 m; the marker size is never below the floor, never above the cap, never smaller for a larger NEO, and equals the true projected size once that exceeds the marker (continuity at the crossover); the compressed layout keeps today's tests (monotonic, 1 on the ring, inside inside, outside outside); the blend returns the true layout at 0 and the compressed at 1 and is monotonic between; extreme inputs (zero, very large) stay finite; ties break by id; empty in, empty out.
- **Seam 2, the track module**. Properties: for any track position the pose is finite; the camera distance rises monotonically with track position; at each stop's position the pose is that stop's pose; the pose has no jump across a stop boundary (continuity test at a fine step); stops closer than a factor of 1.5 are merged; for the far-day and close-day fixtures every NEO and Earth's reticle are in the Today stop's frame at 1280 by 800 and 390 by 844; Earth's diameter share at the Earth stop is at least the spec default; at a NEO view the look-at direction points at Earth; Earth's apparent size computed at a NEO view equals the space module's; the reduced-motion path returns the same stop poses with no intermediate ones; stepping past the last NEO wraps or stops as designed (the builder states which).
- **The compressed overview** (ticket 22's test, moved): for a far-day fixture and a near-only fixture, at desktop and phone aspect, Earth's projected diameter is at least the confirmed share and every NEO and the Moon's orbit are inside the frame.
- **Captions** (the pull-back, the NEO view, the ruler): a test that none emits "danger", "threat", "most dangerous", "hazardous" alone, and that every numeric claim comes from a function in the space module (so a caption cannot invent a number).
- **Fixtures**: two committed days, a far day (every NEO beyond 100 lunar distances) and a close-pass day (nearest under 0.5, farthest under 10). If the repo's real-day snapshot is neither, the builder derives them from it and labels them as fixtures; they are also loadable in the running app for the runtime check (how is the builder's; a query parameter in development only, never shipped, is acceptable).
- **Runtime check** per Scene ticket: screenshots of both fixture days at the stop the ticket owns, desktop and phone width, and a reduced-motion run; the builder says what was not seen. A frame-rate note for the phone-width emulation on the depth technique (Slice 2) is required of ticket 04.
- Prior art: the existing scene-values tests (`src/lib/scene/values.test.ts`) and camera-fit tests (`src/components/Scene/cameraFit.test.ts`), which this spec's seams extend and, for the camera fit, replace.

## Out of Scope

- Everything in the scene-rebuild spec's Out of Scope and the vision's "Not doing", unchanged: no accounts, no educational library, no observing data, no impact risk or prediction (the view from a NEO is a view, never a prediction), no satellites, today only, invented directions, no Horizons.
- Real approach directions or real orbits: still invented.
- Simulating real trajectories over time beyond what ticket 14 covers (linear motion at NASA's speed along an invented direction).
- Sound (held addition 10) and the gyroscope peek (held addition 11).
- Any change to NASA data handling or the server module.
- A second canvas, a second route or any per-moment page.
- Changing `docs/VISION.md`, the Assignment or `.claude/settings.json`; the vision wording is already the user's.

## Assumptions not verified

1. **The prototype's findings are from its builder's report and screenshots, not from this spec writer running it.** The user has not given a verdict. Its light-ruler variant B was not true proportion (Slice 6).
2. **Logarithmic depth and custom shaders** (Slice 2): the prototype's custom Earth shaders as read do not include the log-depth chunks; whether that caused visible errors is unknown. Frame cost on phones is unmeasured.
3. **Reverse-Z in the installed `three@0.167.1`**: not checked. Package manifest as read lists `three ^0.167.1` and `@react-three/fiber ^9.8.2`.
4. **Floating origin need** (Slice 2): reasoned from how `three` composes matrices, not tested.
5. **Pointer picking** with a screen-space hit area at any camera distance: the builder confirms that `@react-three/fiber` pointer events behave with the log depth buffer and with sub-pixel meshes; if not, picking is done on the markers (screen-space sprites or an invisible larger proxy).
6. **Postprocessing (bloom) with log depth**: not checked. Bloom is color-only, but the effect composer's depth handling is unverified.
7. **Constants**: Earth's radius 6,371 km, the Moon's mean distance 384,400 km, the Moon's radius 1,737.4 km, light speed 299,792.458 km/s and the full Moon's apparent diameter 0.518 degrees are the prototype's constants (`types.ts`), standard values; the builder cites a source in the ticket.
8. **Day shapes**: "far day" and "close-pass day" are the prototype builder's two cases; how often each occurs in NASA's feed is unknown. The Today stop must be right for both and for a day with zero or one NEO (Earth and the Moon's orbit only; the stops reduce to Earth, Moon).
9. **The viewing scale of the rock** (Slice 5) is a drawn number chosen for composition; its look needs a person's eye.
10. **Timings** (6 seconds for the pull-back, 4 px floor, 10 px cap, 40% Earth in the opening frame) are spec defaults to be tuned by eye.

## Open questions for the user

Most important first. Each carries the recommended answer. None blocks the firm parts (tickets 01, 02, 03, 04, 08 without bloom, 11). Questions 1 to 3 block cutting tickets 05, 06 and 07. Per `docs/agents/issue-tracker.md` these are to be written as `Open question (user):` lines on the tickets they block when the tickets are cut.

1. Answered (user, 2026-12-06): "all three are amazing for prototypes but if we can bring all three together some how we are 100% on the right track". The direction is confirmed: all three moments in one system, none dropped. The user did not say which details of each to keep, nor whether the ruler's 1x pace is wanted; Slice 6's fallbacks stay as written. The question as asked: **Which of the prototype's three moments work for you?** Pull back (`?variant=a`), Light ruler (`?variant=b`), From the rock (`?variant=c`). For each: keep, change, or drop. Recommended: keep all three as one track, with the ruler as a rate on the pull-back and not a separate chart. If the ruler's 2 minutes at 1x is too slow and you prefer only faster rates, say so; Slice 6 handles it. [pending verdict]
2. Answered (user, 2026-12-06, picked from two options the chief of staff put to them): "Large Earth, then pull back". The recommendation below stands as the decision. The question as asked: **Where does the page open?** Recommended: on a large Earth, then an automatic pull-back of at most 6 seconds that ends on all of Today's NEOs, skippable by any touch, key or scroll, once per session; with reduced motion, straight to all of Today's NEOs, still. The alternative is to open on all of Today's NEOs and let the visitor go to Earth. The first answers "Earth looks small" and "wow" better; the second protects "in ten seconds" better.
3. Answered (user, 2026-12-06, picked from two options): "Yes, with a labeled pip". The recommendation below stands as the decision. The question as asked: **On a far day, is it right that the picture of the whole day shows Earth as a dot smaller than a pixel?** Recommended: yes, marked with a labeled pip and a plain sentence, because that is the true proportion and the user's stated value; the phone and the compressed control are the escape. The alternative is to end the pull-back on the nearest NEO instead of on the whole day on far days.
4. Answered (user, 2026-12-06, picked from three options): "Compressed, Earth 15%+". The recommendation below stands as the decision. The question as asked: **The phone: is the compressed view the default at the overview, and how big should Earth be in it?** Recommended: yes, compressed at the overview stops only (Earth and NEO views stay true), with Earth at least 15% of the screen's shorter side, which is ticket 22's still-unanswered question moved here. For comparison it is about 14% on a 390 by 844 phone today (about 6% on a 1280 by 800 desktop).
5. Answered (user, 2026-12-06; option 2 of four was "All three": rocky shapes, desktop bloom, and trails): "i think we go with 2 but with a disclaimer about the trails". So all three are wanted, against the recommendation below on trails. Chief of staff's reading, not confirmed by the user: the trails are tagged `drawn` and the legend says in plain words that their length is exaggerated so they can be seen. The question as asked: **Do you want the held additions 12 and 13 (rocky NEO shapes; bloom and glow on desktop) now?** Recommended: yes to rocky shapes and to desktop bloom, no to trails (true-proportion motion is too slow for a trail to read). They were held "for a second round once the Scene exists".
6. **Should desktop have a visible "Distances: true / compressed" control?** Recommended: yes, small, in the legend, true by default. It replaces ticket 20's toggle with the defaults swapped, and teaches why compression exists.
7. **Markers: is it right that a NEO too small to see is drawn as a small labeled marker with its relative size kept?** Recommended: yes, tagged `drawn` in the legend and the panel; the alternative (nothing visible) would make the Scene empty on every day.
8. **Derived numbers (light travel time, Earth's apparent size): tag them `NASA` with a short "worked from NASA's Miss distance", or add a third tag?** Recommended: reuse `NASA` with the note; two tags is already a lot for a visitor.
9. **Keys.** Recommended: Space plays and pauses travel, `[` and `]` step stops, `Esc` goes back toward Today, scroll or pinch scrubs the track. Say if you want different keys or if held addition 9's `[` `]` stepping of NEOs should win.
10. **The ticket queue** (the chief of staff's call, but yours to override): scene-rebuild 22 closes and 13 closes into ticket 07 here; 20 closes into ticket 10; 12 is narrowed; 14, 17 and 19 change as in [overtakes.md](overtakes.md).

## Further Notes

- **Contradictions with the vision and the existing spec** (the vision as reworded 2026-12-06 is respected; these are where the wording elsewhere lags):
  - `docs/VISION.md` principle 1 and "in ten seconds": a 12-second pull-back, as prototyped, would contradict it; this spec caps it at 6 seconds, skippable, once per session (Slice 4, Slice 10), and asks the user (question 2).
  - `docs/VISION.md` principle 2 says distances are true proportion "and compressed only where the page says so". The marker pixel floor means a NEO's drawn size is not true at overview; that is covered by principle 3 only through the `drawn` tag. The spec says so and asks (question 7). It does not need a vision change if the user agrees.
  - `GLOSSARY.md`, **Scene**: "its compressed distances are invented": stale after the vision's rewording. Ticket 03.
  - The existing scene-rebuild spec: Solution ("Earth-centred, with the Moon's orbit drawn as a yardstick"), story 14 and 42, Slice 4's "Distance" mapping rule and "A true scale is not possible", Slice 5's legend line ("distances compressed") and the Moon's ring label "to scale of nothing else", addition 8 ("See true scale"), and the principles-map rows for 3 and 6, all assume compression is the default. They are overtaken in part; this spec does not edit that spec. Its README line "distances compressed" (ticket 21) will need the same change when 21 is built.
  - Held additions 12 and 13 were held for the user's pick; Slice 7 depends on that pick.
- The scene-rebuild queue: ticket 11 shows `ready-for-agent` in the committed table but the latest handoff says it was built at `22ba9a8` and is awaiting reviews; this draft reads the committed files and does not assume either.
- **Where tickets are built**: all local. Scene tickets need a browser and a person's eye; 01, 02, 03 and 11 have no rendering and could run as `routine`.
- Related: `docs/VISION.md`, `GLOSSARY.md`, `docs/agents/wiki/scale-and-wow-factor.md`, `docs/plans/scene-rebuild/`, branch `prototype-scale` (throwaway, never to be merged).
