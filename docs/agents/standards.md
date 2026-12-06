# Standards

The written standards a Standards review reads a diff against. This is the list `code-review` asks for in its step "Identify the standards sources": give it these files, and only files that exist.

- `docs/VISION.md`, "Principles": the house rules. Still the skeleton as of 2026-12-06, so it holds no rule yet.

The repo has no contributing guide, style guide or `GLOSSARY.md`. `eslint.config.mjs` (`eslint-config-next/core-web-vitals`), `tsconfig.json` (`strict`) and `components.json` (shadcn/ui: where UI components and the `@/` aliases live) are tooling, not written standards: a reviewer skips what they enforce.

On top of these, the smell baseline in `.agents/skills/code-review/SKILL.md` always applies. A documented standard here overrides the baseline; a baseline smell is always a judgement call. Skip anything tooling already enforces.

## Rules

- **Product text uses American spelling** ("kilometers", "center", "neighborhood"): the user, 2026-12-06 ("american plz"), asked when ticket 08's explanations came back in British forms. It covers every word a person using the app reads. Identifiers, NASA's own quoted words and the docs under `docs/` are not covered.

## Adding a standard

A rule a reviewer has had to state twice belongs here, or better, in a check (`./wf check`, a lint rule): [workflow.md](workflow.md), "Where a lesson goes". Write each rule with its reason and, when it came from the user, the date.
