# Context audit: `docs/agents/wiki/` and `docs/agents/handoffs/` (2026-12-10)

Read-only analysis. Sizes are bytes as of master `953315f`. Today is 2026-12-10; the repo's first commit day is 2026-12-06, so everything here is 1 to 4 days old.

## 0. Where `./wf` lives (places to add checks)

| What | File | Hook point |
|---|---|---|
| Entry | `/wf` (sh) -> `.agents/workflow/cli.mjs` | `COMMANDS` map (lines 16-35): add `now`, `wait`, `context`, `streak`, `stop`, `wiki:lint` here |
| `./wf check` | `check.mjs` -> fixed steps `check-plans.mjs` (+`plan-check.ts`), `check-agents.mjs` (+`agent-files-check.ts`), then `check.steps` in `config.json` | New rule = new `FINDING_KINDS` entry in `agent-files-check.ts` (lines 22-33) with data read in `agent-files.mjs`; or a step `{name, cmd, preCommit:true}` in `.agents/workflow/config.json` |
| Existing doc lints | `agent-files-check.ts`: `handoff-done-line`, `handoff-interventions` (from `handoffLintFrom` = 2026-12-06, `settings.mjs:82`), `card-section-missing`, `skill-unknown`, `model-in-instructions` | Extend, do not add a new runner |
| Pre-commit | `pre-commit.mjs` + `pre-commit-steps.ts` (docs-only commits run plan + agent-files checks only) | Refusals on staged paths (e.g. `.claude/settings*.json`) |
| Hooks | `context-size.mjs` (UserPromptSubmit only, 150k), `command-shape.ts`/`command-shape-hook.mjs` (one-command), `subagent-model-hook.mjs`, `session-preflight-hook.mjs` | Registration lives in `.claude/settings.json`, which a chief may not edit (card line 55): user applies it |
| Dispatch / balance | `dispatch-core.ts` (89 KB), `dispatch.mjs`, `balance-core.ts`, `assignment.ts` | Role list, row picking, lane, capacity message |
| Preflight | `preflight.mjs` + `preflight-*.ts` | Roll call of panes, background pids, clock |
| Paths | `settings.mjs:46` `HANDOFFS_DIR` | Retention constants |

Commands that do NOT exist today: `now`, `wait`, `context`, `mem`, `stop`, `load`, `streak`, `wiki:lint`, `commit`. Workflow-tooling tickets 05, 06, 07, 08, 09, 10, 11, 12, 13, 14, 15, 16, 17 are all `ready-for-agent` and unbuilt; 20 to 24 `needs-triage`.

## 1. What is read at session start, and how big

Role text told to be read by a chief-of-staff session (AGENTS.md "Environments", "Standing permissions", "Workflow", "Roles"; card "Given"):

| Item | Bytes | Told by | Note |
|---|---:|---|---|
| `AGENTS.md` (+ `CLAUDE.md` pointer) | 2,089 | harness | |
| `docs/agents/permissions.md` | 17,825 | AGENTS.md ("every session") | largest mandatory file; not in my group |
| `docs/agents/workflow.md` | 7,708 | AGENTS.md | |
| `roles/chief-of-staff.md` | 11,988 | AGENTS.md | |
| `roles/README.md` (done line, guardrails) | 4,670 | AGENTS.md | |
| `.agents/skills/chief-of-staff/SKILL.md` | 4,470 | user starts session with it | tells the chief to write a wiki and read `index.md` before every decision/brief ("Query") |
| latest handoff (`2026-12-10a`) | 5,433 | card "Given" | |
| `docs/plans/QUEUE.md` | 3,999 | card | |
| `docs/VISION.md` | 2,340 | AGENTS.md "before planning" | |
| `environments.md` ("the section you need") | 11,654 whole file | AGENTS.md | |
| Subtotal, chief of staff | ~72,000 | | about 18k tokens before any work |
| `roles/coordinator.md` (when the chief also coordinates) | 3,205 | card line 5 | |
| `wiki/index.md` | 21,460 | card line 14 ("open when a past decision, retro or note is needed"); SKILL.md "Query" says read before a decision | conditional in the card, unconditional in the skill; retros 4, 9, 10 and 11 all say the opening read is too big ("63k floor of a fresh session", tenth retro) |
| On demand: `models.md` 10,137; `herdr.md` 4,925; `assignment.json` 15,445; `issue-tracker.md` 5,241 | | | |

