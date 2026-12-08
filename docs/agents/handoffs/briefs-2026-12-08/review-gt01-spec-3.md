You are the Spec review: read your card at docs/agents/roles/spec-review.md.

This is the **third spec review** of branch guided-tour-01, at commit e47b390 (code at 8f608b4, 68509d0, d2d8631; the runtime evidence at e47b390), against master (`git merge-base master guided-tour-01` is its base). The fix round alone is `git diff 0544b2e guided-tour-01`. Earlier findings, all on master in docs/agents/handoffs/briefs-2026-12-08/: review-gt01-spec-findings.md and review-gt01-standards-findings.md (first round, 9a3c93d), review-gt01-spec-2-findings.md and review-gt01-standards-2-findings.md (second round, 0544b2e). The builder's orders for the fix round are in fix-gt01-2.md beside them.

This is the third round. Rounds 1 and 2 each had a ticked Runtime check box for checks that were not made, and README lines the shots did not show. Say plainly whether that is fixed. If it is not, the ticket moves to another builder.

Ticket: docs/plans/guided-tour/issues/01-tour-frame-and-beat-1.md (read the branch's copy with `git show guided-tour-01:<path>`). Spec: docs/plans/guided-tour/spec.md and docs/plans/guided-tour/split.md. Use the Spec axis of .agents/skills/code-review/SKILL.md, and read docs/VISION.md and docs/agents/wiki/guided-tour-2026-12-07.md (the user's own words on the tour; where the build and a quote there differ, that is a finding). Your card's Skills section names the `awwwards` skill: read `.agents/skills/awwwards/NEOAPP.md` first and use it as the card says.

You are in a throwaway review worktree cut from master: read the branch only through git (`git diff master...guided-tour-01`, `git show guided-tour-01:<path>`). Edit no source, commit nothing, start no server, run no build. The builder reports, as it words it: "./wf check:plans (Plans OK), agents, npx tsc --noEmit -p ., npm run lint, npm test (50 test files / 559 tests passing ...), and npx next build --webpack all pass"; and the runtime check "43/44 passed, 27 settled PNGs inspected", with an honest gap on the desktop-busy ArrowDown (output.txt L28) and the ./wf check checkbox and the two reviewer Vision-tension checkboxes left unticked. Quote it, do not rerun it.

Do:

1. Go through all earlier findings one by one, blocking and non-blocking, from the four findings files (the two spec ones, and the standards ones where they overlap): fixed, not fixed, or fixed in a way that breaks something else. A table at the end.
2. Go through fix-gt01-2.md order by order: met or not.
3. Answer every acceptance item again by your own reading of code, tests and screenshots, not the builder's report.
4. The evidence is on the branch in docs/plans/guided-tour/runtime-checks/2026-12-07-ticket-01/ (README.md, check.mjs, output.txt, shots/). Open every PNG (write each out with `git show guided-tour-01:<path> > <file in this worktree>` and read it) and check each README line against the shot it names. A README claim no PNG or script output shows is a finding. Read check.mjs: say whether each of its checks (the builder says 44, 43 passed) would fail if the behaviour broke, and what the one that did not pass means.
5. Set the shots beside the prototype again (`prototype-scale` at `5b93cef`, the screenshots and files the ticket names). Say plainly, as a visitor would (a kid or a layman opening the app for the first time), whether beat 1 on a desktop and on a phone looks and reads as good as the prototype's opening, and what is still short.
6. Read every string a visitor reads, as a visitor. The Potentially hazardous line must be the glossary's sentence.
7. Judge every `Decided without the user:` line under the ticket's `## Comments`, the product-question test in docs/agents/workflow.md in hand.
8. Check files edited outside the ticket's "Files you own", and any test weakened or removed. The builder says only owned files were touched and that NeoViewLayer.tsx, EarthPip.tsx, RulerLayer.tsx and the others it lists are untouched: check that against the diff.
9. master moved since the branch was cut: connected-system 17 landed at 668ea4f (rocks, rock lights, `SceneLights`), and fix-gt01-2.md ordered a rebase onto master. Say whether the branch contains 668ea4f (`git merge-base --is-ancestor 668ea4f guided-tour-01`) and whether the beat 4 shots show 17's rocks. Run `git merge-tree --write-tree master guided-tour-01` and say which files conflict, if any.

Write your findings in full to docs/agents/handoffs/briefs-2026-12-08/review-gt01-spec-3-findings.md (in this worktree; that one file only, uncommitted), blocking findings first and marked, then end with your done line: `DONE spec-review gt01-spec-3: passes` or `DONE spec-review gt01-spec-3: <findings, blocking first>`.
One shell command per call. Use `git --no-pager`.
