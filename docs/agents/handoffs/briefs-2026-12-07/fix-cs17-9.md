You are the Builder for ticket 17 (branch connected-system-17, clean at `f7b63f3`). Both second reviews are in and neither passes. Read them in full first, on master (run `git fetch` or read with `git show master:<path>`):

- docs/agents/handoffs/briefs-2026-12-07/review-cs17-spec-r2-findings.md
- docs/agents/handoffs/briefs-2026-12-07/review-cs17-standards-r2-findings.md

Your code passed standards. What blocks is a decision of mine that the user has now reversed, and the written evidence.

## Decided by the user (2026-12-07, 23:11 EST)

Asked "when a sunlit rock and Earth in the sky can't both be had at a rock view, which wins?", the user said: "earth wins, go with your rec." The recommendation was: the camera change and the dropped test come back out of ticket 17, and guided-tour 05 places the rock camera. So briefs 7 and 8 are withdrawn. That was my mistake, not yours.

1. Make `src/lib/scene/track.ts`, `src/lib/scene/track.test.ts` and `src/lib/scene/neoView.test.ts` identical to master's (`git diff master -- <those three paths>` prints nothing when done). The ticket's "Do not edit" list holds again.
2. Keep the rest of round 6: the sun at `SUN_DIRECTION`, no substitute light, the sRGB light colours, the geodesic rock.
3. Under the ticket's `## Comments`, mark the two `Decided without the user:` lines from briefs 7 and 8 as withdrawn, and add: `Decided by the user, 2026-12-07 23:11 EST: "earth wins, go with your rec." The NEO-view camera is master's again; guided-tour 05 places it with Earth in frame.`

Some rocks will be backlit again from master's camera. That is accepted until guided-tour 05. Do not raise the fill or ambient to rescue them.

## The shots, with master's camera

- Show the hazardous rock on hazardous fixture NEOs that master's camera sees lit, at both sizes and both days where one exists; those shots carry `fix-cs17-5.md`'s bar (3 craters wholly inside the outline with a visible rim, no spikes or tears, a lit and a dark side).
- Also keep one shot of a backlit hazardous rock, named as backlit in the README, so nobody is surprised later.
- If no hazardous fixture is lit from master's camera on either day, stop with `NEEDS builder cs17: <the dot products you found>`. Do not add or change a fixture to get one.

## Evidence to put right (both reviews)

1. README: every line under "directly observed" must be something a PNG or the script's output shows. Remove the "Next NEO ... no jump" claim (the script never presses it, and the spec review computed a jump that is master's too: it gets its own ticket, not yours). Remove the Earth-terminator sentence, or replace the shot with one that shows it. Remove "no beaded rims" unless true of every shot. List under "What was not seen" what was not.
2. Before-and-after pairs from master: the ticket asks for them and the sentence was cut from your copy. Restore it and make the pairs (the same NEO, same size, master beside the branch).
3. Rock build time for the mesh as it is now, for a 20-NEO day, at desktop and phone settings, measured and written in the README and the ticket. The spec reviewer measured about 91 ms per desktop rock and 38 ms per phone rock in node, against about 14 and 8 for the old mesh. If the string-keyed welding in `buildGeodesicSphere` is the cost and a plain fix brings it down, do it, with the numbers before and after. If not, report the number and leave it.
4. The ticket file: take master's text (the pulse struck out, the "Moved" line, the 21:00 comment) and add your branch's comments to it, so landing has no conflict. Fix the stale "eclipsed crescents" parenthetical in the Runtime check item to say what is true now.
5. `rc.mjs`: `toToday` must throw when Skip is missing or late, as its header says (wait for the button). Stop writing crops to `/tmp`.

## Small code leftovers (standards 6 and 7), only these

- `ROCK_VIEW_REACH_CLAMP` should come from `NEO_VIEW_ROCK_REACH`, not a copied literal.
- `rockFaceCount`'s unused `hazardous` argument: remove it and the loop over it in its test.
- Beaded rims on the ordinary rocks (`fix-cs17-6.md` asked for them): fix if it is the same cause as the hazardous ones; otherwise say what you see and leave it.

Not in this round: the look of the craters against the prototype (the user will judge it by eye), the pale trail line over the rock, the move's jump, the HUD's Earth sentence.

## Done looks like

- `git diff master -- src/lib/scene/track.ts src/lib/scene/track.test.ts src/lib/scene/neoView.test.ts` empty.
- `./wf check` passing, with the test count. Commit as soon as it passes, before the runtime checks, and again after them: the Google quota stopped another builder mid-work tonight.
- The README true at the new commit, read from the PNGs. Reduced motion re-checked.
- Do not push, merge or land. `git --no-pager`. One shell command per call. Stop any server or browser you start.

End with the done line, `DONE builder cs17: <one line>` or `NEEDS builder cs17: <question>`, and the Evidence and Merge danger sections.