Handoff 2026-12-10a reads only `permissions.md` as "Read first"; none of the last four handoffs name a wiki page. Sizes of the other records a session then reads:

| Record | Bytes |
|---|---:|
| Latest handoff `2026-12-10a-chief-of-staff.md` | 5,433 |
| Handoff median (30 files) | ~10,000; mean 9,956; largest `2026-12-08f` 21,727 |
| Typical coordinator brief (`coordinate-pc*.md`: 8,188 / 5,169 / 3,186 / 5,676 / 3,726 / 7,836 / 8,467 / 4,929) | median ~5,400 |
| Typical coordinator report (`pc-coord*-report.md`: 23,420 / 15,119 / 10,589 / 12,508 / 13,078 / 16,058 / 8,569 / 2,332 so far) | median ~12,800 |
| Typical builder / reviewer brief | 1,000 to 4,000 |
| Typical reviewer findings file | 5,000 to 20,000 |

### `wiki/index.md` breakdown (79 lines, 21,460 bytes, 46 entries)

| Section | Entries | Bytes | Share |
|---|---:|---:|---:|
| Retros | 25 | 14,544 | 68% |
| Decisions | 15 | 5,028 | 23% |
| Research and sources | 2 | 479 | 2% |
| Running threads, project, user, carried-over | 4 | 709 | 3% |
| Header prose + blank lines + headings | | ~700 | 3% |

42 of 46 entries exceed 160 characters; only 4 fit.

## 2. Proposed `index.md` format (hard budget)

Format: `- [slug](slug.md): <date>, <what it is, <= 90 chars>` and the whole line <= 160 characters, enforced by a `wiki-index-line` finding in `agent-files-check.ts` (read `docs/agents/wiki/index.md` in `agent-files.mjs`). Same check, same place: (a) every `wiki/*.md` has exactly one entry and every entry resolves (orphan and dead-link check, replacing the SKILL.md "Lint" prose); (b) retro entries are `- [retro-NN](file): date, three tags` (e.g. `chained cmd, late 150k warning, hand-rolled wait`); (c) detail goes in the page, not the index; (d) header prose <= 3 lines.

Estimate: 46 entries x ~130 chars + headings ~ **6.5 KB (from 21.5 KB, -15 KB, -70%)**. If the 25 retros collapse to one line ("`retro-*.md`, one per session, newest last, ls the folder") the index is **~3.5 KB (-84%)**, and retros then need no index lines at all (a glob lint enforces the filename pattern).

Ten longest lines (chars): 68 `retro-2026-12-08-twentyfirst` 736; 56 `retro-...-ninth` 705; 72 `retro-...-twentysixth` 692; 55 `retro-...-eighth` 678; 71 `retro-...-twentyfourth` 678; 69 `retro-...-twentysecond` 669; 57 `retro-...-tenth` 658; 70 `retro-...-twentythird` 650; 60 `retro-2026-12-07-thirteenth` 647; 58 `retro-...-eleventh` 638. (Line 26 `gemini-pause`, 30 `opus-builders-for-larger-tickets` and 37 `hud-at-the-right-moment` are the long Decisions lines, 450 to 600.)

## 3. Live instructions hiding in wiki pages

Wiki pages say they are "dated records, not rules", but the chief-of-staff card links `trust-ladder`, `retro-eighth`, `permissions`; `herdr.md:5`/`models.md:48` link `carried-over-lessons`; and agents follow what is written. Count of rules an agent is expected to follow today: **~38 distinct, plus 129 dated "leads" in `carried-over-lessons.md`** (its header says "lead, not a rule", but `herdr.md` and `models.md` send agents there).

