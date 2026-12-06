# 02: Handing a step to the user: a stated check, the chief of staff only, and no agent writes Claude's trust files

Parent spec: [../spec.md](../spec.md).

## What to build

Seen in `docs/agents/wiki/retro-2026-12-06-sixth-cos-session.md` items 1 and 2 (candidates 1 and 6), 2026-12-06. The Claude Code trust dialog was carried as "the user's" through three handoffs; no dialog was open, and a 78-second read-only diagnosis found the cause. The user then said "i shouldn't have to do th i prefer talk only to the cos ... this count as intervention". The fix needed the user to run an edit of their own trust file; the one-line command wrapped on paste and failed, and a script path would not have. Today these rules live only in `docs/agents/wiki/user-working-style.md` (the two lines dated 2026-12-06) and in the handoff `docs/agents/handoffs/2026-12-06f-chief-of-staff.md` (Rules), so a session that does not open them never reads them.

What to change (docs only): `docs/agents/roles/chief-of-staff.md`, and the handoff template if one exists (look under `docs/agents/handoffs/` and `docs/agents/templates/`; if there is none, say so in Comments and change the card only). Follow `.agents/skills/writing-for-agents/SKILL.md`: short rules, each with its reason in a clause, no history.

1. **A stated check.** Before a step is called the user's, in a message or a handoff, the session states what it checked and when (for example "looked at the pane at 17:41: no dialog is open"). If nothing was checked, a read-only subagent looks before the step is handed over. A handoff line that carries a step over from an earlier handoff is re-checked, not copied.
2. **The user talks to the chief of staff only.** No step on another machine is handed to the user (no "go to the main PC and click"); the session does it, or starts an agent that does. A step handed to the user counts as an intervention (staffing; the card's tie-break already says an uncertain one counts as staffing), and the handoff's `Interventions:` line lists it.
3. **No agent writes Claude Code's trust or settings files, even on the user's yes.** The session's permission check refuses it (`~/.claude.json`, `.claude/settings.json`, any Claude Code settings file). The session says so, and gives the user one short command to run with `!`: a script path (`! ~/path/to/script.sh`), never a long one-liner, because a long line wraps on paste and fails. The script exists and has been run in its dry form (print what it would change, change nothing) before the user is asked to run it.

**Blocked by:** None.

**Stops at:** None.

**Where:** local.

**Removes:** Nothing. The handoff's Rules line about trust files and the working-style lines stay as the dated record; the card carries the current rule.

**Status:** done (2026-12-06, merged to master as a3a03ed)

- [x] The chief-of-staff card states (1), (2) and (3) above, each in one or two lines, with its reason.
- [x] If a handoff template exists, it carries a place to state the check for each step left to the user; if none exists, Comments says so.
- [x] No rule is duplicated in two places in the card; the card's "Given" or "May not touch" section is where each one fits best (say which in Comments).
- [x] `./wf check` passes (`check:agents` and the writing-for-agents limits on size included).

## Comments

- 2026-12-06 (builder): Checked `docs/agents/handoffs/` and `docs/agents/templates/`: no session handoff template exists (`docs/agents/templates/plan/HANDOFF.md` is the routine plan-level coordinator handoff template, and `docs/agents/handoffs/README.md` is the prose guide for writing handoffs, not a template). Only `docs/agents/roles/chief-of-staff.md` was edited.
- 2026-12-06 (builder): Section placement in `docs/agents/roles/chief-of-staff.md` — rules (1) and (2) are in `## Given` (with the existing handoff-intake bullet pointing to **Handing a step to the user** to avoid duplicating the re-check rule); rule (3) is in `## May not touch`.
