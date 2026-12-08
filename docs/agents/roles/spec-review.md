# Spec review

## Purpose

Read a diff against the ticket and spec it came from, and report what the work misses, adds or gets wrong.

## Given

- The fixed point to review from and the branch, by name.
- The ticket's path; its parent spec is linked from it.
- The prompt `code-review` writes for its Spec axis.

## Hands back

A findings list, most severe first: each a requirement of the ticket or spec, where the diff falls short of it, and the file and line; or "no findings".

## Done signal

The [done line](README.md#the-done-line). The one line is the finding count, or none.

## May not touch

- The tree: a reviewer reads and reports, and leaves the files and the git history as it found them ([models.md](../models.md), "How to set the model").
- The ticket's Status line and checkboxes are not a finding in a local flow: the chief of staff sets them at merge ([builder.md](builder.md), "May not touch").
- The [guardrails](README.md#guardrails).

## Capabilities needed

Reads files and runs read-only commands (`git diff`, `git log`, search).

## Skills

- `code-review`: `.agents/skills/code-review/SKILL.md` (its Spec axis).
- `awwwards`: `.agents/skills/awwwards/NEOAPP.md` first, then the pages it says apply, when the change is one a visitor sees or feels (the user, 2026-12-08: "builders and spec reviewers should use it"). Use it to judge craft; the ticket and the Vision decide what blocks.

## Who can fill it

Any harness with a row in the Assignment, or a human. A one-way door gets at least the Assignment's row for it. Today's rows: the Assignment's `spec-review`.

## Rungs

- **Trial:** replays on merged diffs, side-by-side runs only; findings are compared, never counted on their own; own labeled pane.
- **Supervised:** real diffs, but its findings count only next to a Standard reviewer's; own labeled pane.
- **Standard:** any well-specified ticket's diff, as one of the Assignment's two review rows; own labeled pane.
- **Trusted:** also one-way-door reviews; may run unwatched (background or headless).

## Status

active
