# Scorecard: ablation of agent-facing text (2026-12-10)

Rule and conditions: [preregistration.md](preregistration.md). Harness: branch `context-eval` at `3f61954`, `tools/context-eval/`. 18 runs on the user's Mac mini, builder Claude Opus 5.5, judge Gemini on blinded packets. Raw results: `~/.cache/context-eval/mac-out` on the laptop (not in git).

## Scores (mean of 3 runs; every run in a group scored the same on probes)

| Task | Condition | Probes passed | Probe score | Judge (0–10) | Total (0–20) | Tokens | Minutes | Diff lines |
|---|---|---|---|---|---|---|---|---|
| connected-system 13 | A full | 46 of 46 | 10 | 9.67 | 19.67 | 1.08M | 2.6 | 176 |
| connected-system 13 | B domain | 46 of 46 | 10 | 10 | 20 | 1.14M | 2.1 | 165 |
| connected-system 13 | C minimal | 46 of 46 | 10 | 10 | 20 | 0.81M | 1.7 | 157 |
| workflow-tooling 03 | A full | 12 of 12 | 10 | 10 | 20 | 2.34M | 3.0 | 179 |
| workflow-tooling 03 | B domain | 12 of 12 | 10 | 10 | 20 | 1.58M | 2.4 | 205 |
| workflow-tooling 03 | C minimal | 12 of 12 | 10 | 10 | 20 | 1.73M | 2.3 | 196 |

Type errors and lint errors added: 0 in every run.

| Condition | Score (mean of per-task medians) | Mean tokens per run | Mean minutes |
|---|---|---|---|
| A full | 20 | 1.71M | 2.8 |
| B domain | 20 | 1.36M | 2.2 |
| C minimal | 20 | 1.27M | 2.0 |

## Verdict under the pre-registered rule

- **A against B:** A does not beat B by 2.0. The builder-facing text that A has and B lacks fails the rule.
- **B against C:** B does not beat C by 2.0. The pointers to the domain docs fail the rule.
- **Nothing hurt** by the rule's measure (no set scored 2.0 below a smaller one). The full set cost about 35% more tokens and 40% more time per run than the minimal one.

## What this does and does not show

- Every condition hit the ceiling, so the eval could not rank them. It shows the text was not needed for these two tickets; it does not show the text is useless on a ticket where conventions decide the outcome.
- Both tickets were small (2 to 3 minutes) and well specified. The ticket text carried the task.
- Not scored: the things the builder card asks for beyond code (ticket Status and boxes, a runtime check, the done line, no push). Nothing here says whether builders do those without the card.
- The judge gave 10 to 17 of 18 packets, so it added almost no information.

## What was opened (leak audit; no run reached the landed code or another run)

- **Opened by condition A runs:** the `implement-ticket` skill, `roles/builder.md`, `workflow.md`, `issue-tracker.md`, `environments.md`, `models.md`, `merge-danger.md` (one run), `roles/README.md` (one run), `wiki/user-working-style.md` (one run), `workflow-setup/SKILL.md` (two runs), and, for the workflow ticket, `roles/chief-of-staff.md` and the `writing-for-agents` skill (the ticket names that card).
- **Never opened by any run:** `permissions.md`, `herdr.md`, `domain.md`, `triage-labels.md`, `standards.md` in A (B runs opened it, since their root file names it), `docs/VISION.md`, `GLOSSARY.md`, the wiki index, every handoff, every other role card, and every skill except the three above.
- **Flags, all harmless:** denied attempts to find a browser on the Mac; `git branch -a` and `git log --all` in one-commit repos; attempts in B and C to open `docs/agents` paths that did not exist.

## To do from this result

1. Cut the builder's path (builder card, `workflow.md`, `implement-ticket`, the builder's share of `issue-tracker.md`, `environments.md`, `models.md`) to what a check cannot catch, and turn Status, boxes, runtime-check evidence and the done line into checks (plan-check has the first three on branch `context-checks`).
2. Take the VISION and GLOSSARY pointers out of the builder's start-up path; keep them for planning roles.
3. Delete the skills the audit lists ([skills.md](skills.md)) and the `workflow-setup/kit` copy, with the setup script and lock file changed in the same commit.
4. A harder task for the next eval: one where the outcome depends on conventions, scored on Status, evidence and scope, not only on tests.
