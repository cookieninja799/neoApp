You are the Builder for ticket 17 (branch connected-system-17). This answers your `NEEDS builder cs17` (no hazardous fixture NEO is lit from master's camera on either day; dot products -0.7685 and -0.9021). It is the chief of staff's answer, not the user's: the user accepted backlit rocks until guided-tour 05 ("earth wins, go with your rec.", 2026-12-07), so how to evidence them is not a product question.

## The answer

1. Change no fixture, no camera, no light. `track.ts`, `track.test.ts` and `neoView.test.ts` stay identical to master's.
2. Take the hazardous shots and the before-and-after pairs from master's camera as they come. In the README, call each of those rocks "backlit" in plain words, with its dot product, and say why (master's camera, the sun at `SUN_DIRECTION`, guided-tour 05 places the rock camera).
3. The hazardous rock's craters are evidenced by the four hazardous shots taken at `f7b63f3`. Bring those four PNGs back from that commit (`git show f7b63f3:<path> > <new path>`) into a subfolder of the runtime-checks folder whose name says they were taken with a camera that is not shipped (for example `shots/f7b63f3-sun-side-camera/`). In the README say: same mesh and lights as this commit, a camera that is not shipped, kept only to show the craters. If the mesh or lights changed since `f7b63f3` in a way that changes how a crater looks, say so and say what changed instead of claiming "same".
4. The ticket's hazardous-shot bar (`fix-cs17-5.md`: 3 craters wholly inside the outline with a visible rim, no spikes or tears, a lit and a dark side) is judged on those four shots. Say that in the README and in the ticket's Runtime check item.
5. Under the ticket's `## Comments` add one line: `Decided without the user: no hazardous fixture is lit from master's camera, so the hazardous-shot bar is judged on the four shots from f7b63f3 (a camera not shipped); the shipped view's hazardous rocks are backlit until guided-tour 05.`

Then finish everything still open in `fix-cs17-9.md` ("Evidence to put right", the small code leftovers, "Done looks like"): retake the runtime shots, the before-and-after pairs from master, the README true at the new commit and read from the PNGs, reduced motion re-checked.

## Rules

- `./wf check` passing with the test count; commit when it passes and again after the runtime checks.
- Shots and scripts stay in `docs/plans/connected-system/runtime-checks/2026-12-06-ticket-17/`. Nothing in `/tmp` or a scratch folder.
- Do not push, merge or land. `git --no-pager`. One shell command per call. Stop any server or browser you start.

End with the done line, `DONE builder cs17: <one line>` or `NEEDS builder cs17: <question>`, and the Evidence and Merge danger sections.
