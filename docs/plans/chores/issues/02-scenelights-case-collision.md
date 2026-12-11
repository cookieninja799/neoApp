# 02: `SceneLights.tsx` and `sceneLights.ts` differ only in case, so `./wf check` fails on macOS

Parent spec: [../spec.md](../spec.md).

## What to build

What was seen: onboarding the Mac mini (`ai-server`, `docs/agents/environments.md`), `./wf check` failed at typecheck and build with TS1149 ("... differs from already included file name ... only in casing") and TS2305. The repo has `src/components/Scene/SceneLights.tsx` (the component) and `src/components/Scene/sceneLights.ts` (the pure light-rig module, with its test `sceneLights.test.ts`). macOS is case-insensitive, so `./sceneLights` resolves to either file. Linux does not mind. The user said "yes file the rename ticket and land it" (2026-12-11, about 00:55 EST).

- Rename the lowercase module to `sceneLightRig.ts` (it holds the light rig definitions, blending and application) and its test to `sceneLightRig.test.ts`. Update every import. `SceneLights.tsx` keeps its name.
- Add a guard so this cannot come back: a test that fails when two tracked paths collide by case, or when two tracked module files (`.ts`, `.tsx`, `.js`, `.jsx`, `.mjs`) in one folder share a name apart from case and extension.

**Blocked by:** None.

**Stops at:** None.

**Where:** local. Proved on omarchy and on the Mac mini (`./wf check`).

**Removes:** Nothing (the module and its test are renamed, not dropped).

**Size:** S.

**Status:** done (2026-12-11, landed on `master` as `5260a9f`; standards review by a Sonnet subagent, no blocking finding)

Files you own: `src/components/Scene/sceneLights.ts`, `sceneLights.test.ts` and `SceneLights.tsx` (imports only), and the new guard test.

- [x] Test first, seen failing on `master`: the guard test (`src/lib/tracked-file-names.test.ts`) lists the tracked files with `git ls-files` and fails on the `SceneLights` / `sceneLights` pair; it passes after the rename.
- [x] No two tracked paths differ only in case, and no two tracked modules in a folder share a name apart from case.
- [x] `./wf check` passes on omarchy and on the Mac mini.

## Comments

- 2026-12-11 (filed by an agent for the chief of staff): user said "yes file the rename ticket and land it".
