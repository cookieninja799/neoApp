You are started on the Builder row, but this is not a build and there is no ticket: it is a spec job. Where this brief and the Builder card (docs/agents/roles/builder.md) disagree, the brief wins. You write Markdown only. Do not touch app code, package.json, the vision, the glossary, the Assignment or .claude/settings.json.

Branch: scene-rebuild-amped (this worktree). Work only here.

## The job

The user (2026-12-06): "takes the spec and cranks it up a few notches to make it more fun and interactive".

The spec is docs/plans/scene-rebuild/spec.md (committed at 288fdf6): a rebuild of the NEO Tracker into a full-screen 3D scene of today's NEOs. It is sound and plain. Make it a showpiece people play with and send to a friend.

Read first, in this order:
1. docs/VISION.md, all of it. It decides arguments.
2. GLOSSARY.md. Use its terms exactly.
3. docs/plans/scene-rebuild/spec.md.
4. docs/agents/wiki/scene-rebuild-decisions.md and docs/agents/wiki/project-background.md: what the user already decided, and where the app came from.

## What to produce

1. docs/plans/scene-rebuild/amped.md, a new file: a numbered list of additions. For each one:
   - a name and two or three sentences on what the visitor does and sees
   - why it is fun, in one line
   - which data drives it: a real NASA value (name the field) or an invented one, and how the visitor can tell which
   - which spec slice it belongs to, or that it needs a new slice
   - cost: small, medium or large, and what makes it so (a library, an asset, a performance risk on phones)
   - what it does on a phone and under reduced motion
   - the vision principle it leans on, and any principle it strains
   Order the list by fun per unit of cost, best first. Aim for ten to fifteen additions, a few of them bold. Mark your own top five.
2. docs/plans/scene-rebuild/spec.md, revised on this branch to include your top five only, so the user can diff the plain spec against the amped one. Keep the spec's structure, headings and Status line; add user stories and implementation decisions where they belong; do not delete anything the plain spec requires. Leave the other additions in amped.md only.

Directions worth exploring, as leads and not as a list to fill: playing with time (scrub through the day, watch the closest approach happen); flying the camera to a NEO and riding along; size comparisons the visitor can stand next to; sound; the scene reacting to the pointer or to touch; a moment worth a screenshot; something that makes tomorrow's visit different from today's; small surprises for the curious. Bring your own.

## Walls

The vision gives you room: principle 5 puts spectacle ahead of information density. It also sets walls no addition may cross. Check every addition against each one and say so in its entry:
- Principle 3: a true number is always one tap away, and an invented number never poses as real.
- Principle 4: inform, don't alarm. "Potentially hazardous" is NASA's classification, explained where it appears; such a NEO may look distinct, never menacing. No danger framing, no countdowns to impact, no scores for near misses.
- Principle 7: the scene always loads; phones get a lighter scene; reduced motion gets a still one. An addition that only works on a desktop with a mouse must say what the others get.
- "Not doing": no accounts, saved objects or alerts; no educational library of its own; no observing data; no impact risk or prediction of any kind; no satellites or other non-NEO objects.
- The user's decisions of 2026-12-06: today only, no browsing other dates; approach directions stay invented, no Horizons; react-three-fiber; no tests of the 3D rendering.
If an idea you like crosses a wall, put it at the end of amped.md under "Would need a vision change", with the wall it crosses. Do not put it in the spec.

You propose; the user picks. Nothing here reaches tickets until the user has chosen from your list, so write each entry so a person can say yes or no to it alone.

## Facts and limits

- Where an addition depends on a library or a browser API (audio autoplay rules, device orientation, post-processing in react-three-fiber), check its own documentation and cite it. Mark what you could not verify as an assumption.
- Do not break anything into tickets. Do not edit the spec's open questions except to add yours, each in the spec's `Open question (user):` format with your recommended answer.
- Run `./wf check:plans` (or `./wf check` if that is not a command) and get it green.
- Commit on this branch, one or two commits. Do not push, do not merge, do not open a pull request.
- One shell command per call: a hook refuses chained commands.

## Report

End with: the two file paths, your top five in one line each, anything under "Would need a vision change", what you could not verify, the commit hash, and the done line that docs/agents/roles/README.md defines.
