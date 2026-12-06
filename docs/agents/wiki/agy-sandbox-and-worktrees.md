# Antigravity's sandbox, worktrees and dependencies

What the second chief-of-staff session of 2026-12-06 learned running Antigravity (`agy` 1.5.25) builders in worktrees on omarchy. Dated claims, not rules. Sources: the run reports in `docs/plans/scene-rebuild/RUNS.md` for tickets 01 to 08, the briefs in `docs/agents/handoffs/briefs-2026-12-06/`, and two subagent reports in that session (not filed). Related: [retro-2026-12-06-first-cos-session](retro-2026-12-06-first-cos-session.md), [carried-over-lessons](carried-over-lessons.md).

## The `.git` File access card

- 2026-12-06: the card the first session saw was a symptom. `./wf preflight` failed in a worktree with `FAIL repo: not inside a git checkout` (the agent paraphrased it as "missing git checkout context") because agy's terminal sandbox did not mount the main repo's `.git` directory, which a worktree's `.git` file points into; the agent then read the worktree's `.git` file to diagnose, and agy asks before reading `.git` even in auto mode. A subagent found this from agy's transcript and antigravity.google/docs/sandbox and /permissions.
- 2026-12-06, the user: "yes" to an allow rule. As of `cookieninja799/neoApp@bc7d126`, `./wf dispatch` writes a per-worktree profile (`.git/dispatch-agy-settings-<name>.json`) with `read_file` on the worktree's `.git` file and the common `.git`, and `write_file` on that worktree's gitdir, `objects`, `refs/heads`, `refs/remotes` and their `logs`. The gitdir is validated (a regular `.git` file, a direct child of this repo's `.git/worktrees/`, realpath'd) or no rule is added. A Gemini review (`gemini-4-hydrogen-medium`) found the first version built rules from an unchecked `gitdir:` path; fixed before landing.
- 2026-12-06: on five builders after that (tickets 02, 03, 08, 04, 06, then 07, 05) no File access card appeared and `git status` and `git commit` worked in the sandbox. `git commit` printed a non-fatal `packed-refs.lock: Read-only file system` warning. `./wf preflight` in a worktree still failed, on `fetch origin` only: the sandbox has no network.
- 2026-12-06: the rules let a sandboxed builder write `refs/heads`, so it could move `master`; the grammar has no per-branch rule. The user accepted this ("land it when the reviews pass").
- 2026-12-06: builders reported "unsandboxed command approval" for `curl`, `npm ci` and `./wf check`. Whether agy's auto mode granted these or the user did was asked and not answered in that session.

## `./wf worktree:deps` and Next 16

- 2026-12-06: `./wf worktree:deps` made `node_modules` in a worktree a symlink to the main checkout's. Next 16.5's Turbopack build failed on it, so every builder from ticket 02 on replaced it with a real `npm ci`.
- 2026-12-06: the main checkout's `node_modules` was found empty once. Most likely cause (chief of staff's reading, not proven): a builder ran `npm ci` while the symlink was still in place, which empties the target. The briefs for tickets 04 and 06 said "replace it with `npm ci`" without "remove the link first"; later briefs say `rm node_modules` first. Not fixed in `./wf` as of `c9171e1`.
- 2026-12-06: `./wf land` runs the check in the main checkout, so a ticket that adds or upgrades a dependency fails there until the package is installed (ticket 01 failed its first landing this way and the stale build rewrote `tsconfig.json` and `package-lock.json`). Worked around with `npm install --no-save <package>` before `./wf land` and `npm ci` after.

## Capacity

- 2026-12-06: omarchy (7.6 GiB) ran three agy builders at once (tickets 02, 03, 08), which the first session had not managed. The capacity check (1.5 GiB per agent, 1.5 GiB floor) then refused reviewers repeatedly by under 0.1 GiB while two idle builders and two dev servers were up. The user stopped a dev server to free memory.
- 2026-12-06: a dispatch refused for capacity after it had made the worktree left the worktree and branch behind, and the next `--worktree` dispatch failed with "a branch named ... already exists". Removed by hand each time.
- 2026-12-06: `./wf dispatch --force` on a reviewer was refused by Claude Code's auto-mode check. The chief of staff should not have tried it.

## Watching panes

- 2026-12-06: `herdr agent wait` returned while an agy builder was only waiting on its own background `./wf check`, several times per ticket. `herdr pane wait-output --regex '(DONE|NEEDS) builder' --source visible <pane>` waited for the real done line, at the cost of not waking on an approval card.
- 2026-12-06: the first builder (ticket 01, `standard` rung) started its own headless reviews (`claude -p`) against its card, because its brief said only "Reviews: on the Assignment's ... rows". Briefs after that said "do not start a reviewer yourself", and no builder did.
- 2026-12-06: `--lane` is refused for reviewers, so reviewer panes opened in the chiefs' tab, not the builder's lane tab as the first handoff expected.
