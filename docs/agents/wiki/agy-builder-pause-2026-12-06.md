# Antigravity builders paused for two hours, 2026-12-06

On 2026-12-06 at 19:09 EST the user told the eighth chief-of-staff session: "we are also really burning through agy token can we temp pause on agy builder and only use them for reviews and other stuff for now so we can avoid neon for at least the next 2hrs".

What the chief of staff took from it (its reading, not the user's words):

- Until at least 21:10 EST on 2026-12-06, no builder is started on an `agy` Neon row (`gemini-4-neon-medium`, `gemini-4-neon-low`). Builders go to the `chiefMayPick` Claude Sonnet row.
- `agy` Hydrogen rows keep doing reviews, which also keeps builds and reviews on different providers.
- The Assignment's rows were left as they were (as of `1e6c5d3`): [models.md](../models.md) says a usage shortage does not change rows.
- After 21:10 EST the pause is not lifted by the clock alone: ask the user once before the next Neon builder.

Counted as a staffing intervention (a token call by the user) in the eighth session's handoff.

Related: [trust-ladder](trust-ladder.md), [opus-builders-trial-2026-12-06](opus-builders-trial-2026-12-06.md), [agy-sandbox-and-worktrees](agy-sandbox-and-worktrees.md).
