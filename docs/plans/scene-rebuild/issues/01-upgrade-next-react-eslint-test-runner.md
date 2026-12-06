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

**Status:** done (2026-12-06, on branch scene-rebuild-01, not merged)

- [x] Tests first: a runner smoke test that imports a TypeScript module through the project's path alias (`@/`) and asserts on it; seen failing before the runner exists (the `test` script is missing), passing after.
- [x] `package.json` shows Next 16.x, React 19.x, ESLint 9.x, `eslint-config-next` 16.x; `npm ls` has no unmet peer warning for them.
- [x] `npm run lint`, `npm run build`, `npx tsc --noEmit -p .`, `npm test` and `./wf check` pass, with `test` now a step in `check.steps`.
- [x] The page still renders at `npm run dev` with the existing globe and the NASA list; the builder says what they saw, and if `react-globe.gl` fails on React 19, says so plainly.
- [x] Next 16's behaviour changes the guide lists (Turbopack default, async request APIs, removed `next lint`) are handled or the builder notes why none applies.

## Comments

- (2026-12-06, builder) Tests-first red run: wrote `src/lib/utils.test.ts` importing `cn` via `@/lib/utils` and ran `npm test`, which failed with `npm error Missing script: "test"`. After installing Vitest and adding `vitest.config.mts` + the `test` script, `npm test` passes (1 test file, 2 tests passed).
- (2026-12-06, builder) Upgraded to `next@^16.5.0`, `react@~19.3.1`, `react-dom@~19.3.1` (pinned to `~19.3.1` to stay within `@react-three/fiber` 9.x's `>=19 <19.4` peer range), `@types/react@^19.3.3`, `@types/react-dom@^19.3.0`, `eslint@^9.39.5`, `eslint-config-next@^16.5.0`, and added `vitest@^5.1.2`. `npm ls` exits 0 with no unmet peer warnings.
- (2026-12-06, builder) Next 16 guide items checked against https://nextjs.org/docs/app/guides/upgrading/version-16 and https://nextjs.org/docs/app/api-reference/config/eslint:
  - **Removed `next lint` & ESLint flat config:** replaced `npm run lint` (`next lint`) with `eslint .`, removed `.eslintrc.json`, and added `eslint.config.mjs` using `defineConfig`/`globalIgnores` from `eslint/config` and `eslint-config-next/core-web-vitals` (ignoring `.next/**`, `out/**`, `build/**`, `next-env.d.ts`, `.agents/**` so `eslint .` does not lint upstream workflow scripts).
  - **Turbopack default:** `next.config.mjs` had no custom `webpack` config; `next build` and `next dev` run on Turbopack with no errors.
  - **Async request APIs (`params`, `searchParams`, `cookies`, `headers`, `draftMode`):** none are used anywhere in `src/` (only static `/` in `src/app/page.tsx` and `src/app/layout.tsx`).
  - **TypeScript config:** `next build` updated `tsconfig.json` (`target: "ES2017"`, `jsx: "react-jsx"`, `.next/dev/types/**/*.ts` in `include`).
- (2026-12-06, builder) Decided without the user: configured `@` path alias directly in `vitest.config.mts` via Vite's `resolve.alias` (https://vitest.dev/config/) using `.mts` to avoid CJS/ESM loader warnings and avoid adding an extra plugin dependency.
- (2026-12-06, builder) Decided without the user: set `agentRules: false` and `experimental: { agentUpgrade: false }` in `next.config.mjs` (verified against `node_modules/next/dist/server/config-shared.d.ts`) because Next 16.5's `next dev` otherwise appends Next.js agent instruction blocks to the repo's workflow-managed `AGENTS.md`.
- (2026-12-06, builder) Runtime check & Assumption 5: started `npx next dev -p 3001` (port 3000 was already occupied by an earlier session) and opened `http://localhost:3001` in headless Chromium with SwiftShader WebGL. Verified via screenshot and DOM dump that Daily NEO Summary (4 NEOs), Todays NEO List (4 NASA NEO cards with JPL links), and Orbital Vis (`react-globe.gl` rendering the textured Earth globe on WebGL `three.js r167`) all render cleanly on React 19 with no errors. Assumption 5 answer: `react-globe.gl` runs on React 19, so ticket 01 and ticket 07 do not need to merge.
- (2026-12-06, builder) Verification outputs: `npm run lint` (0 errors), `npx tsc --noEmit -p .` (0 errors), `npm test` (1 file, 2 tests passed), `npm run build` (Next.js 16.5.0 Turbopack compiled and prerendered `/` and `/_not-found`), and `./wf check` (`Check OK: plans, agents, typecheck, lint, test, build`).
- (2026-12-06, builder) Review judgement calls left in place: `agentRules: false` / `experimental.agentUpgrade: false` in `next.config.mjs` (prevents `next dev` from mutating `AGENTS.md`) and `.agents/**` ignore in `eslint.config.mjs` (prevents `eslint .` from linting `.agents/workflow/*.ts`). Fixed all other review findings (`~19.3.1` React range, `docs/agents/standards.md` updated from `.eslintrc.json` to `eslint.config.mjs`, `tsconfig.json` diff minimized, check/red-run evidence and Assumption 5 answer recorded).
