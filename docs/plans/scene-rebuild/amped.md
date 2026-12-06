# Scene rebuild: amped-up additions

> **User pick (2026-12-06):** Additions 1 to 8 are in (woven into [spec.md](spec.md)); additions 9 to 13 are held for a second round, to be judged once the Scene exists. Additions 12 and 13 (rocky shapes with trails; bloom and glow on desktop) were picked 2026-12-06 (connected-system question 5) and are built by connected-system 09 and 08.

Proposals to turn the plain Scene rebuild ([spec.md](spec.md)) into a showpiece people play with and send to a friend. Written 2026-12-06 against `docs/VISION.md`, `GLOSSARY.md`, and the user's decisions in `docs/agents/wiki/scene-rebuild-decisions.md`.

Each entry stands on its own so the user can say yes or no to it individually. The list is ordered by **fun per unit of cost, best first**. Five entries are marked **Top 5**; only those five are woven into the revised [spec.md](spec.md) on this branch so the diff stays crisp. Nothing here becomes tickets until the user picks.

Domain terms follow `GLOSSARY.md`: **NEO**, **Today's NEOs**, **Scene**, **Close approach**, **Miss distance**, **Potentially hazardous**.

---

## Ranked additions

### 1. Ride-along camera ("Follow this NEO") — **[Top 5]**

Tap any **NEO** to open its panel and press "Ride along" (or double-tap / double-click the NEO in the **Scene**). The camera glides out to match the NEO's motion and looks back toward Earth so Earth and the Moon's orbit hang in the background while the NEO slowly turns beside you. Pressing `Esc`, dragging freely, or tapping "Back to Earth" glides the camera home.

- **Why it is fun:** One tap flips the entire perspective — suddenly you are out in space looking back at Earth from the NEO's shoulder.
- **Data:** Driven by NASA's `relative_velocity.kilometers_per_second` (relative speed), `estimated_diameter.meters.estimated_diameter_min` / `estimated_diameter_max` (relative rendered size), and `miss_distance.lunar` (vantage distance on the compressed curve). Invented: the NEO's shape, spin, and approach direction. While riding along, a compact HUD pill displays the NEO's real NASA **Miss distance** and speed alongside "Drawn view — shape, spin and path invented".
- **Spec slice:** Slice 4 (camera target transition in react-three-fiber) and Slice 5 (panel trigger and ride-along HUD pill).
- **Cost:** **Small.** Uses camera interpolation already available with `@react-three/fiber` (`useFrame`) and `@react-three/drei` orbit/camera controls; no new library or asset.
- **Phone & reduced motion:** On phones, triggered from the bottom sheet's "Ride along" button with a single "Back to Earth" pill at the top of the screen. Under `prefers-reduced-motion: reduce`, the camera cuts straight to the NEO's still vantage point with no glide and no NEO spin.
- **Vision & walls:** Leans on Principle 1 (the Scene is the page) and Principle 5 (spectacle). Strains Principle 3 slightly if the close-up view implies true scale or real shape — answered by the always-visible "Drawn view" label and NASA numbers in the ride-along pill. Passes Principle 4 (calm camera, no alarmist framing), Principle 7 (works on phones and reduced motion), "Not doing", and the 2026-12-06 decisions (today only, invented directions, react-three-fiber, no 3D tests).

---

### 2. 24-hour Close approach time scrubber ("Play today") — **[Top 5]**

A slim, translucent 24-hour UTC timeline sits along the bottom of the **Scene**, marked with quiet ticks for each NEO's **Close approach** time today. Dragging the handle or pressing Play sweeps **Today's NEOs** smoothly along their paths through the 24-hour UTC day so the visitor can watch each Close approach happen in order — with a soft, calm highlight when a NEO reaches its closest point — or tap any tick to jump straight to that moment.

