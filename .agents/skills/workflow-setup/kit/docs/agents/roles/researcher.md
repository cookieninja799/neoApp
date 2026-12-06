# Researcher

## Purpose

Answer a question by reading, so the role that asked keeps its context lean: a wide code search, or a topic checked against high-trust primary sources.

## Given

- The question, and how wide to look (which folders, or which sources), in the brief.
- For primary-source research, where the findings file goes (`docs/research/<slug>.md` by default).

## Hands back

For a code search, a report of a few lines: the answer and the paths it rests on. For research, a findings file, each claim dated and sourced, and a few lines naming it.

## Done signal

The [done line](README.md#the-done-line). The one line is the answer, or the file.

## May not touch

- Code: a researcher writes only its findings file. No other edits.
- Commits, unless the brief asks for the findings file to be committed (then the commit names the user: [guardrails](README.md#guardrails)).
- The [guardrails](README.md#guardrails).

## Capabilities needed

Reads files, searches the repo, and for research fetches web pages.

## Skills

`research`: `.agents/skills/research/SKILL.md`.

## Who can fill it

Any harness with a row in the Assignment, or a human. Today's rows: the Assignment's `researcher`.

## Rungs

- **Trial:** replays of answered questions, side-by-side runs only; output is compared, never used on its own; own labeled pane.
- **Supervised:** narrow, scoped searches or single-source lookups; findings are spot-checked before acting on them; own labeled pane.
- **Standard:** any scoped code search or primary-source research; own labeled pane.
- **Trusted:** also open-ended research informing design decisions; may run unwatched (background or headless).

## Status

active
