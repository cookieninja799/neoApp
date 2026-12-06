# Scale and the wow factor

The user's standing complaint about how the Scene looks, and what was tried. Related: [scene-rebuild-decisions](scene-rebuild-decisions.md), `docs/VISION.md`, tickets 20 and 22 in `docs/plans/scene-rebuild/issues/`.

## What the user said

- 2026-12-06, opening the fifth chief-of-staff session: "my main gripe now is that the wow factor of the app is not there yet. its not yet the eye candy project we talk about in the vision". The Scene "paints neos and the celestial bodies around our planet like they are as close as apartment neighbors" and "fails to express the sheer grandeur and really unfathomable distances that is the truth of space". "the artistic and storytelling parts of the neos are not there yet". The user cannot describe the target: "i'll know it once i see it". They named the constraint too: not hindering the experience of using the app "is a fine line".
- Earlier the same day, three times: Earth looks small in the default view (ticket 22).

## What the code did, as of `cookieninja799/neoApp@7d58e38`

`src/lib/scene/values.ts`: Earth's radius 1, the Moon's orbit at 6 (true: about 60.3 Earth radii), the farthest NEO at 18 (a NEO at 100 lunar distances is truly about 6,000 Earth radii away). A NEO's drawn size ran from 0.08 to 0.42 of Earth's radius. No bloom or other post-processing: the spec struck it, and held additions 12 (rocky shapes, trails) and 13 (bloom, glow) in `docs/plans/scene-rebuild/amped.md` have no ticket.

## The chief of staff's reading, 2026-12-06

- "Earth is too small" and "everything is too close" pull opposite ways in one static frame. Ticket 22 as filed (Earth at least 15% of the shorter side, every NEO in frame) answers the first by compressing harder, which worsens the second. Recommended to the user: hold ticket 22 until a direction for scale is picked.
- Ticket 20 (the true-scale toggle) is the only queued ticket aimed at distance, and it sits behind a legend toggle a visitor may never press. Ticket 13 (ride-along) changes the viewpoint but on the compressed curve.
- An interview cannot settle "I'll know it once I see it"; something to look at can. So a prototype came before any grilling or spec.

## The prototype, 2026-12-06

Branch `prototype-scale`, never to be merged, built on the main PC by agent `proto-scale` (pane `wK:p6`, tab "Lane B builders", worktree `~/projects/neoApp-prototype-scale`, `gemini-4-neon-medium`), brief `docs/agents/handoffs/briefs-2026-12-06/build-proto-scale.md`. Three variants on `/`, switched by `?variant=`: A "Pull back" (the camera leaves a large Earth and travels out along true proportions), B "Light ruler" (a pulse crosses the day's distances at the true speed of light in real time), C "From the rock" (the view from beside a NEO, Earth at its true apparent size). Started without asking the user first: a judgment call, logged in the session's handoff.

## The user's direction, 2026-12-06 (before seeing the prototype run)

Told what the three variants were, the user answered: "i don't see the three proposed variants as separate things i think the app should push to incorporate all three things not as variants but as a connect system of seamless transitions but thats large ask so how you break that up is for you". And: "the compressed distances thing probably is useful as tool we can leverage in the right moments like the mobile view but true proportions are something i love about learning about space and should be expressed."

So, the user's decision: the Scene is one connected system with seamless transitions between the pull-back, the light ruler and the view from a NEO; true proportions are the main expression; compressed distances are a tool for chosen moments (the phone view was the user's example). How the work is split is the chief of staff's.

The chief of staff's reading of what follows (not yet confirmed by the user):

- The prototype's variants become three moments on one camera track through one true-proportion space, not a choice between them. The prototype is still worth looking at, for which moments work.
- `docs/VISION.md` principle 2 lists "compressed distances" among the invented values. That wording no longer matches; changing the vision is the user's yes.
- Queued tickets this overtakes: 22 (Earth's size by compressing harder), 20 (true scale as a toggle: the default and the toggle swap places), 13 (ride-along on the compressed curve: becomes the view from a NEO), 19 (the tour: becomes a trip along the track), 12 (the phone Scene: where compression is used). None of them should be built as filed before a spec for the connected system exists.
- 2026-12-06, later the same session: the user said "yes to the vision wording". Principle 2 was reworded that day: distances are drawn in true proportion, and compressed only where the page says so.
- A proposed split, for the spec to confirm: (1) true-proportion scene values and depth handling, with the compressed curve kept as a named mode; (2) one camera track with a distance readout, scroll and keys moving along it; (3) the opening pull-back from Earth; (4) the light ruler as a layer of the overview; (5) the view from a NEO, stepping between NEOs; (6) the art pass (bloom, atmosphere, star backdrop, rocky NEO shapes); (7) the phone's compressed mode.

## The user's verdict on the running prototype, 2026-12-06

The sixth chief-of-staff session served `prototype-scale` at `e85443b` on omarchy port 3001 (the snapshot day only: every NEO at 104 to 124 lunar distances; the close-pass demo day was still being built). After looking at all three variants the user said: "i just looked at 3001 all three are amazing for prototypes but if we can bring all three together some how we are 100% on the right track".

The chief of staff's reading: the direction is confirmed (one connected system holding all three moments), and no moment is dropped. The user did not say which details of each variant to keep, did not comment on the light ruler's real-time speed, and had not read the draft spec (`docs/plans/connected-system/` on branch `spec-connected-system`, `84e8f13`) when they said it. The spec's other open questions (where the page opens, Earth under a pixel on a far day, the held art additions, ticket closures) were still unanswered.
