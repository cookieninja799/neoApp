# 10: The Scene is the page: full-screen layout, title, date, legend

Parent spec: [../spec.md](../spec.md).

## What to build

The Scene fills the viewport. Everything else is an overlay on it: a short title with the day's date and the last-good label when relevant (moved from the old page text, ticket 05), and an always-visible legend line saying plainly what is drawn ("Sizes and speeds are relative; distances compressed; shapes and directions invented"), with the Moon's ring labelled "Moon's orbit, to scale of nothing else". The page renders inside the framework's root layout, so `<html>` appears once (the page no longer imports and wraps itself in the layout). A day with no NEOs shows Earth, the Moon's orbit and one plain sentence saying so. Page title and description are replaced here only where the rewritten page needs them; ticket 21 finishes metadata.

Spec sections: Slice 5 (layout, overlays, legend, nested-layout fix, "Marking real vs invented values"), Stories 1, 14, 19, 20, 21, 33, Principles 1, 3, 7.

**Blocked by:** 05, 07, 09.

**Stops at:** 11 (a tap does not yet show the true numbers).

**Where:** local.

**Removes:** the card layout and `h-96` card around the Scene, the summary card if any remains, and the page's import of the root layout.

**One-way door:** no.

**Builder fit:** broad (layout and look). Standard row or above.

**Size:** M.

**Status:** ready-for-agent

- [ ] Tests first: a pure function for the overlay's date and source text (live, last-good, snapshot, empty day) tested for each case, so the date shown is never today's when the day is stored; seen failing before it exists.
- [ ] Runtime check with screenshots at desktop and phone widths: Scene fills the screen without scrolling, legend and title legible (WCAG AA), last-good label shown with the stored day's date, an empty day shows the sentence. The builder says what was not seen.
- [ ] The built HTML has a single `<html>` element.
- [ ] `./wf check` passes.

## Comments
