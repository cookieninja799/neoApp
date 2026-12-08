# Models per role

Which harness, model and effort fill each role, in a scheduled routine (context `routine`) or a local chief-of-staff session (context `local`), is in **[the Assignment](assignment.json)**. Each role's first row is its default, and a further row says `when` it applies. `./wf dispatch` reads it through `.agents/workflow/assignment.ts`. Per-machine capacity lives under `machines`. The [role cards](roles/README.md) say what each role does; the Assignment says who does it; this page holds the rules the loader cannot.

**Who fills a role** is that role's row in the Assignment. "Provider" is the company that makes the model (Anthropic, Google, xAI, OpenAI), not the app that runs it. A local row the loader refuses is wrong; the error says why.

**When no builder the order below allows has usage left, the chief of staff asks the user once for that batch.** The Assignment's rows stay as they are.

## The starting Assignment

`workflow-setup` carried over the starting Assignment from the repo this workflow was proven in; the user confirms or trims rows for the harnesses installed on this machine. With one provider, reviews run on a different model of that provider than the builder. Add a second provider as soon as there is one: a review on another provider catches what the builder's family misses, and spreading builders across subscriptions saves usage on each.

To add a harness: pass the onboarding checklist in [wiki/trust-ladder.md](wiki/trust-ladder.md), add its rows at `trial`, and record the user's yes there.

## Picking a local builder

The chief of staff picks the first row in this order that has usage left, without asking the user:

1. The default `builder` row.
2. A row marked `chiefMayPick`.
3. A `supervised` row, narrow tickets only (ones that name exact files and steps).

A row marked `userPick` is only the user's pick. In parallel work, don't stack one model: one builder up on a row means the next builder goes to another row when there is one. Narrow tickets go to the cheaper row; broad or risky tickets (a one-way door, a migration) go to the strongest. A builder already running is not swapped for this.

Run `./wf balance` before staffing a batch; a `balance` refusal is followed, not forced, unless the ticket needs the heavier row (a one-way door), and that reason goes in `--balance-ok`.

A fix commit is reviewed: when a fix round commits code after a build's reviews, that commit gets one more review before landing, on a different model than the builder. A fix that changes only docs or comments is exempt.

A chief of staff's own general-purpose subagents default to the cheaper model of its harness; another model needs a reason from the subagent's purpose. This covers a fork too, which runs on the chief of staff's own model with its whole context: the retro and handoff go to a cheap subagent with pointers, or the chief of staff writes them itself.

## Pausing a row

When the user pauses a provider or a model, its rows get `pausedUntil` (a date, `YYYY-MM-DD`). The rows stay in place.

- **The date.** It is a calendar date read in the machine's local time zone. The row is paused through the end of the day before it and runs again on the date itself: `"pausedUntil": "2026-12-13"` means paused to the end of 2026-12-12. The loader refuses a value that is not a real date.
- **Dispatch.** `./wf dispatch` skips a paused row when it picks a role's default and takes the next row that is not paused, in order. A paused row named with `--row` or `--model` is refused with its date (exit 2, nothing made). The row listing in a refusal and in `./wf dispatch --help` marks a paused row `(paused until <date>)`. `--dry-run` shows the row dispatch would pick and starts nothing.
- **Balance.** `./wf balance` and dispatch's balance check never suggest a paused row, and the next-start line tests the first row that is not paused. A pane started before the pause still counts toward its provider's load.
- **The builder during a pause.** The default builder becomes the next row in order that is not paused, which can be a `chiefMayPick` row rather than the strongest one. To build on a `userPick` row, the chief of staff names it with `--model`. The rows are not reordered for a pause.
- **Out of usage** is still the words "out of usage" in a row's `when` text, not a field. Dispatch and balance treat it like a pause for the rule below and for alternatives.
- **A review from the builder's own provider.** A review row may list its own provider in `reviews` only with `"sameProviderWhenOthersPaused": true`; the loader refuses it otherwise. Dispatch checks it when `--builder-provider` names the row's own provider: the review is refused unless the row carries the marker and every row of that review role from another provider is paused or out of usage. When it is allowed, dispatch prints `dispatch: same-provider review: <model> reviews a build from its own provider (<provider>) because ...`, naming the paused rows with their date and the rows out of usage, and puts the same in `sameProviderReview` in its JSON for the handoff to log. Balance never suggests a same-provider review.
- **Ending a pause.** Nothing has to change on the date. Remove `pausedUntil` from the rows afterwards, and the marker once no pause needs it.

