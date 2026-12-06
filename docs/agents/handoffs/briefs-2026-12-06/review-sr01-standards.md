You are the Standards review: read your card at docs/agents/roles/standards-review.md.
Review branch scene-rebuild-01 (commit 12de9d4) from master. Ticket: docs/plans/scene-rebuild/issues/01-upgrade-next-react-eslint-test-runner.md.
Use the Standards axis of .agents/skills/code-review/SKILL.md.
You are in the main checkout on master, not the builder's worktree: read the change with `git diff master...scene-rebuild-01` and `git show scene-rebuild-01:<path>`. Do not check the branch out here, and edit nothing. The branch's working copy is at ~/Projects/neoApp-scene-rebuild-01 if a file must be read in place.
The builder already ran a headless review of its own on this model and fixed what it found; review the branch as it stands, from scratch, and do not rely on that run.
The ticket changes the check itself (`next lint` replaced by `eslint .`, a test step added to `.agents/workflow/config.json`, `.agents/**` ignored in eslint.config.mjs): say whether any check was weakened.
One shell command per call: a hook refuses chained commands.
