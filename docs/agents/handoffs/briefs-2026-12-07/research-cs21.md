# Brief: Researcher, connected-system 21 (the prototype against the build), 2026-12-07

You are a Researcher on the user's main PC. Your card is `docs/agents/roles/researcher.md`. The ticket is `docs/plans/connected-system/issues/21-second-look-at-what-the-build-lost.md`: its method, its output table and its checkboxes are the job. This brief adds what changed since it was cut.

## Why now, and what to answer first

On 2026-12-07 at about 19:24 EST the user looked at a preview of tickets 15, 16 and 17 together and said: "I'm not satisfied. I still think we have regressed from the prototype." Their three complaints are the first three sections of your findings file, each answered by using both builds, before the rest of the ticket's list:

1. **Light on the ruler.** "the light speed thing doesn't show the light actually traveling around to the points of the rings that we have, like the moon's orbit and stuff." How did the prototype show light traveling (what moved, from where to where, how long, what it passed or reached), and what does the build show? Tickets 06 and 17 own this in the build.
2. **Looking around from a rock.** "when you're viewing from a rock's perspective, you can even pan over to see where the Earth actually is without it completely escaping the view and just going back to the outer distance view" (the user means you cannot). What did a drag, a wheel turn and a tap in empty space do at a NEO view in the prototype, and in the build? Ticket 20 is filed for the drag and is not built: say whether 20 as written would give the user what they describe (finding Earth from the rock).
3. **The HUD.** "I do think the HUD is better but I think the HUD should just disappear honestly. It's so distracting. It's supposed to be like an art piece. If we have all of these cards here, it's just a dashboard"; the information "needs to show up at the right time and it doesn't fit the moment if it's always there." For each view (opening, pull-back, Today, a NEO view): what text and controls were on screen in the prototype and when did each appear or go; the same for the build; and how much of the picture each covers. Do not design the answer: list the moments at which each piece of information is about something on screen, as material for a design.

## What "the build" is

Not `master` alone. Compare the prototype against the preview of 15, 16 and 17 together: worktree `../neoApp-preview-15-16-17` (branch `preview-15-16-17`, a throwaway merge the chief of staff made at about 19:20 EST; 16 at `b7d5d8f`, 17 at `ae04b86`, both before their current fix rounds). A dev server of it is already running on port 3020 on this machine, started by the chief of staff: use it, do not stop it, and do not edit that worktree. Where a row depends on a known open defect of 16 or 17 (`docs/agents/handoffs/briefs-2026-12-07/pc-coord3-report.md` lists them), say so and do not count it as a loss.

The prototype is in the worktree `../neoApp-prototype-scale` (the user's: run it from there on a port of your own, edit nothing in it, stop your server when done).

## Limits

- Write only under `docs/research/2026-12-07-prototype-against-build/` (the findings file and its screenshots). Commit those paths and push with `./wf push`.
- Other agents are building 16 and 17 in this workspace: touch no pane, worktree or server but your own.
- One command per Bash call (a hook refuses chains).
- Stop your browser and your own dev server before your done line, and name in the report anything you left running.
