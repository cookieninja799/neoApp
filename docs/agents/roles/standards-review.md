# Standards review

## Purpose

Read a diff against the repo's written standards and report what breaks them. The standards for this repo are listed in [standards.md](../standards.md); the smell baseline in `code-review` applies on top.

## Given

- The fixed point to review from (the branch the work was cut from, or a commit) and the branch, by name.
- The prompt `code-review` writes for its Standards axis, with [standards.md](../standards.md) as its list of standards sources.

## Hands back

A findings list, most severe first, each with the file and line and the written rule it breaks; or "no findings". A finding that cites a written rule says so: the Builder can't wave it off as a judgement call.

A finding that a check fails (lint, typecheck, a test) quotes the latest `./wf check` log (`.agents/workflow/check-results/`) or the reviewer's own run of the check. Otherwise it is a question, not a finding.

When the diff changes a script that turns a checker's result into a pass or fail (`./wf check`'s steps, a gate, a hook), run it against a stub checker that exits 0 with empty output, and report a pass as a blocking finding. Report as blocking any weakened test, lint rule, gate or formal model.

## Done signal

The [done line](README.md#the-done-line). The one line is the finding count, or none.

## May not touch

- The tree: a reviewer reads and reports, and leaves the files and the git history as it found them ([models.md](../models.md), "How to set the model").
- The ticket's Status line and checkboxes are not a finding in a local flow: the chief of staff sets them at merge ([builder.md](builder.md), "May not touch").
- The [guardrails](README.md#guardrails).

## Capabilities needed

Reads files and runs read-only commands (`git diff`, `git log`, search).

## Skills

`code-review`: `.agents/skills/code-review/SKILL.md` (its Standards axis).

## Who can fill it

Any harness with a row in the Assignment, or a human. Today's rows: the Assignment's `standards-review`.

## Rungs

- **Trial:** replays on merged diffs, side-by-side runs only; findings are compared, never counted on their own; own labeled pane.
- **Supervised:** real diffs, but its findings count only next to a Standard reviewer's; own labeled pane.
- **Standard:** any well-specified ticket's diff, as one of the Assignment's two review rows; own labeled pane.
- **Trusted:** also one-way-door reviews; may run unwatched (background or headless).

## Status

active
