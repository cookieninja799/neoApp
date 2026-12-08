# Standing permissions

What the user has already said yes to. Every session reads this at its start. An agent that meets one of these does it and does not ask again. A permission the user gives in a session is added here in that session, with the user's words, before the session's next reply: a yes that is only in a handoff or a wiki page is lost.

Only the user's quoted words grant anything. Where a line says "reading", that part is an agent's interpretation and the user has not confirmed it: act on the quote, and ask once when the reading is all that covers the case.

**Status, 2026-12-07:** a first draft by the fourteenth chief-of-staff session. The user has not read this list yet.

## Granted, in the user's words

- **Approval prompts on this repo's `./wf` commands.** The user, 2026-12-07, about a prompt for `./wf land --help` that had waited 20 minutes: "No you should be able to approve that. If I can't do that with auto mode, then I will just run it with `dangerously accept permissions`. I really don't care." And: "I can't approve every single little thing when there's a bunch of different agents running at one time and all asking for permission from me." Reading: a chief of staff answers Yes itself, after reading the command on the prompt, when it is in a pane of this repo's workspace and the command only reads (`--help`, `--dry-run`) or does what the user already approved. Any other prompt still goes to the user.
- **Builds are shared between Opus and Neon.** The user, 2026-12-07: "My intent when I said this last night was so that we can spread the load more evenly between Opus and Neon builders." And, 2026-12-06 21:32 EST: "thats a judgement call for you when you staff". Reading: the staffer picks between the two without asking ([wiki/opus-builders-for-larger-tickets.md](wiki/opus-builders-for-larger-tickets.md)).
- **A quota pause.** Asked whether a chief of staff may move builds to the next builder row by itself when a provider's quota runs low, write the pause down, and ask only when no row has usage left or the pause would run past a day, the user, 2026-12-06: "yes thats fine for 17 no calls missed we good". (workflow-tooling ticket 17, "Open question (user)")
- **A Gemini researcher row.** Asked whether to add one at `trial`, the user, 2026-12-07: "Please yes." Then, on the model: Hydrogen, not Neon ([wiki/provider-balance-2026-12-07.md](wiki/provider-balance-2026-12-07.md)).
- **Every builder gets a lane tab.** The user, 2026-12-06 21:59 EST: "the reviewer for them show live in the same lane as long as we label the panes right i won't be confused" ([herdr.md](herdr.md)).

## Written in the workflow's own files, not quoted from the user

These came with the workflow when it was installed on 2026-12-06. They are rules agents follow, listed here so they are in one place. The user has not restated them in this repo.

- A chief of staff on the Fable row lands a reviewed ticket that is not a one-way door without asking ([assignment.json](assignment.json), that row's note).
- The chief of staff may pick the Sonnet builder row without asking ([models.md](models.md), "Picking a local builder").

## Still the user's

- A one-way door ([merge-danger.md](merge-danger.md)).
- A new Assignment row, a rung change, a model swap; spending money.
- A change to a permission file (`.claude/settings.json`, `.agents/agy-settings.json`, `.agents/agy-reviewer-settings.json`).
- `sudo`, system services, the user's global files.
- Anything in another repo's Herdr workspace.

## Being collected

A researcher is reading every handoff, retro and ticket comment for permissions that are not above, and for every prompt the user was handed (`docs/research/2026-12-07-standing-permissions/findings.md`, started 2026-12-07). Until it is folded in, this list is incomplete.
