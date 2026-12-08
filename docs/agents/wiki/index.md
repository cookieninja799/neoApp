# Wiki

Dated notes for the sessions that run neoApp's development. Open a page when a past decision, retro, or note is needed and its path is not already in hand. This index is the catalog. It is not how the repo works today: that is the Assignment, the role card, or the code. Started 2026-12-06.

Every page is listed here with a one-line summary. A page covers one thing, dates every claim, cites the commit when a claim concerns code, and marks an old claim superseded instead of rewriting it.

## The user
- [user-working-style](user-working-style.md): how the user likes to work with agents.

## The project
- [project-background](project-background.md): 2026-12-06, neoApp began as the user's Next.js and TypeScript learning playground; the user wants it turned into a showpiece, written for kids and laymen first with room for experts.

## Decisions
- [trust-ladder](trust-ladder.md): rungs, the row tally, escapes, and the onboarding checklist for a new harness.

- [scene-rebuild-decisions](scene-rebuild-decisions.md): 2026-12-06, what a survey of the app found and the user's answers before the scene-rebuild spec.

- [main-pc-build-machine](main-pc-build-machine.md): 2026-12-06, the user's main PC: its old copy is legacy, an onboarding brief was written for it, "main pc builds everything" once it is onboarded, and why a `claude` row stopped at the trust dialog there.

- [opus-builders-trial-2026-12-06](opus-builders-trial-2026-12-06.md): 2026-12-06, the user's one-time pick of Opus builders with Hydrogen reviewers for a couple of the additions (13 to 18), why they could not start that hour, and what to compare afterwards.

- [scale-and-wow-factor](scale-and-wow-factor.md): 2026-12-06, the user's complaint that the Scene has no wow factor and draws everything "as close as apartment neighbors", the numbers behind it, why ticket 22 pulls the other way, and the three-variant `prototype-scale` branch.

- [agy-builder-pause-2026-12-06](agy-builder-pause-2026-12-06.md): 2026-12-06 19:09 EST, the user paused Antigravity (Neon) builders to save quota, first for two hours, then "keep neon paused" with no end time; builders on Claude Sonnet and Opus, Hydrogen kept for reviews. Un-paused by the user at 21:30 EST after the 5-hour usage reset.

- [approval-cards-are-the-users](approval-cards-are-the-users.md): 2026-12-06, the user's yes that a chief of staff does not press an approval or trust card for them, even on their yes.

- [opus-builders-for-larger-tickets](opus-builders-for-larger-tickets.md): 2026-12-06, the user's standing pick of the Opus builder row for larger tickets after a Sonnet-built readout read "Closer than Earth"; what "larger" was read to mean, and why running builders were not swapped. At 21:32 EST the user added that larger tickets may go to Neon when the Claude pool is loaded, as the staffer's judgment call. On 2026-12-07 at 19:39 EST the user said the intent was an even split of builds between Opus and Neon, and that the Opus-by-default reading had skewed the load to Claude; that reading is overtaken.
- [provider-balance-2026-12-07](provider-balance-2026-12-07.md): 2026-12-07, the user found the main PC running five Claude panes to one Neon; what ran, why no step saw the total, the `agy` Hydrogen medium researcher row added at `trial` on the user's yes (set to Neon for two minutes on a misread answer, then back), and workflow-tooling ticket 18 for a `./wf balance` check and a dispatch refusal.

- [prototype-gap-list-2026-12-06](prototype-gap-list-2026-12-06.md): 2026-12-06, the user called the dev build "a small regression" against the prototypes; what the prototype had that master lacked (names in the Scene, labels, a bigger opening Earth, a rising camera, an uncluttered readout) and the candidate tickets.

- [hud-at-the-right-moment-2026-12-07](hud-at-the-right-moment-2026-12-07.md): 2026-12-07, the user's "not satisfied" verdict on a preview of tickets 15, 16 and 17 together: the light run, looking around from a rock, and a HUD that should disappear and show up at the right time; the tickets each touches and how it sits with the Vision.

