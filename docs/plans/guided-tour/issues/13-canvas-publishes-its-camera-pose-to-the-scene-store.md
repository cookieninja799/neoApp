# 13: The canvas publishes its camera pose to the Scene store, so captions stop reading react-three-fiber's internal store

Parent spec: [../spec.md](../spec.md) ("What a visitor sees in each beat"). Asked for by the standards reviewer of guided-tour 02's re-review 3 (2026-12-08, handoff `docs/agents/handoffs/2026-12-08f-chief-of-staff.md`, the twenty-sixth session's "Not done"). The 02 builder was told not to do it in fix round 3.

## What to build

What was seen: guided-tour 02's caption placement reads the camera's real pose through react-three-fiber's internal store (`sceneCameraView.ts`). The standards reviewer asked that the canvas publish its camera pose to the Scene store instead, so the read is not a dependency on a library internal. The reviewers also looked at a React warning, "getServerSnapshot should be cached", from `TourCaptions.tsx`.

Wanted, for triage to shape: the canvas writes the pose to the Scene store; `sceneCameraView.ts` and the caption layer read it from there; the internal-store read and the warning are gone.

**Blocked by:** guided-tour 02 landed.

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser to see the warning gone.

**Removes:** The internal-store read in `sceneCameraView.ts`.

**Size:** S to M.

**Status:** needs-triage

- [ ] Tests first, seen failing: the caption placement uses the pose from the Scene store (a unit test with a store value, no canvas).
- [ ] No "getServerSnapshot should be cached" warning in the console on a tour run.
- [ ] `./wf check` passes.

## Comments

- 2026-12-08 (filed by an agent for the twenty-seventh chief-of-staff session, from handoff 2026-12-08f): `needs-triage`, not read by the user. Not run by the filer.
