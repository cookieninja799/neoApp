# 20: `./wf selftest` is red on the main PC on `master` itself

Parent spec: [../spec.md](../spec.md). Found by the Sonnet review of workflow-tooling 19 on 2026-12-08 (see [19](19-pause-a-row-and-same-provider-review.md), Comments) and by its builder.

## What to build

The class: a check that is red on a machine for a reason outside the change under test, so "`./wf selftest` passes" cannot be ticked there and a real regression hides in the noise. On `desktop-2o35kmv` (WSL2 Ubuntu 20.04, git 2.25) `./wf selftest` on `master` has 27 failing test names. Most are in `preflight.test.ts`, which calls `git init -b`, a flag git 2.25 lacks. Others: one test each in `context-size.test.ts` and the `./wf land` ask/deny rules, and a `push.test.ts` case that failed once and not another time. As read by the reviewer and builder of ticket 19, from `./wf baseline -- ./wf selftest`; not looked into further.

Wanted, for triage to shape:

1. The tests that use `git init -b` work on git 2.25 (`git init` then `git symbolic-ref HEAD refs/heads/<name>`, or `git checkout -b`).
2. Each remaining failure is either fixed or marked as a known machine difference with the reason, so `./wf selftest` is green on both machines.
3. The flaky `push.test.ts` case is found or named.

**Blocked by:** None.

**Stops at:** None.

**Where:** local (desktop-2o35kmv). The failures show only there.

**Removes:** Nothing.

**Size:** S to M.

**Status:** needs-triage

- [ ] Triage: the user or the chief of staff decides whether this is worth a ticket against upgrading git on the main PC.
- [ ] Tests first: the `git init -b` calls fail on git 2.25 and pass after the change.
- [ ] `./wf selftest` and `./wf check` pass on the main PC.

## Comments

- 2026-12-08 (filed by a records subagent for the twenty-second chief-of-staff session, from the chief of staff's landing note): `needs-triage`, not read by the user. Nothing was run by the filer.
