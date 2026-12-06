# 05: Last good day, labelled

Parent spec: [../spec.md](../spec.md).

## What to build

When NASA's feed fails, returns a malformed body or times out (a few seconds), the module returns the best stored day instead of an error: first the last day the server fetched successfully, then one real day committed in the repo as the floor. The day's `source` says which (`live`, `last-good`, `snapshot`) and its date is the stored day's, never today's. A day with zero NEOs is a valid `live` day and is not replaced. With no stored day and no snapshot it returns a clear failure value the page renders as a plain sentence. The old page shows a calm label ("Showing <date>: NASA's feed is not available right now"; wording is the builder's), also present for assistive technology. Ticket 10 moves the label into the Scene overlay.

Spec sections: Slice 3 (all), Testing Decisions (seam 1, the fallback cases), Assumptions 8 (Next's data cache as the store: unverified; the snapshot floor is why).

**Blocked by:** 03, 04.

**Stops at:** 10 (the label sits on the old page until the overlay exists).

**Where:** local.

**Removes:** The "Error: ..." text the old dashboard shows on a failed fetch.

**One-way door:** no. The committed snapshot must carry no key (same check as ticket 03).

**Builder fit:** broad enough for a Standard row (storage behaviour on Next 16 is unverified and the builder confirms it).

**Size:** M.

**Status:** ready-for-agent

- [ ] Tests first, seen failing: an HTTP error, a thrown fetch, a malformed body and a timeout each return the stored day with `source` and date set to that day's; with nothing stored the snapshot is returned; with no snapshot a failure value, not an exception; a zero-NEO `live` day is not replaced.
- [ ] The committed snapshot is a real, trimmed day with no API key in it.
- [ ] The builder runs the page with the key made invalid and says what showed (screenshot or captured output), and says what was not shown (a fresh instance with an empty cache).
- [ ] `./wf check` passes.

## Comments
