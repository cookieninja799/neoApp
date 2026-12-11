# 21: SceneHud's `sidePanelOpen` shift now moves an empty wrapper

Parent spec: [../spec.md](../spec.md). Filed after ticket 05 landed as `2a49504`, from standards reviews `gt05-std1` (other 2) and `gt05-std2` (other 4), and the builder's fix-round-1 note on ticket 05.

## What to build

Ticket 05 moved the NEO view's caption out of `SceneHud`'s bottom-center wrapper (it is now portaled to `body` from `NeoViewHud.tsx`). `SceneHud.tsx:138`'s `sidePanelOpen` shift still moves that wrapper, which the caption has left, and its comments (about lines 50-51 and 142) still describe the old card. The file was outside ticket 05's row, so it was left.

Remove the dead shift and stale comments, or give it back a job, and check the NEO panel still does not cover a right-side caption (gt05-std1, other 2: the panel covers a right-side caption).

**Blocked by:** None.

**Stops at:** None.

**Where:** local.

**Removes:** The dead shift, if nothing else uses it.

**Size:** S.

**Status:** ready-for-agent

- [ ] Tests first, seen failing: <the new test>.
- [ ] `./wf check` passes.

## Comments

- 2026-12-11 (triage, for the chief of staff): Still needed: `SceneHud.tsx:138` still computes `besidePanel` and applies it at line 144 to a wrapper whose only child, `NeoViewHud`, now portals to `body` (`NeoViewHud.tsx:258`), and `SceneLoader.tsx:494` still passes `sidePanelOpen`. Decided without the user: remove the dead shift, the prop and the stale comments; first check in a browser at 1280 by 800 that the NEO panel does not cover a right-side caption (if it does, move that rule into `NeoViewHud.tsx`'s portal instead). Files: `SceneHud.tsx`, `SceneLoader.tsx:494`, `NeoViewHud.tsx` only if needed. Size S; not parity.

- 2026-12-11 (filed by an agent for the chief of staff, on the user's "let gt5 land"): `needs-triage`, not read by the user. From the reviewers' reports; the filer did not reread `SceneHud.tsx`.
