# 19: Pause a row until a date, and review a build from the same provider while the others are paused

Parent spec: [../spec.md](../spec.md).

## What to build

The class: a provider is paused by the user's word and the Assignment has no way to say so, so every tool keeps steering work to it. On 2026-12-08 the user said "also lets pause gemini usage for about 5 days and replace neon and hydrogen work with opus and sonnet respectivly". The twenty-second chief-of-staff session found that `./wf dispatch` takes `rows[0]` (the Neon builder), that `./wf balance` and `decideBalance` know only provider weights and can suggest a Gemini row, and that a Sonnet row cannot be set to review an Opus build because the loader refuses a `reviews` list holding the row's own provider ([the wiki page](../../../agents/wiki/gemini-pause-2026-12-08.md)). The chief of staff asked "Tooling ticket and Sonnet researcher row: yes or no?" and the user answered "yes to both" ([permissions.md](../../../agents/permissions.md)); that yes is the triage, so this ticket is `ready-for-agent`.

Starting points found in code on 2026-12-08 (read, not run; line numbers as read):

- `.agents/workflow/assignment.ts:186`, in `checkLocalProviderRules`: the throw for a review row whose `reviews` includes its own provider.
- `.agents/workflow/dispatch-core.ts` around lines 60 to 85: row selection; `selected = rows[0]` when no `--row` or `--model`; `--row` and `--model` pick a row without looking at its `when`. Around line 1440: review dispatch reads `--builder-provider` for the balance check only; the `reviews` list is not enforced at dispatch.
- `.agents/workflow/balance-core.ts`: `rowMayTakeWork` (line 240; a row is out when its `when` text matches `/\bout of usage\b/i`, a text match, not a field), `decideBalance` (line 263, which picks `alternatives` among rows) and `roleBalanceGuidance` (line 351, which tests row 0 as the default).
- `.agents/workflow/dispatch.mjs` passes `balanceRoleRows` and `balanceLoadWeights` from the Assignment.

What to build:

1. **`pausedUntil`.** An optional date (`YYYY-MM-DD`) on a local row. The loader (`assignment.ts`) accepts it and refuses a value that is not a date. A row is paused while today is before the date, in the machine's local time; the row is live again on the date itself (decide and say: the user's pause was "about 5 days", so end of 2026-12-12 and start of 12-13 are the same).
2. **Dispatch.** `./wf dispatch` skips a paused row when it picks a default for a role, taking the next live row in order. A paused row named by `--row` or `--model` is refused with a message naming the date and exit non-zero, making nothing. `./wf dispatch --help` and the row listing (`formatRoleRows`) show a paused row as paused with its date.
3. **Balance.** `./wf balance` and `decideBalance` do not count a paused row as a place to send work (`rowMayTakeWork` is false for it), never suggest it, and `roleBalanceGuidance` tests the first live row, not row 0. A paused row's already-running pane (one started before the pause) still counts toward its provider's load.
4. **Same-provider review, only while the others are paused.** A review row may review a build from its own provider only while every other provider's review rows are paused or out of usage (by the field above or by the existing `when` text); otherwise the existing refusal stands. When dispatch takes this path it prints that it is doing so, names the paused rows and their date, and puts a line in its JSON so the handoff can log it. How a row says it may do this is for the builder to choose and state (for example an explicit field on the row such as `sameProviderWhenOthersPaused: true`, which the loader accepts instead of refusing at line 186); the loader must still refuse an own-provider `reviews` entry that carries no such field.
5. **The Assignment.** In `assignment.json`: `pausedUntil: "2026-12-13"` on every Gemini (`agy`) local row (builder Neon medium and low, the chief-of-staff Antigravity row, standards-review and spec-review Hydrogen low and medium, the researcher Hydrogen medium); a new local `researcher` row `claude` / `sonnet` at rung `trial`, with a `when` saying it takes research while Gemini is paused; the Sonnet review rows marked as in 4. No other row changes, no rung changes.
6. **`models.md`** documents pausing a row (the field, what dispatch and balance do, the same-provider review rule and the line it prints, and that the Opus builder row is picked by naming it, see below). Then [wiki/gemini-pause-2026-12-08.md](../../../agents/wiki/gemini-pause-2026-12-08.md) and the pause's entry in `permissions.md` get a dated line saying this landed.

**Blocked by:** None.

