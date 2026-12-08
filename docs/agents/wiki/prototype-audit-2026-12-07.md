# The first prototype beside `master`: the full audit and its check (2026-12-07)

Why it was run: on 2026-12-07 at about 20:31 EST the user said the first prototype is still the reference ([prototype-gap-list-2026-12-06](prototype-gap-list-2026-12-06.md), last section). The fifteenth session's handoff made a whole-experience audit the first to-do before any new product ticket.

## The audit

- On 2026-12-07, between 20:37 and 20:48 EST, a researcher on the `agy` Hydrogen medium row (rung `trial`) on the main PC compared `prototype-scale` at `5b93cef` with `master` at `7bc5a46`, at 1280 by 800 and 390 by 844. Its file: `docs/research/2026-12-07-prototype-against-build/full-audit.md` (on `master` at `31df606`), with screenshots under `shots/full-*`. Brief: `docs/agents/handoffs/briefs-2026-12-07/research-proto-vs-master.md`.
- It lists 11 things the prototype has that `master` lacks, 4 that `master` has and the prototype lacks, and three moments, one per variant: the 12-second pull-back (A), light sweeping the rings with a still camera and live countdowns (B), standing beside a cratered rock with Earth and the Moon in the sky (C).
- As it reports: 5 of the 11 rows have no ticket; rows 2, 4 and 8 would reverse a decision in tickets 06, 07 and 15.

## The check

Because the row is at `trial`, a second reader (a Sonnet subagent of the sixteenth chief-of-staff session) checked every row against the screenshots, the text dumps and the code. Its file: `docs/research/2026-12-07-prototype-against-build/full-audit-check.md`. As it reported at about 20:53 EST, of 26 lines: 6 hold, 16 hold in part, 2 are wrong, 1 is not shown.

- **Wrong, table 1 row 7 (uncluttered markers):** the overlap is the other way round. In variant A's overview a NEO pill sits on the Earth label; `master`'s Earth label sits below its pill.
- **Wrong, table 2 row 4 (the Moon's label drawn twice):** not a defect. `SceneLabels.tsx` renders a visible span and a screen-reader copy, and the text dump picked up both. The chief of staff had relayed this to the user as a defect at about 20:50 EST and corrected it afterwards.
- **Not shown, "Same in both", the opening Earth at 80 to 85%:** no `master` opening frame was captured; ticket 15 puts the prototype at about 94% by arithmetic.
- **In part:** row 1's ticket 19 cell understates 19 (it also hides the ruler and distance controls), and its 3-to-4 against 8 surface count is not like for like. Row 5's cited drag shot shows no Earth, where the earlier `findings.md` 400 px shot does. Row 11's card is in `SceneLoader.tsx`. Rows 2 and 3 rest on single software-rendered frames.
- **Missed by the audit:** variant B's log-spaced chart with Earth as a lit globe; the rock's size and framing at the NEO view; `master`'s caption clipped in the fold-open view; variant A's overview framing; variant C hiding Earth and the Moon on the phone.

## How it was used

- A brief that hands a builder or reviewer a row of the audit hands it the matching line of the check too. The three moments and their screenshots stood after the check; rows 7 and table 2 row 4 are not used.
- On 2026-12-07 at about 20:51 EST the spec review of connected-system 17 was briefed with the prototype's rock and pulse screenshots as its reference (`docs/agents/handoffs/briefs-2026-12-07/review-cs17-spec.md`), the first review briefed this way.
- No tickets had been written from it when this page was written (20:55 EST). The HUD part has a separate read: a subagent's proposal of three new tickets (hide the name pills until hover or focus; the captioned variant's one dim line of controls; a summoned panel) with 19 folded into the second, reported in the sixteenth session and not checked ([hud-at-the-right-moment-2026-12-07](hud-at-the-right-moment-2026-12-07.md)).

## Trial row note

The researcher finished in about 11 minutes and its file was well formed, but 2 of 15 table rows were wrong and most held only in part. For the [trust ladder](trust-ladder.md): one run, used only after a full second read.
