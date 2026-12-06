Fix round for ticket 03 (docs only), from the spec review (agy gemini-4-hydrogen-medium). Your own commit stays; add one more commit on workflow-tooling-03, prefix `Workflow tooling 03: `. Edit only docs/agents/roles/chief-of-staff.md.

Finding: the new "Subagent models" bullet ends with "the coordinator that drives panes on the main PC runs on that model too". No card, the Assignment or an agreed handoff defines such a coordinator (it is a proposal the user has not agreed), so the card would state a rule about a role that does not exist. Cut that clause. Keep the rest of the bullet: the harness refuses an `Agent` call with no `model`, a fork is exempt, name the cheaper model on each call, with its reason in a clause. Do not change code or the hook.

Run `./wf check` (plans and agents steps at least), commit, and end with the done line. Do not push.
