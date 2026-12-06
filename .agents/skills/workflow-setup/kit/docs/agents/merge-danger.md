# Evidence and merge danger

What a Builder's report and a Coordinator's RUNS.md entry say about a change before it lands. The three sections are the `pr` skill's template (`.agents/skills/pr/SKILL.md`), which stays as shipped; this page holds what is true of this repo.

## Where the template goes

Ticket branches land on `{{TRUNK}}` without a pull request, so the user reviews the **run report** instead: the dated `RUNS.md` entry (routine) or a ticket session's final report. Use the same three sections there (Summary, Evidence, Merge danger), kept short, after the run's outcome line. A real pull request uses the full template, and the user merges it.

## Evidence here

Name the test that failed before the change and passes after, with the suite counts. Say plainly what wasn't shown at runtime instead of leaving it out. A session that can run the product ([environments.md](environments.md), "Runtime checks") adds a screenshot or captured output.

## One-way doors here

Treat these as one-way, name them at the top of the report, and wait for the user's yes before landing:

{{ONE_WAY_DOORS}}

Everything else in a ticket (UI, pure logic behind tests, docs) is normally two-way: `git revert` undoes it.

Add a line here the first time a landed change turns out to be hard to walk back.

## Blast radius

One word for how far a problem would reach, in this project's own terms (a screen, a command, an endpoint, stored data, every user). Add the words that fit as tickets use them.
