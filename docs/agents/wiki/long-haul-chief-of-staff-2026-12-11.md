# A long-haul chief of staff, 2026-12-11

Decided 2026-12-11 (thirty-seventh session, about 10:10 EST). Status: in force.

## What the user said

- About 10:20 EST, ending the thirty-sixth session ([handoff, item 0](../handoffs/2026-12-11c-chief-of-staff.md)): "next cos should be a long session so im thinking the coordinator handles most of the messages from the sub agents as to not bloat the cos with context".
- Then: "the coordinators can swap out at smart window like a cos would since cos need to stay for the long haul what do you think?"
- About 10:10 EST on the thirty-seventh, asked whether `lead-coord1` keeps the digest and starts each coordinator's successor on Opus, with the chief of staff staying long on the wiki and the digest: "Yes, that shape" ([permissions.md](../permissions.md), "Before going away, 2026-12-11", item 2).

## The shape

- The chief of staff runs one long session and relies on compaction. Its memory is the wiki and the digest, not a handoff at about 150k.
- A lead coordinator (Opus, own pane, `supervised`) reads every coordinator's report and done lines and keeps one digest: a line per ticket (state, commit, next step, NEEDS) and a "Waits on the user" section. The first is `lead-coord1` ([brief](../handoffs/briefs-2026-12-11/coordinate-lead-1.md)).
- The chief of staff reads only the digest, through a watch on NEEDS or ready-to-land lines, lands through subagents, and staffs.
- Coordinators still swap at their own smart window; the lead coordinator starts each successor on Opus.
- Landing stays with the chief of staff while the lead coordinator is `supervised`; moving it up is a rung change, the user's ([trust-ladder](trust-ladder.md)).

## Where it lives

- Roles: [chief-of-staff.md](../roles/chief-of-staff.md) ("The long haul"), [coordinator.md](../roles/coordinator.md) ("Lead coordinator").
- The context hook, `.agents/workflow/context-size.mjs` (wired in `.claude/settings.json`, unchanged): past 150k it tells a pane labeled `cos…` or `chief…` to rely on compaction, and every other pane to hand over. It reads the label with `herdr pane get`. A chief of staff whose pane is not labeled that way gets the old line.

## Open

- Whether compaction holds for a whole day is untested; the first long session records how it went in its retro.
