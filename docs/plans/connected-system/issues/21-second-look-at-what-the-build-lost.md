# 21: A second look at what the build lost from the prototype

Parent spec: [../spec.md](../spec.md) (`docs/VISION.md` principles 1, 3 and 5). An audit ticket: it builds nothing and decides nothing.

## What to build

Nothing is built. The Researcher writes one findings file that answers: what did the prototype do that `master` does not, and for each difference, was it dropped on purpose or by accident?

The user, 2026-12-06 about 22:24 EST: "yes file the ticket for the neo view drag. this is part of what i mean when i said some of this feels like a minor regression from the prototype." and, in the same message, "maybe we should write another ticket to take a second look at this topic". Earlier that day, about 20:30 EST, of `master` with the first tickets landed: "not all tickets have landed of course but i consider this a small regression when compared for our prototypes". Ticket 20 (the drag at a NEO view) is the first thing found this way, and it was found by the user, not by a check. The first gap list was made from code and committed screenshots, and ran neither app; this second look runs both.

**The method.** A side-by-side, in a real browser, of the prototype (the `prototype-scale` branch, every variant under `src/components/Scene/prototype-scale/`, read with `git show` and run from a throwaway worktree or a copy, never by checking the branch out in the main tree) against `master`, interaction by interaction and view by view:

- Opening (the first frame and the first 10 seconds, on load).
- The pull-back (what moves, how it eases, where it stops, what the camera does in elevation).
- Drag (at the overview, at a NEO view).
- Wheel (at the opening, along the track, at a NEO view).
- A tap on a NEO and a double tap; a tap in empty space (`onPointerMissed`).
- The close-up of a NEO (the rock's shape, lighting, spin, the two-disc picture, the list of NEOs).
- Labels (NEO names, Earth, the Moon).
- The readout and the legend (what is said, where it sits, how much of the picture it covers).
- Exits and ways back (`Esc`, "Back to Earth", Replay, Skip, Previous and Next NEO).
- Keyboard, reduced motion and the phone, as far as the prototype had them.

Each is checked at 1280 by 800 and 390 by 844, on the far and close fixture days.

**The output** is a findings file at `docs/research/2026-12-06-prototype-against-master.md` (or the date of the run), ending in a table, one row per difference:

| Interaction or view | In the prototype | On `master` | Verdict | Evidence |
|---|---|---|---|---|

The verdict is one of: **kept** (it is on `master` as it was, or better); **lost on purpose** (cite the spec or ticket line that dropped or changed it, for example a Slice or a "Not in this ticket"); **lost by accident** (nothing in the spec or any ticket says to drop it). Evidence is a screenshot or a short capture saved beside the findings file, or a file and line, each dated. Then a short list of candidate tickets, one line each (what it would restore, rough size S, M or L, which files, what it is blocked by), for the user to pick from. The researcher does not file them, rank them or choose.

**Point at what already exists, so it is not redone.**

- [`docs/agents/wiki/prototype-gap-list-2026-12-06.md`](../../../agents/wiki/prototype-gap-list-2026-12-06.md): the first gap list (code and committed screenshots only) and the candidate tickets that became 14 to 17.
- [`docs/agents/wiki/scale-and-wow-factor.md`](../../../agents/wiki/scale-and-wow-factor.md): the user's direction on true proportion and the wow factor.
- [`docs/agents/wiki/retro-2026-12-06-ninth-cos-session.md`](../../../agents/wiki/retro-2026-12-06-ninth-cos-session.md): what the spec-to-ticket chain lost between the prototype and the tickets. Start there for "lost on purpose or by accident".
- Tickets 14 to 20 of this plan: each row the audit finds that one of them already covers is marked "covered by NN" and not listed again as a candidate (state whether it is built or still open when the audit runs).
- The user's desktop screenshot of 2026-12-06 21:49, noted under ticket 16's Comments (`docs/research/2026-12-06-tora-apps-visual-clutter/user-desktop-overlays-2026-12-06-2149.png`): evidence for the HUD covering the Scene.

**Run it after tickets 14 to 17 land**, so the audit compares the prototype against the finished wave and does not rediscover what they fix. It is not blocked by them: it can be run earlier if the user wants, in which case each row that 14 to 17 is expected to fix says so and the audit is re-run for those rows afterward.

**Blocked by:** None.

**Stops at:** None.

**Where:** local (desktop-2o35kmv). The comparison runs in a browser on the main PC. There is no headless browser on the laptop (omarchy), see the rule the user added in [workflow-tooling 17](../../workflow-tooling/issues/17-capacity-and-quota-calls.md): headless browser work runs on the main PC, never on the laptop; with no usable browser there, say so and report the rows as unseen.

**Removes:** Nothing.

**Size:** M.

**Status:** ready-for-agent

Role: Researcher (`docs/agents/roles/researcher.md`; the Assignment's `researcher` row). A Researcher may write only its findings file and its evidence files under `docs/research/`: no code, no edits to tickets, no commits unless the brief says so.

- [ ] The findings file exists with the table above: every row has one verdict, and every "lost on purpose" row cites a spec or ticket line (file and heading or line), and every "lost by accident" row says what was looked for and not found.
- [ ] The comparison was run in a browser: each view above has a prototype screenshot and a `master` screenshot at both sizes on both fixture days, or the row says it was not seen and why. The researcher says which commit of `master` and which commit of `prototype-scale` were run.
- [ ] Interactions were tried, not read: drag, wheel and tap were done at the opening, along the track and at a NEO view, on both builds, and what each did is written down (so ticket 20's drag and wheel are the first rows, with the prototype's answers confirmed by use).
- [ ] The candidate tickets list: each differs from tickets 14 to 20 and says which row(s) it comes from. Nothing is built or chosen; open questions for the user are written as `Open question (user):` lines at the bottom of the findings file, not in this ticket.
- [ ] The report names where the findings file is and how many rows are kept, lost on purpose and lost by accident.
- [ ] `./wf check` passes (the researcher adds files only under `docs/research/`).

## Comments

- 2026-12-06 (about 22:24 EST, the user): "maybe we should write another ticket to take a second look at this topic". The words that came with it are above: "this is part of what i mean when i said some of this feels like a minor regression from the prototype."
- 2026-12-06 (at cutting, by a subagent of the chief of staff): written after ticket 20 was found by the user's own use of `master` at `78def95`; the earlier gap list was from code only. Not checked at cutting: whether the prototype runs from a worktree without the build's other dependencies, and which of its variants (A, B, C) share their dev entry; the researcher finds that out first and says so.
- Decided without the user: (2026-12-06, at cutting) the audit is size M and has no blocker, with a recommendation (not a rule) to run it after 14 to 17 land. Alternative: block it by 14, 15, 16 and 17 so it cannot run early; this would keep it from finding things the wave already fixes, at the cost of waiting.
- 2026-12-07 (about 19:24 EST, the user, after a preview of 15, 16 and 17 merged): "I'm not satisfied. I still think we have regressed from the prototype." The audit was dispatched early on 2026-12-07 by the chief of staff, with the three complaints of that verdict first; brief: `docs/agents/handoffs/briefs-2026-12-07/research-cs21.md`. See [the wiki page](../../../agents/wiki/hud-at-the-right-moment-2026-12-07.md).
