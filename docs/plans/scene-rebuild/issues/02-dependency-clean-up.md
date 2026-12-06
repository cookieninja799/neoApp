# 02: Drop the stray and unused dependencies, add `engines`, rename the package

Parent spec: [../spec.md](../spec.md).

## What to build

Remove the 2016 `three.js@0.77.1` package (not `three`), and any dependency with no import in `src/` (survey candidates: `class-variance-authority`, `@radix-ui/react-icons`; check `tailwindcss-animate` against the Tailwind config before touching it). Add an `engines` field at Node 20.9 or newer (Next 16's floor) and give the package a name other than `app`. `react-globe.gl`, `satellite.js` and the `three` import in the old globe stay: ticket 07 removes them with the Scene that replaces them.

Spec sections: Slice 1 (dependency clean-up, `engines`, rename), Out of Scope (no change to the visible app).

**Blocked by:** 01.

**Stops at:** None.

**Where:** routine.

**Removes:** `three.js@0.77.1`, and each dependency the builder proves unused (listed in its report).

**One-way door:** no.

**Builder fit:** narrow (`package.json` and lockfile, plus a grep per dependency). Fits a narrow-ticket row.

**Size:** S.

**Status:** done (2026-12-06, on branch scene-rebuild-02, not merged)

- [x] Tests first: no new unit test fits a dependency removal. The check that proves it: typecheck and build fail if something still imports a removed package. The builder lists each removed package with the grep that showed no import.
- [x] `package.json` has no `three.js`, no dependency without an import in `src/` or a config file, an `engines.node` of `>=20.9`, and a package name that is not `app`.
- [x] `./wf check` passes; the page still renders (the builder says what they saw).

## Comments

- Decided without the user: (2026-12-06, building 02) Named the package `neo-app` (lower-case, no scope, matching the `neoApp` repo name).
- Removed unused dependencies verified with `grep -rn "<pkg>" src/ tailwind.config.ts postcss.config.js next.config.mjs eslint.config.mjs vitest.config.mts` (each returned exit 1 / 0 matches): `three.js` (`^0.77.1`), `class-variance-authority` (`^0.7.0`), and `@radix-ui/react-icons` (`^1.3.0`). Kept `tailwindcss-animate` because `tailwind.config.ts:77` requires it, and kept `react-globe.gl`, `satellite.js`, and `three` for ticket 07 as specified.
- Added `"engines": { "node": ">=20.9" }`, regenerated `package-lock.json`, and verified `./wf check` passes (1 test file, 2 tests) and `GET /` on `next start` returns HTTP 200 with expected SSR markup (browser/WebGL render not checked here).
