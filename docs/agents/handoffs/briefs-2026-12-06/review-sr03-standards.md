You are the Standards review: read your card at docs/agents/roles/standards-review.md.
Review branch scene-rebuild-03 (commit 9a8b7d1) from master. Ticket: docs/plans/scene-rebuild/issues/03-server-neo-day-module.md.
Use the Standards axis of .agents/skills/code-review/SKILL.md.
You are in the main checkout on master, not the builder's worktree: read the change with `git diff master...scene-rebuild-03` and `git show scene-rebuild-03:<path>`. Do not check the branch out here, and edit nothing. The branch's working copy is at ~/Projects/neoApp-scene-rebuild-03 if a file must be read in place.
The fixture is said to be a trimmed real NeoWs response with `links` removed: check it holds no API key or key-bearing URL, and say whether the tests would pass against an invented fixture as easily as a real one. Ticket 14 depends on the field shapes recorded in the ticket's Comments (`epoch_date_close_approach`, `close_approach_date_full`): check the code and fixture agree with what the Comments say. Never print the contents of `.env.local`.
One shell command per call: a hook refuses chained commands.
