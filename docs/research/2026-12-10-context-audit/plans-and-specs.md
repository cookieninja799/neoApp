# Plans, specs, research: audit (read-only, 2026-12-10)

Scope: `docs/plans/**`, `docs/research/**` (not `2026-12-10-context-audit/`), `docs/VISION.md`, `GLOSSARY.md`, `README.md`. Text in group about 1.3 MB; tracked PNGs another about 66 MB (cs runtime-checks 33.6, gt runtime-checks 15.6, research shots 15.7).

IN USE (never delete): every open ticket (not done/wontfix) incl. gt 04, gt 05, cs 20 (next); its feature `spec.md`, `split.md`, `HANDOFF.md`, `overtakes.md` (gt), `RUNS.md` (read by `plan:next`), `QUEUE.md`; `docs/research/2026-12-07-prototype-against-build/` (gt 04/05, gt HANDOFF:18 name its shots and `full-audit-check.md`); `2026-12-08-awwwards-audit/` (open cs 25, 26); `2026-12-06-tora-apps-visual-clutter*` (open cs 21); `docs/plans/vision-re-evaluation-2026-12-08.md` (decides nothing, VISION.md not yet changed: waiting on the user).

## 1. Inventory by feature (tickets; Status from the `**Status:**` line)

Totals: landed/wontfix tickets 447,641 B; open tickets 195,972 B. Spec tables agree with ticket Status in all 89 rows (checked, 0 mismatches: `plan-check.ts` + `plan:next` already keep them in step).

### scene-rebuild: landed/wontfix 15 files 70,387 B; open 7 files 19,041 B (all open = IN USE)

| set | tickets NN:bytes |
|---|---|
| landed, deletable by rule | 01:6,048, 02:2,468, 03:7,065, 04:6,187, 05:7,192, 06:3,811, 07:7,121, 08:3,483, 09:5,551, 10:5,371, 11:4,397, 19:2,534, 20:1,940, 22:5,070 |
| landed, HELD (open ticket links/derives) | 13:2,149 |
| wontfix among landed | 13, 19, 20, 22 |
| open (IN USE) | 12:5,337 ready-for-agent, 14:3,007 ready-for-agent, 15:2,097 ready-for-agent, 16:1,774 ready-for-agent, 17:2,112 ready-for-agent, 18:1,976 ready-for-agent, 21:2,738 ready-for-agent |

### guided-tour: landed/wontfix 3 files 89,669 B; open 13 files 58,133 B (all open = IN USE)

| set | tickets NN:bytes |
|---|---|
| landed, deletable by rule |  |
| landed, HELD (open ticket links/derives) | 01:32,492, 02:25,149, 03:32,028 |
| wontfix among landed | - |
| open (IN USE) | 04:13,426 ready-for-agent, 05:14,909 ready-for-agent, 06:4,666 needs-triage, 07:4,273 needs-triage, 08:1,845 needs-triage, 09:1,382 needs-triage, 10:1,295 needs-triage, 11:1,611 needs-triage, 12:1,397 needs-triage, 13:1,726 needs-triage, 14:1,317 needs-triage, 15:6,153 ready-for-agent, 16:4,133 needs-triage |

### connected-system: landed/wontfix 19 files 238,419 B; open 8 files 47,566 B (all open = IN USE)

| set | tickets NN:bytes |
|---|---|
| landed, deletable by rule | 01:7,933, 02:10,398, 03:8,093, 04:13,679, 05:19,035, 06:11,482, 08:8,041, 09:7,990, 10:15,068, 11:5,381, 12:9,806, 13:9,636, 14:14,830, 15:13,797, 16:27,687, 19:6,804 |
| landed, HELD (open ticket links/derives) | 07:11,154, 17:15,886, 18:21,719 |
| wontfix among landed | 19 |
| open (IN USE) | 20:10,742 ready-for-agent, 21:7,990 ready-for-agent, 22:6,435 needs-triage, 23:5,265 needs-triage, 24:3,707 needs-triage, 25:5,190 needs-triage, 26:4,818 needs-triage, 27:3,419 needs-triage |

