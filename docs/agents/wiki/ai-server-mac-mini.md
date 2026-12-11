# ai-server, the Mac mini: set-up record

The machine's current notes are in `environments.md`, "ai-server"; this page keeps what happened there.

- Before 2026-12-11: the machine ran the context eval under Herdr profile `ai-server` ([handoff 2026-12-10b](../handoffs/2026-12-10b-chief-of-staff.md)).
- 2026-12-11: the clone `~/projects/neoApp` was set up. The user set `user.name` and `user.email` and signed `gh` in as the repo owner by the device flow (`gh auth status`: https, scopes include `repo`). `./wf check` was green on the chores 02 branch.
- 2026-12-11: `src/components/Scene/` had both `SceneLights.tsx` and `sceneLights.ts`; on the case-insensitive filesystem typecheck failed with TS1149/TS2305, and so the build. Chores 02 (`5260a9f`) renamed the module `sceneLightRig.ts` and added `src/lib/tracked-file-names.test.ts`, which fails if two tracked paths differ only in case; ticket 26 took the note out of `environments.md`, since the test holds it.
