# 25: A type and colour system for the overlay

Parent spec: [../spec.md](../spec.md) (`docs/VISION.md` principles 3 and 7). Filed from fix 2 of the awwwards audit, `docs/research/2026-12-08-awwwards-audit/findings.md` (on `master` at `b7bace1`; read it for the shots and the evidence, they are not retyped here). The audit found no open ticket that covers this: guided-tour 03 covers the clutter (hidden names, one dim line, summoned numbers, 44 px tap areas), not the type and colour underneath.

## What to build

The audience is the visitor looking at the landing frame. Today it reads as a monitoring tool: one typeface (Inter, default weights, `src/app/layout.tsx`) at eight sizes (9, 10, 11, 12, 14, 16, 18 and 24 px) picked per component with no ratio, eight bordered boxes, and a sky-blue accent that does five jobs (NASA tag, selected stop, link, focus, slider). The audit scored the type system 4.5 and consistency 5.0 of 10.

What the audit's evidence points at, as a starting list for triage, not a spec:

1. **Type roles, not sizes.** A short list of named roles (for example: a reading line, a label, a number, a caption), one scale with one ratio, at most three levels of emphasis in view. A second face only if it has a job (such as the numbers); a second face through `next/font` adds no package but is a design decision.
2. **Colour with one accent per job.** The accent carries one job; the NASA and drawn tags stay (Vision principle 3) and may become quieter, not gone.
3. **Tokens in one place** (`tailwind.config.ts`, `src/app/globals.css`), then each overlay component uses them: `SceneLoader.tsx`, `TrackReadout.tsx`, `RulerHud.tsx`, `DistanceModeControl.tsx`, `SceneLegend.tsx`, `NeoViewHud.tsx`, `NeoPanel.tsx`, `AccessibleNeoList.tsx`. `globals.css` still holds an unused light theme from a component kit, which goes.
4. **Limits from the Vision:** body text stays readable for a layman; the phone is not left with 11 to 12 px text (571 of 612 visible characters at 12 px or smaller on a 390 px phone today).

The audit expected type 4.5 to 7, and layout and craft up about a point each. It also said reaching 7 overall needs art direction beyond any open ticket.

**This ticket waits.** The user said on 2026-12-08 that the art-direction spec starts "after tour" (guided-tour 01 to 05 landed; see `docs/agents/wiki/awwwards-audit-2026-12-08.md`). A short art-direction spec settled with the user in a `/grill-with-docs` session, with one or two throwaway prototypes of the landing frame, comes first and may replace or reshape this ticket. It is not ready to build.

For the user at triage: may the overlay get a second typeface for its numbers, and should the NASA and drawn tags become quieter? Recommended: yes to both, if a layman can still tell NASA's numbers from drawn ones. (A second font goes through `next/font` in `src/app/layout.tsx`.)

**Blocked by:** guided-tour 03 (it removes boxes first; the type system is then fitted to what is left).

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs screenshots at 1440 by 900 and at phone sizes.

**Removes:** Nothing yet. At triage: the unused light theme in `globals.css` and the per-component font sizes the roles replace.

**Size:** L.

**Status:** needs-triage

- [ ] Triage: the user decides whether this becomes the art-direction spec's ticket, is split, or is dropped.

## Comments

- 2026-12-08 (filed by an agent for the chief of staff, from the audit on `master` at `b7bace1`): `needs-triage`, not read by the user.
- 2026-12-08 (the user, to the twenty-second chief-of-staff session): "the hud is still very not visually pleasant yet". And on the look: "as for art direction im leaning towards like a modern low poly kinda like outer wilds but more low poly. the typography font and like ui stuff im like jetbreains nerdfont and similar style and spacing as like omarchy widgets like [image 10]". Recorded by a records subagent; boxes and Status unchanged. This ticket owns the type and colour half of the gripe (the box count is guided-tour 03's). The user's words answer this ticket's "For the user at triage" question about a second typeface in part (a monospace face for the whole overlay, not only the numbers); the user said "leaning", so it is input and not a decision. The style reference, image 10 (an Omarchy Wi-Fi widget), is described in [the art-direction page](../../../agents/wiki/art-direction-2026-12-08.md). The ticket still waits for the art-direction spec ("after tour"); whether these words move that earlier was not asked.
- 2026-12-08, 11:17 EST (the user, to the twenty-second chief-of-staff session; this overtakes the "before guided-tour 02 and 03" yes given about ten minutes earlier): "i think the real art direction decsion become more clear after we finsih up the guided tour tickets and all the other gripes then itd be easier to lokcin a art direction". Recorded by a records subagent; boxes and Status unchanged. Reading (the chief of staff's, unconfirmed): this ticket waits for the art direction, which is decided after the guided-tour tickets and the other gripes. See [the art-direction page](../../../agents/wiki/art-direction-2026-12-08.md).