E = enforceable by a check; J = judgment; D = duplicated in a card or `docs/agents/*.md`.

| # | File:line | Rule | Dup in | Class | Check that could hold it |
|---|---|---|---|---|---|
| 1 | trust-ladder.md:9 | 5 clean landings earn a promotion proposal | coordinator.md:17 (tally) | E (count), J (decision) | `./wf land` or a `wiki:lint` counts `Models:` lines in `docs/plans/*/RUNS.md` against the tally table |
| 2 | trust-ladder.md:10 | escape/breach/skipped check demotes one rung | none | J | none |
| 3 | trust-ladder.md:11 | new harness enters at `trial` | models.md "swap checklist" | E | `assignment.ts` loader: a row not in `master`'s Assignment must have `rung: trial` unless `userPick` |
| 4 | trust-ladder.md:12 | lower-effort sibling starts one rung lower | none | E | same loader |
| 5 | trust-ladder.md:13 | slow never demotes | none | J | none |
| 6 | trust-ladder.md:18 | work runs where the user can watch (rung we are on) | chief-of-staff.md:43-48 | J (pane label is E) | dispatch already labels; `./wf preflight` roll call of unlabeled panes |
| 7 | trust-ladder.md:22 | whoever lands updates the row tally | coordinator.md:17 | E | `./wf land` writes the tally row |
| 8 | trust-ladder.md:24-48 | table rows and rungs must match `assignment.json` | role cards "Rungs" | E | lint: table rows == assignment rows, same rung |
| 9 | trust-ladder.md:52-56 | record builder and reviewer row of an escape | none | J | none |
| 10 | trust-ladder.md:60-66 | 5-step onboarding checklist for a new harness | models.md | J | none |
| 11 | trust-ladder.md:68, 72 | use each harness for its strength; offset home bias | none | J | none |
| 12-31 | user-working-style.md:5-24 | 20 standing user preferences (below) | see below | mixed | see below |
| 32 | approval-cards-are-the-users.md:5 | a chief never presses an approval/trust card for the user | chief-of-staff.md:52 | J | none cheap; permission rule would be the code form |
| 33 | opus-builders-for-larger-tickets.md:12 | split larger builds evenly Opus/Neon, tie to Neon, reviews on the other provider | models.md "Picking a local builder"; `./wf balance` (maxShare 0.6) | E, already in code | `balance-core.ts` (done, ticket 18) |
| 34 | main-pc-build-machine.md:8 | one chief of staff on the machine it started on staffs jobs across machines | assignment.json `machines`; environments.md | J | none |
| 35 | main-pc-build-machine.md:11 | `ssh pc "zsh -lic 'cd ~/projects/neoApp && ./wf dispatch ...'"` is the remote dispatch recipe | environments.md | E | a `./wf dispatch --machine pc` flag (ticket 05/07 area) |
| 36 | agy-sandbox-and-worktrees.md:16 | `rm node_modules` before `npm ci` in a worktree | builder brief templates | E | `worktree-deps.mjs` makes a real install (retro 2 candidate 2) |
| 37 | agy-sandbox-and-worktrees.md:17 | `npm install --no-save <pkg>` before `./wf land` for a dependency ticket | none | E | `land.mjs` runs install when the lockfile changed |
| 38 | agy-sandbox-and-worktrees.md:23 | never `./wf dispatch --force` | chief card (retro 2 cand 3) | E | `dispatch.mjs` refuses `--force` unless the user's flag file exists |
| 39 | agy-sandbox-and-worktrees.md:27 | wait on the done line (`wait-output --regex`), not `agent wait` | chief card:18 says the opposite | E | `./wf wait` (ticket 10) |
| 40 | agy-sandbox-and-worktrees.md:28 | builder never starts its own reviewers | builder.md | J (brief line) | `plan-check.ts` `review-on-builder-model` exists in part |
| 41 | awwwards-audit-2026-12-08.md:9 | "8.5 should be our goal" (predicted awwwards score steers design) | not in `VISION.md` | J | move to `docs/VISION.md` (user's call) |
| 42 | gemini-pause-2026-12-08.md:13-17, 37, 43 | pause rules and the manual `--model sonnet --builder-provider anthropic` review recipe | `assignment.json` `pausedUntil` (code); pause ended 2026-12-09 11:12 | superseded | delete or archive; code already holds it |

`user-working-style.md` lines (rule -> duplicate / check):

| Line | Rule | Dup | Class |
|---|---|---|---|
| 5 | design talk one question at a time with a recommendation; no spec until told | `grilling` skill | J |
| 6 | make judgment calls, log under "Judgment calls"; ask on one-way door | chief card:22, handoffs/README | E for the headings (`handoff-sections` lint), J rest |
| 7 | visible panes | chief card:43-48 | J |
| 8 | correct misreads plainly | none | J |
| 9 | ask before closing a pane not yours | chief card:54, permissions.md | J |
| 10 | never state a fact about the user's data unless read this session | chief card:27 | J |
| 11 | comparison + queue rundown before a new model builds | workflow.md:76 | J |
| 12 | scheduled builds in cloud | QUEUE.md | J |
| 13 | heavy work to the strongest machine; one heavy job at a time on the laptop | `capacity-check.ts` | E, in code |
| 14 | only work in this repo's Herdr workspace | `config.json` herdr.workspace | E (dispatch verifies) |
| 15 | subagents on the cheaper model | chief card:25 + `subagent-model-hook.mjs` | E, in code |
| 16 | push after landing without a yes | permissions.md | grant (should be only there) |
| 17 | grilling gets its own session | chief card:66 | J |
| 18 | split work onto the main PC | none | J |
| 19 | user talks to the chief only | chief card:29 | J |
| 20 | thumbs-up is the done line, once, alone | MEMORY.md; not in the card | J (Stop-hook text check possible) |
| 21 | put a recommendation in each question | none | J |
| 22 | design options are mixable, not pick-one | none | J |
| 23 | bring up a dev server only when enough landed | none | J |
| 24 | a session the user clears owns nothing running; hand to an Opus coordinator on the main PC | permissions.md, chief card:18 | E for "coordinator not Sonnet" in dispatch |

Totals (rows 1-11 and 32-42 plus the 20 user-working-style lines = 42 rules; approximate classes, my judgment): about 14 enforceable by a check, 4 of those already in code, about 24 judgment, about 10 duplicated in a role card or `docs/agents/*.md`. Product decisions (guided-tour, hud, art-direction, scale, scene-rebuild, prototype pages) are history for agents but hold live product constraints that belong in `VISION.md` or the specs; none are in `VISION.md`.

`trust-ladder.md` is 23,817 bytes, of which lines 74-103 (the evidence log, 30 dated paragraphs) are about 14,000: pure history that a chief never needs (the tally is what is read).

## 4. Orphans and age

Checked all 46 non-index pages (`git log -1 --format=%ad --date=short -- <file>` is fast here; no sampling needed; script `orphans.sh` in the scratchpad).

| Finding | Result |
|---|---|
| Pages not linked from `index.md` | **0** (every page has an entry) |
| Pages linked by no file other than `index.md` and handoffs | about 18 retros (cited by their own handoff and a later retro only; `retro-2026-12-08-twentysixth` by index and handoffs only), plus `prototype-audit-2026-12-07`, `awwwards-audit-2026-12-08`, `approval-cards-are-the-users`, `project-background`, `grok-and-cursor-agent` (only 1-2 refs, all history) |
| Pages read from role cards/`docs/agents/*.md` (live inbound) | `trust-ladder` (6 files), `carried-over-lessons` (3), `retro-2026-12-06-fourth` (2), `retro-eighth/first/second/third/sixth` (1 each), `user-working-style`, `gemini-pause`, `provider-balance`, `opus-builders-for-larger-tickets`, `art-direction` (1 each) |
| Last touched > 14 days ago | **0**. Oldest last-touch 2026-12-06 (4 days); newest 2026-12-09 (`trust-ladder`, `gemini-pause`, `index`) |
| Last touched 2026-12-06 | 22 of 46 (12 retros + 10 others) |

Orphan lint is therefore not the problem; age is not yet either. The problem is volume (retros are 566,283 of 753,528 bytes, 75%) and that history is mixed with 42 live rules.

## 5. Handoffs

Size by day (top-level handoffs; briefs in `briefs-<date>/`):

| Day | Handoffs (n, bytes) | Briefs dir (files, bytes) | Of which `*findings*` (files, bytes) | Of which `*-report.md` (bytes) |
|---|---|---|---|---|
| 2026-12-06 | 14, 129,599 | 198, 601,377 | 35, 187,592 | 38,539 |
| 2026-12-07 | 6, 60,033 | 50, 153,217 | 11, 60,821 | 10,589 |
| 2026-12-08 | 6, 86,071 | 28, 243,215 | 9, 132,247 | 25,586 |
| 2026-12-09 | 3, 17,548 | 10, 89,876 | 2, 27,539 | 24,627 |
| 2026-12-10 | 1, 5,433 | 3, 13,220 | 0 | 2,332 |
| README | 2,272 | | | |
| Total | 30 handoffs + README = 300,956 | 289 files = 1,100,905 | 57 files, 408,199 | |

(Total tree 1,401,861 bytes, 322 files.) Findings files are 37% of the folder.

Ten largest: `briefs-2026-12-06/pc-coord-report.md` 23,420; `2026-12-08f-chief-of-staff.md` 21,727; `briefs-2026-12-08/review-gt01-spec-2-findings.md` 20,358; `review-gt01-spec-3-findings.md` 18,725; `review-gt01-standards-3-findings.md` 17,150; `2026-12-08b-chief-of-staff.md` 16,758; `briefs-2026-12-09/review-gt01f-spec-findings.md` 16,415; `pc-coord6-report.md` 16,058; `briefs-2026-12-08/review-gt01-spec-4-findings.md` 15,488; `review-gt01-spec-findings.md` 15,459.

Are older ones referenced later?

| Kind | Inbound refs |
|---|---|
| Top-level handoffs | each referenced by 1 to 6 files: almost always the next handoff's "Previous handoff" link and its own retro; `2026-12-08f` has 13 (plan tickets); none from a role card or code; `2026-12-06-workflow-setup` and `2026-12-10a` have 0 |
| `briefs-*` dirs referenced from outside their own folder | 06: 35 files, 07: 21, 08: 20, 09: 6, 10: 1, i.e. ~40 files in `docs/plans/*/issues|RUNS.md|spec.md`, `docs/research/*` cite specific findings/briefs by path as evidence |
| Individual brief files with an inbound ref (by basename, from outside themselves) | 164 of 289; 125 have none (mostly one-shot build/fix/review briefs) |
| Referenced by code or cards | none (`HANDOFFS_DIR` only used by the handoff lint) |

So the history is cited as evidence by plans: archiving must keep paths resolvable (move with a link rewrite, or keep cited files).

### Retention rule code can enforce

Add a section "Retention" to `handoffs/README.md` ("Old handoffs: leave them in place" is the rule to replace) and three findings in `agent-files-check.ts` (fed by a directory listing in `agent-files.mjs` using `HANDOFFS_DIR`, `settings.mjs:46`):

| Finding | Rule | Today |
|---|---|---|
| `handoff-not-archived` | at most 3 files `20*.md` directly in `handoffs/`; older move to `handoffs/archive/<YYYY-MM>/` | 30 (fails by 27) |
| `handoff-too-large` | latest handoff <= 8,000 bytes (sections in README are enough for this) | 5,433 (ok); 16 of 30 exceed it |
| `briefs-not-archived` | `briefs-<date>` dirs with date older than 2 days before the newest handoff live under `archive/` | 4 of 5 dirs |
| `findings-not-committed` (optional) | files named `*-findings.md` > 8 KB fail unless under `archive/` or cited in a ticket Comment | 22 files over 8 KB |

Link safety: a `./wf archive` command (cli.mjs) moves files and rewrites relative links in `docs/plans/**`, `docs/research/**`, `wiki/**`; and `check:plans` gains a dead-relative-link rule so a move that misses a link fails. Estimated removal from the working tree: **~1.37 MB of 1.40 MB** (all but the latest 3 handoffs, 16,223 bytes, and the 2026-12-10 briefs, 13,220 bytes; README stays). Left: ~31 KB. Git history keeps everything; `archive/` can also be excluded from agent reads (`.claudeignore`-style glob in AGENTS.md is not needed if the folder is never named). The same rule for the wiki: `wiki/archive/` for retros older than the newest 3 (removes ~500 KB of 566 KB) and a limit of 200 KB of non-archive wiki.

## 6. Recurring failure modes answered by prose, not code

All 25 retros end "Candidates only"; their candidates are mostly prose or code proposals that nobody built (workflow-tooling tickets 05-17 are `ready-for-agent`). The chief card's own rule (card line 15: "build no tooling unless an escape or a breakage blocks it", "one class in 3 counted sessions: one tooling ticket, left for the routine") is why: classes at 3, 5, 6 sessions are written up as class notes and left unticketed (retros 22, 23, 24 class notes). Prose that did land is card lines 15 to 29 and 55 (dated, with the user's words), `environments.md:54`, `herdr.md:26`, and `workflow.md` "Agent-facing text".

