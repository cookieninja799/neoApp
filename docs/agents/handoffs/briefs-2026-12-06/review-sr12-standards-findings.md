Model: Haiku 5.5 · Axis: Standards (code-review, Standards axis; smell baseline applied)
Diff: master...scene-rebuild-12 (commit ab8199d, 5 files: src/lib/scene/tier.ts, tier.test.ts, useSceneTier.ts, useSceneTier.test.tsx, and the ticket 12 file)

Scope check (brief): the diff touches nothing in src/components/Scene/ or SceneLoader.tsx. All code is in new files. Passes.

Written-rule check: docs/agents/standards.md lists one rule (American spelling for product text). No user-visible strings in the diff, so no breach. No other written standard applies. No check-script, gate, lint rule or test was weakened, so the stub-checker step does not apply.

Findings (judgement calls, not written-rule breaches, none blocking):

1. src/lib/scene/tier.ts:59 and :88 (`allowsAutoMotion`), with :87 (`frameloop`). Smell: Speculative Generality. `allowsAutoMotion` is always `!reducedMotion`, and `frameloop` is always a function of `reducedMotion`. The tier carries one fact as three fields. The spec asks for the two tier flags (phone, reduced motion) and `frameloop="demand"`; `allowsAutoMotion` is not in the spec. Fix: drop `allowsAutoMotion` and have callers read `!tier.reducedMotion`, or keep it only if an addition ticket needs the name now.

2. src/lib/scene/useSceneTier.ts:40-47 (`sameTier`). Smell: Duplicated Code (shape). The five SceneTier fields are listed by hand here, again in the interface (tier.ts:50-60) and in the test assertions. Adding a field means three edits and a silent gap in `sameTier` if one is missed. Fix: compare the fields by key in one place, or let `resolveSceneTier` return a stable object so `sameTier` can go. Nit; a judgement call.

Questions for the Builder (not findings; the card says a question is not a finding):
- Ticket 12, the `./wf check passes` box is unticked, and Comments does not say why. The latest log, .agents/workflow/check-results/check-2026-12-06T23-42-24-969Z.log, reads "Check OK" for plans, agents, typecheck, lint, test and build. Should the box be ticked, or is the check meant to run again on the final commit?
- The runtime-check and dpr-applied boxes are explained in Comments (waiting on connected-system 04 and 05). Confirmed.

Note: I reviewed against local master, as the brief says. Preflight reports the branch 4 commits behind origin/master (f3ac133), so it may be stale; that does not change this diff, since the branch touches only new files.

DONE standards-review scene-rebuild-12: 2 judgement-call findings (none blocking), 1 question on the unticked check box
