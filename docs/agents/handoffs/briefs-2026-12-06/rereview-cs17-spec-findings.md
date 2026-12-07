# Spec re-review: ticket 17, fix round 7ecf302 (branch connected-system-17)

Read: `git diff 10333a1..connected-system-17` (code, tests, ticket Comments), the README, and the retaken PNGs by path: `desktop-close-hazardous`, `phone-close-hazardous`, `desktop-far-hazardous`, `phone-far-hazardous`, `desktop-far-ruler-today`, `desktop-close-ruler-mid`, `phone-far-ruler-today`, `phone-close-ruler-mid`. Not opened: the other four ruler shots. `./wf check` passed, 404 tests (builder; not rerun).

## 1. Hazardous rock: a weak pass (improved, still murky)

Ticket wording: "the hazardous rock distinct and calm", "craters and ridges visible, a lit side and a dark side ... not pale".

What the shots show now:
- `desktop-close-hazardous` (fx-close-3): a dark olive-brown rock with a lit rim along the top-right edge and a soft darker bowl at the bottom. It is a rock, and the warm colour reads. No crater is clearly visible; the surface is a smooth dark mass.
- `phone-close-hazardous`: the same, a dark brown rock with a pale rim on the upper right. Surface detail not readable.
- `desktop-far-hazardous` (fx-far-2): dark brown, a faint ridge or two, a pale rim top-right. Reads as a rock, not as cratered.
- `phone-far-hazardous`: the clearest of the four: a warm rim crescent on the upper right, body dark and flat.

So it is no longer a black hole in the sky (the first review's failure), it is distinct from the grey rocks by colour, and calm. But the README's claim of "visible ridges ... cratered rocks" is not borne out: I cannot see craters on any of the four, and the body is murky, not lit. Against "craters and ridges visible" this is a weak pass. The rock is half behind the card in the desktop shots (ticket 18's), which hides more.

The price paid is a ticket number. The fix raised the NEO-view fill from the ticket's "faint ... about 0.22" to 0.65, and the position from straight behind to `[-12, 8, -22]`, colour `#c8dcf2`; ambient 0.07 to 0.08. 0.65 is the overview fill's own value (and three times the ticket's), so at a NEO view the "faint cool fill" is no longer faint, and the "dark side" the ticket wants is a fill-lit side. The ticket text and its builder line (`Decided without the user:` for the colours) are not updated for the intensity: the README and fix-round Comment mention it, but the ticket's "What to build" still says about 0.22. This is a judgement the user should make, not the builder: either accept the brighter fill, or accept a darker hazardous rock at fx-close-3, which the ticket's own physical setup (sun behind the rock from this camera) produces. Non-blocking, but it goes to the user.

## 2. Pulse: still not visible in the shots (BLOCKING)

Ticket: "the pulse visible as a soft glow at the Today stop and mid-travel, no flash"; the README says every shot shows "the expanding blue-white wavefront ... concentric with the 10 LD / 100 LD rings".

The shots do not show it:
- `desktop-far-ruler-today` and `desktop-close-ruler-mid`: the 10 and 100 LD rings, the Moon ring, labels. No bright edge, no inward glow anywhere. The only bright arc is the Earth limb.
- `phone-far-ruler-today`, `phone-close-ruler-mid`: dark sky, the Earth limb, ring labels. Nothing glowing.
The shader change (narrower leading edge 0.015, trail 0.20, peaks 0.72 and 0.20) makes the profile tighter and, if anything, thinner, which is the opposite of the "broad glowing" wavefront the user asked for. `ruler-pulse visible: true` only says the mesh is on, not that a viewer sees it; the camera sits on the pulse radius, so an orbital-plane disc is seen edge-on. Also, the "Today stop" shots are not at the Today stop: the readout says "light time traveled 12 s" at 5.2 million km (desktop far) and 34 s at 12.4 million km (phone far); Today is at 40 million km.
Remaining acceptance item, not met: a screenshot where the glow can be seen at the Today stop and mid-travel.

## 3. "Leaves no crack" test: fixed

The old test (`some count > 1`, which was true of any indexed sphere) is replaced by one that checks, on desktop and phone grids, that every coincident UV-seam pair (ix = 0 and ix = width) and every pole row vertex has the same displaced x, y and z to 5 places. That fails if the seam were displaced differently, so it is a real test. The crater-bowl test is also strengthened: it now compares mean radius in the bowl (under 0.45 radii) with the rim ring (1.0 to 1.25 radii) and expects a mean dip above 0.05, which fails when `craterProfile` returns 0. The previous weakness is closed. (The pre-stretch clamp was also removed, so the final clamp alone keeps 0.6 to 1.3; the existing bound test still covers it.)

## 4. README: exists

`docs/plans/connected-system/runtime-checks/2026-12-06-ticket-17/README.md` is there, and it lists what was not seen (real GPU, a real touch device, live feed). Two of its claims are not borne out by the shots: the cratered hazardous rock (see 1) and the visible wavefront (see 2). Before-and-after pairs are still not in the folder (the README does not mention them; the ticket Comment still points to the 06 and 07 shots).

## Done line
`DONE spec-review cs17-spec: 1 blocking (the pulse glow is still not visible in the ruler shots I opened, and the "Today stop" shots are not at the Today stop); hazardous rock is a weak pass (visible, warm, still murky, craters not readable; fill raised to 0.65 against the ticket's about 0.22, for the user to judge); "leaves no crack" fixed; README present`
