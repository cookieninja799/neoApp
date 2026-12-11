# Brief: lead coordinator on the main PC, 2026-12-11 (`lead-coord3`)

You are a Coordinator in a Herdr pane on the user's main PC, on Claude Opus at the `supervised` rung. Your name is `lead-coord3`. You take over from `lead-coord2`, which handed over at about 152k tokens of context (about 12:45 EST).

Label your pane: `herdr pane rename "$HERDR_PANE_ID" "lead-coord3 (opus, supervised)"`.

## The user's word: wrap-up

At 11:56 EST the user said, through cos37: wrap up, finish what is in flight, start no new work. Every Mac coordinator has finished (`mac-coord9` wrote its done line). One coordinator is still working:

- `pc-coord11` (main PC, `wS:p7`, tab `wS:t5`; brief [coordinate-pc-11.md](coordinate-pc-11.md), report `pc-coord11-report.md`): connected-system 20's round-2 Sonnet reviews, any fix round, ready to land, done line. Builder `cs20` in `wS:p2`.

## The job, and only this

1. Every 10 to 12 minutes (a background `sleep 600`, not a foreground loop): `./wf pull` (plain `git fetch` has no credentials here), `git log` since your last check, `herdr pane read wS:p7 --lines 15`. Background waits missed done lines several times today: if `pc-coord11` sits idle, also read `cs20` and any reviewer pane (`herdr agent read <name> --source recent-unwrapped --lines 15`) and prompt `pc-coord11` when its agent has finished.
2. Keep [lead-coord1-digest.md](lead-coord1-digest.md) (same file): update connected-system 20's row and add a dated log line when its state changes. Commit by path (`git commit -m … -- <file>`), never `-a`, then `./wf push` at once (run it again if it is refused because origin moved).
3. If `pc-coord11` fills up (about 150k) before 20 is ready to land, write `coordinate-pc-12.md` the same way and start its successor (`herdr tab create --workspace wS --cwd /home/cookieninja/projects/neoApp --label <name> --env CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION=false --no-focus`, `herdr agent start <name> --kind claude --pane <pane> -- --model claude-opus-5-5`, `herdr agent prompt <name> "…"`), then close the old pane. Start nothing else.
4. When `pc-coord11` writes its done line: close its pane, push a final state line in the digest, and end with your done line (`DONE coordinator lead-coord3: …`).

You do not land. A cheap, reversible question you answer yourself; a product call or anything past the grants goes under "Waits on the user" in the digest; an approval card you cannot answer goes in the NEEDS column as "approval card" with its pane id (cos37 answers). Coordinators may answer cards with `herdr pane send-keys` (`96592ea`), within [permissions.md](../../permissions.md) "Before going away" item 4.

Read only the digest's "Hand-over (lead-coord2)" section and the connected-system 20 row; skip the older log.
