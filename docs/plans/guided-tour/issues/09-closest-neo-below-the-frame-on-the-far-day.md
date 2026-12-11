# 09: Far day, compressed, 1280 px wide: the closest NEO is below the frame at "All of today's NEOs"

Parent spec: [../spec.md](../spec.md) ("What a visitor sees in each beat"; `docs/VISION.md` principle 3). Found by the runtime check of guided-tour 03 or 02 (2026-12-08, handoff `docs/agents/handoffs/2026-12-08f-chief-of-staff.md`, to-do 4).

## What to build

What was seen: on the far fixture day, with distances compressed, at 1280 px wide, the closest NEO (`fx-far-1`) is below the frame at "All of today's NEOs". The view does not show the NEO the tour calls the closest.

Wanted, for triage to shape: the framing for "All of today's NEOs" keeps the closest NEO in view at 1280 by 800 on the far day, compressed and not.

**Blocked by:** guided-tour 02 and 03 landed.

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser.

**Removes:** Nothing.

**Size:** S.

**Status:** needs-triage

- [ ] Tests first, seen failing: the framing keeps `fx-far-1` inside the frame (a pure framing test if the fit is pure).
- [ ] Runtime check at 1280 by 800 and 390 by 844, far fixture day, compressed.
- [ ] `./wf check` passes.

## Comments

- 2026-12-11 (triage, for the chief of staff): Missing: a fresh look. Seen 2026-12-08 before guided-tour 02, 03 and 15 landed and connected-system 15 changed the overview framing; recheck `?fixture=far` at 1280 by 800 on `master` and say in Comments whether `fx-far-1` is in frame. If it is, close as overtaken; if not, the ticket is ready (a pure framing test).

- 2026-12-08 (filed by an agent for the twenty-seventh chief-of-staff session, from handoff 2026-12-08f to-do 4): `needs-triage`, not read by the user. The review that saw it is not named in the handoff. Not run by the filer.
