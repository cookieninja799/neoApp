# The Builder sets its ticket's Status on the branch (2026-12-11)

- Until 2026-12-11, in a local flow the Builder left the ticket's `Status:` line, boxes and table row alone, and the chief of staff or Coordinator set them at merge; a routine's builder, or a brief that said so, set them itself.
- 2026-12-11, ticket 25 (`0406426`): `./wf land` refuses a ticket branch whose ticket does not say `done` on the branch (`ticketNotDoneRefusal` in `land-decision.ts`), and plan-check's `done-commit-not-on-trunk` checks the sha a `merged to master as <sha>` Status names.
- 2026-12-11, ticket 26: so every Builder sets `done (<date>, on branch <branch>, not merged)`, ticks the boxes and marks the table row, and the Coordinator records the landing commit. The coordinator's review judged this to follow from ticket 25. The builder brief template's optional "Set the ticket's Status and tick its boxes yourself" line went. The rule now lives in the Builder card, "Hands back".
