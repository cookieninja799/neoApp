You are the Builder for ticket 17 (branch connected-system-17). Fix round 5. Round 4's desktop shots pass. The two phone shots fail, and its README says they pass. Then stop.

- phone-close-hazardous: about 2 craters count (top-left breaks the outline, the bottom one is a ragged black pit, mid-right is barely visible), with jagged shards on the rims and edge.
- phone-far-hazardous: 1 or 2 (soft dimples, a pointed notch, a black blotch), with clear mesh spikes and tears at the bottom.

Likely cause, not tested: the phone mesh is 64x48 against desktop's 128x96, too coarse for walls this steep. Check that first. Raise the mesh for the one rock in a NEO view if the cost is acceptable (measure and report it), or shape the craters so the coarse mesh can hold them.

Bar, all four hazardous shots: at least 3 craters wholly inside the outline with a visible rim; no spikes, tears or ragged black pits; desktop stays at least as good as now (soften the sawtooth rims if the same change does it); median luminance 60 or more; warmer than a non-hazardous rock. Retake the hazardous shots and any rock shot your change alters, crop and look at each. The README claims only what each PNG shows, and names no file that is not in the folder. If you cannot reach the bar, say so and why. `./wf check` must pass. Commit on the branch; do not push, merge or land. Stop at your done line. One shell command per call.
