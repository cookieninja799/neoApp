# Gemini paused for about five days, 2026-12-08

Precedent: [agy-builder-pause-2026-12-06](agy-builder-pause-2026-12-06.md). Related: [provider-balance-2026-12-07](provider-balance-2026-12-07.md), [trust-ladder](trust-ladder.md).

## The user's words (2026-12-08, to the twenty-second chief-of-staff session)

> "also lets pause gemini usage for about 5 days and replace neon and hydrogen work with opus and sonnet respectivly"

The grant is recorded in [permissions.md](../permissions.md) the same hour. The clock read 10:59 AM EST when the records subagent started.

## The chief of staff's reading (not confirmed by the user)

- No Gemini/Antigravity (`agy`) row is dispatched until about 2026-12-13.
- Work that would go to a Neon row (builds) goes to the Opus builder row; work that would go to a Hydrogen row (reviews, the Hydrogen researcher) goes to a Sonnet row.
- A Sonnet review of an Opus build is therefore same-provider for the length of the pause. The workflow wants a review on another provider ([models.md](../models.md)); the pause accepts that loss for five days. Grok rows are out of usage until 2026-12-15, so no other provider is available either.
- The pause ends by the user's word or the date. Whoever sees the date pass asks the user before dispatching Gemini again (as the 2026-12-06 pause did).
- Builders already running on a Neon row are not swapped.

## Why the Assignment was not edited

[models.md](../models.md) says a model swap is an edit to a role's row, and that a usage shortage does not change rows. The Assignment has no field that pauses a row. Checked on 2026-12-08:

- Every `agy` row is a default or the next row for its role: Neon medium is the default local builder (`builder[0]`), and `./wf dispatch` takes `rows[0]` when no `--row`/`--model` is given (`dispatch-core.ts`, "selected = rows[0]").
- A swap that puts the Opus row first for `builder` is possible, but "a rung change, a model swap" is still the user's ([permissions.md](../permissions.md), "Still the user's"), and the user's words are a pause, not a swap.
- A Sonnet reviewer row exists (`standards-review`, `spec-review`), but its `reviews` list is `google, xai, openai`. The loader refuses a `reviews` list that contains the row's own provider (`assignment.ts` line 186), so a Sonnet row cannot be made to review an Anthropic (Opus) build by editing the list. The loader would have to change, or an Opus review of an Opus build would have to be allowed, and neither is for a records agent to invent.
- The researcher role has Haiku as its default and a Hydrogen row at `trial`; swapping to Sonnet means a new row.

What would be added, for the chief of staff and the user to decide: an optional `"pausedUntil": "2026-12-13"` field on a local row that `assignment.ts` reads and `dispatch` and `./wf balance` skip with a clear message; a `reviews` rule that allows a same-provider review when every other provider is paused or out of usage, with the row's `when` saying so; and a Sonnet researcher row. None of these exists today.

## Does `./wf balance` or `./wf dispatch` steer toward Gemini during the pause?

Read from `balance-core.ts`, `dispatch-core.ts` and `dispatch.mjs` on 2026-12-08; nothing was dispatched.

- Yes by default, for builds. `dispatch` takes the first row of the role when no row is named. The builder role's first row is `gemini-4-neon-medium`. `roleBalanceGuidance` (what `./wf balance` prints) tests the first row and says "ok on default (gemini-4-neon-medium)" unless the balance rule refuses.
- `decideBalance` knows only load weights per provider. It refuses a start only when the chosen provider carries more than the limit and a lighter provider has a row. It has no notion of a paused provider, so it can steer toward Gemini (a lighter provider) when Anthropic carries more: its refusal text would name a Neon row as `--row <n>` for builds. Anthropic carried more on 2026-12-07 ([provider-balance-2026-12-07](provider-balance-2026-12-07.md)), so this is the likely case.
- For reviews, `./wf balance` prints "depends on --builder-provider"; the row that `rowMayTakeWork` offers is chosen by the builder's provider. For an Opus build the only eligible reviewer rows are the `agy` Hydrogen rows and Grok (out of usage), since Sonnet and Haiku rows list only `google, xai, openai`. So a review of an Opus build during the pause would be steered to Hydrogen, the opposite of the pause.
- So the pause holds only if the chief of staff names the row on every dispatch (`--row` or `--model`) and ignores any balance suggestion of a Gemini row. A balance refusal is normally followed ([models.md](../models.md)); during the pause a refusal that suggests Gemini is not followed, and `--balance-ok "gemini paused, 2026-12-08"` is the reason to pass.

## Later the same day (2026-12-08, 11:11 EST by omarchy's clock)

The chief of staff asked whether to file a tooling ticket and a Sonnet researcher row ("Without it, nothing can be reviewed for five days"). The user: "yes to both" (the full words are in [permissions.md](../permissions.md)). So the "Why the Assignment was not edited" section above is overtaken (left as written): the ticket is [workflow-tooling 19](../../plans/workflow-tooling/issues/19-pause-a-row-and-same-provider-review.md), `ready-for-agent`, built on Opus, with a Sonnet subagent review the chief of staff starts by hand. Until it lands, the manual rules above hold.

- 2026-12-08, about 11:26 EST: it landed as `721a0b7`. The pause is now enforced by the tooling until 2026-12-13: `pausedUntil` is on every `agy` row, `./wf dispatch` skips a paused row for the default and refuses one named by `--row` or `--model`, and `./wf balance` never suggests one. Reviews of Claude builds go to `--model sonnet --builder-provider anthropic` (a review without `--model` picks Haiku and is refused). The default builder during the pause is the Sonnet row; Opus is named with `--model opus`. The "Does `./wf balance` or `./wf dispatch` steer toward Gemini?" section above describes the code before the change (left as written).

## Ended early (2026-12-09)

- 03:11 EST by omarchy's clock: the user lifted the pause for the Fable replay's two Hydrogen reviews only ([permissions.md](../permissions.md)).
- About 10:55 EST: `pc-coord6`'s pane on the main PC showed "You've used 96% of your weekly limit · resets Dec 10, 12pm". Asked what should run until the reset, the user chose to spend the last 4% on Claude as briefed.
- 11:12 EST: the user, "unpause gemini". `pausedUntil` was removed from every `agy` row at `dba9990` (pushed as `8ab9dc1`), four days early. `pc-coord6` was told that every review it starts from then goes to its Hydrogen row by plain `./wf dispatch`; reviews already running on Sonnet finish. The `sameProviderWhenOthersPaused` markers were left on the Sonnet review rows: with no row paused they never apply.
