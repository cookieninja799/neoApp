# 17: Addition 5: Daily sky signature and factual caption

Parent spec: [../spec.md](../spec.md). Addition 5 in [../amped.md](../amped.md); story 39.

## What to build

The Scene's sky tint and Earth's atmospheric rim take a deterministic calm colour from Today's NEOs (count, smallest Miss distance, highest speed), from indigo, slate, teal and soft twilight violet only: never red, and never gold, so the warm-gold Potentially hazardous halo always reads. The header gets a one-line factual caption from the same data (for example "11 NEOs today · closest passes inside the Moon's orbit at 0.72 lunar distances", numbers tagged `NASA`; the tint noted in the legend as mood). Identical on phones and under reduced motion (static colours).

Spec sections: Slice 4 ("Daily sky signature and calm palette"), Slice 5 ("Daily factual caption"), Slice 6 (on phones and reduced motion), Stories 9, 39, Principles 2, 4.

**Blocked by:** 10, 12.

**Stops at:** None.

**Where:** local.

**Removes:** Nothing.

**One-way door:** no. Can be dropped alone.

**Builder fit:** narrow for the two pure functions (palette and caption); the tuning of the look needs a person's eye. Standard row or above.

**Size:** S to M.

**Status:** ready-for-agent

- [ ] Tests first: the palette function is deterministic, always returns an entry from the calm list, and no entry is red or within the gold range (the test states the hue bounds); the caption function gives the right sentence for zero, one and many NEOs, with and without a Miss distance inside the Moon's orbit; seen failing before they exist.
- [ ] Runtime check, screenshots of two different days (fixture days are enough): the mood differs, text contrast on the Scene stays at WCAG AA.
- [ ] `./wf check` passes.

## Comments

- 2026-12-06 (connected-system overtakes): wire the sky tint and Earth's rim through one prop or uniform so connected-system 04 and 08 can keep it (08 provides the hook). The pure functions are independent of the layout. The caption's example ("closest passes inside the Moon's orbit at 0.72 lunar distances") stays true in true proportion.