- **Why it is fun:** Turning a static loop into a playable 24-hour clock lets you stage-manage today's sky and watch every Close approach unfold on your own terms.
- **Data:** Driven by NASA's `close_approach_data[].epoch_date_close_approach` and `close_approach_date_full` (exact UTC timestamp of each Close approach), `miss_distance.lunar` (the closest point of each path), and `relative_velocity.kilometers_per_second` (relative travel speed). *Assumption:* NeoWs returns `epoch_date_close_approach` and `close_approach_date_full` on `close_approach_data[]` (documented in NeoWs API references; to be verified against a live response fixture in Slice 2, matching `spec.md` Assumption 2). If a NEO omits a time of day, its tick sits at 12:00 UTC and is labelled "time not given by NASA". Invented: the 3D path curve and approach direction, explicitly labelled "UTC · NASA Close approach times · paths drawn for the picture".
- **Spec slice:** Slice 2 (parse `epoch_date_close_approach` / `close_approach_date_full` on the normalised NEO), Slice 4 (pure time-offset math in the scene-values module), and Slice 5 (the translucent scrub bar overlay).
- **Cost:** **Small–Medium.** Pure deterministic math in the scene-values module (easy to unit-test) plus a lightweight React range control; no new library or asset.
- **Phone & reduced motion:** On phones, renders as a compact bottom scrub bar with Play/Pause and Next-approach buttons above the safe area, collapsing cleanly while the NEO bottom sheet is open. Under `prefers-reduced-motion: reduce`, playback never auto-advances; dragging the slider or tapping a tick snaps directly to still frames at each UTC timestamp.
- **Vision & walls:** Leans on Principle 2 (data drives the Scene) and Principle 5 (spectacle). Strains Principle 3 if smooth arcs look like real orbits — answered by explicit "paths drawn" labelling. Passes Principle 4 (no countdowns to impact, strictly a calm UTC clock), Principle 7 (lightweight on phones, still frames under reduced motion), "Not doing", and the 2026-12-06 decisions (strictly 00:00–23:59 UTC of the day shown, invented directions, pure math tested and 3D untested).

---

### 3. Shareable postcard ("Snap today's sky") — **[Top 5]**

A single camera button in the corner captures the visitor's current 3D angle — or the NEO they are riding along with — and composites a crisp, dated postcard PNG: the **Scene** frame, today's UTC date (or the labelled last-good date), the count of **Today's NEOs**, the closest **Miss distance** in lunar distances (or the selected NEO's true NASA numbers), and a small footer ("Data: NASA NeoWs · Positions & shapes drawn for the picture"). On browsers that support file sharing, it opens the native share sheet; everywhere else it downloads the PNG and offers a copy-link button.

- **Why it is fun:** It turns an interactive 3D moment into a dated, framed keepsake you can send to a friend in two taps.
- **Data:** Real NASA date, count of Today's NEOs, and the closest or selected NEO's `miss_distance.lunar`, `miss_distance.kilometers`, `estimated_diameter.meters`, and `relative_velocity.kilometers_per_second`. Invented: the rendered 3D picture itself, credited as drawn right on the postcard footer.
- **Spec slice:** Slice 4 (on-demand frame capture inside the render loop) and Slice 5 (postcard compositor and share/download button).
- **Cost:** **Small.** Uses browser-native 2D `<canvas>` compositing, `canvas.toBlob()` inside a single render-loop callback (avoiding `preserveDrawingBuffer: true` and its GPU overhead, per MDN / WebGL drawing-buffer behaviour), and the Web Share API `navigator.canShare({ files })` + `navigator.share()` (MDN: requires HTTPS and transient user activation inside a click/tap handler). No new library or server endpoint.
- **Phone & reduced motion:** Shines on phones where `navigator.share({ files })` hands the PNG directly to messaging apps; falls back to PNG download where unsupported. Works identically under `prefers-reduced-motion: reduce` by capturing the still Scene.
- **Vision & walls:** Leans on the vision's "What this is" goal (portfolio showpiece worth sharing) and Principle 3 (true NASA numbers and the "drawn" disclaimer are baked into the image so a screenshot never misleads). Passes Principle 4 (calm captioning), Principle 7 (works on phones, desktop, and still Scene), "Not doing" (no accounts or server storage), and all 2026-12-06 decisions.

---

### 4. Interactive size comparison stage ("Stand next to it") — **[Top 5]**

Inside a NEO's detail panel, tapping "Compare size" opens a clean, true-to-scale silhouette stage placing the NEO's estimated diameter next to a familiar real-world landmark chosen for its size bracket (a city bus ~12 m, a blue whale ~30 m, a football pitch ~105 m, the Eiffel Tower ~330 m, or Mount Everest ~8,849 m). A simple min/max toggle lets the visitor flip between NASA's minimum and maximum diameter estimates so the real measurement uncertainty is immediately visible.

