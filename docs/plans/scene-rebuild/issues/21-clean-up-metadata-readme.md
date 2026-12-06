# 21: Clean-up, metadata and README

Parent spec: [../spec.md](../spec.md).

## What to build

Page title and description become the app's (not "Create Next App"), with an Open Graph description if cheap. Remove the stale files: `public/next.svg`, `public/vercel.svg`, the empty footer, the unused shadcn `ScrollArea`, `ui/` folder and `components.json` if nothing imports them, and the unused CSS variables and classes. Rewrite the README: what the app is (from `docs/VISION.md`), how to run it with `NASA_API_KEY`, what the Scene shows and what it invents, the tests, the data source with its rate-limit note, the Earth texture's provenance, and two lines that the app is built with an agent workflow and where it lives (`AGENTS.md`, `docs/agents/`). Replace the two old screenshots with the new Scene's. List Horizons and other dates as "not in this version". Describe only the additions that have landed. Finish with a dependency check: no unused dependency, no `any` or `@ts-ignore`, `npm audit` read and not auto-fixed. Build this ticket last, after the additions are judged, so the README and screenshots show what shipped.

Spec sections: Slice 7 (all), Stories 30 to 34, Further Notes (the history note: no rewrite, the user's call).

**Blocked by:** 12.

**Stops at:** None.

**Where:** local. Screenshots need a browser.

**Removes:** the stale files and CSS above, and the README's "Contributing", "Learn More", "Deploying Your Project" boilerplate and the placeholder-globe claim.

**One-way door:** no. The README must not link a host (the app is not deployed) or print a key.

**Builder fit:** broad (many small edits, judgment about the README). Standard row or above; the stale-file removals alone are narrow.

**Size:** M.

**Status:** ready-for-agent

- [ ] Tests first: no unit test fits. Proof of removal: typecheck, lint and build pass with each file gone, and a grep per removed file shows no import. A check that `package.json` has no dependency without an import (script or the builder's listed grep).
- [ ] The page's `<title>` and description are the app's (read from the built HTML).
- [ ] The README names `NASA_API_KEY`, has the two workflow lines, new screenshots, and no claim the app is deployed.
- [ ] `./wf check` passes; the report lists the `npm audit` findings.

## Comments

- Ticket 10 already replaced the page title and description in `src/app/layout.tsx` (from "Create Next App"); check them here (and add Open Graph metadata if cheap) instead of redoing them.

- 2026-12-06 (connected-system overtakes): describe true proportion by default and the compressed view as a named mode (the README's "distances compressed" line changes), and take the screenshots of the new Scene, not the prototype.
