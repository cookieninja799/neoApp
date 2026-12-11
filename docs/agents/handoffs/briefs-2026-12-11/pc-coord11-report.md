# pc-coord11 report, 2026-12-11

Coordinator on the main PC (`wS:p7`), Claude Opus, `supervised`. I took over connected-system 20 from `pc-coord10` at 12:12 EST. My scope is only 20's round-2 reviews, any fix round they ask for, and ready to land (the user's wrap-up at 11:56 EST, relayed by cos37).

## State

12:19 EST: `cs20-spec2` (spec review, Sonnet) dispatched in `wS:p8`, moved into tab `wS:t2` beside the builder `wS:p2`. It reviews `d5db1e5` from `1d44750`. Brief: `/tmp/claude-1000/s/048639855536/scratchpad/briefs/cs20-spec2.md`.

Dispatch: "same-provider review: sonnet reviews a build from its own provider (anthropic) because every other provider's spec-review row is paused or out of usage (paused: [2] gemini-4-hydrogen-low until 2026-12-13T00:16:00-05:00, [3] gemini-4-hydrogen-medium until 2026-12-13T00:16:00-05:00; out of usage: [4] grok-4.7)"

## Ticket

| Ticket | Builder | Commit | Spec review 2 | Standards review 2 | State |
|---|---|---|---|---|---|
| connected-system 20 | `cs20`, `wS:p2`, Opus, idle | `d5db1e5` | `cs20-spec2`, `wS:p8`, Sonnet: running | not yet | round-2 reviews |

## Waits on the user

None.

## Decided without the user

None yet.

## To file

Carried from pc-coord10's report: the blend's last-frame jump (`blendPoses`), the card's Earth sentence after a turn, Earth under the caption at 390x844 on the far day.

## Friction

- `herdr pane move` needs `--split` and `--target-pane` with `--tab`.

## Models that ran

- Coordinator: Claude Opus 5.5 (`claude-opus-5-5`).
- `cs20-spec2`: Assignment row `spec-review` / `claude` / `sonnet`, same-provider.
