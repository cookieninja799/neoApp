# neoApp against the awwwards skill

Audited 2026-12-08, about 00:45 to 01:05 EST, by the Researcher (Claude Fable 5.2) on the main PC, on `master` at `c2148ba` (connected-system 17 is in). The procedure is the skill's "Reviewing an existing site": `references/15-audit.md`, then the sheet in `references/01-scoring.md`, read through `NEOAPP.md`. The scores are my judgment of what a jury would give; the numbers under "Measured" are measured.

## The answer

**Predicted score today: 5.6 out of 10.** The skill's table calls anything under 6.0 "not submittable". An Honorable Mention starts at 6.5.

| Criterion | Weight | Score | Why, in one line |
|---|---|---|---|
| Design | 40% | 5.3 | The Scene is ringed by a dashboard: one default typeface with no scale, eight bordered boxes, and visible accidents at both sizes. |
| Usability | 30% | 5.4 | Everything works by keyboard and nothing overflows, but the cold load misses the budget, phone tap targets are small, and "still" under reduced motion is not still. |
| Creativity | 20% | 6.4 | The idea is real and unusual. No single moment is staged well enough to be the one a visitor describes afterwards. |
| Content | 10% | 6.5 | The copy has a calm, exact voice. Outside Earth, the imagery is dots, lines and a mostly black rock. |

**The concept is not the ceiling.** "Today's rocks, at true scale, from NASA's feed, with every number marked NASA or drawn" survives with all animation removed, which is the skill's test for a concept. The ceiling today is art direction and staging: the app shows its idea as a control panel around a diagram.

**Top fixes, by leverage:**

1. **Stage one signature moment: the pull-back in which Earth shrinks to "smaller than a pixel".** Today it runs for 6 seconds behind 20 controls. Guided-tour 01 and 02 cover this.
2. **Give the overlay an art direction.** A type system (roles, a scale, a face for numbers) and far fewer boxes. Guided-tour 03 covers the clutter. No ticket covers the type and colour system.
3. **Make the view from a NEO the payoff it describes.** Today the rock is mostly unlit and Earth is off screen. Guided-tour 05 and connected-system 22 and 23 cover most of it.
4. **A small developer bundle no ticket covers:** the phone pixel-ratio cap and the reduced-motion frame loop are computed and never applied, Earth keeps turning under reduced motion, there is no skip link, no share image, a default 404, and a layout shift on phones.

**Predicted after those four: about 6.7** (Honorable Mention range). Reaching 7 would need art direction beyond what any open ticket describes. One input to this is missing: frame rate could not be measured on this machine (see "Not measured").

## Measured

Production build (`npx next build --webpack`, `npx next start -p 3051`) unless a row says dev. Browser: Playwright's Chromium 1248, driven by `chrome-devtools-axi` 0.1.46.

| What | Result | Skill's target | Verdict |
|---|---|---|---|
| LCP, cold cache, phone 390 by 844, Fast 3G, CPU 4x | 3.80 s | under 1.5 s | fails |
| LCP, warm cache, same throttle | 0.96 s | under 1.5 s | passes |
| First paint, cold, same throttle | 2.11 s | none given | |
| 3D code finished loading, cold, same throttle | 5.6 s | none given | |
| Earth's texture finished loading, cold, same throttle | 10.4 s | none given | Earth cannot be drawn textured before this |
| First paint, desktop, no throttle | 0.83 s | none given | |
| CLS, phone, both runs | 0.07 | under 0.05 | fails |
| First-view transfer | 913 KB, 14 requests, no third party | under 3 MB | passes |
| JavaScript, compressed | 414 KB | under 250 KB | fails |
| Font | 48 KB, one file, self-hosted by `next/font` | under 150 KB | passes |
| Largest asset | `earth-blue-marble.png`, 435 KB | none over 500 KB | passes, but it is a PNG |
| Lighthouse, mobile: Accessibility, Best Practices, SEO | 100, 100, 100 | 100, 95, 95 | passes |
| Console on load | no messages | empty | passes |
| Horizontal overflow at 320, 390 and 1440 wide | none | none | passes |
| Tap targets under 44 px high, phone 390 | 10 of 13 visible (23 to 36 px) | none | fails |
| Text size, phone 390 | 571 of 612 visible characters at 12 px or smaller | body at 16 px | fails |
| Draw calls per frame, Today stop, desktop (dev) | about 47 (94 over two frames), 16,400 triangles | under 100 | passes |
| GPU memory after visiting all six NEO views (dev) | geometries 15 to 21, then flat; textures 22, flat | must stabilize | passes |
| Reduced motion: frame loop mode (dev) | `always` | scene frozen | fails |
| Reduced motion: objects moving while idle (dev) | Earth, the Moon, the Moon's orbit group | none | fails |
| Canvas pixel ratio on a phone with ratio 3 (dev) | 2 | 1.5 | fails |
| Skip link | none | first Tab stop | fails |
| `og:image`, `theme-color`, canonical | none | present | fails |
| 404 page | Next's default, no way back ([shot](shots/d-16-404.png)) | in the site's own design | fails |
| Headings and landmarks | one `h1`, one `h2`, one `main`; no `nav`, no `footer` | | acceptable for one screen |

