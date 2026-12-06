# What the connected system does to the queued scene-rebuild tickets

Companion to [spec.md](spec.md), 2026-12-06. **Applied 2026-12-06** with the user's yes (spec question 10, "Yes, apply all of it"): the edits below were made to `docs/plans/scene-rebuild/` and `docs/plans/QUEUE.md`, and ticket 22's `Open question (user):` line was marked answered by spec question 4 instead of removed. Trails: the spec's recommendation to drop them is reversed by the user (question 5); they are carried by connected-system 09, and the phone's drop of trails in ticket 12 became a static line there. It lists, for each ticket the user's direction touches, whether it closes, changes or stands, and the exact edits proposed. No ticket file, `QUEUE.md` or `HANDOFF.md` has been edited; a chief of staff makes these edits when the user has read the spec. "New NN" is a ticket in this plan ([split.md](split.md)).

Status words are `triage-labels.md`'s. A closed-by-supersession ticket has no status word for that in the tracker; the proposal is `wontfix` with a one-line reason pointing here (the nearest existing word), or `done` only if built.

## The five asked about

| Ticket | Verdict | Into what |
|---|---|---|
| 12 Phone Scene and reduced-motion Scene | **Changes** (narrowed) | The tier decision as a pure function, the one place exposing the flags, the `dpr` cap and `frameloop="demand"` stay. The phone drops (glow, most of the starfield, trails, fine geometry) and the `CameraFitter` resize fix move into the connected-system tickets that rewrite those files (New 04, 05, 08, 09). Add: reduced motion also covers the track and the ruler (spec, Slice 3). |
| 13 Ride-along camera | **Closes** (supersedes) into New 07 | "Ride along" becomes "View from here": same entry points (panel button, double-tap), same exits (`Esc`, drag, "Back to Earth"), same pill (`NASA` numbers plus `drawn` credit), reduced-motion cut; the camera moves to a stand-off beside the NEO looking home, on the true-proportion space. The reusable camera-glide helper that ticket 19 wanted is the track module (New 02). If the user's verdict is that the NEO view does not work, 13 stands as filed on the compressed layout's vantage point. |
| 19 Tour today | **Changes** | A scripted trip along the track: Earth, then the closest, largest and fastest NEOs' views (or stops), then Today. The pure highlight selector, its tie and dedupe rules, the caption rules and the reduced-motion rule stand unchanged. Blocked by New 05 and New 07 instead of 13. |
| 20 True-scale reality check | **Closes** (supersedes) into New 10 | The toggle's job (show true proportions) becomes the default on desktop; its control survives reversed as "Distances: true / compressed". Its pure curve test (Earth at its real ratio, x lunar distances at x times the ring radius) moves to New 01. Its smooth interpolation and reduced-motion instant switch move to New 10. |
| 22 Earth's size in the default view | **Closes** (supersedes) | Splits two ways. The opening frame has Earth large (spec, Slice 4; New 05). The compressed overview, where "Earth at least N% with every NEO in frame" is achievable, is New 10, inheriting 22's projection test and its unanswered question (the 15% share). In true proportion "every NEO and Earth at 15%" is impossible (spec, "What the experience is, honestly"). |

## The two asked about for timing

**Ticket 14 (24-hour Close approach scrubber, path math): partly, yes.** Split it.

- Buildable before this spec's work lands: the start-time function (paused at the current UTC time on a live day, 12:00 UTC of the stored day otherwise), the UTC clock label, the scrub bar and its Play/Pause, the tick marks, the phone collapse, reduced-motion snapping to still frames. None of that depends on the layout.
- Not buildable as filed: the time-offset path function says each NEO "reaches its compressed Miss distance at its exact UTC Close approach timestamp". In true proportion the closest-approach radius is the true one and the motion is NASA's speed along a line (10 km/s is 2.25 lunar distances in a day), so the function as filed would be rebuilt. Two options for the chief of staff:
  1. Re-scope 14's function to take the closest-approach radius and the path speed as inputs, supplied by whichever layout is active, so it survives. Then 14 can start now.
  2. Build the function after New 01 (the space module) and let 14 follow. Recommended: option 1 only if the builder is idle; otherwise option 2, because the function is a few lines and the rework risk is on the label ("paths: `drawn`" is only partly true now: speed is real, direction is drawn).
- Either way, ticket 14's compressed-only wording ("compressed Miss distance") and its label need one edit (below).

**Ticket 17 (daily sky signature): yes, can be built before.** Its two pure functions (the calm palette, the caption) and the header caption do not touch distances. The only coupling is wiring the tint into the sky and Earth's rim: that is one prop or uniform in code which New 04 and New 08 rewrite. Build the pure functions and the header caption now; if the wiring lands before New 04, New 04 and 08 must keep it (a line in their tickets, below). One check: the caption's example ("closest passes inside the Moon's orbit at 0.72 lunar distances") stays true in true proportion.

## Others touched, not asked about

| Ticket | Effect | Edit proposed |
|---|---|---|
| 11 NEO panel | Stands (built at `22ba9a8`, awaiting reviews per the latest handoff). The "Ride along" button moves to New 07; light time and apparent size lines move to New 11 through the same shared formatter. | None now. |
| 09 Accessible list | Stands; extended by New 11. | None. |
| 15 Postcard | Stands. A postcard of a true-proportion overview of a far day is nearly black; New 05's captions and the readout need to be in the capture. | Add a Comment: the postcard includes the readout line and the distance mode label. |
| 16 Size comparison | Stands. | None. |
| 18 Hover whisper and parallax | Changes slightly: hover targets are screen-space markers; the "path arc" it brightens is a straight true-speed path or a short drawn line; parallax moves the camera-attached sky. | Blocked by New 04 in addition to 10, 11, 12. |
| 21 Clean-up, README | Stands; the README's "distances compressed" line changes to describe the two modes. | Add a Comment: describe true proportion by default and the compressed view; add the prototype-free screenshots of the new Scene. |