**Stops at:** None.

**Where:** local.

**Removes:** Nothing.

**Size:** M.

**Status:** ready-for-agent

Builder: the Assignment's `claude` `opus` builder row (the user's yes; the loader and dispatch are shared by every role). Its review is a Sonnet review started by hand by the chief of staff, on the user's yes of 2026-12-08, because no review row can review an Opus build until this ticket lands.

Out of scope: changing any rung, any row other than the ones named in 5, the `loadWeights`, and the Grok rows' `when` text (their "out of usage" stays text).

Open points the builder settles and states in Comments (found while writing this ticket, not decided by the user):

- With the Neon builder rows paused, "the next live row" for `builder` is `claude` `sonnet` (row 1, `chiefMayPick`), not Opus (the last row, `userPick`); the user's words ask for Opus. Either the chief of staff names `--row` for Opus during the pause, or the Opus row's `userPick`/`when` is adjusted. The ticket does not change the order of rows; say which.
- `reviews` is checked in balance only (`rowMayTakeWork`), not at dispatch: the Sonnet row will start for any builder if named. Item 4's rule is only meaningful if dispatch checks it; say whether you add the check at dispatch for same-provider reviews only or for every review.

- [ ] Tests first, seen failing (new tests in `.agents/workflow/tests/`, on a small Assignment fixture): the loader accepts `pausedUntil` and refuses a bad date; default selection skips a paused row and picks the next live one; `--row` and `--model` on a paused row refuse with a message that contains the date; the same row starts again once the date has passed (inject the clock); `decideBalance` and `roleBalanceGuidance` never suggest a paused row and test the first live row; a Sonnet review of an Opus build is refused while a Gemini review row is live and allowed (with the printed line) while every Gemini review row is paused, and when the only other review rows are marked out of usage; a same-provider `reviews` entry with no marker is still refused by the loader.
- [ ] `./wf dispatch --help`, `./wf help` and the row listing name the paused state; paste real `./wf balance` and a `./wf dispatch --dry-run` for `builder` and for `standards-review --builder-provider anthropic` in Comments (do not dispatch an agent to test).
- [ ] `assignment.json` carries `pausedUntil: "2026-12-13"` on every `agy` row and a Sonnet researcher row at `trial`; `./wf check` runs the loader and passes.
- [ ] `models.md` documents pausing a row, and `./wf check:agents` passes (no role card names a model).
- [ ] `./wf selftest` and `./wf check` pass.

## Comments