Lighthouse's one accessibility failure: the six rock labels' accessible names do not contain their visible text (`label-content-name-mismatch`); visible "14.2 LD", name "14.2 lunar distances".

### Not measured

- **Frame rate.** This machine has no GPU a browser can reach from WSL. Headless Chromium drew with SwiftShader at 1.6 to 2.5 frames a second with bloom on and 11 to 16 without; a headed window drew with Mesa llvmpipe at 4.4 to 4.8. Those are software renderers and say nothing about a real device. The 60 fps row is scored at 5 for that reason, not because the Scene is slow.
- **INP.** No interaction trace was taken.
- **Lighthouse Performance score.** The tool's `lighthouse` command reports accessibility, best practices and SEO only.
- **The opening on a cold visit, frame by frame.** I caught the pull-back only by replaying it from the Earth stop ([shot](shots/d-15-pullback-mid.png)).
- **Safari, Firefox, a real phone, a screen reader.**

## What I saw

**Landing frame, desktop** ([shot](shots/d-02-today-production.png)). After the pull-back the visitor rests on a dark field with a thin ring, six dots with name pills, and the line "Earth (smaller than a pixel from here)". Around it sit eight bordered boxes holding more than 20 controls. This is the frame a juror judges, and it reads as a monitoring tool. The most beautiful thing in the app, Earth, is not in it.

**Earth stop** ([desktop](shots/d-03-stop-earth.png), [phone](shots/m-02-earth.png)). The globe is good: real texture, soft atmosphere, a lit limb. Three faults sit on top of it. The three ring labels are drawn on one spot and overprint each other. A ring seen edge-on cuts a hard line across the screen. Small points of light show inside Earth's disc; they look like stars drawn in front of the globe (cause not confirmed).

**Moon's orbit and Closest NEO stops** ([Moon](shots/d-04-stop-moon.png), [closest](shots/d-05-stop-closest.png)). Honest and quietly striking: Earth is a speck inside the Moon's orbit, then nothing. This is the concept working. It is drawn with one-pixel lines and dots, so the wonder depends on reading the numbers.

**View from a NEO** ([desktop](shots/d-06-neo-view.png), [with the explanation open](shots/d-07-neo-view-what-is-drawn.png), [phone](shots/m-03-neo-view.png)). The caption is the best sentence in the app: Earth "looks about 1/4th as wide as the full Moon does from your backyard". The picture does not deliver it. The rock shows mostly its unlit side, near-black on near-black. Earth is not in the frame ("Earth is off screen, 55 degrees to the left"). On desktop the pill that points to Earth is hidden behind the Distances box. Opening "What is drawn here" cuts the caption's second line in half. On the phone the overlay covers the lower half and a pale line crosses the rock.

**Light speed** ([1x](shots/d-08-light-speed-1x.png), [110x](shots/d-09-light-speed-110x.png), [the end](shots/d-10-light-run-end.png)). At 110x, chips reading "light takes 18 s to reach it" appear as the light front passes each rock. That is an original, teachable interaction. The light front is drawn exactly like the fixed distance rings, so it is hard to tell which circle is the light. When the run ends the chips vanish and nothing marks that it finished.

**Compressed distances** ([desktop](shots/d-11-compressed.png), [phone default at 320](shots/m-04-320-default-compressed.png)). The most attractive frame: Earth is visible with rocks around it. It is the phone's default. All six rocks appear to sit on or near one ring; I could not confirm from the picture that their order by distance is kept, as the control says. At 320 wide two of the six rocks have no label in view.

