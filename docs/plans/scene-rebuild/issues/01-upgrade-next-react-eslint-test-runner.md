# 01: Upgrade to Next 16, React 19 and ESLint 9, with a test runner

Parent spec: [../spec.md](../spec.md).

## What to build

Move the app to the current Next major (16.x), the React 19 line it pairs with, matching `@types/react` and `@types/react-dom`, and ESLint 9 with `eslint-config-next` 16 on a flat config. `next lint` is gone in Next 16, so `npm run lint` becomes an ESLint CLI script (keep the script name `lint`, so `.agents/workflow/config.json`'s lint step keeps working). Add Vitest with a `test` script and a `test` step in `.agents/workflow/config.json` `check.steps`, so `./wf check` and the pre-commit hook run it. This is an upgrade, not a redesign: the app must still build and render with the satellite globe in place. Keep Tailwind 3.

Spec sections: Slice 1 (upgrade, test runner), Assumptions 5 (does `react-globe.gl` run on React 19; if it does not, report it and say whether this ticket and 07 must merge), Testing Decisions ("Every ticket that changes code names its new test").

**Blocked by:** None.

**Stops at:** None.

**Where:** local. The builder looks at the running page in a browser to confirm the old UI still renders.

**Removes:** `next lint`, `.eslintrc.json` (replaced by the flat config).

**One-way door:** no (`git revert` undoes it).

**Builder fit:** broad (several tools move at once, and a failure can be in any of them). Not for a narrow-ticket row.

**Size:** M to L.

**Status:** ready-for-agent

- [ ] Tests first: a runner smoke test that imports a TypeScript module through the project's path alias (`@/`) and asserts on it; seen failing before the runner exists (the `test` script is missing), passing after.
- [ ] `package.json` shows Next 16.x, React 19.x, ESLint 9.x, `eslint-config-next` 16.x; `npm ls` has no unmet peer warning for them.
- [ ] `npm run lint`, `npm run build`, `npx tsc --noEmit -p .`, `npm test` and `./wf check` pass, with `test` now a step in `check.steps`.
- [ ] The page still renders at `npm run dev` with the existing globe and the NASA list; the builder says what they saw, and if `react-globe.gl` fails on React 19, says so plainly.
- [ ] Next 16's behaviour changes the guide lists (Turbopack default, async request APIs, removed `next lint`) are handled or the builder notes why none applies.

## Comments
