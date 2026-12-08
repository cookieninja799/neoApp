# 19: The hint fades once used, and controls show only where they apply

Parent spec: [../spec.md](../spec.md) (`docs/VISION.md` principles 1, 3 and 5). Source: [`docs/research/2026-12-06-tora-apps-visual-clutter.md`](../../../research/2026-12-06-tora-apps-visual-clutter.md), candidate 1; [`...-measured.md`](../../../research/2026-12-06-tora-apps-visual-clutter-measured.md), candidate 5.

## What to build

The user's pick, 2026-12-06 21:37 EST: the chief of staff recommended "take the first three rows into 16 and 18 now, hold the hint fade as a small follow-up, and skip the HUD-hiding and hover ideas", and the user answered "ok recs are fine". This is the held follow-up. The audience is a kid or a layman: a tip they have already used, or a control that does nothing at the stop they are on, is clutter.

- **The orientation hint fades after first use.** Any on-screen line that only tells a visitor how to look around or move along the track (for example "drag to move along the track") shows until the first drag, tap or key press on the Scene or the stops, then fades out over about 0.4 s and stays gone for the visit. It is a separate case from the legend's first line ("Distances in true proportion; markers drawn larger than true size"), which is a fact and always stays. Under reduced motion the hint is simply hidden after first use, with no fade. The hint is still reachable: the readout's "More" button (ticket 16) or the keyboard-help text the readout already carries for screen readers (`KEYS_HINT`, `NEO_VIEW_KEYS_HINT`) is where it is read again, and it is in the page for a screen reader from the start.
- **Controls show only at the stops where they apply.** The ruler controls (ticket 06) and the distance control (ticket 10, as ticket 18 leaves it) are shown only where using them changes the picture: the ruler's panel is already hidden at a NEO view (06's own rule) and this extends it to any stop the builder shows it does nothing at; the distance control is shown at the overview stops, where True and Compressed differ, and not at the Earth stop or a NEO view, where the layout is always true. Everything stays reachable: the control comes back the moment the visitor is at a stop where it applies, and the plain-words note ticket 18 writes ("Earth and NEO views are always in true proportion") stays on screen as part of the legend's line or the stop's caption where the control was, so the fact is not lost when the control goes.
- The builder first looks at what hint text is actually on screen after ticket 16 lands. If none is visible (the hints on `master` at cutting are screen-reader-only), the hint half is a no-op: say so in Comments and do not add a new hint (adding one is the user's call); the controls half is still built.

**Decided without the user:** (2026-12-06, at cutting) the fade length (about 0.4 s, as in tora-apps) and that the distance control hides, rather than disables, at the Earth stop and NEO views. That reverses ticket 18's choice of "show True, disable Compressed and say why", which the user may have wanted; it is the "hide the control" alternative ticket 18 listed, and this ticket exists because the user picked "show only at the stops where they apply". Nothing in this ticket needs an answer before it is built.

**Note on the evidence:** tora-apps' own hint fade was read from its source (`dimTip`) and not seen rendered; the research saw the hint before any touch and no meter at rest, not the fade itself. Check the fade by looking, in the real app.

**Blocked by:** 16. (16 lays out every HUD slot and owns the readout's "More" button; 18, which 16 waits for, owns the distance control's disabled state and note. This ticket changes when those parts show, not where.)

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser at desktop and phone sizes and a person's eye.

**Removes:** The orientation hint after first use; the ruler controls and the distance control at stops where they do nothing.

**Size:** S.

**Status:** wontfix (2026-12-07, folded into guided-tour 03)

Builder: the Assignment's `claude` `sonnet` builder row (a small ticket; the user's standing rule sends only larger tickets to Opus).

Files you own: `SceneHud.tsx` (what shows where, not the layout ticket 16 set), `RulerHud.tsx` and `DistanceModeControl.tsx` (their visibility only; not what they highlight or their note's wording, ticket 18's), a new small pure module and its test for the hint's and controls' visibility rules (for example `hudVisibility.ts`), and the copy file the hint's line lives in. Do not edit `track.ts`, `TrackReadout.tsx`'s layout, `SceneLegend.tsx` or anything inside the canvas.

- [ ] Tests first, seen failing: a pure test of the visibility rule over every stop of a track built for the far and close fixture days and a NEO view: the distance control shows at the overview stops and not at the Earth stop or a NEO view; the ruler controls show where the ruler can run and not at a NEO view; the hint shows before the first interaction and not after, and not again for the visit; a component test that after the first drag, tap or key the hint has `aria-hidden` and no space, and the true-proportion fact is still on screen at a stop where the distance control is hidden.
- [ ] Runtime check at 1280 by 800 and 390 by 844 on both fixture days, looked at: the opening (hint visible), after one tap (hint gone, with the fade caught or said not caught), the Earth stop and a NEO view (no distance control, the true-proportion note on screen), and an overview stop (both controls back). Under reduced motion the hint is hidden without a fade. The builder says what was not seen.
- [ ] Everything stays reachable: how a visitor gets the hint's words back, and that Tab reaches the controls again at the stops where they show; how you checked.
- [ ] `./wf check` passes.

## Comments

- 2026-12-06 (21:37 EST): cut by a subagent of the chief of staff from the user's pick of the tora-apps clutter research, after reading tickets 06, 16 and 18 and `grep` of `src/components/Scene` and `src/lib/scene` for hint text (only screen-reader-only hints found: `KEYS_HINT`, `NEO_VIEW_KEYS_HINT` and the controls' own `sr-only` hint ids). Not checked: whether ticket 16's landing leaves any visible orientation hint, which is why the first bullet has a no-op case.
- Not adopted (the user's pick, 2026-12-06): hiding the whole HUD while a panel is open; hiding a label's distance until hover; scan lines, vignette and glow. Do not re-propose them.
- 2026-12-07 (guided-tour overtakes, decided by the chief of staff on the user's words, `docs/agents/wiki/guided-tour-2026-12-07.md`): Status `wontfix`. Folded into guided-tour 03: controls only where they apply live in the dim line; the hint fade has nothing to fade.
