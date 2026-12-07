# 17: Staffing under memory, load and quota limits is decided by written rules and tooling, so the user is not asked

Parent spec: [../spec.md](../spec.md).

## What to build

The class: the user making a memory, capacity or quota call for the chief of staff, where the chief of staff could not tell from the tooling who holds the limit or what to do about it. A count on 2026-12-06 (tenth chief-of-staff session) found it in the first, second and eighth chief-of-staff sessions, each by its handoff's `Interventions:` bullets and its retro, and the ninth session and the tenth show it again. No ticket covered it. Dated evidence (cite the sources; read them for the passages):

- First session, 10:31: a capacity refusal for an Antigravity builder, and the user closed the browser to free memory. [handoff](../../../agents/handoffs/2026-12-06-chief-of-staff.md) ("Staffing, ~dispatch of `spec-amp`"); [retro](../../../agents/wiki/retro-2026-12-06-first-cos-session.md) item 3 (the chief of staff found the holders with `ps` by hand).
- Second session, 12:05 to 13:08: four capacity refusals (by as little as 0.03 GiB), reviews stalled up to 15 minutes, the user nudged twice, and answered "close the port 3000 one" so two reviewers could start. One `--force` attempt after saying it would not, refused by the auto-mode check. [handoff](../../../agents/handoffs/2026-12-06b-chief-of-staff.md) (Rules, item 7, "Staffing, 08:08"); [retro](../../../agents/wiki/retro-2026-12-06-second-cos-session.md) item 3 (`./wf dispatch` prints the numbers but not who holds the memory; idle builder panes kept for fix rounds and two dev servers held it).
- Eighth session, 19:09: "we are also really burning through agy token ...", the user paused Antigravity Neon builders for at least two hours. [handoff](../../../agents/handoffs/2026-12-06h-chief-of-staff.md); [retro](../../../agents/wiki/retro-2026-12-06-eighth-cos-session.md) (the intervention table); [wiki](../../../agents/wiki/agy-builder-pause-2026-12-06.md).
- Ninth session, 20:30 to 20:38: the main PC refused on load (1.67 per CPU, 8 agents active, some in other repos' workspaces); tickets 13 and 12, a chore and two of 10's reviews queued, and the session could not tell which of the 8 agents were working and which idle, so it put "force, or close idle agents?" to the user. [retro](../../../agents/wiki/retro-2026-12-06-ninth-cos-session.md) item 3 (its candidate: a capacity refusal that names who holds the slots).
- Tenth session, about 20:55: asked once about the pause, the user answered "keep neon paused" with no end time (recorded in the wiki page above). The retro for this session is not yet written.

What the user had to decide each time:

1. What gives way under a memory or load refusal (a browser, a dev server, an idle pane, another repo's agent), and whether to `--force`.
2. Which builder row to fall back to, and for how long, when a harness's quota runs low or is spent.
3. When the fallback ends (the Neon pause had no end).

What is already there, and what is not:

- `capacity` and `.agents/workflow/capacity-check.ts` refuse on memory and load and print the numbers, not the holders.
- [models.md](../../../agents/models.md) says the chief of staff picks the first builder row with usage left and "asks the user once for that batch" when none has any, and that a usage shortage does not change rows. It does not say how a chief of staff learns a harness is low, which row replaces it, or when to return.
- Ticket 09 caps open panes (a count of this repo's panes at 4 on `omarchy` and 10 on `desktop-2o35kmv`, refusing with `panes_full` and naming the closable ones). It is about screen and pane management, not memory or load, and it counts only this repo's workspace. This ticket is about the other limits: memory and CPU load across all workspaces, and provider quota. The two can share the listing of closable panes.
- Tickets 05 to 08 and 10 to 16 place, list, close and wait on panes, approval cards and the coordinator row; none touches capacity refusals or quota. Ticket 10 (`./wf wait`) closes reviewers; ticket 08 closes a landed ticket's panes: both free memory but only after the fact.

## Outcome wanted

Staffing under memory, CPU-load and quota limits is decided by written rules and tooling, so the user is not asked. A refusal says who holds the slots and what is safe to close; a low quota has a written fallback and a written way back; a queued dispatch waits by itself and says it is waiting.

## Candidate changes

The builder of this ticket chooses among these (one or several), and says in Comments which and why. None is decided here.

- A capacity refusal names the holders: the top memory consumers (as the first retro's candidate 5 asked), and the agents and workspaces that hold the slots, split by workspace and repo, with state (working, idle, done line read), marking the idle and closable ones with the command that closes each. It never closes anything itself.
- Dispatch queues instead of refusing: `./wf dispatch --wait` retries on capacity only, exits on any other status, rolls back the worktree and branch it made, and prints the pane; reviews are ahead of new builders in the queue, since a review frees a builder's slot later.
- A written fallback rule where a chief of staff looks (`models.md`, and `herdr.md` for the capacity part): which builder row replaces a harness whose quota is low, the order, and how a pause is recorded (the date, the row, an end condition) so it is a rule and not a conversation. The Assignment's rows may stay as they are.
- A way for a chief of staff to learn that a harness's quota is low (a harness's own message on the pane, an exit status, a counter), and a single place a pause is written that dispatch reads and refuses a paused row with, naming the fallback.
- The `--force` rule where a chief of staff looks before dispatching (second retro, item 3): never, and what to do instead.

## Open question (user)

- Answered (user, 2026-12-06, about 21:30 EST): "yes thats fine for 17 no calls missed we good". The question (from filing) was: when a provider's quota runs low (the Antigravity Neon builders on 2026-12-06), may a chief of staff move builds to the next builder row for that provider's pause on its own and write the pause down, asking the user only when no row has usage left or when the pause would run past a day? The answer is yes. The rule below is the answer; a builder needs nothing else from the user.
- Rule to write (folded in from the answer): on a quota pause, a chief of staff moves builds to the next builder row with usage left by itself, and writes the pause down with the date, the paused row, the row used instead and an end (a time or an end condition). It asks the user only when no builder row has usage left, or when the pause would run past a day. A reserved call stays the user's: how much to spend, and on which providers; the rule only decides the order within what the user already allowed. Where the pause is written, and how a chief of staff learns a harness is low, are the builder's to choose among the candidate changes above.

## Rule added by the user: headless browser work runs on the main PC

Added to this ticket's scope by the user, 2026-12-06 about 21:32 EST ("yes add the rule to 17"). It changes neither the Status nor the other rules.

- Rule to write: headless browser work (screenshots, rendered-page research, browser runtime checks) runs on the main PC, never on the laptop (`omarchy`). If the main PC has no usable browser or no capacity, the agent says so and stops, or reports its findings as unseen. It does not fall back to the laptop.
- Evidence: on 2026-12-06 at 21:27 EST a researcher subagent of the eleventh chief-of-staff session ran two headless Chromium instances on `omarchy` to render https://tora-apps.pages.dev/ (a WebGL particle page, software-rendered). They used 226% and 156% CPU on 4 cores, the load average reached 7.39, and the user closed their dev server because the laptop's fans were loud ("it sounded like my laptop was about to blast off into space"). The chief of staff killed the browsers and moved the pass to the PC over ssh.
- Where it is written is the builder's to choose: `docs/agents/environments.md`, the researcher's and the runtime-check role cards in `docs/agents/roles/`, or all of them.

**Blocked by:** None.

**Stops at:** None.

**Where:** local. Capacity and quota are seen on the machines that run the agents (`omarchy`, `desktop-2o35kmv`); the builder needs to see a real refusal.

**Removes:** Nothing, or the hand-made retry loops and `ps` reads the chief of staff's card describes, if `--wait` and the holders list land.

**Status:** ready-for-agent

- [ ] The ticket's Comments say which candidate changes were built and why, and for each of the five dated cases above whether the change removes the user's call, answers it or leaves it to the user.
- [ ] Tests first, seen failing, for any dispatch or capacity change (`dispatch.test.ts` and the capacity check's test, fake runner): a refusal lists the holders with their state and the closable ones; a queued dispatch retries on capacity only and leaves no worktree or branch behind.
- [ ] A written fallback rule exists for a low quota (row order, how a pause is written, how it ends), in `models.md` or the card it belongs to. It says a chief of staff moves to the next row with usage left by itself and asks the user only when no row has usage left or the pause would run past a day.
- [ ] The headless browser rule (main PC only, never the laptop; no capacity or no browser there means say so and stop or report findings as unseen) is written where a researcher and a runtime-check brief will read it. `docs/agents/environments.md` and the researcher and runtime-check role cards are the candidate places; the builder chooses and names them in Comments.
- [ ] `./wf check` passes, and `./wf selftest` passes.

## Comments

- 2026-12-06, about 21:20 EST, ticket-writing subagent for the chief of staff (tenth session): filed from the count in the tenth session's retro pass. Read in full: the three handoffs, the first, second, eighth and ninth retros (the passages above), the pause wiki page and `models.md` line 7. Not read: the tenth session's own retro (not written), and what the user said in the tenth session beyond the wiki page's last paragraph. The first handoff's "Staffing, ~dispatch of `spec-amp`" line has no time; the retro's 10:31 is the closing of Zen (a browser), the handoff says "the browser".
