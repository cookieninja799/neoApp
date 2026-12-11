# 16: Ticket 02's non-blocking review notes: four unguarded or stale spots in the captions, and two gaps in its runtime check

Parent spec: [../spec.md](../spec.md) (beat 2). Filed from the last re-reviews of ticket 02 (`bc12d7c`, fix round 4; landed on `master` as `e68d2f8` after a clean rebase), read in the pc-coord7 report [../../../agents/handoffs/briefs-2026-12-09/pc-coord7-report.md](../../../agents/handoffs/briefs-2026-12-09/pc-coord7-report.md), section "To file (non-blocking, from both re-reviews)", and the standards re-review in the pc-coord5 report ([../../../agents/handoffs/briefs-2026-12-08/pc-coord5-report.md](../../../agents/handoffs/briefs-2026-12-08/pc-coord5-report.md)). Both re-reviews had 0 blocking findings. Line numbers are as of `e68d2f8`.

## What to build

The audience is the next agent who edits the tour's captions.

1. **Standards (`gt02-std5`), four nits.**
   1. Keeping a held, still-clear, not-first place is unguarded: the mutation at `src/lib/scene/tourCaptions.ts:441` survives every test. Add a test it fails.
   2. The fake window ignores the capture flag (`fakeDom.testutil.ts:228`): dropping `{capture:true}` from `removeEventListener` in `dispose()` passes every test, and in a real browser would leak six listeners. Make the fake honor the flag, and show the mutation failing.
   3. The Earth beside → bottom allowance is unused and the comment at `tourCaptions.test.ts:589-592` is stale. Remove or use it; fix the comment.
   4. A stale `notDrawn` set could suppress Earth's caption after a replay on a resized window (`TourCaptions.tsx:249`; found by reading, not run). Reproduce it first (replay beat 2 after a resize); fix only if it reproduces, and say which in Comments.
2. **Spec (`gt02-spec5`), the runtime check's gaps.**
   1. On 667 by 375 and 640 by 360, Earth's caption first shows at about 3 s, not "near the start" (ticket 02's first criterion). The user looked at 02 on a dev server on 2026-12-09 after being told of it, and said it was worth landing, so the behavior stays. What is missing is a check: `check.mjs` asserts neither "within 2 s" nor "on screen as long as at 1280 by 800 less 0.5 s". Add an assertion for the behavior as landed (first visible no later than the first moment a place clear of the disc exists, as the unit test already checks), so a regression shows.
   2. The moon-steps check covers only two sizes, on the driven clock. Widen it to the sizes the size section already uses.
3. **Left by the builder for the chief of staff to file** (ticket 02's Comments, last line): `TourCaptions.tsx` repeats `readDrawnCompressed` and its 0.01 threshold, as `TrackReadout` and the tour's compressed label have them, and keeps its own copy of the `NasaTag` chip. Use one of each.

**Blocked by:** None (ticket 02 is on `master`).

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Item 2 needs a browser and the runtime check.

**Removes:** The duplicate `readDrawnCompressed` and `NasaTag` copies in `TourCaptions.tsx`.

**Size:** S.

**Status:** ready-for-agent

Builder: the Assignment's `claude` `opus` builder row built 02 and knows the files; a `sonnet` row fits a ticket this size.

Files you own: `src/lib/scene/tourCaptions.ts` and its test, `src/components/Scene/TourCaptions.tsx` and its tests, `fakeDom.testutil.ts`, the shared homes of `readDrawnCompressed` and `NasaTag` (only to import them), and `docs/plans/guided-tour/runtime-checks/` for ticket 02 (README and `check.mjs`). Do not change what a visitor sees, except item 1.4 if it reproduces.

- [ ] Items 1.1 and 1.2: each mutation seen failing a test (named in Comments).
- [ ] Item 1.4: reproduced or not, said in Comments.
- [ ] Item 2: the new runtime assertions pass on the full run, and fail when the Earth caption's wait is lengthened by a second.
- [ ] `./wf check` passes.

## Comments

- 2026-12-11 (triage, for the chief of staff): Ready: it names files, items and the mutation checks; the visitor sees nothing except possibly item 1.4 (reproduce first, as the ticket says). Item 3's duplicates are still present (`TourCaptions.tsx:42` and `:51`, `TourHud.tsx:271`, `TrackReadout.tsx:36`). Not parity; small, test-only and cleanup. Decided without the user: the single home for `readDrawnCompressed` and `NasaTag` is the file that owns them today (`TrackReadout.tsx` for the tag), exported and imported by the others.

- 2026-12-09 (filed by the chief of staff, thirtieth session, after landing 02 as `e68d2f8`): sources are the two reports named at the top, not rerun by this session. Left at `needs-triage` because nothing here is something a visitor sees, except item 1.4, which nobody has seen.