- 2026-12-08, 11:11 EST by omarchy's clock (filed by a records subagent for the twenty-second chief-of-staff session): filed on the user's "yes to both". Not run; the starting points are from reading the code. Things that look wrong or thin to the filer: (1) item 4's loader rule needs a marker on the row because line 186 is static and cannot see which providers are paused; (2) "out of usage" is a regex on free text in `when`, which a date field does not replace, so item 4's "or marked out of usage" leans on it; (3) the default-row skip picks Sonnet, not Opus, for builds, see the first open point; (4) the chief-of-staff Antigravity row is paused by the field but `dispatch` does not start a chief of staff, so the field only documents it there.
- 2026-12-08, by the builder (`claude` `opus`, branch `workflow-tooling-19`, brief `/tmp/build-wt19.md`). Built test-first: `.agents/workflow/tests/pause.test.ts` (29 tests), seen failing first (module missing), then green.
  - **What changed.** New `row-state.ts` (no imports but types): `localDate`, `isPausedOn`, `isCalendarDate`, `isOutOfUsage`, and `modelProvider`, moved there from `assignment.ts`, which re-exports it, so `dispatch-core.ts` can use it without loading the loader. `assignment.ts` accepts `pausedUntil` (refuses a non-date) and `sameProviderWhenOthersPaused` (boolean, review rows only, and only with the row's own provider in `reviews`), and passes both, plus `reviews`, to dispatch. `dispatch-core.ts`: `selectRoleRowDetail` (default skips paused rows; `--row`/`--model` on a paused row refuses with the date; every row paused refuses; same-provider review check), `selectRoleRow` wraps it; `formatRoleRows` marks `(paused until <date>)`; `--dry-run`; `dispatchHelp` lists the rows; balance gets the selected row's index instead of recomputing it. `balance-core.ts`: `rowMayTakeWork` is false for a paused row and for a review row from the builder's own provider; `roleBalanceGuidance` tests the first live row and names the skipped ones. `cli.mjs`'s `./wf help` line for dispatch names the pause and `--dry-run`.
  - Decided without the user: the marker is `sameProviderWhenOthersPaused: true` (the ticket's example name); the loader refuses it on a non-review row and on a row whose `reviews` leaves out its own provider.
  - Decided without the user: "every other provider's review rows" means the rows of the same review role (a spec-review dispatch looks at the spec-review rows) from any provider other than the builder's, whatever their `reviews` list. A row paused today or out of usage by its `when` text counts as unavailable.
  - Decided without the user: the check is at dispatch for same-provider reviews only, as the brief says, and only when `--builder-provider` is given. A review dispatched without `--builder-provider` is unchecked, as before (dispatch already warns that balance did not apply). So `standards-review --builder-provider anthropic` with no `--row`/`--model` picks Haiku and is refused, listing the rows; the chief of staff names `--model sonnet`. The default is not moved to the marked row.
  - Decided without the user: `--dry-run` is new (the ticket asks for a pasted dry run and none existed). It picks and checks the row, prints `status: "dry-run"` JSON, exits 0, and checks no capacity, workspace or balance.
  - Decided without the user: balance never suggests a same-provider review (`rowMayTakeWork` is false for it); only a dispatch that names the row takes that path.
  - Decided without the user: `--resume` goes through the same row selection, so resuming a pane of a paused row by `--row`/`--model` is refused too.
  - Open point 1: rows not reordered, Opus row unchanged; during the pause the default builder is the Sonnet row and the chief of staff names `--model opus` for Opus (models.md, "Pausing a row").
  - Not done here, by the brief's file limits: the dated "this landed" lines in `docs/agents/wiki/gemini-pause-2026-12-08.md` and `docs/agents/permissions.md` (item 6), for the chief of staff at landing. The setup kit's copy (`.agents/skills/workflow-setup/kit/workflow/`) already differed from the live kit and is left alone.
  - `./wf selftest` is not green here: its failures (25 `✖` lines, suites included) are all ones that also fail on `master` by `./wf baseline -- ./wf selftest`, which also failed a `push.test.ts` case this run did not (this machine's git 2.25 has no `git init -b`, used by `preflight.test.ts`, and one test each in `context-size.test.ts` and the `./wf land` ask/deny rules). No failure is new; every test in `pause.test.ts`, `dispatch.test.ts`, `balance.test.ts` and `assignment.test.ts` passes. `./wf check`: Check OK (plans, agents, typecheck, lint, test 602, build).
  - Real runs on desktop-2o35kmv, 2026-12-08 (nothing started):
    - `./wf balance`: `next start: builder: ok on default (sonnet; row 0 paused until 2026-12-13); standards-review: depends on --builder-provider (heaviest: anthropic); spec-review: depends on --builder-provider (heaviest: anthropic); researcher: ok on default (haiku)`
    - `./wf dispatch builder wt19-dry /tmp/build-wt19.md --dry-run`: `"status": "dry-run", "row": 1, "harness": "claude", "model": "sonnet"`, exit 0.
    - `./wf dispatch builder wt19-dry /tmp/build-wt19.md --model gemini-4-neon-medium --dry-run`: exit 2, `dispatch: row [0] agy gemini-4-neon-medium of role "builder" is paused until 2026-12-13 (it runs again on that day); pick another row:` and the row listing with `(paused until 2026-12-13)` on rows 0 and 3.
    - `./wf dispatch spec-review wt19-dry /tmp/build-wt19.md --model sonnet --builder-provider anthropic --dry-run`: exit 0, `dispatch: same-provider review: sonnet reviews a build from its own provider (anthropic) because every other provider's spec-review row is paused or out of usage (paused: [2] gemini-4-hydrogen-low until 2026-12-13, [3] gemini-4-hydrogen-medium until 2026-12-13; out of usage: [4] grok-4.7)`, and the same as `sameProviderReview` in the JSON.
    - `./wf dispatch standards-review wt19-dry /tmp/build-wt19.md --builder-provider anthropic --dry-run`: exit 2, `dispatch: refused: haiku is anthropic, the builder's provider, and its row is not marked "sameProviderWhenOthersPaused" (a review comes from another provider). Rows of standards-review:` and the listing.
