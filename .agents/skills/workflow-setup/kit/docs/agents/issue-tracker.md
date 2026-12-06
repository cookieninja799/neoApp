# Issue tracker: Local Markdown

Issues and specs for this repo live as markdown files in `docs/plans/`. `./wf check:plans` holds the format below; `./wf plan:next` reads it to pick the next ticket.

## Conventions

- One feature (a **plan**) per directory: `docs/plans/<feature-slug>/`
- The spec is `docs/plans/<feature-slug>/spec.md`. It carries a ticket table whose header has a `#` column and a `Status` column, Status last:

  ```
  | # | Ticket | Blocked by | Status |
  |---|---|---|---|
  | 01 | [What the ticket does](issues/01-what-the-ticket-does.md) | - | ready-for-agent |
  ```

- Implementation issues are one file per ticket at `docs/plans/<feature-slug>/issues/<NN>-<slug>.md`, numbered from `01`, never a single combined tickets file. Every ticket has a row in its spec's table, and the row's Status cell is the ticket's status word alone.
- Triage state is a `Status:` line (`**Status:** ready-for-agent`). The status words are in `triage-labels.md`. The status word is the first word, so a done ticket records the date and where it landed after it (`done (2026-01-31, merged to {{TRUNK}} as abc1234)`).
- A `Blocked by:` line names tickets that must land before this one can start (`None`, numbers in this plan, or `<other-plan> NN`).
- A `Stops at:` line names a later ticket that owns the missing piece of a pass through this one. This ticket can still be built, and its own checks can pass. `Stops at: None` means a pass of this ticket can be finished.
- A `**Where:**` line says where the ticket is built: `routine`, `local`, or `local (<machine>)` with a machine from the Assignment's `machines`. A reason follows `. ` or `: ` (`**Where:** local (desktop). The runtime check runs only there.`). `./wf plan:next` picks only `routine` tickets for a routine run and lists the `local` ones it skipped: a skipped ticket is not waiting on anyone.
- A `Removes:` line says what the ticket takes off the screen or out of the code, or `Nothing`. A ticket that adds a control, a concept or a module names what it replaces there, so additions do not pile up. The builder deletes what the line names and says so in its report.
- Checkboxes are the acceptance criteria. Each ticket that changes code names its new test.
- Comments and conversation history append to the bottom of the file under a `## Comments` heading.
- A plan the queue builds has a `HANDOFF.md` ([template](templates/plan/HANDOFF.md)) and gets a `RUNS.md`: one dated `## ` entry per run, newest last, with a `Models:` line ([models.md](models.md), "Say which model ran").
- Commit messages start with the ticket's name as its plan writes it: `<Plan> NN: what changed`.

A ticket file, in outline ([template](templates/plan/issues/01-example.md)):

```
# NN: Title

Parent spec: [../spec.md](../spec.md).

## What to build

**Blocked by:** None.

**Stops at:** None.

**Where:** routine.

**Removes:** Nothing.

**Status:** ready-for-agent

- [ ] Tests first: <the new test, seen failing>.
- [ ] <acceptance criterion>

## Comments
```

## The open question line

A question for the user, in any ticket including Comments, is one line that starts `Open question (user):` (after optional indentation, a list marker such as `-` or `1.`, and bold), then the question and your recommended answer. For example:

```
- Open question (user): (2026-01-31, from building 01) Should an archived item still show in search? Recommended: no.
```

Ask in the words a person using the product would use, with one worked example, and code names only in a trailing parenthesis.

Writing one leaves that ticket at `needs-info`, whichever ticket you are building. A note the user can override is still a question: write it this way. When the user answers, the line starts `Answered (user, YYYY-MM-DD):` with the answer, and the ticket returns to `ready-for-agent`. A ticket the plan check flags stays until that finding is gone; `./wf plan:next` moves on to another ticket.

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
