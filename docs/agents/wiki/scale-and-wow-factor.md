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

The user's verdict on the variants goes here, dated, when there is one.
