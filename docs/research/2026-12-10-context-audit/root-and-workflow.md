# Context audit: root files and the workflow docs (2026-12-10)

Classes: **R** restates code/config/another doc (delete) · **Ea** enforceable, already enforced (prose is R) · **Etw** enforceable, check to write · **J** judgment (keep, compressed) · **H** history (move to wiki or delete). Byte figures are estimates per claim group. "kept" = proposed text, or `—` (delete), or `ptr` (one pointer line).

Enforcement that exists today (cited below): `./wf check` = check:plans + check:agents + `config.json:11-34` steps (typecheck, lint, **test**, build); pre-commit hook (`.githooks/pre-commit`, `pre-commit.mjs`); Claude Code hooks in `.claude/settings.json:178-235` (SessionStart preflight, UserPromptSubmit context size, PreToolUse one-command-per-call `command-shape.ts`, Agent-needs-model `subagent-model.ts`); permission allow/ask/deny `.claude/settings.json:2-176`; Assignment loader `assignment.ts`; dispatch `dispatch-core.ts`/`dispatch.mjs`; land `land.mjs`/`land-decision.ts`; push `push-decision.ts`; author `author-check.mjs`; `src/lib/neo/secret-check.test.ts`. No CI (`.github/` absent). ESLint is `next/core-web-vitals` only (`eslint.config.mjs`), no project rules.

## AGENTS.md (2089 B → ~1400)

| claim group | class | evidence / check | kept |
|---|---|---|---|
| Run `./wf preflight` at session start | Ea for Claude (`settings.json:221-233` SessionStart → `session-preflight-hook.mjs`); J for other harnesses | — | "Not on Claude Code: run `./wf preflight` first." |
| Per-section descriptions of each doc ("what the user has said yes to is in…", "how work moves…") | R of each doc's own title/intro | — | one-line index: path + when to read |
| Add new grants to permissions.md with the user's words before next reply | J (dup permissions.md:3) | — | keep here only |
| Vision: read before planning, say so if a plan goes against it | J (dup VISION.md:3) | — | keep here only |
| Roles README defines done line + guardrails | R (roles/README.md) | — | ptr |

## CLAUDE.md (11 B → 11)

| `@AGENTS.md` only | Ea | `agent-files-check.ts:151` `claude-md-not-pointer` | as is |
|---|---|---|---|

## README.md (4607 B → ~4300) — human-facing, not loaded by agents

| claim group | class | evidence / check | kept |
|---|---|---|---|
| Getting started: npm/yarn install, `.env.local` with `NASA_API_KEY`, `npm run dev` | R of `package.json:8-14`, `config.json:53-66` (preflight checks the env key); yarn lines wrong (no `yarn.lock`, `package-lock.json` only) | — | drop yarn lines |
| What works, 3D scene, asset provenance/licence, roadmap, links | J (human doc; provenance is a licence record) | — | keep |

## GLOSSARY.md (2296 B → 2296)

