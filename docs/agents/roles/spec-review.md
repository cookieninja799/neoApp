# Spec review

## Purpose

Read a diff against the ticket and spec it came from, and report what the work misses, adds or gets wrong.

## Given

- The fixed point to review from and the branch, by name.
- The ticket's path; its parent spec is linked from it. What the spec rests on: [VISION.md](../../VISION.md) and [GLOSSARY.md](../../../GLOSSARY.md).
- The prompt `code-review` writes for its Spec axis.

## Hands back

A findings list, most severe first: each a requirement of the ticket or spec, where the diff falls short of it, and the file and line; or "no findings".

## Done signal

The [done line](README.md#the-done-line). The one line is the finding count, or none.

## May not touch

- The tree: a reviewer reads and reports, and leaves the files and the git history as it found them ([models.md](../models.md), "How to set the model").
- The ticket's Status line: the Builder sets it `done` before review, and `./wf land` holds it; not a finding.
- The [guardrails](README.md#guardrails).

## Capabilities needed

Reads files and runs read-only commands (`git diff`, `git log`, search).

## Skills

- `code-review`: `.agents/skills/code-review/SKILL.md` (its Spec axis).
- `awwwards`: `.agents/skills/awwwards/NEOAPP.md` first, then the pages it says apply, when the change is one a visitor sees or feels ([permissions.md](../permissions.md)). Use it to judge craft; the ticket and the Vision decide what blocks.

## Who can fill it

The Assignment's `spec-review` rows, or a human. A one-way door gets at least the Assignment's row for it.

## Rungs

- **Trial:** replays on merged diffs, side-by-side runs only; findings are compared, never counted on their own; own labeled pane.
- **Supervised:** real diffs, but its findings count only next to a Standard reviewer's; own labeled pane.
- **Standard:** any well-specified ticket's diff, as one of the Assignment's two review rows; own labeled pane.
- **Trusted:** also one-way-door reviews; may run unwatched (background or headless).

## Status

active
