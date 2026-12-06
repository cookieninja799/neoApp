# Workflow setup

- **Goal:** review the `workflow-setup` branch, settle the items under "To do", and merge it, so the first chief-of-staff session can start on a working repo.
- **State:** branch `workflow-setup`, two commits on top of `master` at `365a883`: `ed9a9f9` (the eslint pin) and the setup commit. Not pushed, not merged. No panes, routines or servers left running. `node_modules` is installed on omarchy.
- **Done:**
  - Installed kit `0.1.0` (`.agents/workflow/manifest.json`): 123 files created, `.gitignore` merged, `core.hooksPath` set to `.githooks`, 23 skills from `mattpocock/skills` plus `implement-ticket` and `workflow-setup`. `AGENTS.md`, `CLAUDE.md` and `.claude/settings.json` did not exist before, so nothing of the user's was merged or contradicted.
  - `ed9a9f9`: `eslint` pinned from `^9` to `^8` in `package.json` and the lockfile, on the user's yes. With `^9`, `npm ci` failed with `ERESOLVE` and `next lint` failed on removed options, so the pre-commit hook refused every commit. Lint now reports no warnings or errors.
  - `.agents/workflow/config.json`: the three detected steps kept (typecheck and lint pre-commit, then build; the repo has no test script); `check.install` is `npm ci`; `secretsFiles` is `.env.local`; preflight watches port 3000 and the env file `.env.local` with `NEXT_PUBLIC_NASA_API_KEY` required and `NEXT_PUBLIC_HORIZONS_API_KEY` optional (the README names it, no code reads it). `trunk` (`master`) and `author` match `origin/HEAD` and the git identity.
  - `docs/agents/environments.md`: "Runtime checks", the omarchy section, and a quirk row for the failing build.
  - `docs/agents/merge-danger.md`: the one-way doors of this project. `docs/agents/standards.md`: what written standards exist (none yet).
- **To do:**
  1. Fix the build, as a ticket. It fails on `master` and is not caused by this setup: `ReferenceError: window is not defined` while prerendering `/`, from `src/components/OrbitalPath/OrbitalVisualization.tsx`. `npm run dev` answers 500 on `/` for the same reason, so the app cannot be looked at today.
  2. Create `.env.local` with `NEXT_PUBLIC_NASA_API_KEY` (the README names a `.env.local.example` that is not in the repo).
  3. Run `herdr integration install grok`: Herdr has no hook for grok, and the Assignment has grok rows (builder, both reviews, researcher). The Herdr workspace `neoApp` already exists.
  4. The Assignment (`docs/agents/assignment.json`) was carried over unchanged. Every row names a harness installed here (`claude`, `agy`, `grok`); `codex` is not installed and no row names it. Confirm or lower each rung in the first working sessions (`docs/agents/wiki/trust-ladder.md`).
  5. `docs/VISION.md` is still the skeleton: a `/grill-with-docs` session fills it. `docs/agents/standards.md` has no rule until it does.
  6. Runtime check stays `planned` with no Assignment row: the page does not render (item 1), and which harness fills the role is a staffing call. Once `/` renders, set the card's Status to `active` and add the row.
  7. Say where the app deploys (the README points at Vercel; the repo holds no deploy config) and correct the first one-way door in `docs/agents/merge-danger.md`.
  8. Optional: a scheduled routine (`docs/plans/QUEUE.md`, "Every run"; `runSchedule` in the config). None was created. `preflight.nodeMajor` is `null` because the repo pins no Node version.
  9. The queue is empty until the user orders it.
- **Bring back:** nothing. The next session reads this file and the branch.
- **Rules:** do not push or merge `workflow-setup` without the user's review. No run windows are set.

## Judgment calls

- Runtime check left `planned` although `npm run dev` starts, because `/` answers 500.
- `build` left failing: a repo finding, not a setup fault.
- `npm install` after the pin also moved other lockfile entries within their existing ranges; nothing in `package.json` changed besides `eslint`.

## For you to look over

1. The failing build (To do 1): `./wf check` stays red until it is fixed, and nothing can be checked at runtime.
2. `ed9a9f9`, the eslint pin: the one change to the app in this branch.
3. `docs/agents/merge-danger.md`, "One-way doors here": the deploy line is a guess at how this ships.
4. `.claude/settings.json`: the kit's permission rules and three hooks, one of which refuses a Bash call that chains commands.
5. The Assignment's rows and rungs (To do 4).

## Verification

Run on omarchy, 2026-12-06, last line of each:

- `./wf selftest`: exit 0, every test a dot, no failure line.
- `./wf check`: `Check FAILED: build (exit 1, 14s). Passed: plans (0.7s), agents (0.4s), typecheck (2.8s), lint (2.8s).`
- `./wf check:agents`: `Agent files OK`
- `./wf preflight`: `Preflight OK` (warnings: uncommitted setup files, `.env.local` missing)
- `./wf push --dry-run`: `Push refused: the working tree has uncommitted or untracked changes (...): commit or stash them first.` True at the time: the setup was not yet committed.

Interventions: staffing 0 · guidance 0 · product 0 · reserved 0 · counted no

DONE chief-of-staff workflow-setup: kit 0.1.0 installed and adapted on branch `workflow-setup`; lint fixed, build fails on master and waits for a ticket.

## Note, later on 2026-12-06

To do 1 and 2 are done in the same session, at the user's request: the build passes (`react-globe.gl` loaded with `next/dynamic`, `ssr: false`), `./wf check` ends `Check OK`, `GET /` answers 200 on the dev server, and `.env.local` exists for the user to fill in. The page has not been looked at in a browser.

DONE chief-of-staff workflow-setup: branch landed on master at the user's "land it" (2026-12-06); build fix and docs committed, check green.