### workflow-tooling: landed/wontfix 6 files 44,904 B; open 18 files 71,232 B (all open = IN USE)

| set | tickets NN:bytes |
|---|---|
| landed, deletable by rule | 01:7,667, 02:3,988, 03:4,777, 04:4,143, 18:8,873 |
| landed, HELD (open ticket links/derives) | 19:15,456 |
| wontfix among landed | - |
| open (IN USE) | 05:5,708 ready-for-agent, 06:4,902 ready-for-agent, 07:3,133 ready-for-agent, 08:5,286 ready-for-agent, 09:3,077 ready-for-agent, 10:4,117 ready-for-agent, 11:3,185 ready-for-agent, 12:3,325 ready-for-agent, 13:2,426 ready-for-agent, 14:2,321 ready-for-agent, 15:5,681 ready-for-agent, 16:3,724 ready-for-agent, 17:10,537 ready-for-agent, 20:1,928 needs-triage, 21:1,570 needs-triage, 22:2,230 needs-info, 23:2,923 needs-triage, 24:5,159 needs-triage |

### chores: landed/wontfix 1 files 4,262 B; open 0 files 0 B (all open = IN USE)

| set | tickets NN:bytes |
|---|---|
| landed, deletable by rule | 01:4,262 |
| landed, HELD (open ticket links/derives) | - |
| wontfix among landed | - |
| open (IN USE) | - |

Non-ticket files (bytes; status):

