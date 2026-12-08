# The HUD at the right moment: the user's verdict on the 15+16+17 preview, 2026-12-07

What the user said on 2026-12-07 about 19:24 EST after looking at a preview of connected-system tickets 15, 16 and 17 merged together. A dated record, not the state of the code. Related: [prototype-gap-list-2026-12-06](prototype-gap-list-2026-12-06.md), [scale-and-wow-factor](scale-and-wow-factor.md).

## What the user was looking at

A throwaway branch, `preview-15-16-17`, on the main PC: ticket 15 at `ffaf5cd`, 16 at `b7d5d8f`, 17 at `ae04b86`. The last two were before their current fix rounds. It is a merge of three unlanded branches, not `master`.

## The words (2026-12-07, about 19:24 EST, the user)

> "I'm not satisfied. I still think we have regressed from the prototype. I think the light speed thing doesn't show the light actually traveling around to the points of the rings that we have, like the moon's orbit and stuff.
>
> I don't think, when you're viewing from a rock's perspective, you can even pan over to see where the Earth actually is without it completely escaping the view and just going back to the outer distance view.
>
> I do think the HUD is better but I think the HUD should just disappear honestly. It's so distracting. It's supposed to be like an art piece. If we have all of these cards here, it's just a dashboard and that's not what we want.
>
> That information is useful and it's stuff that we want for the app, of course, for the learning experience and actually getting something out of it. But it needs to show up at the right time and it doesn't fit the moment if it's always there. We're not close to the vision yet."

## The three complaints, and the tickets each touches

1. **Light.** The light-speed run does not show the light travelling around to the points of the rings, such as the Moon's orbit. Touches connected-system [06](../../plans/connected-system/issues/06-light-ruler.md) (the ruler, landed) and [17](../../plans/connected-system/issues/17-rocks-light-and-pulse.md) (the pulse, in its fix rounds).
2. **Looking around from a rock.** In a rock's view the user cannot pan over to find where Earth is: the view escapes and goes back to the outer distance view. The user's goal is to pan over from the rock and find Earth. Touches [20](../../plans/connected-system/issues/20-neo-view-drag-orbits-the-rock.md), filed, not built.
3. **The HUD.** Better than before, but the user wants it to disappear: it is "so distracting", "an art piece", and the cards make "a dashboard". The information is wanted, for learning, but at the right time. Touches [16](../../plans/connected-system/issues/16-readout-declutter.md), which makes the HUD compact. Nothing yet makes it appear at the right moment. Ticket 16 records that hiding the whole HUD while a panel is open was not adopted on 2026-12-06; this is a different ask (the user's words here are about when information appears, not only about panels).

The first sentence, "I still think we have regressed from the prototype", also bears on [21](../../plans/connected-system/issues/21-second-look-at-what-the-build-lost.md), the audit of what the build lost.

## How it sits with docs/VISION.md

The chief of staff's reading, not the user's words:

- The user's wish agrees with principle 5, "Spectacle beats information density; it never beats a true number or the calm tone", and with principles 1 ("The scene is the page") and 6 ("Learning happens in the scene": terms explained where they appear, which is the "right time" in another form).
- Principle 3, "A true number is always one tap away, and an invented one never poses as real", is the constraint a disappearing HUD must keep. Hidden numbers must stay one tap away, not removed.
- The user's "We're not close to the vision yet" is theirs. No plan here goes against `docs/VISION.md`.

## Started the same hour (2026-12-07)

- The chief of staff dispatched the ticket 21 audit early, with these three complaints first in its brief: `docs/agents/handoffs/briefs-2026-12-07/research-cs21.md`.
- The chief of staff proposed to the user a prototype of when information appears. The user had not answered when this page was written.

No ticket was changed in scope or Status for this; the verdict was appended as comments to 06, 16, 17, 20 and 21.

## 2026-12-07, 19:31 EST: the user's yes to the prototype

"yes start the hud prototype, land 15, pause 17". The prototype was dispatched at about 19:33 EST: builder `proto-hud` (Opus) on the main PC, branch `prototype-hud` cut from `preview-15-16-17`, brief [prototype-hud.md](../handoffs/briefs-2026-12-07/prototype-hud.md).

## 2026-12-07, about 19:33 EST: navigate by the objects, not the HUD

The user:

"My other advice is: let's start thinking more of the HUD and the control of the app as clicking objects and navigating through those actual celestial bodies, rather than the HUD. The HUD is fine and its use case is useful but it makes the app feel like you're going through a settings menu rather than actually experiencing the scene."

The chief of staff relayed it to the prototype builder at 19:34 EST as: in all three variants the first way to move is a click on Earth, the Moon, a ring or a NEO, and buttons become the fallback. That reading is the chief of staff's.
