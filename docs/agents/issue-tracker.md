# Issue tracker: Local Markdown

Issues and specs for this repo live as markdown files in `docs/plans/`. `./wf check:plans` holds their format and says what's wrong; `./wf plan:next` reads it to pick the next ticket.

## Reading a ticket

- `Blocked by:` names tickets that must land before this one starts (`None`, numbers in this plan, or `<other-plan> NN`). `Stops at:` names a later ticket that owns the missing piece of a pass through this one; this one can still be built and pass its checks.
- `Removes:` says what the ticket takes off the screen or out of the code; a ticket that adds a control, concept or module names what it replaces, and the builder deletes it and says so.
- Checkboxes are the acceptance criteria. Each ticket that changes code names its new test.
- Notes and conversation append under the file's `## Comments` heading.
- Commit messages start with the ticket's name as its plan writes it: `<Plan> NN: what changed`. `./wf land` finds a branch's tickets by that prefix and by the branch name `<plan>-NN`.

## The open question line

A question for the user, in any ticket including Comments, is one line that starts `Open question (user):` (after optional indentation, a list marker such as `-` or `1.`, and bold), then the question and your recommended answer. For example:

```
- Open question (user): (2026-01-31, from building 01) Should an archived item still show in search? Recommended: no.
```

Ask in the product user's words, with one worked example, code names only in a trailing parenthesis. A note the user can override is still a question. The ticket goes to `needs-info`; when the user answers, the line starts `Answered (user, YYYY-MM-DD):` and the ticket returns to `ready-for-agent`.

## Writing a plan

- A plan is `docs/plans/<feature-slug>/`: a `spec.md` with the ticket table, and one file per ticket at `issues/<NN>-<slug>.md`. Start from the templates: [spec.md](templates/plan/spec.md), [issues/01-example.md](templates/plan/issues/01-example.md).
- A plan the queue builds has a `HANDOFF.md` ([template](templates/plan/HANDOFF.md)) and gets a `RUNS.md`: one dated `## ` entry per run, newest last, with a `Models:` line ([models.md](models.md), "Say which model ran").
- When a skill says "publish to the issue tracker": create the file under `docs/plans/<feature-slug>/` and add its row to the spec's table. "Fetch the relevant ticket": read the file at the path the user gives.

## Wayfinding operations

Used by `/wayfinder`. The **map** is `docs/plans/<effort>/map.md` (Notes / Decisions-so-far / Fog), with one **child** ticket per question at `docs/plans/<effort>/issues/NN-<slug>.md`, numbered from `01`.

- A child has a `Type:` line (`research`/`prototype`/`grilling`/`task`) and a `Status:` line (`open`/`claimed`/`resolved`).
- **Blocking**: a `Blocked by: NN, NN` line near the top; unblocked when every listed file is `resolved`, or `done` for a build ticket in the map's folder.
- **Frontier**: the open, unblocked, unclaimed files; first by number wins.
- **Claim**: set `Status: claimed` and save before any work.
- **Resolve**: append the answer under `## Answer`, set `Status: resolved`, then append a context pointer (gist + link) to the map's Decisions-so-far.
