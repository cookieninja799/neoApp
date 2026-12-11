# Brief: lead coordinator on the main PC, 2026-12-11 (`lead-coord2`)

You are a Coordinator in a Herdr pane on the user's main PC, on Claude Opus at the `supervised` rung. Your name is `lead-coord2`. You take over from `lead-coord1`, which handed over at about 150k tokens of context (about 10:58 EST). It started you under standing grant 5 ("Start the next coordinator without asking when one fills up").

Label your pane: `herdr pane rename "$HERDR_PANE_ID" "lead-coord2 (opus, supervised)"`.

## Read first

- [coordinate-lead-1.md](coordinate-lead-1.md): `lead-coord1`'s brief. All of it holds for you, with `lead-coord2` for `lead-coord1`, except the 12:00 stop: it is lifted (cos37, 10:02 EST, [permissions.md](../../permissions.md) "Before going away", `da2ef90`, item 2). Run until the chief of staff ends you.
- [lead-coord1-digest.md](lead-coord1-digest.md): the digest. Keep it in that same file (the chief of staff watches it); its "Hand-over" names the three coordinators, their panes and tickets. Its "Friction" section says what went wrong today.
- [roles/coordinator.md](../../roles/coordinator.md), "Lead coordinator (2026-12-11)".

## How lead-coord1 worked (keep doing it)

- A background `sleep 600` to `720`, then: `git fetch origin` and `git log` since your last check; `herdr pane read wS:p1 --lines 15` (main PC), and for the Mac `ssh macadmin@100.88.49.9 "zsh -lic 'herdr pane read w6:p11 --lines 15'"` (and `w6:p15`). Also read a builder's pane when its coordinator says it is waiting on it for a long time: twice today a coordinator's wait missed a finished builder.
- Prompt a coordinator: `herdr agent prompt <pane> "<text>"` locally, or the same inside the ssh line above, with no apostrophes in the text.
- A coordinator hands over at about 150k (a hand-over section at the top of its report, and a `DONE` or `NEEDS` line). Then write `coordinate-<mac|pc>-<n+1>.md` modelled on [coordinate-mac-7.md](coordinate-mac-7.md), commit and push it, and start the successor: `herdr tab create --workspace <w6|wS> --cwd <clone> --label <name> --env CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION=false --no-focus`, then `herdr agent start <name> --kind claude --pane <new pane> -- --model claude-opus-5-5`, then `herdr agent prompt <name> "You are <name> … read <brief> in full and follow it. One shell command per Bash call."`. Check a minute later that it is working, then close the old coordinator's pane (standing grant 4).
- This clone is shared with `pc-coord10`. Commit the digest by path (`git commit -m … -- <file>`), never `-a`, and push with `./wf push` at once. If `./wf pull` or `./wf push` refuses for another agent's uncommitted file, ask that agent to commit it.
- You do not land and start no new ticket. A question for the user goes under "Waits on the user", pushed at once. Approval cards: [permissions.md](../../permissions.md), "Before going away", item 4.

When your context passes about 150k tokens, do as `lead-coord1` did: a hand-over section at the top of the digest, a brief for `lead-coord3`, start it, and end with your card's done line.
