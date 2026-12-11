# 24: At a NEO view some rocks are lit head-on and flat, others are backlit; prototype C's rock always had a lit and a dark side

Parent spec: [../spec.md](../spec.md) (beat 4, "Beside a rock"). Filed from [the first-prototype coverage check](../../../research/2026-12-11-prototype-coverage.md), row 4 and "No ticket yet" 1, on the user's 2026-12-11 word that art direction waits until `master` covers the first prototype ([wiki](../../../agents/wiki/art-direction-2026-12-08.md), last section).

## What to build

What was seen (the research's screenshots, headless Chromium, 1280 by 800 and 390 by 844): the close-day rock has a lit and a dark side. On the far day the closest rock (`fx-far-1`) is lit head-on and reads flat grey in every frame; `fx-far-2`, `fx-far-3`, `fx-far-4` and `fx-close-3` are backlit, mostly dark. The user said on 2026-12-08 the rock "is really dark" (guided-tour 05 Comments).

Prototype C (`git show prototype-scale:src/components/Scene/prototype-scale/VariantC.tsx`, `HeroAsteroid` at line 97): a key sun (intensity about 3.6) with ambient about 0.07, so every rock showed a lit and a dark side, and a drag moved the dark side into view.

Why it happens: `src/components/Scene/sceneLightRig.ts` aims the NEO-view key light strictly along `SUN_DIRECTION` (so it matches Earth's shader), and guided-tour 05 places the camera so that Earth is in frame ("earth wins", 2026-12-07 23:11 EST). Where the camera sits between the rock and the sun, the rock is flat; where the camera looks toward the sun, it is backlit. Connected-system 17 left the placement to 05, and 05 left the lighting to 17; neither owns it. A camera-relative key light was tried and withdrawn (the header comment of `sceneLightRig.ts`: the sun always comes from `SUN_DIRECTION`).

Wanted: at every NEO view on both fixture days, the rock shows a visible lit side and a visible dark side, with Earth still in frame and the sun's direction still true. Options for the builder to weigh (log the choice): a stronger cool rim or fill from the side the key does not reach (`NEO_VIEW_FILL_LIGHT_*` in `src/components/Scene/constants.ts`), a small, labelled-in-code nudge of the camera's azimuth around the rock (not of Earth's direction, principle 3), or a raised ambient floor on backlit rocks only. Do not move the sun or Earth.

**Blocked by:** None.

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser and a person's eye beside prototype C.

**Removes:** Nothing.

**Size:** S to M.

**Status:** ready-for-agent

Triage note: the bar is "a lit side and a dark side on every rock", reached with a fill or rim, not by moving the sun; that is what prototype C showed and what the user's "really dark" asked for. If triage finds a backlit rock with only a thin rim should be accepted when Earth is in frame, raise it with the user then.

Files you own: `src/components/Scene/sceneLightRig.ts` and `sceneLightRig.test.ts`, `src/components/Scene/constants.ts` (the NEO-view light constants only), `src/components/Scene/SceneLights.tsx`. Not the camera pose in `track.ts` unless the option chosen needs it, and then say so.

- [ ] Tests first, seen failing on `master`: a pure test in `sceneLightRig.test.ts` that for each NEO of both fixture days the rock's lit-side and dark-side brightness (key N·L at the camera-facing hemisphere, plus fill) differ by at least a stated ratio and the dark side is above a stated floor.
- [ ] Runtime check, looked at, far and close day, 1280 by 800 and 390 by 844, every fixture NEO (`fx-far-1` to `4`, `fx-close-1` to `3`): each rock has a lit and a dark side; Earth and the Moon still in frame; screenshots and a README in `docs/plans/guided-tour/runtime-checks/`. Seen beside prototype C's `full-proto-c-1280_01-t5.png` and `full-proto-c-1280_02-drag-right.png`.
- [ ] `./wf check` passes.

## Comments

- 2026-12-11 (triage, for the chief of staff): Prototype gap (coverage row 4), the biggest one still without an owner. Decided without the user: the bar is a lit side and a dark side on every rock, with the sun's direction and Earth's place unchanged; the builder tries the fill or rim in `NEO_VIEW_FILL_LIGHT_*` first (no camera nudge), because it is the smallest change and the easiest to walk back. The ticket's own triage note stands: if a backlit rock with only a thin rim must be accepted to keep Earth in frame, ask the user then.

- 2026-12-11 (filed by an agent for the chief of staff, from the coverage research): `needs-triage`, not read by the user. The user's art-direction wait means this is about matching the first prototype, not choosing a look.
