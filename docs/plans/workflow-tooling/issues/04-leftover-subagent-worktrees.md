# 04: A leftover subagent worktree no longer blocks `./wf push`

Parent spec: [../spec.md](../spec.md).

## What to build

Seen in `docs/agents/wiki/retro-2026-12-06-sixth-cos-session.md` item 5 (candidate 3), 2026-12-06. A subagent started with `isolation: worktree` leaves its folder under `.claude/worktrees/`. `./wf preflight` warns "untracked: 1: .claude/worktrees/" and `./wf push` refuses while it is there; two agents hit it and fell back to `git push origin master`. The harness also lists worktree-scoped duplicates of the repo's skills (13 of them, named `.claude/worktrees/agent-...:<skill>`) beside the originals in every session's skill list.

What to change:

1. Make `.claude/worktrees/` not count as an untracked change, by git-ignoring it (`.gitignore`) or by making the push check skip it (`.agents/workflow/push.mjs`, `push-decision.ts`, `push-tree.ts`: read how the untracked check is made, and pick the smaller change; say which and why in Comments). Preflight's untracked warning should agree with whichever is chosen.
2. A test for it: a tree whose only untracked entry is `.claude/worktrees/` is clean for push; a tree with another untracked path still refuses, as it does today. Put it beside the existing tests (`push-decision.test.ts`, `push-tree.test.ts` or `push.test.ts`, whichever holds the untracked cases).
3. `docs/agents/roles/chief-of-staff.md` says: a worktree-isolated subagent's folder is removed once its commit is cherry-picked (`git worktree remove <folder>`, then delete its branch). One line, with the reason: it holds a full copy of the repo's files and its skills show in every session's list. Follow `.agents/skills/writing-for-agents/SKILL.md`.
4. Check whether the harness's listing of worktree-scoped duplicate skills goes away with the ignore. It probably does not, since the harness lists skills from worktree folders on disk, not from git status. Test it by what you can see: the removal in (3) is what would clear the list, and a git ignore does not. State what you found in Comments. If the duplicates stay, say so plainly there and do not claim the ignore fixes them. Do not remove the folder `.claude/worktrees/agent-a8da6e5eb5b109645` yourself: the chief of staff owns it ("once nothing reads from it").

**Blocked by:** None.

**Stops at:** None.

**Where:** local.

**Removes:** Nothing.

**Status:** done (2026-12-06, merged to master as 920dccd)

- [x] Tests first, seen failing: the two cases in (2).
- [x] `./wf push` (its decision function) treats `.claude/worktrees/` as clean; `./wf preflight` no longer warns about it, or Comments says why it still does.
- [x] The chief-of-staff card carries the removal line.
- [x] Comments records whether the duplicate skill listing goes away with the ignore.
- [x] `./wf check` passes.

## Comments

- Decided without the user: git-ignored `.claude/worktrees/` in `.gitignore` instead of adding a skip in `push-tree.ts`/`push.mjs` and `preflight.mjs`. It is the smaller change (one `.gitignore` entry, no edits to the workflow scripts), makes `./wf push` (`readTree`) and `./wf preflight` (`git status`) agree automatically, and keeps `git status` clean.
- Tests: added two fixture-repo tests in `.agents/workflow/tests/push-tree.test.ts` (copying the repo's `.gitignore` and adding a real worktree under `.claude/worktrees/agent-abc`), seen failing before the `.gitignore` edit and passing after (10/10 pass). Also verified `preflight.mjs` prints `OK    working tree: clean` with no `untracked` warning when `.claude/worktrees/agent-abc` is present.
- Duplicate skill listing: `.gitignore` does **not** clear the harness's worktree-scoped duplicate skills. Git ignore only affects git status; the harness discovers skills from folders on disk (`.claude/worktrees/<id>/.claude/skills/`). On this machine/worktree `.claude/worktrees/agent-a8da6e5eb5b109645` is not present (it lives in the other clone), so this was not re-observed live in Claude Code, and the ignore is not claimed to fix it — removing the folder with `git worktree remove <folder>` (now in `docs/agents/roles/chief-of-staff.md`) is what clears the duplicate skills.
