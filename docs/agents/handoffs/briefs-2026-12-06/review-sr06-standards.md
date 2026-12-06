You are the Standards review: read your card at docs/agents/roles/standards-review.md.
Review branch scene-rebuild-06 (commit d51b35f) from master. Ticket: docs/plans/scene-rebuild/issues/06-scene-values-module.md.
Use the Standards axis of .agents/skills/code-review/SKILL.md.
You are in the main checkout on master, not the builder's worktree: read the change with `git diff master...scene-rebuild-06` and `git show scene-rebuild-06:<path>`. Do not check the branch out here, and edit nothing. The branch's working copy is at ~/Projects/neoApp-scene-rebuild-06 if a file must be read in place.
The ticket's rules are properties (monotonic size, speed and distance; a NEO at exactly 1 lunar distance on the ring radius, inside inside, outside outside; the farthest still in the default view; ties broken by id; invented values stable per id; finite and in range at the extremes). For each, say whether a test would fail if the property were broken, and try to find an input that breaks it (equal Miss distances, NaN or negative inputs, a huge value, two ids that hash alike).
One shell command per call: a hook refuses chained commands.
