# 22: Earth's size in the default view

Parent spec: [../spec.md](../spec.md).

## What to build

Filed 2026-12-06 by the chief of staff. The user has said three times that Earth looks small in the default view. On 2026-12-06 they decided: "land 10 as is, earth size gets its own ticket".

Ticket 10 added a camera fit by viewport aspect (`CameraFitter` in `src/components/Scene/cameraFit.ts`, commits 2ad52d2 and f353a85) so that Earth, the whole Moon's orbit and every NEO of the day are in frame. With it, Earth is about 46 px across at 1280x800 and about 56 CSS px at 390x844, with much empty space around the Scene. Before the fit it was about 70 px at 1280x800, with NEOs out of frame on a phone. The spec review of ticket 10 required every NEO of the day in the default view, so the fix is not to drop NEOs from view.

The outcome wanted: Earth is clearly readable as the subject of the default view at desktop and phone widths, while every NEO of the day and the whole Moon's orbit stay in frame and the legend stays true ("Sizes and speeds are relative; distances compressed; shapes and directions invented"). The method is the builder's. Where to look: how Earth's drawn size and the compression of distances are set in `src/lib/scene/values.ts` (how far the farthest NEO is drawn relative to Earth's radius, which sets how far the camera must back off), or a tighter fit margin in `cameraFit.ts`, or both. Sizes stay relative and distances stay compressed; if the change makes the legend's words untrue, the legend changes with it (and says so in the report).

Files this ticket owns: `src/lib/scene/values.ts` and its test, `src/components/Scene/cameraFit.ts` and its test, and `Earth.tsx` / `constants.ts` in `src/components/Scene/` only if Earth's drawn radius lives there. Files ticket 12 owns, which this ticket does not touch: the tier decision and its flags (the one place the phone and reduced-motion flags are exposed), the `dpr` cap and `frameloop` in `SceneCanvas.tsx`, and the phone-tier drops in `Starfield.tsx` and `NeoObject.tsx` (glow, trails, fine geometry). Ticket 12 follows this one and reads the camera fit as it stands then. If the builder finds the change needs one of ticket 12's files, it stops and says so in a Comment instead of editing it.

Spec sections: Slice 4 (compressed distances, Earth and the Moon's orbit), Slice 5 (legend, "Marking real vs invented values"), Slice 6 (phone Scene), Stories 1, 19, 20, Principles 1, 2, 3, 7.

**Blocked by:** 10.

**Stops at:** None.

**Where:** local. Needs a browser for the screenshots at both widths.

**Removes:** Nothing.

**One-way door:** no.

**Builder fit:** broad (look and judgment). Standard row or above, with a browser screenshot check at both widths.

**Size:** S to M.

**Status:** wontfix (superseded 2026-12-06 by connected-system 05 and 10)

- Answered (user, 2026-12-06, via connected-system question 4, "Compressed, Earth 15%+"): Earth's width is at least 15% of the shorter side in the compressed overview, with every NEO and the Moon's orbit in frame; the number moved to connected-system 10. The question as asked: (2026-12-06, from the chief of staff) How big should Earth be when the page opens? Proposed: Earth's width is at least 15% of the screen's shorter side, so about 120 px on a 1280 by 800 screen and about 59 px on a 390 by 844 phone, with every NEO of the day and the whole Moon's orbit still in view. For comparison it is about 6% on desktop today and about 14% on the phone; before the camera fit it was about 9% on desktop. Recommended: 15%. (The ticket's minimum Earth diameter share; the builder reads the number from the answer, and if 15% cannot be reached without a NEO or the Moon's orbit leaving the frame, reports the largest share that holds.)
- [ ] Tests first: a pure test on the values and camera fit that, for a day with the farthest NEO the data allows and for a day with only near NEOs, at a desktop aspect and a phone aspect, projects Earth's drawn diameter and every NEO and the Moon's orbit into the viewport, and asserts that Earth's diameter is at least the confirmed share of the shorter side and that every NEO and the whole Moon's orbit are inside the frame; seen failing before the change.
- [ ] Earth's diameter share is stated in the report for both widths, measured from the screenshots, next to the numbers above.
- [ ] Runtime check with browser screenshots at 1280x800 and 390x844: Earth clearly the subject, every NEO of the day and the Moon's orbit in frame, the title, date and legend overlays not covering Earth. The builder says what was not seen.
- [ ] The legend is still true after the change (sizes relative, distances compressed, shapes and directions invented); any change to its words is named in the report.
- [ ] `./wf check` passes.

## Comments

- Superseded 2026-12-06 by connected-system 05 (the opening frame, where Earth is large) and 10 (the compressed overview, with this ticket's projection test and its 15% share). Reason: Earth at 15% with every NEO in frame is impossible in true proportion.
