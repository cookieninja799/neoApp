# Brief: Researcher, the first prototype beside `master` (the whole experience), 2026-12-07

You are a Researcher on the user's main PC. Your card is `docs/agents/roles/researcher.md`. This brief was written at 20:40 EST on 2026-12-07 by the sixteenth chief-of-staff session.

## Why

The user, 2026-12-07 at about 20:31 EST: "I still think we should use the prototype as a reference. I still was genuinely more impressed with our original prototype than any other iteration that came afterwards and the aim of everything we did after that first prototype is to bring all the things that we did in that first prototype together, and somehow we're still failing". The prototype they mean is the `prototype-scale` branch (confirmed by them). No new product ticket is written until the prototype has been put beside `master`, whole.

## The job

A side-by-side audit of the whole experience: every variant of the prototype against `master`. The result is a list of what the prototype has that `master` lacks, each row with a screenshot pair. Builders and reviewers will be handed these rows and screenshots as their reference, so a row must stand alone: a reader who has seen neither build can tell what to build and what to compare it to.

Read first, and extend, do not repeat:

- `docs/research/2026-12-07-prototype-against-build/findings.md`: an earlier pass on three complaints, against a preview build, not `master`. Its "Not run, and why" section is your starting list. Its runner (`scenarios/capture.cjs`, the `sc-*.json` files) and its browser setup work on this machine: reuse them.
- `docs/agents/wiki/prototype-gap-list-2026-12-06.md` and `docs/agents/wiki/scale-and-wow-factor.md`: what the user said they liked. Check each thing named there against `master` as it is today.
- `docs/agents/wiki/hud-at-the-right-moment-2026-12-07.md`, last section: the user's HUD verdict. Do not design the HUD; note where a row touches it.
- `docs/plans/connected-system/issues/21-second-look-at-what-the-build-lost.md`: its method and its interaction list.

Cover, on both builds, at 1280 by 800 and at 390 by 844:

1. The opening: what is on screen in the first second, after 5 seconds, after 15; how large Earth is; what moves.
2. Each of the prototype's variants (`?variant=a|b|c`), start to end, with every control it offers. Say which parts of which variant `master` has, has differently, or lacks.
3. The pull-back, the Today view, a NEO view, the light run, the close day (`?day=close` on the prototype; say what `master` offers for a close pass).
4. Every input: wheel, drag, click on a body, click in empty space, the keyboard, `Esc`, touch at the phone size.
5. Names and labels in the picture, the readout's wording, and how much of the picture text covers.
6. Motion and feel: camera moves (from where to where, how long, eased or not), what fades, what a visitor would call the "wow" in the prototype, and whether `master` has that moment.

## The output

One file, `docs/research/2026-12-07-prototype-against-build/full-audit.md`, with screenshots under that folder's `shots/` (prefix the new ones `full-`). Sections:

- **Run record**: commits, ports, browser, viewports, what was not run and why.
- **What the prototype has that `master` lacks**: a table. Each row: what it is (one plain sentence); where in the prototype (variant, the file under `src/` that does it); what `master` does there; the screenshot pair (prototype, `master`); which existing ticket covers it (`docs/plans/connected-system/issues/`, with its Status), or "none".
- **What `master` has that the prototype lacks**, the same way, shorter. These are not to be lost.
- **Same in both**: a short list, so nobody re-checks it.
- **The moments**: the three to five moments of the prototype a visitor would remember, each with its screenshot and the row numbers it depends on.
- `Open question (user):` lines only for what passes the product-question test in `docs/agents/workflow.md`. Do not ask again the three questions already in `findings.md`.

Rank the first table by how much of the prototype's impression a row carries, your judgment, said as such.

## The builds

- The prototype: worktree `~/projects/neoApp-prototype-scale` (`prototype-scale` at `5b93cef`). Run it from there on port 3040. Edit nothing in it.
- `master`: `~/projects/neoApp` at `b961ef0`. Run it on port 3041 (`npm run dev -- -p 3041`). Edit nothing in it but your output folder. Check which port answers before trusting a number.
- Not the build: the preview on port 3020 (stale) and the HUD prototype on port 3030. Leave both alone.

## Limits

- Write only under `docs/research/2026-12-07-prototype-against-build/` (the new file, new screenshots, new scenario and text files). Commit those paths on your branch, with the user as author. Do not push: the chief of staff brings the branch to `master`.
- Another agent's pane (`cs17`, `proto-hud`) is in this workspace: touch no pane, worktree or server but your own.
- One command per Bash call where a hook refuses chains. Use `git --no-pager`.
- Stop your browser and both of your dev servers before your done line, and name in the report anything you left running.
- Write a time only after reading it from `date`.

End with the done line (`docs/agents/roles/README.md`): `DONE researcher proto-audit: <the file, and the count of rows>` or `NEEDS researcher proto-audit: <question>`.
