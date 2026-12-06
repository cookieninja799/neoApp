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

**Status:** ready-for-agent

- [ ] Tests first, seen failing before the module exists: every term shown has a non-empty explanation, every link is an `https` URL, and no explanation contains "dangerous", "threat" or "hazardous" on its own outside "Potentially hazardous".
- [ ] The Comments list each URL with the date it was opened and that it resolved.
- [ ] `./wf check` passes.

## Comments
