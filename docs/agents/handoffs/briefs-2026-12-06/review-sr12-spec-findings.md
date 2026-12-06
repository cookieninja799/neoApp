Sonnet 5.5 (claude-sonnet-5-5), Spec axis, scene-rebuild-12 from master, ticket 12.

Scope check: the diff touches 5 files: the ticket, `src/lib/scene/tier.ts`, `tier.test.ts`, `useSceneTier.ts`, `useSceneTier.test.tsx`. Nothing under `src/components/Scene/` and not `SceneLoader.tsx`. The scope the narrowing asked for (new files only, no wiring) holds. Tests: `npx vitest run src/lib/scene` gives 103 passed; the ticket's counts (10 and 4 tests) match.

Findings, most severe first:

1. Unticked `./wf check` box is not explained in the ticket's Comments.
   - File: docs/plans/scene-rebuild/issues/12-phone-scene-and-reduced-motion.md:30 (the box), :38-43 (the Comments).
   - Ticket line: "- [ ] `./wf check` passes."
   - Comments explain the runtime-check box, the `dpr` box and the `frameloop` wiring (line 39). They never say whether `./wf check` was run on this slice, or why the box stays open. The brief asks that every unticked box be explained. Three of the four are; this one is not. Fix: say whether check passed on the slice, or that it waits for the wiring.

2. (Nit) The `dpr` and `frameloop` values exist only as a derived field, not as the constants the narrowing describes.
   - File: src/lib/scene/tier.ts:49-59, 83-89.
   - Narrowing: "the `dpr` cap and `frameloop="demand"`". `PHONE_DPR_CAP` and `DESKTOP_DPR_CAP` are exported constants. `frameloop` is only a field of the resolved tier. This works, and a consumer reads `tier.frameloop`. It is noted only because the brief says "dpr/frameloop constants".

3. (Nit) `allowsAutoMotion` in `SceneTier` always equals `!reducedMotion`.
   - File: src/lib/scene/tier.ts:58-59, 88.
   - The ticket asks for "the two tier flags" (phone, reduced motion). The extra field is derived, and the tests may pin it. It is minor scope growth, not a defect.

Requirements that hold:
- The tier decision is a pure function (viewport width, pointer, motion in; flags out), tested for phone, desktop, reduced motion and the combination (tier.ts:78).
- Phone tier is OR of narrow viewport and coarse pointer (spec: "viewport width and/or coarse pointer").
- `dpr` cap is 1.5 on phone (tier.ts:27, 86).
- Reduced motion maps to `frameloop: "demand"` (tier.ts:87).
- The browser hook re-reads on resize and on both media queries' `change` (useSceneTier.ts:99-123), and is safe on the server.
- The first box (tests first) is ticked and the Comments say tests were seen failing.
- The remaining acceptance boxes (runtime check, `dpr` applied, wiring) are correctly left open and are explained, apart from finding 1.
- The three "Decided without the user" notes (768 px breakpoint, desktop cap 2, server default) are recorded.
