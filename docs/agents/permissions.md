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

- **`./wf land --help` and `./wf land --dry-run` stop asking.** Asked "yes or no on changing `.claude/settings.json` so `./wf land --help` and `--dry-run` stop prompting", the user, 2026-12-07 (fifteenth chief-of-staff session): "yes on the settings change". Covers that one change to `.claude/settings.json`, not other edits to a permission file.

- **Five grants from the sweep.** Put to the user by the fifteenth chief-of-staff session on 2026-12-07 as the list below, each "a yes or no"; the user: "yes to all five grants". The list, as asked:
  1. "Delete a branch without asking once its commits are confirmed on `master`."
  2. "'Land each one when its reviews pass' as a standing rule, not only for the session you said it in. One-way doors would still wait for you."
  3. "Review already-landed tickets without asking."
  4. "Close idle or handed-over panes in this repo's workspace, including ones an earlier session started."
  5. "Start the next coordinator without asking when one fills up."

  Reading: for 1, "confirmed" means `git cherry` or `git log master..<branch>` shows nothing left. For 4, a pane with unsent text, an open card or a working agent is not idle; another repo's workspace stays untouched.

- **The awwwards skill.** The user, 2026-12-08 (nineteenth chief-of-staff session), asked which roles should use the skill installed that night at `.agents/skills/awwwards/`: "builders and spec reviewers should use it". Then: "and chief of staff can run the skill over the whole project". Reading: a chief of staff may start an audit of the whole app against the skill (its "Reviewing an existing site" procedure, read through `NEOAPP.md`) without asking, and file what it finds as `needs-triage` tickets. A change to the app still goes through a ticket; a new dependency is still the user's. Then, a few minutes later: "what if we allow coordinators run it too so cos can send a coordianator on it". Reading: put as a question and taken as a yes, since it is the user's own proposal and one line on a card undoes it; a coordinator the chief of staff sends may run the same audit. Not confirmed by the user.

- **A Fable researcher for the awwwards audit.** The user, 2026-12-08, 00:35 EST (twentieth chief-of-staff session), after the audit had been dispatched on the Gemini Hydrogen researcher row: "hey i don't this the awwards job should be for hydrogen send a fable researcher to it". Reading: a yes to a `claude-fable-5-2` researcher row in the Assignment (added that night at `trial`, the rung the chief of staff picked), and the awwwards audit goes to it. Whether other research jobs may use the row without asking is not said: ask.