| file | B | state |
|---|---|---|
| plans/QUEUE.md | 3,999 | IN USE |
| plans/vision-re-evaluation-2026-12-08.md | 23,767 | IN USE (pending user) |
| plans/findings/INBOX.md | 1,403 | IN USE (template; Open empty) |
| plans/findings/light-travel-time-links.md | 3,963 | landed (cs 03 -> `terms.ts`, `terms.test.ts` asserts both URLs): delete |
| plans/chores/spec.md | 892 | all done: delete with ticket 01 (4,262) |
| scene-rebuild/spec.md 60,846; HANDOFF 4,235; RUNS 29,797; amped.md 27,460 | 122,338 | IN USE (open 12, 14-18, 21). amped: held ideas 9-11 have no ticket = J |
| connected-system/spec.md 57,369; split 8,844; HANDOFF 3,485; RUNS 42,403; overtakes 11,644 | 123,745 | IN USE except overtakes.md ("Applied 2026-12-06"): delete |
| guided-tour/spec.md 78,951; split 6,471; HANDOFF 3,746; RUNS 9,726; overtakes 3,756 | 102,650 | IN USE (04, 05, 06-16 open; tickets link overtakes) |
| workflow-tooling/spec.md 13,298; RUNS 10,670 | 23,968 | IN USE (18 open tickets; no HANDOFF by design) |
| runtime-checks gt (3 dirs) md 52,492, mjs 211,842, txt 266,437, png 15.6 MB | | landed tickets 01-03; 01 and 03 linked by open gt 06, 15 |
| runtime-checks cs (14 dirs) md 43,336, mjs 139,691, json 23,022, png 33.9 MB | | landed 04-18; ticket-17 linked by open cs 22, 23, 24; cs 20 links `ticket-20/`, which does not exist (dangling) |
| research/*.md (tora 19,925 + 13,712; prototype-against-build 44,765 + scenarios 27 KB + text 153 KB; permissions 21,886; awwwards 20,933) | ~340 KB | see IN USE; standing-permissions: cited once by docs/agents/permissions.md:52, quotes already copied there: deletable with that one-line edit |

Stale statuses found (a ticket Status that the code contradicts):
- scene-rebuild 01-09 ticket files say "done (2026-12-06, on branch scene-rebuild-NN, not merged)"; spec table says `done`, ticket 10/11 say merged, code is on master. Wrong text in 9 files (plan-check does not read the free text after `done`).
- Done tickets with unticked acceptance boxes: gt 02 (:40-44, 5 boxes), gt 03 (5), cs 10 (:32, 1). No lint rule "done => all boxes ticked".
- QUEUE.md row 2 Notes: "Tickets 01 to 03 and 11 are done; 04 to 11 are cut and `local`" (04-19 done); row 3: "All five tickets are `local`" (16 tickets). Row 1 Notes: ticket order prose duplicates the spec table plus Blocked by.
- scene-rebuild/HANDOFF.md:12 "routine tickets (02, 06)" and :10 `NEXT_PUBLIC_NASA_API_KEY` (renamed in ticket 04).
- README.md "Roadmap: Next: a full-screen 3D scene ... replacing the placeholder globe" and "What works today: Daily summary, list": the scene shipped; ticket sr 21 (open) owns this.

## 2. Sample of landed tickets against code and tests

R = behaviour in code with named test. E = checkable criterion, no test today (test to write). J = rationale found nowhere else.

| ticket | R (test) | E: test to write | J |
|---|---|---|---|
| cs 01 space module | `src/lib/scene/space.test.ts:68,80-81,93,113,141` (60.336 Earth radii, 1.2822 light s, 1.90 deg, monotone, finite) | `src/lib/scene/purity.test.ts`: space.ts/track.ts/values.ts/day.ts import neither `three`, `@react-three/*` nor `react` (or ESLint rule, section 3) | pixel-floor continuity reason (one line) |
| cs 02 track module | `track.test.ts:138,147,1137` (moon radius, pull-back 6 s cap), whole property list | same purity test | "stops closer than 1.5 merge": reason J, behaviour R |
| cs 10 compressed view | `compressedFit.test.ts`, `distanceMode.test.ts` (15% Earth share, default by tier) | `distanceMode.test.ts`: NEO view stays true proportion while mode = compressed (box :32 never ticked) | why compression is labelled (VISION 2 has it) |
| cs 13 pull-back every load | `opening.test.ts:14,18` (opens on Earth every call, nothing remembered) | `opening.test.ts`: no storage touched on any path (dead `sessionStorage` helper still at `opening.ts:48-59`) | none |
| sr 03 server NEO day | `day.test.ts` (12 cases: fetch fake, UTC date, null approach, key never returned, timeout) | none | field-name confirmation (in Comments only): J |
| sr 04 key to server | `server.test.ts:20,53-154` (no key in data, TTL cache, dedupe), `secret-check.test.ts:54,72,80` | `secret-check.test.ts`: after `next build`, `.next/static` holds no key value (box says "builder runs the grep") | one-way-door rationale (merge-danger.md already) |
| sr 05 last good day | `server.test.ts:203,251,284,302,321,346,370` | none | none |
| sr 08 terms and links | `terms.test.ts:55,60,81,97` (https, explanation, avoid-list, both nasa.gov hosts) | `src` scan test: no `bg-red`, `bg-green`, "Not Hazardous", "danger", "threat" in any JSX/class string (box ticked by a one-off grep; `GLOSSARY_AVOID_PATTERNS` only scans term explanations and is a hand copy of GLOSSARY.md) | none |
| sr 09 accessible list | `AccessibleNeoList.test.tsx`, `NeoPanel.test.tsx` | `e2e` no-WebGL fallback shows list; axe/contrast check (box "builder states how it checked") | none |
| cs 11 text equivalents | `AccessibleNeoList.test.tsx`, `NeoPanel.test.tsx`, `copy.test.ts` (same two lines in list, panel) | none | none |
| gt 01 frame and beat 1 | `tourPlan.test.ts`, `tourController.test.ts`, `tourInput.test.ts`, `tourVisibility.test.ts`, `copy.tour.test.ts:32,84`, `TourHud.test.tsx`, `TourHud.controls.test.tsx` | `TourControls` Skip/Next `min-h-11 min-w-11` (44 px, spec :98; code `TourControls.tsx:40,51`) has no test; browser boxes (screenshots, keyboard, SR) have no e2e at all | Vision tension 1 and 3 answers (spec :378): J, belongs in an ADR |
| chores 01 npm audit | n/a (one-time action) | optional `npm audit --audit-level=high` step in `config.json` check.steps (not there) | none: delete |
| wt 03 subagent model hook | `.agents/workflow/tests/subagent-model.test.ts` | none | none |
| wt 19 pause a row | `tests/pause.test.ts`, `dispatch.test.ts` | none | none |

Split of the 447,641 B of landed tickets (estimate from the 14 sampled plus section sizes): `## Comments` review chronology 208 KB (47%): R/J about 3%, rest history git keeps. `## What to build` plus criteria 226 KB (50%): about 60% R (covered by a named test), about 25% E (runtime/visual/a11y boxes with no automated test), about 15% J. The J is roughly 15-20 lines per feature, not 226 KB.

Spec-level J worth an ADR (found nowhere else): the three reversals and the user quotes behind them (gt spec :49-61, :378 vision tensions); one tour step per gesture and 0.4 s debounce rationale (:92); tour stays off the glossary "Track" (:18); compressed view labelled whenever the Moon's orbit is under about 40 px (:122); art over information decisions (hud-at-the-right-moment wiki holds more).

## 3. Architecture-style claims and enforcement

Enforcement inventory today: ESLint = `next/core-web-vitals` only (`eslint.config.mjs`, no `no-restricted-imports`, no jsx-a11y extras); tsc strict; no dependency-cruiser; no `.github/` (no CI); vitest unit only (`vitest.config.mts` include `src/**/*.test.{ts,tsx}`; no Playwright/e2e dir); `./wf check` = plan check, agent-files check, tsc, lint, test, build; `.githooks/pre-commit` = tsc, lint, test; no bundle-size check; no commit-msg hook.

| claim | where | enforcement today | needed |
|---|---|---|---|
| NASA key server-only, nothing reads it in a client component | scene-rebuild/spec.md:135 | YES: `import "server-only"` in `src/lib/neo/server.ts`; `secret-check.test.ts:54,80` | add built-bundle grep (E, sr 04) |
| No component calls NASA | scene-rebuild/spec.md:134 | PARTLY: only the module is `server-only` | ESLint `no-restricted-syntax` on `api.nasa.gov` outside `src/lib/neo/` |
| Pure modules (`space`, `track`, `values`, `day`) import no `three` | scene-rebuild/spec.md:160,225; connected-system/spec.md:137 | NO (true today by grep) | ESLint `no-restricted-imports` override for `src/lib/{scene,neo}/!(use*).ts` banning `three`, `@react-three/*`, `react` |
| One canvas, no second scene/canvas | connected-system/spec.md:163 | NO (only `SceneCanvas.tsx` has `<Canvas`) | grep test or `no-restricted-syntax` on `<Canvas` outside SceneCanvas |
| Reduced motion: nothing moves on its own, `frameloop="demand"` | scene-rebuild/spec.md:200; connected-system/spec.md:162; VISION 7 | PARTLY: `useSceneTier.test.tsx:100-172`, `tourController/track/opening/trackController` tests | component-level (Earth spin, NEO drift) none; browser test with `reducedMotion: 'reduce'` |
| Phone dpr capped at 1.5 | scene-rebuild/spec.md:201 | VIOLATED: `tier.ts:27` and `tier.test.ts:12` hold 1.5, `SceneCanvas.tsx:136` hard-codes `dpr={[1, 2]}` (open sr 12 wiring) | unit test that SceneCanvas reads `dprCap` |
| Text contrast WCAG AA, no colour-only meaning | scene-rebuild/spec.md:189 | NO | axe-core/contrast check in e2e |
| Tap targets 44 px | guided-tour/spec.md:98 | NO general rule (`min-h-11` copied by hand; tested only `DimLine.test.tsx:729`) | test or lint: every `<button` in `src/components` carries `min-h-11` (or a tap-target util) |
| Nothing about the tour stored in any storage | guided-tour/spec.md:100 | PARTLY: `tourPlan.test.ts:182-212` stubs both storages; `opening.ts:48-59` still has a dead sessionStorage helper; `distanceMode.ts:13` legitimately uses it | ESLint `no-restricted-globals` `localStorage`/`sessionStorage` allowing `distanceMode.ts` |
| Calm copy: banned words, impact claims, American spelling | guided-tour/spec.md:392; VISION 4; GLOSSARY Avoid | YES for copy modules: `copy.tour.test.ts:32,84`, `opening.test.ts:74`, `terms.test.ts:60` | scan all JSX literals; derive the pattern list from GLOSSARY.md instead of a hand copy |
| Captions in a polite live region, read once | guided-tour/spec.md:303 | YES `TourCaptions.test.tsx`, `TourCaptions.layout.test.tsx` | none |
| File ownership and "do not edit" lists per ticket | guided-tour/split.md:35 (and 9-13), cs split.md, every ticket "Files you own" | NO (grep of `.agents/workflow`: nothing; only briefs) | `./wf land` fails when the diff leaves the ticket's owned paths (machine-readable block) |
| Review never on the builder's model | plan-check.ts header; models.md | YES `review-on-builder-model` finding, `subagent-model` hook | none |
| Prototype read with `git show`, never checked out in the shared checkout | guided-tour/HANDOFF.md:30 | NO | none worth building |
| Commit messages start "Guided tour NN: " | guided-tour/HANDOFF.md:25 | NO (no commit-msg hook) | commit-msg hook from branch name |
| Ticket done => its boxes ticked, Status text true | triage-labels.md; all tickets | NO (gt 02, gt 03, cs 10, sr 01-09 violate) | plan-check finding `done-with-open-boxes`; `done` must be followed by date and sha |
| First-load bundle size budget | wt 21 (needs-triage); cs spec:45 row 26 | NO | `check.steps` entry after `next build` |
| Performance budgets (pull-back at most 6 s, 12 s tour beat) | cs spec Slice 4; gt spec :72 | YES as constants: `track.test.ts:147,1137` | none |

## 4. QUEUE.md: what is derivable

`./wf plan:next` (`plan-next-cmd.mjs` -> `plan-next.ts`) reads QUEUE.md rows (State column) and the spec ticket tables, picks the first `ready-for-agent` ticket with `Where: routine` and done blockers, and already rewrites a spec table row to `done` when RUNS/merge confirms (`setTableDone`). It never writes QUEUE.md. `plan-check.ts` checks QUEUE only for stale `row N` references and gone branches.

| QUEUE.md part | derivable? | how |
|---|---|---|
| `Plan`, `Handoff` columns | yes | dirs under `docs/plans/*/` that hold a HANDOFF.md |
| `State` (active / finished) | yes | finished iff no ticket outside done/wontfix; `paused` stays hand-set (the one real input) |
| `#` order | no: user's decision | keep as the only hand-kept data |
| `Notes` ticket order, "done", "local" prose | yes, and stale today | generate from spec table + `Blocked by` + `Where:`; drop the prose |
| "Every run" steps 0-4 (:7-15) | duplicate of each HANDOFF "Each run" | keep in one place |
| workflow-tooling and chores absent | by design (spec says so) | none |

