# 14: Addition 2: 24-hour Close approach scrubber ("Play today")

Parent spec: [../spec.md](../spec.md). Addition 2 in [../amped.md](../amped.md); story 36.

## What to build

A slim translucent timeline along the bottom of the Scene covering 00:00 to 23:59 UTC of the day shown, with a visible Play/Pause button, a tick for each Close approach and the label "UTC · Close approach times: `NASA` · paths: `drawn`". It starts paused at the current UTC time while the Scene stays gently alive; nothing auto-advances, with or without reduced motion. Dragging the handle or tapping a tick moves NEOs along their paths so each reaches its compressed Miss distance at its exact UTC Close approach timestamp (12:00 UTC, labelled "time not given by NASA", when NASA omits the time). A calm highlight when a NEO reaches its closest point. Phone: compact Play/Pause plus Next-approach bar above the safe area, collapsing while the bottom sheet is open. Reduced motion: scrubbing and tapping a tick snap to still frames.

Uses the Close approach time fields that ticket 03 confirmed against a real response (read its Comments for the exact names). If a NEO's time was `null`, use the labelled fallback.

Spec sections: Slice 4 ("24-hour Close approach time scrubber math"), Slice 5 ("24-hour UTC scrub bar"), Slice 6 (scrubber on phones and under reduced motion), Assumptions 12, Stories 36, Principles 2, 3, 5.

**Blocked by:** 03 (the confirmed time fields), 10, 12.

**Stops at:** None.

**Where:** local.

**Removes:** Nothing.

**One-way door:** no. Can be dropped alone.

**Builder fit:** broad for the bar and Scene behaviour, but the time-offset function is narrow and testable. Standard row or above.

**Size:** M.

**Status:** ready-for-agent

- [ ] Tests first: a pure time-offset function in the scene-values module, tested: each NEO is at its compressed Miss distance exactly at its Close approach timestamp; at 12:00 UTC when the time is null; any minute from 00:00 to 23:59 gives finite positions; empty list gives empty; seen failing before it exists.
- [ ] Runtime check, screenshots: starts paused at the current UTC time with a visible Play button; Play advances; a tick jumps to that approach; phone width collapses with the sheet open; reduced motion snaps and never auto-advances.
- [ ] Decided without the user (record under Comments): what the start time is when the Scene shows a last-good day (the spec does not say; suggested: start paused at 12:00 UTC of the stored day and label it).
- [ ] `./wf check` passes.

## Comments
