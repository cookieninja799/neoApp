# pc-coord8 report (coordinator, main PC, 2026-12-10)

Coordinator `pc-coord8`, Claude Opus 5.5, `supervised`, pane `wM:p19`. Brief: [coordinate-pc-8.md](coordinate-pc-8.md). Briefs I write are in my session scratchpad, `/tmp/claude-1000/s/841120578645/scratchpad/briefs/` (lost on reboot; each is summarized below).

## Tickets

| Ticket | Builder (pane, model) | Round | Commit | Spec review | Standards review | State |
|---|---|---|---|---|---|---|
| 04 beat 3 | `gt04`, `wM:p1A`, lane A, Opus (rung `trusted`) | 1 | – | – | – | building since 18:16 EST |
| 05 beat 4 | `gt05`, `wM:p1B`, lane B, Opus (rung `trusted`) | 1 | – | – | – | building since 18:17 EST |

Both dispatches returned `prompted` on the first try; dispatch did not refuse the second Opus builder for provider balance.

Briefs: the builder template, plus: split.md's row is the file list, the other lane owns the rest; prototype via `git show prototype-scale:<path>`; the builder sets Status and ticks boxes, Runtime check only for what it ran; runtime check in `runtime-checks/2026-12-10-ticket-0N/` in the shape of `2026-12-08-ticket-02/` with `--label`; done line carries the commit; no push, no landing. 05 also: connected-system 20 is noted, not built; use a port other than 3000.

## Waits on the user

Nothing. (Checked 18:17 EST.)

## Decided without the user

Nothing yet.

## To file

Nothing yet.

## Friction

None yet.

## Models that ran

- Coordinator: Claude Opus 5.5 (`claude-opus-5-5`).
- Builders 04, 05: Assignment row `builder` / `claude` / `opus`.
