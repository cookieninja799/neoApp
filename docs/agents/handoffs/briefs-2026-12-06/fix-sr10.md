Fix round for ticket 10 on branch scene-rebuild-10 (your commit 2ad52d2). The spec review (Claude Sonnet) found two blocking items. The standards review has not run yet and will read your fix commit. One new commit, prefix `Scene rebuild 10: `; do not amend.

Blocking:
1. Phone default view. In your own sr10-phone.png (390×844) only two of the four NEOs are inside the frame and the Moon's orbit runs off both sides; your report did not say so. The default view must show Earth, the whole Moon's orbit and every NEO of the day at a phone width and at a desktop width. Fit the camera to the viewport's aspect (distance or field of view chosen from the aspect ratio and the farthest drawn NEO), in `src/components/Scene/`, with the fitting math as a pure function with tests if it is more than one line. Do not change `src/lib/scene/values.ts`. Ticket 12 owns phone performance and reduced motion: stay out of those. Check that no NEO in the default view sits under the title card, the list button or the legend at either width; if one must, say which.
2. The empty day was never seen. Render a day with no NEOs in the browser (a temporary local stub you do not commit is fine; say how you did it) at both widths and screenshot it: Earth, the Moon's orbit and the one sentence together. The sentence sits at `top-24 sm:top-28`: with the stored-day notice the title card is taller on a phone, so check they do not collide, and fix it if they do.

Decided by the chief of staff, no change wanted:
- The Moon's orbit label stays in the legend line. Add one line under the ticket's `## Comments`: `Decided without the user: the Moon's orbit label sits in the always-visible legend, not on the ring (chief of staff, 2026-12-06).`
- The legend's "Potentially hazardous" entry and the title and description in `src/app/layout.tsx` stay. Add a line under ticket 21's `## Comments` (docs/plans/scene-rebuild/issues/21-*.md) saying ticket 10 already replaced the title and description, so 21 checks them instead of redoing them.

Also answer in your report, without changing code unless it is one or two constants: after the fit, how many pixels across is Earth at 1280×800 and at 390×844? The user has called Earth small three times; with all NEOs in frame it may have to stay small, and the user decides that, so give the numbers and the screenshots.

New screenshots: desktop, phone, empty day at both widths, saved outside the repo, paths in the report. Say what you did not see. Then `./wf check`, and your done line. Do not push, merge or land. One shell command per call.