## Exact edits proposed (do not apply until the user has read the spec)

**`docs/plans/QUEUE.md`**, row 1 (scene-rebuild), Notes cell: replace "22 (after 12, before 13; placed by the chief of staff); 13 to 18, 20 (19 after 13)" with "13, 20 and 22 closed by the connected-system plan (see its overtakes.md); 14 (start-time and scrub bar only), 15 to 18 after 12". Add a row 2: `| 2 | connected-system | [HANDOFF](connected-system/HANDOFF.md) | paused | Placed by the chief of staff. Draft spec awaiting the user's reading and verdict on the prototype; becomes active when its tickets are cut. |` (the plan needs a `HANDOFF.md` and a `RUNS.md` first: `docs/agents/templates/plan/HANDOFF.md`).

**`docs/plans/scene-rebuild/spec.md`**, ticket table: 13 `ready-for-agent` to `wontfix` ("superseded by connected-system 07"); 20 `ready-for-agent` to `wontfix` ("superseded by connected-system 10"); 22 `needs-info` to `wontfix` ("superseded by connected-system 05 and 10"); 12 stays `ready-for-agent` with the narrowed text; 19 stays `ready-for-agent`, Blocked by changes from `11, 12, 13` to `11, 12, connected-system 05, connected-system 07` (so it holds until those exist). Add one line above the table: "Compressed distances are now a named mode; see `docs/plans/connected-system/spec.md`." Tickets 13, 20 and 22 are not deleted.

**`docs/plans/scene-rebuild/issues/12-phone-scene-and-reduced-motion.md`**, "What to build": keep the tier function, the single exposure point, `dpr` cap 1.5 and `frameloop="demand"` with `invalidate()`; remove "drops glow, most of the starfield, trails and fine NEO geometry" and move it to a Comment: "The drops are applied by connected-system 04, 08 and 09, which rewrite those files." Remove the Comment about `CameraFitter` resizing (CameraFitter is replaced by the track; New 05 keeps the lesson: a resize must not reset the visitor's camera). The "Where" and "Size" stay. Change "Blocked by: 10, 11" to unchanged. Status unchanged.

**`docs/plans/scene-rebuild/issues/13-addition-1-ride-along-camera.md`**: set Status `wontfix` and add under `## Comments`: "Superseded 2026-12-06 by connected-system 07 (the view from a NEO); the pill, the exits and the reduced-motion rule carry over. Reopen as filed only if the user's verdict on the prototype is that the NEO view does not work."

**`docs/plans/scene-rebuild/issues/14-addition-2-24-hour-close-approach-scrubber.md`**: in "What to build", replace "so each reaches its compressed Miss distance at its exact UTC Close approach timestamp" with "so each reaches its closest-approach radius, taken from the active layout (true proportion by default; compressed on the phone's overview), at its exact UTC Close approach timestamp; its speed along the path is NASA's relative speed". Replace the test line "each NEO is at its compressed Miss distance exactly at its Close approach timestamp" with "each NEO is at the closest-approach radius given to the function exactly at its Close approach timestamp". Label: "paths: `drawn`" becomes "direction: `drawn` · speed: `NASA`". Add to Blocked by: "connected-system 01" for the path function only (the bar and start-time function are not blocked by it).

**`docs/plans/scene-rebuild/issues/17-addition-5-daily-sky-signature.md`**: add a Comment: "Wire the sky tint and Earth rim through one prop or uniform so connected-system 04 and 08 can keep it. The pure functions are independent of the layout."

**`docs/plans/scene-rebuild/issues/18-addition-6-hover-whisper-and-parallax.md`**: Blocked by gains "connected-system 04".

**`docs/plans/scene-rebuild/issues/19-addition-7-tour-today.md`**: "It reuses ticket 13's camera-glide helper" becomes "It travels along the track (connected-system 05) and uses the NEO view (connected-system 07)"; Blocked by `11, 12, connected-system 05, connected-system 07`; Builder fit and tests unchanged.

**`docs/plans/scene-rebuild/issues/20-addition-8-true-scale-toggle.md`**: set Status `wontfix`; Comment: "Superseded 2026-12-06 by connected-system 01 (the true layout and its tests) and 10 (the control, reversed)."

**`docs/plans/scene-rebuild/issues/22-earth-size-in-the-default-view.md`**: set Status `wontfix`, remove or mark withdrawn the `Open question (user)` line (so `./wf plan:next` does not keep reporting it), and add a Comment: "Superseded 2026-12-06 by connected-system 05 (opening frame) and 10 (compressed overview, with this ticket's projection test and its 15% question). Reason: Earth at 15% with every NEO in frame is impossible in true proportion."

**`docs/plans/scene-rebuild/amped.md`**: add under "User pick": "Additions 12 and 13 are used by connected-system 09 and 08; they stay held until the user says yes."

**`GLOSSARY.md`** (New 03, not now): **Scene**: "The 3D picture of Today's NEOs around Earth. The data decides what is in it; distances are drawn in true proportion, compressed only where the page says so; its look is invented." Plus the new terms in the spec.

**`docs/agents/wiki/scale-and-wow-factor.md`**: when the user answers, record the verdict in the dated place it reserves ("The user's verdict on the running prototype goes here").