| claim group | class | evidence / check | kept |
|---|---|---|---|
| Term definitions | J (domain language; code-review/spec reads it) | — | keep |
| `_Avoid_` words in UI ("Globe", "Meteor", "flythrough", "Dangerous", bare "hazardous") | Etw (optional) | vitest scanning `src/**/*.tsx` JSX text for the Avoid list parsed from GLOSSARY.md, ~30 lines | keep (the test's data source) |

## docs/VISION.md (2340 B → ~1950)

| claim group | class | evidence / check | kept |
|---|---|---|---|
| "Settled… 2026-12-06"; principle 2 "(Reworded with the user's yes on 2026-12-06…)"; "Both were answered 'for now' on 2026-12-06" | H | — | — |
| "Agents read it before planning…; terms in GLOSSARY.md" | R (AGENTS.md:5, domain.md) | — | — |
| What this is, 7 principles, Not doing, Open questions (agent asks, does not pick) | J | — | keep |

## docs/agents/workflow.md (7708 B → ~2900)

| claim group | class | evidence / check | kept |
|---|---|---|---|
| Intro: these words are about building, not the product | R (domain.md) | — | — |
| How work moves (6 steps) | R of role cards + skills; J as a map | — | 6 one-line steps, ~500 B |
| Role / Harness / Model / Provider / Assignment / Rung definitions | R `assignment.ts:15` HARNESSES, `:19` RUNGS, `:23` PROVIDERS; roles/README.md:3; models.md:3 | — | — (keep only "Avoid" synonyms if wanted, 1 line) |
| Trust ladder (row = harness+model, not model) | J | — | "Trust attaches to an Assignment row (harness+model), not a model." |
| Working session | J | — | 1 line |
| Intervention: 4 buckets, staffing vs guidance rules | J (long) | — | ~500 B: four buckets one line each + "a guidance call names where it was written down; repeat = staffing" |
| Product question for the user (3-part test) | J — stated 4× (here, builder.md:19, chief-of-staff.md:24,26) | — | keep here only, ~450 B |
| Finish line arithmetic (5 sessions, 3 days, regression count) | Etw | `./wf streak`: parse chief-of-staff handoffs' `Interventions:` lines (already required by `agent-files-check.ts:295-318`) → clean streak, days, regression count; ~50 lines | "Product-first; tooling only for an escape/breakage or a class seen in 3 counted sessions." |
| Agent-facing text: R/E/J/H classes | J | — | 2 lines |
| Where a lesson goes (code > check > card > wiki) | J | — | 1 line |
| Decided 1: installed by workflow-setup kit 0.1.0 | H (`config.json:3` kitVersion) | — | — |
| Decided 2: AGENTS.md holds instructions, CLAUDE.md points | Ea `agent-files-check.ts:151` | — | — |
| Decided 3: swap only on trial evidence, user approves every swap | J + Etw | check:agents: a commit changing a row's model/rung or adding a row in `assignment.json` needs a `User-yes: "<quote>"` trailer; ~40 lines | "Swap only when a trial beats the row; triggered, not routine." |
| Decided 4: every code ticket names its new test; seen failing on master, passing on branch | Etw | land gate (see Checks #6) | — |

## docs/agents/permissions.md (17825 B → ~3000)

| claim group | class | evidence / check | kept |
|---|---|---|---|
| Read at start; add grants with user's words; only quotes grant, "Reading" is ours | J | — | ~400 B |
| "Status, 2026-12-07: first draft… user has not read" | H | — | — |
| Approval prompts on `./wf` commands (quote repeated verbatim in roles/README.md:39) | Ea partly (`settings.json:4-10` allow `./wf push/land/preflight/check*/baseline*`) + J | — | quote + 1-line scope, once (here) |
| Builds shared Opus/Neon, staffer picks | J — **contradicts** `assignment.json:129` `userPick: true` on the Opus builder row and models.md:23 ("userPick is only the user's pick") | resolve: set Opus row `chiefMayPick`… but loader refuses chiefMayPick on CoS's own model (`assignment.ts:206`); needs a decision | 1 line after resolving |
| Quota pause: move to next row without asking | Ea (`dispatch-core.ts` default skips paused/out-of-usage rows; `row-state.ts:33-39`) | — | "Ask only when no row has usage or a pause runs past a day." |
| Gemini researcher row yes; Fable researcher row yes | R (`assignment.json:286-316` rows exist, notes carry the quotes) | — | — |
| Every builder gets a lane tab | Etw | dispatch: refuse a `builder` dispatch without `--lane` (`dispatch-core.ts:481` currently optional); ~5 lines | — |
| `./wf land --help/--dry-run` stop asking; `.git/briefs/` writes stop asking | Ea (`settings.json:5,83-88`; `:29-34`) | — | — |
| Five grants (delete landed branch, land on passing reviews, review landed tickets, close idle panes, start next coordinator) | J + Etw (1 and 4 → `./wf cleanup`, Checks #8) | — | 5-line list |
| awwwards skill grants (who uses it) | R of cards' Skills (builder.md:39, spec-review.md:34, coordinator.md:40, chief-of-staff.md:65) | — | keep only "CoS/coordinator may audit the whole app unasked; a new dependency is still the user's" |
| Gemini 5-day pause + "made real" + 4 dated sub-bullets (pause ended 2026-12-09, `pausedUntil` removed) | H (~3.6 KB) | — | — |
| Coordinator on main PC takes over, Opus or above | J + Etw | dispatch has no `coordinator` role (`dispatch-core.ts:19` ROLE_NAMES); add it with a local coordinator Assignment row (a new row = user's yes); ~15 lines | "An ending CoS may start a coordinator pane (Opus+); nothing that must outlive the session is a subagent." |
| Unstick coordinator; reviewer scratch folders; Fable builder trial + one-time Hydrogen lift | H (one-time yeses) + R (`assignment.json:134-141` note) | — | — |
| Found by 2026-12-07 sweep: main PC builds everything; talk only to CoS; panes labeled; clean up | J (3) + Ea (labels: `dispatch-core.ts:405` paneLabel) + Etw (cleanup) | optional: dispatch warns a `builder` start on a machine other than a `buildMachine` in config; ~10 lines | 3 lines |
| "Written in the workflow's own files" | R (`assignment.json:80` note; models.md:17-21) | — | — |
| Still the user's (one-way door, rows/rungs/swaps, money, permission files, sudo, other workspaces) | R of roles/README.md guardrails + chief-of-staff.md:53-55; Ea partly (`settings.json:37,63` ask on `.claude/**`) | — | ptr to roles/README guardrails |
| Prompts the user was handed (sweep tables) | H | — | — |

## docs/agents/environments.md (11654 B → ~2600)

| claim group | class | evidence / check | kept |
|---|---|---|---|
| Step 1 preflight; SessionStart hook runs it | Ea (`settings.json:221-233`) | — | — |
| Step 2 once per machine: user accepts `claude` trust in clone root; dispatch never answers it | Etw + R (`dispatch-core.ts:476,508`) | preflight: read `~/.claude.json` `projects[<root>].hasTrustDialogAccepted`, WARN with the one user step; ~15 lines | — |
| Checks: list of steps | R of `config.json:11-34` and **wrong** (omits `test`, `config.json:25-29`) | — | — |
| Runtime: needs `npm ci`, `.env.local` with `NASA_API_KEY`, network | R (`config.json:12,60-64`, preflight env check) | — | — |
| "There is no `.env.local.example` although the README names one" | R, **false** (README.md:52 names none) | — | — |
| Runtime: start `npm run dev` in background, read the port line; look in a real browser, `curl` proves only status; stop and confirm port free | J | — | ~450 B |
| "As of 2026-12-06 GET / answers 200…"; Runtime check stays planned until a row | H; R (runtime-check.md:48, `agent-files-check.ts:109`) | — | — |
| Audit tool chrome-devtools-axi: path, browser env vars, reduced-motion flag, heredoc→file | J (~400) + H ("run 2026-12-08", "1.15.0 already in cache") + Etw | preflight INFO: axi binary present, a Chrome found (or `CHROME_DEVTOOLS_AXI_EXECUTABLE_PATH` set); ~15 lines | 3 lines: path, env vars, "software rendering: frame rate means nothing" |
| Run windows | R (`config.json:38-43`, `push-decision.ts:9-15`; `starts` is `[]` so moot) | — | "During a routine run keep pushes small." |
| Cloud session has no secrets/machines | J | — | 1 line |
| Machines intro + omarchy/main PC: harnesses on PATH, Herdr hooks, Node version, capacity | Etw (harness/hook lists) + R (capacity `assignment.json:327-341`; Node `preflight.mjs:186-190`) | preflight: list Assignment harnesses missing from PATH, `herdr integration status` per harness; ~25 lines | — |
| omarchy trap: eslint pinned `^8` for Next 14 | R, **false/stale** (`package.json:34-35` eslint ^9.39.5, next ^16.5) | — | — |
| omarchy trap: one command per Bash call | Ea (`command-shape.ts`, `settings.json:195-204`) | — | — |
| "Cannot run yet: no .env.local (2026-12-06)" | Ea (preflight env, `config.json:60-64`) + H | — | — |
| main PC: `ssh pc "zsh -lic '…'"`, keep stderr for dispatch, git creds via Windows CM, dispatch-from-omarchy recipe, agy fresh-worktree preflight noise | J | — | ~800 B |
| main PC: sign-ins 2026-12-06, trust entry added 17:45, grok out of usage | H; R (`assignment.json:113` when) | — | — |
| Which tasks go where table | J | — | keep |
| Handing over | R (handoffs/README.md; `agent-files-check.ts:299-321`) | — | — |
| Quirk: `git log` in a pane opens `less` | Etw | dispatch sets `GIT_PAGER=cat PAGER=cat` in the pane env; ~3 lines | — |
| Quirk: `window is not defined` from Three.js on server | Etw (build already fails loudly) | ESLint `no-restricted-imports` for `three`, `@react-three/*` outside `src/components/Scene/**`; ~10 lines config | — |
| Quirk: stale `.next/dev` cache → 500 | J | — | 1 line |
| Quirk: Chrome extension on the other machine; reverse tunnel | J | — | 2 lines |
| Quirk: empty `node_modules` on main PC refused a land | Etw | preflight FAIL and land pre-check on empty `node_modules` (preflight `deps` check exists, `preflight.mjs:207-213`; extend to "dir exists but empty"); ~8 lines | — |
| Quirk: ports busy | Ea (`config.json:54-58` preflight ports) | — | — |

## docs/agents/herdr.md (4925 B → ~800)

| claim group | class | evidence / check | kept |
|---|---|---|---|
| Why Herdr; syntax is `herdr --help` | J/R | — | 1 line |
| Setup: hooks per harness | Etw | preflight `herdr integration status` vs Assignment harnesses (Checks #3) | — |
| Setup: workspace label; add machine capacity | R (`config.json:44-46`; `assignment.json:320-342`; dispatch refuses ≠1 workspace, `dispatch-core.ts:483-486`) | — | — |
| Start an agent: what dispatch does, statuses | R of `./wf dispatch --help` (`dispatch-core.ts:461-509`) | — | "Start agents only with `./wf dispatch` (see `--help`)." |
| One start at a time | Ea (`dispatch.mjs:14-16` trust slot, status `busy`) | — | — |
| Lanes; user quote 2026-12-06 21:59 | Etw (require `--lane`) + H | — | "Split parallel builders by plan/folder; say in each brief what the other lane owns." |
| Pane labels | Ea (`dispatch-core.ts:405`) | — | — |
| How many: capacity; `--force` is user's | Ea (capacity refusal, `dispatch-core.ts:1583`) | — | — |
| Different providers | Ea (`assignment.ts:182-217`) | — | — |
| Watch: background `herdr agent wait` same turn, no polling; `idle` is not done, read the done line; `--until working` on an idle agent | J (dup chief-of-staff.md:18) | — | ~300 B, here only |
| Fix round via `--resume`; pane lifecycle | R (dispatch help `:497`; roles/README.md:49) | — | — |
| Never: other workspace | Ea (dispatch refuses) | — | — |
| Never: close panes not started (except idle/handed-over) | Etw (`./wf cleanup`) | — | — |
| Never: `herdr agent start` by hand; stop server | Etw | `settings.json` deny `Bash(herdr agent start*)`, `Bash(herdr server stop*)` (user's yes: permission file); 2 lines | — |

## docs/agents/models.md (10137 B → ~1500)

| claim group | class | evidence / check | kept |
|---|---|---|---|
| Intro: Assignment, first row default, `when`, machines, loader | R (`assignment.json:2` `$comment`; `assignment.ts:1-2`) | — | — |
| No builder with usage → ask user once per batch | J (stated 3×: here :7, chief-of-staff.md:23, permissions.md:13) | — | keep here only |
| Starting Assignment carried over from another repo | H | — | — |
| Second provider asap; one provider → different model | J | — | 1 line |
| Add a harness: onboarding checklist, rows at trial | J (ptr trust-ladder) | — | 1 line |
| Builder pick order: default → chiefMayPick → supervised; userPick is user's | R (dispatch default `dispatch-core.ts:467`; loader `assignment.ts:198-216`) | — | — |
| Don't stack one model; run `./wf balance` first | Ea (dispatch runs balance itself, `dispatch-core.ts:1646-1653`, `--balance-ok`) | — | — |
| Narrow → cheap row, risky → strongest | J | — | 1 line |
| A fix commit after reviews gets one more review | Etw | review ledger at land (Checks #5) | — |
| CoS subagents default to cheaper model | Ea partly (`subagent-model.ts:8-17` requires a model, suggests sonnet) | optional: refuse `opus`/fable unless prompt has "Reason:"; ~5 lines | — |
| Pausing a row (7 bullets) | R (`row-state.ts:29-39`, `assignment.ts:56-62`, `dispatch-core.ts:461-470,490-495`, `dispatch.mjs:22-24`) | — | — |
| "Out of usage is the words in `when`, not a field" | Etw | add `outOfUsageUntil: YYYY-MM-DD` (replace text match `row-state.ts:9`); loader WARNs on a past `pausedUntil`/`outOfUsageUntil`; ~25 lines | — |
| Swap checklist 1 (edit row; check:agents refuses model in cards; loader) | Ea (`agent-files-check.ts:243-249`; `agent-files.mjs:81`) | — | — |
| Swap checklist 2: routine's own settings | J | — | 1 line |
| Swap checklist 3 / Say which model ran: Models line in RUNS.md, write what ran | Ea partly (`plan-check.ts:12` review-on-builder-model) + Etw (missing `Models:` line per RUNS entry; ~10 lines) + J | — | "Write the model that ran, never the Assignment's." |
| How to set the model: claude/agy/grok headless flags, PID waits, read-only | Etw | `./wf review <role> <name> <brief> --headless`: builds the command from the row (`agy … --settings .agents/agy-reviewer-settings.json -p` last; `grok -p --permission-mode plan`; `claude -p --model`), runs reviews in parallel, waits on PIDs; ~70 lines | "Never `/model` inside a pane." |
| A review that refuses: paste findings verbatim; audit answers each; broken written rule → user | J (Etw partly via ledger) | — | ~500 B |
| Escape → record, move row up a model | J | — | 1 line |

## docs/agents/standards.md (1446 B → ~450)

| claim group | class | evidence / check | kept |
|---|---|---|---|
| This is code-review's standards-sources list | R (code-review skill) | — | — |
| "VISION Principles: still the skeleton, holds no rule" | **false** (VISION.md:9-17 has 7 principles) | — | list VISION Principles |
| "The repo has no… GLOSSARY.md" | **false** (GLOSSARY.md exists) | — | list GLOSSARY.md |
| Tooling isn't a standard; skip what it enforces; smell baseline | R (code-review skill) | — | — |
| American spelling in product text | J / Etw | vitest scanning `src/**/*.tsx` text for a British-spelling list (colour, centre, metre, kilometre, -ise); ~30 lines | 1 line if no test |
| Adding a standard | R (workflow.md "Where a lesson goes") | — | — |

## docs/agents/merge-danger.md (2666 B → ~900)

| claim group | class | evidence / check | kept |
|---|---|---|---|
| Template is the pr skill's; reports use Summary/Evidence/Merge danger | J/R (`.agents/skills/pr`) | — | 2 lines |
| Evidence: failing-then-passing test with counts; say what wasn't shown at runtime | J (Etw part via land baseline gate) | — | 2 lines |
| One-way door: a deploy | J + Etw | land: refuse a diff adding deploy config (`vercel.json`, `.vercel/`, `.github/workflows/`) without `--one-way-yes`; part of Checks #6 | 1 line |
| One-way: key in browser (`NEXT_PUBLIC_`) | Ea for NASA (`secret-check.test.ts:54`); Etw generally (any new `NEXT_PUBLIC_` in diff → `--one-way-yes`) | — | — |
| One-way: secret in a commit | Ea (`secret-check.test.ts:80`; `.gitignore:29-30`; `settings.json:61-62` ask on `.env*`) | — | — |
| One-way: history on master | Ea (`land.mjs:15-17` ff-only, never force; `settings.json:91` deny `git reset --hard`); Etw deny `Bash(git push*)` | — | — |
| No DB/migrations/API/package today; add door when added | J | — | 1 line |
| Blast radius (placeholder, no words defined) | — | — | — |

## docs/agents/issue-tracker.md (5241 B → ~1300)

| claim group | class | evidence / check | kept |
|---|---|---|---|
| Plan dir, spec table (`#`, Status last), one file per ticket, row per ticket, status word first | Ea (`plan-check.ts:19-30` status-mismatch, missing-row, missing-ticket, unknown-status) | — | ptr to template + "`./wf check:plans` says what's wrong" |
| Blocked by / Stops at | J (plan:next reads Blocked by) | — | 2 lines |
| Where line values | Ea (`plan-check.ts:56-66` missing-where, unknown-where) | — | — |
| Removes line; builder deletes what it names | Ea presence (`plan-check.ts:64`); J for the deletion | — | 1 line |
| Checkboxes = acceptance; code ticket names its new test | J / Etw (land gate) | — | — |
| HANDOFF.md + RUNS.md with Models line | Ea partly (`plan-check.ts:12`) | — | — |
| Commit messages start `<Plan> NN:` | Etw | commit-msg hook: on a branch matching a ticket, require the prefix; ~25 lines | — |
| Ticket outline | R (`templates/plan/issues/01-example.md`) | — | — |
| Open question line format; ticket → needs-info | Ea (`plan-check.ts:87`, `open-question-not-needs-info`) | — | — |
| Ask in the user's words, one worked example; `Answered (user, date):` | J | — | 2 lines |
| "publish to"/"fetch" skill adapters; Wayfinding map/child/claim/resolve | J (skill config) | — | ~800 B |

## docs/agents/triage-labels.md (1231 B → ~200)

| five labels map to themselves; `done (date, sha)` | R (`plan-check.ts:40-51` KNOWN_STATUSES; `:98` statusWord) | — | "Skill triage labels are used verbatim as `Status:` words, plus `done (<date>, <sha>)`." |
|---|---|---|---|

## docs/agents/domain.md (2042 B → ~300)

| claim group | class | evidence / check | kept |
|---|---|---|---|
| GLOSSARY-MAP / multi-context layout / `docs/adr/` trees; proceed silently if absent | R (upstream skill boilerplate; repo has neither `GLOSSARY-MAP.md` nor `docs/adr/`) | — | — |
| Use glossary terms, not its Avoid words; flag ADR conflicts | J (Etw optional: glossary Avoid test) | — | 2 lines |

## docs/agents/roles/README.md (4670 B → ~1300)

| claim group | class | evidence / check | kept |
|---|---|---|---|
| A role is…; a brief needs only "read your card" | R (workflow.md Words; `dispatch-core.ts:413` composeBrief sends exactly that) | — | — |
| Cards name no model; check:agents fails on row/card mismatches, Status | Ea (`agent-files-check.ts:95-123,243-249`) | — | — |
| Briefs saved in handoffs or `.git/briefs/`, not a harness scratchpad | J | — | 1 line |
| Every card's sections list | Ea — this list **is** the check's config (`agent-files-check.ts:173`) | — | keep |
| Done line format | Ea for handoffs (`agent-files-check.ts:267`); J for live reports | — | keep format block |
| Guardrail: user merges PRs; land with `./wf land` from trunk checkout | J + Ea (`land-decision.ts:35-60`) | — | 1 line |
| Guardrail: one-way door waits | J (dup merge-danger) | — | ptr |
| Guardrail: approval card + full 2026-12-07 quote | J + H (quote dup permissions.md:11) | — | 1 line + ptr |
| Guardrail: commits name the user | Ea (`author-check.mjs`; pre-commit, push, land) | — | — |
| Guardrail: upstream skills stay as shipped | Etw | check:agents: hash `.agents/skills/<name>` for `skills-lock.json` entries vs `computedHash`; ~25 lines (confirm the hash algorithm) | — |
| Guardrail: sudo, services, dotfiles are the user's | J / Etw (`settings.json` deny `Bash(sudo *)`) | — | 1 line |
| Review not on builder's model/provider | Ea (`assignment.ts:182-196`; `dispatch-core.ts:84-113`; `plan-check.ts:12`) | — | — |
| Pane labels; pane lifecycle | Ea (`dispatch-core.ts:405`) + J (dup herdr.md) | — | — |
| Push only with `./wf push` | Etw | `settings.json` deny `Bash(git push*)`; 1 line (user's yes) | — |
| Only this repo's Herdr workspace; verify after dispatch | Ea (`dispatch-core.ts:483-486`) + Etw (dispatch verifies the opened pane's workspace itself; ~10 lines) | — | — |

## docs/agents/roles/chief-of-staff.md (11988 B → ~3800)

| claim group | class | evidence / check | kept |
|---|---|---|---|
| Purpose; Given (user, latest handoff, queue; check handoff tasks against repo; decided questions not re-asked; deadlines checked) | J | — | ~600 B |
| Wiki index; wiki pages are records, the rule is Assignment/card/code | J | — | 1 line |
| Count clean streak + regression count at start, tell user | Etw (`./wf streak`) | — | — |
| Product-first; no tooling unless escape; file ticket at 3 sessions | J (dup workflow.md Finish line) | — | ptr |
| Label own pane `herdr pane rename "$HERDR_PANE_ID"` | Etw | SessionStart hook renames the pane when `HERDR_PANE_ID` is set; ~10 lines | — |
| Smart zone 150k; hook prints a line | Ea (`context-size.mjs`, `config.json:52`) | — | — |
| At the boundary: commit+push, retro, handoff; work that may outlast the session runs in a pane; + 2026-12-07 quote | J + H (quote) | — | 2 lines |
| Watching Herdr builders | R (dup herdr.md "Watch") | — | — |
| Dispatching | R (`./wf dispatch --help`) | — | — |
| Cleanup after landing; worktree-isolated subagents cleanup; stale processes | Etw (`./wf cleanup`) | — | "Ask the user if auto mode refuses a `kill`." |
| Judgment calls when user away → handoff sections | J | — | 2 lines |
| Picking builders/reviewers | R (models.md; loader) | — | — |
| Side sessions: answer what the repo answers; pointer in repo | J | — | 2 lines |
| Spawn with explicit model flag | Ea (dispatch passes `--model`) | — | — |
| Subagent models | Ea (`subagent-model.ts`) | — | — |
| Builder's design question → product test | R (dup workflow.md) | — | ptr |
| Handing a step to the user: say what was checked and when | J | — | 2 lines |
| Relaying the user's yes yourself, quote + `date`; 2026-12-06 refusal | J + H | — | 1 line |
| User talks to CoS only; a handed step = staffing | J (dup permissions sweep) | — | 1 line |
| Hands back: Interventions line format, ask "any calls I missed?", uncertain = staffing | Ea presence (`agent-files-check.ts:295-318`) + Etw format (regex on counts and `counted yes|no`; ~10 lines) + J | — | 2 lines |
| Work the user can see: own panes, lanes, reviews in panes below `trusted` | J | — | ~400 B |
| May not touch: guardrails; swaps/rows/rungs; other workspaces | R (roles/README; models.md) + Etw (`User-yes:` trailer) | — | — |
| May not touch: Claude settings/trust files even on yes; hand a short `!` script | Ea (`settings.json:37-38,63-64` ask) + J | — | 1 line ("hand a short `! script.sh`, after its dry run") |
| Skills list; awwwards quote; don't grill in-session | J + H (quote) | — | ~400 B |
| Who can fill; Rungs | R (Assignment) ; J (rungs) | — | rungs ~400 B |

## docs/agents/roles/builder.md (4139 B → ~1500)

| claim group | class | evidence / check | kept |
|---|---|---|---|
| Purpose; given ticket + brief (brief doesn't repeat card) | J | — | keep |
| Commits start with ticket name | Etw (commit-msg hook) | — | — |
| Report contents (hash, counts, removed, reviewer models, Evidence/Merge danger) | J | — | 1 line |
| Product question test | R (dup workflow.md) | — | ptr |
| Done line | R (roles/README) | — | — |
| `git log -1` names the user | Ea (`author-check.mjs`, pre-commit) | — | — |
| Don't touch Status/checkboxes/table row in local flow | J | — | 1 line |
| Never weaken a test/lint/gate | Etw | land/pre-commit flag: diff removes `it(`/`test(`/`expect(` lines, or edits `eslint.config.mjs`, `config.json` `check.steps`, `.githooks/`, `.agents/workflow/*check*` → require `--check-change-ok "<reason>"`; ~30 lines | "A change to a check is named in the report." |
| Reviews: two rows; below trusted CoS starts them in panes | J | — | 1 line |
| `./wf baseline` not hand-made worktrees | Ea (`baseline.mjs:1-9`) | — | — |
| Skills; awwwards quote | J + H | — | ~400 B |
| Who can fill | R (`assignment.ts:15`) | — | — |
| Rungs | J (dup ×6 cards) | — | ~300 B |

## docs/agents/roles/coordinator.md (3205 B → ~1300)

| claim group | class | evidence / check | kept |
|---|---|---|---|
| Purpose; given | J | — | keep |
| Sets Status/checkboxes/row at merge | J (Etw: land refuses unless `done`, Checks #6) | — | — |
| RUNS.md entry with Models line | Ea partly / Etw (missing-Models) | — | — |
| Trust ladder tally for rows below trusted | J | — | 1 line |
| May not touch: refused review; plan-check flagged ticket; untested-on-master ticket | J; Ea (`plan:next` skips flagged); Etw (baseline gate) | — | 1 line |
| Hold a landing whose companion half hasn't landed | J | — | 1 line |
| Push only `./wf push` | Etw (deny `git push`) | — | — |
| awwwards audit quote | H + J | — | 1 line |
| Who can fill; Rungs | R; J | — | rungs ~300 B |

## docs/agents/roles/standards-review.md (2469 B → ~1400), spec-review.md (2057 → ~1100), runtime-check.md (1944 → ~1200), researcher.md (1695 → ~1000)

| claim group | class | evidence / check | kept |
|---|---|---|---|
| Purpose/Given/Hands back (findings with file:line and the rule; a check failure quotes the log) | J | — | keep |
| Stub-checker test of a changed gate; weakened check is blocking | J (Etw partly via #10 below) | — | keep |
| Reviewer is read-only | Ea for agy (`.agents/agy-reviewer-settings.json`) ; Etw for claude/grok via `./wf review` (`--permission-mode plan`) | — | — |
| Status/checkboxes aren't a finding | J (dup ×2) | — | 1 line each |
| Guardrails ptr; Done line; Who can fill | R | — | — |
| awwwards in spec review (quote) | J + H | — | 1 line |
| Runtime: stop servers you started; dev build + test data | J | — | keep |
| Runtime Status `planned (…)` | Ea (`agent-files-check.ts:91,118`) | — | keep (it's data) |
| Researcher writes only its findings file | J | — | keep |
| Rungs ×4 | J (same shape in all 6 cards; the check requires the section) | — | ~250 B each |

## docs/agents/templates/plan/* (4202 B → ~3500) and roles/briefs/* (1592 B → ~1400)

| claim group | class | evidence / check | kept |
|---|---|---|---|
| spec.md, issues/01-example.md | Ea (they are the format `plan-check.ts` holds) | — | keep |
| HANDOFF.md step 2–3 (pick first ready, blockers done, Where) | R (`./wf plan:next`, `plan-next.ts`) | — | "`./wf plan:next` names it." |
| HANDOFF.md step 5 landing conditions (own check, reviews, baseline test, not one-way, Status done; never force-push) | Etw (land gates #6) / Ea (never force: `land.mjs:15-17`) | — | "Land with `./wf land` when it accepts; otherwise needs-info + Open question." |
| HANDOFF.md steps 1,4,6,7; "not clean" path | J | — | keep |
| briefs: fill-in templates; fix brief never narrows a criterion | J | — | keep |

## docs/agents/assignment.json prose (not counted below; ~5 KB of strings in a 15.4 KB file)

- `$comment` (~1.9 KB, line 2): R of `assignment.ts:33-63` and models.md. Replace with a JSON Schema (`assignment.schema.json`, generated or hand-written ~80 lines) plus `"$schema"`; or cut to one line.
- `when` texts "out of usage until 2026-12-15 11:41 AM ET (…)" ×4 (lines 113, 206, 273, 306): matched as text by `row-state.ts:9`, so these rows stay "out of usage" after 12-15 until someone edits prose → `outOfUsageUntil` field.
- Sonnet researcher `when` (line 298) still says "while Gemini is paused (until 2026-12-13)": the pause ended 2026-12-09 (permissions.md:37). Stale.
- Fable rows' notes carry user quotes (lines 140, 314–315): H.

## Duplication (same rule in several places)

| rule | where | keep in |
|---|---|---|
| Product-question test | workflow.md:54-56, builder.md:19, chief-of-staff.md:24,26 | workflow.md |
| Approval-card exception + full 2026-12-07 quote | permissions.md:11, roles/README.md:39, chief-of-staff.md:52 | permissions.md |
| No builder has usage → ask once per batch | models.md:7, chief-of-staff.md:23, permissions.md:13 | models.md |
| Herdr wait/read-done-line/pane lifecycle | herdr.md:24-28, chief-of-staff.md:18, roles/README.md:49 | herdr.md |
| Verify the pane's workspace after dispatch | herdr.md:32, roles/README.md:51, chief-of-staff.md:54 | dispatch (Etw) |
| Close only own panes / idle exception | herdr.md:33, chief-of-staff.md:54, permissions.md:23,58 | `./wf cleanup` |
| awwwards grants | permissions.md:28-30, builder.md:39, spec-review.md:34, coordinator.md:40, chief-of-staff.md:65 | cards' Skills (1 line each) |
| Model swap / new row / rung = user's | workflow.md:76, models.md:45, permissions.md:72, chief-of-staff.md:53, assignment.json:88 | check (`User-yes:` trailer) |
| Review not on builder model/provider | roles/README.md:48, models.md:27, templates HANDOFF.md:18, herdr.md:22 | loader (already) |
| New test fails on master, passes on branch | workflow.md:77, coordinator.md:28, issue-tracker.md:22, HANDOFF.md:19, builder.md (via implement-ticket) | land gate |
| Push only with `./wf push` | roles/README.md:50, coordinator.md:30 | settings deny |
| One-way door waits | roles/README.md:38, merge-danger.md:15, permissions.md:71, HANDOFF.md:19 | merge-danger.md |
| Rungs meaning | 6 cards × "Rungs" + wiki/trust-ladder.md | cards (short) |
| Preflight at start | AGENTS.md:9, environments.md:7, chief-of-staff.md:10 | hook + AGENTS.md |

## History inside instruction files

permissions.md (~9 KB: Gemini pause saga lines 32-38, coordinator/unstick/scratch/Fable entries 40-48, sweep provenance 50-60, prompts 77-79); environments.md (~1.5 KB: "As of 2026-12-06", audit-tool run notes, main-PC sign-ins/trust 66-68, dated quirks); chief-of-staff.md (~0.9 KB: 2026-12-07 quote :17, 2026-12-06 relay refusal :28, awwwards quote :65); roles/README.md:39 (quote); herdr.md:20 (quote); workflow.md:74; models.md:11; VISION.md:3,12,29; assignment.json notes.

## Checks worth writing (most prose removed per line of code first)

| # | check | where | ~lines | prose removed | B/line |
|---|---|---|---|---|---|
| 1 | Deny rules: `Bash(git push*)` (forces `./wf push`), `Bash(git push --force*)`, `Bash(herdr agent start*)`, `Bash(herdr server stop*)`, `Bash(sudo *)` — permission file, needs the user's yes | `.claude/settings.json` deny | 5 | ~0.7 KB | ~140 |
| 2 | Assignment: `outOfUsageUntil` date field; loader WARN on past `pausedUntil`/`outOfUsageUntil`; JSON Schema replacing `$comment` | `assignment.ts`, `row-state.ts:9` | 25 (+schema) | ~0.6 KB md + ~2.5 KB json prose | ~120 |
| 3 | Preflight machine facts: Assignment harnesses missing from PATH; `herdr integration status` per harness; Claude trust entry for repo root; empty `node_modules` FAIL; axi/Chrome INFO | `preflight.mjs` | 60 | ~3.5 KB (environments machines/quirks, herdr setup) | ~58 |
| 4 | Dispatch tweaks: `--lane` required for builder; `GIT_PAGER=cat` in pane env; verify the opened pane's workspace; `coordinator` role (min model) | `dispatch-core.ts` | 30 | ~1.3 KB | ~43 |
| 5 | Review ledger: dispatch appends `{branch, role, model, provider, rung, sha}` to `.git/briefs/ledger.jsonl`; land requires spec+standards reviews covering HEAD on another model/provider (fix commits re-reviewed) and refuses a `trial` builder's branch | `dispatch-core.ts`, `land-decision.ts` | 80 | ~2.2 KB | ~28 |
| 6 | Land gates: ticket `Status: done` on branch; new test (named in the `Tests first:` line) fails under `./wf baseline` and passes on the result; one-way-door diff scan (new `NEXT_PUBLIC_`, deploy config, new dependency, `.env*`) requires `--one-way-yes "<quote>"` | `land-decision.ts`, `land.mjs` | 90 | ~2.5 KB | ~28 |
| 7 | Check-weakening guard: diff deletes test cases or edits eslint/`check.steps`/hooks/gate scripts → `--check-change-ok "<reason>"` | pre-commit or land | 30 | ~0.7 KB | ~23 |
| 8 | `./wf cleanup <branch>`: verify `git cherry` empty, close this workspace's panes labeled with it, remove worktree, delete branch, list processes in that worktree | new `cleanup.mjs` | 70 | ~1.7 KB | ~24 |
| 9 | `./wf streak` + Interventions line format lint | new + `agent-files-check.ts` | 60 | ~1.3 KB | ~22 |
| 10 | `./wf review --headless`: per-harness read-only command from the row, parallel, PID waits | new | 70 | ~1.4 KB | ~20 |
| 11 | `User-yes:` trailer required on commits that add an Assignment row or change a model/rung | `agent-files-check.ts` or commit-msg | 40 | ~0.8 KB (5 places) | ~20 |
| 12 | Upstream skills unchanged vs `skills-lock.json` `computedHash` | `agent-files-check.ts` | 25 | ~0.2 KB (prevents drift) | ~8 |
| 13 | commit-msg `<Plan> NN:` prefix; plan-check `missing-models-line` in RUNS.md | hooks, `plan-check.ts` | 35 | ~0.5 KB | ~14 |
| 14 | Regrowth guards: check:agents `history-in-instructions` (dated/clock-time lines in `docs/agents/*.md`, `roles/*.md` beyond a small budget) and a per-file byte budget | `agent-files-check.ts` | 30 | 0 now; holds the ~13 KB cut | — |
| 15 | ESLint `no-restricted-imports` (three/@react-three outside `src/components/Scene/**`); vitest British-spelling and GLOSSARY Avoid-word scans | `eslint.config.mjs`, `src/**/*.test.ts` | 70 | ~0.9 KB | ~13 |

## Totals (25 files: root 4, VISION, 10 `docs/agents/*.md`, 8 role cards, 3 templates, 2 briefs)

| | bytes |
|---|---|
| now | 114,179 |
| R (restates; delete), incl. ~1.1 KB of false/stale claims | ~25,600 |
| Ea (enforced already; delete) | ~8,000 |
| Etw (delete once its check exists) | ~12,000 |
| H (history; to wiki or delete) | ~13,200 |
| J (judgment, raw) | ~55,300 |
| post-prune (J compressed + data/templates) | ~41,400 |
| of which README (human, not agent-loaded) | ~4,300 |
| of which templates/briefs (data) | ~4,900 |
| agent-loaded prose after prune | ~32,000 (from ~105,000) |

Without the Etw checks, keep that prose compressed (~4 KB): post-prune ~45 KB.

| file | now | R | Ea | Etw | H | J raw | post |
|---|---|---|---|---|---|---|---|
| AGENTS.md | 2089 | 500 | 150 | 0 | 0 | 1439 | 1400 |
| CLAUDE.md | 11 | 0 | 11 | 0 | 0 | 0 | 11 |
| README.md | 4607 | 300 | 0 | 0 | 0 | 4307 | 4300 |
| GLOSSARY.md | 2296 | 0 | 0 | 0 | 0 | 2296 | 2296 |
| VISION.md | 2340 | 150 | 0 | 0 | 250 | 1940 | 1950 |
| workflow.md | 7708 | 1300 | 90 | 1020 | 200 | 5098 | 2900 |
| permissions.md | 17825 | 3000 | 700 | 900 | 9025 | 4200 | 3000 |
| environments.md | 11654 | 2700 | 600 | 3000 | 1554 | 3800 | 2600 |
| herdr.md | 4925 | 2525 | 0 | 900 | 200 | 1300 | 800 |
| models.md | 10137 | 4800 | 300 | 1700 | 250 | 3087 | 1500 |
| standards.md | 1446 | 1000 | 0 | 330 | 0 | 116 | 450 |
| merge-danger.md | 2666 | 500 | 600 | 400 | 0 | 1166 | 900 |
| issue-tracker.md | 5241 | 450 | 2500 | 320 | 0 | 1971 | 1300 |
| triage-labels.md | 1231 | 1000 | 0 | 0 | 0 | 231 | 200 |
| domain.md | 2042 | 1600 | 0 | 0 | 0 | 442 | 300 |
| roles/README.md | 4670 | 500 | 1270 | 300 | 400 | 2200 | 1300 |
| chief-of-staff.md | 11988 | 1800 | 1200 | 1750 | 900 | 6338 | 3800 |
| builder.md | 4139 | 1100 | 250 | 500 | 100 | 2189 | 1500 |
| coordinator.md | 3205 | 530 | 250 | 200 | 250 | 1975 | 1300 |
| standards-review.md | 2469 | 300 | 100 | 200 | 0 | 1869 | 1400 |
| spec-review.md | 2057 | 400 | 0 | 0 | 100 | 1557 | 1100 |
| runtime-check.md | 1944 | 300 | 0 | 0 | 0 | 1644 | 1200 |
| researcher.md | 1695 | 250 | 0 | 0 | 0 | 1445 | 1000 |
| templates/plan/* | 4202 | 400 | 0 | 500 | 0 | 3302 | 3500 |
| roles/briefs/* | 1592 | 200 | 0 | 0 | 0 | 1392 | 1400 |