## Carried over
- [carried-over-lessons](carried-over-lessons.md): 2026-12-06, lessons from the repo this workflow was proven in. Leads to check here, not rules.

## Retros

One page per session retro, `retro-YYYY-MM-DD-<topic>.md`, newest last.

- [retro-2026-12-06-first-cos-session](retro-2026-12-06-first-cos-session.md): 2026-12-06, the first chief-of-staff session: the Grok sign-in claim, landing and dispatch refusals, stale pane reads, the smart zone passed unseen. Candidates only.
- [retro-2026-12-06-second-cos-session](retro-2026-12-06-second-cos-session.md): 2026-12-06, the second chief-of-staff session (tickets 01 to 08): the smart zone passed unseen again, the `node_modules` symlink trap, memory-capacity stalls and a refused `--force`, a license claim only review caught, and the user's interventions by bucket. Candidates only.
- [retro-2026-12-06-third-cos-session](retro-2026-12-06-third-cos-session.md): 2026-12-06, the third chief-of-staff session (ticket 09 landed after a reboot, the main PC onboarding brief): a fix round landed with no browser check, the size line seen at last, hooks that did nothing until the reboot, `./wf check` run in the wrong checkout, and the interventions by bucket. Candidates only.
- [retro-2026-12-06-fourth-cos-session](retro-2026-12-06-fourth-cos-session.md): 2026-12-06, the fourth chief-of-staff session (the main PC found reachable and onboarded over ssh, ticket 10 built there): a Claude Code trust dialog on the main PC that never cleared, a question asked on an untested claim, a "verified" phone view that lost 2 of 4 NEOs and a fit that shrank Earth, the size line again 5.5 minutes late, and the interventions by bucket. Candidates only.
- [retro-2026-12-06-fifth-cos-session](retro-2026-12-06-fifth-cos-session.md): 2026-12-06, the fifth chief-of-staff session (the user's scale and wow-factor complaint, a three-variant prototype and ticket 11 started on the main PC): 3 min 56 s of silence and 87k tokens of reads before any delegation, an `agy` wait that returned twice during a sub-task, a prototype briefed as alternatives that the user took as parts of one system, and the interventions by bucket (staffing 0, product 3). Candidates only.
- [retro-2026-12-06-sixth-cos-session](retro-2026-12-06-sixth-cos-session.md): 2026-12-06, the sixth chief-of-staff session (the prototype verdict, the connected-system spec and its wave 1 on the main PC, the trust dialog diagnosed): a blocker handed to the user as theirs for three handoffs and found in 78 s, a one-line command that wrapped on paste, the first two subagents on omarchy and the session's own model against the standing rule, a worktree-isolated subagent that blocks `./wf push`, and the interventions by bucket (staffing 2, guidance 1, product 1). Candidates only.
- [retro-2026-12-06-seventh-cos-session](retro-2026-12-06-seventh-cos-session.md): 2026-12-06, the seventh chief-of-staff session (six tickets landed, the connected-system spec decided, wave 2 started): the previous session's coordinator still running after a handoff said it died, two landings on an unkept review record, a settings-card "Yes" six minutes before the rule against it, ten `./wf push`/`pull` refusals from other agents' files, a wrong answer to "how are we doing on context", and the interventions by bucket (my count staffing 2, guidance 1, product 8; the chief of staff's staffing 0). Candidates only.
- [retro-2026-12-06-eighth-cos-session](retro-2026-12-06-eighth-cos-session.md): 2026-12-06, the eighth chief-of-staff session (Neon pause, work moved to the main PC, 04 and 05 landed by a hand-started pane coordinator): a wiki commit that swept up another agent's staged files, times written as "about 19:20/19:25" that the clock contradicted, a subagent's relay of the user's yes refused by the classifier and sent by the chief of staff, a coordinator pane idle 15 minutes on findings that were not on master, the context line at 152k after the crossing, and the interventions by bucket (my count staffing 4, guidance 1, reserved 1; the handoff's staffing 2). Candidates only.
- [retro-2026-12-06-ninth-cos-session](retro-2026-12-06-ninth-cos-session.md): 2026-12-06, the ninth chief-of-staff session (wave 4 relayed, Opus builders picked, the prototype gap list): what the spec-to-ticket chain lost of the prototype (a 40% Earth set against the prototype's 85%, labels never a line, no side-by-side check), "Closer than Earth" passing two reviews with no one reading strings as a visitor, main PC capacity refusals queueing 13, 12, 10's reviews and a chore, a ticket writer's "Decided without the user" overruling an answer, handoff times that had not happened, and the interventions by bucket (my count staffing 2, guidance 1, product 7; the handoff's product 4). Candidates only.
- [retro-2026-12-06-tenth-cos-session](retro-2026-12-06-tenth-cos-session.md): 2026-12-06, the tenth chief-of-staff session (10 and 07 landed, ticket 18 and workflow-tooling 17 filed): two coordinators full in about 14 minutes (the second after 7 min 51 s on a brief that read the whole old report), main PC panes four columns wide and unreadable, times written 3 to 11 minutes ahead of the clock seven times with one `date` call in the session, the 150k line crossed at 21:12:06 and spoken at 21:14:35, and the interventions by bucket (my count staffing 1, product 3, reserved 1, two landing yeses with no bucket; the handoff's staffing 3). Candidates only.
- [retro-2026-12-06-eleventh-cos-session](retro-2026-12-06-eleventh-cos-session.md): 2026-12-06, the eleventh chief-of-staff session (the tora-apps clutter research, Neon un-paused, the clutter picks written into tickets 16 and 18): a handoff's "did not finish" that was still running and a duplicate researcher, two Chromium instances on the laptop that were probably two agents' (the rule on ticket 17 carries evidence naming one), times written up to 12.5 minutes ahead of the clock inside briefs, two full `ps` listings (about 21k tokens), and the interventions by bucket (my count staffing 2, guidance 2, product 1). Candidates only.
- [retro-2026-12-06-twelfth-cos-session](retro-2026-12-06-twelfth-cos-session.md): 2026-12-06, the twelfth chief-of-staff session (wrap-up of 18, 14 and 17 on the main PC, 18 landed at `78def95`): `pc-coord2` full twice in 31 minutes (the second after a status monitor), builder 18 with no lane while `herdr.md` and the role card disagreed on where reviewers sit, "wrap the ongoing work" read as a yes to land three tickets, a `master` watch that woke on its own pushes, two leftover waits from the eleventh session, and the interventions by bucket (my count staffing 1, guidance 1, product 2, eight with no bucket). Candidates only.
- [retro-2026-12-07-thirteenth-cos-session](retro-2026-12-07-thirteenth-cos-session.md): 2026-12-07, the thirteenth chief-of-staff session (`pc-coord3` started before the user drove home, 15, 16 and 17 previewed together, the HUD prototype started): the coordinator full at 18:44 and idle 27 minutes behind a closed laptop, a build served as ticket 15 alone, a user verdict ("regressed from the prototype") that repeats the ninth retro's chain, 17 on five fix rounds, times written up to 11 minutes ahead of the clock, and the interventions by bucket (my count staffing 3, product 3, a landing yes with no bucket, four with none). Candidates only.

## Running threads
- [agy-sandbox-and-worktrees](agy-sandbox-and-worktrees.md): 2026-12-06, why Antigravity builders stopped on a `.git` card, the allow rules that fixed it, the `node_modules` symlink trap on Next 16, capacity refusals, and how panes were watched.

## Research and sources
- [grok-and-cursor-agent](grok-and-cursor-agent.md): 2026-12-06, what the Assignment's `grok` harness is, and why the user's Cursor subscription reaches Grok 4.7 only through `cursor-agent`.
