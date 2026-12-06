# Triage Labels

The skills speak in terms of five canonical triage roles. This file maps those roles to the actual label strings used in this repo's issue tracker. Issues are local markdown files, so the label is written as a `Status:` line near the top of each issue (e.g. `Status: ready-for-agent`).

| Label in mattpocock/skills | Label in our tracker | Meaning                                  |
| -------------------------- | -------------------- | ---------------------------------------- |
| `needs-triage`             | `needs-triage`       | Maintainer needs to evaluate this issue  |
| `needs-info`               | `needs-info`         | Waiting on reporter for more information |
| `ready-for-agent`          | `ready-for-agent`    | Fully specified, ready for an AFK agent  |
| `ready-for-human`          | `ready-for-human`    | Requires human implementation            |
| `wontfix`                  | `wontfix`            | Will not be actioned                     |

A built ticket is `done`: the word, then the date and where it landed (`done (2026-01-31, merged to {{TRUNK}} as abc1234)`).

When a skill mentions a role (e.g. "apply the AFK-ready triage label"), use the corresponding label string from this table.
