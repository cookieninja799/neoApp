# Grok Build and cursor-agent

What the `grok` harness in the Assignment is, and which CLI the user's subscription reaches. Findings from the chief-of-staff session of 2026-12-06 on omarchy. Related: [trust-ladder](trust-ladder.md).

## Findings, 2026-12-06

- The user pays for a Cursor subscription and for no Grok plan (no SuperGrok, no X Premium+). Said by the user on 2026-12-06.
- "Cursor is now Grok Build" was announced on 2026-11-30: https://grok.com/news/cursor-is-now-grok-build. It does not cover sign-in or billing for existing Cursor subscribers.
- On omarchy on 2026-12-06, `grok` and `~/.local/bin/agent` were the same unified binary: `agent --version` printed `grok 2.0.9 (a43f92cc35ed, public 1.0.100) [unified]`. Neither was logged in.
- On the same day `cursor-agent` (`2026.12.04-3564be9`) was logged in with the user's account on the Pro tier, and `cursor-agent models` listed `grok-4.7-{low,medium,high,xhigh}` plus `-fast` variants. Effort is part of the model id; there was no bare `grok-4.7`. `cursor-agent update` answered "Already up to date" while its splash still showed the tip "Cursor CLI is now Grok Build! Run `cursor-agent update` to switch."
- The user ran `grok login` on 2026-12-06 and stopped it: the sign-in is through an X account, and the Cursor account is not accepted. So on that date the Cursor subscription reached Grok 4.7 only through `cursor-agent`.
- `herdr integration status` on 2026-12-06 showed a `cursor` hook installed and `grok: not installed`.
- As of `4dfcd54`, `docs/agents/assignment.json` had four `grok` rows (builder, standards-review, spec-review, researcher), all `grok-4.7`, rung `supervised`, none a default.

## Correction, later on 2026-12-06

The two lines above about `grok` being one binary and about `grok login` are **superseded**. The user pointed at `~/LiftingApp`, which had already met this ([its retro of 2026-12-04](../../../../../LiftingApp/docs/agents/wiki/retro-2026-12-04-laptop-grok-channel.md), and section 5 of its `docs/research/grok-build-2026-12-01.md`):

- omarchy had two Grok builds on 2026-12-06. Plain `grok` resolved first to Omarchy's wrapper (`~/.local/state/omarchy/agent-accounts/bin/grok`), then `/usr/bin/grok`: the standalone xAI build `1.0.100`, which signs in to xAI/X only. `~/.local/bin/grok` and `~/.local/bin/agent` were symlinks to `~/.grok/bin/agent-host`: the unified Grok Build `2.0.9` from the Cursor CLI's grok channel (`cursor-agent update --channel grok`), which signs in with a cursor.com account.
- So the `grok login` the user stopped was the standalone build's. It says nothing about the unified build. On LiftingApp's PC on 2026-12-01 the unified build's `grok login` took the user's Cursor account and `grok usage` showed Plan Pro.
- On 2026-12-06 the unified build on omarchy reported "Not logged in" and `~/.grok/auth.json` did not exist.
- On LiftingApp's laptop on 2026-12-04 the PATH order was fixed with `mise settings add disable_tools grok`, run by the user. On 2026-12-06 the Omarchy agent-accounts wrapper came first on omarchy's PATH.
- The chief of staff repeated the mistake that retro names: it told the user the Cursor account does not reach `grok` before comparing the builds. The user's reading was right.

## Sign-in and PATH, later on 2026-12-06

- The user ran `~/.local/bin/grok login`: it opened a cursor.com sign-in and finished "Signed in". `~/.local/bin/grok models` then printed "You are logged in with cursor.com" and listed `grok-4.7`.
- Plain `grok` still ran the standalone build. A subagent traced it: `/usr/bin/grok` belongs to the Arch package `grok-cli 1.0.100-1` (Omarchy's, installed 2026-12-06 01:24, required by nothing). Omarchy's wrapper execs the first `grok` on PATH outside its own directory, and Omarchy puts `/usr/bin` before `~/.local/bin`. The wrapper is not the cause, and mise's `disable_tools` (already `["grok"]`) only stops a mise shim.
- As of `4dfcd54`, `.agents/workflow/dispatch-core.ts` starts grok with `herdr agent start --kind grok`, and `usage-core.ts` runs bare `grok usage --json`: the repo never names an executable, so both follow PATH.
- Recommended to the user on 2026-12-06: `sudo pacman -R grok-cli`. Undo: `sudo pacman -S grok-cli`.

## After the package removal, 2026-12-06

- The user ran `sudo pacman -R grok-cli` in a terminal pane (the `!` prefix in Claude Code has no terminal for sudo's password prompt). After it, `which -a grok` listed only the Omarchy wrapper and `~/.local/bin/grok`; plain `grok --version` printed `grok 2.0.9 (a43f92cc35ed, public 1.0.100) [unified]`; plain `grok models` printed "You are logged in with cursor.com" and listed `grok-4.7`. So the wrapper passes the cursor.com sign-in through.
- `herdr integration install grok` installed the hook at `~/.grok/hooks/herdr-agent-state.sh`.
- One headless call, `grok -p -m grok-4.7 --reasoning-effort low --permission-mode plan --output-format json "<prompt>"`, reached the account and was refused: "You're out of usage. Switch to Auto, or ask your admin to increase your limit to continue." LiftingApp's `docs/agents/models.md` recorded on 2026-12-05 that Grok is out of usage until 2026-12-15 11:41 AM ET. So no `grok-4.7` answer was seen on omarchy on 2026-12-06, and the `.text` answer field and plan-mode behaviour stay unconfirmed here.

## Not verified on 2026-12-06

- No headless `cursor-agent -p` model call was made. Whether `--mode plan` keeps a `-p` run read-only, and the name of the answer field in its JSON output, were unconfirmed.
- Whether `cursor-agent` stays available as a command after the rename.

## Decision

- 2026-12-06, later: the recommendation below is superseded by the correction above. The `grok` rows name the right harness; what was missing on omarchy was a sign-in to the unified build and a PATH order that puts it first.
- 2026-12-06, later: the user approved keeping the four `grok` rows and adding an "out of usage until 2026-12-15 11:41 AM ET" note to each row's `when` in the Assignment.
- 2026-12-06 (superseded): the chief of staff recommended retargeting the four `grok` rows to a `cursor-agent` harness through the onboarding checklist, rows at `trial`. Waiting on the user's yes as of that date.
