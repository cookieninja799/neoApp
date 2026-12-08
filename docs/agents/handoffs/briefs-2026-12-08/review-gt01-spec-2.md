You are the Spec review: read your card at docs/agents/roles/spec-review.md.

This is the **second spec review** of branch guided-tour-01, at commit 0544b2e (code fixes at 205645b, then the runtime evidence), against master (`git merge-base master guided-tour-01` is its base). The first review failed it at 9a3c93d with 9 blocking findings: docs/agents/handoffs/briefs-2026-12-08/review-gt01-spec-findings.md (on master). The standards review's are in review-gt01-standards-findings.md beside it. The builder's orders for the fix round: docs/agents/handoffs/briefs-2026-12-08/fix-gt01-1.md, including five answers under "Answers you would otherwise ask for".

Ticket: docs/plans/guided-tour/issues/01-tour-frame-and-beat-1.md (read the branch's copy with `git show guided-tour-01:<path>`). Spec: docs/plans/guided-tour/spec.md and docs/plans/guided-tour/split.md. Use the Spec axis of .agents/skills/code-review/SKILL.md, and read docs/VISION.md and docs/agents/wiki/guided-tour-2026-12-07.md (the user's own words on the tour; where the build and a quote there differ, that is a finding). Your card's Skills section names the `awwwards` skill: read `.agents/skills/awwwards/NEOAPP.md` first and use it as the card says.

You are in a throwaway review worktree cut from master: read the branch only through git (`git diff master...guided-tour-01`, `git show guided-tour-01:<path>`). Edit no source, commit nothing, start no server, run no build. The builder reports ./wf check green on plans, agents, typecheck, lint and test (49 test files, 539 tests) and `npx next build --webpack` passing: quote it, do not rerun it.

Do:

1. Go through the first review's findings one by one, blocking and non-blocking, and both reviews' where they overlap: fixed, not fixed, or fixed in a way that breaks something else. A table at the end.
2. Go through fix-gt01-1.md order by order: met or not.
3. Answer every acceptance item again by your own reading of code, tests and screenshots, not the builder's report.
4. The evidence is on the branch in docs/plans/guided-tour/runtime-checks/2026-12-07-ticket-01/ (README.md, check.mjs, output.txt, shots/ with 24 PNGs taken at 205645b). Open every PNG (write each out with `git show guided-tour-01:<path> > <file in this worktree>` and read it) and check each README line against the shot it names. A README claim no PNG or script output shows is a finding: the first round's README had a false line (the Skip shot), and the Runtime check box was ticked with much of it not done. Read check.mjs: say whether each of its 34 checks would fail if the behaviour broke.
5. Set the shots beside the prototype again (`prototype-scale` at `5b93cef`, the screenshots and files the ticket names). Say plainly, as a visitor would (a kid or a layman opening the app for the first time), whether beat 1 on a desktop and on a phone looks and reads as good as the prototype's opening, and what is still short.
6. Read every string a visitor reads, as a visitor. The Potentially hazardous line must be the glossary's sentence.
7. Judge every `Decided without the user:` line under the ticket's `## Comments`, the product-question test in docs/agents/workflow.md in hand.
8. Check files edited outside the ticket's "Files you own" (the builder was told to stop with `NEEDS` if a fix needed `NeoViewLayer.tsx` or `EarthPip.tsx`; its report names `tourVisibility` "for EarthPip and ruler ring labels": say what it touched and whether that was its to touch), and any test weakened or removed.
9. master moved since the branch was cut: connected-system 17 landed at 668ea4f (rocks, rock lights, `SceneLights`). Run `git merge-tree --write-tree master guided-tour-01` and say which files conflict, if any, and whether anything 17 changed alters what this ticket's shots show.

Write your findings in full to docs/agents/handoffs/briefs-2026-12-08/review-gt01-spec-2-findings.md (in this worktree; that one file only, uncommitted), blocking findings first and marked, then end with your done line: `DONE spec-review gt01-spec-2: passes` or `DONE spec-review gt01-spec-2: <findings, blocking first>`.
One shell command per call. Use `git --no-pager`.
