# 26: The developer bundle from the awwwards audit

Parent spec: [../spec.md](../spec.md) (`docs/VISION.md` principle 7, and the reduced-motion line "reduced motion gets a still one"). Filed from fix 4 of the awwwards audit, `docs/research/2026-12-08-awwwards-audit/findings.md` (on `master` at `b7bace1`; read it for the measurements and shots, they are not retyped here). The audit found no open ticket for any item below. This ticket also holds the four gaps `.agents/skills/awwwards/NEOAPP.md` names (no skip link, no `og:image`, no 404 page, no reduced-motion rule in `globals.css`): they are items 3 and 4 here and are not filed separately.

## What to build

The audience is a visitor on a phone, a visitor who asks for reduced motion, a keyboard or screen-reader visitor, and anyone who shares the link. Nothing here changes the design. The audit expected usability to go from 5.4 to about 6.4.

Nine small fixes, each with its place and the skill's rule, numbered as in the audit's table (which starts at 1). (The audit's row 1, applying the tier's pixel-ratio cap and `frameloop` to the canvas, is already owned by scene-rebuild 12, whose "`dpr` is capped at 1.5" box and `frameloop="demand"` wiring are still open and waiting for the canvas; it is not repeated here. Measured: ratio 2 on a phone at 3, frame loop `always` under reduced motion. `.agents/skills/awwwards/NEOAPP.md` line 18 wrongly says both are applied: correct it with that ticket.)

2. **Stop Earth and the Moon turning under reduced motion** (`Earth.tsx:54`, `MoonOrbitRing.tsx:48`; the Moon's orbit group also moves).
3. **A skip link**, first in the Tab order (`SceneLoader.tsx`), and a `prefers-reduced-motion` rule in `globals.css`.
4. **Share image, `theme-color` and a `not-found.tsx` in the app's own design with a way back** (`src/app/layout.tsx`, `src/app/`). Scene-rebuild 21 says "add Open Graph metadata if cheap" and is `ready-for-agent`: at triage decide whether its line or this item owns the share image.
5. **Phone layout shift of 0.07** (target under 0.05) when the bottom overlay changes height about 8 s in (`SceneHud.tsx`, `TrackReadout.tsx`).
6. **Earth's texture as WebP or AVIF, preloaded.** `earth-blue-marble.png` is 435 KB and finishes loading at 10.4 s on Fast 3G (`public/textures`, `Earth.tsx`). Keep the NASA credit on the texture.
7. **The three ring labels overprint at the Earth stop** (`RulerLayer.tsx` or `SceneLabels.tsx`).
8. **A handler for a lost WebGL context** (none in `src`; `SceneCanvas.tsx`, `sceneAvailability.ts`).
9. **The numeric id is read aloud in the light chips** ("3754386, worked from NASA's Miss distance"), `RulerLayer.tsx:283`.
10. **The six rock labels' accessible names should contain their visible text** (visible "14.2 LD", name "14.2 lunar distances"; Lighthouse `label-content-name-mismatch`; `SceneLabels.tsx`).

Not in this ticket: the cold load of 414 KB compressed JavaScript against a 250 KB target, and small phone tap targets and text sizes. Guided-tour 03 covers the tap areas; the text sizes belong to ticket 25; the JavaScript size needs its own look at triage.

**This ticket waits.** The user said on 2026-12-08 that the art-direction spec starts "after tour" (guided-tour 01 to 05 landed). This bundle does not depend on the art direction, but it was filed with the rest of the audit's work and the user has not triaged it: it is not ready to build. At triage it may be split (items 2 and 8 are the Scene's; 3, 4, 9 and 10 the page's).

**Blocked by:** None. (Item 5 and item 7 touch files guided-tour 01 to 05 change: build them after the tour has landed.)

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Items 2, 5, 6 and 7 need a browser; the audit's tool setting is in `docs/agents/environments.md`, "Audit tool".

**Removes:** Nothing.

**Size:** L (split at triage).

**Status:** needs-triage

- [ ] Triage: the user decides the split and the order.
- [ ] Tests first for each item that has logic (the tier values reach the canvas; reduced motion stops the two objects; the labels' names contain their visible text), seen failing.
- [ ] A re-run of the audit's "Measured" rows for the items touched, with the numbers in Comments.
- [ ] `./wf check` passes.

## Comments

- 2026-12-08 (filed by an agent for the chief of staff, from the audit on `master` at `b7bace1`): `needs-triage`, not read by the user. Checked against `docs/plans/` that no open ticket covers these items: guided-tour 03 covers tap areas and hidden names only; connected-system 22 and 23 cover the rock; scene-rebuild 12 (phone Scene and reduced motion, `ready-for-agent`) owns the pixel-ratio cap and the frame loop, so that audit item is left out: its tier function is built and the canvas wiring is not. Scene-rebuild 21 mentions Open Graph metadata "if cheap" (item 4).
