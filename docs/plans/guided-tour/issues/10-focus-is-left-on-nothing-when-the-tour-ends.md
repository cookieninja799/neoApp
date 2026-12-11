# 10: Focus is left on nothing when the tour ends by Esc or by itself, and after "Back to Earth"

Parent spec: [../spec.md](../spec.md) ("Accessibility floor"). Found in the reviews of guided-tour 02 and 03 (2026-12-08, handoff `docs/agents/handoffs/2026-12-08f-chief-of-staff.md`, to-do 4).

## What to build

What was seen: when the tour ends by Esc, or ends by itself, and after "Back to Earth", keyboard focus is left on nothing (the page body). A keyboard or screen-reader visitor has to tab from the top again.

Wanted, for triage to shape: focus lands on a named control after each of those three endings (for example the control that started the tour), and the rule is the same for all three.

**Blocked by:** guided-tour 02 and 03 landed.

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser to see where focus lands.

**Removes:** Nothing.

**Size:** S.

**Status:** ready-for-agent

- [ ] Tests first, seen failing: after each of the three endings `document.activeElement` is the named control, not `body`.
- [ ] Runtime check with the keyboard only.
- [ ] `./wf check` passes.

## Comments

- 2026-12-11 (triage, for the chief of staff): Still needed: `handleSkip` in `src/components/Scene/TourHud.tsx:649-665` lands focus on "Start the tour again" (or the dim line's More when that button is folded), but Esc (`tourInputListeners.ts:193`), the tour ending by itself and "Back to Earth" (`NeoViewHud.tsx`, `track.ts`) set no focus. Decided without the user: all three endings use the rule Skip already has. Steps: lift that focus landing out of `handleSkip` into one function in `TourHud.tsx`, call it on the tour leaving its running phase by any route and after Back to Earth, only when `document.activeElement` is `body`; write the three `document.activeElement` tests first.

- 2026-12-08 (filed by an agent for the twenty-seventh chief-of-staff session, from handoff 2026-12-08f to-do 4): `needs-triage`, not read by the user. Not run by the filer.
