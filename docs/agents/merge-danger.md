# Evidence and merge danger

What a Builder's report and a Coordinator's RUNS.md entry say about a change before it lands. The three sections are the `pr` skill's template (`.agents/skills/pr/SKILL.md`), which stays as shipped; this page holds what is true of this repo.

## Where the template goes

Ticket branches land on `master` without a pull request, so the user reviews the **run report** instead: the dated `RUNS.md` entry (routine) or a ticket session's final report. Use the same three sections there (Summary, Evidence, Merge danger), kept short, after the run's outcome line. A real pull request uses the full template, and the user merges it.

## Evidence here

Name the test that failed before the change and passes after, with the suite counts. Say plainly what wasn't shown at runtime instead of leaving it out. A session that can run the product ([environments.md](environments.md), "Runtime checks") adds a screenshot or captured output.

## One-way doors here

Treat these as one-way, name them at the top of the report, and wait for the user's yes before landing:

- **A deploy.** The app is not deployed anywhere (the user, 2026-12-06), and the repo holds no deploy config, so a push to `master` deploys nothing. Linking the repo to a host, and the first deploy, are the user's to do. Once the repo is linked, a push to `master` may itself be the deploy: correct this line then.
- **Anything that puts a key in the browser.** A `NEXT_PUBLIC_` variable is compiled into the JavaScript every visitor downloads (today: `NEXT_PUBLIC_NASA_API_KEY`, read in `src/components/Dashboard/Dash.tsx`). Once a build with a key is deployed, the key is public and only rotating it takes that back. Adding a `NEXT_PUBLIC_` variable, or moving a key between server and client, waits for the user.
- **A secret in a commit.** `.env*.local` and `*.env` are ignored; a key committed anywhere else stays in history after a revert. The repo is public on GitHub.
- **History on `master`.** A force push or a rewrite of pushed commits.

This project has no database, no migrations, no stored user data, no API of its own and no published package (`"private": true`), so none of those doors exist today. Add the door when the thing is added (the README's roadmap names a Horizons API integration).

Everything else in a ticket (UI, pure logic behind tests, docs) is normally two-way: `git revert` undoes it.

Add a line here the first time a landed change turns out to be hard to walk back.

## Blast radius

One word for how far a problem would reach, in this project's own terms (a screen, a command, an endpoint, stored data, every user). Add the words that fit as tickets use them.
