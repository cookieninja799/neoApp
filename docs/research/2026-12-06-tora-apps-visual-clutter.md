# How tora-apps manages visual clutter, and what neoApp could take

Researched 2026-12-06 (about 21:30 EST) at the user's request: "can you send a research agent to study this portfolio site so we can bring in inspiration on how to manage visual clutter? https://tora-apps.pages.dev/". Candidates only: nothing here is decided, and no ticket or code was edited.

## What was seen and what was inferred

- **Read from source (2026-12-06):** the whole page, fetched with curl from https://tora-apps.pages.dev/ (one HTML file, 98,504 bytes; the CSS, the markup and the Three.js script are inline). Every CSS and layout claim below cites a line of that file and is read, not seen. Line numbers refer to the fetched copy.
- **Rendered, but only the intro:** headless Chromium (`/usr/bin/chromium`, software GL) screenshots at 1280 by 800 and 390 by 844, once with an 8 s and once with a 40 s virtual-time budget. All four show only the opening particle field on black with faint scan lines: no title, no corner brackets, no lamp, no list. The page holds on its intro until a person taps its "TAP TO ENTER" gate (`index.html` line 1277, 1419), and a command-line screenshot cannot tap or advance the animation clock. So **I did not see the room view, the heads-up display (HUD), the work list or any phone layout rendered.** Everything about them is inferred from source.
- **Not looked at:** the pages the site links to. The only outward links are to App Store listings and three small sibling tools (`shigodeki-mac.pages.dev`, `shigodeki-windows.pages.dev`, `kantan-pdf.pages.dev`), to `musmus.main.jp` and to `https://x.com/tora_apple`. Those are other products, not more of this site's layout, so I did not study them.
- **neoApp side:** read from `docs/` only (tickets 14, 16 and 18 under `docs/plans/connected-system/issues/`, the gap list and the scale note). I did not open http://localhost:3000.
- The site is in Japanese (`<html lang="ja">`). Nothing was translated by a service; the few strings quoted are my reading.

## What kind of site it is

A portfolio of six small apps, shown as a dark 3D "server room" with one lamp. A visitor aims the lamp's light at the word GAMES or TOOLS, and a framed list opens (source comment, lines 15 to 19; markup, lines 178 to 210; works data, lines 250 to 261: two games, four tools). It is a very different job from neoApp (a data-dense Scene), so the lessons are about restraint and layering, not about copying the look.

## Findings: what it does about clutter

Each finding: the technique, the source, and how sure I am (S = read in source, I = inferred).

1. **A three-value palette, written down.** The design brief in the file's first comment (lines 15 to 19) says: only black `#000`, white `#f4f4f4` and grey `#8a8a8a`; white is made to glow instead of adding colours; only the work thumbnails carry real colour. Tokens at line 28 (`--bg`, `--ink`, `--dim`). Hierarchy is made by white versus grey, not by hue. (S)
2. **One focal element, everything else is thin.** The HUD is four hairline corner brackets (lines 49 to 53, 1 px borders), a title top left (line 54), two small text links top right (lines 58 to 62), a numeric readout bottom left (line 63) and one hint line at bottom center (line 67). All text is 10 to 14 px except the title (18 px). The only big thing on screen is the 3D room. (S for the rules; I for how it looks together.)
3. **A hint that goes away once used.** The bottom hint ("drag the lamp or tap the words") gets class `dim` and fades to opacity 0 on the first touch (`dimTip`, line 1036; CSS line 69). The charge meter exists in the DOM but is at opacity 0 until the lamp actually hovers a word (lines 70 to 71, 1351 to 1352). Instructions and meters appear only when they are useful. (S)
4. **The HUD leaves when a dialog arrives.** Opening a list adds `off` to the HUD (line 949; CSS lines 46 to 48: opacity 0 in 0.4 s and pointer events off), and it returns when the list closes (line 988). Only one layer of chrome is ever on screen. (S)
5. **Phone: remove, do not shrink.** At 620 px wide and below, the readout is `display: none`, the tagline beside the title is `display: none`, the credit line is re-centered and drops to 9 px, and the top-right gap tightens (lines 154 to 165). The "likes" label text is hidden and only the count stays (line 139, comment: so the work name does not wrap). The grid drops to one column at 860 px (line 153). The phone keeps the same layout with less in it. (S)
6. **Progressive disclosure inside a card.** Each work card shows a thumbnail, a name, one line and a link. The longer "why I made it" text is behind a small "WHY I MADE IT" toggle, collapsed by default, opened with a `grid-template-rows: 0fr to 1fr` transition, with `aria-expanded` (lines 110 to 122, 877, 888). One line of text is always visible, the rest is one tap away. (S)
7. **The list is a framed sheet over a dark scene, not a card on top of the picture.** The list takes the whole viewport (`min(1180px, 100vw - gutters)`, line 76), has a solid `#030303` background and a faint 40 px grid (line 78), and the room behind it is out of play (the HUD is off). A sticky header (line 85) keeps the title and a "back" button on screen while the cards scroll, so the back control never has to be hunted for. The Escape key closes it (line 993). (S)
8. **Hover reveals extras and does not occupy space.** The corner ticks on a thumbnail, the sweep line and the thumbnail zoom exist only on hover or focus (lines 98 to 106); at rest a card is a border, an image, a name, a line and a link. (S)
9. **Motion is slow, single-axis and sparing.** A 0.7 s clip-path wipe opens the list (line 78), the gate text "breathes" in opacity (line 43), cards fade up 12 px over 0.5 s (line 94). No bouncing, no simultaneous motion in several places. `prefers-reduced-motion` stops the gate pulse, the wipe, the card fade and the hover sweep (lines 45, 174); a JS flag `reduce` also exists (line 229). I did not check what the flag changes in the 3D part. (S)
10. **Decoration is separate from content, and cheap to remove.** Scan lines (`.scan`, line 25) and a dark vignette (`.veil`, line 24) sit on top at `pointer-events: none`. They add mood but also a little visual noise; this is the part least worth copying. (S)
11. **Cost is capped.** Pixel ratio is capped at 1.75 in the main canvas (line 288) and 2 in a second one (line 1383), and a `visibilitychange` handler exists (line 839; I did not read what it does). Not clutter, but it keeps the effects smooth. (S)
12. **Typography discipline.** Three families, each with one job: a wide display face for the title and the one big list heading, a Japanese gothic for body text, a monospace for numbers (line 20 of the brief, `--disp`, `--goth`, `--mono`). The numbers use `font-variant-numeric: tabular-nums` (line 63) so a changing readout does not jitter. (S)