Proposed: `./wf plan:queue` (generate rows) and `./wf check:plans` finding `queue-state` (State disagrees with tickets). Same for the spec table: `plan:next` already corrects it one way; a `spec-table` generator would make all 89 hand-kept rows (three-way: ticket, table, QUEUE) one source.

## 5. GLOSSARY.md and VISION.md

| item | checkable by | judgement |
|---|---|---|
| GLOSSARY `_Avoid_` lists (Meteor, Space rock, Daily feed, Globe, Dashboard, Tour, Danger, Threat, hazardous alone, ...) | a test that parses GLOSSARY.md and scans every UI string; today `GLOSSARY_AVOID_PATTERNS` in `terms.test.ts` is a hand copy, scans term explanations only | whether "Tour" is banned for Track while the guided tour exists |
| GLOSSARY terms: NEO, Close approach, Miss distance, Pixel floor, True proportion, Compressed view, Light travel time | partly: tests assert the NEO wording (`terms.test.ts:81`) | definitions |
| Missing terms: guided tour, beat, free exploration (gt spec :18 says "listed for domain-modeling": never added, GLOSSARY dated 6 Dec) | no | add 3 entries |
| VISION 2 compressed only where the page says so | partly: legend/readout say "compressed" (`copy.mode.test.ts`, `DistanceModeControl.test.tsx`) | |
| VISION 3 true number one tap away; invented never poses as real | partly: `NASA`/`drawn` tags asserted in copy tests | whether every drawn value is tagged |
| VISION 4 inform, don't alarm | yes: banned-word tests (section 3) | tone |
| VISION 7 scene always loads (last good day), phone lighter, reduced motion still | yes: `server.test.ts:203-370`, `tier.test.ts`, `useSceneTier.test.tsx`; phone dpr not wired | |
| VISION 1, 5, 6 | no | judgement |
| VISION "Not doing" list | no (no feature test); "Today only" open question is not-now | judgement |
| README | asset-provenance block is true; Roadmap and "What works today" are stale | rewrite by sr 21 |

