Round 2 of the spec job on branch scene-rebuild-amped. Same rules as your first brief (docs/agents/handoffs/briefs-2026-12-06/spec-amp-neon.md): Markdown only, no tickets, no app code, one shell command per call, commit on this branch, do not push or merge.

The user read your list on 2026-12-06 and picked: additions 1 to 8 are in. 9 to 13 are held for a second round, to be judged once the Scene exists.

Do this:

1. docs/plans/scene-rebuild/spec.md: add additions 6 (pointer hover whisper and parallax), 7 ("Tour today") and 8 (true-scale toggle) the same way you wove in your top five: user stories, implementation decisions in the slice each belongs to, the principles map, testing decisions for any pure logic (the highlight selector, the second layout curve). Keep 1 to 5 as they are.
2. In the spec's order and dependencies, say that 7 reuses the camera glide from 1 and so comes after it, and that 2 depends on the Close approach time fields being confirmed against a real response in slice 2, with the fallback you already wrote.
3. The user answered two of the spec's open questions on 2026-12-06. Move each from open questions into the implementation decisions, as decided:
   - Where the last good day is kept: the server serves the last day it fetched, and one real day committed in the repo is the floor under it; the label says which day is shown.
   - How invented values are marked: an always-visible legend line in plain words, and in the panel every value tagged "NASA" or "drawn". Make your additions' labels ("Drawn view" pill, postcard footer, scrubber label) consistent with those two tags.
4. The spec's open question on comparisons: addition 4 now answers the size half. Rewrite that question so only what is still undecided remains (lunar distance for Miss distance was the recommendation), or close it if nothing is left, and say which.
5. docs/plans/scene-rebuild/amped.md: at the top, add a dated line recording the user's pick (1 to 8 in, 9 to 13 held for a second round). Change nothing else in the entries.
6. Leave the spec's Status and its remaining open questions as they are.
7. `./wf check:plans` green, then commit.

Report: what changed in the spec by section, which open questions remain, the commit hash, and the done line.
