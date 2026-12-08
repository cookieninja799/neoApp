# Ticket 16, landed at `0d24151`: four things for the user to see

Found in the builder's screenshots at 1280x800 and 390x844 before landing. None blocked a review.

1. On a phone, the ruler controls and the Distances control are folded under "More" (the ticket's table says they stay on screen), and the phone has no slider.
2. On desktop, at a NEO view, the left column hides most of the Earth marker (`NeoViewLayer.tsx`, not fixed).
3. With "What is drawn here" open, the caption under the text is cut off by the buttons, and the way to close it is pressing the highlighted button again (there is no "Close").
4. On the far fixture day, two ring labels are drawn into each other across Earth on the desktop opening frame (`RulerLayer.tsx`, no ticket).

Screenshots: `docs/plans/connected-system/runtime-checks/2026-12-07-ticket-16/shots/`.
