# pc-coord8 report (coordinator, main PC, 2026-12-10)

Coordinator `pc-coord8`, Claude Opus 5.5, `supervised`, pane `wM:p19`. Brief: [coordinate-pc-8.md](coordinate-pc-8.md). Briefs I write are in my session scratchpad, `/tmp/claude-1000/s/841120578645/scratchpad/briefs/` (lost on reboot; each is summarized below).

## Tickets

| Ticket | Builder (pane, model) | Round | Commit | Spec review | Standards review | State |
|---|---|---|---|---|---|---|
| 04 beat 3 | `gt04`, `wM:p1A`, lane A, Opus (rung `trusted`) | 1 | – | – | – | building since 18:16 EST |
| 05 beat 4 | `gt05`, `wM:p1C`, lane B, Opus (rung `trusted`), second session | 1 | design only: `d998add` | – | – | building since 18:26 EST |

Both dispatches returned `prompted` on the first try; dispatch did not refuse the second Opus builder for provider balance.

Briefs: the builder template, plus: split.md's row is the file list, the other lane owns the rest; prototype via `git show prototype-scale:<path>`; the builder sets Status and ticks boxes, Runtime check only for what it ran; runtime check in `runtime-checks/2026-12-10-ticket-0N/` in the shape of `2026-12-08-ticket-02/` with `--label`; done line carries the commit; no push, no landing. 05 also: connected-system 20 is noted, not built; use a port other than 3000.

## Waits on the user

Nothing. (Checked 18:17 EST.)

## Decided without the user

Nothing yet.

## To file

Nothing yet.

## Friction

- 18:25 EST: the first gt05 session (`wM:p1B`) stopped after about 8 minutes with no code. A session hook told it its context (about 223k tokens) was past its limit. It saved its design under the ticket's `## Comments` as `d998add` on `guided-tour-05` and ended `NEEDS builder gt05: start a fresh builder session on guided-tour-05 to build ticket 05 from the design in its Comments (commit d998add)?`. I answered it myself, since it is a staffing call: I closed `wM:p1B` and dispatched a fresh `gt05` (Opus, `--cwd` the existing worktree, lane B, pane `wM:p1C`). Its brief (`briefs/gt05-builder-2.md`) says to build from the design, to delegate heavy reads to subagents, and, if context runs low again, to commit what it has and end with a NEEDS line.

## Models that ran

- Coordinator: Claude Opus 5.5 (`claude-opus-5-5`).
- Builders 04, 05: Assignment row `builder` / `claude` / `opus`.
