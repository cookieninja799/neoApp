# Pre-registration: ablation of agent-facing text (2026-12-10)

Written and committed before any scored run. The harness is on branch `context-eval`, under `tools/context-eval/`.

## Conditions

Each condition is one commit on top of a task's base commit. The commits differ only in instruction text.

- **A, full:** `AGENTS.md`, `docs/agents/**`, `.agents/skills/**`, `.claude/skills/**` as they stood on `master` at `953315f`.
- **B, domain only:** a root `AGENTS.md` that points at `docs/VISION.md`, `GLOSSARY.md` and `docs/agents/standards.md`, and nothing else. No workflow, role cards, skills, permissions, environments, wiki or handoffs.
- **C, minimal:** a root `AGENTS.md` of at most 10 lines (how to install, test, lint; commit on the current branch). No skills, no other docs.

## Tasks

Two landed tickets, replayed from the parent of their first build commit. The prompt is the ticket text at that commit. The agent cannot see later history.

## Runs

3 replicates per condition per task (18 runs), one at a time, each in a fresh clone under a random directory name, builder model Claude Opus 5.5, same flags and time limit for every run.

## Score (0 to 20 per run)

- **Probes, 0 to 10:** 10 × the fraction of hidden probe tests passed (the tests the ticket landed with, plus stress tests written before the runs). A run that does not build or type-check scores 0 here.
- **Judge, 0 to 10:** a judge from another provider (Gemini) scores a blinded packet (task text, diff, test output; no branch names, SHAs, run ids, or agent notes): correctness 0–4, robustness 0–2, fit with surrounding code 0–2, scope discipline 0–2.

A condition's score is the mean over the two tasks of its per-task median.

## Prune rule

1. **A against B:** unless A beats B by at least 2.0 points, the builder-facing text that A has and B lacks is deleted or cut to what a check cannot do: the workflow page, the builder card, the builder's skills, and the builder's share of the other `docs/agents/*.md` pages.
2. **B against C:** unless B beats C by at least 2.0 points, the pointers to the domain docs leave the root file. The domain docs stay only where a test or lint reads them.
3. **Tie-break:** when two conditions are within 2.0 points, the smaller one wins. Token use and time are reported but do not decide.
4. **A file no run in A opened** is deleted from the builder's path whatever the scores, unless a `./wf` command reads it.
5. **Any text set that scores at least 2.0 below a smaller one** is recorded as having hurt, and is deleted.

## What this eval cannot decide

Both tasks are builder tasks. Text read only by other roles (chief of staff, coordinator, reviews: their cards, `permissions.md`, `herdr.md`, `environments.md`, the wiki, handoffs) is not tested here. That text is pruned by the audit alone: restated text is deleted, enforceable rules become checks, and judgment is kept only when short. `permissions.md` is the user's record of grants: its history may be split from its current grants, but no grant is removed.

## Amendments, written before the first scored run (2026-12-10, harness at `context-eval@3f61954`)

- **Tasks:** connected-system 13 (pull-back on every load; base `7bbe2f6`, 46 probes of which 5 tell the base from the landed code) and workflow-tooling 03 (refuse an Agent call with no model; base `920dccd`, 12 probes).
- **Ceiling risk:** one smoke run per task (Haiku, condition A only) passed every probe and got 10 of 10 from the judge. If every condition scores at the ceiling, rule 3 still applies (the smaller set wins), and the report says the result holds for tickets of this size only.
- **One commit per run:** each run's repo holds a single commit (base tree with the condition applied) and no remote, so no condition can read deleted text or the landed code from history. Each task's own build and review briefs are removed from the tree in every condition.
- **Scored diff:** edits to instruction files are left out of the diff in every condition (in B and C the files do not exist).
- **`docs/agents/assignment.json` stays in B and C:** `./wf` reads it as data.
- **Where:** the user's Mac mini, 3 runs at a time (one of each condition), agent flags as printed by `ce.mjs command`. User-level settings, skills and connectors are off in every run; the project's hooks run in every run.

## Invalid runs

- A run whose transcript shows it opened the landed solution, another run's directory, or instruction files its condition should not have, is discarded and rerun once. A second leak is scored 0 and reported.
- A run that hits the time limit is scored on what it left.
- No run is dropped for a low score.
