# Runs: guided-tour

One dated `## ` entry per run that builds or waits, newest last, each with a `Models:` line ([models.md](../../agents/models.md)).

## 2026-12-08: ticket 01, the tour's frame and beat 1, landed

Landed on `master` at `b8743ff` (14 commits) and pushed, by the chief of staff with `./wf land guided-tour-01` on the main PC at about 10:10 EST, under the user's standing grant to land each ticket when its reviews pass ([permissions.md](../../agents/permissions.md)). `./wf check` passed at landing (plans, agents, typecheck, lint, test, build). The ticket needed four review rounds: the first agy Neon builder failed three (each round its Runtime check box was ticked for checks that were not made; see the trust ladder's 2026-12-08 entry), and it was taken over by an Opus builder, whose rewrite of the evidence from nothing passed the fourth round.

Models: chief of staff `claude` `claude-fable-5-2`, on the main PC; builder for the first three rounds `agy` `gemini-4-neon-medium` (row rung `standard`); builder for the last round `gt01-opus`, `claude` `opus` (the Assignment's `userPick` builder row, rung `trusted`; it took the ticket over, brief `briefs-2026-12-08/takeover-gt01-opus.md`); fourth reviews `agy` `gemini-4-hydrogen-medium` on spec and standards (rung `supervised`), findings [review-gt01-spec-4-findings.md](../../agents/handoffs/briefs-2026-12-08/review-gt01-spec-4-findings.md) and [review-gt01-standards-4-findings.md](../../agents/handoffs/briefs-2026-12-08/review-gt01-standards-4-findings.md).

**Summary.** The page opens on beat 1 and waits: a large Earth with "What are NEOs?", the glossary's description and today's NEOs nearest first beside it (under it on a phone), each with its Miss distance, size and a "Closest" mark; the tour steps by scroll, swipe, Next or the keys, steps once by itself after about 5 seconds with no input, and Skip or the end of beat 5 lands in free exploration. Beats 2 to 5 are in their first forms with what `master` has; tickets 02 to 05 bring each to the prototype. The pure tour module (plan, controller, input ownership, visibility) is the seam they build on.

**Evidence.** Both fourth reviews pass: spec no blocking findings, standards 0 blocking and 0 non-blocking. The spec review's section 3 says each acceptance box "would tick" and the ticket's boxes are ticked on that word. The builder's report: 54 test files, 602 tests; runtime check 249 passed, 0 failed, 1 not applicable (no marker is on screen at beat 1), in `runtime-checks/2026-12-07-ticket-01/` with 58 shots and 22 break-it runs; `./wf check` passed at landing. The spec review took about five minutes; the chief of staff checked only that the reviewer's session had logged about 52 images viewed, read the spec findings file in full and the top of the standards one. Not run at runtime: a screen reader, a double tap, a real device, GPU or trackpad, a marker at beat 1 on the close day. The test-first order is the builder's word. The non-blocking items the reviews left are ticket 06.

**Merge danger.** Not a one-way door: UI and pure logic, no key, no deploy, no stored data; `git revert` of the 14 commits undoes it. Blast radius: every visitor (the opening frame, all wheel, touch and key input during the tour, the HUD and label visibility, and the exit into free exploration).

Next in this plan: ticket 02 (beat 2) and ticket 03 (free exploration's HUD) are both `ready-for-agent` and unblocked (wave 2, side by side in two panes); 04 and 05 wait for them (05 for 03 only). Connected-system 17, which they also wait for, is already on `master`.

## 2026-12-09: ticket 03, free exploration as the HUD verdict asks, landed over one blocking standards finding

Landed on `master` at `c941f2a` (6 commits, `52be46b` to `ad349c7`) and pushed, by a coordinator for the chief of staff (twenty-ninth session) with `./wf land guided-tour-03` on the main PC at about 11:22 EST. `./wf check` passed at landing (plans, agents, typecheck, lint, test: 59 files, 646 tests, build). The ticket took five fix rounds. **The last standards re-review (`ad349c7`) still had one blocking finding, and the user decided to land it anyway** (2026-12-09, about 11:25 EST, asked by the chief of staff: "Land + follow-up ticket (Recommended)"; "Land 03 as is. File one ticket for the missing tests and the iPad Skip glitch. The behavior is checked in the browser; only the test safety net is missing."). That overrides the finding for this landing only; it is not a standing rule.

Models: builder `gt03`, `claude` `opus` (rung `trusted`); the last round's re-reviews, spec and standards, `claude` `sonnet` (`trusted`), run while the Gemini rows were paused; coordination by pc-coord5 and pc-coord6 (`claude` `opus`).

**Summary.** Free exploration is the art piece the user asked for: the readout card, stops column, always-on legend and always-on name pills are gone. A NEO's or Earth's name shows on hover, keyboard focus, or a tap on a phone; every number is one tap away through the NEO's panel or "More" on one dim line along the bottom edge (stops, Light speed, Distances, View from a NEO, Start the tour again). The line folds by whether it fits, not by a breakpoint, and measuring never changes what the visitor holds.

**Evidence.** Spec re-review of `ad349c7` passes with one non-blocking finding; its own runtime run is 550 passed, 0 failed, idle and under load. Standards re-review: 1 blocking (the item 1 wiring in `DimLine.tsx` `commitLineFit` is not guarded by `./wf check`: seven mutations, listed in ticket 15, pass all 646 tests), 2 non-blocking, 1 nit; it confirmed eight other mutations now fail a test. The standards reviewer did not rerun the runtime check. Not run: a real iPad or phone, a screen reader, a real GPU. The test-first order is the builder's word.

**Merge danger.** Not a one-way door: UI and pure logic, no key, no deploy, no stored data; `git revert` of the 6 commits undoes it. Blast radius: every visitor (free exploration's HUD, label visibility, the line's keyboard and focus behavior). Open: [ticket 15](issues/15-ticket-03-test-net-and-ipad-skip.md) (the seven unguarded mutations, the standards notes, More opening by itself after Skip on a coarse pointer at 1024 px).

Next in this plan: ticket 02 waits on its last re-review; 04 waits for 02; 05 waited for 03 only, so it is unblocked.

## 2026-12-09: ticket 02, beat 2's 12-second pull-back with words beside what they name, landed after the user looked

Landed on `master` at `e68d2f8` (5 commits, `e3bf6ca` to `e68d2f8`) and pushed, by the chief of staff (thirtieth session) with `./wf land guided-tour-02` on the main PC at about 14:19 EST. `./wf check` passed at landing (plans, agents, typecheck, lint, test: 66 files, build). The ticket took four fix rounds. The user asked to look before it landed (about 13:20 EST); they looked at 02 with 03 on a dev server from the rebased worktree and said: "it definitly a noticeable improvement after you pointed out what to look for and worth landing".

Models: chief of staff `claude` `opus`, on omarchy; builder `gt02`, `claude` `opus` (rung `trusted`); last re-reviews spec `gt02-spec5`, `claude` `sonnet` (`trusted`), and standards `gt02-std5` (row in the pc-coord5 report); coordination by pc-coord5, pc-coord6 and pc-coord7 (`claude` `opus`).

**Summary.** Beat 2 now says what it shows. As the camera pulls back from Earth over 12 seconds (prototype A's quadratic ease, not `master`'s cubic), one caption at a time appears beside the thing it names and fades as the camera moves on: Earth, the Moon's orbit, then the closest NEO; one quiet line beside Skip and Next counts the distance from Earth to the view. Once the picture is drawn compressed (phones, tablets), the captions sit on the bottom edge (the user's "yes to both", 2026-12-09). Under reduced motion, a step cuts to the final frame with the three captions as still lines.

**Evidence.** Spec re-review of round 4: 0 blocking, 3 findings (Earth's caption first shows at about 3 s on 667 by 375 and 640 by 360; its record is a "Not done" line; moon-steps checked at two sizes only); its own runtime runs 252/252 twice, the second under load. Standards re-review: 0 blocking, 4 nits. On the rebased code: 766 tests; this ticket's `check.mjs` 252 passed, 0 failed; ticket 03's runtime check 550/0 on its second full run (548/2 on the first, two measuring-copy steps that passed when rerun alone). The chief of staff opened the dev server headless before the user looked (status 200, no console errors, Earth with its caption at 6 s, the NEOs with "Closest today" at 12 s; software rendering). Not run: a real phone or tablet, a screen reader, a real GPU. The test-first order is the builder's word.

**Merge danger.** Not a one-way door: UI and pure logic behind tests, the ticket and its runtime-check folder; no `package.json`, no env, no `NEXT_PUBLIC_`, no key, no deploy; `git revert` of the 5 commits undoes it. Blast radius: the guided tour's second beat, on the one screen. Open: [ticket 16](issues/16-ticket-02-review-notes.md) (the seven non-blocking findings and the builder's two duplicates).

**Friction.** `./wf pull` could not rebase `guided-tour-02` onto `master`, because it only fast-forwards a branch from its own remote copy and the branch was never pushed; the builder fetched with `./wf push --dry-run` and ran `git rebase origin/master` itself. Ticket 03's `check.mjs` has no label option, so running it against 02 wrote over 03's committed output; the builder restored it with `git checkout` (noted on ticket 15).

Next in this plan: 04 (beat 3) is unblocked now that 02 and 03 are on `master`; 05 (beat 4) was already unblocked. Both are `ready-for-agent`.

## 2026-12-11: ticket 04, beat 3 where light crosses the rings, landed

Landed on `master` at `e054981` (8 commits, rebased onto `4f7c2c6` by landing; branch head was `a70b681`) and pushed, by the chief of staff with `./wf land guided-tour-04` on the main PC at about 00:40 EST, on the user's word ("yes land it and file the follow ups", 2026-12-11 about 00:50 EST). `./wf check` passed at landing (plans, agents, typecheck, lint, test: 71 files, 820 tests, build).

Models: builder `gt04`, `claude` `opus` (rung `trusted`); round 2 reviews `gt04-spec2` and `gt04-std2`, `claude` `sonnet` rows (`trusted`); coordination by pc-coord9 (`claude` `opus`).

**Evidence.** Round 2 on `dfd26e7`: spec 0 blocking, 4 other; standards 0 blocking, 3 other. Runtime check run4: 106 passed, 2 failed (both on the phone close day, fx-close-2 has no arrival line because it is folded into "+1 nearby"; reviewers judged it within the ticket). Not run: a real GPU, a real phone. "Seen beside the prototype" is unticked.

**Merge danger.** Not a one-way door: UI and pure logic behind tests, no key, no deploy; `git revert` of the 8 commits undoes it. Blast radius: the guided tour's beat 3, one screen. Open: [ticket 17](issues/17-plus-one-nearby-hides-fx-close-2-in-beat-3.md) (fx-close-2 hidden in "+1 nearby"), [ticket 18](issues/18-ring-labels-missing-in-beat-3.md) (ring labels, recheck after `e28b1bb`); the glow is paler than prototype B's (rulerPulse 0.55/0.30 against 0.92/0.34), not filed.

Next in this plan: 05 (beat 4) rebases onto `e054981` before it lands.

## 2026-12-11: ticket 05, beat 4 beside the closest rock, landed

Landed on `master` at `2a49504` (13 commits, rebased onto `8bb0515` by landing; branch head was `2d9f0be`) and pushed, by an agent for the chief of staff with `./wf land guided-tour-05` on the main PC at about 08:46 EST, on the user's word ("let gt5 land", 2026-12-11 about 03:45 EST). Three commits were added on the branch first: the runtime box ticked on the user's word (the close day may show Earth without the Moon), 05 added to `plan-check.ts`'s grandfather list beside 02 to 04, and the ticked box naming its evidence folder (the first land attempt failed `plans` on that). `./wf check` passed at landing (plans, agents, typecheck, lint, test: 73 files, 858 tests, build).

Models: builder `gt05`, `claude` `opus` (rung `trusted`); round 1 and 2 reviews `gt05-spec1/2` and `gt05-std1/2`, `claude` `sonnet` rows (`trusted`; same-provider, agy paused and grok out of usage); coordination by pc-coord9 (`claude` `opus`).

**Evidence.** Round 2 on `09a8460`: spec 0 blocking, 6 other; standards 0 blocking, 4 other. Runtime check run4 after the rebase: 478 passed, 0 failed, no page errors. 17 mutations seen failing a test. Not run: touch, a real GPU, a real screen reader, live NASA days. Not held, accepted: the close day's beat 4 has no Moon in frame (the user's word); some rocks have no clear lit and dark side (lighting, connected-system 17). "Seen beside the prototype" is unticked.

**Merge danger.** Not a one-way door: UI and pure logic behind tests, no key, no deploy; `git revert` of the 13 commits undoes it. Blast radius: a screen (the NEO view, in the tour and in free exploration). Open: [19](issues/19-phone-scroll-cue-over-the-buttons.md) (phone "More below" over the buttons), [20](issues/20-white-ring-around-the-rock-with-the-neo-panel-open.md) (white ring with the NEO panel open), [21](issues/21-scenehud-side-panel-shift-moves-an-empty-wrapper.md) (`SceneHud`'s dead shift), [22](issues/22-earth-and-moon-hard-to-find-in-beat-4.md) (Earth and the Moon hard to find), [23](issues/23-ticket-05-test-net-and-the-short-window-wheel.md) (test net, short-window wheel); drag and wheel leaving the view stay connected-system 20's.

Next in this plan: connected-system 20 (drag orbits the rock) builds on 05's pose.
