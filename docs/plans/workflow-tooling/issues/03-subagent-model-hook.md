# 03: A subagent call with no model is refused, by a hook

Parent spec: [../spec.md](../spec.md).

## What to build

Seen in `docs/agents/wiki/retro-2026-12-06-sixth-cos-session.md` item 3 (candidate 2), 2026-12-06. The standing rule "general-purpose subagents run on the cheaper model, not the session's own" (`docs/agents/wiki/user-working-style.md` line 15) lived on a wiki page and nothing enforced it: two subagents ran on the session's own model, one of them for 34 minutes and about 254k tokens. A `PreToolUse` hook makes the harness enforce it.

How the existing hook is wired (read these, follow them): `.claude/settings.json` has `hooks.PreToolUse` with one entry, matcher `Bash|PowerShell`, running `node ${CLAUDE_PROJECT_DIR}/.agents/workflow/command-shape-hook.mjs` (timeout 10). That script is a thin wrapper over `.agents/workflow/command-shape.ts`, tested in `.agents/workflow/tests/command-shape.test.ts`. Follow that split: the decision in a pure function with a test, the `.mjs` as the stdin and exit-code wrapper. Read `command-shape-hook.mjs` for how it reads the tool input and how it refuses (exit code and stderr message), and `.agents/workflow/manifest.json` and `agent-files-check.ts` in case a new file under `.agents/workflow/` must be listed.

What to build:

1. A hook script and decision function that refuse an `Agent` tool call whose input names no `model`. Forks (`subagent_type: "fork"`) are exempt: a fork always inherits the model and ignores an override. Any other `subagent_type`, or none, with no `model` is refused. A call that names a model (any value) passes; the hook does not choose the model.
2. The refusal message names the fix in plain words, for example: "Name a model: set `model: \"sonnet\"` on this Agent call (general-purpose subagents run on the cheaper model; a fork is exempt)."
3. Wiring: a second `PreToolUse` entry in `.claude/settings.json`, matcher `Agent`, beside the Bash one, same command shape and a timeout of 10.
4. A test for the decision function and the script: no model (refused), `model: "sonnet"` (passes), `subagent_type: "fork"` with no model (passes), a named subagent type with no model (refused), malformed or empty input (passes, as the Bash hook does for input it cannot read; check which way that hook fails and match it), and the message contains "model".
5. One line in `docs/agents/roles/chief-of-staff.md` (staffing, "Side sessions" or "Picking builders") that the harness refuses a subagent call with no model, and that the coordinator that drives panes on the main PC runs on Sonnet.

**If an edit to `.claude/settings.json` is refused, or an approval card appears, do not work around it:** write the hook script and its test, put the exact settings change (the JSON block to add) in this ticket's Comments for the user to apply, and say so in the done line. Do not edit any Claude Code settings file by another route (a script, `sed`, a copy over it).

**Blocked by:** None.

**Stops at:** None.

**Where:** local. The tests run anywhere; seeing the hook refuse a real call needs the settings change applied and a new Claude session, which is the user's and optional.

**Removes:** Nothing.

**Status:** done (2026-12-06, merged to master as abe5533 and 1f27bf5)

- [x] Tests first, seen failing (in `.agents/workflow/tests/`, beside `command-shape.test.ts`): the cases in (4).
- [x] The hook script and decision function exist, following the Bash hook's shape.
- [x] `.claude/settings.json` carries the `Agent` matcher entry, or Comments holds the exact change for the user and the done line says the change is waiting.
- [x] The refusal message names the fix; forks are exempt.
- [x] The card line in (5) is written, following `.agents/skills/writing-for-agents/SKILL.md`.
- [x] `./wf check` passes.

## Comments

- Built: `.agents/workflow/subagent-model.ts` (pure `subagentModel(toolInput)`), `subagent-model-hook.mjs` (wrapper), `tests/subagent-model.test.ts` (8 tests, seen failing first on the missing module). Unreadable input, bad JSON or a thrown error exits 0 with no output, as the Bash hook does. An empty or non-string `model` counts as no model.
- The `.claude/settings.json` edit was accepted (no refusal, no approval card): the `Agent` matcher entry sits beside the Bash one, timeout 10. It takes effect in a new Claude session.
- The card line says "the cheaper model", not "Sonnet": the agent-files check refuses a model name in a card (the Assignment names models). The refusal message itself names `"sonnet"`, as the ticket's example does.
- `.agents/workflow/manifest.json` lists the installed kit's files with hashes; the two new files are not in it (the kit's own copy under `.agents/skills/workflow-setup/kit/` was not touched). Left for whoever updates the kit.
