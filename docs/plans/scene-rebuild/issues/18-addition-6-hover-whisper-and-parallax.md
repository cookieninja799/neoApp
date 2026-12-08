# 18: Addition 6: Pointer hover whisper and starfield parallax

Parent spec: [../spec.md](../spec.md). Addition 6 in [../amped.md](../amped.md); story 40.

## What to build

Hovering a NEO on desktop softly brightens its path arc and shows a small floating pill with its name and Miss distance in lunar distances (tagged `NASA`). Moving the pointer across empty space gives the distant starfield a small damped parallax offset. Phones have no hover: a tap highlights the arc and opens the sheet, and dragging gives the same depth. Reduced motion: no parallax and no fade; hover or focus still shows the static pill.

Spec sections: Slice 4 ("Pointer hover whisper and subtle parallax"), Slice 5 ("Pointer hover whisper pill"), Slice 6 (on phones and reduced motion), Story 40, Principles 1, 3, 5.

**Blocked by:** 10, 11, 12, connected-system 04.

**Stops at:** None.

**Where:** local.

**Removes:** Nothing.

**One-way door:** no. Can be dropped alone.

**Builder fit:** broad (feel). Standard row or above. Little of it is pure.

**Size:** S.

**Status:** ready-for-agent

- [ ] Tests first: the pill's text (name and lunar-distance figure with its `NASA` tag) comes from the shared value formatter of tickets 09 and 11 (a test that it does); the damped-offset function is pure, bounded and zero when reduced motion is on, tested; seen failing before they exist.
- [ ] Runtime check, screenshots: hover pill and arc highlight on desktop; tap behaviour at phone width; reduced motion shows the pill and no parallax.
- [ ] `./wf check` passes.

## Comments

- 2026-12-06 (connected-system overtakes): hover targets are screen-space markers; the path arc it brightens is a straight true-speed path or a short drawn line (connected-system 09's trail); parallax moves the camera-attached sky.
- 2026-12-07 (guided-tour overtakes): the hover pill is taken into guided-tour 03, with the phone rule replaced by a tap (the chief of staff's call, 2026-12-07 21:06). Parallax stands.
