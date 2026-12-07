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

**Status:** ready-for-agent

Files you own: `package-lock.json`, and `package.json` only if `npm audit fix` changes it. Do not edit source, tests or docs other than this ticket's Comments.

- [ ] `npm audit fix` was run without `--force`; the diff of `package.json` shows no change to `eslint`, `eslint-config-next`, `next` or `react` (a changed range for any of these is reverted).
- [ ] `npm ci` succeeds on the result.
- [ ] `./wf check` passes.
- [ ] Under Comments: the findings before (7: 4 high, 3 moderate) and after, each left one named with the reason.

## Comments
