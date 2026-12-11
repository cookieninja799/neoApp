# The builder's start-up path, trimmed (2026-12-11)

Workflow tooling 26 cut what a builder reads at start-up to judgment a check cannot hold, after the context eval found builders did as well with almost none of it ([scorecard](../../research/2026-12-10-context-audit/scorecard.md)). This page keeps the history that came out of the instruction files. The current rules are the cards and the checks.

## Who sets a ticket's Status

- Until 2026-12-11, in a local flow the Builder left the ticket's `Status:` line, boxes and table row alone and the chief of staff or Coordinator set them at merge; a routine's builder, or a brief that said so, set them itself.
- Superseded 2026-12-11 (ticket 26): `./wf land` refuses a ticket branch whose ticket does not say `done` on the branch (ticket 25, `ticketNotDoneRefusal` in `land-decision.ts`), so every Builder sets `done (<date>, on branch <branch>, not merged)`, ticks the boxes and marks the table row; the Coordinator then records the landing commit (`done-commit-not-on-trunk` in `plan-check.ts` checks it). The builder brief template's "Set the ticket's Status and tick its boxes yourself" line went with it.

## ai-server (the Mac mini)

- The clone `~/projects/neoApp` was set up 2026-12-11. Earlier, the machine ran the context eval under Herdr profile `ai-server` (handoff 2026-12-10b-chief-of-staff).
- 2026-12-11: `./wf check` green on the chores 02 branch. The user set `user.name` and `user.email` and signed `gh` in as the repo owner by the device flow (`gh auth status`: https, scopes include `repo`).
- 2026-12-11: `src/components/Scene/` had both `SceneLights.tsx` and `sceneLights.ts`; on the case-insensitive filesystem typecheck failed with TS1149/TS2305, and so the build. Chores 02 renamed the module `sceneLightRig.ts`; `src/lib/tracked-file-names.test.ts` now fails if two tracked paths differ only in case, so the note left `environments.md`.

## implement-ticket

- Its description said it was "an adaptation of Matt Pocock's /implement that an agent may start itself, so ticket sessions can run without the user typing the command": the reason this repo has its own copy. The attribution stays in the skill.
