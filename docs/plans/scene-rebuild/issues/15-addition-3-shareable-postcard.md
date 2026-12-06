# 15: Addition 3: Shareable postcard ("Snap today's sky")

Parent spec: [../spec.md](../spec.md). Addition 3 in [../amped.md](../amped.md); story 37.

## What to build

A camera button captures the current view (single frame via `canvas.toBlob()` inside a render tick, without `preserveDrawingBuffer: true`) and composites a dated postcard PNG on an offscreen 2D canvas: the day's date (or the last-good date), the count of Today's NEOs, the closest or selected NEO's true numbers and the footer "Numbers: `NASA` · Positions & shapes: `drawn`". Where `navigator.canShare({ files })` is true it opens the share sheet; otherwise it downloads the PNG and offers a copy-link action. Works the same under reduced motion (captures the still Scene).

Spec sections: Slice 4 ("On-demand frame capture"), Slice 5 ("Shareable postcard"), Slice 6 (postcard on phones and under reduced motion), Assumptions 12, Stories 37, Principles 3, 4.

**Blocked by:** 11, 12.

**Stops at:** None.

**Where:** local. Needs a browser; share sheet only on a device that supports it.

**Removes:** Nothing.

**One-way door:** no. Can be dropped alone.

**Builder fit:** broad (browser APIs and look). Standard row or above.

**Size:** M.

**Status:** ready-for-agent

- [ ] Tests first: a pure function building the postcard's text lines (date, count, true numbers with tags, footer) from a day and an optional selected NEO, tested for a live day, a last-good day (its own date), an empty day and a selected NEO; seen failing before it exists.
- [ ] Runtime check with the produced PNG attached or described: dated, `NASA` and `drawn` credits legible; download fallback works on desktop; the builder says plainly whether the native share sheet was exercised on a real phone.
- [ ] `preserveDrawingBuffer` is not set (grep).
- [ ] `./wf check` passes.

## Comments

- 2026-12-06 (connected-system overtakes): a true-proportion overview of a far day is nearly black, so the postcard includes the readout line (camera distance and light time) and the distance mode label ("compressed" when it is), as well as the usual lines.
