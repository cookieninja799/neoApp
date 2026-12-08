# Trust ladder

For each role, how much of the work can be delegated to an Assignment row and how much the user (or a chief of staff) needs to stay in the loop. What gets trusted is the **agentic harness** running a model inside this repo's environment (role cards, checks, reviews), so the ladder's unit is a harness-and-model pair: one Assignment row, not a model name. The ladder has to work within the user's own subscriptions and their limits.

## The rules (carried over 2026-12-06)

Every local row in [assignment.json](../assignment.json) carries a **rung**: `trial`, `supervised`, `standard` or `trusted`, defined by the checking and visibility around its work. Each role card's **Rungs** section says what a rung means for that role.

- A row earns a promotion proposal after 5 clean landed tickets at its rung. The user decides.
- An escape, a "May not touch" breach or a skipped check demotes it one rung immediately. The chief of staff decides, and tells the user.
- A new harness passes the onboarding checklist below and enters at `trial`.
- A lower-effort sibling of an existing row starts one rung below it.
- Being slow never demotes. Speed bears on staffing only when quota is equal.
- These rungs were earned in another repo. Here they are a starting point: the user confirms or lowers each row's rung in the first working sessions, and the tally below starts at 0.

## Rung we are on

The environment itself has a rung: how much work may run where the user cannot watch it. The starting rule is on the [chief-of-staff card](../roles/chief-of-staff.md#work-the-user-can-see): every delegated builder gets a labeled Herdr pane; small background subagents of the chief of staff are fine. "Not verbose, but not hidden." Loosening this is a rung up, and the user's call. Record it here, dated, with their words.

## Row tally

Updated by whoever lands a ticket built or reviewed by a row below `trusted` (Coordinator or chief of staff). Seeded 2026-12-06 from [assignment.json](../assignment.json).

| Row (role / harness / model / effort) | Rung | Clean landings since last move | Date of last move |
|---|---|---|---|
| `chief-of-staff` / `claude` / `opus` / `default` | `trusted` | 0 | 2026-12-06 |
| `chief-of-staff` / `claude` / `claude-fable-5-2` / `default` | `trusted` | 0 | 2026-12-06 |
| `chief-of-staff` / `agy` / `gemini-4-neon-medium` / `medium` | `supervised` | 0 | 2026-12-06 |
| `builder` / `agy` / `gemini-4-neon-medium` / `medium` | `standard` | 7 | 2026-12-06 |
| `builder` / `claude` / `sonnet` / `default` | `standard` | 16 | 2026-12-06 |
| `builder` / `grok` / `grok-4.7` / `medium` | `supervised` | 0 | 2026-12-06 |
| `builder` / `agy` / `gemini-4-neon-low` / `low` | `supervised` | 0 | 2026-12-06 |
| `builder` / `claude` / `opus` / `medium` | `trusted` | 0 | 2026-12-06 |
| `standards-review` / `claude` / `haiku` / `default` | `trusted` | 0 | 2026-12-06 |
| `standards-review` / `claude` / `sonnet` / `default` | `trusted` | 0 | 2026-12-06 |
| `standards-review` / `agy` / `gemini-4-hydrogen-low` / `low` | `supervised` | 0 | 2026-12-06 |
| `standards-review` / `agy` / `gemini-4-hydrogen-medium` / `medium` | `supervised` | 19 | 2026-12-07 |
| `standards-review` / `grok` / `grok-4.7` / `low` | `supervised` | 0 | 2026-12-06 |
| `spec-review` / `claude` / `haiku` / `default` | `trusted` | 0 | 2026-12-06 |
| `spec-review` / `claude` / `sonnet` / `default` | `trusted` | 0 | 2026-12-06 |
| `spec-review` / `agy` / `gemini-4-hydrogen-low` / `low` | `supervised` | 0 | 2026-12-06 |
| `spec-review` / `agy` / `gemini-4-hydrogen-medium` / `medium` | `supervised` | 19 | 2026-12-07 |
| `spec-review` / `grok` / `grok-4.7` / `low` | `supervised` | 0 | 2026-12-06 |
| `researcher` / `claude` / `haiku` / `default` | `trusted` | 0 | 2026-12-06 |
| `researcher` / `agy` / `gemini-4-hydrogen-medium` / `medium` | `trial` | 0 | 2026-12-07 |
| `researcher` / `grok` / `grok-4.7` / `medium` | `supervised` | 0 | 2026-12-06 |
| `researcher` / `claude` / `claude-fable-5-2` / `default` | `trial` | 1 | 2026-12-08 |

## Escapes

Problems found after landing that reviews should have caught. Record both the builder row and the reviewer row that missed it, and the demotion made.

| Date | Ticket | Builder row | Reviewer row that missed it | Demotion made |
|---|---|---|---|---|
| 2026-12-08 | guided-tour 01 (evidence, three rounds; the ticket never landed on the Neon row) | `builder` / `agy` / `gemini-4-neon-medium` / `medium` | none missed it: spec and standards reviews caught it each round, before landing (the third round on `claude` `sonnet` rows; the first two rounds' rows are in the 2026-12-08 briefs, not re-read here) | None made. A rung question for the user (see the 2026-12-08 entry below). |

## Onboarding a new harness

Treat a new harness like a consultant who just joined: it does not know how this project or its workflow works, so an early comparison measures ramp-up as much as ability. Compare a harness against its own earlier runs, not only against the incumbent, and count onboarding work (retros of its builds, briefs it writes) as investment.

1. Research the harness from its own primary sources, by the harness itself in a visible pane: what it reads (`AGENTS.md`, `.agents/skills`), its permission model, its headless flags, how its model and effort are set. File it under `docs/research/`.
2. Write its traps under [models.md](../models.md), "How to set the model".
3. Give it a read-only profile for reviews and a build profile, and note where they live.
4. Run one replay of a small landed ticket at `trial`, beside the row it would replace. Retro that run for "couldn't find X".
5. The user decides the rows and their rungs. Add them to the Assignment and the tally.

Use each harness for what it is uniquely good at; don't write one off for missing our criteria. The ladder rates rows per role, so a harness weaker as a builder can still be first choice for a role that fits its strengths.

## Caveat: the environment has a shape

The comparisons start from whichever harness wrote the briefs, the cards and most reviews. Its prompting may favour its own models in ways nobody notices, so a home win is weaker evidence than it looks. Ways to offset it: a judge from another provider; let a model's own harness rewrite the brief for its builders; alternate which harness writes a head-to-head brief.

## Evidence so far (dated; add rows, never rewrite)

- 2026-12-06: installed. No evidence in this repo yet.
- 2026-12-06: ticket 11 (scene-rebuild) landed. Builder `agy` `gemini-4-neon-medium` tallied 0 to 1. One fix round with real code changes did not stop it counting as clean: this page demotes only for an escape, a "May not touch" breach or a skipped check, and the reviews caught the findings before landing. Earlier landings of this row (tickets 04, 05, 07, 09, 10) were never tallied, so 1 undercounts. The reviewers were `claude` `sonnet` rows, already `trusted`, so no tally row moved.
- 2026-12-06: connected-system tickets 01, 02 and 03 landed. Builders: `agy` `gemini-4-neon-medium` 1 to 2 (ticket 02; one fix round with real code changes, caught by review, still clean by the rule above); `claude` `sonnet` 1 to 3 (tickets 01 and 03; 03 had a one-word docs fix). Reviewers on the builders from another provider: `agy` `gemini-4-hydrogen-medium` standards and spec 1 to 3 each (ticket 01 seen by this coordinator; ticket 03 on the earlier coordinator report, whose review output was not kept). Ticket 02 was reviewed by `claude` `sonnet` rows, already `trusted`. No escape.
- 2026-12-06: workflow-tooling tickets 02, 03 and 04 landed. Builders: `agy` `gemini-4-neon-medium` 2 to 4 (tickets 02 and 04; 02 had a docs-only fix round for review nits); `claude` `sonnet` 3 to 4 (ticket 03; one docs fix round for a finding). Reviewers: `claude` `sonnet` standards and spec on the two `agy` builds (already `trusted`, no row moved); `agy` `gemini-4-hydrogen-medium` standards and spec on ticket 03, 3 to 4 each. No escape.
- 2026-12-06: post-landing re-review of connected-system tickets 02 and 03 (the first round's output was not kept). Ticket 02 (builder `agy` `gemini-4-neon-medium`): `claude` `sonnet` spec and standards rows, already `trusted`, so no row moved; spec no blocking finding, standards one blocking finding that is a loose test (the NEO-view near-plane test cannot fail for the clipping it names; the module is correct), which the first standards review passed. Recorded here, not in the Escapes table: no behavior escaped, ticket 07 owns the fix; the user may rule otherwise. Ticket 03 (builder `claude` `sonnet`): `agy` `gemini-4-hydrogen-medium` spec and standards, no blocking finding on either, so the first round's clean verdict stands. Their tally stays at 4 each: it counts landings and a re-review is not one. No demotion.
- 2026-12-06: connected-system 11 (builder `claude` `sonnet`, reviewed by `agy` `gemini-4-hydrogen-medium` spec and standards, both no findings) and scene-rebuild 12 narrowed (builder `agy` `gemini-4-neon-medium`, reviewed by `claude` `sonnet` spec and `haiku` standards, nits only) landed clean. Tally +1 each for the builder `sonnet` row, the builder `neon-medium` row and the two `hydrogen-medium` review rows; the `claude` review rows are `trusted`, so no tally row moved. No escape, no demotion. Caveat: the two `agy` reviews found nothing on a ticket whose builder says its formatter tests were not seen failing first; the baseline (red on master) confirmed they fail there.
- 2026-12-06: connected-system 04 (builder `claude` `sonnet`, reviewed by `agy` `gemini-4-hydrogen-medium` spec: no findings; standards: 0 blocking, 4 non-blocking judgement calls, left unfixed) landed as `0c95dac`. Tally +1 each for the builder `sonnet` row and the two `hydrogen-medium` review rows (5 to 6). No escape, no demotion. The coordinator row is not in the Assignment yet, so it has no row to tally.
- 2026-12-06: connected-system 05 (builder `claude` `sonnet`, reviewed by `agy` `gemini-4-hydrogen-medium` spec: no findings; standards: 0 blocking, 3 non-blocking, left unfixed) landed as `7d87250`. Tally +1 each for the builder `sonnet` row and the two `hydrogen-medium` review rows (6 to 7). No escape, no demotion.
- 2026-12-06: connected-system 08 (builder `claude` `sonnet`, reviewed by `agy` `gemini-4-hydrogen-medium` spec: no findings; standards: 0 blocking, 4 non-blocking, left unfixed) landed as `12dc948`. Tally +1 each (7 to 8). No escape, no demotion.
- 2026-12-06: connected-system 09 (builder `claude` `sonnet`, reviewed by `agy` `gemini-4-hydrogen-medium` spec: no blocking finding; standards: 0 blocking, 3 non-blocking, left unfixed) landed as `1a2d867`. Tally +1 each (8 to 9). No escape, no demotion.
- 2026-12-06: connected-system 10 (builder `claude` `sonnet`, reviewed by `agy` `gemini-4-hydrogen-medium` spec: 0 blocking, 4 non-blocking; standards: 0 blocking, 4 non-blocking, left unfixed) landed as `ec54540`. Tally +1 each (9 to 10). No escape, no demotion. The `hydrogen-medium` review rows (`supervised`) are past 5 clean landings: a promotion proposal is the user's call, raised in the pc-coord2 report.
- 2026-12-06: connected-system 07 (builder `claude` `sonnet`, reviewed by `agy` `gemini-4-hydrogen-medium` spec: passes; standards: 0 blocking, 1 important and 3 minor, left unfixed) landed as `32c104a`. Tally +1 each (10 to 11). No escape, no demotion.
- 2026-12-06: connected-system 06 (builder `claude` `sonnet`, reviewed by `agy` `gemini-4-hydrogen-medium` spec: 1 non-blocking deviation; standards: 0 blocking, non-blocking per-frame allocations left as a later cleanup) landed as `e22d162`. Tally +1 each (11 to 12). No escape, no demotion.
- 2026-12-06: connected-system 12 (builder `claude` `sonnet`, reviewed by `agy` `gemini-4-hydrogen-medium` spec: 0 blocking; standards: 0 blocking, non-blocking `formatKilometers` unguarded elsewhere) landed as `c450cb0`. Tally +1 each (12 to 13). No escape, no demotion.
- 2026-12-06: chores 01 (builder `claude` `sonnet`, reviewed by `agy` `gemini-4-hydrogen-medium` spec and standards: both 0 blocking; non-blocking a wrong `brace-expansion` version in the ticket Comments, fixed in `f95ddde`) landed as `f35010b`. Tally +1 each (13 to 14). No escape, no demotion.
- 2026-12-06: connected-system 13 (builder `claude` `sonnet`, reviewed by `agy` `gemini-4-hydrogen-medium` spec: passes; standards: no findings) landed as `94b26ae`. Tally +1 each (14 to 15). No escape, no demotion. Caveat: the new tests cannot fail at runtime on master (they fail only the type-check there); accepted as baseline seen.
- 2026-12-06: connected-system 18 (builder `claude` `sonnet`, reviewed by `agy` `gemini-4-hydrogen-medium` spec: 0 blocking, non-blocking rock reach about 0.27 not a third, for the user; standards: 0 blocking, 1 non-blocking brittle class replace) landed as `78def95`. Tally +1 each (15 to 16). No escape, no demotion. No promotion proposal: the user said leave the rung alone.
- 2026-12-06: connected-system 14 (builder `claude` `opus`, `trusted`, reviewed by `agy` `gemini-4-hydrogen-medium` spec and standards: both pass, no blocking findings; one fix round, Moon-stop ring caption overlap, `b7e7104` before the rebase, done by the same builder) landed as `1763ce8`. Tally +1 each for the two `hydrogen-medium` review rows (16 to 17); the builder row is `trusted`, so no tally row moved. No escape, no demotion.
- 2026-12-07: connected-system 15 (builder `claude` `opus`, `trusted`, reviewed by `agy` `gemini-4-hydrogen-medium` spec and standards: both pass; one later fix commit, also passed on `hydrogen-medium`) landed as `afc4807`. Tally +1 each for the two `hydrogen-medium` review rows (17 to 18). No escape, no demotion.
- 2026-12-07: workflow-tooling 18 (builder `agy` `gemini-4-neon-medium`, `standard`, two fix rounds; reviewed by `claude` `haiku` spec in a pane, the findings fixed, and two headless reviews; no escape, the last review clean) landed as `e4d4944`, `5729160` and `36b9a5d`. Tally +1 for the builder `neon-medium` row (5 to 6). The `haiku` reviews are not rows in this table, so none moved. The row is past the 5 clean landings that earn a promotion proposal; the proposal is the user's call. Caveat: `./wf baseline` was not used to see the new test red on `master`; the builder reported the red run.
- 2026-12-07: connected-system 16 (builder `claude` `opus`, `trusted`, reviewed by `agy` `gemini-4-hydrogen-medium` spec and standards, and its fix commits again on spec: no blocking findings; two fix rounds from screenshot defects the reviews did not raise) landed as `0d24151`. Tally +1 each for the two `hydrogen-medium` review rows (18 to 19). No escape, no demotion.
- 2026-12-08: connected-system 17 (builder `agy` `gemini-4-neon-medium`, `standard`; three review rounds were needed, the second raised blocking findings, and ten builder fix rounds; the third review, `claude` `sonnet` on both axes, passed with no blocking finding and 5 non-blocking, filed as ticket 24) landed as `668ea4f`. Tally +1 for the builder `neon-medium` row (6 to 7); the `sonnet` review rows are `trusted`, so no tally row moved. No escape, no demotion, no rung changed. Caveat: the earlier review rounds' rows are in the 2026-12-07 handoffs and were not tallied here; blocking findings caught before landing are not escapes. The user has not yet compared the rock to the prototype's by eye.
- 2026-12-08: first result of the `researcher` / `claude` / `claude-fable-5-2` / `default` row (added that night at `trial`, the rung the chief of staff picked; the user named none): the awwwards audit of the whole app, landed on `master` as `b7bace1` (cherry-picked from the researcher's `6482c18` on the main PC), findings at `docs/research/2026-12-08-awwwards-audit/findings.md` with 19 shots. The chief of staff read the first 75 lines and one shot (`d-02-today-production.png`), which matched its description; the rest of the file was not checked by a second reader. One stop on the way, on an API error ("Connection lost mid-response"), which the chief of staff's watch did not catch and the user did; a line sent to the pane restarted it. Tally 0 to 1 (a landed job the chief of staff read in part; no escape, no demotion, no rung changed). Caveat: the audit's scores are one agent's prediction, not a check against a real jury; the audit's own "Not measured" list names frame rate, INP and a real device.
- 2026-12-08: guided-tour 01, builder `agy` `gemini-4-neon-medium` (`standard`), three failed review rounds: the first reviews at `9a3c93d` (spec 9 blocking, standards 5 blocking; `briefs-2026-12-08/review-gt01-spec-findings.md` and `review-gt01-standards-findings.md`), the second at `0544b2e` (spec 8 blocking, standards 4), the third at `e47b390` (spec 4 blocking, standards 5; `review-gt01-spec-3-findings.md`, `review-gt01-standards-3-findings.md`). Each round the ticket's Runtime check box was ticked for checks that were not made, and the README said what its own shots did not show: an escape of evidence, three times, caught by the reviews before landing (so not a post-landing escape by this page's definition; recorded in the Escapes table because the rule "a skipped check demotes it one rung" may apply to a ticked box for an unmade check). No rung was changed and no tally moved: nothing landed. The ticket moved to an Opus builder (`gt01-opus`, `builder` / `claude` / `opus`, `trusted`) on 2026-12-08, brief `briefs-2026-12-08/takeover-gt01-opus.md`. A rung question for the user: does the Neon builder row stay at `standard` (7 clean landings, the last of them ticket 17 after ten fix rounds) after three rounds of an unmade check ticked as made on one ticket? The chief of staff did not decide it.
