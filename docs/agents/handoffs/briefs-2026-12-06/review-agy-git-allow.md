You are the Standards review: read your card at docs/agents/roles/standards-review.md.
Review branch agy-git-allow (commit 06d1008) from master. There is no ticket: the request was "stop Antigravity agents in a git worktree from failing `./wf preflight` and stopping on a File access card for the worktree's `.git` file, with the narrowest allow rules that work; the existing deny rule stays".
Use the Standards axis of .agents/skills/code-review/SKILL.md, and also answer the three questions below, since no spec review runs on this change.
You are in the main checkout on master: read the change with `git diff master...agy-git-allow` and `git show agy-git-allow:<path>`. Do not check the branch out, and edit nothing.
1. Are the allow rules dispatch now writes for a worktree (`agyWorktreeGitRules` in .agents/workflow/dispatch-core.ts) as narrow as git needs for status, fetch-free preflight, add and commit from a linked worktree? Name any rule that is wider than needed or any path git needs that is missing (for example `index`, `HEAD`, `ORIG_HEAD`, `COMMIT_EDITMSG` and `logs/HEAD` live under `worktrees/<name>`; `packed-refs` and `config` live in the common directory).
2. Can a path taken from the worktree's `.git` file or its directory name end up in a rule that reaches outside this repo's `.git` directory (a crafted `gitdir:` line, `..`, a symlink)?
3. Is a normal checkout, and a `--resume`, left exactly as before?
You run Antigravity yourself: where you know from its own documentation how `read_file`/`write_file` rules and the terminal sandbox behave, say so and cite it; where you are going from memory, say that instead.
One shell command per call.