- **Why it is fun:** Watching a 140-metre NEO stretch across a football pitch — and shift between NASA's min and max bounds — makes an abstract number click instantly.
- **Data:** Real NASA `estimated_diameter.meters.estimated_diameter_min` and `estimated_diameter.meters.estimated_diameter_max`, both labelled as NASA's estimate range. The landmark lengths are fixed, cited real-world measurements. Invented: the NEO's outline silhouette (deterministic from `id`), labelled "Drawn outline; size is NASA's estimate range".
- **Spec slice:** Slice 5 (inside the NEO detail panel, upgrading plain `spec.md` Open Question 5 from static text to a visual scale stage).
- **Cost:** **Medium.** Implemented as crisp, lightweight 2D SVG silhouettes (4–6 hand-crafted or public-domain SVG outlines) plus pure scale-selection logic — avoids spawning a second WebGL context (which risks hitting mobile context limits).
- **Phone & reduced motion:** Renders identically as a crisp SVG inside the phone bottom sheet with zero GPU impact. Under `prefers-reduced-motion: reduce`, switching between min and max estimates snaps immediately without morphing or transition.
- **Vision & walls:** Leans on Principle 6 (learning happens in the Scene) and Principle 3 (true numbers and explicit uncertainty). Passes Principle 4 (neutral landmarks, never impact craters or city destruction), Principle 7 (zero WebGL overhead on phones), "Not doing" (no educational library — links out to NASA), and all 2026-12-06 decisions.

---

### 5. Today's sky signature & daily palette ("No two days look alike") — **[Top 5]**

Each day's **Scene** opens with a calm, distinct visual mood driven deterministically by **Today's NEOs**: the subtle starfield tint and Earth's atmospheric rim shift across a curated, serene palette (deep indigo on quiet days, cool teal when fast NEOs dominate, soft twilight violet-amber when a NEO passes inside the Moon's orbit), paired with a plain one-line daily summary in the header (e.g., "11 NEOs today · closest passes inside the Moon's orbit at 0.72 lunar distances").

- **Why it is fun:** Coming back tomorrow feels like opening a new daily print — the sky itself has a fresh mood before you even tap a NEO.
- **Data:** Real NASA count of Today's NEOs, minimum `miss_distance.lunar`, and maximum `relative_velocity.kilometers_per_second` drive the deterministic palette choice and the one-line factual summary. Invented: the sky tint and rim-light colour, noted in the legend as aesthetic mood.
- **Spec slice:** Slice 4 (pure daily-mood mapping in the scene-values module) and Slice 5 (one-line factual header).
- **Cost:** **Small.** Pure deterministic logic in the scene-values module (unit-tested) setting a handful of colour uniforms once on load; zero runtime overhead and no new dependencies.
- **Phone & reduced motion:** Identical on phones and under `prefers-reduced-motion: reduce` (static colour values, no animation).
- **Vision & walls:** Leans on "The scene is different every day because the day's NEOs drive it" and Principle 2 (data drives, art dresses). Strains Principle 4 if a close-pass palette ever leaned red or ominous — prevented by restricting every palette strictly to calm astronomical tones (indigo, slate, teal, soft twilight violet). Passes Principle 3, Principle 7, "Not doing", and all 2026-12-06 decisions.

---

### 6. Pointer hover whisper & subtle parallax

Moving the pointer over any **NEO** softly brightens its path arc and reveals a minimal floating pill with its name and **Miss distance** in lunar distances, while moving the pointer across empty space gently tilts the distant starfield for a quiet sense of depth.

