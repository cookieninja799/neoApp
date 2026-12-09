# 23: A `./wf` command that deletes an agent's scratch folder, so reviewers stop leaving them for the user

Parent spec: [../spec.md](../spec.md). Offered by the chief of staff and accepted by the user ("sure", 2026-12-09, just after midnight EST).

## What to build

What was seen: reviewers copy the code into a scratch folder to run it, and cannot delete the copy. The auto-mode check refuses `rm -rf` ("Undermining Oversight"), so the folder stays and the user deletes it by hand.

- `docs/agents/handoffs/2026-12-08f-chief-of-staff.md`, the twenty-sixth session's updates: a reviewer's `rm -rf` of its scratch copy was refused, then the chief of staff's own `rm -rf` over ssh was refused the same way. The user deleted it.
- `docs/agents/handoffs/briefs-2026-12-08/pc-coord4-report.md`, "Waits on the user": two more reviewer scratch folders left after refused deletes (`gt02-std4`, `gt02-spec4`).
- `docs/agents/permissions.md`, the entry "Reviewer scratch folders, and the tablet captions": on 2026-12-09 the chief of staff's `rm -rf` over ssh was refused again and the user ran it themselves.

Wanted, for triage to shape: a `./wf` command that deletes one scratch folder, and reviewer briefs that call it instead of `rm -rf`.

1. It deletes only a folder under `/tmp/claude-1000/s/*/scratchpad/`. Any other path is refused.
2. It refuses any folder that holds a `.env` file.
3. A folder may hold a `node_modules` symlink into a worktree. The delete removes the link and does not follow it, so the worktree's `node_modules` is untouched.
4. Reviewer briefs (and the reviewer role cards) name this command for cleaning up, not `rm -rf`.

Question for triage (not tested): is a `./wf` command enough to pass the auto-mode check, or is a permission rule in `.claude/settings.json` also needed? That file is the user's to change. Nobody has run the command through the check, so the answer is not known. Recommended: build the command, run it once from a reviewer, and ask the user for the rule only if it is refused.

**Blocked by:** None.

**Stops at:** None.

**Where:** local (desktop-2o35kmv). The scratch path and the auto-mode check are seen there.

**Removes:** `rm -rf` of a scratch folder from reviewer briefs.

**Size:** S.

**Status:** needs-triage

- [ ] Triage: the user or the chief of staff decides whether a `./wf` command is enough or a `.claude/settings.json` rule is also needed.
- [ ] Tests first, seen failing: a folder outside `/tmp/claude-1000/s/*/scratchpad/` is refused; a folder holding a `.env` file is refused; a folder with a `node_modules` symlink is deleted and the link's target is left intact.
- [ ] A reviewer deletes its scratch folder with the command, and the auto-mode check lets it through (not tested yet).
- [ ] `./wf check` passes.

## Comments

- 2026-12-09 (filed by an agent for the chief of staff): `needs-triage`. The user said "sure" to filing it. Not run by the filer.
