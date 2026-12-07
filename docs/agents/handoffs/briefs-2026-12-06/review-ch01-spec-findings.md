# Spec Review: chores-01 (`a9a3d4a` vs `61999fa`)

Ticket: `docs/plans/chores/issues/01-npm-audit-fix.md`
Parent spec: `docs/plans/chores/spec.md`

## Findings

No blocking findings. All requirements of the ticket and parent spec are met.

*(Non-blocking note on ticket Comments: the Comments state `brace-expansion 1.1.22 and 2.1.8` in the lockfile, whereas `chores-01:package-lock.json` actually has `1.1.22` at root and `5.1.2` under `@typescript-eslint/typescript-estree`—`2.x` was removed when `glob@10` was dropped.)*

## Verification against ticket checkboxes and brief

1. **`package.json` unchanged / no trap trigger:**
   - `git diff 61999fa..chores-01 -- package.json` is empty.
   - No changes to `eslint` (`^9.39.5`), `eslint-config-next` (`^16.5.0`), `next` (`^16.5.0`), or `react` (`~19.3.1`). (As noted in the ticket's Comments, `docs/agents/environments.md` Quirks' note about `eslint` pinned to `^8` is older than the current `package.json`.)

2. **Files changed (`git diff 61999fa..chores-01 --stat`):**
   - `docs/plans/chores/issues/01-npm-audit-fix.md` (24 +/-)
   - `package-lock.json` (554 lines: 23 insertions, 531 deletions)
   - Nothing else changed.

3. **Removed or downgraded packages in `package-lock.json`:**
   - **No packages were downgraded.**
   - **27 transitive package entries were removed**; none are direct dependencies in `package.json`, and none are required by the app or toolchain (lint, test, build):
     - `cssesc@3.0.0` (dropped when `postcss-selector-parser` updated `6.1.2 -> 6.1.6`).
     - `glob@10.3.10` and its transitive tree (dropped when `sucrase` updated `3.35.0 -> 3.35.1`, switching from `glob` to `tinyglobby@^0.2.11`): `glob/node_modules/brace-expansion@2.0.1`, `glob/node_modules/minimatch@9.0.5`, `foreground-child@3.3.0`, `signal-exit@4.1.0`, `jackspeak@2.3.6`, `@isaacs/cliui@8.0.2` (plus nested `ansi-regex@6.0.1`, `strip-ansi@7.1.0`), `@pkgjs/parseargs@0.11.0`, `string-width@5.1.2` (plus nested `ansi-regex@6.0.1`, `strip-ansi@7.1.0`), `string-width-cjs@4.2.3` (plus nested `emoji-regex@8.0.0`), `eastasianwidth@0.2.0`, `is-fullwidth-code-point@3.0.0`, `strip-ansi@6.0.1`, `strip-ansi-cjs@6.0.1`, `ansi-regex@5.0.1`, `wrap-ansi@8.1.0` (plus nested `ansi-regex@6.0.1`, `ansi-styles@6.2.1`, `strip-ansi@7.1.0`), `wrap-ansi-cjs@7.0.0` (plus nested `emoji-regex@8.0.0`, `string-width@4.2.3`), `path-scurry@1.11.1`, `minipass@7.1.2`, `lru-cache@10.4.3`.
   - Other lockfile diff lines: removal of `"libc"` arrays on optional native platform packages (npm version side effect), and removal of `"dev": true` on `tinyglobby@0.2.17`, `fdir@6.5.0`, and `tinyglobby/node_modules/picomatch@4.0.7` because `sucrase` now depends on `tinyglobby`.

4. **Resolved versions of the seven named packages in `chores-01:package-lock.json`:**
   - `brace-expansion`: `1.1.11 -> 1.1.22` (root); `@typescript-eslint/typescript-estree/node_modules/brace-expansion` is `5.1.2`; `glob`'s nested `2.0.1` was removed.
   - `glob`: `10.3.10` removed completely.
   - `minimatch`: `glob/node_modules/minimatch@9.0.5` removed completely; `node_modules/minimatch` is `3.1.5` and `@typescript-eslint/typescript-estree/node_modules/minimatch` is `11.0.10`.
   - `picomatch`: `2.3.1 -> 2.3.2` (root); nested copies under `tinyglobby`, `vite`, and `vitest` are `4.0.7`.
   - `fflate`: `0.8.2 -> 0.8.3` (root); `three-stdlib/node_modules/fflate` remains `0.6.11`.
   - `postcss-selector-parser`: `6.1.2 -> 6.1.6`.
   - `yaml`: `2.5.0 -> 2.9.1`.

5. **Registry check:**
   - Every `resolved` URL in `chores-01:package-lock.json` uses host `registry.npmjs.org`. No new registry or URL was added.

6. **Ticket Comments and builder checks:**
   - Comments list the 7 findings before (`brace-expansion`, `glob`, `minimatch`, `picomatch` high; `fflate`, `postcss-selector-parser`, `yaml` moderate) and report `found 0 vulnerabilities` after with no findings left.
   - Builder reports `npm ci` (492 packages, 0 vulnerabilities), `./wf check` (plans, agents, typecheck, lint, test 292/292 in 28 files, build) passed, and `npm audit` reports 0 vulnerabilities (quoted, not rerun).
