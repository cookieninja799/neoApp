# 28: The audit's other skills to delete, which the cards still name

Parent spec: [../spec.md](../spec.md). Split from ticket 27 on 2026-12-11: the context audit ([skills.md](../../../research/2026-12-10-context-audit/skills.md)) says to delete these, but a role card or the chief-of-staff skill still names each, so the user decides first.

## What to build

For each skill the user says to delete: delete `.agents/skills/<name>/`, its `.claude/skills` link and its `skills-lock.json` entry, and edit the card that names it in the same commit, as the audit's "Before any deletion" note says.

- `handoff`, `triage`, `wizard`: named in `docs/agents/roles/chief-of-staff.md`'s Skills list. The audit: `handoff` contradicts `docs/agents/handoffs/README.md` (it saves to `$TMPDIR`); `triage` is GitHub-shaped; `wizard` was never used.
- `ask-matt`: the chief-of-staff card's Smart-zone bullet points at its `PHASE-BOUNDARIES.md`. The audit: never read; the bullet already lists the five options.
- `research`: the researcher card's Skills section. The audit: all four of its lines are in `roles/researcher.md` (the card's Skills would then say "None").
- `implement-spec`: named only by the chief-of-staff skill's "Large chunks of work" procedure, which is not this repo's flow (`./wf dispatch` and a Coordinator). Deleting it means shrinking that skill in the same change.

- Open question (user): (2026-12-11, from filing 27) The context audit says to delete six skills the chief of staff and researcher cards still name: `handoff`, `triage`, `wizard`, `ask-matt`, `research` and `implement-spec`. For example, the chief of staff's card lists `wizard`, but no session has made a wizard script. Delete all six and edit the cards to match? Recommended: yes, all six.

**Blocked by:** 27.

**Stops at:** None.

**Where:** local (ai-server).

**Removes:** The skills the user says yes to, and the lines that name them in `roles/chief-of-staff.md`, `roles/researcher.md` and `.agents/skills/chief-of-staff/SKILL.md`.

**Size:** S.

**Status:** needs-info

- [ ] Tests first: `./wf check` flags `skill-unknown` on a card that still names a deleted skill, then passes once the card is edited.
- [ ] Each skill the user approved is gone with its link, lock entry and card line, in one commit.
- [ ] `./wf check` passes.

## Comments
