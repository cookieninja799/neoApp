Status: ready-for-agent

# Chores: small upkeep tickets that belong to no feature

Started 2026-12-06 by a subagent of the chief of staff, from the user's accepted recommendation to fix the dependency audit findings with one small ticket. This plan holds upkeep that is not a product feature and not a fix to the workflow's own tooling (that is `docs/plans/workflow-tooling/`): dependency updates, lockfile fixes, and the like. Like `workflow-tooling`, it is not in `docs/plans/QUEUE.md` and has no `HANDOFF.md`: the queue builds product work, and a ticket here is built when a chief of staff dispatches it (or when a person runs it). Chores change no screen and no wording, so they are checked by `./wf check`, not by a browser.

## Tickets

| # | Ticket | Blocked by | Status |
|---|---|---|---|
| 01 | [Run `npm audit fix` and report what is left](issues/01-npm-audit-fix.md) | - | done |
| 02 | [`SceneLights.tsx` and `sceneLights.ts` differ only in case, so `./wf check` fails on macOS](issues/02-scenelights-case-collision.md) | - | done (`5260a9f`) |
