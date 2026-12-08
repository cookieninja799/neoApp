# 19: Addition 7: Guided Highlight Tour ("Tour today")

Parent spec: [../spec.md](../spec.md). Addition 7 in [../amped.md](../amped.md); story 41.

## What to build

A "Tour today" pill starts a three-stop tour of the closest (lowest Miss distance), largest (highest midpoint estimated diameter) and fastest (highest relative speed) NEOs, with Next and Stop controls and one calm factual sentence per stop (numbers tagged `NASA`; never "most dangerous"), then returns to the Earth-and-Moon overview. It travels along the camera track (connected-system 05) and uses the view from a NEO (connected-system 07). Ties break by id; one NEO holding two titles is shown once with both. Zero NEOs: no tour button. Phone: compact Next/Stop above the sheet. Reduced motion: never auto-advances, never glides; each Next cuts to a still view.

Spec sections: Slice 4 ("Guided 3-stop Highlight Tour"), Slice 5 ("Highlight Tour controls"), Slice 6 (on phones and reduced motion), Story 41, Principles 4, 5.

**Blocked by:** 11, 12, connected-system 05, connected-system 07.

**Stops at:** None.

**Where:** local.

**Removes:** Nothing.

**One-way door:** no. Can be dropped alone; it must come out before connected-system 07 if both are dropped.

**Builder fit:** narrow for the selector, broad for the controls. Standard row or above.

**Size:** S to M.

**Status:** wontfix (2026-12-07, overtaken by the guided tour, `docs/plans/guided-tour/`)

- [ ] Tests first: the pure highlight selector in the scene-values module picks the closest, largest and fastest, breaks ties by id, deduplicates when one NEO holds more than one title, and returns an empty list for zero NEOs; the caption function never emits "danger", "threat" or "most dangerous"; seen failing before they exist.
- [ ] Runtime check, screenshots: a full tour on desktop, Next and Stop at phone width, reduced motion cuts without gliding.
- [ ] `./wf check` passes.

## Comments

- 2026-12-06 (connected-system overtakes): the tour is a scripted trip along the track: Earth, then the closest, largest and fastest NEOs' views (or stops), then Today. The pure highlight selector, its tie and dedupe rules, the caption rules and the reduced-motion rule are unchanged.
- 2026-12-07 (guided-tour overtakes, decided by the chief of staff on the user's words, `docs/agents/wiki/guided-tour-2026-12-07.md`): Status `wontfix`. Overtaken by the guided tour (`docs/plans/guided-tour/`). Kept there: calm captions, ties by id, no step for a NEO that does not exist, and the reduced-motion rule.