## Swapping a model (the swap checklist)

Trials and the user's yes before a swap follow [workflow.md](workflow.md), "Decided".

1. Edit the role's row in [assignment.json](assignment.json). Nothing else in the repo names the model for that role: `./wf check:agents` fails when a role card names a model. A local review row's `reviews` list, and `userPick: true` or `chiefMayPick: true` on a local builder row whose provider matches the chief of staff's, move with the model: the loader refuses a row that fails its provider checks, and `./wf check` runs the loader.
2. For a routine's Coordinator only: update the routine's own settings too, then read them back and compare ([wiki/carried-over-lessons.md](wiki/carried-over-lessons.md), "Cloud and scheduled routines").
3. The next run's RUNS.md "Models:" line ("Say which model ran", below) shows any mismatch between the Assignment and what ran.

## How to set the model

The slug comes from the Assignment row. These are the traps in the harnesses that row can name.

- **Spawning a subagent** (the harness has an agent tool): pass the model on the call. Without it the subagent inherits the caller's model.
- **No agent tool** (a builder that is itself a subagent cannot spawn subagents): run each reviewer as its own headless process, both in parallel, and read their output. Reviewers are read-only: say so in the prompt.
- **Parallel headless reviews:** wait on explicit PIDs (`wait $p1 $p2`), never `pgrep -f` (a shell wrapper self-matches its own pattern after the children exit).
- **Claude Code** headless: `claude -p --model <slug> "<prompt>"`. In a pane, start it with `--model`; never `/model` inside the pane, which changes the user's default.
- **Antigravity (`agy`)** headless reviewer: `agy --model <slug> --settings .agents/agy-reviewer-settings.json --output-format json -p "<prompt>"`, answer in `.response`. Put `-p "<prompt>"` last. An `agy` row's effort is its slug's suffix.
- **Grok Build (`grok`)** headless reviewer: `grok -p -m <slug> --reasoning-effort <effort> --permission-mode plan --output-format json "<prompt>"`, answer in `.text`. End the prompt with: "Output the full review and DONE line in your final text response; do not call CreatePlan." Paste the brief and the diff into the prompt rather than pointing at them. A review in a visible pane is started without `--permission-mode plan`, which there stops on an approve card.
- A harness not listed here: write down its flags and traps in this section the first time it fills a role.
- `code-review` itself is unchanged. It writes the two reviewer prompts; the Assignment picks the model each one runs on.

## Say which model ran

The Assignment is only a plan until a run shows it was followed. So:

- The builder's report names the model each reviewer ran on and how it was set (the agent call's model, or the `--model` flag of the headless command). If a model could not be set, or a reviewer fell back to another one, it says that instead, with the error.
- The coordinator copies this into the run's RUNS.md entry as one line, with its own model and the builder's, for example: "Models: coordinator <model>, builder <model>, standards review <model>, spec review <model> (headless, `--model`)."
- Never write a model down from the Assignment alone. Write what the run used.

## A review that refuses

A "reviewed, land it" claim has to be checkable later, so a refusal and anything that overrides it leave their findings in the repo:

- **The refusal.** Whoever started the reviewer (builder or coordinator) pastes its findings list verbatim (model and axis on the first line, then each finding as the reviewer wrote it) under the ticket's `## Comments`. A one-line summary is not the record.
- **An audit** (another model reading the diff and the refusal) may clear a finding only by answering it. Its verdict goes under the refusal, verbatim: each refused finding, and for each, why it doesn't hold. The coordinator's RUNS.md entry says the landing was on an audit, names the auditor's model, and points at that comment.
- **A broken written rule goes to the user.** An audit can't clear a finding that cites a written rule the work breaks ([standards.md](standards.md), `GLOSSARY.md`, [issue-tracker.md](issue-tracker.md)), and can't land work it sees breaking one. Leave the ticket off `master` and write the finding as an `Open question (user):` line with your recommended fix.

## If a cheaper reviewer isn't good enough

A review that misses a spec finding or a clear bug weakens the standing permission to land, which relies on the review. If a landed ticket turns out to have a problem its review should have caught, record the escape in [wiki/trust-ladder.md](wiki/trust-ladder.md), move that row up a model in the Assignment (the swap checklist) and say so in the plan's RUNS.md.
