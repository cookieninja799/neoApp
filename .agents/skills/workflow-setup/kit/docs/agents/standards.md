# Standards

The written standards a Standards review reads a diff against. This is the list `code-review` asks for in its step "Identify the standards sources": give it these files, and only files that exist.

{{STANDARDS_SOURCES}}

On top of these, the smell baseline in `.agents/skills/code-review/SKILL.md` always applies. A documented standard here overrides the baseline; a baseline smell is always a judgement call. Skip anything tooling already enforces.

## Adding a standard

A rule a reviewer has had to state twice belongs here, or better, in a check (`./wf check`, a lint rule): [workflow.md](workflow.md), "Where a lesson goes". Write each rule with its reason and, when it came from the user, the date.
