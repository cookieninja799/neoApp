# Runtime check

## Purpose

Run the build for real (a browser, a device, a CLI session, an API call) and report what it saw, with screenshots or output, so a ticket can be called working at runtime and not only in tests.

## Given

- The worktree or branch to check, and what to check (a ticket's manual test, or a written recipe), by path.
- How this repo is run and checked at runtime: [environments.md](../environments.md), "Runtime checks".

## Hands back

A report: each step, what it showed, the screenshot or output paths, and anything that failed or looked wrong. It changes no code.

## Done signal

The [done line](README.md#the-done-line). The one line says pass, or what failed.

## May not touch

- Code and commits: it reports, it doesn't fix.
- Servers it didn't start. If you started servers, stop them before the done line.
- Real user data and production: a check runs against a dev build and test data unless the brief names otherwise.
- The [guardrails](README.md#guardrails).

## Capabilities needed

Runs shell commands, drives the app the way [environments.md](../environments.md) says, and reads images.

## Skills

None. The procedure is [environments.md](../environments.md), "Runtime checks".

## Who can fill it

Any harness with a row in the Assignment, or a human. Today's rows: the Assignment's `runtime-check`.

## Rungs

- **Trial:** replays of checked builds, side-by-side runs only; reports are compared, never counted on their own; own labeled pane.
- **Supervised:** narrow, scripted checks; findings are verified before clearing a ticket; own labeled pane.
- **Standard:** any ticket's manual check or recipe; own labeled pane.
- **Trusted:** also exploratory checks and one-way-door verifications; may run unwatched (background or headless).

## Status

planned (until docs/agents/environments.md, "Runtime checks", says how this project is run and looked at, and the Assignment has a row for this role)
