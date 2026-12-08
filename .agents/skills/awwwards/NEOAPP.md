# awwwards skill in neoApp: what applies here

Read this before any page in `references/`. The skill assumes Vite, GSAP, Lenis, vanilla Three.js and CDN import maps. neoApp is none of those. Claims about the code below hold at commit `bdd49bb` on 2026-12-08; re-check against the tree when either has moved.

## Rules for this repo

- **Vision wins.** `docs/VISION.md` outranks the skill wherever they differ. The app is for curious visitors with no astronomy background; the tone is "inform, don't alarm"; a true number is one tap away and an invented one never poses as real.
- **No new dependency without a ticket and the user's yes.** GSAP, Lenis, sass, vite-plugin-glsl, `chrome-devtools-axi` and anything else the skill names are not in `package.json`. Name the need in the ticket; install only after the user agrees.
- **`assets/templates/` stays where it is.** Read it for structure; copy nothing into `src/` (it is CDN import maps plus vanilla JS, and the skill's own README says to throw the art direction away).
- **Reuse before adding.** Check the files named below first.

## The stack as it is (2026-12-08, `bdd49bb`)

- Next `^16.5.0`, App Router, one route: `src/app/page.tsx` (server component, `force-dynamic`) renders `ScenePage` from `src/components/Scene/SceneLoader.tsx`. No other route, no `not-found.tsx`, no scrolling page: `main` is `h-dvh overflow-hidden`.
- React `~19.3.1`, Tailwind `^3.4.10` (`tailwind.config.ts`, tokens in `src/app/globals.css`), `tailwindcss-animate`, Radix scroll-area. No sass.
- 3D is **react-three-fiber** (`@react-three/fiber ^9.8.2`, `@react-three/drei ^10.7.9`, `three ^0.167.1`), not plain three. `<Canvas>` is in `src/components/Scene/SceneCanvas.tsx`; scene parts are components beside it (`Earth`, `Starfield`, `NeoObject`, `NeoTrail`, `*Layer`).
- No GSAP, no Lenis, no ScrollTrigger. Motion is the R3F frame loop plus controllers in `src/lib/scene/` (`trackController.ts`, `rulerController.ts`, `neoViewControl.ts`) and Tailwind `transition-colors` on controls. State is a small store: `src/lib/scene/sceneState.ts`.
- Tiering: `src/lib/scene/tier.ts` (pure) and `useSceneTier.ts` (hook). Phone tier below 768px or a coarse pointer, DPR cap 1.5 (desktop 2), `frameloop` is `"demand"` under `prefers-reduced-motion`. Layers branch on `useSceneTier()`.
- Copy lives in `src/lib/scene/copy*.ts`, `src/lib/neo/overlay.ts`, `src/lib/terms.ts`, and inline in `NeoPanel.tsx` and `SceneLoader.tsx`. Domain words: `GLOSSARY.md`. Page metadata: `src/app/layout.tsx`. Font: `next/font/google` Inter.
- Fallbacks already built: `useSceneAvailability` / `sceneAvailability.ts`, `SceneErrorBoundary` and `AccessibleNeoList` in `SceneLoader.tsx`, `ScenePoster` loading state.
- Not present today: skip link, `og:image`, 404 page, `prefers-reduced-motion` CSS rule in `globals.css`, any `sitemap`/`robots`.

## Mapping, one row per reference page

| Page | Verdict | What to use in neoApp |
|---|---|---|
| `01-scoring.md` | Applies with this change: score against the rubric, then cap every "creativity" gain by Vision principles 3, 4, 5. | The sheet is a review tool only. Spectacle never beats a true number or the calm tone (Vision 5). |
| `02-concept.md` | Applies with this change: the concept is fixed by `docs/VISION.md` ("the scene is the page"); do not run Phase 0 to invent a new one. | Register is spatial / 3D world. Skip kinetic and brutalist registers (tone). Content rules apply: real copy, microcopy as design, from the files under "copy" above. |
| `03-typography.md` | Applies with this change: use `next/font` in `src/app/layout.tsx`, not the `<link>` / `@font-face` snippets. | Tokens go in `tailwind.config.ts` and `globals.css`. Keep body text readable for laymen; kinetic type (SplitText) does not apply, GSAP is absent. |
| `04-color-and-layout.md` | Applies as written for contrast and spacing rhythm. | Palette tokens: `SCENE_COLORS` in `src/components/Scene/constants.ts` plus Tailwind slate/sky. Contrast stays at or above 4.5:1 on the dark overlays. |
| `05-motion.md` | Applies with this change: its GSAP timelines and `gsap.matchMedia` become R3F frame-loop motion and `useSceneTier().reducedMotion`. | Reduced motion is already designed: still Scene, cuts instead of moves (`NeoViewLayer.tsx`, `trackController.ts`, `distanceMode.ts`). Extend that; do not add a second mechanism. Signature-moment spec format is useful; the moment must be data-driven (Vision 2). |
| `06-stack.md` | Does not apply here: the stack is fixed. | Next 16 App Router + Tailwind + R3F as listed above. Version and install advice in the page is void; any new library goes through a ticket. |
| `07-scroll.md` | Does not apply here: the page does not scroll. | Camera travel is the "track": `src/lib/scene/track.ts` and `trackController.ts` (wheel, pinch, slider, keys), with OrbitControls zoom off in `SceneCanvas.tsx`. The one-loop rule still holds: R3F owns the loop, add no second `requestAnimationFrame`. Native CSS scroll-driven animations have no target here. |
| `08-webgl.md` | Applies with this change: patterns hold, code is vanilla three; write them as R3F components. | DPR cap, `frameloop`, tiers: `tier.ts`. Draw-call and dispose rules apply to every `*Layer`. Dev-only handle: `window.__scene` (`SceneCanvas.tsx`) replaces `window.__renderer`. Loader: `next/dynamic` with `ssr: false` in `SceneLoader.tsx` (must stay in a Client Component). "DOM-synced WebGL" does not apply: DOM overlays sit on one full-screen canvas. Mandatory fallbacks are already `sceneAvailability.ts`, `SceneErrorBoundary`, `AccessibleNeoList`. |
| `09-transitions.md` | Applies with this change: only the preloader rules. | Loading state is `ScenePoster` in `SceneLoader.tsx` (real, no counter). Page transitions and View Transitions do not apply: one route. Never hide the Scene or the stored-day fallback behind a preloader (Vision 7). |
| `10-interactions.md` | Applies with this change: hover and micro-detail only; cursor, magnetic and sound do not apply. | Keep `focus-visible` rings and `min-h-11` touch targets as in `NeoPanel.tsx`. No custom cursor (the scene uses drag and pick). Sound: absent, per the page's own default. |
| `11-performance.md` | Applies with this change: budgets are targets for the shell, not for the Scene. | Check Scene cost with the tier (`frameloop`, DPR) and measure frame rate. Page weight: the textures in `public/textures`. LCP is the `ScenePoster` or first canvas frame; judge it on a throttled run, not the page's 1.5s number alone. |
| `12-accessibility.md` | Applies as written, with the repo's patterns for the how. | Text equivalent of the canvas: `AccessibleNeoList` and the "Today's NEOs list" drawer in `SceneLoader.tsx` (focus in, Escape, focus return are done). Gaps found today: no skip link, no `globals.css` reduced-motion rule. `lenis.destroy()` and SplitText advice do not apply. |
| `13-responsive.md` | Applies with this change: "mobile is designed" means the phone tier. | `useSceneTier().phone`, `PHONE_WIDTH_BREAKPOINT_PX` (768), Tailwind `sm:` classes, `h-dvh`. Phones get a lighter Scene, not a different concept (Vision 7). |
| `14-anti-patterns.md` | Applies as written, as a review checklist. | Read each "RED" item against the real route; "homepage-only design" and "inner pages" have no meaning with one route. |
| `15-audit.md` | Applies with this change: the procedure holds; the tool is an open question. | See "Audit tool" below. Audit `next build && next start`, not `next dev`. Run reduced motion by launching Chrome with the flag the page names. |
| `16-submission.md` | Applies as written if the user ever asks to submit; not before. | Not a ticket-by-default topic. Vision's "showpiece" audience is GitHub and portfolio visitors, not a jury; ask the user first. |
| `17-video.md` | Does not apply here: use the live Scene instead. | The Scene is drawn from today's data (Vision 2); a baked video cannot be. Short captures for a README or portfolio are the only use. |
| `18-deepdive.md` | Applies as written: a research method for dissecting other sites. | Output goes to `docs/research/` per the repo's research skill, not into the skill folder. |
| `19-scroll-scrub.md` | Does not apply here: use the track in `src/lib/scene/track.ts` instead. | The page is a pre-rendered video scrubbed by scroll; neoApp has no scroll and draws the camera flight live from NEO data. |

Tally: 5 apply as written (04, 12, 14, 16, 18), 10 with a change (01, 02, 03, 05, 08, 09, 10, 11, 13, 15), 4 do not apply (06, 07, 17, 19).

## Where the skill's advice meets the Vision

1. **Spectacle archetypes** (`05-motion.md` signature moment: "explodes or assembles"; `13-responsive.md` "tap-to-explode"). A hazardous NEO may look distinct, never menacing (Vision 4). Any signature moment on a NEO stays calm.
2. **Registers** (`02-concept.md` kinetic, brutalist). Aggressive or high-tension registers break the calm tone (Vision 4, 5). Spatial / 3D world is the register.
3. **Hero numbers and counters** (`05-motion.md` counters, `09-transitions.md` count-up preloader). A number that animates up to its value shows invented in-between values; a true number must read true at once (Vision 3). Animate position, not figures.
4. **Pre-rendered video and scroll-scrub** (`17`, `19`). A baked film is not driven by today's NEOs (Vision 2).
5. **Compressed or "dramatic" distances.** The skill rewards composition choices that stretch the scene. Distances stay in true proportion and are compressed only where the page says so (Vision 2).
6. **Preloader as an intro beat** (`09-transitions.md`). The Scene always loads and a stored day is labelled (Vision 7); an intro that delays or hides either loses.
7. **`11-performance.md` LCP < 1.5s and 60fps everywhere.** A full-screen WebGL first view may not reach these on a phone; the Vision answer is the phone tier and the still reduced-motion tier, not removing the Scene.
8. **"Real photography, original imagery"** (`02-concept.md`). Imagery in the Scene is invented where the Vision says so (shapes, textures, glow) and each such thing carries the "drawn" tag (`TagBadge` in `SceneLoader.tsx`); keep the tag, do not drop it for polish.

## Audit tool

`references/15-audit.md` runs `chrome-devtools-axi`. Do not install or run it without the user's yes. Its fallback, Lighthouse CLI plus DevTools, needs a local Chromium (this machine has `/usr/bin/chromium` as of 2026-12-08). Either way, audit a production build.