## What these do not teach

- tora-apps shows six items. neoApp may show dozens of NEOs at once, so "fewer things" is not available; tora-apps has no crowding case, no label-collision problem and no data panel. For those, ticket 14's own layout function is the answer, not this site.
- Its HUD is decorative. neoApp's HUD carries facts a kid must read (the distance, what is drawn larger than true), so some of what tora-apps removes cannot be removed here, only folded or moved.

## neoApp today, from the docs (not re-measured)

- Phone: the readout and the legend took about a third of the screen, and the legend overlaps the stop buttons (gap list, "Worse for a kid or layman"; ticket 16, "What is true now"). Ticket 16 already specifies a compact readout top left, a stops column on the right, a phone-only folded legend ("Key") and a 211 px phone budget.
- NEO view: the HUD card covers about 8% of the rock on desktop and about 15% on the phone (ticket 18, defect 1, the coordinator's figures).
- Labels: none in the Scene except Earth (under 2 px) until ticket 14 lands.

## Ranked candidate changes for neoApp

Ranked by how much clutter each removes for its size, and by how well tora-apps shows it working. "Size": S is under a day for one builder, M is a ticket's worth, L spans several tickets.

1. **Hide a tip or meter until it is needed, and fade the hint after first use.**
   - tora-apps: the hint dims on first touch; the charge meter is invisible until the lamp is on a word (findings 3).
   - neoApp would: show the "drag to move along the track" hint and the track position meter only until the first scroll or drag, and show the ruler controls (ticket 06) and the distance control (ticket 10) only at the stops where they apply, not at all stops. Keep every fact reachable.
   - Ticket: 16 (the HUD slots it lays out). Size: S to M.

2. **Phone removes, desktop keeps: a rule, not a shrink.**
   - tora-apps: below 620 px the readout, the tagline and a label's text are hidden outright and the rest keeps its size (finding 5).
   - neoApp would: state per HUD part whether it stays, folds or is dropped on a phone, in one table in ticket 16, and add the tora-apps habit of removing a label's words and keeping its number (for example "0.3 LD" without "light takes 0.13 s" at Today on a phone, the long line one tap away). Fits the already-agreed phone-only legend fold.
   - Ticket: 16. Size: S (a table and a few classes, on top of 16's work).

3. **One layer of chrome at a time: hide the HUD when a panel is open.**
   - tora-apps: the HUD fades out when the list opens and returns on close (finding 4).
   - neoApp would: when the NEO panel (or the phone's Key sheet) is open, fade the readout, stops column and legend to opacity 0 with pointer events off, and restore on close, instead of laying everything out so nothing overlaps. This is the cheapest way to guarantee "no two HUD parts overlap" in ticket 16's runtime check. It must not hide anything a person needs while the panel is open (the readout's distance is probably fine to hide; the Back control is not).
   - Ticket: 16. Size: S.

4. **Keep the thing the screen is for clear: size the card from a budget, not the other way round.**
   - tora-apps: one big element in the middle, with chrome as hairlines at the edges (finding 2, 7).
   - neoApp would: treat a NEO view's card as a fixed-height strip with a written pixel budget at each size, and make everything past the budget a collapsed toggle (finding 6's pattern: one line visible, the rest behind a button with `aria-expanded`). Ticket 18 already prefers "a pure rule pinned by a test with the card's budget as a constant"; this adds "and the card's overflow folds, not wraps" for the phone, where it now wraps to many lines.
   - Ticket: 18 (the card's inner layout and length), with 16 placing it. Size: M.

5. **Progressive disclosure for the NEO card and panel: one line, then "More".**
   - tora-apps: "WHY I MADE IT" is a small bordered toggle that opens an animated drawer (finding 6).
   - neoApp would: in the NEO view card, show the name, Miss distance and speed (with their `NASA` tags) and keep "What is drawn here" and the Earth sentence behind one small toggle, closed by default, `aria-expanded`, and open it automatically only under reduced motion if the facts would otherwise be unreachable. Facts stay, only their default state changes.
   - Ticket: 18 (card contents), touching `copy.view.ts`. Size: S to M.

6. **Colour restraint as a written rule.**
   - tora-apps: the brief states the palette at the top of the file; hierarchy comes from white versus grey (finding 1).
   - neoApp would: add a short HUD palette note (text, dim text, one accent, gold only for Potentially hazardous as ticket 14 already says) so new HUD parts follow it, and check the existing HUD against it. neoApp's Scene already uses gold for the hazard halo, so this is mostly writing down what exists.
   - Ticket: new (a style note, or a line in ticket 16's acceptance). Size: S.

7. **A sticky header that keeps one control always in the same place.**
   - tora-apps: the list's header with its back button stays at the top while content scrolls (finding 7).
   - neoApp would: keep "Back to Earth" and Skip in one fixed place at every stop (the stops column or the title card), so a card that grows never pushes them. Supports ticket 18's "Back to Earth" check and ticket 16's placement.
   - Ticket: 16. Size: S.

8. **Tabular numbers and a three-job type system.**
   - tora-apps: monospace for numbers with tabular figures, a body face and one display face (finding 12).
   - neoApp would: apply `font-variant-numeric: tabular-nums` to the live distance and light-time readout so it does not jitter while the camera moves (a small readability win, not a clutter one). Check whether it already does.
   - Ticket: 16 (the readout). Size: S.

9. **Hover or focus reveals secondary detail on a NEO label.**
   - tora-apps: corner ticks and the sweep exist only on hover or focus (finding 8).
   - neoApp would: show a NEO label as a name only, and reveal "1.8 lunar distances" and the "Closest" tag on hover, focus or the nearest few. On a phone, which has no hover, this does not apply; show the name only and the number for the nearest NEO. This lowers label width and so reduces overlap before ticket 14's layout function has to hide anything.
   - Ticket: 14. Size: S to M. (Check it against ticket 14's decision that a label shows the distance; that wording is the user's to confirm.)

10. **Do not copy: scan lines, vignette and glow.**
    - tora-apps: decorative overlays (finding 10).
    - neoApp would: not add them. They are mood, not clutter control, and neoApp's audience needs the picture and numbers clear. Listed so nobody proposes them later.
    - Ticket: none. Size: none.

## Open questions for the user (not decided here)

- Is hiding the whole HUD while a panel is open (candidate 3) acceptable, given the vision's wish to keep the distance in view? tora-apps can do it because its HUD carries no facts.
- Should a label's distance show only on hover and focus (candidate 9)? That changes what a kid sees without touching anything.

## Sources

- https://tora-apps.pages.dev/ , fetched and read 2026-12-06 (HTML, inline CSS and JS).
- Screenshots (intro only), scratchpad of this session: `/tmp/claude-1000/s/037022273181/scratchpad/tora/d1.png`, `m1.png`, `d2.png`, `m2.png`. These are not kept in the repo.
- neoApp: `docs/plans/connected-system/issues/14-names-in-the-scene.md`, `16-readout-declutter.md`, `18-neo-view-clear-rock-and-honest-control.md`; `docs/agents/wiki/prototype-gap-list-2026-12-06.md`; `docs/agents/wiki/scale-and-wow-factor.md`.
