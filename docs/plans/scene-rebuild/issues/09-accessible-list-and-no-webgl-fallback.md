# 09: The accessible list of Today's NEOs, also the no-WebGL fallback

Parent spec: [../spec.md](../spec.md).

## What to build

A keyboard-reachable, screen-reader-readable list of Today's NEOs (collapsible or visually hidden until focused) with the same true numbers as the panel will show, each value tagged `NASA`, the Potentially hazardous classification stated with its in-place explanation from ticket 08, and the last-good label from ticket 05. It is also what shows, with one plain sentence on why there is no picture, when WebGL is unavailable. It replaces the old summary card and card list (their content survives here); it adds no second visual design. No red and green, no "Not Hazardous".

Spec sections: Slice 5 ("The accessible list", "Colour and contrast"), Stories 24, 26, 15, 18, Principles 3, 4, 7.

**Blocked by:** 05, 07, 08.

**Stops at:** 10 (the page is not yet full-screen), 11 (no tap panel yet).

**Where:** local.

**Removes:** `NeoList.tsx` and `Summary.tsx` (the card list, the red and green colouring, the "Not Hazardous" label, the NaN-prone first-element reads).

**One-way door:** no.

**Builder fit:** broad enough for a Standard row (accessibility judgment).

**Size:** M.

**Status:** ready-for-agent

- [ ] Tests first: a pure formatter (NEO to the list's lines: lunar distance leading with km below, diameter as an estimated range, speed, Potentially hazardous with explanation, `NASA` tags) tested for each field, including a NEO with a null Close approach time and a missing lunar figure; seen failing before it exists.
- [ ] Browser check: the list is reachable by Tab, reads in order, contrast meets WCAG AA (the builder states how it checked), and with WebGL disabled the list and the one sentence show. Screenshot or captured output.
- [ ] A grep shows no `bg-red`, `bg-green`, "Not Hazardous", "danger", "threat" in `src/`.
- [ ] `./wf check` passes.

## Comments
