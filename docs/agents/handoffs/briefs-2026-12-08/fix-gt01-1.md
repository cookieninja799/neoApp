You are the Builder for guided-tour 01 (branch guided-tour-01, at `9a3c93d`). Both reviews are in and neither passes. Read both in full first, on this machine:

- ~/projects/neoApp-review-gt01-spec/docs/agents/handoffs/briefs-2026-12-08/review-gt01-spec-findings.md (9 blocking, 10 others)
- ~/projects/neoApp-review-gt01-standards/docs/agents/handoffs/briefs-2026-12-08/review-gt01-standards-findings.md (5 blocking, 9 others)

Fix every blocking finding of both. For each non-blocking finding, fix it or say in your report why not. Where the two reviews disagree, stop and say so.

## Answers you would otherwise ask for

- **Potentially hazardous line (spec B7):** use the glossary's sentence as `GLOSSARY.md` has it, whole, ending "It is not a danger on the day shown." Allow that exact sentence in the banned-word test, as you already do for "Potentially hazardous". Mark your `Decided without the user:` line about the rewording as withdrawn.
- **The compressed view (spec B3):** a visitor must be able to read on screen that the picture is compressed whenever it is. Use the words master already uses for it. A flag no component reads is not a label; the test must fail when nothing is on screen.
- **Beat 4 (spec B6):** hide only what the ticket lists. The rock's name, that it is today's closest, and the `drawn` lines stay.
- **Phone beat 1 (spec B5):** all of what the ticket lists for beat 1 is reachable and the visitor can see there is more. No unmarked inner scroll. On desktop a wheel over a list that overflows scrolls the list.
- **Cuts and jumps (spec B4):** every step eases. If a fix needs a file the ticket does not own (`NeoViewLayer.tsx`, `EarthPip.tsx`), stop with `NEEDS builder gt01: <the file and why>`; do not edit it.
- **One-NEO close day, wheel behind an open panel (spec B8, B9):** fix, each with a test that fails without the fix.

## Evidence

- Untick every box you have no evidence for, then earn it back. The runtime check is the ticket's whole list: both days, both sizes, every beat, every input the ticket names (Space too), reduced motion on the phone, the drag at beat 4, and the end at all of Today's NEOs from Skip and from beat 5, each shot taken after the move has finished.
- Every README line is something its PNG or the script's saved output shows. Read each PNG before you describe it. Commit the script's output.
- Write the comparison with the prototype in the README, shot beside shot, as a visitor would say it.
- `check.mjs`: fix the checks the spec review's table marks "No" or "Weak".
- Shots and scripts stay in `docs/plans/guided-tour/runtime-checks/2026-12-07-ticket-01/`.

## Rules

- Another builder owns the rocks, the rock lights, `src/lib/scene/track.ts` and `src/lib/scene/neoView.test.ts` on connected-system-17. Do not edit them.
- `./wf check` passing with the test count; say what `npm run build` does in your worktree. Commit when the check passes, before the runtime checks, and again after them.
- Do not push, merge or land. `git --no-pager`. One shell command per call. Stop any server or browser you start.

End with the done line, `DONE builder gt01: <one line>` or `NEEDS builder gt01: <question>`, and the Evidence and Merge danger sections.
