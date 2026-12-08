You are the Builder for ticket 17 (branch connected-system-17). This answers your `NEEDS builder cs17` on the backlit hazardous rocks. It is not a rims round: your report says the rims are clean, and that stands.

## Answered by the chief of staff (2026-12-07, about 21:22 EST; not the user)

Of your three options: **move the camera, not the light.** Keep the sun at `SUN_DIRECTION` and keep the fill and ambient where they are (do not raise them to rescue a backlit view, and do not bring back a substitute light).

1. At a NEO view, place the camera on the rock's sun-facing side, so that for every rock the angle sun, rock, camera is at most about 60 degrees: the visitor sees mostly lit rock with a dark side, never a crescent. Do it where the NEO-view camera is placed (your report names `track.ts`), with the smallest change that holds for every NEO and every day, and keep the camera's distance and the rock's size in frame as they are. Add a test that fails before the change: for each fixture NEO, the dot product of the sun direction and the rock-to-camera direction is at least 0.5.
2. Why this and not the others: the ticket asks for "a lit side and a dark side" lit from `SUN_DIRECTION`; a crescent with no countable crater shows neither the rock nor its craters, and a different fixture would only hide the view a visitor still reaches. Where the camera sits at a NEO view is easy to change later, so it is not a question for the user.
3. Earth in frame at the rock is not part of this ticket. It belongs to the guided tour's rock beat (`docs/plans/guided-tour/spec.md`), which will place the camera again with Earth in view. Do not try to get Earth in frame here; keep "Earth and a rock together" under "Not seen".
4. If moving the camera breaks something outside "Files you own" (the track's stops, the move between views, another ticket's test), stop and report `NEEDS builder cs17: <what breaks>` rather than changing that file's behaviour.

Log one line under the ticket's `## Comments` on your branch: `Decided without the user: at a NEO view the camera sits on the rock's sun-facing side (sun, rock, camera at most about 60 degrees), by the chief of staff, 2026-12-07.`

## Done looks like

- The four hazardous shots and the four nearest shots retaken at the new commit; each hazardous shot meets `fix-cs17-5.md`'s bar (at least 3 craters wholly inside the outline with a visible rim, no spikes or tears) and shows a dark side.
- The README true at the new commit, read from the PNGs.
- `./wf check` passing, with the test count; the new camera test seen failing first.
- Reduced motion re-checked. Commit on the branch; do not push, merge or land. `git --no-pager`. One shell command per call. Stop any server or browser you start.

End with the done line, `DONE builder cs17: <one line>` or `NEEDS builder cs17: <question>`, and the Evidence and Merge danger sections.
