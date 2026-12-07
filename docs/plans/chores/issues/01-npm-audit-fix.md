# 01: Run `npm audit fix` and report what is left

Parent spec: [../spec.md](../spec.md).

## What to build

`npm audit` reports 7 findings, each with a fix offered: 4 high (`brace-expansion`, `glob`, `minimatch`, `picomatch`) and 3 moderate (`fflate`, `postcss-selector-parser`, `yaml`). The user accepted the recommendation of one small ticket for them (2026-12-06, about 20:22 EST).

- Run `npm audit fix`, **without `--force`**. It may change `package-lock.json` and, only if it must, version ranges in `package.json`.
- **The trap** (`docs/agents/environments.md`, Quirks): `eslint` is pinned to `^8` on purpose. `eslint-config-next@14` and `next lint` do not support eslint 9: with `^9`, `npm ci` fails with `ERESOLVE` and lint fails on removed options. If `npm audit fix` (or any finding's fix) raises `eslint`, `eslint-config-next`, `next` or `react`, undo that change (`git checkout -- package.json package-lock.json`, then fix only what does not need it) and say which finding is left because of it. Do not raise eslint to clear a finding.
- Run `npm ci` from the result (to prove the lockfile installs cleanly), then `./wf check`.
- Run `npm audit` again and report what is left, with the package, the severity and why it was not fixed (needs `--force`, needs a major bump of a pinned package, no fix offered). Leaving a finding is acceptable when fixing it needs a major bump; say so in the ticket's Comments, with the `npm audit` output.
- Commit the changed `package-lock.json` (and `package.json` if it changed) as `Chores 01: npm audit fix`.

**Blocked by:** None.

**Stops at:** None.

**Where:** local. Needs `npm` and the network; any machine with a working checkout.

**Removes:** Nothing.

**Size:** S.

**Status:** done (2026-12-06, landed on master at f35010b)

Files you own: `package-lock.json`, and `package.json` only if `npm audit fix` changes it. Do not edit source, tests or docs other than this ticket's Comments.

- [x] `npm audit fix` was run without `--force`; the diff of `package.json` shows no change to `eslint`, `eslint-config-next`, `next` or `react` (a changed range for any of these is reverted).
- [x] `npm ci` succeeds on the result.
- [x] `./wf check` passes.
- [x] Under Comments: the findings before (7: 4 high, 3 moderate) and after, each left one named with the reason.

## Comments

**Before** (`npm audit`): 7 vulnerabilities (3 moderate, 4 high): `brace-expansion` (high), `glob` (high), `minimatch` (high), `picomatch` (high), `fflate` (moderate), `postcss-selector-parser` (moderate), `yaml` (moderate). Each had "fix available via `npm audit fix`".

**What I ran:** `npm audit fix` (no `--force`), twice. The first run (on a worktree with no `node_modules`) fixed 3 of the 7 and printed 4 left (`brace-expansion` 1.x high, `glob` and `minimatch` moderate, `sucrase` via `glob`). The second run cleared them: it removed `glob@10`, `jackspeak`, `@isaacs/cliui`, `string-width` 5 and the rest of that tree, and moved `sucrase` to 3.35.1 (which uses `tinyglobby`).

**After** (`npm audit`): `found 0 vulnerabilities`. No finding is left.

**`package.json`:** unchanged (empty diff). The ticket's trap does not apply today: `package.json` already has `eslint ^9.39.5`, `eslint-config-next ^16.5.0`, `next ^16.5.0` and `react ~19.3.1`, and `npm audit fix` touched none of them. The Quirks note about the `^8` pin looks out of date.

**Versions in the lockfile now:** `brace-expansion` 1.1.22 (top level) and 5.1.2 (under `@typescript-eslint/typescript-estree`), `fflate` 0.8.3, `picomatch` 2.3.2, `postcss-selector-parser` 6.1.6, `yaml` 2.9.1, `sucrase` 3.35.1.

**Side effect of the npm version:** the lockfile lost every `"libc": ["glibc"|"musl"]` field on the optional native packages (sharp, lightningcss, swc, etc.). The local npm writes the lockfile without them. It is noise in the diff and may make npm consider both libc variants on Linux; it is not a version change.

**Checks:** this is a chore with no behaviour change, so there was no failing test to see first and no browser check. Instead: `npm audit` before and after (above), empty `package.json` diff, `npm ci` from the result (492 packages, 0 vulnerabilities), `./wf check` (plans, agents, typecheck, lint, test 292/292 in 28 files, build) OK.
