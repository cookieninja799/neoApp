# Evidence and merge danger

What a Builder's report and a Coordinator's RUNS.md entry say about a change before it lands, in the `pr` skill's three sections (Summary, Evidence, Merge danger), kept short, after the run's outcome line. A real pull request uses the full template (`.agents/skills/pr/SKILL.md`), and the user merges it.

## Evidence here

Name the test that failed before the change and passes after, with the suite counts. Say plainly what wasn't shown at runtime; a session that can run the product ([environments.md](environments.md), "Runtime checks") adds a screenshot or captured output.

## One-way doors here

Treat these as one-way, name them at the top of the report, and wait for the user's yes before landing:

- **A deploy.** The app is not deployed anywhere (the user, 2026-12-06), and the repo holds no deploy config, so a push to `master` deploys nothing. Linking the repo to a host, and the first deploy, are the user's to do. Once the repo is linked, a push to `master` may itself be the deploy: correct this line then.
- **Anything that puts a key in the browser.** A `NEXT_PUBLIC_` variable is compiled into the JavaScript every visitor downloads. `NASA_API_KEY` is server-only (read in `src/lib/neo/server.ts`). Once a build with a key is deployed, the key is public and only rotating it takes that back. Adding a `NEXT_PUBLIC_` variable, or moving a key between server and client, waits for the user.
- **A secret in a commit.** The repo is public; a key committed outside the ignored `.env*.local` and `*.env` stays in history after a revert.
- **History on `master`.** A force push or a rewrite of pushed commits.

There is no database, migration, stored user data, own API or published package today; add the door when one is added. Everything else (UI, pure logic behind tests, docs) is normally two-way: `git revert` undoes it. Add a line here the first time a landed change turns out hard to walk back.

## Blast radius

One word in this project's terms: a screen, a command, an endpoint, stored data, every user.
