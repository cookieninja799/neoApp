Status: ready-for-agent

# The app opens as a guided tour

Written 2026-12-07 by a researcher for the chief of staff, with no conversation with the user. The sources stand in for one: the user's words and their yes to three reversals (`docs/agents/wiki/guided-tour-2026-12-07.md`), the user's answers of 21:06 and 21:10 EST the same evening as relayed by the chief of staff, `docs/VISION.md`, `GLOSSARY.md`, the prototype audit and its second reader's check (`docs/research/2026-12-07-prototype-against-build/full-audit.md`, `full-audit-check.md`, summary `docs/agents/wiki/prototype-audit-2026-12-07.md`), the earlier three-complaint run (`findings.md` in the same folder), the user's HUD verdict (`docs/agents/wiki/hud-at-the-right-moment-2026-12-07.md`), the gap list and scale pages (`prototype-gap-list-2026-12-06.md`, `scale-and-wow-factor.md`), the connected-system spec and its tickets 06, 07, 13 to 21, scene-rebuild tickets 18 and 19, the sixteenth chief of staff's handoff (`docs/agents/handoffs/2026-12-07d-chief-of-staff.md`), and the first prototype on branch `prototype-scale` at `5b93cef`. The code read is `master` at `e568492`.

`ready-for-agent` since 2026-12-07, about 21:18 EST. It was `needs-info` for three `Open question (user):` lines. Shown each with the spec's meanwhile assumption, and the chief of staff's two recommendations on the ten-seconds tension (see "Where it goes against the Vision"), the user answered, whole: "assumptions are fine, go with your recs". So each assumption is now the user's decision (the old lines are kept, marked superseded, under "Open questions for the user"), and two things were added: the sizes of the day's NEOs in beat 1, and a first step the tour takes by itself. Lines changed for that answer say "[user, 21:18]".

Every decision carries one marker:

- **[user]**: rests on the user's quoted words.
- **[reading]**: rests on the chief of staff's reading in the guided-tour wiki page or the HUD page, not on a quote. The user may read it otherwise.
- **[chief of staff]**: decided by the chief of staff where the user left it to them.
- **[decided here]**: decided by this spec without the user, under the product-question test in `docs/agents/workflow.md`; listed again under "Decided without the user".
- **[assumed]**: the spec's stand-in for an open question. Since 21:18 on 2026-12-07 none is left: each became **[user, 21:18]**.
- **[user, 21:18]**: rests on the user's "assumptions are fine, go with your recs" (2026-12-07, about 21:18 EST).

Domain terms are `GLOSSARY.md`'s. "Guided tour", "beat" and "free exploration" are new and listed for `domain-modeling` at the end. The glossary lists "Tour" under **Track**'s _Avoid_: the guided tour is not the Track. The tour moves the camera along the Track and off it; it is the order in which the page shows and teaches things.

## Tickets

Cut 2026-12-07 by a researcher for the chief of staff, after the user's 21:18 answer, following "Order and dependencies" with one change: the tour's frame and beat 1 come first, alone, so the user has something to look at before any beat needs new scene work. Waves, lanes and file ownership: [split.md](split.md). What this plan overtakes in other plans, for the chief of staff to mark: [overtakes.md](overtakes.md). Every ticket is built on the main PC (`local (desktop-2o35kmv)`): each needs a browser and a person's eye beside the prototype's screenshots.

