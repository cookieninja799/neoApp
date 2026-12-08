# Build queue

What gets built, in order. A Coordinator (a scheduled routine run, or a chief of staff locally) starts here, goes down the list and follows the handoff of the **first plan that has something to do**: a ticket to build, or something waiting on the user that the handoff says to report. A plan with nothing left to do is skipped. A routine run builds one ticket, across all plans.

**A plan waiting on the user doesn't stop the queue.** When a plan's handoff says to re-send a question or blocker and exit (an unmerged branch, a `needs-info` or `ready-for-human` ticket), do this instead: if that plan's RUNS.md has no "waiting" entry for that ticket dated today, append one, push it and send the one notification; either way, then **continue down this list** to the next plan with something to build, in the same run. A plan's own tickets still wait behind its waiting branch; only other plans move on.

## Every run (all plans)

These steps apply to every plan, before and on top of each plan's handoff.

0. **Start from a fresh `origin/master`, before anything else** (a cloud checkout's local `master` can be stale or an unrelated history): `git fetch origin`, then `git checkout -B master origin/master` (keep any old tip on a backup branch if it holds commits `origin/master` lacks). Branch from that `master`.
1. **Run `./wf plan:next`** (again before landing) and follow what it prints.
2. **When leaving a ticket waiting on the user,** commit its `needs-info` status (ticket and table row) and its `Open question (user):` line ([issue-tracker.md](../agents/issue-tracker.md), "The open question line") to `master` as well as to the ticket's branch, so the next run, which reads `master`, sees it waiting.
3. **Run `./wf check`.** If it names `failed once, passed on rerun`, quote that line and the file in this run's RUNS.md.
4. **Fix what the hook refuses**, then commit again. When this run cannot, leave the ticket waiting as in 2, with the hook's output under its `## Comments`, and name the refused commit and the hook's last line in the notification.

## The queue

To add a plan: give it a spec, tickets and a `HANDOFF.md` with an "Each run" section (copy [the template](../agents/templates/plan/HANDOFF.md)), then add a row here. To pause a plan, set its row to `paused`. A row whose State is `finished` has no open ticket: skip it without opening its handoff. Rows that are `paused` or `finished` are skipped the same way. The user decides the order; a row a chief of staff placed says so in its Notes, so the user can move it.

| # | Plan | Handoff | State | Notes |
|---|---|---|---|---|
| 1 | scene-rebuild | [HANDOFF](scene-rebuild/HANDOFF.md) | active | Placed by the chief of staff; the user may move it. Ticket order inside the plan: 01; 02, 03, 08; 04 with 06; 05, 07; 09 to 12; 13, 20 and 22 closed by the connected-system plan (see its overtakes.md); 14 (start-time and scrub bar first, path function after connected-system 01), 15 to 18 after 12; 19 after connected-system 05 and 07; 21. Ticket 04 is a one-way door (key moves to the server) and lands only with the user's yes. |
| 2 | connected-system | [HANDOFF](connected-system/HANDOFF.md) | active | Placed by the chief of staff; the user may move it. Tickets 01 to 03 and 11 are done; 04 to 11 are cut and `local`, so a routine run skips them and a local session builds them in the waves of its split.md (04 with 11 first). |
| 3 | guided-tour | [HANDOFF](guided-tour/HANDOFF.md) | active | Added at the end on 2026-12-07 by a researcher for the chief of staff, when its tickets were cut; the user may move it. All five tickets are `local (desktop-2o35kmv)`, so a routine run skips them; a local session builds them in the waves of its split.md (01 first; 04 and 05 after connected-system 17 lands). |

**Nothing to do anywhere** (every active plan finished or waiting with nothing to report): append a line to the last active plan's RUNS.md saying so, push it, send one short notification, and exit.