## 6. Retention proposal (script-enforceable)

Rule, `./wf plans:prune` (dry run by default): a ticket file is a deletion candidate when (a) Status is `done` or `wontfix`, (b) for `done`, the merge sha in the Status text is an ancestor of `master`, (c) no open ticket links it or its `runtime-checks/<date>-ticket-NN/`, (d) it is not named in an open ticket's `Blocked by`. Its spec-table row stays as the one-line record (`done (date, sha)`). Delete its runtime-check dir with it (PNG, mjs, json). Writing the ADR is the exit condition: a 10-20 line `docs/adr/NNNN-<feature>.md` (J items only; `docs/adr/` does not exist yet, `domain.md:9` expects it) is required before the last ticket of a feature goes. When all tickets of a feature are done/wontfix: delete `issues/`, `split.md`, `HANDOFF.md`, `overtakes.md`, `RUNS.md`, `amped.md`, keep the ADR, collapse `spec.md` to the table plus 20 lines (or delete if the ADR covers it), and set the QUEUE row `finished` then remove it. RUNS.md: keep the last 3 entries per open plan (plan:next reads `Merged`/`Models:` lines only).

Bytes removed if applied today (conservative; HELD tickets kept: sr 13, gt 01, 02, 03, cs 07, 17, 18, wt 19):

