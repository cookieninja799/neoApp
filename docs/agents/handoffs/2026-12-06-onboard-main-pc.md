# Onboard the main PC as a machine, 2026-12-06

Written on omarchy by the chief of staff, for the first session on the user's main PC. Omarchy cannot reach that machine, so everything below is done there. The user asked for it on 2026-12-06: "onboard the main pc as a machine an see if we can make use of the extra memory and better cpu".

- **Goal:** the main PC is a machine in the Assignment with a capacity that fits it, passes `./wf preflight` and `./wf check`, and can start builders with `./wf dispatch`. Then say how many agents it can run at once.
- **State:**
  - `master` on GitHub at `efc3cc3` or later holds everything: scene-rebuild tickets 01 to 09 landed. The main PC's old copy is legacy (the user, 2026-12-06): it is kept on a branch `legacy-main-pc` there and not merged.
  - Omarchy (4 CPUs, 7.6 GiB) is the only entry under `machines` in `docs/agents/assignment.json`. It ran at most three Antigravity builders at once and refused reviewers for memory several times ([wiki/agy-sandbox-and-worktrees.md](../wiki/agy-sandbox-and-worktrees.md), "Capacity").
- **To do, on the main PC:**
  1. `./wf preflight`. It names the machine key it looks for (this host's name). Fix what it says FAIL on. Expect: no `.env.local` (the user copies `NASA_API_KEY` from omarchy; never print the value), maybe an old Node (the app is on Next 16; omarchy runs Node 26), `npm ci`.
  2. Read the machine: host name, OS, CPU count, RAM, which harnesses are on the PATH (`claude`, `agy`, `grok`, `cursor`, `codex`), whether Herdr is installed.
  3. Follow [herdr.md](../herdr.md), "Set up, once per machine": install Herdr and each harness's hook, make the `neoApp` workspace. Installing software and signing in to a harness are the user's steps: use the `wizard` skill to walk them through, one step at a time.
  4. Add the machine under `machines` in `docs/agents/assignment.json`, copying omarchy's shape. Capacity: keep `maxLoadPerCpu` 1; set `minAvailableAfterStartGiB` so the user's own work keeps room (omarchy uses 1.5; on a machine with 32 GiB or more, 4 leaves the desktop comfortable). A machine entry is not a new row or a rung change, so it needs no separate yes; a new harness row does ([models.md](../models.md)).
  5. Add a section for it under "Machines" in `docs/agents/environments.md`, like omarchy's: what it is, what it can and cannot run, traps found.
  6. `./wf check`, then one real dispatch to prove the path end to end (a reviewer on a landed commit is enough). Note what failed and how it was fixed in the environments section.
  7. Commit, `./wf push`, and report to the user: how many builders the capacity allows at once, and which harnesses are signed in.
- **Decided, 2026-12-06, the user:** "main pc builds everything". Once onboarded, the main PC is the build machine and omarchy starts no builders ([wiki/main-pc-build-machine.md](../wiki/main-pc-build-machine.md)). The "both build" split below was the option not taken. After onboarding, go on with the queue from ticket 10: [2026-12-06c-chief-of-staff.md](2026-12-06c-chief-of-staff.md).
- **Using the extra capacity** (written before the decision):
  - Herdr is per machine: a chief of staff on omarchy cannot start a pane on the main PC. Each machine that builds runs its own chief-of-staff session, and they meet only on `origin/master` through `./wf land`.
  - Simplest and strongest: once onboarded, the main PC becomes the build machine (the user's rule: heavy CPU or RAM work goes to the strongest machine that is on). Omarchy stops building, or keeps one narrow lane.
  - If both build at once, split by ticket so no two builders share files: omarchy keeps the chain 10, 11, 12; the main PC takes the additions 13 to 18 and 20 in parallel lanes (19 after 13). Read each ticket's "Blocked by" first: an addition that depends on 10 to 12 waits. Write which machine owns which tickets in `docs/plans/QUEUE.md`'s Notes before starting, and pull before every dispatch.
  - Do not stack one model: spread parallel builders over the Assignment's rows ([models.md](../models.md), "Picking a local builder").
- **Rules:** an approval card and a sign-in are the user's. Never `./wf dispatch --force`. Antigravity was signed out on omarchy after a restart on 2026-12-06; expect to sign in on the main PC too.

Interventions: staffing 0 · guidance 0 · product 0 · reserved 0 · counted no

This file is a brief for another machine, not a session's handoff: the third chief-of-staff session of 2026-12-06 counts its interventions in its own handoff.

DONE chief-of-staff 2026-12-06-onboard-main-pc: onboarding steps for the main PC written, nothing done on that machine yet.