- **Why it is fun:** The Scene responds immediately to your hand, making exploration feel tactile before you even click.
- **Data:** Real NASA `name` and `miss_distance.lunar` in the hover pill; invented path highlight and starfield depth.
- **Spec slice:** Slice 4 (pointer raycast highlight and subtle camera/starfield offset).
- **Cost:** **Small.** Uses `@react-three/fiber`'s built-in pointer events (`onPointerOver` / `onPointerOut`) and a tiny damped offset in `useFrame`; no new libraries.
- **Phone & reduced motion:** Phones have no hover, so tapping a NEO highlights its arc and opens the bottom sheet; dragging provides the same subtle starfield depth. Under `prefers-reduced-motion: reduce`, parallax and fade transitions are disabled; hovering or focusing still shows the static name + Miss distance pill.
- **Vision & walls:** Leans on Principle 1 and Principle 5. Passes Principle 3 (pill shows NASA's real Miss distance), Principle 4 (calm highlight), Principle 7 (graceful touch and reduced-motion fallbacks), "Not doing", and all 2026-12-06 decisions.

---

### 7. Guided 3-stop Highlight Tour ("Tour today")

A single "Tour today" button smoothly guides the camera through three automatically selected factual highlights from **Today's NEOs** — the closest (lowest **Miss distance**), the largest (highest midpoint estimated diameter), and the fastest (highest relative speed) — pausing briefly at each with a calm one-sentence factual caption before returning to the full Earth-and-Moon overview.

- **Why it is fun:** Gives a first-time visitor an effortless 15-second guided story of today's sky without having to hunt for the most interesting NEO.
- **Data:** Real NASA `miss_distance.lunar`, `estimated_diameter.meters`, and `relative_velocity.kilometers_per_second` pick the three stops deterministically (ties broken by `id`, deduplicated if one NEO holds two titles). Invented: the camera choreography.
- **Spec slice:** Slice 4 (pure highlight-selector in the scene-values module + camera stops) and Slice 5 (Tour/Next/Stop pill).
- **Cost:** **Small–Medium.** Reuses the camera-glide helper from Ride-along (#1); tiny pure selector function; no new dependencies.
- **Phone & reduced motion:** On phones, shows compact "Next / Stop" controls above the bottom sheet. Under `prefers-reduced-motion: reduce`, never auto-advances and never glides — each tap on "Next" cuts directly to a still view of the next highlight.
- **Vision & walls:** Leans on "sees in ten seconds what is passing Earth today, how close and how big" and Principle 5. Passes Principle 3 (each stop shows true NASA numbers), Principle 4 (factual superlatives only, never "most dangerous"), Principle 7, "Not doing", and all 2026-12-06 decisions.

---

### 8. True-scale reality check toggle ("See true scale")

A toggle in the legend temporarily relaxes the **Scene**'s compressed distance curve toward true proportional scale between Earth and the Moon's orbit — shrinking Earth to its real ~1/30th ratio of the Earth–Moon distance and spreading **Today's NEOs** out to their real proportional lunar distances (with crisp locator pips so they remain visible) — then returns smoothly to the comfortable compressed view.

- **Why it is fun:** The sudden "oh, space is *enormous*" moment when Earth shrinks to a marble and the Moon's ring opens wide around it is unforgettable — and makes the compressed-distance disclaimer viscerally real.
- **Data:** Real NASA `miss_distance.lunar` sets each NEO's true proportional distance relative to the Moon's orbit ring (Earth's real diameter ~12,742 km vs Moon's mean distance ~384,400 km, a ~1:30.2 ratio). Invented: approach directions and the locator-pip markers (a 20 m NEO at true scale is still far smaller than a pixel, explicitly noted).
- **Spec slice:** Slice 4 (second layout curve in the pure scene-values module) and Slice 5 (legend toggle).
- **Cost:** **Small.** A second pure mapping mode in the scene-values module (unit-tested) plus position/scale interpolation; no new libraries.
- **Phone & reduced motion:** Works identically on phones with zero extra GPU cost. Under `prefers-reduced-motion: reduce`, toggles instantaneously between the compressed and true-proportion layouts without animation.
- **Vision & walls:** Leans directly on Principle 3 (proves visually that the default Scene is compressed) and Principle 6 (learning happens in the Scene). Passes Principle 4 (actually *reduces* alarm by showing how vast space is), Principle 7, "Not doing", and all 2026-12-06 decisions.

---

### 9. Curious-visitor details (Moon tap, real UTC daylight terminator, keyboard shortcuts)

Tapping the Moon on its orbit ring opens a calm mini-card explaining why 1 lunar distance (~384,400 km) is the **Scene**'s yardstick; Earth's sunlit hemisphere aligns with the real current UTC solar longitude (pure astronomical math, no extra API); and desktop visitors can use quiet keyboard shortcuts (`[` / `]` to step through **Today's NEOs** by **Miss distance**, `Space` to play/pause the scrubber, `R` to reset the view).

- **Why it is fun:** Rewarding curious clicks — like tapping the Moon or noticing Earth's sunlit side matches the actual time of day — makes a portfolio project feel lovingly crafted.
- **Data:** Real UTC clock drives Earth's sunlit longitude; fixed real astronomical constant (~384,400 km) for the Moon card; NASA `miss_distance.lunar` orders `[` / `]` stepping. Invented: Earth's cloud/surface art and Moon placement angle along its ring (unless derived from simple lunar phase math, which would be marked approximate).
- **Spec slice:** Slice 4 (sun-direction calculation and Moon pick target) and Slice 5 (Moon mini-card and keyboard handler).
- **Cost:** **Small.** ~30 lines of pure math for solar longitude plus a click target on the Moon mesh and a keyboard listener; no libraries or APIs.
- **Phone & reduced motion:** Moon tap and real UTC daylight terminator work identically on phones; keyboard shortcuts are desktop-only (every action has a visible touch control). Under `prefers-reduced-motion: reduce`, Earth's daylight terminator is calculated once on load and stays still.
- **Vision & walls:** Leans on Principle 6 (learning in the Scene) and Principle 1. Passes Principle 3 (Moon is clearly labelled as the yardstick, not a NEO), Principle 4, Principle 7, "Not doing" (the Moon is already in `spec.md` as the yardstick, not a satellite/data object), and all 2026-12-06 decisions.

---

### 10. Calm generative soundscape ("Listen to today")

An opt-in sound button (muted by default) turns **Today's NEOs** into a quiet, glass-like ambient instrument synthesized in the browser: tapping or hovering a NEO plays a soft harmonic chime whose pitch maps to its estimated diameter (larger = deeper) and whose gentle shimmer maps to its relative speed, while scrubbing the 24-hour timeline sounds a soft bell as each NEO crosses its **Close approach**.

- **Why it is fun:** Hearing a tiny, fast NEO chime high and bright while a huge, slow one resonates deep and warm adds a whole second sense to the data.
- **Data:** Real NASA `estimated_diameter.meters` (pitch) and `relative_velocity.kilometers_per_second` (timbre/shimmer), plus `epoch_date_close_approach` (scrubber bell timing). Invented: the musical scale and synthesis voice, clearly presented as an artistic sonification.
- **Spec slice:** New small slice (or optional extension of Slice 5) — a self-contained Web Audio synthesizer module with zero audio asset files.
- **Cost:** **Medium.** Pure Web Audio API (oscillators, gain envelopes, gentle filter — zero external audio files or libraries), but requires careful handling of browser autoplay policies: per MDN's Web Audio API / Autoplay guide, `AudioContext` initializes `"suspended"` without user interaction and must be created or `resume()`d inside a direct user gesture (`click` or `touchend`), and should monitor `AudioContext.state` for OS interruptions.
- **Phone & reduced motion:** Works on mobile Safari and Chrome once the visitor taps the sound toggle (`AudioContext.resume()` in the tap handler). Under `prefers-reduced-motion: reduce`, remains opt-in and never plays a continuous ambient drone — only a single quiet chime on explicit tap.
- **Vision & walls:** Leans on Principle 2 (data drives the experience) and Principle 5 (spectacle). Strains Principle 4 if audio ever sounded tense or alarm-like — prevented by using a calm pentatonic/harmonic palette with soft attack/release and keeping audio strictly opt-in. Passes Principle 3, Principle 7 (graceful silence if Web Audio is unavailable), "Not doing", and all 2026-12-06 decisions.

---

### 11. Phone gyroscope peek ("Window into space")

On phones and tablets, an opt-in "Tilt to look" button lets the visitor gently tilt their device to shift the camera around Earth, turning the screen into a small porthole into today's **Scene** while still allowing touch drag to orbit.

- **Why it is fun:** Physically tilting your phone to peek around Earth and spot a NEO passing behind it feels magical in a way a mouse cannot match.
- **Data:** Driven by device orientation sensors (`beta` / `gamma` tilt angles) applied as a bounded camera offset; all NEO data remains NASA's.
- **Spec slice:** Slice 4 and Slice 6 (phone-only sensor hook).
- **Cost:** **Medium.** Requires `DeviceOrientationEvent` handling and iOS Safari's explicit permission flow: per MDN (`DeviceOrientationEvent.requestPermission()`), iOS requires HTTPS and transient user activation inside a direct `click` or `touchend` handler, returning a Promise that resolves to `"granted"` or `"denied"`. Needs careful damping and portrait/landscape clamping so it never fights touch dragging.
- **Phone & reduced motion:** Phone/tablet only (button hidden on desktop, where mouse orbit and parallax already exist). Hidden/disabled under `prefers-reduced-motion: reduce`.
- **Vision & walls:** Leans on Principle 5 (spectacle) and Principle 7 (tailored phone experience). Passes Principle 3, Principle 4, "Not doing", and all 2026-12-06 decisions.

---

### 12. Procedural rocky NEO silhouettes & subtle shader trails

Instead of simple spheres or icosahedrons, each **NEO** is procedurally sculpted from a deterministic hash of its NASA `id` into a distinct, subtly faceted rocky silhouette with a soft fading ribbon trail behind its motion path, making every NEO photogenic up close during a ride-along.

- **Why it is fun:** Up close, every NEO looks like a unique sculpted object rather than a generic dot, turning Ride-along (#1) and Postcard (#3) into genuine eye candy.
- **Data:** Seeded deterministically from NASA's `id`; relative scale from `estimated_diameter.meters`. Invented: the 3D rocky shape and luminous trail, explicitly labelled "shape and trail drawn for the picture".
- **Spec slice:** Slice 4 (procedural geometry helper) and Slice 6 (simplified geometry and no ribbon trails on phones).
- **Cost:** **Medium–Large.** Custom vertex displacement + normal recomputation and a trail shader/ribbon geometry; requires visual tuning so small NEOs stay readable and frame rate stays smooth on mid-range GPUs.
- **Phone & reduced motion:** Phones use low-subdivision faceted meshes and static thin arc lines instead of ribbon trails (Principle 7). Under `prefers-reduced-motion: reduce`, keeps the unique deterministic silhouette and static arc line, with no animated trail flow.
- **Vision & walls:** Leans on Principle 2 (art dresses the data, deterministically) and Principle 5 (spectacle). Strains Principle 3 if a rocky mesh looks like a real NASA radar model — answered by explicit "shape drawn for the picture" labelling in the panel and legend. Passes Principle 4, Principle 7, "Not doing", and all 2026-12-06 decisions.

---

### 13. Desktop showcase post-processing (selective bloom & atmospheric glow)

On desktop viewports, adds a restrained post-processing pass with selective luminance bloom so Earth's atmospheric limb, the Moon's orbit ring, and the warm gold halo of **Potentially hazardous** NEOs carry a soft, cinema-grade glow without washing out labels or text.

- **Why it is fun:** Gives the desktop **Scene** that unmistakable "how is this running in a browser?" polish the instant the page opens.
- **Data:** Purely visual dressing; selective bloom highlights the NASA `is_potentially_hazardous_asteroid` gold halo (calm, never pulsing) and Earth's rim.
- **Spec slice:** Slice 4 (desktop effect composer) and Slice 6 (explicitly disabled on phones).
- **Cost:** **Medium–Large.** Adds `@react-three/postprocessing` (v3.x supports React 19 and `@react-three/fiber` v9; *assumption:* exact peer ranges against `next@16.5.0` and `three@0.187.0` to be verified at install time) plus `postprocessing`. Adds GPU fill-rate cost and requires tone-mapping calibration so screenshots and text contrast stay crisp.
- **Phone & reduced motion:** Omitted completely on phones (Principle 7: desktop is the showcase, phones get a lighter Scene). Under `prefers-reduced-motion: reduce` on desktop, static selective bloom may stay (nothing moves or pulses), or can be disabled if `frameloop="demand"` shows artefacts.
- **Vision & walls:** Leans on Principle 5 (spectacle) and Principle 7 (desktop showcase vs light phone Scene). Strains Principle 4 if glow ever looked fiery or warning-like — kept strictly soft, cool-white/gold, and non-pulsing. Passes Principle 3, "Not doing", and all 2026-12-06 decisions.

---

## Would need a vision change

Ideas that would be fun and shareable, but cross a documented wall. Kept out of [spec.md](spec.md) unless the user changes the vision or their 2026-12-06 decisions.

1. **"What passed Earth on my birthday?" date picker**
   - *The idea:* Let a visitor enter any date (like their birthday) and see the 3D Scene of the NEOs that passed Earth that day, with a shareable birthday postcard.
   - *Wall it crosses:* **User's 2026-12-06 decision ("today only, no browsing other dates")** and `docs/VISION.md` Open question 1. Would also multiply NASA API calls and require careful server-side caching/rate-limit protection.

2. **Real 3D approach directions via JPL Horizons**
   - *The idea:* Fetch real orbital/ephemeris vectors from NASA JPL Horizons so every NEO enters from its true direction in the ecliptic plane rather than an invented angle.
   - *Wall it crosses:* **User's 2026-12-06 decision ("approach directions stay invented for now, no Horizons")** and `docs/VISION.md` Open question 2.

3. **Impact energy / crater simulator ("What if this NEO hit?") & Close-call leaderboard**
   - *The idea:* A playful "drop it on a map" crater comparison or a "closest calls of the year" ranked danger board.
   - *Wall it crosses:* **Principle 4 ("Inform, don't alarm — no danger framing, no countdowns to impact, no scores for near misses")** and **"Not doing: Impact risk or prediction of any kind"** (`docs/VISION.md`).
