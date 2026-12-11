# 26: A single "Next arrival: NAME in 13.7 s" line in the light beat (prototype B)

Parent spec: [../spec.md](../spec.md) (beat 3, "Light crosses the rings"). Filed from [the first-prototype coverage check](../../../research/2026-12-11-prototype-coverage.md), row 13 and "No ticket yet" 3, on the user's 2026-12-11 word that art direction waits until `master` covers the first prototype ([wiki](../../../agents/wiki/art-direction-2026-12-08.md), last section).

## What to build

Prototype B (`git show prototype-scale:src/components/Scene/prototype-scale/VariantB.tsx`, line 771) printed one line under its "Light ETA" card: "Next arrival: NAME in 13.7 s", the NEO the light reaches next and how long until it does. The connected-system spec (line 185) listed this line among the good ideas to keep; connected-system 06 built the clock and the per-NEO countdown, and guided-tour 04 built beat 3 with "light reaches it in …" on every NEO, then "light has reached it". No single line names the next NEO to be reached. The substance is there; the one-line summary is not. In `master` the clock line reads "LIGHT TIME 0.5 s · 1x light speed" (`src/lib/scene/copy.ruler.ts`, `clockLine`).

Wanted: while the light runs in beat 3 (and in the ruler it is built on), one short line, in the tour's caption voice, naming the NEO the light reaches next and the seconds left, for example "Next to be reached: 2024 AB, in 13.7 s". It follows the light's rate and the day's NEOs (principle 2), shows nothing when every NEO has been reached or none will be, and never adds a surface while the tour already shows its caption, the clock and the countdowns on a phone (reuse the clock line's place; the phone rule is stay, fold or drop, not shrink). A new pure function in `copy.ruler.ts` or `rulerController.ts` picks the next NEO and its seconds, tested.

If at triage this is judged redundant with the per-NEO countdowns (the HUD verdict says fewer surfaces), close it `wontfix` and say why.

**Blocked by:** None.

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser at both sizes.

**Removes:** Nothing (it reuses the clock line's place; if it needs a new surface, name what it replaces).

**Size:** S.

**Status:** done (2026-12-11, on branch guided-tour-26, not merged)

Files you own: `src/lib/scene/copy.ruler.ts` and `copy.ruler.test.ts`, `src/lib/scene/rulerController.ts` and its test (only the pure "next arrival" pick), `src/components/Scene/RulerHud.tsx` or `TourHud.tsx` (where the clock line is printed).

- [x] Tests first, seen failing: the pure pick returns the nearest NEO not yet reached and its seconds left for a day with several NEOs, returns none when all are reached, and ties break by id.
- [x] Runtime check, far and close day, 1280 by 800 and 390 by 844: the line names the right NEO as the front crosses the rings, counts down, and goes when the last NEO is reached; seen beside prototype B's `full-proto-b-1280_01-t5.png`. Evidence: `runtime-checks/2026-12-11-ticket-26/`.
- [x] `./wf check` passes.

## Comments

- 2026-12-11 (builder): Built. `nextArrival` and `nextArrivalWords` in `rulerController.ts`; the words in `copy.ruler.ts`; printed inside the clock block in `TourCaptions.tsx` (beat 3) and `RulerHud.tsx` (the ruler). [Runtime check](../runtime-checks/2026-12-11-ticket-26/README.md): 119 of 119. The `prototype-scale` ref is not on this Mac or on origin, so prototype B was read from its shot in `docs/research/2026-12-07-prototype-against-build/shots/`.
- 2026-12-11 (builder): The runtime check found that a track stop's `name` was the NEO's id, so the line printed ids. Fixed outside the files this ticket owns: `space.ts` (`NeoSpaceValue.name`), `trackAdapter.ts`, `track.ts` (`name: neo.name ?? neo.id`). The countdown labels' screen-reader note, which reads the same field, now says the name too. `trackAdapter.test.ts`'s exact match gained the `name` field.
- Decided without the user: the line is added under the clock, which stays (it must always name the rate's multiple); on a phone it takes its own row at the clock's size.
- Decided without the user: the words are "Next to be reached: NAME, in 13.7 s" (this ticket's example), with the time written as the NEO's own countdown writes it.
- Decided without the user: no NASA tag or live-region reading on the line; the clock has neither, and the NEO's countdown carries the tag.
- Decided without the user: no line when the ruler is stopped or under reduced motion, since no light is on its way.
- 2026-12-11 (reviews of `b22b2d6`): spec, nothing missing or wrong; one disclosed scope addition (the name fix above), no change asked. Standards, no written-rule violation; three judgement-call smells left as they are:
  - `nextArrival` works out a stop's light seconds the same way `RulerLayer.tsx` does for its countdown; a shared helper would keep them from drifting.
  - `TrackNeoInput.name` is optional with an id fallback; making it required would mean editing the track tests' hand-built inputs.
  - `TrackReadout.tsx` and `NeoViewHud.tsx` still look the name up separately, though `stop.name` now carries it.
- 2026-12-11 (reviews on Claude Opus, no fix round): `DONE spec-review gt26-spec1: 0 blocking findings, 6 non-blocking`; `DONE standards-review gt26-std1: 0 blocking findings, 4 non-blocking`. The `src/lib/scene/track.ts` change is the one connected-system 20's branch may conflict with; the standards review's alternative is `getKnownNeo(id)?.name` at the caller.

- 2026-12-11 (triage, for the chief of staff): Prototype gap (coverage row 13). Decided without the user: build it, in the clock line's place and no new surface (the ticket's own rule), so it is not judged redundant: it is the one line prototype B printed and the connected-system spec kept. Steps as written: a pure pick in `src/lib/scene/copy.ruler.ts` (or `rulerController.ts`) of the nearest not-yet-reached NEO and its seconds left, printed where `RulerHud.tsx:140` prints `clockLine`; tests first.

- 2026-12-11 (filed by an agent for the chief of staff, from the coverage research): `needs-triage`, not read by the user. The research marks it "small, may be dropped".