- **A Gemini pause of about five days.** The user, 2026-12-08 (twenty-second chief-of-staff session): "also lets pause gemini usage for about 5 days and replace neon and hydrogen work with opus and sonnet respectivly". Reading (the chief of staff's, not confirmed by the user): no Gemini/Antigravity (`agy`) row is dispatched until about 2026-12-13; work that would go to a Neon row (builds) goes to the Opus builder row; work that would go to a Hydrogen row (reviews, the Hydrogen researcher) goes to a Sonnet row; a Sonnet review of an Opus build is therefore same-provider for the length of the pause; the pause ends by the user's word or the date, and whoever sees the date pass asks the user before dispatching Gemini again. The Assignment's rows were left as they are, because it has no way to pause a row ([wiki/gemini-pause-2026-12-08.md](wiki/gemini-pause-2026-12-08.md)).
  - 2026-12-08, 11:11 EST by omarchy's clock: the line above that the Assignment was left unchanged is overtaken by the next entry (left as written): the user said yes to a tooling ticket that makes the pause real in the Assignment.

- **The Gemini pause made real, and art direction first.** The chief of staff asked the user, 2026-12-08 (twenty-second chief-of-staff session): "1. Tooling ticket and Sonnet researcher row: yes or no? Without it, nothing can be reviewed for five days. 2. Art direction before guided-tour 02 and 03, with one throwaway prototype (still open from before): yes or no? I recommend yes." The ticket had been described as "one small workflow-tooling ticket, built first on Opus: a `pausedUntil` date on a row, and same-provider review allowed while every other provider is paused or out of usage. Its own review would be a Sonnet subagent I start by hand. It also needs a Sonnet researcher row at `trial`." The user: "yes to both as for the note on the termnial line animations its meant for in the moment situations working like close captions the rest of the ui and stuff doesn't need to adopt it if it makes it feel like a dashboard but i doubt it if we use it right and in the right time". Reading (the chief of staff's): a yes to both questions. For 1: [workflow-tooling 19](../plans/workflow-tooling/issues/19-pause-a-row-and-same-provider-review.md) may change the Assignment (a `pausedUntil` field, `pausedUntil: "2026-12-13"` on the Gemini rows, a Sonnet researcher row at `trial`, same-provider review while every other provider is paused or out of usage), and its review is a Sonnet subagent the chief of staff starts by hand. For 2: the art-direction work moves before guided-tour 02 and 03, with one throwaway prototype.   - 2026-12-08, 11:17 EST by omarchy's clock: the art-direction half (for 2) is overtaken by the user's next words, about ten minutes later: "i think the real art direction decsion become more clear after we finsih up the guided tour tickets and all the other gripes then itd be easier to lokcin a art direction". The tooling half stands. The sentence below is left as written.
  - 2026-12-08, about 11:26 EST: workflow-tooling 19 landed as `721a0b7`, so the pause is enforced by the tooling until 2026-12-13 (`pausedUntil` on the `agy` rows). Reviews of Claude builds go to `--model sonnet --builder-provider anthropic`.
  The rest is a clarification, not a grant: see [wiki/art-direction-2026-12-08.md](wiki/art-direction-2026-12-08.md).

- **A coordinator on the main PC takes over when a chief-of-staff session ends, on Opus or above.** The user, 2026-12-08, about 18:40 EST (twenty-sixth chief-of-staff session), after a subagent's report and two background waits had kept them from `/clear` and `/exit`: "start a coodinator task or something on the main pc to take over for you or somethign yes on the sratchpad". A Sonnet coordinator was hand-started; the user, about 18:44 EST: "no coodinator need to be smart opus and up". Then: "remember this choice retro and handoff so i can fr run clear and handoff then give me a thumbs up". Reading (the chief of staff's, not confirmed by the user): a chief of staff that is ending while builders or reviewers still run may start a coordinator in its own Herdr pane on the main PC without asking, to carry that work on; that coordinator runs on Claude Opus or a stronger model, never Sonnet or Haiku; nothing that must outlive the session is left as a subagent or a background wait of the session. Not said: the coordinator's rung. It was started at `supervised` (it takes a ticket to ready to land and stops), as the Sonnet coordinators of 2026-12-06 and 2026-12-07 were; ask before one lands by itself. "yes on the sratchpad" was a one-time yes to deleting a reviewer's scratch copy on the main PC; the auto-mode check refused the `rm -rf`, so it was not deleted.

## Found by the 2026-12-07 sweep

Said by the user on 2026-12-06 and found again by a researcher (`docs/research/2026-12-07-standing-permissions/findings.md` on the branch `research-permissions`). Each quote was checked against the source named, by a second model. The times are as the source gives them. The user has not been asked whether each still stands.

- **Landing a reviewed ticket.** "land each one when its reviews pass" (12:00:33; [retro, second session](wiki/retro-2026-12-06-second-cos-session.md)). Said about that session's tickets. A one-way door still waits for the user.
- **Where things run.** "no you got them all, main pc builds everything" (21:08:01; [retro, third session](wiki/retro-2026-12-06-third-cos-session.md)). And: "idk the right split yet but for now cos lives on the device it was originally invoked in and manages staff across all devices", "as it sees fit to spread load and increase effeceincy" (21:24:53; [retro, fourth session](wiki/retro-2026-12-06-fourth-cos-session.md)). And: "you can split up the work and spawn agents on the main pc too you don't need to count it was a staffing call but its a tool in your bag i don't think you are using enough" (22:37:53; [retro, sixth session](wiki/retro-2026-12-06-sixth-cos-session.md)). Note: ticket 18's builder ran on the laptop on 2026-12-07, against the first of these.
- **The user talks to the chief of staff only.** "i shouldn't have to do th i prefer talk only to the cos i will now but this count as intervention" (22:40:25; [retro, sixth session](wiki/retro-2026-12-06-sixth-cos-session.md)), after being told a trust dialog was theirs to clear.
- **Panes are labeled.** "can we make sure our panes are labled" (11:13:58; [retro, first session](wiki/retro-2026-12-06-first-cos-session.md)).
- **Cleaning up.** "clean up the workspace as thing wrap up too" (about 22:43; [handoff l](handoffs/2026-12-06l-chief-of-staff.md)). Reading: a session closes the panes and removes the worktrees and branches it started once their work has landed; a pane it did not start stays.

Left out as one-time answers, not standing: "push it when the retro is done", "recs are fine go ahead", "Both: commands plus a short skill", "yes add the rule to 17, stop the prototype dev server. but bring up the actual dev server".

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

## Prompts the user was handed

The same sweep lists 21 times the user was handed an approval prompt, a trust dialog or a question an agent could have answered, with a fix proposed for each (its tables 2 and 3; six rows of table 2 were spot-checked, five held and one had a wrong time). One fix changes a permission file and waits for the user's yes: in `.claude/settings.json`, stop `./wf land --help` and `./wf land --dry-run` from asking. (Done on 2026-12-07 at `7a38b71`, on the user's yes: `./wf land` asks only on `--continue` and `--force-window`.) The rest were sorted by a subagent of the fifteenth chief-of-staff session on 2026-12-07; five of them are new grants put to the user, not yet answered.
