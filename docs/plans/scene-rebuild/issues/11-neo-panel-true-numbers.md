# 11: Tap a NEO: the panel with its true numbers and terms

Parent spec: [../spec.md](../spec.md).

## What to build

Tapping or clicking a NEO opens its panel (a bottom sheet on a phone, a side panel on desktop): name; estimated diameter as a range labelled an estimate; speed; Miss distance leading with lunar distances (NASA's own figure) and kilometres on the line below; the Close approach date; the Potentially hazardous classification with ticket 08's in-place explanation; and a link to the NEO's NASA JPL page. Every value is tagged `NASA` or `drawn`. Terms (Miss distance, Close approach, NEO, lunar distance) are explained where they appear, by an inline expandable note or tooltip that works on touch and keyboard, with the wording from ticket 08 and one link per term. The panel closes by tap outside, a close control and `Esc`.

Spec sections: Slice 5 ("NEO panel", "Terms explained where they appear", "Links out"), Stories 12, 13 (the lunar-distance half), 15 to 18, Principles 3, 4, 6.

**Blocked by:** 07, 08, 10.

**Stops at:** None.

**Where:** local.

**Removes:** Nothing.

**One-way door:** no.

**Builder fit:** broad (UI, interaction, wording). Standard row or above.

**Size:** M.

**Status:** ready-for-agent

- [ ] Tests first: reuse and extend ticket 09's value formatter for the panel's lines (a function shared by list and panel, not a copy); a test that the panel's lines for a NEO equal the list's lines for it; seen failing before the change.
- [ ] Runtime check with screenshots on desktop and phone width: tap opens the panel with true numbers; the Potentially hazardous explanation shows in place for a hazardous NEO; each term's note opens by touch and keyboard.
- [ ] No red, no pulsing, no warning symbol, no "danger" or "threat" anywhere in the panel (grep and eyes).
- [ ] `./wf check` passes.

## Comments
