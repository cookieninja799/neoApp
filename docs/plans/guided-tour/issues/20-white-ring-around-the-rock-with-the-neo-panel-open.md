# 20: A thick white ring around the rock when the NEO panel is open at a NEO view

Parent spec: [../spec.md](../spec.md) ("Free exploration", the view from a NEO). Filed after ticket 05 landed as `2a49504`, from spec review `gt05-spec2` (Sonnet, on `09a8460`), other finding 3.

## What to build

What was seen, 1280 by 800, far day, beat 4 with the NEO panel open: a thick, soft white ring around the whole rock, reading as a rendering bug.

Evidence: [`runtime-checks/2026-12-10-ticket-05/shots/run4/far-desktop-beat4-panel.png`](../runtime-checks/2026-12-10-ticket-05/shots/run4/far-desktop-beat4-panel.png) (also red1 and run3).

The reviewer's reading, from code: `NeoObject.tsx:245-257` draws the selection ring, and the NEO view hides only the gold halo, before and after 05. It did not reproduce on `master` before 05 (where the rock was a third of the frame). Not confirmed which of the two is the cause.

**Blocked by:** None.

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser.

**Removes:** The selection ring at a NEO view, if that is the cause.

**Size:** S.

**Status:** ready-for-agent

- [ ] Tests first, seen failing: <the new test>.
- [ ] Runtime check: the same shot with no ring around the rock.
- [ ] `./wf check` passes.

## Comments

- 2026-12-11 (triage, for the chief of staff): Decided without the user: no selection or hover ring is drawn around the NEO the camera is viewing from (a ring around a rock the visitor is beside means nothing). Steps: first confirm the cause by disabling the `selectionRef` sprite at a NEO view (`src/components/Scene/NeoObject.tsx:245-257`, `RockyNeo.tsx` knows `isTarget`) and looking at `runtime-checks/2026-12-10-ticket-05/shots/run4/far-desktop-beat4-panel.png`'s case; if the ring goes, hide it for the view target and add a test; if not, say what draws it in Comments and re-triage. Size S; not parity.

- 2026-12-11 (filed by an agent for the chief of staff, on the user's "let gt5 land"): `needs-triage`, not read by the user. The filer looked at the run4 shot; the cause is the reviewer's reading of the code, not confirmed.
