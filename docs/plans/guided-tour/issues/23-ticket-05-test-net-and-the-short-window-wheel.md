# 23: Ticket 05's missing test net, and the wheel over the caption in a short window

Parent spec: [../spec.md](../spec.md) ("Testing Decisions"). Filed after ticket 05 landed as `2a49504`, from standards review `gt05-std2` (Sonnet, on `09a8460`, others 1 to 3) and spec review `gt05-spec1` (other 5).

## What to build

Mutations that pass every test, per gt05-std2:

- **`SKY_LABEL_CLEAR_PX`** (`src/lib/scene/neoView.ts:178`): x from 64 to 20 or 600, or y from 22 to 600, passes; the "apart" test builds its inputs from the constant. Proof of a fix: literal offsets just inside and outside each threshold.
- **How `NeoViewLayer.tsx` uses `skyOverlay`:** the Moon label always shown or never placed, the Earth label always hidden, `moonNdc` passed as null, `captionSide` hard-coded to "right", `belowIsCaption` ignored, the settled orbit target set to the origin. Proof of a fix: a component test with a fake frame that fails on each.
- **The scroll cue's client wiring and the portal** (`NeoViewHud.tsx`): always hiding the cue, removing `onScroll`, removing the first measurement and removing `createPortal` all pass. Proof of a fix: a DOM test that mounts the card with stubbed scroll sizes.

Also, not reproduced: in a short desktop window the wheel may not scroll the caption (gt05-spec1, from `tourInputListeners.ts:253-290`). Try to reproduce; ticket it on its own if it does.

**Blocked by:** None.

**Stops at:** None.

**Where:** local (desktop-2o35kmv). The wheel needs a browser; the tests need none.

**Removes:** Nothing.

**Size:** S to M.

**Status:** ready-for-agent

- [ ] Tests first, each seen failing under the mutation it names.
- [ ] The short-window wheel tried, and what was seen written in Comments.
- [ ] `./wf check` passes.

## Comments

- 2026-12-11 (triage, for the chief of staff): Ready: the three mutation groups name their files (`neoView.ts:178`, `NeoViewLayer.tsx`, `NeoViewHud.tsx`) and the proof of each fix. Decided without the user: the wheel-in-a-short-window item is tried last in a browser, and ticketed on its own only if it reproduces. Not parity; test net only; size S to M.

- 2026-12-11 (filed by an agent for the chief of staff, on the user's "let gt5 land"): `needs-triage`, not read by the user. From the reviewers' reports; the filer did not rerun the mutations.
