# Issue tracker: Local Markdown

Issues and specs for this repo live as markdown files in `docs/plans/`. `./wf check:plans` holds the format below; `./wf plan:next` reads it to pick the next ticket.

## Conventions

- A plan is `docs/plans/<feature-slug>/`: a `spec.md` with the ticket table, and one file per ticket at `issues/<NN>-<slug>.md`. Start from the templates: [spec.md](templates/plan/spec.md), [issues/01-example.md](templates/plan/issues/01-example.md). `./wf check:plans` says what's wrong.
- A `Blocked by:` line names tickets that must land before this one can start (`None`, numbers in this plan, or `<other-plan> NN`).
- A `Stops at:` line names a later ticket that owns the missing piece of a pass through this one. This ticket can still be built, and its own checks can pass. `Stops at: None` means a pass of this ticket can be finished.
- A `**Where:**` line says where the ticket is built (`routine`, `local`, or `local (<machine>)`).
- A `Removes:` line says what the ticket takes off the screen or out of the code, or `Nothing`. A ticket that adds a control, a concept or a module names what it replaces there, so additions do not pile up. The builder deletes what the line names and says so in its report.
- Checkboxes are the acceptance criteria. Each ticket that changes code names its new test.
- Comments and conversation history append to the bottom of the file under a `## Comments` heading.
- A plan the queue builds has a `HANDOFF.md` ([template](templates/plan/HANDOFF.md)) and gets a `RUNS.md`: one dated `## ` entry per run, newest last, with a `Models:` line ([models.md](models.md), "Say which model ran").
- Commit messages start with the ticket's name as its plan writes it: `<Plan> NN: what changed`.

## The open question line

A question for the user, in any ticket including Comments, is one line that starts `Open question (user):` (after optional indentation, a list marker such as `-` or `1.`, and bold), then the question and your recommended answer. For example:

```
- Open question (user): (2026-01-31, from building 01) Should an archived item still show in search? Recommended: no.
```

Ask in the words a person using the product would use, with one worked example, and code names only in a trailing parenthesis.

The ticket goes to `needs-info` (`./wf check:plans` holds that). A note the user can override is still a question: write it this way. When the user answers, the line starts `Answered (user, YYYY-MM-DD):` with the answer, and the ticket returns to `ready-for-agent`.

## When a skill says "publish to the issue tracker"

Create a new file under `docs/plans/<feature-slug>/` (creating the directory if needed), and add its row to the spec's table.

## When a skill says "fetch the relevant ticket"

Read the file at the referenced path. The user will normally pass the path or the issue number directly.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a file with one **child** file per ticket.

- **Map**: `docs/plans/<effort>/map.md` (the Notes / Decisions-so-far / Fog body).
- **Child ticket**: `docs/plans/<effort>/issues/NN-<slug>.md`, numbered from `01`, with the question in the body. A `Type:` line records the ticket type (`research`/`prototype`/`grilling`/`task`); a `Status:` line records `open`/`claimed`/`resolved`.
- **Blocking**: a `Blocked by: NN, NN` line near the top. A ticket is unblocked when every file it lists is `resolved`, or `done` for a build ticket in the map's folder.
- **Frontier**: scan `docs/plans/<effort>/issues/` for files that are open, unblocked, and unclaimed; first by number wins.
- **Claim**: set `Status: claimed` and save before any work.
- **Resolve**: append the answer under an `## Answer` heading, set `Status: resolved`, then append a context pointer (gist + link) to the map's Decisions-so-far in `map.md`.
