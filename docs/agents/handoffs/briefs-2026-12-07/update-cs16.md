You are the Builder for ticket 16 (branch connected-system-16). Ticket 15 has landed on local `master` (large Earth at the opening, new camera path). Rebase your branch onto local `master` (do not fetch), keeping both tickets' behaviour in any conflict, then stop.

1. After the rebase, take the opening and Today again at 1280x800 and 390x844, on both fixture days, and the phone NEO view: these now show your layout with 15's camera and large Earth for the first time. Open each. Report anything a panel hides or overlaps; fix what is yours.
2. Your fix round left two side effects: on the phone the picker text clips to "View from a N", and the phone HUD measures 223 px against about 211. Fix both if you can without undoing a fix; a clipped label is not acceptable, a few px over budget is, said plainly.
3. Set your spec-table row (docs/plans/connected-system/spec.md) back to what `master` has if your branch changes it.

The README claims only what each PNG shows. `./wf check` must pass after the rebase. Commit on the branch; do not push, merge or land. Stop at your done line, naming the commits and saying which files had conflicts. One shell command per call.
