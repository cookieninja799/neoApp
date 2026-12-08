# 27: The wide view shows tiny low-poly rocks, not the drawn markers and trails

Parent spec: [../spec.md](../spec.md) (Slice 7, trails; `docs/VISION.md` principles 2, 3 and 5). Filed from the user's words of 2026-12-08, recorded in [the art-direction wiki page](../../../agents/wiki/art-direction-2026-12-08.md). Ticket 09 built the drawn NEO markers and trails and is done; ticket 17 built the cratered rock and is done.

## What to build

The user, 2026-12-08, to the chief of staff, looking at the wide view with a NEO's pill label: "also like the tiny low polys neos from this view rather than the drawn neosand trails". The screenshot showed a white dot inside a pill reading "(2015 VC105) 170 lunar distances", with a short pale line (the trail) to its left. The audience is a visitor looking at today's NEOs from far away: the user prefers to see each NEO as a tiny low-poly rock, not a drawn dot with a trail.

The reading is the chief of staff's and was not confirmed: the user means that at the wide view the NEOs are drawn as tiny low-poly rocks (as at a NEO view, only small), and that the drawn dot markers and trails go. The user did not say whether the trails go everywhere or only here.

What is open, for triage:

1. Do the trails go entirely (they are invented, VISION principle 2) or only at the wide view? Principle 3: the legend's trails line must stay true to what is drawn.
2. A tiny rock must stay findable at the wide view: a rock far away is a few pixels; the marker's job (to be seen and tapped) must still be done, perhaps by the hover pill ([guided-tour 03](../../guided-tour/issues/03-free-exploration-hud.md)) and a minimum drawn size.
3. Cost: how many faces per rock at the wide view, on desktop and phone (ticket 17 measured the build time of a rock; the README of its runtime check has the numbers).
4. How it relates to the art direction ("a modern low poly kinda like outer wilds but more low poly"): this may belong in the art-direction spec, not before it.

**Blocked by:** guided-tour 03 (the pills hide first, so what is left to judge is the rocks and trails).

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser at both sizes and a person's eye.

**Removes:** At triage: the drawn markers and trails at the wide view, if the user confirms.

**Size:** M.

**Status:** needs-triage

- [ ] Triage: the user confirms the reading above and whether the trails go entirely; decides whether this waits for the art-direction spec.

## Comments

- 2026-12-08 (filed by a records subagent for the twenty-second chief-of-staff session): `needs-triage`, not read by the user. Checked against guided-tour 02 to 06 and connected-system 20 to 26: none owns the wide view's NEO shape. Ticket 23 is about a pale line at a NEO view (a trail across the rock); ticket 09 built what this ticket would replace. Nothing was run.
- 2026-12-08, 11:17 EST (the user, to the twenty-second chief-of-staff session): "i think the real art direction decsion become more clear after we finsih up the guided tour tickets and all the other gripes then itd be easier to lokcin a art direction". Recorded by a records subagent; boxes and Status unchanged. Reading (the chief of staff's, unconfirmed): this ticket waits for the art direction, which is decided after the guided-tour tickets and the other gripes. See [the art-direction page](../../../agents/wiki/art-direction-2026-12-08.md).
