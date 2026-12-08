# Prototype against the build: the user's three complaints (2026-12-07)

Researcher run for ticket 21 (`docs/plans/connected-system/issues/21-second-look-at-what-the-build-lost.md`), under `research-cs21.md` (the 2026-12-07 brief). Scope: the three complaints of 2026-12-07 at about 19:24 EST, answered first. The rest of ticket 21's table (the full interaction list, `master`, close fixture day) is not in this file; see "Not run".

## Run record

- **Prototype:** `prototype-scale` at `5b93cef`, worktree `../neoApp-prototype-scale`, edited nothing. Run by me on `localhost:3040` with `npm run dev -- -p 3040`, stopped before this write-up (port 3040 confirmed free). Variants by `?variant=a|b|c` on `/`; the switcher at the bottom is the prototype's own throwaway control and is not part of any variant's design. Fixture: the snapshot day (2026-12-08 UTC, 6 NEOs). The prototype's "Invented close day" (`?day=close`) was not run.
- **Build:** worktree `../neoApp-preview-15-16-17` (`preview-15-16-17` at `69dc065`, the chief of staff's merge of 16 at `b7d5d8f` and 17 at `ae04b86`, both before their fix rounds). Its dev server on `localhost:3020` was already running; used as is, not stopped, not edited. Default route `/`, the real day.
- **Not run: `master`.** The brief sets the preview as "the build"; `master` (`d4b0593`) was not run in this pass.
- **Browser:** headless Chromium 1248 from the Playwright cache on this PC, through `playwright-core` (installed globally with clawdbot), software WebGL (SwiftShader). Frame timing is slow; times in the readouts are the apps' own clocks. Runner and every scenario are in `scenarios/` (`capture.cjs` runs a `sc-*.json` file). Screenshots in `shots/`, text dumps of `document.body.innerText` at each step in `text/`, each run's log (with page errors, none seen) in `text/*-log.txt`.
- **Viewports:** 1280 by 800 for everything; 390 by 844 for the build's NEO view and the prototype's rock view only.

## 1. Light on the ruler

> "the light speed thing doesn't show the light actually traveling around to the points of the rings that we have, like the moon's orbit and stuff."

**Prototype, variant B ("Light ruler")**, at 1280 by 800, camera at the overview, no button pressed:

- The pulse runs from load. A left card "LIGHT PULSE FROM EARTH · 1× REAL TIME" shows the front's light time and distance (`text/run-proto-b-open-1280-01-t3.txt`: "1.99 s, 1.6 LD · 597,666 km"; at about 10 s: "9.17 s, 7.1 LD · 2.75M km").
- A bright ring at the front's radius is drawn around Earth. At about 3 s it sits just outside the Moon's orbit (readout 1.6 LD); at about 10 s the readout says 7.1 LD and the ring sits between the 1 LD and 10 LD rings (`shots/run-proto-b-open-1280_01-t3.png`, `..._02-t10.png`).
- Every NEO carries its own "Light ETA" label, counting down as the front approaches: (2016 NV) 16.3 s at about 3 s, and about 9 s at about 10 s (two captures, 8.9 s and 9.1 s; `text/run-proto-b-open-1280-02-t10.txt`).
- The rings are labelled: "1 LD · Moon · 1.28 s", "10 LD · 12.8 s light", "100 LD · 2m 08s light".
- "20× preview" speeds the same pulse up; about four seconds after the press the readout says "1m 44s, 80.8 LD" and the ETAs have moved on (`text/run-proto-b-light-1280-03-pulse-20x-4s.txt`).
- The camera does not move in B.

**Build (preview), default overview**, "Run at light speed" pressed (`run-preview-light-1280`):

- Before the button, the overview has the rings ("1 lunar distance · 1.28 s of light travel", "10 … 13 s", "100 … 2 min 8 s") and labelled NEO markers with distances, but no light-travel countdown on the NEOs.
- The front is drawn as a bright band expanding from Earth (`shots/run-preview-light-1280_02-light-9s.png`: an arc above the Moon's orbit at about 9 s).
- The **camera travels out with the light**: "Distance from Earth to your view" reads 354,307 km at 3 s, 987,109 km at 9 s, 2.2 million km at 21 s. By 21 s the NEO labels are off the frame (`shots/run-preview-light-1280_03-light-21s.png` shows only Earth, the Moon's orbit and the band).
- One arrival label is printed in the run, at 3 s ("light takes 35 s to reach it", 2018 XU3). None at 9 s or 21 s.

**What differs.** The prototype keeps the pulse on the rings from the overview and labels each NEO's arrival; the build moves the viewpoint with the light and, on the run, shows arrival times only for a moment. The build's behaviour is what ticket 06 specifies (see the table), so the difference is a decision, not a missing feature. Which way to go is the user's call (see the open questions at the end).

## 2. Looking around from a rock

> "when you're viewing from a rock's perspective, you can even pan over to see where the Earth actually is without it completely escaping the view and just going back to the outer distance view"

**Prototype, variant C ("From the rock")**, 1280 by 800:

- The default view stands beside the rock with Earth and Moon on the right edge, labelled ("Earth", "Moon"), and the card "STANDING BESIDE (2016 NV)" (`shots/run-proto-c-open-1280_01-t3.png`).
- **Drag** orbits the camera around the rock (OrbitControls, pan off). After a 400 px drag to the right, Earth and Moon are still in frame (`shots/run-proto-c-sweep-1280_s2-after-drag-right-400.png`); after 300 px down they are still in frame at the upper right (`..._s4-after-drag-down-300.png`). The card text stays "Standing beside".
- **Wheel** zooms between minimum 3.2 and maximum 9.5 units from the rock (the `OrbitControls` limits in `VariantC.tsx`). A 2000 wheel-out stays at the rock; the text does not change (`text/run-proto-c-sweep-1280-s5-after-wheel-out-max.txt`).
- **Tap in empty space** changes nothing in the view.
- **Arrow keys** step the NEO (Up "Closer", Down "Farther"); the camera stays on the rock.
- Not swept through the full 360°; three or four orbit poses only.

**Build (preview), NEO view** ("View from a NEO…" menu, the closest NEO):

- The default NEO view shows the rock at the top centre; **Earth and the Moon are not in the frame**. Earth appears only as a list button ("Earth DRAWN" pill at the phone, the Earth sentence folded behind "What is drawn here").
- **Drag** (260 px to the right, the first interaction after the menu) leaves the NEO view: the next frame is the overview with "Distance from Earth to your view: 197 million km" (`run-preview-neo-1280` 02).
- **Wheel in** (400) moves the camera toward Earth: 455,442 km (1.18 LD). **Wheel out** (1200 more) exits to the overview at 197 million km (`run-preview-neo-clean-1280` 01 and 02). So in the build the wheel does exit, as the user says.
- **Tap in empty space** at the NEO view keeps the view (5.5 million km; `run-preview-neo-clean-1280` 03).
- Desktop edge marker: at 1280 there is a partly visible arc at the left edge (about x 14, y 283), under the left column. Not checked closer than the full screenshot.
- Phone, 390 by 844: the NEO view shows the rock above the card, "Back to Earth" at the top right, an "Earth DRAWN" pill at the lower left; Earth is not in frame (`shots/run-phone-preview-neo-390_01-neo-view.png`).

**Ticket 20 as written: would it give the user what they describe?** Mostly yes, with two gaps I could not test because 20 is not built.

- What the prototype showed works for finding Earth: an orbit about the rock brings Earth and Moon into frame within a few hundred pixels of drag, with the rock kept as the focus. Ticket 20 keeps that: yaw is not limited, pitch is limited to ±0.8 rad (about ±46°), and the wheel is clamped about the rock. Earth sits roughly 5.5 million km away, so the wheel clamp does not change where Earth is in the frame.
- Gap 1: the prototype's pitch range was not limited and I only measured three to four poses. Earth's elevation from the rock must be within ±0.8 rad for 20's limit to reach it. Not checked.
- Gap 2: 20 says nothing about Earth being on screen or labelled at a NEO view. In the build Earth is off frame by default (07 says that is "the usual case" and asks for an edge marker), and the marker is hard to see on desktop. Whether the user finds Earth after 20 depends on that marker, not only on the orbit.

## 3. The HUD

> "I do think the HUD is better but I think the HUD should just disappear honestly. It's so distracting … If we have all of these cards here, it's just a dashboard"; the information "needs to show up at the right time".

Facts only, from the screenshots and text dumps. Pixel boxes at 1280 by 800, from the screenshots.

- **Every view in both builds shows its text from the first frame.** I found no fade-in or hide. Prototype A at 1.4 s, B at 1.8 s, C at 1.9 s, and the build at 1.9 s all carry their cards (`text/*-00-load.txt`). Ticket 19 (the hint fade) is not built.
- **The prototype's cards are fewer.** Variant B's overview: title card (16–280 × 16–93), light card (16–303 × 112–575), legend (235–1045 × 659–751), the variant switcher (463–816 × 757–789), top-right button (1117–1263 × 16–54). Variant C's rock view: title card, caption (16–400 × 112–346), stepper (1024–1250 × 112–402), legend (271–1009 × 659–751).
- **The build's overview** has eight surfaces: title card (16–280 × 16–93), distance card (16–271 × 102–348), light card with Run and rate buttons (16–271 × 357–476), Distances control (16–271 × 486–531), legend (16–335 × 632–783), right stack Earth / Moon's orbit / Closest NEO / All of today's NEOs (1072–1263 × 289–466), "View from a NEO…" menu (1072–1224 × 477–511), top-right list button.
- **The build's NEO view** has title card, distance card, Distances control, legend (bottom left), right stack, a bottom card (304–975 × 498–664) with the caption, Miss distance and speed, "What is drawn here", Previous, Next and Back to Earth. The Earth sentence and "What is drawn here" prose sit behind a fold that is closed by default (ticket 18).
- **Moments the text is about something on screen.** In the build's NEO view the caption describes Earth ("From here Earth is 5.5 million km away … about 1/4th as wide as the full Moon"), while Earth is not on screen. In the prototype's rock view the same caption sits beside Earth and Moon icons, and Earth is on screen. In the build's overview the distance card changes from 8.5 million km at 2.5 s to 197 million km at 10 s as the opening pulls out; the card and the picture are about the same thing at the same moment.
- **Covered by the picture:** the build's cards take the left column (about 250 px wide) and the right stack about 190 px. At the NEO view the rock is in the top centre and is clear of every card on desktop (screenshot). On the phone the card covers the lower half of the screen (the shot at 390 by 844).

## Rows for these three complaints

Verdicts are the ticket 21 scale: kept, lost on purpose (with the cited line), lost by accident (not found in any spec; none in these rows). Defects already known for 16 and 17 are not counted as losses (see below).

| Interaction or view | In the prototype | On the build (preview) | Verdict | Evidence |
|---|---|---|---|---|
| Light front and ring labels at the overview | B: pulse from Earth at the overview; each NEO shows "Light ETA" counting down; camera stays | Only while the ruler runs: camera travels out with the front (354 k km at 3 s, 2.2 M km at 21 s); arrival label on one NEO at 3 s | Lost on purpose: `06-light-ruler.md`, "Arrival markers" and "Decided without the user" (arrival labels show only while the ruler runs), and "The ruler runs from the camera's current place outward" | `text/run-proto-b-open-1280-*`, `text/run-preview-light-1280-*`, `shots/run-preview-light-1280_*` |
| Drag at a NEO view | C: orbits the rock; Earth and Moon stay in frame after 400 px | Leaves the NEO view for the overview (197 M km) after 260 px | Lost on purpose: `07-view-from-a-neo.md`, "Exits", lists "a free drag of the camera"; corrected by 20, not built | `text/run-preview-neo-1280-02-*`, `shots/run-proto-c-sweep-1280_s2-*` |
| Wheel at a NEO view | C: zoom between 3.2 and 9.5 units; stays at the rock | Wheel out goes to the overview (197 M km) | Lost on purpose: 07 lists the wheel as an exit; 20 decides how it should behave | `text/run-preview-neo-clean-1280-*` |
| Tap in empty space at a NEO view | C: card text unchanged after the tap | Nothing changes (5.5 M km) | Kept | `text/run-preview-neo-clean-1280-03-*`, `shots/run-proto-c-rock-1280_05-tap-empty.png` |
| Earth on screen at the NEO view by default | C: Earth and Moon at the right edge, labelled | Not on screen; an edge marker for Earth, hard to see on desktop; the direction sentence folded | Lost on purpose: 07 says Earth is off frame in "the usual case" and asks for an edge marker. The prototype chose a different default pose. Visibility of the marker is open (17 and 18 touch it) | `shots/run-proto-c-open-1280_01-t3.png`, `shots/run-preview-neo-1280_01-neo-view.png` |
| Cards on screen from the first frame | A, B, C: text on from load, no fade | On from load, no fade | Kept (both always on; the hint fade is ticket 19, not built) | `text/*-00-load.txt` |
| Number of cards in the overview | B: about four cards plus the switcher; A: track and two cards | Eight surfaces | Kept: nothing from the prototype is dropped; the extra surfaces (for example the right stack, the Distances control, the view menu) are on the build and not in the prototype's variants; which ticket added each was not traced. Searched 16, 18 and 19 for a rule on the desktop card count: 16's "phone rule" covers the phone only, 19 (fade) is not built, and no ticket limits what is always on. The user's 2026-12-07 comment (16's Comments) asks for less always-on; no ticket yet answers it | `shots/run-preview-open-1280_01-t3.png`, `shots/run-proto-b-open-1280_01-t3.png` |
| Cards at the NEO view, phone | C: caption, stepper and legend over the rock | Card covers the lower half; the rock stays above it | Kept: nothing dropped; the phone fit is 16's phone rule (stay, fold or drop) and is open, with the defects listed below | `shots/run-phone-preview-neo-390_01-neo-view.png`, `shots/run-phone-proto-c-390_00-rock.png` |

## Candidate tickets

One line each, for the user to pick from. Nothing is filed or ranked.

- **A. Arrival times at the overview without running** (restores B's "Light ETA" countdown on each NEO). Size S. `RulerLayer.tsx`, `ruler.ts`. Not blocked. Reverses 06's decided line, so it needs the user's yes. From the light-ruler rows above.
- **B. The light run keeps the camera at the overview** (B's pulse, the camera does not travel out). Size M. `RulerLayer.tsx`, the ruler controller. Blocked by 06 and 17 landing. Reverses 06's "the camera's current place outward". From the light-ruler row.
- **C. Earth in frame at the default NEO view** (C's pose: Earth at the right edge). Size S or M. `track.ts`, `computeViewLookAt`. Blocked by 15 and 18 (both own `track.ts`). Reverses 07's "usual case"; needs the user's pick. From the Earth row.
- **D. Earth's edge marker visible on desktop, and its direction stated without the fold.** Size S. `NeoViewLayer.tsx` (17's) and `NeoViewHud.tsx` (16 and 18). Partly covered by 16 and 18; the rest is open. From the Earth row.
- Drag and wheel at a NEO view are covered by **20** (open, `ready-for-agent`, blocked by 17). Not a new candidate.

## Known defects, not counted as losses

From `docs/agents/handoffs/briefs-2026-12-07/pc-coord3-report.md` (19:16 EST):

- 16: the title card and the "View from a NEO" select overlap on the phone; the bottom-left key sits on the NEO card at desktop; "What is drawn here" cannot be closed on either size; the phone HUD at Today is about 4 px over the limit; "Closest NEO" highlighted on a phone when another NEO is named closest; a truncated "Between the Moon's orbit and all of t…" on far-day NEO views.
- 17: craters fail (round 3, at most one countable); fix round 4 sent.
- 15 (not a ticket item): ring labels drawn across Earth on the far day; the coordinator's note says no ticket covers it.
- Also not counted: the round dot "N" at the bottom left in every screenshot is Next.js's dev indicator, not the app.

## Not run, and why

- `master`: not run (brief sets the build as the preview).
- Close fixture day (both builds), and far-day NEO views at 390 by 844: not run in this pass.
- Keyboard, reduced motion, `Esc` and "Back to Earth" on the build: not run in this pass. Arrow keys were run on the prototype only.
- Prototype's pull-back variant A: opening and the wheel on the track were run; its NEO view and its phone size were not.
- The fold "What is drawn here" in the build was not opened.
- A full 360° sweep of the prototype's orbit at the rock was not run.

## Open question (user)

Open question (user): Should a NEO view open with Earth in frame, as the prototype's rock view did (candidate C), or keep 07's default (Earth off frame with an edge marker, the "usual case")?

Open question (user): Should arrival times show at the overview without pressing "Run at light speed" (prototype B; candidate A), reversing ticket 06's decision? And should the light run keep the camera at the overview (candidate B), reversing 06's "camera travels outward"?

Open question (user): For the wheel at a NEO view: pull back and return within a clamp around the rock (ticket 20's decided line, and what the prototype did), do nothing (20's first alternative), or leave the view (what 07 built)?
