# How tora-apps.pages.dev keeps a full-screen scene uncluttered

Researcher findings, 2026-12-06, for the tenth chief-of-staff session. Question (the user's): study this portfolio site "so we can bring in inspiration on how to manage visual clutter". Tickets this adds to: [14](../plans/connected-system/issues/14-names-in-the-scene.md), [16](../plans/connected-system/issues/16-readout-declutter.md), [18](../plans/connected-system/issues/18-neo-view-clear-rock-and-honest-control.md). Checked against [VISION.md](../VISION.md).

**Relation to earlier files.** [2026-12-06-tora-apps-visual-clutter.md](2026-12-06-tora-apps-visual-clutter.md) (two earlier passes by other researchers) already sits at the default path; this is a separate, Playwright-measured pass kept beside it, not a replacement.

**Method.** Loaded `https://tora-apps.pages.dev/` on 2026-12-06 in headless Chromium (software GL, so animation was slow; measurements are CSS pixels, not timings). Viewports 1280x800 and 390x844 (phone at device scale 1 in the final run). Read its single HTML file (CSS and inline module JS) and measured computed styles with a script. Nothing was submitted or signed in to. Requests went to the site, Google Fonts and jsDelivr only. Everything below is described in my own words. "Saw" means in a screenshot or a measurement I took; "infer" means my reading of why. The Japanese copy is not reproduced. Scratch screenshots (not committed, 18 files) are in `/tmp/claude-1000/s/733557415051/scratchpad/tora-research/`; two are committed here: [desktop](2026-12-06-tora-apps-visual-clutter/desktop-2-room.png) and [phone](2026-12-06-tora-apps-visual-clutter/phone-2-room.png) (the room view, no third-party artwork).

## What the site is (saw)

A personal portfolio of six app and tool pages, in Japanese, built as one full-screen WebGL scene (three.js, bloom pass) of a wireframe room with a lamp. The page itself never scrolls (`html, body` are `overflow:hidden`). A fixed-position HUD sits over the scene. The visitor aims the lamp, or taps the words GAMES and TOOLS drawn inside the room. A fly-in animation then opens a bordered full-screen "sheet" (a dialog) holding the cards, which scrolls inside itself. A Back button, or Escape, returns to the room. The whole page is black, white and grey. So it is structurally close to neoApp: a scene that is the page, chrome laid over it, and detail one tap away.

## Techniques, with measurements

### 1. The HUD is edge-hugging and the middle is left empty (saw)

In the room at 1280x800 the HUD is 13 visible text elements: a title and tagline top left, two small links top right, a two-line readout bottom left, a credit bottom right and one instruction line bottom center. Everything sits in a 14 to 34 px margin: four 22 px corner brackets at 14 px, text at 34 px (desktop) or 20 px (phone). The scene occupies the middle with nothing over it. At 390x844 it is 9 text elements, about 15 words in all. All of it is in the top 60 px and bottom 60 px of the screen, and the middle 724 px is scene only.

- Where: the room, both sizes (screenshots linked above).
- Maps to: 16 (the user's prototype also kept the center free; this is a second example of the same rule, with numbers). Phone budget for neoApp's HUD: this site spends about 14% of the screen height (top and bottom bands) at the room view; ticket 16's 211 px (25%) budget is looser than that.

### 2. The phone drops whole items instead of shrinking them (saw, in CSS)

At 620 px and below the two-line instrument readout and the tagline are `display:none`; the credit shrinks from 10 to 9 px and re-centers; the links tighten their gap (22 to 16 px). Desktop 13 text elements become phone 9. Nothing is stacked or wrapped to fit.

- Where: the `@media (max-width:620px)` block; confirmed by element counts above.
- Maps to: 16. neoApp's legend fold on a phone is already this idea; the readout line "light takes ... to reach it" and any second-level caption are candidates to drop (not fold) on a phone. Infer: dropped items must still be available at one tap (principle 3).

### 3. One thing at a time: the HUD is switched off while a detail view is open (saw)

When a list opens the state machine goes room, startle (0.6 s), fly (0.75 s), open; the `hud` gets `opacity:0` over 0.4 s with `pointer-events:none` on all its children. It returns, over 0.4 s, when the visitor goes back. While a list is open, the only chrome is the list's own frame and header. Closing runs 0.65 s.

- Where: `openWord` and `landed` in the page script; the list screenshots show no HUD behind the sheet.
- Maps to: 18 and 16. At a NEO view, neoApp could hide the track readout, legend and stops while the card is open, or let the readout shrink to one line. Conflicts to check: the readout carries true numbers (principle 3), so hiding it must leave a one-tap way back to it. Also the Distances control must stay honest (ticket 18's second defect), so do not hide it instead of fixing it.

### 4. A hint that goes away once used (saw in code, partly in screenshot)

The bottom-center instruction line is 14 px; the first drag or tap sets a flag that fades it to opacity 0 in 0.6 s, and it does not come back that visit. A progress meter shares the same slot and appears (0.2 s) only while the lamp is lit on something.

- Where: `dimTip`, the `.tip` block; the instruction is visible in both room screenshots.
- Maps to: new (no current ticket). neoApp's "how to look around" or legend-first-line text could show on the first visit and fade after the first interaction. Infer: the legend's first line (must stay, ticket 16) is a different case; this is for orientation hints only.

### 5. A tight palette and type scale (saw, measured)

The room uses 2 text colors (#f4f4f4 and #8a8a8a) and 5 sizes (9/10 to 18 px) on the phone, 6 on desktop. The list adds white, a light grey and a 75%-white, so 5 text colors in all, and 9 sizes on desktop (86, 28, 22, 17, 14, 13, 12, 11, 10.5), with the 86 px heading the only big one and everything else 10.5 to 28 px. Hierarchy is carried by color step (bright for what to read, dim for labels) and by monospace for numbers, not by boxes. The header comment of the page states the rule: black, white and grey only, with the work images the only true colour. (I did not check contrast ratios; dim grey #8a8a8a on black is about 6:1 by my arithmetic, infer.)

- Where: computed styles on every visible text element, list and room.
- Maps to: 16 and 14. Labels in the Scene (14) could use two steps (name bright, distance dim) instead of a pill with a border, a dot and a tag. neoApp's HUD uses many more accents (gold halo, rings, amber, sky blue in the prototype); this suggests keeping color for the data (hazardous gold, closest) and greys for chrome. Vision principle 4 (calm) agrees.

### 6. Detail is a disclosure: the label is always there, the text is not (saw)

Each card carries a small "why I made it" button (10.5 px, 124x23 px) that opens one paragraph below it. The paragraph animates its row height from 0 to about 151 px on phone over 0.3 s (CSS grid row `0fr` to `1fr`), and the button's plus turns to a minus. `aria-expanded` is set (saw: "true" after the click). Other cards do not move (saw, desktop screenshot).

- Where: every card, list view, both sizes.
- Maps to: 18 and 14. The NEO card's "What is drawn here" and the working note (ticket 18 lets the builder move it under the heading) fit this pattern exactly: heading always visible, text opens on tap, `aria-expanded`, height animation about 0.3 s. neoApp's legend "Key" fold (16) is the same pattern. The tap target is too small (see below); neoApp must make it 44 px.

### 7. Hover and focus reveal decoration, never information (saw)

On hover or keyboard focus a card gets two 14 px corner brackets (0.25 s), the image scales to 1.035 (0.7 s), and a light bar sweeps once (0.9 s). The card's text and its link are visible without hover. On a phone, with no hover, those effects do not appear (saw in the phone screenshots).

- Maps to: 14. A NEO label could brighten and grow on hover or focus, but must show its name and distance without it. New, small. Infer: neoApp is touch-first for kids, so any reveal that needs hover is out.

### 8. Cards: few, large, one column on a phone (saw)

Desktop: 2 columns, each card 531x456 px, gap 33 px, padding 38/40 px, with 02 or 04 shown in a counter. Phone: one column, card 318x342 px, gap 18 px, padding 20/16 px. A sticky header keeps the title, the count and the back button while the sheet scrolls (saw in the scrolled screenshot). The list has only 2 and 4 items, so the site never faces crowding.

- Maps to: ticket 14's crowding rule, loosely. Its "+N nearby" and hiding of low-priority labels is the neoApp answer to what this site avoids by showing 2 to 4 items. Do not read this as proof a dense layout works; it does not test that.

### 9. Motion is slow and short in total, and it is tied to a state change (saw in code, timings not measured live)

Fade 0.4 s (HUD), 0.6 s (hint), sheet reveal 0.7 s with a cubic ease, card fade-up 12 px over 0.5 s, why-text 0.3 s, hover 0.2 to 0.35 s. Reduced motion turns off the gate pulse, the sheet transition and the card fade, though the three.js intro and the lamp motion check a `reduce` flag only partly (infer from 4 hits for `prefers-reduced-motion` or `matchMedia` in the file). The site spends its spectacle on the transition, not on the resting view: the room at rest is still apart from the lamp.

- Maps to: 15 (opening). Infer: a quiet resting HUD with the show happening during a state change is a rule neoApp can adopt without touching VISION principle 5 (spectacle beats information density; it never beats a true number).

### 10. Safe-area and fixed offsets (saw in CSS; neoApp side from a grep)

Every corner element is placed with `max(14px, env(safe-area-inset-*))` or the same plus an offset, and the viewport meta has `viewport-fit=cover`. A grep of `/home/cookieninja/Projects/neoApp/src` for `safe-area` returned no hit, so neoApp's HUD does not use these insets today (I did not check the `viewport` meta). New: phones with a notch or a home bar can cover the stops row.

## What does not transfer, and why

- **A live readout.** The site's readout is two static lines (azimuth, pitch) that it can hide with no loss. neoApp's readout holds the true numbers of the day; principle 3 means anything hidden must stay one tap away, and the track stops are controls, not decoration.
- **Detail on a separate sheet that replaces the scene.** The site's list covers the scene entirely. neoApp's NEO view and card must keep the rock in view (ticket 18), so a full-screen sheet is the wrong answer there. The idea that carries over is "one thing at a time", not "cover everything".
- **Few items.** 2 and 4 cards per list is not a crowding test; day-to-day neoApp has a dozen NEOs and a close-pass day can stack them.
- **The look.** Scan lines (a 3 px, 3.5%-white overlay), a vignette (70% black at the edges), glow, bloom and letter-spaced caps are a sci-fi mood. Against principle 4 (inform, don't alarm) and the kid and layman audience, the scan lines and glow add noise; they are not recommended. The 9 to 12 px dim-grey labels are also hard for a child to read.
- **Small targets.** The "why" button is 124x23 px, the X link 88x28, the sound toggle 42x28 and the credit 65x13 (phone). Only Back (98x45) clears 44 px. Do not copy this.
- **Narrow audience assumptions.** The site is a portfolio read by adults on a phone or a laptop; it needs no explanation of its own terms. neoApp must explain terms where they appear (principle 6), which costs words the site never has to spend.

## Candidate changes, ranked (none decided; the user picks)

1. At a NEO view, hide or reduce everything but the card, the Back control and a one-line readout, so the rock has only one overlay (feeds 18 and 16; check principle 3: the true distance stays one tap away).
2. Make the card's "What is drawn here" a disclosure (always-visible heading, text opens on tap, `aria-expanded`, about 0.3 s height animation), as the site does for its "why" text (feeds 18).
3. On a phone, drop (not fold) the second-level readout lines (the light line, the second caption) and keep the first; a budget of one top band and one bottom band, the middle only the Scene (feeds 16).
4. NEO labels in two grey-or-white steps: the name bright, the distance dim, color only for hazardous gold and the closest tag; no pill border on a phone (feeds 14).
5. Orientation hint that fades after the first drag or tap and stays gone for the visit (new).
6. Use `env(safe-area-inset-*)` with `viewport-fit=cover` for every corner HUD part (new; needs the viewport meta checked).
7. Hover and focus may add decoration (brackets, a small scale) to labels and stops, never information; nothing depends on hover on a phone (feeds 14).
8. Keep the whole HUD's resting state still and spend motion on transitions only (touches 15).

## Not checked

- The WebGL in-scene text (GAMES and TOOLS on the wall) is drawn in the canvas, so I did not count its tap target; the real tap and lamp-drag interaction was not driven (I opened the lists through the site's own hidden keyboard buttons, which call the same open function).
- Live animation timings (software GL ran slowly; the times above are from the CSS and script constants).
- Contrast ratios, tap-target size in the room view of the in-scene words, and screen-reader behavior.
- Slow-network and no-JS behavior; sound (muted).
- How the site behaves in landscape phone widths (the CSS has a rule for short heights; I did not run it).
- Whether the site changes after 2026-12-06.
