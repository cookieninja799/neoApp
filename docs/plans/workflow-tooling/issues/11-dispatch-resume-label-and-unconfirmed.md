# 11: Dispatch: `--resume` keeps the pane's label, and an `unconfirmed` prompt is retried

Parent spec: [../spec.md](../spec.md).

## What to build

Two dispatch faults seen 2026-12-06, both in `.agents/workflow/dispatch-core.ts`.

1. **`--resume` relabels with the wrong row.** `dispatch()` computes the pane label from `selectRoleRow(args.role, env.roles[args.role], { row, model })` before it looks at `args.resume`, so a `--resume` of a Claude Sonnet builder with no `--model` takes the role's first row (the agy builder) and the label (and the JSON's `model` and `rung`) name the wrong model. The agent is unchanged; only its label and the report lie. Fix: on `--resume`, take the row from the running agent (its pane label, or `herdr agent get`'s kind, plus the model the label names) when neither `--row` nor `--model` is given, and do not rename the pane unless the row was passed. A `--resume` with `--model` or `--row` keeps today's behavior. If the running agent's row cannot be read, keep the pane's current label and print the JSON's `model` as `unknown` rather than guessing.
2. **`unconfirmed` at an empty prompt.** After `herdr agent prompt`, dispatch waits for `working` and confirms by the state-change sequence (the end of `dispatch()`); an agy pane returned `unconfirmed` with the prompt never delivered (the pane read about 4 columns wide: ticket 06 stops that cause, but a prompt can still be dropped, for example while the harness is still drawing). Reproduce it first: in a normal-width pane, dispatch an agy row and check whether `unconfirmed` still happens at a quiet prompt; write what you saw in Comments. Then: when the result would be `unconfirmed`, read the pane; if the brief's file name is not on screen and the agent is idle at an empty prompt, send the prompt once more (never a third time, never to a pane showing a trust dialog, a quota screen or a promo banner), and return `prompted` only when the second send is confirmed, else `unconfirmed` with `paneTail`. If you cannot reproduce it in a normal pane, still build the single retry and say so.

**Blocked by:** 09 (same file).

**Stops at:** None.

**Where:** local.

**Removes:** Nothing.

**Status:** ready-for-agent

- [ ] Tests first, seen failing (`dispatch.test.ts`, fake runner): a `--resume` of a running `claude` `sonnet` builder with no `--model` labels (or leaves) the pane as sonnet and reports `model: sonnet`; with `--model` it relabels as today; an unreadable row keeps the label and reports `unknown`; an `unconfirmed` first send with an empty idle prompt is sent once more and returns `prompted` when confirmed; the retry is not made on a trust dialog, a quota screen or when the brief is already on screen; never more than two sends.
- [ ] Run for real on the main PC: dispatch a Claude Sonnet builder (`--model sonnet`), then `./wf dispatch --resume <name> builder <fix brief>` with no `--model`: `herdr pane list` shows the label still names sonnet and the JSON agrees. Paste both in Comments.
- [ ] Comments records whether `unconfirmed` reproduced in a normal-width pane, with the dispatch command used.
- [ ] `./wf check` passes, and `./wf selftest` passes.

## Comments