| item | bytes |
|---|---|
| 36 landed/wontfix ticket files not linked by open work | 291,608 |
| runtime-checks text of landed tickets (not gt 01, gt 03, cs 17): md/mjs/json/txt | 360,109 |
| runtime-checks PNGs of the same dirs | 33,563,191 |
| chores/ whole (spec 892 + ticket 4,262) | 5,154 (included in the 291,608: ticket 4,262; spec 892 extra) |
| cs overtakes.md (applied) | 11,644 |
| findings/light-travel-time-links.md | 3,963 |
| RUNS.md of scene-rebuild and connected-system trimmed to 3 entries (estimate) | about 60,000 |
| README stale roadmap (rewritten, not deleted) | about 1,500 |
| Total text | about 730 KB of about 1.3 MB (about 55%) |
| Total with PNGs | about 34.3 MB |

When 04, 05 and cs 20 land and the leftover tickets close, a further about 330 KB (landed gt 01-05, cs 17-18, 20, held tickets, their runtime checks 16 MB, gt split/overtakes) goes by the same rule; the four feature specs (about 333 KB) collapse to ADRs of about 3 KB each. Git keeps every file: `git show <sha>:path` recovers them, so the rule is lossless for history while the working tree and agent context shrink.

## 7. Surprises

- 66 MB of PNGs sit in tracked docs, three times the text, with no consumer once the ticket landed; open tickets link only 3 of the 17 dirs.
- No e2e or CI exists, so every "runtime check" box is a one-off script (`rc.mjs`, 600 KB of `.mjs` under runtime-checks) the next run cannot rerun.
- Tier module says phone dpr 1.5 and is tested; the canvas ignores it.
- `done` tickets with unticked boxes and "not merged" text; plan-check is blind to both.
- README and QUEUE Notes are older than the code they describe; GLOSSARY lacks the tour terms the spec asks for.
