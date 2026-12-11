# 25: ArrowUp and ArrowDown step between NEOs at a NEO view (prototype C's "Closer" and "Farther"), beside the arrow keys that turn the view

Parent spec: [../spec.md](../spec.md) (beat 4 and free exploration). Filed from [the first-prototype coverage check](../../../research/2026-12-11-prototype-coverage.md), row 11 and "No ticket yet" 2, on the user's 2026-12-11 word that art direction waits until `master` covers the first prototype ([wiki](../../../agents/wiki/art-direction-2026-12-08.md), last section).

## What to build

Prototype C (`git show prototype-scale:src/components/Scene/prototype-scale/VariantC.tsx`, the "Nearest → Farthest" list at about line 631 and the stepper beside it) had a "Closer" and "Farther" stepper that moved between NEOs, and ArrowUp and ArrowDown did the same from the keyboard. `master` has the "Previous NEO" and "Next NEO" buttons and the keys `[` and `]` (`src/components/Scene/NeoViewHud.tsx` about lines 111 to 125; `SceneHud.tsx` about lines 87 to 91). `ArrowUp` and `ArrowDown` do nothing at a NEO view; they step the tour only while it runs (`tourInputListeners.ts` lines 208 to 239).

The collision: [connected-system 20](../../connected-system/issues/20-neo-view-drag-orbits-the-rock.md) (ready-for-agent, being built) makes the arrow keys at a NEO view turn the rock in small steps ("Left and right turn it about the rock, up and down tilt it"), and says to check they do not collide with keys the Scene already uses. It does not know about this ticket.

How they can coexist (the proposal; the user's call, see the question below):

- Connected-system 20 keeps all four arrows for turning the view, as it is written: the keys mirror the drag, so the turn is not pointer-only. It lands first.
- This ticket adds nothing on a bare ArrowUp or ArrowDown. Stepping NEOs stays on the Previous and Next buttons and `[` and `]`, which already do prototype C's "Closer" and "Farther" job. Result: this ticket closes as `wontfix`, with the keys hint (`NEO_VIEW_KEYS_HINT` in `src/lib/scene/copy.view.ts`) saying `[` and `]` step.
- If the user wants arrow-key stepping anyway: `Shift` with ArrowUp and ArrowDown steps (Up goes to the next NEO, Down to the previous, in the nearest-first order), bare arrows turn. This ticket then builds it after connected-system 20, in `NeoViewHud.tsx` and the keys hint, and the key is not bound while a modifier-free arrow is turning the view.

**Blocked by:** connected-system 20 (it owns the arrow keys at a NEO view and `NeoViewLayer.tsx`).

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser to try the keys.

**Removes:** Nothing.

**Size:** S.

**Status:** ready-for-agent (2026-12-11, reopened on the user's answer below; build after connected-system 20 lands)

**Decided (the user, 2026-12-11 about 10:00 EST),** asked whether the arrow keys should turn the view or step NEOs: "no it should be click drag like prototype". Reading (the chief of staff's): turning the view is click-drag as in the prototype, and connected-system 20 does not bind the arrow keys; bare ArrowUp and ArrowDown step NEOs as prototype C did (Up to the next, Down to the previous, nearest-first order). The proposal above and the Shift variant are superseded. The first test bullet reads with bare arrows, not Shift.

Files you own, if it is built: `src/components/Scene/NeoViewHud.tsx` (the key handler only), `src/lib/scene/copy.view.ts` and `copy.view.test.ts` (the keys hint), a new test beside the handler. Not `NeoViewLayer.tsx`.

- [ ] Tests first, seen failing: a key-handler test that at a NEO view Shift plus ArrowDown steps to the previous NEO and Shift plus ArrowUp to the next, that a bare arrow does not step, and that the keys do nothing when focus is in a text field (as `[` and `]` do today). Only if the user says yes.
- [ ] Runtime check: the keys work at a NEO view on both fixture days; the keys hint names them; the tour's own arrow keys still step the tour while it runs.
- [ ] `./wf check` passes.

## Comments

- 2026-12-11 (triage, for the chief of staff): Decided without the user: closed as the ticket's own recommendation. The question does not pass the product-question test: it is a key binding, easy to change later, and it sets no precedent, and connected-system 20 (ready-for-agent) already makes the arrow keys turn the view, which is the existing pattern. Prototype C's "Closer" and "Farther" are covered by Previous NEO, Next NEO, `[` and `]`. If the user later wants arrow stepping, Shift plus ArrowUp or ArrowDown is free; reopen then.

- 2026-12-11 (filed by an agent for the chief of staff, from the coverage research): `needs-info`. The coexistence rule is a product call (keys turn the view, or keys step), so it goes to the user with a recommendation; no code is owed until they answer. Connected-system 20 is not changed by this ticket; if the user says "step", add a line to 20's Comments so its builder leaves Shift plus the arrows free.