| # | Ticket | Blocked by | Status |
|---|---|---|---|
| 01 | [The tour's frame and beat 1: what are NEOs?](issues/01-tour-frame-and-beat-1.md) | - | done (2026-12-08, landed on `master` as `b8743ff`) |
| 02 | [Beat 2: the 12-second pull-back, with words beside what they name](issues/02-beat-2-pull-back-and-captions.md) | 01 | done (2026-12-09, landed on `master` as `e68d2f8`; follow-up ticket 16) |
| 03 | [Free exploration as the HUD verdict asks: hidden names, one dim line, summoned numbers](issues/03-free-exploration-hud.md) | 01 | done (2026-12-09, landed on `master` as `c941f2a`; the last standards re-review had one blocking finding, landed over it on the user's word, follow-up ticket 15) |
| 04 | [Beat 3: light crosses the rings while the camera holds still](issues/04-beat-3-light-crosses-the-rings.md) | 01, 02, 03, connected-system 17 | done (2026-12-11, landed on `master` as `e054981`; follow-ups 17 and 18) |
| 05 | [Beat 4: beside the closest rock, with Earth and the Moon in its sky](issues/05-beat-4-beside-a-rock.md) | 01, 03, connected-system 17 | done (2026-12-11, landed on `master` as `2a49504`; follow-ups 19 to 23) |
| 06 | [Ticket 01's small leftovers: silent beats, a flight Next cannot land, nits and cut-off labels](issues/06-ticket-01-leftovers.md) | - | needs-triage |
| 07 | [The tour's text types itself, so each step says what is going on](issues/07-typing-animation-for-the-tours-text.md) | 02, 04, 05 | needs-triage |
| 08 | [On the far day a tap can open the wrong NEO, and a phone cannot reach a covered one](issues/08-tap-on-the-far-day-opens-the-wrong-neo.md) | 03 | ready-for-agent |
| 09 | [Far day, compressed, 1280 px: the closest NEO is below the frame at "All of today's NEOs"](issues/09-closest-neo-below-the-frame-on-the-far-day.md) | 02, 03 | needs-triage |
| 10 | [Focus is left on nothing when the tour ends, and after "Back to Earth"](issues/10-focus-is-left-on-nothing-when-the-tour-ends.md) | 02, 03 | ready-for-agent |
| 11 | [Captions that start on the bottom edge, switch place on a drag, or sit over a marker](issues/11-caption-places-that-jump-or-start-wrong.md) | 02 | needs-triage |
| 12 | [On a phone the distance line counts kilometers in the first second under "Distances compressed"](issues/12-phone-distance-line-counts-km-under-compressed.md) | 02 | needs-triage |
| 13 | [The canvas publishes its camera pose to the Scene store](issues/13-canvas-publishes-its-camera-pose-to-the-scene-store.md) | 02 | ready-for-agent |
| 14 | ["+1 nearby" at 1024 by 768](issues/14-plus-one-nearby-at-1024-by-768.md) | 02 | needs-triage |
| 15 | [Ticket 03's missing test net for the line's fit wiring, its standards notes, and More opening by itself after Skip on an iPad](issues/15-ticket-03-test-net-and-ipad-skip.md) | 03 | done (2026-12-11, on branch `guided-tour-15`, not merged) |
| 17 | ["+1 nearby" hides fx-close-2 in beat 3 on the close-pass day](issues/17-plus-one-nearby-hides-fx-close-2-in-beat-3.md) | 04 | ready-for-agent |
| 18 | [Ring labels missing in beat 3](issues/18-ring-labels-missing-in-beat-3.md) | 04 | needs-triage |
| 19 | [On a phone in free exploration, "More below" prints over the NEO view's buttons](issues/19-phone-scroll-cue-over-the-buttons.md) | 05 | ready-for-agent |
| 20 | [A thick white ring around the rock when the NEO panel is open at a NEO view](issues/20-white-ring-around-the-rock-with-the-neo-panel-open.md) | 05 | ready-for-agent |
| 21 | [SceneHud's `sidePanelOpen` shift now moves an empty wrapper](issues/21-scenehud-side-panel-shift-moves-an-empty-wrapper.md) | 05 | ready-for-agent |
| 22 | [Earth and the Moon hard to find in beat 4](issues/22-earth-and-moon-hard-to-find-in-beat-4.md) | 05 | ready-for-agent |
| 23 | [Ticket 05's missing test net, and the wheel over the caption in a short window](issues/23-ticket-05-test-net-and-the-short-window-wheel.md) | 05 | ready-for-agent |
| 24 | [At a NEO view some rocks are lit head-on and flat, others backlit](issues/24-rock-lighting-at-a-neo-view-is-flat-or-backlit.md) | 05 | ready-for-agent |
| 25 | [ArrowUp and ArrowDown step between NEOs at a NEO view, beside the arrow keys that turn it](issues/25-arrow-up-and-down-step-between-neos.md) | connected-system 20 | ready-for-agent |
| 26 | [A single "Next arrival" line in the light beat](issues/26-next-arrival-line-in-the-light-beat.md) | 04 | ready-for-agent |
| 27 | [A thin horizontal line crosses the opening Earth frame](issues/27-thin-horizontal-line-across-the-opening-earth-frame.md) | 01 | done (2026-12-11, on branch `guided-tour-27`, not merged) |
| 16 | [Ticket 02's non-blocking review notes: four unguarded or stale spots in the captions, and two gaps in its runtime check](issues/16-ticket-02-review-notes.md) | 02 | ready-for-agent |

## Problem Statement

A visitor who opens the page today gets the connected Scene of `master`: a large Earth, a 6-second pull-back to all of Today's NEOs, then a HUD of eight surfaces (the audit counts eight; the check says the count is not like for like, but the left column, the stops column, the legend and the controls are all on screen at once). The three moments the user liked in the first prototype (the pull-back from Earth, light crossing the rings, standing beside a rock) are there only as separate tools a visitor must find: the light run behind a button, with the camera travelling out so the light is never seen crossing the rings; the view from a NEO behind a menu, with Earth out of frame.

The user's words, 2026-12-07 about 20:57 EST, are the requirement:

> When the app loads, it should function almost like a guided tour of the Neos and shows you teaches you what a Neo is, teaches you about the expansiveness of how far they are and like teaching them that they're not anything to be worried about, and people think that we're destined to be hit by an asteroid any minute now, but like trying to alleviate some of that, and that's part of what the design thing said, like where nothing's never dangerous or whatever, but it should be more like a guided tour, and that incorporates basically all of our things in our prototype and all of our design and stuff, and then at the end of the tour, you could go back, start over the tour, or you can use our controls or our control panel thing that we have, bar or whatever, or you can just click different Neos that you want to revisit and different points of the roller that you want to come at, and scroll in, scroll out, you know, all the stuff we already have. But it initially is a guided tour. Does that make sense?

Asked the open questions of the first draft, the user, 2026-12-07 about 21:06 EST (whole, as relayed):

> they can skip yeah everytime you you refersh the app it restarts but obvs the neos are different for different days scroll should progress the tour phone i leave to you for judgement call and the first beat should be like what are neos then the description and below names the daily neos then the tour contiunes

And at about 21:10 EST, to the chief of staff's recommendation on how scroll moves the tour (below, under "How the tour moves"): "ok recs are good then".

Three further things the user has said bear on it:

- The first prototype is the reference (2026-12-07, about 20:31 EST): "I still was genuinely more impressed with our original prototype than any other iteration that came afterwards and the aim of everything we did after that first prototype is to bring all the things that we did in that first prototype together, and somehow we're still failing". Confirmed as `prototype-scale` of 2026-12-06.
- The HUD (2026-12-07, about 19:24 and 20:27 EST): "the HUD should just disappear honestly. It's so distracting. It's supposed to be like an art piece." The information "needs to show up at the right time". Then: "the summon is the right way to go about showing information about specific objects. The labels, the pill box labels, they need to go. They need to be hidden. It's distracting from the scene. And the controls, like the controls for summoned is not good. It needs to be more like the captioned one controls." And: "the answer is not the one that's the easiest, it's the one that looks the best".
- "yes to all three reversals" (2026-12-07, about 20:58 EST): tickets 06, 07 and 15, as below.

## Solution

When the page loads, the Scene opens on the first beat of a guided tour: five beats in one continuous camera move through one Scene, each teaching one thing, with words shown only beside what they are about. The visitor moves from beat to beat by scrolling; each beat then plays by itself. If the visitor does nothing for about five seconds after the page loads, the tour takes its first step by itself, once, so a visitor who never scrolls still sees the day's NEOs in 3D [user, 21:18; the five seconds and "once" decided here]. A visitor can skip at any time. At the end the tour hands over to free exploration, which is what `master` already has, presented the way the HUD verdict asks. Every load or refresh starts the tour again, and the day's NEOs make it different each day. [user]

The beats, in order. Beat 1 is the user's ("the first beat should be like what are neos then the description and below names the daily neos then the tour contiunes"). Which of the user's other two lessons the later beats teach is a reading of the chief of staff's: the user named the lessons and the prototype, not the mapping. [user for beat 1; reading for beats 2 to 4]

| # | Beat | Teaches | Judged against |
|---|---|---|---|
| 1 | **What are NEOs?**: a large Earth; the heading, the description, and below it the names of today's NEOs, each with how close it passes and how big it is | What a NEO is, and which pass today, how close and how big | The opening frame of prototype A and `master`; the words are new |
| 2 | **Pull back from Earth**: a 12-second pull-back past the Moon's orbit to all of Today's NEOs | How far away they are (in distance) | Prototype variant A, the pull-back |
| 3 | **Light crosses the rings**: the camera holds still; a glowing pulse leaves Earth and crosses the Moon's orbit and the distance rings; every NEO counts down to the moment light reaches it | How far away they are (in time) | Prototype variant B, the light ruler |
| 4 | **Beside a rock**: the camera moves to the closest NEO; the rock fills much of the frame; Earth and the Moon hang in its sky at their true apparent size | That they are not a thing to fear | Prototype variant C, from the rock |
| 5 | **Hand-over**: the camera returns to all of Today's NEOs; the controls appear; "Start the tour again" is offered | How to explore on your own | `master`'s free exploration |

The "three moments" (beats 2 to 4) are the user's and a spec reviewer's impression of the prototype, not a measurement: the check marks the glow and the lighting in the prototype's screenshots as weak evidence (single software-rendered frames). Each beat is judged against the prototype's screenshots by eye, as the user did.

### How the tour moves

The chief of staff's recommendation, to which the user answered "ok recs are good then" (2026-12-07, about 21:10 EST). [user]

- **Scroll steps the tour; it does not scrub it.** One scroll (one swipe up on a phone) moves to the next beat, and that beat then plays by itself at its own pace: the 12-second pull-back and the light run are timed. A beat that has finished playing waits, still, for the next step.
- **A small "Next" cue** on screen does the same, and so do the arrow keys and Space.
- **Skip is always visible** while the tour runs.
- **The tour owns scroll until it ends or is skipped**; after that, scroll moves along the Track as on `master` ("scroll in, scroll out").
- Ruled out by the same answer: scroll that scrubs the animation, a "Next" button alone, and a tour that plays with no input.
- **The first step can come by itself** [user, 21:18: the chief of staff's recommendation "having the tour take its first step by itself after a few seconds of no input", answered "assumptions are fine, go with your recs"]. After a page load, if the visitor has given no input for about 5 seconds while beat 1 shows, the tour steps to beat 2 by itself, exactly as one scroll would. It does this once per page load and only from beat 1: never after "Start the tour again", never after a step back to beat 1, never for later beats (so the ruled-out "tour that plays with no input" stays ruled out past the first step). Any input before then cancels it for this load: a scroll, swipe, key (Tab included), click, tap, drag, pinch, Skip or opening a panel. A pointer moving or hovering is not input for this. The 5 seconds count only while the page is visible. Under reduced motion there is no first step by itself: nothing advances by time (the still-frame rule below). [decided here: the 5 seconds, "once" and what counts as input; see "Decided without the user"]

What the user's answers leave, decided here by the closest existing pattern (each is listed again under "Decided without the user"):

- One gesture is one step. A trackpad or wheel sends many events for one flick; after a step the tour ignores further scroll until the wheel has been still for about 0.4 s (`MIN_MOVE_SEC`, the track controller's shortest move, as the default). [decided here]
- A step during a beat that is still playing moves on at once: the camera eases from where it is to the next beat's start, with no cut and no jump (connected-system Slice 3, "Seamlessness"), and the old beat's captions go. [decided here]
- Scroll up, the Up arrow and the Left arrow step back one beat, which plays again from its start; at beat 1 they do nothing. Scroll down, the Down and Right arrows, Space and Page Down step forward. There is no on-screen Back control, only "Next". [decided here, following scroll's two directions on `master`; the user's "the arrow keys and space" read as mirroring scroll]
- Esc skips (prototype A's Esc skipped its intro). Tab moves focus and never steps or ends the tour (ticket 06's rule for the ruler). [decided here]
- A drag during the tour turns the camera and does not end the tour; travel never undoes a drag (ticket 15's rule). A pinch during the tour does nothing. [decided here]
- A click or tap on a NEO's marker during the tour summons its information (the NEO panel) over the tour; the beat holds where it is until the panel closes, then goes on. So a true number is one tap away throughout (principle 3). [decided here]
- The "Next" cue is quiet while a beat plays and brighter once it has finished (never pulsing); its words say how to go on ("Scroll or press Next"; on a phone "Swipe up or tap Next"). Skip and Next sit together on the bottom edge, each with a 44 px tap area. [decided here]
- Skip, and the end of beat 5, put the visitor in free exploration at all of Today's NEOs, where `master` settles after its pull-back (the camera eases there; a cut under reduced motion). [decided here]
- Every load or refresh starts at beat 1; nothing about having seen the tour is stored, in any storage. [user: "everytime you you refersh the app it restarts"]

### What a visitor sees in each beat

**Beat 1: what are NEOs?** [user]

- The opening frame: the Earth stop as ticket 15 left it (Earth about 85% of the height at 1280 by 800), still apart from Earth's own turn. The title card stays (Today's NEOs, the date, the count, the `NASA` tag).
- Beside Earth, never over its disc (ticket 16's rule for the opening): the heading "What are NEOs?", then the description in the glossary's words (an asteroid or comet whose orbit brings it close to Earth's orbit; NASA lists the ones that pass close on a given day), then, below it, the names of today's NEOs, nearest first, each with its Miss distance in lunar distances, how big it is, and the closest marked "Closest" (ticket 16's "Closest today" words). The size is NASA's estimated diameter as the NEO panel already words it (a range, for example "about 120 to 270 m across", tagged `NASA`; "Diameter not reported" when NASA gives none). The names are text, not buttons; Today's NEOs list stays one tap away in the title card's row. On a phone the block sits under Earth's disc; past about ten names it shows the first ten and "and N more". [user for heading, description and names; user, 21:18 for the sizes ("putting sizes in beat 1"); decided here for the distances, the order, the size's wording and the cap]
- A link "More about NEOs" leads out to NASA (principle 6).
- A Potentially hazardous NEO's name carries its gold dot and, once per page, a line saying what NASA's classification means in the glossary's words (an orbit that comes close to Earth's over the long term, not a danger on the day shown). [decided here]
- On a stored day (the feed failed) the title card says it is the last day the app has (principle 7), and the names are that day's.
- Hidden: the stops column, the light controls, the distance control, the legend, the NEO name pills, the view-from-a-NEO menu.

**Beat 2: pull back from Earth.** [user for the 12 s pull-back; reading for the lesson]

- The camera eases out over 12 seconds, rising as ticket 15 built it. One quiet line on the bottom edge counts the distance from Earth to the view in kilometers and lunar distances (ticket 16's words, "Distance from Earth to your view"). One caption at a time appears beside the thing it names as the camera reaches it and fades as the camera moves on: Earth ("Earth, 12,742 km across"), the Moon's orbit ("The Moon's orbit: 384,400 km, 1 lunar distance"), then Today's NEOs, with the closest named ("Closest today: <name>, 14.2 lunar distances"). The opening module's captions are reused; their place moves from the readout to beside the thing.
- As the NEOs come into view, their names from beat 1 appear beside their markers for this beat only, then hide (the beat's subject keeps its label; see the HUD section). [decided here]
- Ends still at all of Today's NEOs (in the compressed view on a phone, labeled, as `master` does).
- Hidden: everything beat 1 hid; beat 1's text block.

**Beat 3: light crosses the rings.** [user for the still camera and arrival times; reading for the lesson]

- The camera holds still at a framing where Earth, the Moon's orbit and the NEOs are all in view. On a far day that framing needs the compressed view, labeled as compressed, because in true proportion the Moon's orbit is about 3 px across at the Today stop. The rule: the compressed view, labeled, whenever the Moon's orbit would be under about 40 px in radius in true proportion (the size ticket 06 already uses to show a ring's label), and true proportion otherwise, as on a close-pass day. [user, 21:18: this was the open question on the light beat's framing; its assumption is now the decision]
- A glowing pulse leaves Earth and expands through the Moon's orbit and the 10 and 100 lunar distance rings: a bright leading edge with a soft glow trailing inward, calm blue-white, never flashing, never changing brightness over time (prototype B's look, as ticket 17 described it). Its radius is the distance light has travelled, not the camera's distance (the cause of review finding B1 on ticket 17).
- The rings carry their labels ("1 lunar distance · Moon · 1.28 s of light travel", "10 … 13 s", "100 … 2 min 8 s"). Every NEO carries its arrival time counting down ("light reaches it in 13.7 s"), which changes to a quiet "light has reached it" when the front passes. One clock line on the bottom edge: the light time travelled and the rate's multiple ("1x light speed").
- One caption for the closest NEO, the beat's "how far" lesson: its light travel time and the passenger-jet comparison at 900 km/h ("Light takes 18 s to reach (2016 NV). A passenger jet would take about 254 days."). Numbers tagged `NASA` with "worked from NASA's Miss distance" (connected-system Slice 9's rule). [decided here: the jet line was optional in 06 and not built; the audit's row 10 holds, and here it carries the lesson]
- Rate: 1x from the step that starts the beat, so the visitor sees the light cross the Moon's orbit in 1.28 s at true speed. If at 1x the front would not reach the farthest NEO within about 12 seconds, after the Moon's orbit the rate steps to ticket 06's day-pace preset, and the clock names the new multiple from that moment. When the front has passed the farthest NEO the beat holds still with every NEO marked reached. [decided here]
- Hidden: everything beat 2 hid, plus the distance line (the clock replaces it).

**Beat 4: beside a rock.** [user for Earth in frame; reading for the lesson]

- The camera moves to the closest NEO's view (ticket 07's view, with ticket 17's rock and sunlight). The rock fills about half of the frame, as in prototype C, not the third ticket 07 set. [decided here, from the check's "Missed by the audit": rock framing]
- Earth and the Moon are in frame by default, at their true apparent size and in their true direction from the rock, labeled "Earth" and "Moon". The camera is placed so that they fall in frame; Earth is never moved to a fixed spot in the sky, as prototype C did (the check: `VariantC.tsx` puts Earth at a fixed point, not its true direction). [user for in frame; decided here for how]
- One caption beside the rock, ticket 07's sentence ("From here Earth is 5.5 million km away (14.2 lunar distances) and looks about a quarter as wide as the full Moon does from your backyard"), with prototype C's two-disc picture under it: the full Moon as seen from Earth beside Earth as seen from here (audit row 6, holds). If the rock is Potentially hazardous, its gold badge and the classification's meaning in place. A line that the rock's size is drawn larger than life (`drawn`).
- The "not to fear" lesson is taught with true numbers only: how many times farther than the Moon the closest NEO passes, how small Earth is from here, what NASA's classification does and does not mean, and a link out to NASA's page on how NEOs are watched. Never a claim about whether anything will or will not hit Earth (see "Where it meets the Vision"). [decided here]
- The rock turns slowly (ticket 07's spin; none under reduced motion).
- Hidden: everything else. Previous NEO and Next NEO, "What is drawn here" and Back to Earth wait for free exploration.

**Beat 5: hand-over.** [user for what free exploration holds; reading for "control panel thing ... bar"]

- The camera returns to all of Today's NEOs (ticket 07's way back), and the controls appear as one dim line on the bottom edge, the captioned variant's controls from the HUD prototype. The line holds what `master` has: the stops, the light run, the distance control, the view from a NEO, Today's NEOs list, and "Start the tour again". It may fold on a phone (ticket 16's phone rule). The beat ends by itself when the line is shown; the tour has then ended and scroll is the Track's again.

### Free exploration

What `master` already has, reached at the tour's end or by Skip, presented as the HUD verdict asks. No new way of moving is added. [user]

- Start the tour again: plays the tour from beat 1. [user: "start over the tour"]
- The controls: the dim line of beat 5. [reading: "our controls or our control panel thing that we have, bar or whatever" is read as the captioned variant's dim line]
- Click NEOs: a click, tap or Enter on a NEO's marker summons its information (the NEO panel as `master` has it: "View from here", Miss distance, light time, Earth's apparent size, the term explanations). [user]
- "different points of the roller that you want to come at": read as the stops (Earth, Moon's orbit, Closest NEO, All of today's NEOs) and the light ruler's rings. On `master` the stops are buttons; a ring or Earth in the Scene is not clickable, and this spec does not add that. [reading]
- Scroll in, scroll out: the wheel, pinch and keys move along the Track as `master` does. [user]
- At a NEO view: drag orbits the rock (ticket 20, not built). The wheel there pulls the camera back from the rock and returns, around the same rock, within a limit, and never leaves the view (ticket 20's line). [user, 21:18: this was the open question on the wheel at a NEO view]
- The light run: when the visitor runs it, the camera holds still and the pulse crosses the rings as in beat 3 (reversal 1). Each NEO's arrival time shows whenever the light run plays or is paused; otherwise it hides with the name until hover or focus (a tap on a phone). [user, 21:18: this was the open question on arrival times]
- The view from a NEO: Earth in frame by default as in beat 4 (reversal 2).

### The HUD verdict, as part of the tour

Information shows at the moment it is about. [user: "it needs to show up at the right time"]

- During the tour: no cards. One caption at a time, beside the thing it is about, fading when the camera moves on. Beat 1's text block is the one exception, because it is the beat. Only the title card, the beat's one line on the bottom edge, and Skip and Next stay. [reading: captions beside things are the HUD prototype's variant A, which the user picked for controls; the user said nothing about variant B's single narrated line]
- Name pills on NEOs and Earth are hidden until the pointer is over the object or it has keyboard focus. [user: "the pill boxes that label the neos and earth need to be hidden till hovered"]
- During the tour, the label of the object a beat is about shows by itself: the NEOs' names as they come into view in beat 2, every NEO's arrival time in beat 3, Earth and the Moon in beat 4. [chief of staff, 2026-12-07; see "Decided without the user"]
- On a phone in free exploration, a tap on an object shows its label (the tap stands in for hover and focus), and a tap elsewhere hides it. [chief of staff, 2026-12-07: the user, "phone i leave to you for judgement call"]
- Information about a specific object is summoned, by clicking or tapping it, not always on screen. [user: "the summon is the right way to go about showing information about specific objects"]
- The controls are the captioned variant's: one dim line on the bottom edge, not the summoned variant's single affordance. [user: "It needs to be more like the captioned one controls"] What exactly that line held in the HUD prototype was not read for this spec (see "Not verified").
- A true number stays one tap away (principle 3): every number a hidden card held is in the summoned panel, the accessible list, or one tap on the dim line.
- Choices of look are made for how it looks, not for what is easiest to build. [user]

## The three reversals

On 2026-12-07 at about 20:58 EST the user answered "yes to all three reversals" to a question that put the three as below. Each is written as what this spec overtakes. [user]

### Reversal 1: overtakes ticket 06 (the light ruler)

As asked: "Ticket 06: the camera stays still during the light run, with arrival times always on." The user: "yes to all three reversals".

- Overtaken: 06's "Decided without the user: the ruler runs from the camera's current place outward" (the camera travels with the light); 06's "arrival labels show only while the ruler runs or is paused"; 06's "1x is opt-in; nothing starts at it" (the step into beat 3 starts the light at 1x); connected-system Slice 6's "a thin expanding ring at the camera's travel distance, a faint line not a flash" and its dropping of prototype B's chart (the light beat's framing, answered at 21:18: compressed and labeled on a far day).
- The pulse moves here from ticket 17. The chief of staff's call, recorded in the handoff and in `fix-cs17-6.md`: ticket 17 restores `master`'s pulse and keeps the rocks; the glow, and its review finding B1, belong to beat 3.
- Kept from 06: the rates and the clock that always names the multiple, the ruler's own controller, the ring labels, "a rate that is not real time never poses as real time", and the reduced-motion rule (no pulse; ring labels and light times shown still).
- "Arrival times always on" meets the HUD verdict's hidden pills. Decided [user, 21:18]: arrival times show on every NEO for the whole light beat of the tour and whenever the light run plays or is paused afterwards, and otherwise hide with the name until hover or focus.

### Reversal 2: overtakes ticket 07 (the view from a NEO)

As asked: "Ticket 07: Earth in frame at the rock (a NEO view)." The user: "yes to all three reversals".

- Overtaken: 07's "When Earth's direction falls outside the frame (the usual case), a small edge marker labeled 'Earth' points toward it". The default pose at a NEO view now has Earth and the Moon in frame, in beat 4 and in free exploration. The edge marker stays for when a drag (ticket 20) turns Earth out of frame.
- Also overtaken, by this spec and not by the user's yes: the rock's share of the frame, from about a third (07, with ticket 18's card budget) to about half (prototype C). [decided here]
- Kept from 07: true apparent sizes and directions, the caption sentence, stepping between NEOs, Back to Earth, the `drawn` tags, the hidden hazard halo at the rock.
- Answers `findings.md`'s first open question and audit row 4 (holds in part: on the phone prototype C's stepper hides Earth; here Earth stays clear of every caption and control on the phone too).

### Reversal 3: overtakes ticket 15 (the opening and the camera path)

As asked: "Ticket 15: a 12-second pull-back with a replay." The user: "yes to all three reversals".

- Overtaken: 15's "The pull-back still takes at most 6 seconds"; connected-system Slice 4's "at most 6 seconds" and its reason ("longer than the vision's 'sees in ten seconds' allows"); Slice 10 rule 4 ("Travel is never longer than 6 seconds by default"). The pull-back is 12 seconds, eased in and out as prototype A's (`INTRO_DURATION_SEC = 12.0`, quadratic ease; audit row 8, holds). It now starts on the visitor's first step, not on load.
- The replay is "Start the tour again", and stepping back to beat 2 plays the pull-back again. No separate "Replay pull-back" control. [decided here]
- Kept from 15: Earth's share at the opening, the rising elevation, the Moon ring's fade, the flatter spread of NEO directions.

## What else this spec reuses, overtakes or touches

| Ticket | Status on `master` | What this spec does |
|---|---|---|
| connected-system spec, Slice 10 rule 3 | in force | Overtaken in part: "The page works with nothing but the Today stop: a visitor who never scrolls still gets the whole day. The pull-back and the ruler are additions on top of it, not a gate." The tour opens at beat 1; a visitor who never scrolls gets beat 1's names, distances and sizes at once, then the tour's first step by itself after about 5 seconds (21:18), which ends at all of Today's NEOs. Under reduced motion there is no step by itself, so such a visitor gets beat 1 only. |
| connected-system 05 | done | Reuses: the Track, its stops, the shared Scene state, the track controller. Overtaken during the tour: scroll, Space and the arrow keys belong to the tour until it ends or is skipped. |
| connected-system 06 | done | Overtakes in part (reversal 1). |
| connected-system 07 | done | Overtakes in part (reversal 2). |
| connected-system 10 | done | Reuses: the compressed view, the phone's compressed default. 06's finding that the ruler's pulse and labels hide in the compressed view is in the way of beat 3 on a phone and must be fixed here. |
| connected-system 13 | done | Reuses: every page load starts the same way, now at beat 1. Overtakes the opening module's rule that the pull-back plays on load (it now waits for the first step), and that reduced motion opens on the Today stop (it now opens on beat 1, which is still). |
| connected-system 14 | done | Overtakes in part (HUD verdict): NEO and Earth labels hidden until hover or focus, except the beat's subject. Its label layout (no overlaps, priority, "+N nearby") is kept. |
| connected-system 15 | done | Overtakes in part (reversal 3). |
| connected-system 16 | done | Overtakes in part (HUD verdict): the always-on readout, the stops column and the legend give way to the tour's captions and the dim line. Kept: its plain words, "Closest today", the phone rule (stay, fold or drop, not shrink). Its Comments line "Not adopted (the user's pick, 2026-12-06): ... hiding a label's distance until hover ... Do not re-propose them" is overtaken by the user's 2026-12-07 verdict. |
| connected-system 17 | ready-for-agent | Takes the pulse (the chief of staff's split). Reuses 17's rock and its NEO-view light rig. |
| connected-system 18 | done | Touches: its card budget assumed a card at the NEO view; with a caption beside a larger rock, the budget is re-measured. "What is drawn here" is kept, summoned. |
| connected-system 19 | ready-for-agent | Overtakes: "controls show only where they apply" folds into the dim line; the hint fade has nothing to fade (its own no-op case; the Next cue is not a hint, it is the tour's control). Its "Not adopted ... do not re-propose" line is overtaken as in 16. |
| connected-system 20 | ready-for-agent | Reuses in free exploration: drag orbits the rock. Its wheel line (pull back and return around the rock, never leave the view) is now the user's decision (21:18). |
| connected-system 21 | ready-for-agent | Its audit is this spec's input; this spec answers two of the three questions in `findings.md`. |
| scene-rebuild 18 (hover whisper) | ready-for-agent | Its hover pill is the pattern for hidden labels, and is taken in here; its phone rule is replaced by the chief of staff's (a tap shows the label). |
| scene-rebuild 19 (Tour today) | ready-for-agent | Overtaken: an opt-in tour of the closest, largest and fastest NEOs, never built. The guided tour replaces it. Kept: calm captions, ties by id, no tour step for a NEO that does not exist, and its reduced-motion rule ("never auto-advances, never glides; each Next cuts to a still view"). |

## User Stories

The visitor, on any device:

1. As a first-time visitor, I want the page to open on a large, lit Earth with "What are NEOs?" beside it, so that I know at once what the page is about.
2. As a visitor, I want a short description of what a NEO is in plain words, so that the word means something before I see one.
3. As a visitor, I want the names of today's NEOs listed under that description, nearest first, with how far each passes and how big each is, so that within seconds I know what is passing Earth today, how close and how big.
4. As a visitor, I want the title, the date and how many NEOs pass today from the first frame, so that I know which day I am looking at.
5. As a visitor, I want to move through the tour by scrolling, so that I go at my own pace and never wait on a timer to start the next part; and if I do nothing at first, I want the tour to take its first step by itself after a few seconds, so that I still see today's NEOs in 3D.
6. As a visitor, I want one scroll to move one step, not to drag the animation back and forth, so that each part plays properly.
7. As a visitor, I want each part to play by itself once I have scrolled to it, so that I can just watch.
8. As a visitor, I want a small "Next" on screen, and the arrow keys and Space, to do what a scroll does, so that I can go on without a wheel.
9. As a visitor, I want to scroll back to see the previous part again, so that I can catch what I missed.
10. As a visitor, I want a Skip that is always visible, and Esc, so that I can go straight to exploring.
11. As a visitor, I want the camera to pull back slowly enough to feel the distance from Earth to the Moon's orbit, so that the scale sinks in.
12. As a visitor, I want a quiet line counting how far my view is from Earth during the pull-back, so that the distance is a number as well as a picture.
13. As a visitor, I want Earth, the Moon's orbit and today's NEOs named beside them as the camera passes, not in a card, so that the words point at what I am looking at.
14. As a visitor, I want "Potentially hazardous" explained where I first meet it, in NASA's meaning, so that a gold mark does not frighten me.
15. As a visitor, I want to watch light leave Earth and cross the Moon's orbit and the rings while the camera holds still, so that I see how far the rings are in time.
16. As a visitor, I want every NEO to count down to the moment the light reaches it, so that each distance has a time.
17. As a visitor, I want the light to cross the Moon's orbit at true light speed, and any faster rate named with its multiple, so that a sped-up run never poses as real time.
18. As a visitor, I want the closest NEO's distance compared to a passenger jet's travel time, so that millions of kilometers become something I can feel.
19. As a visitor, I want to stand beside the closest rock, see it large in hard sunlight, and see Earth and the Moon small in its sky, so that I feel how far from home it is.
20. As a visitor, I want a picture of how big Earth looks from the rock beside how big the full Moon looks from Earth, so that the angle means something.
21. As a visitor, I want the tour to show me with true numbers, not promises, why NEOs are not a thing to fear, so that I leave calmer and not misled.
22. As a visitor, I want links out to NASA from the tour, so that I can read more.
23. As a visitor, I want to click a NEO during the tour to see its numbers without losing my place, so that a true number is always one tap away.
24. As a visitor, I want a drag during the tour to turn my view without ending the tour, so that I can look around.
25. As a visitor, I want the tour to end at all of today's NEOs with the controls shown, so that I know I can now explore.
26. As a visitor, I want to start the tour again at any time after it ends, so that I can watch it again or show someone.
27. As a visitor, I want scroll to zoom along the track once the tour has ended or been skipped, so that "scroll in, scroll out" works as before.
28. As a visitor after the tour, I want the NEOs' names hidden until I point at one, so that the Scene looks like an art piece and not a dashboard.
29. As a visitor after the tour, I want to click a NEO to summon its true numbers, so that nothing is lost by hiding the cards.
30. As a visitor after the tour, I want the controls in one dim line on the bottom edge, so that they are there when I want them and quiet when I do not.
31. As a visitor after the tour, I want the stops, the light run, the distance control, the view from a NEO and Today's NEOs list in that line, so that nothing `master` has is lost.
32. As a visitor after the tour, I want the light run to keep the camera still as in the tour, so that I can watch the light again.
33. As a visitor at a NEO view, I want Earth in frame by default, so that "looking home" is something I see.
34. As a visitor at a NEO view, I want a drag to turn around the rock and keep me there, so that I can look at it from another side and find Earth.
35. As a returning visitor or one who refreshes, I want the tour from the start, with today's NEOs, so that each day's tour is that day's.
36. As a visitor on a phone, I want to swipe up to move the tour on, so that it works like scrolling on a desktop.
37. As a visitor on a phone, I want the same five beats, with one caption at a time on the bottom edge, so that I get the whole tour on a small screen.
38. As a visitor on a phone, I want the overview and the light part in the labeled compressed view, so that the picture is not almost all black.
39. As a visitor on a phone, I want Earth clear of every caption and control at the rock, so that I can see it.
40. As a visitor on a phone, I want a tap on a NEO or on Earth to show its label and a tap elsewhere to hide it, so that hidden labels do not need a hover I cannot do.
41. As a visitor with reduced motion set, I want the tour as still frames joined by cuts, each moved on by my scroll, Next or a key, with no pulse and no spin, so that nothing moves by itself.
42. As a visitor using a keyboard, I want Skip and Next reachable by Tab, the arrows and Space to step, Esc to skip, and Tab never to step or end the tour, so that I can follow it without a mouse.
43. As a visitor using a screen reader, I want each beat's text and caption read once as it appears, and beat 1's names as a real list, so that none of the lessons lives only in a picture.
44. As a visitor with no WebGL, I want the list and its numbers as now, with beat 1's description above it and no tour, so that I still learn what NEOs are and how far each is.
45. As a visitor on a day with no NEOs, I want beat 1 to say none pass today and a short tour of Earth and the Moon's orbit, so that the page is not broken.
46. As a visitor on a day the feed failed, I want the tour of the last day the app has, labeled as such, so that I am not misled about the date.

The author, on GitHub:

47. As the author, I want the tour's order, steps and visibility rules in one pure, tested module, so that what plays when can be checked without a GPU.
48. As the author, I want the tour to drive the existing track, ruler and NEO view controllers, not copies of them, so that free exploration and the tour stay one system.
49. As the author, I want every tour caption checked for calm words and for any claim about impacts, so that the Vision's "Not doing" holds by test.

## Implementation Decisions

No file paths for new code; existing modules are named. A decision is the user's only where it says so.

### One new seam: the tour module (pure)

- **Plan**: in: today's NEOs as the Scene already has them (with the closest, the Potentially hazardous flags and the Miss distances), the tier (desktop or phone), reduced motion, the viewport. Out: an ordered list of beats. Each beat states its camera target (a Track position, a stop, or a NEO view and its pose), whether the camera is still, how long its playing part lasts (zero for beat 1 and under reduced motion), the layout (true or compressed, labeled), the text and caption keys it shows, and the label exceptions (which objects keep a visible label). Beats are skipped by rule: no NEOs, no beats 3 and 4 except the light to the Moon's orbit; one NEO, all beats.
- **Controller** (a small state machine beside the track controller and the ruler controller, in their style): states `playing` (a beat's timed part runs), `waiting` (a beat has finished and waits for a step), `held` (a summoned panel is open over the tour), `ended`; the current beat and its elapsed time. Events: `tick`, `stepForward`, `stepBack`, `skip`, `restart`, `panelOpened`, `panelClosed`, and `visitorInput` (any press, key, wheel, touch, drag or pinch; it moves no beat, it only cancels the first step by itself). `stepForward` from beat 5 or `skip` from anywhere reach `ended`. A burst of scroll events is one step (the debounce is in the controller, so it is tested). The first step by itself is in the controller too: on a page load only, a `tick` at beat 1 after about 5 seconds with no `visitorInput` acts as one `stepForward`, once; never under reduced motion, never after `restart`. Hover and pointer moves are not events of the tour; Tab, a drag, a pinch and a tap in empty space are `visitorInput` only.
- **Input ownership**: while the controller is not `ended`, scroll (wheel, trackpad, vertical swipe), Space, Page Down and the arrow keys go to the tour and not to the track controller; once `ended`, they go back to the track controller unchanged. One function decides it, tested.
- **Visibility rule**: given the tour's state, the Scene state, the tier and the pointer, focus or tapped target, which HUD parts and which labels show. Free exploration is the `ended` state. This folds in ticket 19's proposed visibility module.
- The tour drives the existing controllers: the pull-back through the track controller (12 s as a parameter, not a second pull-back), the light through the ruler controller with a "still camera" mode and a pulse radius equal to the light distance travelled, the rock through the NEO view control. It writes the Scene state only through their setters.
- Text and captions come from the copy modules, new strings in a new copy file of their own with its test, as each connected-system ticket did. Every number comes from the space module's functions.

### Phone (390 by 844)

- The Scene is the phone tier's: lighter, no bloom (connected-system Slice 7). Same five beats. A swipe up steps forward, a swipe down steps back. [user for scroll; decided here for the swipe down]
- Beat 1's block sits under Earth's disc. Beat 2 ends in the compressed view at all of Today's NEOs, labeled, as `master` does today. Beat 3 runs in the compressed view, so the pulse and every label must show there (06's finding). Beat 4 is in true proportion as every NEO view is.
- Captions sit in one line on the bottom edge, not beside the object, because a caption beside an object covers much of a 390 px screen. Ticket 16's phone rule holds: a part stays, folds or drops; nothing is a shrunk copy. The two-disc picture stays, small. Nothing covers Earth at the rock (prototype C's phone stepper did: `full-proto-c-390_01-t3.png`). Prototype B's list card on the phone (`full-proto-b-390_01-t5.png`) is not copied. [decided here]
- Labels: during the tour the beat's subject shows its label by itself; in free exploration a tap on an object shows its label and a tap elsewhere hides it. [chief of staff]

### Reduced motion (Vision principle 7: "reduced motion gets a still one")

- The tour opens on beat 1, which is still. Each step (scroll, swipe, Next, the arrows, Space) cuts to the next beat's final still frame: beat 2 cuts to all of Today's NEOs with the Earth and Moon captions as lines; beat 3 shows no pulse, and the ring labels and every arrival time are shown still (06's rule); beat 4 cuts to the rock, no spin; beat 5 cuts back and shows the dim line. Nothing plays; nothing advances by time, so the tour never takes its first step by itself under reduced motion. Skip works throughout. [decided here, from connected-system Slice 3 and scene-rebuild 19's rule]

### Accessibility floor

- Nothing in the tour starts moving without the visitor's step, except the one first step by itself after about 5 seconds with no input (21:18), which any input before it cancels; each beat's motion stops by itself within about 12 seconds, and Skip is always there, which covers WCAG 2.2.2 (pause, stop, hide). No Pause control. Earth's own turn in beat 1 is the Scene's as on `master`, not the tour's. [decided here]
- Beat 1's text and each caption are real text; captions are in a polite live region, each read once; beat 1's names are a list. Skip and Next are the first things Tab reaches after the title card. The accessible list and the no-WebGL fallback stay as `master` has them; with no WebGL there is no tour, and beat 1's description heads the list.
- WCAG AA contrast for text over the Scene; gold only for Potentially hazardous; no red.

### Days

- The day's NEOs drive the tour: names, the closest, the light beat's rate, which rock. [user: "obvs the neos are different for different days"]
- Close-pass day and far day: both fixtures run the whole tour. On a close-pass day beat 3 may stay in true proportion (rule under the light-beat question).
- A day with zero NEOs: beat 1 with `master`'s empty-day wording in place of the names, beat 2 to the Moon's orbit, beat 3 to the Moon's orbit only, no beat 4, beat 5. A stored day: the same tour, with the stored-day label (principle 7).

### Terms for `domain-modeling` (not added here)

**Guided tour** (what the page plays on load: the beats in order, moved on by the visitor, then free exploration; not the **Track**, which the glossary already guards against being called a tour), **beat** (one step of the guided tour, teaching one thing), **free exploration** (the page after the tour, or after Skip: what `master` has).

## Decided without the user

Each failed at least one part of the product-question test (a visitor would notice; nothing settles it; hard to walk back or a precedent), and follows the closest existing pattern.

- Decided by the chief of staff, not the user (2026-12-07; the user: "phone i leave to you for judgement call"): during the tour, the label of the object a beat is about shows by itself; in free exploration on a phone, a tap on an object shows its label (the tap stands in for hover and focus), and a tap elsewhere hides it.
- Decided without the user: the lessons of beats 2 to 4 are the chief of staff's mapping (pull-back and light: how far; rock: not to fear).
- Decided without the user: beat 1's names are listed nearest first, each with its Miss distance in lunar distances, the closest marked, capped at about ten on a phone; they are text, not buttons. The user said "names"; the distances answer the Vision's "how close".
- Decided without the user: one scroll gesture is one step (debounce about 0.4 s of stillness); a step during a playing beat moves on at once with an eased camera move, no cut.
- Decided without the user: scroll up, swipe down, the Up and Left arrows step back one beat and replay it; Down and Right, Space and Page Down step forward; no on-screen Back control. The user's "the arrow keys and space" is read as mirroring scroll's two directions.
- Decided without the user: Esc skips; Tab never steps or ends the tour.
- Decided without the user: a drag during the tour turns the view and does not end the tour (ticket 15's rule); a pinch does nothing during the tour.
- Decided without the user: a click on a NEO during the tour summons its panel and holds the beat until the panel closes.
- Decided without the user: Skip and the end of the tour land on all of Today's NEOs, where `master` settles.
- Decided without the user: no Pause control; nothing moves without a step and Skip is always there.
- Decided without the user: beat 4 visits the closest NEO only (prototype C opened on the closest; scene-rebuild 19's closest, largest and fastest is overtaken).
- Decided without the user: "you could go back, start over the tour" is read as "Start the tour again" in the dim line plus stepping back during the tour; no separate "Replay pull-back".
- Decided without the user: "Potentially hazardous" is explained where it first appears (beat 1's names), and again in place at the rock if the rock is one (principle 4, glossary).
- Decided without the user: the passenger-jet comparison is in beat 3 for the closest NEO (06 left it optional; audit row 10 holds).
- Decided without the user: beat 3 runs at 1x through the Moon's orbit, then at 06's day-pace preset when 1x would take more than about 12 s to the farthest NEO; the clock always names the multiple.
- Decided without the user: Earth in frame at the rock is done by placing the camera, never by moving Earth from its true direction (principles 2 and 3; the check found prototype C's Earth at a fixed spot).
- Decided without the user: the rock fills about half the frame at a NEO view (prototype C; the check's "rock framing" line). Ticket 18's card budget is re-measured against the caption.
- Decided without the user: the "not to fear" lesson uses true numbers, NASA's classification and a link out, and no statement about impacts (Vision "Not doing").
- Decided without the user: on a phone, captions sit on the bottom edge, not beside objects (ticket 16's phone rule).
- Decided without the user: under reduced motion the tour opens on beat 1 (still) and each step cuts (connected-system Slice 3; scene-rebuild 19).
- Decided without the user: the HUD verdict's presentation (hidden pills, summoned information, the dim line) applies to free exploration too, not only to the tour; the wiki says the HUD tickets become parts of this spec. If the chief of staff wants free exploration left exactly as `master` shows it, this part splits out as its own spec.
- Decided without the user (2026-12-07, after the user's 21:18 yes to "having the tour take its first step by itself after a few seconds of no input", which named no number): the wait is about 5 seconds. By the Vision's ten seconds: beat 1 says what passes today, how close and how big from the first frame, in words; a step at 5 seconds puts the camera in motion inside the first ten seconds, and the NEOs come into view in 3D about 15 to 17 seconds after load (the pull-back is 12 seconds, reversal 3). A shorter wait would take beat 1's heading and description away before most visitors had read them; a longer one pushes the NEOs further from the ten seconds. Alternatives if the user prefers: about 3 seconds (NEOs at about 13 to 15 s) or about 8 seconds.
- Decided without the user (the same yes): the tour steps by itself once per page load, from beat 1 only, never after "Start the tour again" or a step back, never for later beats. The closest existing pattern: `master`'s opening plays its pull-back once on load (connected-system 13) and nothing after it moves on its own; and the user's 21:10 answer ruled out "a tour that plays with no input", which stepping through every beat would be.
- Decided without the user: what cancels the first step by itself: any scroll, swipe, key (Tab included), click, tap, drag, pinch, Skip, or an opened panel (spec Slice 10 rule 1's "any input stops an automatic move"); hover and pointer moves do not. The wait counts only while the page is visible.
- Decided without the user: under reduced motion the tour never steps by itself (the spec's still-frame rule: "nothing advances by time"), so a reduced-motion visitor who never scrolls gets beat 1's words only.
- Decided without the user: beat 1's sizes are NASA's estimated diameter range, worded as the NEO panel already words it, tagged `NASA` (the user said "sizes"; the panel's wording is the closest existing pattern).

## Open questions for the user

None open. The three below were answered at about 21:18 EST on 2026-12-07: shown each with its meanwhile assumption, the user said, whole, "assumptions are fine, go with your recs". Each assumption is now the decision. The old lines are kept, struck, as a record.

- Answered (user, 2026-12-07, about 21:18 EST): "assumptions are fine, go with your recs". The wheel at a NEO view after the tour pulls the camera back from the rock and returns, around the same rock, within a limit, and never leaves the view (ticket 20's line). Superseded: ~~Open question (user): At the view from a NEO, what should the scroll wheel do once the tour has ended? For example, zoom in and out around the rock without leaving, do nothing, or leave the view as it does now. (During the tour scroll steps the tour, so this is about free exploration only.) Meanwhile the spec assumes ticket 20's line: it pulls back and returns around the same rock, within a limit, and never leaves the view.~~
- Answered (user, 2026-12-07, about 21:18 EST): "assumptions are fine, go with your recs". On a far day the light beat uses the compressed view, labeled as compressed, whenever the Moon's orbit would be under about 40 px in radius in true proportion; true proportion otherwise, as on a close-pass day. Superseded: ~~Open question (user): On a day when every NEO is far away (beyond 100 lunar distances), the light crossing the Moon's orbit cannot be seen in true proportion with the camera still: the Moon's orbit is about 3 pixels across when every NEO is in frame. Should that part of the tour use the compressed view, labeled as compressed, as the prototype's light ruler did with its drawn rings, or show the true distances and accept that the light is seen mainly near the NEOs? Meanwhile the spec assumes: the compressed view, labeled, whenever the Moon's orbit would be under about 40 px in radius in true proportion (the size ticket 06 already uses to show a ring's label), and true proportion otherwise, as on a close-pass day.~~
- Answered (user, 2026-12-07, about 21:18 EST): "assumptions are fine, go with your recs". Arrival times show on every NEO for the whole light beat of the tour and whenever the light run plays or is paused afterwards, and otherwise hide with the name until hover or focus. Superseded: ~~Open question (user): You said yes to arrival times always on, and also that the labels on the NEOs should be hidden until hovered. After the tour, should each NEO's light arrival time stay on screen all the time, or show only while the light runs and when you point at a NEO? Meanwhile the spec assumes: on every NEO for the whole light part of the tour and whenever the light run plays or is paused afterwards, and otherwise hidden with the name until hover or focus.~~
- Answered (user, 2026-12-07, about 21:18 EST): the chief of staff's two recommendations on the ten-seconds tension, "putting sizes in beat 1" and "having the tour take its first step by itself after a few seconds of no input", in the same answer: "assumptions are fine, go with your recs". Written into beat 1, "How the tour moves" and "Decided without the user".

Answered (user, 2026-12-07, about 21:06 EST), kept as a record:

- Answered (user, 2026-12-07): skipping and returning visitors: "they can skip yeah everytime you you refersh the app it restarts but obvs the neos are different for different days".
- Answered (user, 2026-12-07): how the tour advances: "scroll should progress the tour"; then the chief of staff's recommendation (scroll steps, does not scrub; a Next cue, the arrow keys and Space do the same; Skip always visible; the tour owns scroll until it ends or is skipped): "ok recs are good then" (about 21:10 EST).
- Answered (user, 2026-12-07): the phone's hidden labels: "phone i leave to you for judgement call"; decided by the chief of staff, above.
- Answered (user, 2026-12-07): the first beat: "the first beat should be like what are neos then the description and below names the daily neos then the tour contiunes".

## Where it meets the Vision

| Principle | How the tour meets it |
|---|---|
| 1. The scene is the page | The tour is the Scene; beat 1's text sits beside Earth, captions and the dim line overlay it; no card covers it. |
| 2. Data drives the scene; art dresses it | Every number in the text is NASA's or worked from it. The day's NEOs decide the names, the closest, the rock and the light's rate. Earth's direction at the rock is the Scene's, not moved for the frame. The compressed view, where used, is labeled. |
| 3. A true number is always one tap away | Beat 1 gives each NEO's Miss distance; during the tour a click on a NEO summons its numbers and holds the beat; after it the panel, the list and the dim line hold every number the cards held. |
| 4. Inform, don't alarm | "Potentially hazardous" explained in place in NASA's meaning; gold, never red; no pulsing; the "not to fear" lesson told with true numbers. The reading that the user's "the design thing ... nothing's never dangerous" is this principle is checked: principle 4 is "Inform, don't alarm" and matches. |
| 5. Spectacle beats information density | The tour is built on the prototype's three most striking frames; information waits for its moment. |
| 6. Learning happens in the scene | Each term is taught beside what it names, with links out to NASA. |
| 7. The scene always loads | Phone and reduced-motion forms above; a stored day plays the same tour, labeled; no WebGL, no tour. |

### Where it goes against the Vision, stated plainly and not resolved

1. **"sees in ten seconds what is passing Earth today, how close and how big"** ("What this is"). Answered (user, 2026-12-07, about 21:18 EST), to the chief of staff's two recommendations, "putting sizes in beat 1" and "having the tour take its first step by itself after a few seconds of no input": "assumptions are fine, go with your recs". So beat 1 names today's NEOs with each one's Miss distance and size from the first frame ("what", "how close" and "how big", in words), and a visitor who gives no input for about 5 seconds gets the first step by itself, so the NEOs come into view in 3D about 15 to 17 seconds after load without a scroll. What is left, stated and not resolved further: "sees" in the Scene comes after ten seconds, not within them (the 12-second pull-back, reversal 3); and under reduced motion there is no step by itself, so a reduced-motion visitor who never scrolls gets the day in words only. As written before the answer: beat 1 then had no sizes, and a visitor who never scrolled never saw the NEOs in 3D; the connected-system spec's Slice 10 rule 3 ("a visitor who never scrolls still gets the whole day ... not a gate") was overtaken, and is now overtaken only in part.
2. **"Not doing: Impact risk or prediction of any kind"** against "teaching them that they're not anything to be worried about" and "people think that we're destined to be hit by an asteroid any minute now, but like trying to alleviate some of that". The plainest way to reassure ("none of today's NEOs will hit Earth") is an impact prediction. The spec allows only true numbers, NASA's classification and links out, and a test bans prediction words. The lesson may land weaker than the user imagines, most of all on a close-pass day, when the closest NEO passes inside the Moon's orbit and the true number is not reassuring by itself.
3. **"Not doing: An educational library of its own: the app links out instead."** A guided tour that teaches, opening on "What are NEOs?", is close to an in-app lesson. The spec keeps it to one short description in the glossary's words, today's objects and today's numbers, and links out for everything else (what comets are, how orbits are found). A later wish to teach more in the tour would cross this line.
4. **Principle 2, "Distances are drawn in true proportion, and compressed only where the page says so".** Not broken (the compressed view is labeled), but beat 3 on a far day would be the first time the desktop's default experience shows the compressed view, against the user's "true proportions are something i love about learning about space and should be expressed". Raised as an open question; the user took the compressed view, labeled, at 21:18 ("assumptions are fine, go with your recs"). The tension stands as written.

Not against the Vision: accounts, saved objects and alerts (the tour remembers nothing); observing data; satellites; other dates (the tour is of today only); invented approach directions (unchanged).

## Testing Decisions

- A good test states external behavior through a module's public inputs and outputs and survives a refactor that changes nothing a visitor sees (connected-system spec). Rendering stays untested by automation; what was checked by eye is reported with screenshots beside the prototype's.
- **The tour module** (the one new seam): the beats come in the stated order for the far-day and close-day fixtures, at desktop and phone, with and without reduced motion; the plan for a page load always starts at beat 1 and reads nothing stored; on a page load beat 1 steps to beat 2 by itself once, at about 5 s of `tick` with no `visitorInput`, and not before; any `visitorInput` before then cancels it for the load; after `restart`, after a step back to beat 1, and under reduced motion no `tick` moves beat 1 on; a beat's timed part ends in `waiting` (beat 5's ends in `ended`), and no `tick` ever leaves `waiting`; one `stepForward` moves one beat, and a burst of scroll events inside the debounce window is one step; `stepForward` during `playing` moves on at once; `stepBack` replays the previous beat from its start and does nothing at beat 1; under reduced motion every beat's timed part is zero; `skip` reaches `ended` from every state, and the Scene state after it equals the state free exploration starts in (all of Today's NEOs, as `master` settles after its pull-back); `restart` from `ended` returns to beat 1; `panelOpened` holds and `panelClosed` resumes where it was; the pull-back beat's timed part is 12 s; beat 4 targets the closest NEO, ties by id; a zero-NEO day has no rock beat.
- **Input ownership**: wheel, swipe, Space, Page Down and the arrows go to the tour in every state but `ended`, and to the track controller in `ended`; Tab, drag and pinch never reach the tour.
- **Visibility**: during the tour, no name pills except the beat's subject; in `ended`, pills only on hover or focus on desktop and only after a tap on that object on a phone, hidden by a tap elsewhere; every HUD part `master` has is reachable in `ended`; Skip and Next are visible in every state but `ended`.
- **The light beat**: the camera pose is the same at every tick of the beat (still camera); the pulse radius equals the light distance travelled at the rate, not the camera's distance; the rate is 1x until the front passes the Moon's orbit; the clock text names the multiple at every rate (06's test, kept).
- **The rock beat**: at the default NEO-view pose Earth's projected centre is inside the viewport for every NEO of both fixture days at 1280 by 800 and 390 by 844 (extends ticket 07's in-frame test in the track module); Earth's apparent size there equals the space module's; Earth's direction is the Scene's.
- **Text and captions**: none emits "danger", "threat", "most dangerous" or "hazardous" alone (the connected-system test), and none emits an impact claim ("will hit", "won't hit", "will not hit", "safe", "no risk", "impact"); every number comes from a space-module function; beat 1's names come from the day's NEOs, nearest first; American spelling.
- **Runtime check**: screenshots of each beat on both fixture days at 1280 by 800 and 390 by 844, each beside the prototype screenshot named for it below, plus reduced motion once per size; a scroll, a swipe, Next, the arrows, Space, Esc and Skip at each beat, and a scroll after the end zooming along the Track; a reload starting at beat 1. The builder says what was not seen. A frame-rate note for beat 3's pulse on the phone-width emulation.
- Prior art: the opening module's test, the track controller's and ruler controller's tests (the wheel's step size, the stop-on-input listeners), the label layout test, the copy tests, and ticket 07's "rock in frame" test in the track module's test.

## Out of Scope

- Everything in the Vision's "Not doing": impact risk or prediction of any kind, other dates, accounts, saved objects and alerts, an educational library, observing data, satellites.
- Rewriting free exploration: no new way of moving. Clicking Earth, the Moon or a ring in the Scene to go there (the user's remark of 2026-12-07, about 19:33 EST, "thinking more of the HUD and the control of the app as clicking objects") is not on `master` and is not added here.
- Remembering that a visitor has seen the tour (the user: every refresh restarts it).
- The prototype's nearest-to-farthest list with Closer and Farther and the arrow keys at a NEO view (audit row 9, holds in part): free exploration keeps `master`'s Previous and Next.
- The rock's geometry and sunlight (ticket 17) and the drag at a NEO view (ticket 20): reused, not rebuilt.
- Changing code, tickets, `docs/VISION.md` or `GLOSSARY.md` as part of writing this spec.

## The prototype each part is judged against

The first prototype: branch `prototype-scale` at `5b93cef` (2026-12-06 17:47 EST), read with `git show prototype-scale:<path>`, never checked out in the shared checkout. Its bottom "Proto" switcher is not part of any design. Screenshots are under `docs/research/2026-12-07-prototype-against-build/shots/` (audit run of 2026-12-07 on `prototype-scale` at `5b93cef` and `master` at `7bc5a46`, headless Chromium with software WebGL). An audit row is used here only with its line in `full-audit-check.md`; table 1 row 7, table 2 row 4 and the "Opening Earth 80-85%" line are left out (wrong, wrong, not shown).

| Part | Prototype files (at `5b93cef`) | Screenshots | Check's caveats |
|---|---|---|---|
| Beat 1, what are NEOs | No prototype frame has this text. The frame is A's opening Earth (`VariantA.tsx`, `MIN_CAM_DIST`, line 34) as ticket 15 matched it; A's "Closest today" line (about 862-879, commented "Immediate 10-second summary") is the nearest precedent for naming the day at once | `full-proto-a-1280_06-replay.png` (the close Earth, 70% of the height at 24,106 km); no `master` opening frame was captured | The audit's "Opening Earth 80-85% in both" is not shown (the check). |
| Beat 2, pull-back | `src/components/Scene/prototype-scale/VariantA.tsx`: `INTRO_DURATION_SEC = 12.0` (line 35), the intro clock (line 403), drag (about 737-748), the stretch labels (about 758-767), Skip, Replay and Back to Earth (about 833-860) | `full-proto-a-1280_01-t5.png`, `full-proto-a-1280_02-t15.png`; `master`: `full-master-open-1280_01-t5.png`, `full-master-open-1280_02-t15.png`; phone: `full-proto-a-390_02-t15.png`, `full-master-390_02-t15.png` | Row 8 holds. The `_01-t5` shot is a small Earth at 0.75 LD, not a dramatic frame. In `_02-t15` A's pills overlap each other and the Earth label (row 7 wrong): not to copy. On the phone A stays in true proportion with the outer NEO clipped; `master`'s compressed phone overview is kept. |
| Beat 3, light | `src/components/Scene/prototype-scale/VariantB.tsx`: the log ring chart (line 45), `PULSE_FRAG` (line 114), "Light ETA" (line 732), "Next arrival" (line 771), Restart and "20× preview" (about 782-791); `src/components/Scene/prototype-scale/types.ts`: `LIGHT_SECONDS_PER_LD` (line 36), `PASSENGER_JET_KM_PER_HOUR = 900` (line 37) | `full-proto-b-1280_01-t5.png`, `full-proto-b-1280_02-t15.png` (camera unchanged), `full-proto-b-1280_03-20x.png`, `full-proto-b-close-1280_01-t5.png`, `run-proto-b-open-1280_01-t3.png`, `run-proto-b-open-1280_02-t10.png`; `master`: `full-master-light-1280_01-light-3s.png`, `full-master-light-1280_03-light-20s.png` | Row 2 holds in part: the glow is one software frame (weak); "thinner band" is not shown in the cited master shot. B's rings are a drawn, log-spaced chart with Earth as a lit globe (the check's "missed" line): the reason for the light-beat question (answered at 21:18). Row 10 holds. B's phone card (`full-proto-b-390_01-t5.png`) is not copied. |
| Beat 4, rock | `src/components/Scene/prototype-scale/VariantC.tsx`: `HeroAsteroid` (line 97), `DistantEarthAndMoon` (line 229, Earth at a fixed spot), `OrbitControls` (line 522), the "Standing beside" card with the two discs (from about line 542), "Nearest → Farthest" (line 631) | `full-proto-c-1280_01-t5.png`, `full-proto-c-close-1280_01-t3.png` (the two discs on a close day), `full-proto-c-1280_02-drag-right.png` (the dark side), `run-proto-c-sweep-1280_s2-after-drag-right-400.png` (Earth and Moon still in frame after a drag); `master`: `full-master-neoview-1280_01-neo-view.png`; phone: `full-proto-c-390_01-t3.png` | Rows 3, 4, 5 hold in part, row 6 holds. Craters are faint in these shots and the Moon body is not visible on the snapshot day. Earth's place in C is not its true direction. On the phone C's stepper hides Earth and the Moon: not to copy. The rock fills about half of C's frame; `master`'s is small. |
| Summoned information | `src/components/Scene/SceneLoader.tsx` on `prototype-scale`, line 471 (the "Selected NEO" card over every variant) | `full-proto-a-neo-1280_01-neo-view.png` (mid pull-back, not an overview; reached by the rail's "Inspect closest NEO") | Row 11 holds in part: the card is in `SceneLoader.tsx`, not `VariantA.tsx`. `master`'s panel is the summoned information here. |
| Captions and the dim line | The HUD prototype, branch `prototype-hud` at `3d1fd5d`: variant A (captions beside things, a dim line of controls on the bottom edge) and variant C (summoned) | its screenshots in its prototype folder | Not on this machine (`git cat-file` does not find `3d1fd5d`); not read for this spec. Its builder's report and the three-ticket proposal were not checked by a second reader. |
| Free exploration | `master` | `full-master-open-1280_02-t15.png`, `full-master-390_02-t15.png` | Table 2 rows 1 to 3 (one Track; the phone's compressed view and folded HUD; the panel and "What is drawn here") are kept. |

## Order and dependencies (a proposal for `to-tickets`)

Kept as written; the tickets as cut are in "Tickets" and [split.md](split.md) (beats 1, 2 and 5 split into a frame ticket and a beat 2 ticket; item 5 stays connected-system 20's).

1. The tour module, its controller and input ownership; beats 1, 2 and 5 with the 12-second pull-back, Skip, Next, stepping by scroll, swipe and keys, Start the tour again, reduced motion. Blocked by nothing on `master`.
2. The HUD verdict: hidden pills, the phone tap rule, summoned information, the dim line; folds 19. After 1 (the visibility rule lives in the tour module).
3. Beat 3 and the light run with a still camera, the glowing pulse at the light's distance, arrival times, the compressed-view labels on a phone (reversal 1; the pulse from 17). After 1, and after 17 lands (17 restores `master`'s pulse in the ruler layer).
4. Beat 4 and the NEO view with Earth in frame and the larger rock (reversal 2). After 17 (its rock and light rig), and before or with 20 (both touch the NEO view pose).
5. Ticket 20 as it stands, with the wheel as the user answers.

## Contradictions between sources

- **Arrival times "always on"** (the reversal, 20:58 EST) against **pills "hidden till hovered"** (the HUD verdict, 20:27 EST). Raised as an open question; answered at 21:18 (the assumption: on through the light beat and while the run plays or is paused, otherwise hidden with the name).
- **Hover-hidden labels**: tickets 16 and 19 record "Not adopted (the user's pick, 2026-12-06): ... hiding a label's distance until hover ... Do not re-propose them"; the user's 2026-12-07 verdict asks for the pills hidden until hover. The later words are taken.
- **The 6-second cap** (connected-system Slice 4, Slice 10 rule 4, ticket 15) against the 12-second pull-back (reversal 3). The later yes is taken.
- **A visitor who never scrolls** (connected-system Slice 10 rule 3: still gets the whole day, the pull-back "not a gate") against "scroll should progress the tour" and the ruled-out "tour that plays with no input". The later answer is taken; since 21:18 a visitor who never scrolls gets beat 1's names, distances and sizes, then the tour's first step by itself (not under reduced motion).
- **"Scroll in, scroll out"** in free exploration (the user's first message) against "scroll should progress the tour": kept apart by the user's 21:10 yes (the tour owns scroll until it ends or is skipped).
- **Prototype B's light ruler** was dropped by connected-system Slice 6 because it was a compressed chart; the user has since said B's frame is the reference. Raised as an open question; answered at 21:18 (compressed and labeled on a far day).
- **The "Moon label drawn twice" defect** (audit table 2 row 4) was relayed to the user as a defect and is not one (the check: one visible span and one screen-reader copy).
- **Audit row 7** says the prototype's markers are uncluttered and `master`'s overlap Earth; the check found the reverse.
- **Audit row 4** says Earth in prototype C "shows where home is"; the check found Earth at a fixed spot, not its true direction.
- **Audit row 1's** "3-4 surfaces against 8" is not like for like (the check: about 5-6 against 8), and its ticket cell understates ticket 19.
- **Audit row 5's** drag screenshot shows no Earth, where `findings.md`'s 400 px drag shot does; the two passes differ.
- **The opening Earth's size**: the audit says 80-85% in both builds, which the check found not shown; ticket 15 puts the prototype at about 94% by arithmetic and set `master` at about 85%.
- **The guided-tour wiki's reading** that "the design thing ... nothing's never dangerous" is principle 4 was not checked there; checked here, it matches.
- **`GLOSSARY.md`** lists "Tour" to avoid for the **Track**; the user's word for this feature is "guided tour". Kept apart here; a glossary entry is `domain-modeling`'s.

## Not verified

- The HUD prototype (`prototype-hud` at `3d1fd5d`) was not available on this machine and was not read or run; what its captioned variant's "dim line" holds is taken from the HUD wiki page and the audit wiki's summary of an unchecked report.
- The user's answers of 21:06 and 21:10 EST are as relayed by the chief of staff; the updated wiki page was not read.
- Neither prototype nor `master` was run for this spec. Screenshots were looked at for the three moments (A's replay frame, B at 5 s on desktop and phone, C on both days) and `master`'s overview; the rest rests on the audit, its check and `findings.md`.
- That beat 1's block (heading, description, up to about ten names, each with its distance and size) fits beside an Earth at 85% of the height at 1280 by 800, and under it at 390 by 844, without touching Earth's disc: not measured.
- That the compressed view at the Today stop frames the pulse crossing the Moon's orbit legibly on a far day: inferred from ticket 10's Earth share (at least 15% of the shorter side), not seen.
- That a 0.4 s debounce makes one trackpad flick one step on real hardware, and that the 1x-then-day-pace rule reads well: defaults, untested.
- Whether a camera pose exists for every NEO of both fixture days that keeps the larger rock and Earth both in frame and clear of the caption at 390 by 844: assumed from prototype C's desktop frames; the test in "Testing Decisions" is where it is found out.
- The state of tickets 17 to 21 is as committed on `master` at `e568492`; another agent is editing those files now.
