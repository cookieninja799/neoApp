You are the Builder: read your card at docs/agents/roles/builder.md. This job is a throwaway UI prototype, not a ticket: follow `.agents/skills/prototype/SKILL.md` and its `UI.md` (read both first) in place of `implement-ticket`. No tests, no reviews, nothing lands. Branch `prototype-scale` (this worktree) is never merged.

## The question

The user, 2026-12-06, about the Scene on `master` (7d58e38): the wow factor is not there yet. The Scene "paints NEOs and the celestial bodies around our planet like they are as close as apartment neighbors" and "fails to express the sheer grandeur and really unfathomable distances that is the truth of space". The artistic and storytelling side of the NEOs is missing. The user cannot describe what they want: "I'll know it once I see it". They also said earlier, three times, that Earth looks small and dark when the page opens. Both are true at once, and the fix must not get in the way of using the app.

So the question the prototype answers: **which way of showing scale makes a visitor feel how far away today's NEOs are, while Earth still reads as a beautiful subject and the page stays easy to use?** The user will flip between variants in a browser and react.

Why the Scene feels cramped, from `src/lib/scene/values.ts`: Earth's radius is 1, the Moon's orbit is drawn at 6 (true: about 60.3 Earth radii), and the farthest NEO at 18 (a NEO at 100 lunar distances is truly about 6,000 Earth radii away). A 100 m NEO is drawn about a quarter of Earth's radius across.

## What to build

Three structurally different variants on the existing `/` route, switched by `?variant=a|b|c` with the floating switcher `UI.md` describes. No `variant` param shows today's page unchanged. Keep the page's real data (the day's NEOs from the server) and its real overlays (title, date, legend, list drawer) so each variant is judged against the real app. Put the variant code in `src/components/Scene/prototype-scale/` and share as little as you can between variants.

Each variant is a different answer to "how do you make distance felt":

- **A, "Pull back" (space).** The page opens close on Earth, large and lit, the best-looking Earth you can make. Then the camera pulls back on its own along true proportions: Earth shrinks to a marble, the Moon's orbit arrives at its true 60 Earth radii, and the pull-back keeps going until the day's NEOs come into view at their true lunar distances. A small readout counts the distance from Earth as it grows (kilometers, lunar distances, light travel time). It settles on an overview of the whole day; from there the scroll wheel or a pinch travels the same track in and out, so the visitor can fly back to Earth or out to the farthest NEO. NEOs are far below a pixel at these distances: mark them with locator pips and name labels, and draw the rock itself only when the camera is near one.
- **B, "Light ruler" (time).** The yardstick is light. A pulse leaves Earth and travels outward at the true speed of light in real time: it crosses the Moon's orbit after 1.28 seconds and takes about 1.28 seconds more for every further lunar distance, so a NEO at 20 lunar distances is reached after about 26 seconds. Each NEO lights up, quietly, when the pulse reaches it, with its light travel time beside it. Labeled distance rings (1, 10, 100 lunar distances) make any compression of the picture readable instead of hidden. The visitor feels the distance by waiting for light to cross it. Add one human-scale line per NEO (for example how long a passenger jet would take), computed, never made up.
- **C, "From the rock" (viewpoint).** The camera sits beside one of the day's NEOs, at true proportions, looking home. The rock is close, big and detailed (this is where the NEO itself gets to be eye candy: a procedural rocky shape, slow tumble, hard sunlight). Earth is in the distance at its true apparent size from there, with the Moon beside it at its true separation: for most NEOs a small blue dot, and a caption says how far and how small ("From here Earth is 3.8 million km away and looks a third as wide as the Moon does from your backyard": compute it from the NEO's Miss distance). Step between the day's NEOs, nearest to farthest, and watch Earth shrink at each step.

Across all three, spend effort on how it looks: the user calls this an eye-candy project. On this branch you may add `@react-three/postprocessing` (bloom), an atmosphere rim shader for Earth, a richer star backdrop, a sun direction with a real day and night side. Motion is slow and calm.

## Limits

- `docs/VISION.md` holds, except that distances need not be compressed here. In particular: a true number is always one tap away and an invented value never poses as real (keep the "NASA" and "drawn" tagging idea: what is true in each variant and what is drawn is stated in its legend line), inform and do not alarm (no red, no pulsing, no impact or danger framing; a pulse of light in variant B is a slow soft ring, not an alert), and approach directions stay invented.
- A visitor must still be able to tell, within about ten seconds of the page opening, how many NEOs pass today and which is closest. An intro that plays on its own is skippable with one tap or key, and under `prefers-reduced-motion: reduce` it does not play: the view starts at its end state.
- Desktop is the showcase: judge at 1280x800. Do not spend time on the phone layout beyond the page not breaking at 390x844.
- Mind depth precision at true proportions (Earth radius 1 against thousands): a logarithmic depth buffer or moving the scale with the camera both work.
- Product text uses American spelling.

## Practical

- Read `docs/VISION.md`, `GLOSSARY.md`, `src/lib/scene/values.ts`, `src/components/Scene/` and `src/lib/neo/types.ts` first.
- If `./wf preflight` fails in your sandbox on `fetch origin` only (no network), that is expected: go on. If `node_modules` in this worktree is a symlink, remove it with `rm node_modules` FIRST, then run `npm ci` in this worktree. Never run `npm ci` or `npm install` while `node_modules` is still a symlink: it empties the main checkout's dependencies.
- Use a port other than 3000 for your dev server and stop it afterwards. Do not touch `.env.local`, `.claude/settings.json`, docs/VISION.md, the Assignment or anything under `.agents/`. Never print a key value. `package.json` may change on this branch for the art libraries above.
- One shell command per call: a hook may refuse chained commands.
- `npx tsc --noEmit -p .` and `npm run build` must pass so the branch runs on another machine; lint warnings do not matter here. Commit with messages starting `Prototype scale: `. Do not push, merge or land.
- Look at each variant yourself in a headless browser with WebGL on, at 1280x800. Save, outside the repo, for each variant: a screenshot of the opening view, one mid-way and one of the settled view. Give the paths. Say plainly what you did not manage to see or what looks wrong: an honest "variant B's rings overlap the legend" is worth more than a clean report.

## Report

For each variant: what it does in two sentences, what is true and what is drawn in it, what you think works and what does not, the screenshot paths. Then the commit hash, the dev command and the three URLs. End with the done line (`DONE builder proto-scale: …`).
