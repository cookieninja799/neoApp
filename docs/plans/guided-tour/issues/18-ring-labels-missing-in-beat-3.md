# 18: Ring labels missing in beat 3

Parent spec: [../spec.md](../spec.md) (beat 3). Filed after ticket 04 landed as `e054981`, from the screenshots of reviewer run `std2` (`gt04-std2`, at `dfd26e7`) and the coordinator's "for the user to look at" item 2 (1 of 3 ring labels shows, and the runtime check accepts at least 1).

## What to build

What was seen, at `dfd26e7`:

- Phone, far day: only "1 lunar distance · Moon" is labeled. The 10 and 100 lunar-distance rings are drawn nearly on top of it and have no label.
- Desktop, close day, at 1.3 s: only "10 lunar distances" shows while the light crosses the Moon's ring. The Moon ring's label is displaced by the jet caption and `fx-close-1`'s pill.

Note for triage: the builder's later commit `e28b1bb` ("ring labels search the whole ring"), and `6358e09` and `a70b681` (`src/lib/scene/ruler.ringLabels.test.ts`), came after `dfd26e7` and may have improved this. The landed code was not looked at again for these two screens. Recheck on `master` first: take the same screenshots (phone far day; desktop close day at 1.3 s) and say in Comments what shows now. If all three labels show where they should, close it. If not, the question is whether one of three is acceptable (run4 accepts at least 1) or the labels need a rule that keeps each ring's name.

**Blocked by:** None (ticket 04 is on `master`).

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser at a phone size and a desktop size.

**Removes:** Nothing.

**Size:** S.

**Status:** needs-triage

- [ ] Triage: recheck both screens on `master` and say what shows.
- [ ] If still wrong, tests first, seen failing: <the new test>.
- [ ] `./wf check` passes.

## Comments

- 2026-12-11 (triage, for the chief of staff): Missing: a look on `master`. The commits the ticket names as possibly later (`e28b1bb`, `6358e09`, `a70b681`) landed with 04 itself (`e054981` and `d87070a` are in its test history), so they are already in the screenshots' code or not; retake the two shots (phone far day; desktop close day at 1.3 s) and say what shows. Close if all three labels show or the rule in the ring-label test already holds.

- 2026-12-11 (filed by an agent for the chief of staff, on the user's "yes land it and file the follow ups", 2026-12-11 about 00:50 EST): `needs-triage`, not read by the user. Evidence is reviewer run `std2` at `dfd26e7`, not rerun by the filer; the later commits above may have changed it.
