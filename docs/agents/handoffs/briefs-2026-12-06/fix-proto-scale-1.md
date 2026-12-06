You are the Builder, in a fix round on the same throwaway prototype: read your card at docs/agents/roles/builder.md and the original brief `docs/agents/handoffs/briefs-2026-12-06/build-proto-scale.md` again. Same branch `prototype-scale` (this worktree, never merged), same rules. The user looked at your three variants on a running dev server and the chief of staff looked at the screenshots. Below is what to change.

## Direction to keep in mind

The user does not see A, B and C as alternatives. They are three moments of one connected system in true proportions (pull back, light ruler, view from a rock). Do not merge them now; but make each one show what it is for, which needs a day where NEOs are not all far away.

## 1. A fixture day with close passes (all variants)

The snapshot day has every NEO at 104 to 124 lunar distances (LD). That hides what A (pull-back across the range) and C (stepping nearest to farthest) are for.

- Add a fixture day, chosen by a URL parameter: `?day=close` (combines with `?variant=`). No `day` param keeps today's snapshot day unchanged.
- About five NEOs spread across the range, roughly 0.4, 3, 12, 45 and 110 LD, with varied sizes (from a few meters to a few hundred meters) and one flagged Potentially hazardous (inform, do not alarm: no red, no pulsing). Give them plausible but invented designations and speeds, all computed consistently (miss distance km from LD, light travel time, etc.).
- Reachable from the PROTO switcher: a second control next to the variant buttons, "Snapshot day / Invented close day", that keeps the current variant.
- Clearly labelled on the page as an invented demo day, not NASA's data (VISION principle: the page says what is invented): a visible line in the legend or the date area, in every variant, whenever `day=close` is on. Tag each NEO's numbers as invented there too.

## 2. Variant A, "Pull back"

- The opening frame shows a thin horizontal line across the full width through Earth (probably the Moon's orbit seen edge-on). It reads as a glitch. Fix or fade it at close range, so the opening frame is just Earth.
- The settled overview must show and label ALL of the day's NEOs. On the snapshot day, 2013 XF4 at 123.8 LD is out of view: frame the overview to the farthest NEO with some margin, on both days.

## 3. Variant B, "Light ruler"

- Find and fix the cause of the Next dev overlay's "4 Issues" badge (you suspected drei's `<Html>` under React 19), or say exactly why it cannot be fixed (name the warning, the component and the library version). Replacing `<Html>` with plain DOM overlays positioned from the projected point is acceptable.
- Style the NEO list's scrollbar (thin, dark, matching the page) and stop its fourth row being cut off at 1280x800.

## 4. Variant C, "From the rock"

Nothing required beyond working with the fixture day, where stepping nearest to farthest should now visibly shrink Earth (0.4 LD to 110 LD). Check that it does, and that the 0.4 LD rock and the caption read right.

## Same rules as before

- Commit on `prototype-scale` with messages starting `Prototype scale: `. Do not push, merge or land.
- `npx tsc --noEmit -p .` and `npm run build` must pass.
- Look at each variant on BOTH days (`?variant=a|b|c` with and without `&day=close`) in a real WebGL headless screenshot at 1280x800: opening, mid-way and settled for A; and one or two for B and C. Save them outside the repo and give the paths.
- Use a port other than 3000 and 3001 for your dev server (3001 is used elsewhere) and stop your server afterwards.
- One shell command per call. Do not touch `.env.local`, `.claude/settings.json`, docs/VISION.md or `.agents/`.
- Say plainly what you could not fix or see, and what still looks wrong.

End with the done line (`DONE builder proto-scale: …`) and the screenshot paths, the commit hash, and the URLs for both days.
