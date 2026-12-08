# 23: A pale line is drawn across or out of the rock at a NEO view

Parent spec: [../spec.md](../spec.md) (Slice 7, trails; `docs/VISION.md` principles 3 and 4). Filed from non-blocking finding 4 of the second spec review of ticket 17 (`docs/agents/handoffs/briefs-2026-12-07/review-cs17-spec-r2-findings.md`) and finding 2 of its second standards review (`review-cs17-standards-r2-findings.md`). Ticket 09 ("rocky NEO shapes and trails") built the trail and is done.

## What to build

The audience is a visitor standing beside a rock at a NEO view. A thin pale line across the rock's face, or a short stub standing out of its edge, reads as a scratch or a needle: a defect, and in a view meant to be calm and true, a line that could be read as a direction or a prediction.

**What the reviewers saw** (in the ticket 17 branch's screenshots at `connected-system-17@f7b63f3`, in `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-17/` on that branch; not on `master`):

- A thin light streak across the face of `fx-close-1` in `desktop-close-nearest.png` and `desktop-close-reduced.png`.
- A line across the face in `phone-close-nearest.png`; a short stub standing out of the rock in `phone-close-hazardous.png`, `phone-far-hazardous.png` and `phone-far-nearest.png`; star-like dots on the desktop shots.
- The same NEO's shot at `f61dcd2` (before ticket 17's camera moved to the sun-facing side) has no such line.

**Cause: an inference, not run.** Both reviewers think it is the NEO's drawn trail (`NeoTrail.tsx`, ticket 09: a fixed-screen-length soft line along an invented direction, always sideways to the Earth line), now seen from a different camera side. Nothing has confirmed it. The trail is meant to be drawn at every camera distance; at a NEO view the camera is next to the rock and the trail's fixed pixel length can cross the rock.

**What is open, and who owns it.** No open ticket owns trails at a NEO view: ticket 09 built them for the overview, 17 changes the rock only (its lights and craters) and is `NeoTrail`-blind, 20 changes drag and wheel, and guided-tour 05 places the rock camera without mentioning the trail. Ticket 17's own camera change (the sun-facing side) is being taken back out by the user's answer of 2026-12-07 23:11 EST, so the line may be gone on `master`'s camera: step one finds out.

**Step one is to look.** On `master` after ticket 17's rock has landed (or on the 17 branch, saying which), at 1280 by 800 and 390 by 844, on both fixture days, at the NEO view of each of: the closest NEO, a Potentially hazardous one, the farthest. Say whether a pale line is drawn over or out of the rock, and with the trail hidden (`NeoTrail` not mounted, a temporary local change) whether it goes. If no line shows on `master`'s camera, close this ticket `wontfix` with what you saw.

**If it shows, the fix**: at a NEO view the trail is not drawn across the rock: hide it for the focused NEO (and for the others if they cross another rock), or shorten and fade it, the builder's choice, stated. The overview's trails are unchanged (ticket 09's checks stay green). The legend's trails line stays true, since the trail is still "drawn" wherever it shows.

**Blocked by:** 17. (17 owns the rock and the shots in which this appears; the check on `master` is only meaningful once its rock is in.)

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser at both sizes and a person's eye.

**Removes:** Nothing. (At most the trail's drawing at a NEO view.)

**Size:** S.

**Status:** needs-triage

Files you own (if it is built): `NeoTrail.tsx` and its pure helpers and tests, and `NeoObject.tsx` (mounting the trail only). Do not edit the rock files (`RockyNeo.tsx`, `rockGeometry.ts`), `NeoViewLayer.tsx` or `track.ts`.

- [ ] Looked at first: the closest, a hazardous and the farthest NEO at a NEO view, both sizes, both fixture days; whether a pale line shows over or out of the rock; whether it is the trail (the trail unmounted for one shot); the builder names which commit was run and says what was not seen. If no line shows on `master`'s camera, the ticket is closed `wontfix` with that evidence.
- [ ] Tests first, seen failing (if it shows): a pure rule that the trail is not drawn (or is cut short of the rock's projected silhouette) for the focused NEO at a NEO view, and still drawn as ticket 09 specified at the overview; ticket 09's trail tests stay green.
- [ ] Runtime check after the fix: the same shots, no line across or out of any rock; reduced motion once per size; the overview's trails unchanged. The builder says what was not seen.
- [ ] `./wf check` passes.

## Comments

- 2026-12-07 (filed by an agent for the chief of staff, from spec review r2 non-blocking 4 and standards review r2 finding 2 of ticket 17): read both findings and the guided-tour plan (spec, split, overtakes, tickets 01 to 05) and grepped the connected-system, scene-rebuild, chores and findings plans for trails. Only ticket 09 (done) and the legend's trails line (16) mention them; no open ticket owns trails at a NEO view, and no guided-tour ticket does, so this is a new ticket. Not run, not seen: the cause is the reviewers' inference.
- Status is `needs-triage`: filed by an agent, not yet read by the user.
