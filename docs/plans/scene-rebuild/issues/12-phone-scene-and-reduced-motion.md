# 12: Phone Scene and reduced-motion Scene

Parent spec: [../spec.md](../spec.md).

## What to build

Two tiers of the plain Scene (the additions' phone and reduced-motion forms are built in each addition's own ticket, which depends on this one). **Phone** (detected by viewport width and/or coarse pointer): keeps every NEO with its size, speed and order of distance, the tap for true numbers, the Moon's orbit and the legend; drops glow, most of the starfield, trails and fine NEO geometry; caps `dpr` at 1.5. **Reduced motion** (`prefers-reduced-motion: reduce`, read in the browser and re-read when it changes): nothing moves on its own (no NEO motion, no auto-rotation, no pulsing), the visitor can still drag, and the Scene renders on demand (`frameloop="demand"` with `invalidate()`). A phone with reduced motion gets the still, light Scene. Expose the two tier flags in one place so the addition tickets read them from there.

Spec sections: Slice 6 (reduced motion, phone Scene, "Desktop is the showcase", combined tier), Stories 22, 23, Principle 7. Do not build bloom or post-processing: that is the held addition 13 (amped.md), which has no ticket.

**Blocked by:** 10, 11.

**Stops at:** None.

**Where:** local. Needs a phone-width browser and a reduced-motion setting.

**Removes:** Nothing.

**One-way door:** no.

**Builder fit:** broad (rendering performance, judgment). Standard row or above.

**Size:** M.

**Status:** ready-for-agent

- [ ] Tests first: the tier decision as a pure function (viewport width, pointer type, motion preference in; tier flags out), tested for phone, desktop, reduced motion and the combination; seen failing before it exists.
- [ ] Runtime check, desktop and phone width, with screenshots: all NEOs still drawn and tappable on phone; dropped effects gone; with reduced motion on, nothing moves by itself (the builder says how they checked), and toggling the setting live changes it.
- [ ] `dpr` is capped at 1.5 on the phone tier (stated with the line that sets it).
- [ ] `./wf check` passes.

## Comments

- Note from ticket 10 standards review: `CameraFitter` in `src/components/Scene/SceneCanvas.tsx` currently resets the user's orbit and zoom on every viewport resize (such as a phone's address bar collapsing); fix that here so user camera interaction is preserved across resizes.

- Note from ticket 11 review (2026-12-06, left for this ticket, none blocking ticket 11): on a phone the NEO panel (a sheet) does not contain keyboard focus; the sheet covers the Scene and the legend; the Potentially hazardous explanation starts below the fold; the list's "Open panel" button is 26 px tall, under the 44 px touch target.
