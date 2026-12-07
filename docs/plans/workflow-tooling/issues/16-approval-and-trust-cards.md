# 16: Approval and trust cards the user answers for an agent (Antigravity and Claude Code)

Parent spec: [../spec.md](../spec.md).

## What to build

The class: the user answering an agent's approval or trust card (a card an agent's harness shows and the session carries to the user, for a file access, a folder trust or a settings file). The chief-of-staff card counts it as staffing. A count on 2026-12-06 found it in five chief-of-staff handoffs, each by its `Interventions:` bullets:

- `docs/agents/handoffs/2026-12-06-chief-of-staff.md`: the user answered Antigravity's file-access card for a worktree's `.git` file (round 1 of `spec-amp`). The `…06f…` handoff notes that every Antigravity agent in a worktree asks for it, and `./wf preflight` fails there.
- `docs/agents/handoffs/2026-12-06b-chief-of-staff.md`: the user answered Antigravity's trust card for the main checkout, for a Gemini reviewer.
- `docs/agents/handoffs/2026-12-06d-chief-of-staff.md`: two answers to the Claude Code trust dialog on the main PC, counted as staffing in the retro's reading.
- `docs/agents/handoffs/2026-12-06f-chief-of-staff.md`: the Claude trust dialog handed to the user as "yours to clear", then the user ran the trust-entry command.
- `docs/agents/handoffs/2026-12-06g-chief-of-staff.md`: a session pressed "Yes" on a settings-file card for a builder, on the user's yes.

What the existing tickets already cover, and what they do not:

- Ticket 01 (done) makes dispatch name Claude Code's folder-trust dialog, end the run with status `trust`, and send no key to a `claude` row. The user still answers the dialog, by design. It also sends agy and grok a trust key only in a worktree dispatch made this run, so an agy card in the main checkout, or in a `--cwd` worktree, is still unanswered by dispatch.
- Ticket 02 (done) adds a chief-of-staff card rule: a step handed to the user is stated as checked, and no agent writes Claude Code's trust or settings files, even on the user's yes. It is a card rule, not a check in the tooling. The handoff `…06g…` records the rule being broken on a settings card, and the question whether it should cover approval cards is still open with the user.
- Ticket 03 (`ready-for-agent`) puts a settings-file edit in its own Comments when the edit is refused. That covers ticket 03's edit only.
- Ticket 04 (done) and tickets 05 to 15 do not touch approval or trust cards.

Not covered by any ticket: the Antigravity file-access card for a worktree's `.git` file (the first handoff's item 3, "not fixed"), the Antigravity trust card outside a worktree dispatch made this run, and a settings-file or approval card a session presses for the user. The tooling session designs the fix. This ticket does not.

**Blocked by:** None.

**Stops at:** None.

**Where:** local. The class is seen on the machines that run the harnesses (`desktop-2o35kmv` and `omarchy`); the design session may need one of them to see a real card.

**Removes:** Nothing.

**Status:** ready-for-agent

- [ ] The tooling session states, in Comments, for each of the five handoffs' cases above, whether the fix removes the card, answers it, or hands it to the user, and why.
- [ ] Any change to a Claude Code settings file is made or refused under the rule in ticket 02, and the design says which.

## Comments

- 2026-12-06, about 19:25 EST, chief of staff (eighth session): the question ticket 02's bullet above calls open was answered by the user after this ticket was written: "yes to 5 too". A chief of staff does not press an approval or trust card for the user, even on their yes; it tells them which pane is waiting. Record: [approval-cards-are-the-users](../../../agents/wiki/approval-cards-are-the-users.md).
