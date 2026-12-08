# Brief: Builder, a throwaway prototype: the HUD at the right moment, 2026-12-07

You are a Builder on the user's main PC, building a **throwaway UI prototype**, not a ticket. Follow `.agents/skills/prototype/SKILL.md` and its `UI.md`. Nothing here lands on `master`: you work on the branch `prototype-hud`, cut from `preview-15-16-17` (tickets 15, 16 and 17 merged as they stood at about 19:20 EST; the build the user was looking at).

## The question

The user, 2026-12-07 about 19:24 EST, in full at `docs/agents/wiki/hud-at-the-right-moment-2026-12-07.md` (read it first): "I think the HUD should just disappear honestly. It's so distracting. It's supposed to be like an art piece. If we have all of these cards here, it's just a dashboard and that's not what we want." and "That information is useful ... But it needs to show up at the right time and it doesn't fit the moment if it's always there."

So the one question the prototype answers: **when, and in what form, does each piece of information appear, if nothing is on screen by default?** The user said yes to a prototype of this at 19:31 EST.

## What to build

Three variants of the real Scene (the page at `/`, with its real data and fixtures), switchable live as `UI.md` says, each a different answer to that one question. They are **alternatives**, and the switcher says so in words: the last prototype's variants were briefed as alternatives and the user took them as parts of one system. If you think the best answer combines two, say so in your report; do not build a fourth.

- **A, captions in the Scene.** No cards. During the pull-back, one short line appears beside the thing it is about as the camera reaches it (Earth, the Moon's orbit, the light ruler's rings, today's NEOs) and fades when the camera moves on. At Today, a NEO's numbers appear next to that NEO on hover or tap.
- **B, one narrated line.** No cards. A single subtitle-like line at the bottom changes with the track position, one sentence at a time, and fades when the camera rests. Controls (stops, the view select, distances) appear on pointer move or tap and fade after a few idle seconds, like a video player's.
- **C, summoned.** Nothing but the Scene and its in-Scene names. One small, quiet affordance (and a key) brings up what the current view's HUD holds today, in one place, and it goes away again on its own or on a tap outside.

The words and numbers come from the build's existing copy and readout modules (`src/lib/scene/`): reuse them, write no new facts. Where a variant needs a sentence the build does not have, mark it in the code as invented for the prototype.

## What every variant must keep (from `docs/VISION.md`)

- Principle 3: a true number is always one tap away. In each variant, say how a visitor gets from a clean Scene to a NEO's true distance, size and speed in one tap or one hover.
- Principle 4 and 6: "Potentially hazardous" is still explained where it appears; terms are explained in the Scene.
- A visitor can still reach every stop, leave a NEO view and switch distance mode. A control may hide; it may not be unreachable. A keyboard and a phone (390 by 844) can summon whatever a mouse can.
- Reduced motion: nothing depends on an animation to be read.

## Limits

- Prototype code sits beside the Scene under a folder plainly named as a prototype (as `prototype-scale` did: `git show prototype-scale:src/components/Scene/prototype-scale/` for the convention). No tests, no polish, no changes to the real components beyond the switch that mounts a variant.
- Commit on `prototype-hud` only. Do not push the branch, do not touch `master`, tickets or other worktrees. Other agents are building 16 and 17 and running an audit in this workspace: touch no pane, worktree or server but your own.
- One command per Bash call (a hook refuses chains).
- Look at your own work in a browser at 1280 by 800 and 390 by 844 before your done line, and save one screenshot per variant per size per view (opening, mid pull-back, Today, a NEO view) in the prototype folder.
- **Leave a dev server of this worktree running on port 3030** at your done line and say so: the chief of staff tunnels it to the user's laptop.

## Report

For each variant: what appears when, how principle 3 is kept, what felt wrong when you used it, and what you did not see. Then your own pick and why, in three lines. The verdict is the user's.
