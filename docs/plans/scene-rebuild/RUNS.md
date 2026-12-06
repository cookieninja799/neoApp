# Runs: scene-rebuild

One dated `## ` entry per run that builds or waits, newest last, each with a `Models:` line ([models.md](../../agents/models.md)).

## 2026-12-06: ticket 01, landed

Ticket 01 (upgrade to Next 16, React 19, ESLint 9, with a test runner) landed on `master` at `db29fcb` (the builder's `12de9d4`, rebased by `./wf land`) and was pushed. Local chief-of-staff session.

Models: coordinator claude-fable-5-2, builder gemini-4-neon-medium (agy, Herdr pane `sr01`), standards review claude sonnet, spec review claude sonnet (Herdr panes, `./wf dispatch --model sonnet`). The builder also ran both reviews itself first, headless (`claude -p --model sonnet`), against its card; the pane reviews were run from scratch afterwards.

**Summary.** `next@^16.5.0`, `react`/`react-dom@~19.3.1` (held under 19.4 for `@react-three/fiber` 9), `eslint@^9.39.5` with a flat `eslint.config.mjs`, `vitest@^5.1.2`; `lint` is `eslint .`, `test` is `vitest run`, and `test` is a pre-commit step in `check.steps`. Removed: the `next lint` script and `.eslintrc.json`. Decided without the user (in the ticket's Comments, confirmed by the chief of staff): `agentRules: false` and `experimental.agentUpgrade: false` in `next.config.mjs`, so `next dev` does not append to `AGENTS.md`; `.agents/**` ignored by ESLint (`next lint` never linted it).

**Evidence.** `src/lib/utils.test.ts` failed before the runner existed (`Missing script: "test"`) and passes after: 1 file, 2 tests. `./wf check` green three times: the builder's, the chief of staff's in the worktree, and `./wf land`'s on the rebased branch (`Check OK: plans, agents, typecheck, lint, test, build`). Both reviews: no check weakened; standards no findings; spec two scope nits (the `next.config.mjs` opt-outs, the spec table row set to `done` before the merge), both kept. Runtime: the builder saw the NEO summary, the NEO list and the `react-globe.gl` globe render on React 19 in headless Chromium (SwiftShader); so tickets 01 and 07 stay separate. Not shown: dragging or zooming the globe in a real browser.

**Merge danger.** Not a one-way door: `git revert db29fcb` undoes it. Blast radius: the build, lint and test tooling and the one page.

Left open: the first `./wf land` failed its check because the main checkout's `node_modules` were still the Next 14 set (fixed with `npm ci` on the land branch, then landed); the stale build also rewrote `tsconfig.json` and `package-lock.json`, which blocked land's own clean-up. After a ticket that changes dependencies lands, each checkout needs `npm ci`.
