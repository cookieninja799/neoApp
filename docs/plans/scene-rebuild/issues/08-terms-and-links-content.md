# 08: Terms and links content, written once

Parent spec: [../spec.md](../spec.md).

## What to build

One small content module holding, for each term (Potentially hazardous, Miss distance, Close approach, NEO, lunar distance), the plain-language explanation and one `https` link to a NASA or JPL page that explains it, plus the NASA JPL link behaviour for a NEO. The Potentially hazardous text says it is NASA's classification of a NEO whose orbit comes close to Earth's and which is above a size threshold, that it describes the orbit over the long term, and that it is not a danger on the day shown. NASA's own definition (CNEOS NEO groups page: Earth MOID of 0.05 au or less and absolute magnitude 22.0 or less) may be quoted. Calm tone; use `GLOSSARY.md`'s words and none of its "Avoid" words. The builder opens each URL and lists in the ticket Comments that it resolves, with the date. Nothing consumes it yet; tickets 09 and 11 do.

Spec sections: Slice 5 ("Terms explained where they appear", "Links out"), Testing Decisions ("Terms and links content"), Principles 4 and 6, Stories 15 to 18.

**Blocked by:** 01.

**Stops at:** 09 (no screen shows the text yet).

**Where:** local. Verifying URLs needs the network.

**Removes:** Nothing.

**One-way door:** no.

**Builder fit:** narrow (one module, one test, a list of terms and URLs to check). Fits a narrow-ticket row, with a person reading the wording.

**Size:** S.

**Status:** done (2026-12-06, on branch scene-rebuild-08, not merged)

- [x] Tests first, seen failing before the module exists: every term shown has a non-empty explanation, every link is an `https` URL, and no explanation contains "dangerous", "threat" or "hazardous" on its own outside "Potentially hazardous".
- [x] The Comments list each URL with the date it was opened and that it resolved.
- [x] `./wf check` passes.

## Comments

- Implemented `src/lib/terms.ts` with `TERMS`, `TERM_LIST`, `getTerm`, and `getNeoJplLink`, tested in `src/lib/terms.test.ts` (7 tests, seen failing before `src/lib/terms.ts` existed).
- Decided without the user: `getNeoJplLink` upgrades `http://` NASA/JPL URLs to `https://`, enforces `nasa.gov` / `*.nasa.gov` hostnames, and returns `null` for missing, malformed, or non-NASA URLs so callers never render broken or unsafe external links.
- Verified URLs opened on 2026-12-06 (all resolved with HTTP/2 200):
  - Potentially hazardous: `https://cneos.jpl.nasa.gov/about/neo_groups.html` (HTTP 200, 2026-12-06)
  - Miss distance: `https://cneos.jpl.nasa.gov/ca/neo_ca_info.html` (HTTP 200, 2026-12-06)
  - Close approach: `https://cneos.jpl.nasa.gov/ca/neo_ca_intro.html` (HTTP 200, 2026-12-06; states "Note that a 'close' passage astronomically can be very far away in human terms: millions or even tens of millions of kilometers.")
  - NEO: `https://cneos.jpl.nasa.gov/about/basics.html` (HTTP 200, 2026-12-06)
  - lunar distance: `https://cneos.jpl.nasa.gov/glossary/LD.html` (HTTP 200, 2026-12-06)
- Decided without the user: (2026-12-06, chief of staff's call) Keep British spelling forms ("kilometres", "centre") in explanations to match `spec.md` and `GLOSSARY.md`.
- Fix round (2026-12-06): updated `Potentially hazardous` to lead with plain language, state "is not a danger on the day shown" without "impact", and explain Earth MOID, au, and absolute magnitude in plain words; updated `NEO` to use "close to Earth's orbit"; removed unsourced "measured from Earth's centre" from `Miss distance`; asserted term URLs in `src/lib/terms.test.ts` through `getNeoJplLink` instead of repeating the hostname rule.
