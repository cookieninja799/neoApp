You are the Standards review: read your card at docs/agents/roles/standards-review.md.
Review branch scene-rebuild-02 (commit 682939c) from master. Ticket: docs/plans/scene-rebuild/issues/02-dependency-clean-up.md.
Use the Standards axis of .agents/skills/code-review/SKILL.md.
You are in the main checkout on master, not the builder's worktree: read the change with `git diff master...scene-rebuild-02` and `git show scene-rebuild-02:<path>`. Do not check the branch out here, and edit nothing. The branch's working copy is at ~/Projects/neoApp-scene-rebuild-02 if a file must be read in place.
The ticket removes dependencies: check each removed package against the branch's `src/`, the config files and `components.json` yourself, and check the lockfile diff holds nothing but those removals and the rename.
One shell command per call: a hook refuses chained commands.