**Today stop on a phone, true distances** ([shot](shots/m-01-today.png)). Six pills stack in a pile over the centre, crossing each other's leader lines, with the top third of the screen empty.

**List and panel** ([list](shots/d-12-list-panel.png), [panel](shots/d-13-neo-panel.png)). Complete and careful: every number is tagged, every term can be expanded. Visually it is cards inside cards with a NASA badge on every row (seven on one rock's card).

**Keyboard.** Every control is reachable and shows a designed sky-blue ring. `[`, `]`, Space and Esc move the Track. The first six Tab stops are the rock pills inside the Scene, then the list button at top right, then the left column: not the visual order. PageDown and the arrow keys do nothing unless the slider has focus.

**Reduced motion** ([shot](shots/d-14-reduced-motion-earth.png)). The page opens on the Today stop with no pull-back, moves between stops are cuts, bloom is off, and every rock shows its light time as a still chip. That is designed, not bolted on. Two gaps: Earth and the Moon keep turning, and the light-speed control is removed with no button in its place.

## Scores, row by row

### Design, 5.3

| Row | Score | Evidence |
|---|---|---|
| Type system | 4.5 | One family, Inter, at default weights (`src/app/layout.tsx`). Sizes in use: 9, 10, 11, 12, 14, 16, 18 and 24 px, picked per component with no ratio. The only hierarchy is the one large distance number. |
| Colour | 6.5 | Restrained: navy field, slate ink, sky accent, amber. Contrast passes. The sky accent carries five jobs (NASA tag, selected stop, link, focus, slider). `globals.css` still holds an unused light theme from a component kit. |
| Layout | 5.5 | The rule "nothing over Earth" is held on desktop. The price is a frame of same-looking boxes on three sides. |
| Detail | 5.5 | Focus rings are designed. Loading is a spinner and two lines. The 404 is the framework's. A caption clips; labels overprint. |
| Consistency | 5.0 | One route, so little to compare. The 404 and the "data not available" screen are plain. |
| Craft | 4.5 | Accidents at both sizes: stacked ring labels, hidden Earth pill, clipped caption, pill pile on the phone, black rock. |

### Usability, 5.4

| Row | Score | Evidence |
|---|---|---|
| Navigation obvious in 3 s | 5.5 | The four stop buttons are clear. They compete with 20 other controls on the first screen. |
| LCP, CLS, INP | 4.5 | Cold LCP 3.80 s and CLS 0.07 both miss; warm LCP passes; INP not measured. |
| 60 fps | 5.0 | Not measurable here. Draw calls and triangles are low; bloom's cost on a real phone is unknown, though the phone tier drops bloom. |
| Mobile | 5.0 | A designed phone layout that folds and drops parts, no overflow at 320. Small targets, small text, the pill pile. |
| Keyboard | 6.0 | Full reach, visible focus, Track keys. No skip link; order is not visual. |
| Reduced motion | 6.0 | A designed still version, with the gaps above. |
| Body copy | 5.5 | Contrast is fine. Sizes are 12 to 14 px on desktop and mostly 11 to 12 px on the phone. |

### Creativity, 6.4

| Row | Score | Evidence |
|---|---|---|
| One-sentence concept | 7.5 | It exists, the app expresses it, and it holds without motion. |
| Signature moment | 5.0 | Two candidates, the pull-back and the light run. Neither is framed, paced or cleared of overlay enough to be the moment. |
| Original interaction | 6.5 | A light-speed ruler with honest multiples, and a true or compressed switch that says what it distorts. The camera path itself is a familiar pattern. |
| Risk serves the user | 6.5 | Showing emptiness at true scale is a real risk, taken for the visitor's understanding. |

### Content, 6.5

| Row | Score | Evidence |
|---|---|---|
| Copy | 7.0 | Calm, exact, sometimes lovely. Repetition of tags wears. |
| Imagery | 5.5 | Earth is strong (NASA's Blue Marble, so not original). Rocks are generated and cratered but shown dark. The rest is diagram. |
| Microcopy | 7.0 | Accessible names are thorough. One slip: each light chip's hidden note reads the rock's numeric id aloud ("3754386, worked from NASA's Miss distance"), `src/components/Scene/RulerLayer.tsx:283`. |

Sum: 0.40 × 5.25 + 0.30 × 5.36 + 0.20 × 6.38 + 0.10 × 6.50 = 5.63.

## Fixes, in order of leverage

### 1. Stage the pull-back as the one signature moment

- **Today:** the pull-back runs once on load, 6 seconds, under the full overlay ([mid-flight](shots/d-15-pullback-mid.png)), and ends on the weakest frame ([landing](shots/d-02-today-production.png)).
- **The skill asks:** exactly one hero moment, specified in writing, discoverable in 3 seconds, with everything else quieter (`05-motion.md`, "The signature moment").
- **Vision:** agrees (principles 1, 5, 6). The moment is driven by the day's data, as principle 2 requires. Numbers must not count up (NEOAPP.md, conflict 3).
- **Files:** `src/lib/scene/opening.ts`, `trackController.ts`, `track.ts`, `src/components/Scene/TrackLayer.tsx`, `TrackReadout.tsx`, `SceneHud.tsx`.
- **Tickets:** covered by guided-tour 01 (the tour's frame and beat 1, on its branch) and 02 (a 12-second pull-back with words beside what they name). Guided-tour 04 gives the light run its own beat.
- **Expected movement:** signature moment 5 to 7.5, craft and navigation up about half a point each.

### 2. An art direction for the overlay

- **Today:** eight bordered boxes, one typeface at eight sizes, tags on every line ([landing](shots/d-02-today-production.png), [panel](shots/d-13-neo-panel.png)).
- **The skill asks:** roles, not sizes; one ratio; at most three levels of emphasis in view; a second face only with a job, such as numbers (`03-typography.md`). One accent with one job (`04-color-and-layout.md`).
- **Vision:** agrees, with two limits. Body text stays readable for a layman. The NASA and drawn tags stay (principle 3); they can be quieter, not gone.
- **Files:** `src/app/layout.tsx`, `tailwind.config.ts`, `src/app/globals.css`, then each overlay component (`SceneLoader.tsx`, `TrackReadout.tsx`, `RulerHud.tsx`, `DistanceModeControl.tsx`, `SceneLegend.tsx`, `NeoViewHud.tsx`, `NeoPanel.tsx`, `AccessibleNeoList.tsx`).
- **Tickets:** guided-tour 03 covers the clutter (hidden names, one dim line, summoned numbers, 44 px tap areas). **No ticket covers a type and colour system.** A second typeface through `next/font` adds no package, but it is a design decision for the user.
- **Expected movement:** type 4.5 to 7, layout and craft up about one point each, mobile up one.

### 3. The view from a NEO shows what its caption says

- **Today:** a dark rock, Earth off screen, a hidden pointer pill, a clipped caption ([shot](shots/d-06-neo-view.png), [shot](shots/d-07-neo-view-what-is-drawn.png)).
- **The skill asks:** the interaction expresses the subject; nothing looks accidental (`01-scoring.md`).
- **Vision:** agrees (principles 2 and 3: Earth at its true apparent size, the rock's enlargement stated). A wiki note records a choice already made, "Earth wins over a sunlit rock"; I did not read it.
- **Files:** `src/components/Scene/NeoViewLayer.tsx`, `NeoViewHud.tsx`, `SceneLights.tsx`, `sceneLights.ts`, `src/lib/scene/neoView.ts`, `SceneHud.tsx`.
- **Tickets:** guided-tour 05 (beside the closest rock, with Earth and the Moon in its sky), connected-system 22 (the rock pops in) and 23 (the pale line). **Not covered that I found:** the clipped caption with "What is drawn here" open, and the Earth pill hidden behind the Distances box on desktop.
- **Expected movement:** imagery 5.5 to 7, craft up half a point.

### 4. Developer bundle, no ticket found for any of it

| Fix | Where | The skill's rule |
|---|---|---|
| Apply the tier's pixel-ratio cap and frame loop to the canvas. Both are computed in `tier.ts` and never passed. | `src/components/Scene/SceneCanvas.tsx:135-136` (`dpr={[1, 2]}`, no `frameloop`) | `08-webgl.md`, cap at 1.5 on mobile; freeze under reduced motion |
| Stop Earth and the Moon turning under reduced motion. Vision 7 says "reduced motion gets a still one". | `Earth.tsx:54`, `MoonOrbitRing.tsx:48` | `12-accessibility.md`, moving content over 5 s needs a pause |
| Skip link | `SceneLoader.tsx` | `12-accessibility.md` |
| Share image, `theme-color`, a `not-found.tsx` in the app's design with a way back | `src/app/layout.tsx`, `src/app/` | `10-interactions.md`, micro-detail list |
| Phone layout shift of 0.07 when the bottom overlay changes height about 8 s in | `SceneHud.tsx`, `TrackReadout.tsx` | CLS under 0.05 |
| Earth's texture as WebP or AVIF, preloaded. It lands at 10.4 s on Fast 3G. | `public/textures`, `Earth.tsx` | `11-performance.md` |
| The three ring labels overprint at the Earth stop | `RulerLayer.tsx` or `SceneLabels.tsx` | craft |
| A handler for a lost WebGL context (none in `src`) | `SceneCanvas.tsx`, `sceneAvailability.ts` | `08-webgl.md`, mandatory fallbacks |
| The numeric id read aloud in the light chips | `RulerLayer.tsx:283` | microcopy |
| Rock labels' accessible names should contain their visible text | `SceneLabels.tsx` | Lighthouse |

Vision agrees with all of these. Expected movement: usability 5.4 to about 6.4.

### 5. Phone, true distances

The pill pile at the Today stop ([shot](shots/m-01-today.png)). Guided-tour 03's hidden names would remove it. Until then the phone's compressed default hides the problem on a first visit.

## Where the skill and the Vision differ

The Vision wins in each case; none of the fixes above goes against it.

- **LCP under 1.5 s.** The skill measures the largest painted DOM element. Here that is overlay text, not the Scene, so the number understates what a visitor waits for. The honest measure is "Earth drawn", 10.4 s on Fast 3G.
- **Counters and exploding heroes.** The skill likes numbers that count up and objects that burst. Vision 3 and 4 rule both out.
- **Submission.** The Vision's audience is portfolio and GitHub visitors, not a jury. This score is a yardstick, not a recommendation to submit.
- **"Real photography, original imagery".** The Blue Marble texture is NASA's and the rocks are generated; both are right for this app, tagged as they are.

## The audit tool's first run

- `chrome-devtools-axi` 0.1.46 works on the main PC with Playwright's Chromium: set `CHROME_DEVTOOLS_AXI_EXECUTABLE_PATH=~/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome` and `CHROME_DEVTOOLS_AXI_CHROME_ARGS="--no-sandbox --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist"`. First `open` took a few seconds.
- It runs `npx -y chrome-devtools-mcp@latest`. Version 1.15.0 of that package was already in the npx cache; I saw no other download.
- Reduced motion needs its own session started with `--force-prefers-reduced-motion` (`CHROME_DEVTOOLS_AXI_SESSION` keeps two browsers apart).
- `run` takes its script on standard input; this repo's one-command hook refuses a heredoc, so scripts went in files with a two-line wrapper.
- `perf-start` with its default auto-stop printed no summary; `--no-auto-stop`, then `wait`, then `perf-stop` did.
- `emulate --network` has no "off" value; stopping the session clears the throttle.
- Turbopack refused the worktree's symlinked `node_modules`; `--webpack` worked for dev and build.
- Dev and production servers ran on 3050 and 3051 and are stopped; both ports are free. Servers on 3000, 3020 and 3041 were not touched.

Two files state things this audit found untrue or now known; I did not edit them (a researcher writes only its findings file):

- `.agents/skills/awwwards/NEOAPP.md` says the phone pixel-ratio cap is 1.5 and the frame loop is `demand` under reduced motion. The tier computes both; the canvas uses neither.
- `docs/agents/environments.md`, "Audit tool", still says the tool has not been run on the main PC.

## Sources

- The app at `c2148ba`, run locally; screenshots in `shots/` (names starting `d-` are 1440 by 900, `m-` are phone).
- `.agents/skills/awwwards/SKILL.md`, `NEOAPP.md`, and `references/` 01 to 05 and 08 to 15.
- `docs/VISION.md`; ticket titles and searched text in `docs/plans/guided-tour/` and `docs/plans/connected-system/issues/`. I read the tickets' titles and matching lines, not each ticket in full.
