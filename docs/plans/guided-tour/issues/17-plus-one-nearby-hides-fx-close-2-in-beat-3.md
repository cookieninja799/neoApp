# 17: "+1 nearby" hides fx-close-2 in beat 3 on the close-pass day

Parent spec: [../spec.md](../spec.md) (beat 3). Filed after ticket 04 landed as `e054981`, from the screenshots of reviewer run `std2` (`gt04-std2`, at `dfd26e7`) and the runtime check's two failures, run4 (106 passed, 2 failed, both on the phone's close day: beat 3 and reduced motion). Related: [ticket 14](14-plus-one-nearby-at-1024-by-768.md) (the "+N nearby" group), [ticket 08](08-tap-on-the-far-day-opens-the-wrong-neo.md).

## What to build

What was seen: on the close-pass day, `fx-close-2` (1.8 lunar distances, `space.fixtures.ts:52`, the only NEO just past the Moon's orbit, reached about 2.3 s into beat 3) is folded into ticket 14's "+N nearby" group. Only its dot shows, behind `fx-close-1`'s pill, with no name and no countdown. Ticket 04 says every NEO counts down, so this NEO's arrival has no line of its own. `spec.md:208` allows the fold, so both reviewers judged it within the ticket, and the two failing runtime assertions are the same fact.

Idea, not decided: let beat 3's arrival lines unfold the group, so a NEO the light is about to reach (or has reached) gets its name and countdown while the rest stay folded. Triage decides whether that, or changing the spec line, or relaxing the two runtime assertions, is the fix.

**Blocked by:** None (ticket 04 is on `master`).

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser at a phone size on the close day.

**Removes:** Nothing.

**Size:** S to M.

**Status:** ready-for-agent

- [ ] Triage: choose the fix (unfold in beat 3, spec change, or relax the check) and say so in Comments.
- [ ] Tests first, seen failing: <the new test, once the fix is chosen>.
- [ ] The two failing run4 assertions pass, or the ticket says why they changed.
- [ ] `./wf check` passes.

## Comments

- 2026-12-11 (triage, for the chief of staff): Decided without the user: the ticket 04 line "every NEO counts down" wins over `spec.md:208`'s allowance, so in beat 3 a NEO the light is about to reach or has reached is unfolded from the "+N nearby" group and gets its name and countdown, while the rest stay folded (no new surface; the spec line is amended to say so). Steps: in `src/lib/scene/labelLayout.ts` take a set of NEO ids to keep unfolded; `src/components/Scene/SceneLabels.tsx` passes the ids the ruler's arrival times mark as reached or due within a few seconds in beat 3; tests first on `labelLayout.test.ts` (close day, `fx-close-2` named at 2.3 s); the two failing run4 phone assertions then pass. Size S to M; not parity.

- 2026-12-11 (filed by an agent for the chief of staff, on the user's "yes land it and file the follow ups", 2026-12-11 about 00:50 EST): `needs-triage`, not read by the user. Evidence is reviewer run `std2` at `dfd26e7` as judged by the chief of staff's reading of the coordinator report (`docs/agents/handoffs/briefs-2026-12-11/pc-coord9-report.md`); not rerun by the filer.
