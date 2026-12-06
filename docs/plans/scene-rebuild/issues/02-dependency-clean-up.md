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

**Status:** ready-for-agent

- [ ] Tests first: no new unit test fits a dependency removal. The check that proves it: typecheck and build fail if something still imports a removed package. The builder lists each removed package with the grep that showed no import.
- [ ] `package.json` has no `three.js`, no dependency without an import in `src/` or a config file, an `engines.node` of `>=20.9`, and a package name that is not `app`.
- [ ] `./wf check` passes; the page still renders (the builder says what they saw).

## Comments