Ordered by number of retros that name the class (count by grep; 25 retros total):

| # | Failure mode | Retros (n) | Prose added | Code that exists | Check/command that would replace the prose | Where |
|---|---|---:|---|---|---|---|
| 1 | Context line crosses 150k and is spoken late or never (6 to 70 min), no 130k warning; reads of 12-22k tokens at the line | ~23 (all but a few; "size line" first in retro 1, "`./wf context`" candidate in retros 1-12) | chief card:17 (smart zone, order commit/retro/handoff); retro 23 says "dispatch retro then write handoff"; hook line text | `context-size.mjs` fires on UserPromptSubmit only | Same script on `PostToolUse` plus a `130k` line ("send reads > N tokens to a subagent"); `./wf context` prints size of the newest transcript; preflight verifies the hook is registered. User must add the hook entry to `.claude/settings.json` (card line 55) | `context-size.mjs`, `cli.mjs`, `preflight.mjs` |
| 2 | A time in a handoff/brief/note/relay written ahead of (or far off) the clock; 5 to 16 min wrong | ~13 (9,10,11,12?,13,14,15,16,17,19,20,21,22,24) | chief card:28 ("the clock time (`date`)", only for relays); retro candidates "`./wf now`" in 9-17 | none (handoff lint checks only last line and `Interventions:`) | `./wf now` (prints `HH:MM:SS` + date) and a `handoff-time-ahead` finding: every `Written at HH:MM` / `(HH:MM EST)` stamp in a handoff, brief or wiki page staged in the commit must be <= the commit's author time and within 15 min of the file's first-add time; pre-commit step refuses | `cli.mjs`, `agent-files-check.ts`, `pre-commit-steps.ts` |
| 3 | Hand-written done-line wait misses `DONE`/`NEEDS` (wrapped line, 60-line window, idle, API error); 9 min to 2 h 12 min idle | ~13 (2,3,5,6,16,17,18,19,20,21,22,23,24) | chief card:18 and `herdr.md:26` (plain `herdr agent wait` + verify); agy-sandbox:27; retro candidate to name `wait-output --regex` | none; ticket 10 `ready-for-agent` since 2026-12-07 | `./wf wait <agent> <role>`: regex `DONE\|NEEDS <role>` over the unwrapped whole pane, exit codes for done/needs/api-error/quota/pane gone/idle-no-done-line, prints the pane tail, last full read on timeout; card line then says "run `./wf wait`" and nothing else | new `wait.mjs`, `cli.mjs`; ticket `workflow-tooling/issues/10-wf-wait.md` |
| 4 | Chained command first call refused by the one-command hook; `ls` is `eza`; zsh `find` | ~21 files mention it, class note "5 sessions" (20, 21, 22, 23, 24, 26) | `environments.md:54`; retro candidates "one line in the card" | `command-shape.ts` (the refusal itself) | Make the hook's refusal message print the split commands; SessionStart text from `session-preflight-hook.mjs` adds the one-line quirk list; preflight fails if the hook is unregistered. No prose in the card needed | `command-shape.ts`, `session-preflight-hook.mjs` |
| 5 | Builder ticks the ticket's "Runtime check" box with no evidence; reviewers find 9/5 blocking; evidence in a scratch folder a reviewer cannot read | 18, 19, 20, 21, 23 (5) | builder.md:27 (box is the spec reviewer's), brief rules, retro 18 candidate to name the evidence folder | none (`plan-check.ts` reads tickets but not this) | `check:plans` rule `runtime-check-ticked-without-evidence`: a ticked box needs `docs/plans/<plan>/runtime-checks/<date>-ticket-NN/README.md`; every PNG it names exists; every ticket-listed behaviour has a table row; pre-commit refuses when the ticket is staged | `plan-check.ts` (new `Finding` kind), `plan-files.mjs` |
| 6 | Command refused by the auto-mode check (`kill`, `rm -rf .next/dev`, `rm -rf` scratch) is handed to the user; background commands and subagents outlive `/clear` | 12, 15, 19, 21, 22, 26 (6) | chief card:20 ("then ask the user"), card:21, retro 26 candidate "no wait or subagent at a session's end" | none | `./wf stop <pid\|watch>` (checks the cwd or command line is this repo's watch, tunnel or dev server), `./wf dev --reset`, `./wf scratch:rm` (ticket 23); watch scripts write a pidfile into one folder that `./wf preflight` lists and a SessionStart line stops | `cli.mjs`, `preflight.mjs`, ticket 23 |
| 7 | Intervention bucketing: finish-line streak and regression count counted by hand; first words 67 s late; "any calls I missed?" handed to the user | 6,7,8,9,10,11 (bucket calls), 19, 20, 22, 24, 26 (11) | chief card:15, :35; workflow.md "Intervention" and "Finish line" (a 20-line definition); card line 35 orders the very question retros 19-22 say not to ask | `handoff-interventions` lint checks only that the line exists | `./wf streak` parses the `Interventions:` lines of chief handoffs and prints streak and regression count (replaces card line 15's counting); lint the line format (`staffing n · guidance n · product n · reserved n · counted yes\|no`) and require n bullets per bucket; drop the "ask the user" step | `agent-files-check.ts`, new `streak.mjs` |
| 8 | Dispatch gaps force hand-starting: no `coordinator` role (3 times, wrong model once), review dispatch picks Haiku/same provider (`--builder-provider` does not pick a row), `--lane` refused for reviewers, resume labels wrong row, capacity refusals with no list of who holds memory | 8, 12, 16, 21, 22, 26, plus 2, 9, 10 (capacity) | chief card:17-24, models.md, `herdr.md` lane rule, permissions "Opus or above" | dispatch pause (done, ticket 19), balance (done, 18) | `dispatch-core.ts`: `coordinator` role with an Opus floor; review role refuses a row whose provider equals `--builder-provider`; `--lane` accepted for reviews; resume reads the pane's registered model; capacity refusal prints top 5 memory holders (`./wf mem`). Tickets 05, 11, 17, 24 | `dispatch-core.ts`, `dispatch.mjs` |
| 9 | Changes to `.claude/settings.json` or Claude trust files by an agent; commit sweeps another agent's staged files in the shared checkout | 7, 8, 14 | chief card:55 and :27, retro 8 candidate "commit with `--`" | none (the harness's permission check refuses at runtime only) | `pre-commit-steps.ts` refuses staged `.claude/settings*.json` and `.claude.json`-like paths without a flag file the user creates; `./wf commit -- <paths>` or hook refusing a commit with no pathspec when more than one agent's files are staged | `pre-commit.mjs`, `pre-commit-steps.ts` |
| 10 | Handoff written before the retro / order of push-retro-handoff; handoff lists running subagents/waits wrong | 12, 23, 24 | chief card:17 (order) | handoff lint checks only last line | lint: handoff must link a retro file whose first-add commit is not later than the handoff's | `agent-files-check.ts` |
| 11 | Reviewer or builder claim about a screenshot or tick wrong in the direction of done ("verified"); zero-finding review after failed evidence rounds landed | 3, 4, 12 addendum, 21, 23 | trust-ladder evidence paragraphs, brief lines ("run the evidence, compare shots by checksum") | none | `./wf land` refuses when the ticket's runtime-check folder has two shots with equal sha256 where the README says they differ, and when the ticket lists a runtime check but the folder is missing | `land.mjs`, `plan-check.ts` |
| 12 | Handoff "Read first" and startup reads too big; wiki index read in full | 3, 4, 5, 9, 10, 11 | handoff "Read first" paragraphs | none | the index budget in section 2; `handoff-too-large` in section 5; `wiki:lint` fails index > 8 KB | `agent-files-check.ts` |
| 13 | Docs say contradictory things (herdr.md and card on reviewer lane; `permissions.md` line with a time ahead of the clock; handoff "rules new this session" already in environments.md) | 12, 20, 24 | per-retro corrections | none | `wiki:lint` link and duplicate-claim checks are hard; cheap form: every `docs/agents/*.md` line cited by a retro as wrong gets deleted, not corrected (the file count is the metric) | n/a |
| 14 | Hold on a ticket never released; question asked 4 times; fix rounds idle while a question is open; hold lacks reason | 16, 18, 24 | none | none | J: a held ticket's `Status:` needs `hold-reason:` and `releases-on:` fields (plan-check rule); the rest stays judgment | `plan-check.ts` |
| 15 | Same-provider/same-harness review, review rows picked by hand | 9, 14, 21, 23 | models.md "A review that refuses" | `reviews` list in loader, ticket 19 `sameProviderWhenOthersPaused` | already code; remove the prose in `trust-ladder.md:100` and `gemini-pause:43` | n/a |
| 16 | Thumbs-up emoji written early or not at all as the done line | 8, 9 (and memory) | MEMORY.md, user-working-style:20; retro 8 candidate 9 (card unchanged) | none | none cheap; a `Stop` hook that checks the final message ends with the emoji only when `DONE chief-of-staff` is present | `.claude/settings.json` hook |

Top 8 conversions, by retros affected and by how cheap the check is: 2 (clock), 3 (`./wf wait`), 1 (context hook at 130k/150k on tool calls), 5 (Runtime-check evidence in `check:plans`), 7 (`./wf streak` + interventions-line lint), 6 (`./wf stop`, `dev --reset`, pidfile list), 4 (hook message and SessionStart line instead of card prose), 8 (dispatch coordinator role and review-provider refusal).

Why prose wins and code does not: card line 15 makes tooling a product-last item, and its "one ticket per class at 3 sessions" has been met for 6 classes with no ticket filed (retros 21, 22, 24 class notes). A rule that fixes this at the source is a `./wf check` finding `class-over-bar` reading the class tally, or simply deleting card line 15's tooling throttle for the top 8 above.

## 7. Suggested order (smallest change, largest saving)

1. `wiki-index-line` + `index.md` rewrite: -15 KB at every session that opens it.
2. `handoff-not-archived` / `briefs-not-archived` with `./wf archive`: working tree -1.37 MB; no agent reads more than the latest 3 handoffs.
3. Move `trust-ladder.md` lines 74-103 (evidence log, ~14 KB) to `wiki/archive/` and generate the tally from RUNS.md.
4. `./wf now` + `handoff-time-ahead`; `./wf wait`; context hook on PostToolUse.
5. Collapse card text that the new commands replace (card lines 18, 20, 27-29 shrink to one line each).
