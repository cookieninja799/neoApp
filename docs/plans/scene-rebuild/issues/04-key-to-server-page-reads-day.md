# 04: Move the NASA key to the server; the page reads the day

Parent spec: [../spec.md](../spec.md).

## What to build

The page fetches the day on the server through ticket 03's module and passes plain data down. No client component calls NASA. `NEXT_PUBLIC_NASA_API_KEY` becomes the server-only `NASA_API_KEY` (the user decided the rename, 2026-12-06; the key committed at `e5fbd1b` is already rotated). The old `Summary` and `NeoList` keep working, now fed the shared type, so the key leaves the browser while the old UI is still in place. Update the names everywhere the old one appears: `.agents/workflow/config.json` (`preflight.env.required`), the README's setup lines, `docs/agents/environments.md`, and the paragraph in `docs/agents/merge-danger.md` that names `NEXT_PUBLIC_NASA_API_KEY` and `Dash.tsx`. The user's `.env.local` needs the new name: the builder tells the user (it does not edit `.env.local`).

Spec sections: Slice 2 (key, rename, wiring, rate-limit caching), Further Notes ("Workflow files touched by tickets"), `docs/agents/merge-danger.md` ("One-way doors here").

**Blocked by:** 03.

**Stops at:** 05 (a NASA failure still shows an error, until the last good day exists).

**Where:** local. The user changes `.env.local`, and a runtime check needs the real key.

**Removes:** the client fetch and `NEXT_PUBLIC_NASA_API_KEY` read in `Dash.tsx`, and the three separate NEO interfaces (`Dash.tsx`, `NeoList.tsx`, `Summary.tsx`).

**One-way door:** yes. It moves a key between client and server (merge-danger.md). Wait for the user's yes before landing, and say in the report that no host is linked, so `NASA_API_KEY` is set on a host before the first deploy that includes this ticket.

**Builder fit:** broad and risky (a one-way door, several docs). Standard row or above, with a Sonnet-class review as the Assignment says for a door.

**Size:** M.

**Status:** ready-for-agent

- [ ] Tests first: a test that the server module's output, as the page receives it, contains no key; and a check (test or build-output grep) that no `NEXT_PUBLIC_`-prefixed variable named for NASA is referenced anywhere in `src/`, seen failing before the change.
- [ ] After `npm run build`, the client bundle under `.next/static` does not contain the key's value (the builder runs the grep and says so).
- [ ] Caching: repeated page loads within a stretch of time do not each call NASA (a test with a counting fake fetch).
- [ ] The old page renders the same NEOs as before from the shared type; the builder says what they saw.
- [ ] The renamed variable is in the config, README, environments.md and merge-danger.md, and `./wf preflight` names `NASA_API_KEY`.
- [ ] `./wf check` passes.

## Comments
